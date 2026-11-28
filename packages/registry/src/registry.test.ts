import assert from "node:assert/strict";
import { test } from "node:test";
import { themeSchema, validateDocument } from "@commerce-studio/schema";
import type { Document, Node } from "@commerce-studio/schema";
import { instantiatePreset, moveNode, registry, sectionPresets, parseRichText, formatRichText, richBody } from "./index.ts";

const fixture = (root = instantiatePreset("hero-centered", 1)): Document => ({
  schemaVersion: 1,
  regions: { header: [], body: [root], footer: [] },
});
const heading = (doc: Document) =>
  doc.regions.body[0]!.slots.foreground![0]!.slots.children![0]!;
const errors = (doc: unknown) => {
  const result = validateDocument(doc, registry);
  if (result.ok) assert.fail("Expected invalid document");
  return result.issues;
};

test("instantiates independent, valid presets with fresh IDs", () => {
  const a = fixture();
  const b = fixture();
  assert.notEqual(heading(a).id, heading(b).id);
  heading(a).settings.text = "Updated";
  assert.equal(heading(b).settings.text, "Heading");
  assert.deepEqual(validateDocument(JSON.parse(JSON.stringify(a)), registry), {
    ok: true,
    document: a,
  });
  assert.equal(
    validateDocument(
      fixture(instantiatePreset("custom-layout-empty", 1)),
      registry,
    ).ok,
    true,
  );
  assert.throws(() => instantiatePreset("hero-centered", 99), /Unknown preset/);
});

test("rejects duplicate IDs and ancestor cycles", () => {
  const doc = fixture();
  const root = doc.regions.body[0]!;
  heading(doc).id = root.id;
  assert.ok(errors(doc).some((issue) => issue.code === "duplicate_id"));
  root.slots.foreground!.push(root);
  assert.equal(errors(doc)[0]?.code, "cycle");
});

test("rejects settings, bindings, overrides and slots that are outside their contracts", () => {
  const doc = fixture();
  const block = heading(doc);
  block.settings.unlisted = "invalid";
  block.responsive.mobile = { text: "invalid override" };
  block.bindings.text = {
    source: "page",
    field: "privateField",
    expectedType: "text",
    fallback: "",
  };
  block.slots.children = [];
  assert.deepEqual(
    errors(doc).map((issue) => issue.code),
    ["setting", "setting", "binding", "slot"],
  );
});

test("checks region, required slots, and component versions", () => {
  const doc = fixture();
  const root = doc.regions.body.pop()!;
  doc.regions.header.push(root);
  root.slots.foreground = [];
  assert.deepEqual(
    errors(doc).map((issue) => issue.code),
    ["region", "cardinality"],
  );
  root.schemaVersion = 42;
  assert.equal(errors(doc)[0]?.code, "unknown_definition");
});

test("rejects nesting beyond the eighth block level", () => {
  const doc = fixture();
  const root = doc.regions.body[0]!;
  const group = root.slots.foreground![0]!;
  const emptyGroup = (): Node => ({
    ...group,
    id: crypto.randomUUID(),
    slots: { children: [] },
  });
  let deepest = group;
  for (let i = 0; i < 8; i++) {
    const child = emptyGroup();
    deepest.slots.children = [child];
    deepest = child;
  }
  assert.equal(errors(doc)[0]?.code, "depth");
});

test("validates theme color schemes and version", () => {
  const theme = {
    schemaVersion: 1,
    name: "Studio",
    registryVersion: 1,
    tokens: {
      baseScheme: "base",
      maxContentWidth: 1200,
      bodyFont: "system",
      headingFont: "system",
      schemes: {
        base: {
          surface: "#ffffff",
          text: "#182230",
          muted: "#475467",
          border: "#d0d5dd",
          accent: "#185adb",
        },
      },
    },
  };
  assert.equal(themeSchema.safeParse(theme).success, true);
  assert.equal(
    themeSchema.safeParse({ ...theme, schemaVersion: 99 }).success,
    false,
  );
  assert.equal(
    themeSchema.safeParse({
      ...theme,
      tokens: { ...theme.tokens, baseScheme: "missing" },
    }).success,
    false,
  );
});

test("validates new section presets and rejects children in leaf slots", () => {
  const announcement = instantiatePreset("announcement", 1);
  const banner = instantiatePreset("promotional-banner", 1);
  const doc = fixture(announcement);
  doc.regions.body.push(banner);
  assert.equal(validateDocument(doc, registry).ok, true);
  announcement.slots.children = banner.slots.foreground ?? [];
  assert.equal(errors(doc)[0]?.code, "slot");
});

test("accepts portrait image ratios and rejects unsafe focal positions", () => {
  const doc = fixture();
  const block = heading(doc);
  block.type = "image";
  block.settings = { asset: null, ratio: "3:4", fit: "contain", focalX: 20, focalY: 70 };
  block.responsive = { desktop: { ratio: "16:9", focalX: 100 } };
  assert.equal(validateDocument(doc, registry).ok, true);
  block.responsive.desktop!.focalX = 101;
  assert.ok(errors(doc).some((issue) => issue.path.endsWith("/responsive/desktop/focalX")));
});

test("moves whole subtrees before, after and inside without mutating the source", () => {
  const doc = fixture();
  const group = doc.regions.body[0]!.slots.foreground![0]!;
  const [heading, button] = group.slots.children!;
  const original = JSON.stringify(doc);
  const reordered = moveNode(doc, heading!.id, button!.id, "after");
  assert.ok(reordered.ok);
  assert.deepEqual(reordered.document.regions.body[0]!.slots.foreground![0]!.slots.children!.map(n => n.id), [button!.id, heading!.id]);
  const layout = instantiatePreset("custom-layout-empty", 1);
  doc.regions.body.push(layout);
  const moved = moveNode(doc, heading!.id, layout.id, "inside");
  assert.ok(moved.ok);
  assert.equal(moved.document.regions.body[1]!.slots.body![0]!.id, heading!.id);
  assert.equal(JSON.stringify({...doc, regions: {...doc.regions, body: [doc.regions.body[0]]}}), original);
});

test("invalid moves never delete nodes or mutate the source document", () => {
  const doc = fixture();
  const root = doc.regions.body[0]!;
  const group = root.slots.foreground![0]!;
  const [heading, button] = group.slots.children!;
  const original = JSON.stringify(doc);
  assert.equal(moveNode(doc, group.id, heading!.id, "inside").ok, false);
  assert.equal(moveNode(doc, button!.id, heading!.id, "inside").ok, false);
  assert.equal(moveNode(doc, heading!.id, root.id, "before").ok, false);
  assert.equal(moveNode(doc, heading!.id, "missing", "after").ok, false);
  assert.equal(JSON.stringify(doc), original);
});

test("content section presets preserve slots, fresh IDs and responsive configuration", () => {
  for (const id of ["image-with-text", "gallery", "faq"]) {
    const first = instantiatePreset(id, 1);
    const second = instantiatePreset(id, 1);
    assert.notEqual(first.id, second.id);
    assert.ok(validateDocument(fixture(first), registry).ok);
    assert.ok(validateDocument(fixture(second), registry).ok);
    assert.ok(Object.values(first.slots).flat().length > 0);
  }
  const split = instantiatePreset("image-with-text", 1);
  const media = split.slots.media!;
  media.push({...media[0]!, id: crypto.randomUUID()});
  assert.ok(errors(fixture(split)).some(issue => issue.code === "cardinality"));
});

test("every public section preset is valid and uses independent IDs", () => {
  for (const preset of sectionPresets) {
    const a = instantiatePreset(preset.id, preset.version);
    const b = instantiatePreset(preset.id, preset.version);
    assert.notEqual(a.id, b.id);
    const docA = { ...fixture(), regions: { header: [], body: [], footer: [], [preset.region]: [a] } };
    const docB = { ...fixture(), regions: { header: [], body: [], footer: [], [preset.region]: [b] } };
    assert.ok(validateDocument(docA, registry).ok, preset.id);
    assert.ok(validateDocument(docB, registry).ok, preset.id);
  }
});
test("catalog validates structured rows and rejects unsafe social links", () => {
  const doc = fixture(instantiatePreset("testimonials", 1));
  doc.regions.body[0]!.settings.entries = Array.from({length: 13}, () => ({quote: "", author: ""}));
  assert.equal(validateDocument(doc, registry).ok, false);
  const social = fixture(instantiatePreset("social-links-content", 1));
  social.regions.body[0]!.slots.body![1]!.settings.channels = [{ channel: "Instagram", url: "javascript:alert(1)" }];
  assert.equal(validateDocument(social, registry).ok, false);
});

test("rich text parses safe structured content and rejects executable links and unknown AST nodes", () => {
  const ast = parseRichText("## About\n**Bold** and *italic*\n- First\n- [Read](https://example.com/)");
  assert.equal(ast.length, 3);
  assert.deepEqual(parseRichText(formatRichText(ast)), ast);
  assert.throws(() => parseRichText("[Unsafe](javascript:alert)"));
  assert.equal(richBody.safeParse([{kind:"script", text:"bad"}]).success, false);
  assert.ok(validateDocument(fixture(instantiatePreset("rich-text", 1)), registry).ok);
});

test("header and footer presets target their required regions and enforce singleton rules", () => {
  const header = instantiatePreset("header", 1);
  const footer = instantiatePreset("footer", 1);
  const doc = fixture();
  doc.regions.header.push(header);
  doc.regions.footer.push(footer);
  assert.ok(validateDocument(doc, registry).ok);
  doc.regions.header.push(instantiatePreset("navigation", 1));
  assert.ok(errors(doc).some(issue => issue.code === "singleton"));
});

test("tabs require two to six labeled nested panels", () => {
 const doc = fixture(instantiatePreset("tabs",1));
 const tabs = doc.regions.body[0]!.slots.body![0]!;
 assert.ok(validateDocument(doc, registry).ok);
 tabs.slots.panels!.pop();
 assert.ok(errors(doc).some(issue => issue.code === "cardinality"));
});

test("interactive presets validate and reject invalid countdown dates", () => {
 for(const id of ["countdown","popup-content","tooltip-content"]) assert.ok(validateDocument(fixture(instantiatePreset(id,1)),registry).ok);
 const doc=fixture(instantiatePreset("countdown",1));
 doc.regions.body[0]!.slots.body![1]!.settings.endsAt="not-a-date";
 assert.equal(validateDocument(doc,registry).ok,false);
});

test("commerce presets validate and scope product parts to contextual slots",()=>{for(const id of ["product-grid","product-carousel","featured-product","collection-grid","collection-carousel","collection-banner","bestsellers","new-arrivals","featured-collection"])assert.ok(validateDocument(fixture(instantiatePreset(id,1)),registry).ok,id);const doc=fixture(instantiatePreset("product-grid",1));doc.regions.body[0]!.slots.card!.push({...doc.regions.body[0]!.slots.card![0]!,id:crypto.randomUUID(),type:"add-to-cart",settings:{label:"Buy",quantity:1}});assert.equal(validateDocument(doc,registry).ok,false);});
