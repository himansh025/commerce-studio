import { randomBytes } from "node:crypto";
import { hashPassword, hashToken } from "./auth.ts";
import type { Role } from "./auth.ts";
import { pool, StudioError, transaction, uniqueConflict } from "./db.ts";

type TeamRole = Exclude<Role, "owner">;
export type TeamMember = { id: string; email: string; role: Role };
export type TeamInvite = {
  id: string;
  email: string;
  role: TeamRole;
  expires_at: string;
};
const newCode = () => randomBytes(32).toString("base64url");

export async function listTeam(workspace: string) {
  const [members, invites] = await Promise.all([
    pool().query<TeamMember>(
      "SELECT id,email,role FROM account WHERE workspace_id=$1 AND disabled_at IS NULL ORDER BY email",
      [workspace],
    ),
    pool().query<TeamInvite>(
      "SELECT id,email,role,expires_at FROM team_invite WHERE workspace_id=$1 AND expires_at>now() ORDER BY email",
      [workspace],
    ),
  ]);
  return { members: members.rows, invites: invites.rows };
}

export async function inviteMember(
  workspace: string,
  email: string,
  role: TeamRole,
) {
  const code = newCode();
  const result = await pool().query(
    `
    INSERT INTO team_invite(workspace_id,email,role,token_hash,expires_at)
    SELECT $1,$2,$3,$4,now()+interval '48 hours' WHERE NOT EXISTS(SELECT 1 FROM account WHERE email=$2)
    ON CONFLICT(workspace_id,email) DO UPDATE SET role=excluded.role,token_hash=excluded.token_hash,expires_at=excluded.expires_at
  `,
    [workspace, email, role, hashToken(code)],
  );
  if (!result.rowCount)
    throw new StudioError(409, "That email already has an account");
  return code;
}

export async function acceptInvite(code: string, password: string) {
  const token = hashToken(code);
  const available = await pool().query(
    "SELECT 1 FROM team_invite WHERE token_hash=$1 AND expires_at>now()",
    [token],
  );
  if (!available.rowCount)
    throw new StudioError(404, "Invitation is invalid or expired");
  const digest = await hashPassword(password);
  try {
    return await transaction(async (client) => {
      const {
        rows: [invite],
      } = await client.query<{
        workspace_id: string;
        email: string;
        role: TeamRole;
      }>(
        `
        DELETE FROM team_invite WHERE token_hash=$1 AND expires_at>now() RETURNING workspace_id,email,role
      `,
        [token],
      );
      if (!invite)
        throw new StudioError(404, "Invitation is invalid or expired");
      await client.query(
        "INSERT INTO account(workspace_id,email,role,password_hash) VALUES ($1,$2,$3,$4)",
        [invite.workspace_id, invite.email, invite.role, digest],
      );
      return invite.email;
    });
  } catch (error) {
    if (uniqueConflict(error))
      throw new StudioError(409, "That email already has an account");
    throw error;
  }
}

export async function cancelInvite(workspace: string, id: string) {
  const deleted = await pool().query(
    "DELETE FROM team_invite WHERE workspace_id=$1 AND id=$2",
    [workspace, id],
  );
  if (!deleted.rowCount) throw new StudioError(404, "Invitation not found");
}

export async function changeMember(
  workspace: string,
  id: string,
  role: TeamRole | "remove",
) {
  await transaction(async (client) => {
    const updated =
      role === "remove"
        ? await client.query(
            "UPDATE account SET disabled_at=now() WHERE workspace_id=$1 AND id=$2 AND role<>'owner' AND disabled_at IS NULL",
            [workspace, id],
          )
        : await client.query(
            "UPDATE account SET role=$3 WHERE workspace_id=$1 AND id=$2 AND role<>'owner' AND disabled_at IS NULL",
            [workspace, id, role],
          );
    if (!updated.rowCount) throw new StudioError(404, "Team member not found");
    if (role === "remove") {
      await client.query("DELETE FROM studio_session WHERE account_id=$1", [
        id,
      ]);
      await client.query("DELETE FROM account_recovery WHERE account_id=$1", [
        id,
      ]);
    }
  });
}

export async function createRecoveryCode(
  account: string,
  verification: string,
) {
  const code = newCode();
  const created = await transaction(async (client) => {
    const eligible = await client.query(
      "SELECT id FROM account WHERE id=$1 AND disabled_at IS NULL FOR UPDATE",
      [account],
    );
    if (!eligible.rowCount) return false;
    const verified = await client.query(
      "DELETE FROM studio_session WHERE account_id=$1 AND token_hash=$2 AND expires_at>now()",
      [account, hashToken(verification)],
    );
    if (!verified.rowCount) return false;
    await client.query(
      `
      INSERT INTO account_recovery(account_id,token_hash) VALUES ($1,$2)
      ON CONFLICT(account_id) DO UPDATE SET token_hash=excluded.token_hash
    `,
      [account, hashToken(code)],
    );
    return true;
  });
  if (!created) throw new StudioError(401, "Sign in to continue");
  return code;
}

export async function recoverAccount(code: string, password: string) {
  const token = hashToken(code);
  const {
    rows: [recovery],
  } = await pool().query<{ account_id: string }>(
    "SELECT account_id FROM account_recovery WHERE token_hash=$1",
    [token],
  );
  if (!recovery) throw new StudioError(404, "Recovery code is invalid");
  const digest = await hashPassword(password);
  await transaction(async (client) => {
    const account = await client.query<{ email: string }>(
      "SELECT email FROM account WHERE id=$1 AND disabled_at IS NULL FOR UPDATE",
      [recovery.account_id],
    );
    if (!account.rowCount)
      throw new StudioError(404, "Recovery code is invalid");
    const consumed = await client.query(
      "DELETE FROM account_recovery WHERE account_id=$1 AND token_hash=$2",
      [recovery.account_id, token],
    );
    if (!consumed.rowCount)
      throw new StudioError(404, "Recovery code is invalid");
    await client.query("UPDATE account SET password_hash=$2 WHERE id=$1", [
      recovery.account_id,
      digest,
    ]);
    await client.query("DELETE FROM studio_session WHERE account_id=$1", [
      recovery.account_id,
    ]);
    await client.query("DELETE FROM login_attempt WHERE email_hash=$1", [
      hashToken(account.rows[0]!.email),
    ]);
  });
}
