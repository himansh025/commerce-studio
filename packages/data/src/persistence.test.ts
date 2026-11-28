import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { pool } from "./db.ts";
import {
  activate,
  createPage,
  getPage,
  listWorkspace,
  publish,
  published,
  register,
  saveDraft,
  session,
  signIn,
  signOut,
  updatePage,
} from "./index.ts";

test("sessions, tenant isolation, optimistic drafts, immutable publish and rollback", async () => {
  const slug = "test-" + randomUUID();
  const otherSlug = "other-" + randomUUID();
  const email = slug + "@example.test";
  const otherEmail = otherSlug + "@example.test";
  const password = "test-passphrase-123";
  try {
    await register(email, password, slug);
    await register(otherEmail, password, otherSlug);
    const token = await signIn(email, password);
    const otherToken = await signIn(otherEmail, password);
    const identity = (await session(token))!;
    const other = (await session(otherToken))!;
    const id = identity.workspace_id;
    const home = (await listWorkspace(id)).pages[0]!;
    await assert.rejects(getPage(other.workspace_id, home.id), { status: 404 });
    await assert.rejects(
      saveDraft(
        other.workspace_id,
        home.id,
        home.revision,
        (await getPage(id, home.id)).document,
      ),
      { status: 404 },
    );
    assert.equal(await published(slug, "home"), undefined);

    const created = await createPage(id, {
      slug: "about",
      title: "About",
      template: "blank",
    });
    const before = await listWorkspace(id);
    const revisions = Object.fromEntries(
      before.pages.map((page) => [page.id, page.revision]),
    );
    const first = await publish(id, before.generation, revisions);
    assert.equal((await published(slug, "about"))?.title, "About");
    await assert.rejects(activate(other.workspace_id, first.release, 0), {
      status: 404,
    });

    await updatePage(id, created.id, created.revision, {
      slug: "story",
      title: "Our story",
    });
    const draft = await getPage(id, home.id);
    const node = draft.document.regions.body[0]!;
    node.settings.minHeight = 610;
    const writes = await Promise.allSettled([
      saveDraft(id, home.id, draft.revision, draft.document),
      saveDraft(id, home.id, draft.revision, draft.document),
    ]);
    assert.equal(
      writes.filter((item) => item.status === "fulfilled").length,
      1,
    );
    assert.equal(
      writes.find((item) => item.status === "rejected")?.reason.status,
      409,
    );
    const next = await listWorkspace(id);
    await assert.rejects(publish(id, next.generation, revisions), {
      status: 409,
    });
    assert.equal((await published(slug, "about"))?.title, "About");
    assert.equal(await published(slug, "story"), undefined);
    await publish(
      id,
      next.generation,
      Object.fromEntries(next.pages.map((page) => [page.id, page.revision])),
    );
    assert.equal((await published(slug, "story"))?.title, "Our story");
    assert.equal(
      (await published(slug, "home"))?.document.regions.body[0]?.settings
        .minHeight,
      610,
    );

    const latest = await listWorkspace(id);
    await activate(id, first.release, latest.generation);
    assert.equal((await published(slug, "about"))?.title, "About");
    assert.equal(await published(slug, "story"), undefined);
    assert.equal(
      (await published(slug, "home"))?.document.regions.body[0]?.settings
        .minHeight,
      460,
    );
    await signOut(token);
    assert.equal(await session(token), null);
  } finally {
    await pool().end();
  }
});
