"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { TeamInvite, TeamMember } from "@commerce-studio/data";

export type RequestApi = <T>(
  path?: string,
  method?: string,
  body?: unknown,
) => Promise<T>;
const roles = ["publisher", "editor", "viewer"];

export default function TeamPanel({ api }: { api: RequestApi }) {
  const [team, setTeam] = useState<{
    members: TeamMember[];
    invites: TeamInvite[];
  }>();
  const [code, setCode] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    void api<{ members: TeamMember[]; invites: TeamInvite[] }>("/team")
      .then((result) => {
        if (active) setTeam(result);
      })
      .catch((error) => {
        if (active) setStatus(error.message);
      });
    return () => {
      active = false;
    };
  }, [api]);

  async function change(action: () => Promise<void>) {
    setBusy(true);
    setStatus("");
    setCode("");
    try {
      await action();
      setTeam(await api("/team"));
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Team update failed");
    } finally {
      setBusy(false);
    }
  }

  function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void change(async () => {
      const result = await api<{ code: string }>("/invites", "POST", {
        email: form.get("email"),
        role: form.get("role"),
      });
      setCode(result.code);
      setStatus("Invitation created");
    });
  }

  return (
    <section aria-label="Workspace team" className="team-panel">
      <form className="page-form" onSubmit={invite}>
        <label>
          Invite email <input type="email" name="email" required />
        </label>
        <label>
          Role{" "}
          <select name="role" defaultValue="viewer">
            {roles.map((role) => (
              <option key={role}>{role}</option>
            ))}
          </select>
        </label>
        <button disabled={busy}>Create invitation</button>
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void change(async () => {
              setStatus("Team refreshed");
            })
          }
        >
          Refresh team
        </button>
      </form>
      {code && (
        <label>
          Invitation code. Share it privately with the recipient within 48
          hours.
          <input
            readOnly
            value={code}
            onFocus={(event) => event.target.select()}
          />
        </label>
      )}
      {team && (
        <>
          <h2>Members</h2>
          <ul>
            {team.members.map((member) => (
              <li key={member.id}>
                <span>{member.email}</span>
                {member.role === "owner" ? (
                  <span>Owner</span>
                ) : (
                  <>
                    <select
                      aria-label={"Role for " + member.email}
                      value={member.role}
                      disabled={busy}
                      onChange={(event) => {
                        const role = event.target.value;
                        void change(async () => {
                          await api("/team/" + member.id, "POST", { role });
                          setStatus("Role updated");
                        });
                      }}
                    >
                      {roles.map((role) => (
                        <option key={role}>{role}</option>
                      ))}
                    </select>
                    <button
                      disabled={busy}
                      onClick={() => {
                        if (
                          window.confirm(
                            "Remove access for " + member.email + "?",
                          )
                        ) {
                          void change(async () => {
                            await api("/team/" + member.id, "POST", {
                              role: "remove",
                            });
                            setStatus("Access removed");
                          });
                        }
                      }}
                    >
                      Remove access
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
          {team.invites.length > 0 && (
            <>
              <h2>Pending invitations</h2>
              <ul>
                {team.invites.map((invite) => (
                  <li key={invite.id}>
                    <span>
                      {invite.email} · {invite.role}
                    </span>
                    <button
                      disabled={busy}
                      onClick={() =>
                        void change(async () => {
                          await api("/invites/" + invite.id, "DELETE");
                          setStatus("Invitation revoked");
                        })
                      }
                    >
                      Revoke invitation
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
      <p role="status">{status}</p>
    </section>
  );
}
