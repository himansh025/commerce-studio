"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { PageDraft, PageSummary } from "@commerce-studio/data";
import type { Document } from "@commerce-studio/schema";
import Editor from "./editor";

type Release = { id: string; created_at: string };
type Workspace = {
  slug: string;
  generation: number;
  live_release: string | null;
  pages: PageSummary[];
  releases: Release[];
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
  const [registering, setRegistering] = useState(false);
  const revisions = useRef(new Map<string, string>());
  const [editorKey, setEditorKey] = useState(0);
  const [panel, setPanel] = useState<"pages" | "releases">("pages");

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
      const item = await api<PageSummary>("/pages", "POST", {
        title: form.get("title"),
        slug: form.get("slug"),
        template: form.get("template"),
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
      const result = await api<{ revision: string }>(
        "/pages/" + page.id,
        "PATCH",
        { revision: revisions.current.get(page.id), document },
      );
      revisions.current.set(page.id, result.revision);
      setWorkspace(
        (old) =>
          old && {
            ...old,
            pages: old.pages.map((item) =>
              item.id === page.id
                ? { ...item, revision: result.revision }
                : item,
            ),
          },
      );
    } finally {
      setSaving(false);
    }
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
          {registering ? "Create a workspace" : "Sign in to Commerce Studio"}
        </h1>
        <form onSubmit={authenticate}>
          <label>
            Email
            <input name="email" type="email" required autoComplete="username" />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              required
              minLength={12}
              maxLength={128}
              autoComplete={registering ? "new-password" : "current-password"}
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
            {registering ? "Create workspace" : "Sign in"}
          </button>
        </form>
        <div className="account-links">
          {allowRegistration && (
            <button
              type="button"
              onClick={() => {
                setRegistering(!registering);
                setStatus("");
              }}
            >
              {registering ? "Back to sign in" : "Create a workspace"}
            </button>
          )}
          <a href="/demo">Try the sample editor</a>
        </div>
        <p role="status">{status}</p>
      </main>
    );

  const publicPath =
    storefront +
    "/sites/" +
    workspace.slug +
    (page?.slug && page.slug !== "home" ? "/" + page.slug : "");
  return (
    <>
      <div className="workspace-tools">
        <strong>{workspace.slug}</strong>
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
        {workspace.live_release && (
          <a href={publicPath} target="_blank" rel="noreferrer">
            View storefront
          </a>
        )}
        <button
          className="primary-button"
          disabled={working || dirty || saving}
          onClick={publish}
        >
          Publish workspace
        </button>
        <button
          disabled={working}
          onClick={() => {
            if (canLeave())
              void perform(async () => {
                await api("/logout", "POST");
                setWorkspace(null);
                setPage(null);
                setStatus("");
              });
          }}
        >
          Sign out
        </button>
      </div>
      <div className="workspace-controls">
        {panel === "pages" ? (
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
              </details>
            )}
          </>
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
                  ) : (
                    <button
                      disabled={working}
                      onClick={() => rollback(release)}
                    >
                      Activate release
                    </button>
                  )}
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
          key={page.id + ":" + editorKey}
          managed={{
            title: page.title,
            document: page.document,
            save,
            dirty: setDirty,
          }}
        />
      )}
    </>
  );
}
