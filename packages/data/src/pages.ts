import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { instantiatePreset, registry } from "@commerce-studio/registry";
import { createSample } from "@commerce-studio/renderer";
import { validateDocument } from "@commerce-studio/schema";
import type { Document } from "@commerce-studio/schema";
import { pool, StudioError, transaction, uniqueConflict } from "./db.ts";

type BasePage = {
  slug: string;
  title: string;
  template: "sample" | "hero" | "blank";
};
export type PageSummary = BasePage & { id: string; revision: string };
export type PageDraft = PageSummary & { document: Document };
type WorkspaceState = { generation: number; live_release: string | null };
const columns = "p.id,p.slug,p.title,p.template,p.latest_revision AS revision";

async function lock(client: PoolClient, workspace: string) {
  const { rows } = await client.query<WorkspaceState>(
    "SELECT generation,live_release FROM workspace WHERE id=$1 FOR UPDATE",
    [workspace],
  );
  if (!rows[0]) throw new StudioError(404, "Workspace not found");
  return rows[0];
}

export async function createPageIn(
  client: PoolClient,
  workspace: string,
  input: BasePage,
) {
  const document: Document =
    input.template === "sample"
      ? createSample()
      : {
          schemaVersion: 1,
          regions: {
            header: [],
            footer: [],
            body: [
              instantiatePreset(
                input.template === "hero"
                  ? "hero-centered"
                  : "custom-layout-empty",
                1,
              ),
            ],
          },
        };
  const id = randomUUID(),
    revision = randomUUID();
  await client.query(
    "INSERT INTO page(workspace_id,id,slug,title,template,latest_revision) VALUES ($1,$2,$3,$4,$5,$6)",
    [workspace, id, input.slug, input.title, input.template, revision],
  );
  await client.query(
    "INSERT INTO draft_revision(workspace_id,page_id,id,document) VALUES ($1,$2,$3,$4)",
    [workspace, id, revision, document],
  );
  return { id, revision, ...input };
}

export async function createPage(workspace: string, input: BasePage) {
  try {
    return await transaction(async (client) => {
      await lock(client, workspace);
      return createPageIn(client, workspace, input);
    });
  } catch (error) {
    if (uniqueConflict(error))
      throw new StudioError(409, "A page already uses that slug");
    throw error;
  }
}

export async function getPage(workspace: string, id: string) {
  const { rows } = await pool().query<PageDraft>(
    `
    SELECT ${columns},d.document FROM page p JOIN draft_revision d
    ON (d.workspace_id,d.page_id,d.id)=(p.workspace_id,p.id,p.latest_revision)
    WHERE p.workspace_id=$1 AND p.id=$2 AND p.archived_at IS NULL
  `,
    [workspace, id],
  );
  if (!rows[0]) throw new StudioError(404, "Page not found");
  return rows[0];
}

export async function listWorkspace(workspace: string): Promise<
  WorkspaceState & {
    pages: PageSummary[];
    releases: { id: string; created_at: string }[];
  }
> {
  const {
    rows: [state],
  } = await pool().query<
    WorkspaceState & {
      pages: PageSummary[];
      releases: { id: string; created_at: string }[];
    }
  >(
    `
    SELECT generation,live_release,
      coalesce((SELECT jsonb_agg(to_jsonb(list)) FROM (
        SELECT ${columns} FROM page p WHERE p.workspace_id=w.id AND p.archived_at IS NULL ORDER BY p.slug
      ) list),'[]') AS pages,
      coalesce((SELECT jsonb_agg(to_jsonb(history)) FROM (
        SELECT id,created_at FROM release WHERE workspace_id=w.id ORDER BY created_at DESC,id LIMIT 20
      ) history),'[]') AS releases
    FROM workspace w WHERE w.id=$1
  `,
    [workspace],
  );
  if (!state) throw new StudioError(404, "Workspace not found");
  return state;
}

export async function saveDraft(
  workspace: string,
  id: string,
  expected: string,
  document: unknown,
) {
  const result = validateDocument(document, registry);
  if (!result.ok)
    throw new StudioError(422, result.issues[0]?.message ?? "Invalid draft");
  return transaction(async (client) => {
    await lock(client, workspace);
    const {
      rows: [page],
    } = await client.query<{ latest_revision: string }>(
      "SELECT latest_revision FROM page WHERE workspace_id=$1 AND id=$2 AND archived_at IS NULL",
      [workspace, id],
    );
    if (!page) throw new StudioError(404, "Page not found");
    if (page.latest_revision !== expected)
      throw new StudioError(
        409,
        "This draft changed elsewhere. Copy any unsaved edits before reloading.",
      );
    const revision = randomUUID();
    await client.query(
      "INSERT INTO draft_revision(workspace_id,page_id,id,document) VALUES ($1,$2,$3,$4)",
      [workspace, id, revision, result.document],
    );
    await client.query(
      "UPDATE page SET latest_revision=$3 WHERE workspace_id=$1 AND id=$2",
      [workspace, id, revision],
    );
    return { revision };
  });
}

export async function publish(
  workspace: string,
  expectedGeneration: number,
  revisions: Record<string, string>,
) {
  return transaction(async (client) => {
    const state = await lock(client, workspace);
    if (state.generation !== expectedGeneration)
      throw new StudioError(
        409,
        "The live release changed. Refresh and try again.",
      );
    const { rows: pages } = await client.query<PageDraft>(
      `
      SELECT ${columns},d.document FROM page p JOIN draft_revision d
      ON (d.workspace_id,d.page_id,d.id)=(p.workspace_id,p.id,p.latest_revision)
      WHERE p.workspace_id=$1 AND p.archived_at IS NULL
    `,
      [workspace],
    );
    if (!pages.length)
      throw new StudioError(422, "Create a page before publishing");
    if (
      Object.keys(revisions).length !== pages.length ||
      pages.some((page) => revisions[page.id] !== page.revision)
    ) {
      throw new StudioError(
        409,
        "Drafts changed since review. Refresh and review the latest drafts.",
      );
    }
    for (const page of pages) {
      if (
        !validateDocument(page.document, registry).ok ||
        !page.document.regions.body.some((node) => node.enabled)
      ) {
        throw new StudioError(
          422,
          "Fix the page before publishing: " + page.title,
        );
      }
    }
    const {
      rows: [release],
    } = await client.query<{ id: string }>(
      "INSERT INTO release(workspace_id) VALUES ($1) RETURNING id",
      [workspace],
    );
    const id = release!.id;
    await client.query(
      `
      INSERT INTO release_route(workspace_id,release_id,slug,title,page_id,draft_id)
      SELECT workspace_id,$2,slug,title,id,latest_revision FROM page WHERE workspace_id=$1 AND archived_at IS NULL
    `,
      [workspace, id],
    );
    await client.query(
      "UPDATE workspace SET live_release=$2,generation=generation+1 WHERE id=$1",
      [workspace, id],
    );
    return { release: id };
  });
}

export async function activate(
  workspace: string,
  id: string,
  generation: number,
) {
  return transaction(async (client) => {
    const state = await lock(client, workspace);
    if (state.generation !== generation)
      throw new StudioError(
        409,
        "The live release changed. Refresh and try again.",
      );
    const result = await client.query(
      "UPDATE workspace SET live_release=$2,generation=generation+1 WHERE id=$1 AND EXISTS(SELECT 1 FROM release WHERE workspace_id=$1 AND id=$2)",
      [workspace, id],
    );
    if (!result.rowCount) throw new StudioError(404, "Release not found");
  });
}

export async function published(slug: string, route: string) {
  const { rows } = await pool().query<{ title: string; document: Document }>(
    `
    SELECT r.title,d.document FROM workspace w JOIN release_route r ON (r.workspace_id,r.release_id)=(w.id,w.live_release)
    JOIN draft_revision d ON (d.workspace_id,d.page_id,d.id)=(r.workspace_id,r.page_id,r.draft_id)
    WHERE w.slug=$1 AND r.slug=$2
  `,
    [slug, route],
  );
  return rows[0];
}

export async function updatePage(
  workspace: string,
  id: string,
  expected: string,
  metadata: { title: string; slug: string } | { archive: true },
) {
  try {
    return await transaction(async (client) => {
      await lock(client, workspace);
      const {
        rows: [page],
      } = await client.query<{ latest_revision: string }>(
        "SELECT latest_revision FROM page WHERE workspace_id=$1 AND id=$2 AND archived_at IS NULL",
        [workspace, id],
      );
      if (!page) throw new StudioError(404, "Page not found");
      if (page.latest_revision !== expected)
        throw new StudioError(
          409,
          "Page changed elsewhere. Reload it before editing its details.",
        );
      if ("archive" in metadata) {
        await client.query(
          "UPDATE page SET archived_at=now() WHERE workspace_id=$1 AND id=$2",
          [workspace, id],
        );
        return;
      }
      const revision = randomUUID();
      await client.query(
        `
        INSERT INTO draft_revision(workspace_id,page_id,id,document)
        SELECT workspace_id,page_id,$4,document FROM draft_revision WHERE workspace_id=$1 AND page_id=$2 AND id=$3
      `,
        [workspace, id, expected, revision],
      );
      await client.query(
        "UPDATE page SET title=$3,slug=$4,latest_revision=$5 WHERE workspace_id=$1 AND id=$2",
        [workspace, id, metadata.title, metadata.slug, revision],
      );
    });
  } catch (error) {
    if (uniqueConflict(error))
      throw new StudioError(409, "A page already uses that slug");
    throw error;
  }
}
