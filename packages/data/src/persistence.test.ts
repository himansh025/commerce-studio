import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import { pool } from "./db.ts";
import {
  activate,
  shareTemplate,
  detachTemplate,
  acceptInvite,
  inviteMember,
  listTeam,
  changeMember,
  cancelInvite,
  createRecoveryCode,
  recoverAccount,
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
  assert.equal(writes.filter((item) => item.status === "fulfilled").length, 1);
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
});

after(async () => {
  await pool().end();
});

test("invitation consumption, role changes, one-time recovery and revocation", async () => {
  const id = "team-" + randomUUID();
  const ownerEmail = id + "@example.test";
  const email = "member-" + ownerEmail;
  const password = "test-passphrase-123";
  await register(ownerEmail, password, id);
  const owner = (await session(await signIn(ownerEmail, password)))!;
  const code = await inviteMember(owner.workspace_id, email, "editor");
  const invite = (await listTeam(owner.workspace_id)).invites[0]!;
  await assert.rejects(cancelInvite(randomUUID(), invite.id), { status: 404 });
  assert.equal(await acceptInvite(code, password), email);
  await assert.rejects(acceptInvite(code, password), { status: 404 });

  const token = await signIn(email, password);
  const member = (await session(token))!;
  assert.equal(member.role, "editor");
  await changeMember(owner.workspace_id, member.account_id, "viewer");
  assert.equal((await session(token))?.role, "viewer");
  await assert.rejects(
    changeMember(owner.workspace_id, owner.account_id, "remove"),
    { status: 404 },
  );

  const oldCode = await createRecoveryCode(
    member.account_id,
    await signIn(email, password),
  );
  const newCode = await createRecoveryCode(
    member.account_id,
    await signIn(email, password),
  );
  await assert.rejects(recoverAccount(oldCode, "replacement-password"), {
    status: 404,
  });
  const attempts = await Promise.allSettled([
    recoverAccount(newCode, "replacement-password"),
    recoverAccount(newCode, "replacement-password"),
  ]);
  assert.equal(
    attempts.filter((result) => result.status === "fulfilled").length,
    1,
  );
  assert.equal(await session(token), null);
  await assert.rejects(signIn(email, password), { status: 401 });
  const replacement = await signIn(email, "replacement-password");
  await changeMember(owner.workspace_id, member.account_id, "remove");
  assert.equal(await session(replacement), null);
  await assert.rejects(signIn(email, "replacement-password"), { status: 401 });
});

test("shared templates update linked drafts together and preserve releases", async () => {
  const slug = "templates-" + randomUUID();
  const email = slug + "@example.test";
  const password = "test-passphrase-123";
  await register(email, password, slug);
  const id = (await session(await signIn(email, password)))!.workspace_id;
  const home = (await listWorkspace(id)).pages[0]!;
  const template = await shareTemplate(
    id,
    home.id,
    home.revision,
    "Shared hero",
  );
  const linked = await createPage(id, {
    slug: "about",
    title: "About",
    template: "blank",
    shared_template_id: template!.id,
  });
  const state = await listWorkspace(id);
  assert.equal(state.templates[0]?.id, template!.id);
  await publish(
    id,
    state.generation,
    Object.fromEntries(state.pages.map((page) => [page.id, page.revision])),
  );
  const original = await getPage(id, home.id);
  assert.deepEqual((await getPage(id, linked.id)).document, original.document);
  original.document.regions.body[0]!.settings.minHeight = 630;
  const saved = await saveDraft(
    id,
    home.id,
    original.revision,
    original.document,
  );
  assert.equal(saved.updates.length, 2);
  assert.equal(
    (await getPage(id, linked.id)).document.regions.body[0]?.settings.minHeight,
    630,
  );
  assert.equal(
    (await published(slug, "about"))?.document.regions.body[0]?.settings
      .minHeight,
    460,
  );
  await assert.rejects(
    saveDraft(id, linked.id, linked.revision, original.document),
    { status: 409 },
  );
  await detachTemplate(id, linked.id, (await getPage(id, linked.id)).revision);
  original.document.regions.body[0]!.settings.minHeight = 720;
  await saveDraft(id, home.id, saved.revision, original.document);
  assert.equal(
    (await getPage(id, linked.id)).document.regions.body[0]?.settings.minHeight,
    630,
  );
});
