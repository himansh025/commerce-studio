"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type {
  PageDraft,
  PageSummary,
  Role,
  SharedTemplate,
} from "@commerce-studio/data";
import type { Document } from "@commerce-studio/schema";
import Editor from "./editor";
import TeamPanel from "./team-panel";

type Release = { id: string; created_at: string };
type Workspace = {
  slug: string;
  role: Role;
  generation: number;
  live_release: string | null;
  pages: PageSummary[];
  releases: Release[];
  templates: SharedTemplate[];
};
class RequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
async function api<T>(path = "", method = "GET", body?: unknown): Promise<T> {
  const result = await fetch("/api/studio" + path, {
    method,
    cache: "no-store",
    ...(body !== undefined && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  const value = await result.json();
  if (!result.ok)
    throw new RequestError(
      result.status,
      value.error || "The request could not be completed",
    );
  return value;
}

export default function WorkspaceApp({
  storefront,
  allowRegistration,
}: {
  storefront: string;
  allowRegistration: boolean;
}) {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [page, setPage] = useState<PageDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [mode, setMode] = useState<"login" | "register" | "join" | "recover">(
    "login",
  );
  const registering = mode === "register";
  const usingCode = mode === "join" || mode === "recover";
  const [recoveryCode, setRecoveryCode] = useState("");
  const revisions = useRef(new Map<string, string>());
  const [editorKey, setEditorKey] = useState(0);
  const [panel, setPanel] = useState<"pages" | "releases" | "team" | "account">(
    "pages",
  );

  const load = useCallback(async (preferred?: string) => {
    try {
      const next = await api<Workspace>();
      const selected =
        next.pages.find((item) => item.id === preferred) ??
        next.pages.find((item) => item.slug === "home") ??
        next.pages[0];
      const draft = selected
        ? await api<PageDraft>("/pages/" + selected.id)
        : null;
      if (draft) revisions.current.set(draft.id, draft.revision);
      setWorkspace(next);
      setPage(draft);
      setEditorKey((key) => key + 1);
      setDirty(false);
    } catch (error) {
      if (!(error instanceof RequestError && error.status === 401)) throw error;
      setWorkspace(null);
      setPage(null);
    }
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      void load()
        .catch((error) => setStatus(error.message))
        .finally(() => setLoading(false));
    });
    return () => cancelAnimationFrame(frame);
  }, [load]);

  useEffect(() => {
    if (!dirty) return;
    const handle = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", handle);
    return () => window.removeEventListener("beforeunload", handle);
  }, [dirty]);

  async function perform(action: () => Promise<void>) {
    setWorking(true);
    setStatus("");
    try {
      await action();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "The request failed");
    } finally {
      setWorking(false);
    }
  }

  function canLeave() {
    return !saving && (!dirty || window.confirm("Discard unsaved changes?"));
  }

  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await perform(async () => {
      if (usingCode) {
        await api(mode === "join" ? "/join" : "/recover", "POST", {
          code: form.get("code"),
          password: form.get("password"),
        });
        setMode("login");
        setStatus(
          mode === "join"
            ? "Invitation accepted. Sign in with the invited email."
            : "Password reset. Sign in with your new password.",
        );
        return;
      }
      await api(registering ? "/register" : "/login", "POST", {
        email: form.get("email"),
        password: form.get("password"),
        ...(registering && { slug: form.get("slug") }),
      });
      await load();
    });
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canLeave()) return;
    const field = event.currentTarget;
    const form = new FormData(field);
    await perform(async () => {
      const template = String(form.get("template") ?? "");
      const shared = template.startsWith("shared:")
        ? template.slice(7)
        : undefined;
      const item = await api<PageSummary>("/pages", "POST", {
        title: form.get("title"),
        slug: form.get("slug"),
        template: shared ? "blank" : template,
        shared_template_id: shared,
      });
      await load(item.id);
      field.reset();
      setStatus("Page created");
    });
  }

  async function save(document: Document) {
    if (!page) return;
    setSaving(true);
    try {
      const result = await api<{
        revision: string;
        updates: { id: string; revision: string }[];
      }>("/pages/" + page.id, "PATCH", {
        revision: revisions.current.get(page.id),
        document,
      });
      revisions.current.set(page.id, result.revision);
      setWorkspace(
        (old) =>
          old && {
            ...old,
            pages: old.pages.map((item) => {
              const update = result.updates.find(
                (entry) => entry.id === item.id,
              );
              return update ? { ...item, revision: update.revision } : item;
            }),
          },
      );
    } finally {
      setSaving(false);
    }
  }

  async function manageTemplate(title?: string) {
    if (!page || dirty || saving) return;
    await perform(async () => {
      await api("/templates/" + page.id, "POST", {
        revision: revisions.current.get(page.id),
        ...(title === undefined ? { detach: true } : { title }),
      });
      await load(page.id);
      setStatus(
        title === undefined
          ? "Page detached from shared template"
          : "Shared template created",
      );
    });
  }

  async function pageDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!page || dirty || saving) return;
    const form = new FormData(event.currentTarget);
    await perform(async () => {
      await api("/pages/" + page.id, "PUT", {
        revision: revisions.current.get(page.id),
        title: form.get("title"),
        slug: form.get("slug"),
      });
      await load(page.id);
      setStatus("Page details saved");
    });
  }

  async function archive() {
    if (
      !page ||
      dirty ||
      saving ||
      !window.confirm(
        "Archive this draft page? It stays live until you publish.",
      )
    )
      return;
    await perform(async () => {
      await api("/pages/" + page.id, "PUT", {
        revision: revisions.current.get(page.id),
        archive: true,
      });
      await load();
      setStatus("Page archived");
    });
  }

  async function publish() {
    if (
      !workspace ||
      dirty ||
      saving ||
      !window.confirm("Publish all saved pages in this workspace?")
    )
      return;
    await perform(async () => {
      await api("/publish", "POST", {
        generation: workspace.generation,
        revisions: Object.fromEntries(
          workspace.pages.map((item) => [item.id, item.revision]),
        ),
      });
      setWorkspace(await api<Workspace>());
      setStatus("Workspace published");
    });
  }

  async function rollback(release: Release) {
    if (!workspace || !window.confirm("Make this previous release live?"))
      return;
    await perform(async () => {
      await api("/releases/" + release.id, "POST", {
        generation: workspace.generation,
      });
      setWorkspace(await api<Workspace>());
      setStatus("Previous release is live");
    });
  }

  if (loading)
    return (
      <main className="account-card" role="status">
        Opening Studio…
      </main>
    );
  if (!workspace)
    return (
      <main className="account-card">
        <span className="mark" aria-hidden="true">
          C
        </span>
        <h1>
          {
            {
              login: "Sign in to Commerce Studio",
              register: "Create a workspace",
              join: "Join a workspace",
              recover: "Reset your password",
            }[mode]
          }
        </h1>
        <form key={mode} onSubmit={authenticate}>
          {usingCode ? (
            <label>
              {mode === "join" ? "Invitation code" : "Recovery code"}
              <input
                name="code"
                required
                minLength={43}
                maxLength={43}
                autoComplete="off"
              />
            </label>
          ) : (
            <label>
              Email
              <input
                name="email"
                type="email"
                required
                autoComplete="username"
              />
            </label>
          )}
          <label>
            Password
            <input
              name="password"
              type="password"
              required
              minLength={12}
              maxLength={128}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
            />
          </label>
          {registering && (
            <label>
              Workspace slug
              <input
                name="slug"
                required
                maxLength={60}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                placeholder="fieldwork"
              />
            </label>
          )}
          <button className="primary-button" disabled={working}>
            {
              {
                login: "Sign in",
                register: "Create workspace",
                join: "Accept invitation",
                recover: "Reset password",
              }[mode]
            }
          </button>
        </form>
        <div className="account-links">
          {mode !== "login" ? (
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setStatus("");
              }}
            >
              Back to sign in
            </button>
          ) : (
            <>
              {allowRegistration && (
                <button
                  type="button"
                  onClick={() => {
                    setMode("register");
                    setStatus("");
                  }}
                >
                  Create a workspace
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMode("join");
                  setStatus("");
                }}
              >
                Use invitation
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("recover");
                  setStatus("");
                }}
              >
                Use recovery code
              </button>
            </>
          )}
          <a href="/demo">Try the sample editor</a>
        </div>
        <p role="status">{status}</p>
      </main>
    );

  const canEdit = workspace.role !== "viewer";
  const canPublish =
    workspace.role === "owner" || workspace.role === "publisher";
  const publicPath =
    storefront +
    "/sites/" +
    workspace.slug +
    (page?.slug && page.slug !== "home" ? "/" + page.slug : "");
  return (
    <>
      <div className="workspace-tools">
        <strong>
          {workspace.slug} <span className="quiet">{workspace.role}</span>
        </strong>
        <label>
          Page{" "}
          <select
            value={page?.id ?? ""}
            disabled={working}
            onChange={(event) => {
              const id = event.target.value;
              if (canLeave()) void perform(() => load(id));
            }}
          >
            {workspace.pages.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
        <button
          disabled={working || !page}
          onClick={() => {
            if (page && canLeave()) void perform(() => load(page.id));
          }}
        >
          Reload page
        </button>
        <button
          aria-expanded={panel === "pages"}
          onClick={() => setPanel("pages")}
        >
          Pages
        </button>
        <button
          aria-expanded={panel === "releases"}
          onClick={() => setPanel("releases")}
        >
          Releases
        </button>
        {workspace.role === "owner" && (
          <button
            aria-expanded={panel === "team"}
            onClick={() => setPanel("team")}
          >
            Team
          </button>
        )}
        <button
          aria-expanded={panel === "account"}
          onClick={() => setPanel("account")}
        >
          Account
        </button>
        {workspace.live_release && (
          <a href={publicPath} target="_blank" rel="noreferrer">
            View storefront
          </a>
        )}
        {canPublish && (
          <button
            className="primary-button"
            disabled={working || dirty || saving}
            onClick={publish}
          >
            Publish workspace
          </button>
        )}
        <button
          disabled={working}
          onClick={() => {
            if (canLeave())
              void perform(async () => {
                await api("/logout", "POST");
                setWorkspace(null);
                setRecoveryCode("");
                setPanel("pages");
                setPage(null);
                setStatus("");
              });
          }}
        >
          Sign out
        </button>
      </div>
      <div className="workspace-controls">
        {panel === "team" && workspace.role === "owner" ? (
          <TeamPanel api={api} />
        ) : panel === "account" ? (
          <section aria-label="Account recovery">
            <form
              className="page-form"
              onSubmit={(event) => {
                event.preventDefault();
                const field = event.currentTarget;
                const form = new FormData(field);
                void perform(async () => {
                  setRecoveryCode("");
                  const result = await api<{ code: string }>(
                    "/recovery-code",
                    "POST",
                    { password: form.get("password") },
                  );
                  setRecoveryCode(result.code);
                  field.reset();
                });
              }}
            >
              <label>
                Current password{" "}
                <input
                  name="password"
                  type="password"
                  required
                  minLength={12}
                  maxLength={128}
                  autoComplete="current-password"
                />
              </label>
              <button disabled={working}>Generate recovery code</button>
            </form>
            <p>
              Save the one-time code somewhere private. Generating a new one
              replaces the previous code.
            </p>
            {recoveryCode && (
              <label>
                Recovery code{" "}
                <input
                  value={recoveryCode}
                  readOnly
                  onFocus={(event) => event.target.select()}
                />
              </label>
            )}
          </section>
        ) : panel === "pages" ? (
          canEdit ? (
            <>
              <form onSubmit={create} className="page-form">
                <label>
                  Title{" "}
                  <input
                    required
                    name="title"
                    maxLength={120}
                    placeholder="About"
                  />
                </label>
                <label>
                  Slug{" "}
                  <input
                    required
                    name="slug"
                    maxLength={60}
                    pattern="[a-z0-9]+(-[a-z0-9]+)*"
                    placeholder="about"
                  />
                </label>
                <label>
                  Template{" "}
                  <select name="template">
                    <option value="hero">Hero</option>
                    <option value="blank">Blank layout</option>
                    <option value="sample">Sample storefront</option>
                    {workspace.templates.map((template) => (
                      <option key={template.id} value={"shared:" + template.id}>
                        {template.title} (shared)
                      </option>
                    ))}
                  </select>
                </label>
                <button disabled={working}>Create page</button>
              </form>
              {page && (
                <details className="page-details">
                  <summary>Edit page details</summary>
                  <form
                    className="page-form"
                    key={page.id + page.revision}
                    onSubmit={pageDetails}
                  >
                    <label>
                      Page title{" "}
                      <input
                        name="title"
                        defaultValue={page.title}
                        required
                        maxLength={120}
                      />
                    </label>
                    <label>
                      Page slug{" "}
                      <input
                        name="slug"
                        defaultValue={page.slug}
                        required
                        maxLength={60}
                        pattern="[a-z0-9]+(-[a-z0-9]+)*"
                      />
                    </label>
                    <button disabled={working || dirty || saving}>
                      Save details
                    </button>
                    <button
                      type="button"
                      disabled={working || dirty || saving}
                      onClick={archive}
                    >
                      Archive page
                    </button>
                  </form>
                  {page.shared_template_id ? (
                    <div>
                      <p>
                        Shared template:{" "}
                        {
                          workspace.templates.find(
                            (item) => item.id === page.shared_template_id,
                          )?.title
                        }
                        . Saving layout edits updates every linked page draft.
                      </p>
                      <button
                        disabled={working || dirty || saving}
                        onClick={() => void manageTemplate()}
                      >
                        Detach from template
                      </button>
                    </div>
                  ) : (
                    <form
                      className="page-form"
                      onSubmit={(event) => {
                        event.preventDefault();
                        const data = new FormData(event.currentTarget);
                        void manageTemplate(String(data.get("templateTitle")));
                      }}
                    >
                      <label>
                        Shared template name{" "}
                        <input name="templateTitle" required maxLength={120} />
                      </label>
                      <button disabled={working || dirty || saving}>
                        Create and link template
                      </button>
                    </form>
                  )}
                </details>
              )}
            </>
          ) : (
            <p>You can preview saved pages.</p>
          )
        ) : (
          <section aria-label="Release history" className="release-list">
            {workspace.releases.length === 0 ? (
              <p>No releases yet.</p>
            ) : (
              workspace.releases.map((release) => (
                <div key={release.id}>
                  <time dateTime={release.created_at}>
                    {new Date(release.created_at).toLocaleString()}
                  </time>
                  {workspace.live_release === release.id ? (
                    <small>Live</small>
                  ) : canPublish ? (
                    <button
                      disabled={working}
                      onClick={() => rollback(release)}
                    >
                      Activate release
                    </button>
                  ) : null}
                </div>
              ))
            )}
          </section>
        )}
        <p role="status">
          {status || (dirty ? "Save your draft before publishing." : "")}
        </p>
      </div>
      {page && (
        <Editor
          key={page.id + ":" + editorKey + ":" + workspace.role}
          managed={{
            title: page.title,
            shared: Boolean(page.shared_template_id),
            readOnly: !canEdit,
            document: page.document,
            save,
            dirty: setDirty,
          }}
        />
      )}
    </>
  );
}
