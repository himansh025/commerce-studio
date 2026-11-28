import assert from "node:assert/strict";
import { test } from "node:test";
import { createSample, renderStorefront } from "./index.ts";

test("renders a sample and keeps the editing outline out of storefront output", () => {
  const sample = createSample();
  const selected = sample.regions.body[0]?.id;
  assert.match(renderStorefront(sample), /Made for the/);
  assert.doesNotMatch(
    renderStorefront(sample, { selected }),
    /data-selected="true"/,
  );
  assert.match(
    renderStorefront(sample, { selected, editor: true }),
    /data-selected="true"/,
  );
});

test("escapes merchant text and declines unsupported link schemes", () => {
  const sample = createSample();
  const blocks = sample.regions.body[0]!.slots.foreground![0]!.slots.children!;
  blocks[0]!.settings.text = '<script>alert("x")</script>';
  blocks[2]!.settings.href = "javascript:alert(1)";
  const html = renderStorefront(sample);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<script>|href="javascript:/);
});

test("renders decorative and layout blocks with semantic markup", () => {
  const sample = createSample();
  const group = sample.regions.body[0]!.slots.foreground![0]!;
  group.type = "grid";
  group.settings.flow = "grid";
  const template = group.slots.children![0]!;
  group.slots.children = [
    {
      ...template,
      type: "divider",
      settings: { orientation: "vertical", thickness: 3 },
    },
    {
      ...template,
      type: "badge",
      settings: { text: "New <item>", tone: "success" },
    },
    {
      ...template,
      type: "link",
      settings: { label: "Browse", href: "https://example.com" },
    },
  ];
  const html = renderStorefront(sample);
  assert.match(html, /--grid0:1;.*--grid2:3/);
  assert.match(html, /role="separator" aria-orientation="vertical"/);
  assert.match(html, /New &lt;item&gt;/);
  assert.match(html, /<a class="plain-link"/);
});
