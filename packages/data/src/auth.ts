import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { pool, StudioError, transaction, uniqueConflict } from "./db.ts";
import { createPageIn } from "./pages.ts";

export const sessionSeconds = 60 * 60 * 24 * 7;
const derive = promisify(scrypt);
export const hashToken = (value: string) =>
  createHash("sha256").update(value).digest("hex");

async function passwordDigest(password: string, salt: string) {
  return (await derive(password, salt, 64)) as Buffer;
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const digest = await passwordDigest(password, salt);
  return salt + ":" + digest.toString("hex");
}

export async function register(email: string, password: string, slug: string) {
  const passwordHash = await hashPassword(password);
  try {
    return await transaction(async (client) => {
      const {
        rows: [workspace],
      } = await client.query<{ id: string }>(
        "INSERT INTO workspace(slug) VALUES ($1) RETURNING id",
        [slug],
      );
      const id = workspace!.id;
      await client.query(
        "INSERT INTO account(workspace_id,email,password_hash) VALUES ($1,$2,$3)",
        [id, email, passwordHash],
      );
      await createPageIn(client, id, {
        slug: "home",
        title: "Home",
        template: "sample",
      });
    });
  } catch (error) {
    if (uniqueConflict(error))
      throw new StudioError(409, "That email or workspace name is unavailable");
    throw error;
  }
}

export async function signIn(email: string, password: string): Promise<string> {
  const attempt = await pool().query<{ attempts: number }>(
    `
    INSERT INTO login_attempt VALUES ($1,1,now()+interval '15 minutes')
    ON CONFLICT (email_hash) DO UPDATE SET
      attempts=CASE WHEN login_attempt.expires_at<=now() THEN 1 ELSE least(login_attempt.attempts+1,10) END,
      expires_at=CASE WHEN login_attempt.expires_at<=now() THEN excluded.expires_at ELSE login_attempt.expires_at END
    RETURNING attempts
  `,
    [hashToken(email)],
  );
  if (attempt.rows[0]!.attempts > 8)
    throw new StudioError(429, "Too many attempts. Try again later.");
  const result = await pool().query<{ id: string; password_hash: string }>(
    "SELECT id,password_hash FROM account WHERE email=$1 AND disabled_at IS NULL",
    [email],
  );
  const account = result.rows[0];
  const [salt, expected] = account?.password_hash.split(":") ?? [
    "0".repeat(32),
    "0".repeat(128),
  ];
  const actual = await passwordDigest(password, salt!);
  if (!timingSafeEqual(Buffer.from(expected!, "hex"), actual) || !account)
    throw new StudioError(401, "Email or password is incorrect");
  const token = randomBytes(32).toString("base64url");
  await transaction(async (client) => {
    const verified = await client.query(
      "SELECT id FROM account WHERE id=$1 AND password_hash=$2 AND disabled_at IS NULL FOR UPDATE",
      [account.id, account.password_hash],
    );
    if (!verified.rowCount)
      throw new StudioError(401, "Email or password is incorrect");
    await client.query("DELETE FROM login_attempt WHERE email_hash=$1", [
      hashToken(email),
    ]);
    await client.query(
      "INSERT INTO studio_session VALUES ($1,$2,now()+($3*interval '1 second'))",
      [hashToken(token), account.id, sessionSeconds],
    );
  });
  return token;
}

export type Role = "owner" | "publisher" | "editor" | "viewer";

export async function session(token?: string) {
  if (!token || !/^[\w-]{43}$/.test(token)) return null;
  const { rows } = await pool().query<{
    workspace_id: string;
    slug: string;
    account_id: string;
    role: Role;
    email: string;
  }>(
    `
    SELECT a.workspace_id,w.slug,a.id AS account_id,a.role,a.email FROM studio_session s JOIN account a ON a.id=s.account_id
    JOIN workspace w ON w.id=a.workspace_id WHERE s.token_hash=$1 AND s.expires_at>now() AND a.disabled_at IS NULL
  `,
    [hashToken(token)],
  );
  return rows[0] ?? null;
}

export async function signOut(token?: string) {
  if (token)
    await pool().query("DELETE FROM studio_session WHERE token_hash=$1", [
      hashToken(token),
    ]);
}
