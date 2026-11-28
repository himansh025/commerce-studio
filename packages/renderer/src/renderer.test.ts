import assert from "node:assert/strict";
import { test } from "node:test";
import { instantiatePreset, parseRichText } from "@commerce-studio/registry";
import { createSample, renderStorefront, sampleAsset } from "./index.ts";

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

test("renders responsive image ratios, fit and focal points without stretching", () => {
  const sample = createSample();
  const group = sample.regions.body[0]!.slots.foreground![0]!;
  group.slots.children = [{
    ...group.slots.children![0]!,
    type: "image",
    settings: { asset: sampleAsset, alt: "Mountains", ratio: "3:4", fit: "contain", focalX: 20, focalY: 70 },
    responsive: { desktop: { ratio: "16:9", fit: "cover", focalX: 80 } },
  }];
  const html = renderStorefront(sample);
  assert.match(html, /--image-ratio0:3 \/ 4;--image-fit0:contain;--image-x0:20%;--image-y0:70%/);
  assert.match(html, /--image-ratio2:16 \/ 9;--image-fit2:cover;--image-x2:80%;--image-y2:70%/);
  assert.match(html, /object-fit:var\(--media-fit\)/);
  const image = group.slots.children![0]!;
  image.responsive = {};
  image.settings.fit = "original";
  assert.match(renderStorefront(sample), /--image-ratio0:auto/);
  image.settings.fit = "smart";
  assert.match(renderStorefront(sample), /--image-ratio0:3 \/ 4;--image-fit0:contain/);
});

test("renders content sections with named slots and native disclosure semantics", () => {
  const sample = createSample();
  const split = instantiatePreset("image-with-text", 1);
  split.settings.mediaSide = "end";
  const gallery = instantiatePreset("gallery", 1);
  const faq = instantiatePreset("faq", 1);
  faq.slots.entries![0]!.settings.label = "<script>unsafe</script>";
  sample.regions.body.push(split, gallery, faq);
  const html = renderStorefront(sample);
  assert.match(html, /class="split-section media-end"/);
  assert.match(html, /class="split-media".*class="split-copy"/);
  assert.match(html, /class="gallery-section"/);
  assert.match(html, /<details class="disclosure"/);
  assert.match(html, /<summary>&lt;script&gt;unsafe&lt;\/script&gt;<\/summary>/);
  assert.doesNotMatch(html, /<script>/);
  assert.doesNotMatch(html, /<details[^>]* open>/);
  assert.match(renderStorefront(sample, { editor: true }), /<details[^>]* open>/);
});

test("catalog renders semantic size tables, specifications and authored quotes", () => {
  const sample = createSample();
  const specs = instantiatePreset("specifications", 1);
  specs.settings.rows = [{ label: "Material", value: "<script>cotton</script>" }];
  const sizes = instantiatePreset("size-guide", 1);
  sizes.settings.rows = [{ label: "M", chest: "90", waist: "74" }];
  const quotes = instantiatePreset("testimonials", 1);
  quotes.settings.entries = [{ quote: "Merchant-provided quotation", author: "Customer" }];
  sample.regions.body.push(specs, sizes, quotes);
  const html = renderStorefront(sample);
  assert.match(html, /<dt>Material<\/dt><dd>&lt;script&gt;cotton/);
  assert.match(html, /<th scope="row">M<\/th>/);
  assert.match(html, /<blockquote>Merchant-provided quotation<\/blockquote>/);
  assert.doesNotMatch(html, /<script>/);
});

test("rich content escapes raw HTML and slider navigation remains native", () => {
  const sample = createSample();
  const rich = instantiatePreset("rich-text", 1);
  rich.slots.body![0]!.settings.body = parseRichText("## Heading\n**Bold** <script>unsafe</script>\n- List\n- [Read](https://example.com/)");
  const slider = instantiatePreset("slider", 1);
  const marquee = instantiatePreset("scrolling-marquee", 1);
  sample.regions.body.push(rich, slider, marquee);
  const html = renderStorefront(sample);
  assert.match(html, /<strong>Bold<\/strong>/);
  assert.match(html, /&lt;script&gt;unsafe&lt;\/script&gt;/);
  assert.match(html, /<ul><li>List<\/li>/);
  assert.match(html, /href="https:\/\/example.com\//);
  assert.match(html, /aria-label="Next slide"/);
  assert.match(html, /aria-hidden="true"[^>]*>/);
  assert.match(html, /Pause scrolling/);
  assert.doesNotMatch(html, /<script>/);
});

test("authored global sections replace demo shell and escape navigation labels", () => {
  const doc = createSample();
  const header = instantiatePreset("header", 1);
  header.settings.brand = "My Shop";
  header.settings.links = [{ label: "<Products>", url: "https://example.com/products" }];
  const footer = instantiatePreset("footer", 1);
  footer.settings.copyright = "My Shop copyright";
  doc.regions.header.push(header);
  doc.regions.footer.push(footer);
  const html = renderStorefront(doc);
  assert.match(html, /class="store-header"/);
  assert.match(html, /href="https:\/\/example.com\/products"/);
  assert.match(html, /&lt;Products&gt;/);
  assert.match(html, /class="store-footer"/);
  assert.match(html, /My Shop copyright/);
  assert.doesNotMatch(html, /<header class="top">|<footer class="foot">/);
});

test("tabs render native radio controls and editable nested panels", () => {
 const doc = createSample();
 doc.regions.body.push(instantiatePreset("tabs",1));
 const html = renderStorefront(doc);
 assert.match(html,/class="tab-radio"/);
 assert.match(html,/class="tab-content"/);
 assert.match(renderStorefront(doc,{editor:true}),/class="tab-panel"/);
});

test("interactive components render deterministic time and safe modal content", () => {
 const doc=createSample();
 const countdown=instantiatePreset("countdown",1);
 countdown.slots.body![1]!.settings.endsAt="2030-01-02T00:00:00.000Z";
 const popup=instantiatePreset("popup-content",1);
 popup.slots.body![0]!.settings.label="<script>unsafe</script>";
 doc.regions.body.push(countdown,popup,instantiatePreset("tooltip-content",1));
 const html=renderStorefront(doc,{now:Date.parse("2030-01-01T00:00:00.000Z")});
 assert.match(html,/<strong>01<\/strong><small>Days/);
 assert.match(html,/<dialog id=/);
 assert.match(html,/&lt;script&gt;unsafe&lt;\/script&gt;/);
 assert.match(html,/role="tooltip"/);
 assert.match(renderStorefront(doc,{now:Date.parse("2030-01-03T00:00:00.000Z")}),/Offer ended/);
 assert.doesNotMatch(renderStorefront(doc,{editor:true}),/<script>/);
});

test("commerce fixture previews never leak sample products into an unconfigured public store",()=>{const doc=createSample();doc.regions.body.push(instantiatePreset("product-grid",1),instantiatePreset("featured-product",1),instantiatePreset("collection-grid",1));const preview=renderStorefront(doc,{editor:true});assert.match(preview,/Sample daypack/);assert.match(preview,/\$79\.00/);assert.match(preview,/disabled type="button"/);assert.doesNotMatch(renderStorefront(doc),/Sample daypack/);});

test("renders video, form, newsletter, share-button, before-after, product-comparison and responsive visibility", () => {
  const doc = createSample();
  const makeNode = (type: string, settings: Record<string, unknown>, slots: Record<string, any[]> = {}, responsive: Record<string, any> = {}) => ({
    id: `${type}-1`,
    type,
    schemaVersion: 1,
    enabled: true,
    settings,
    responsive,
    bindings: {},
    slots,
  });

  const videoSection = makeNode("video-section", { heading: "Watch", aspect: "16:9" }, {
    media: [
      makeNode("video", {
        asset: "https://example.com/video.mp4",
        mobileAsset: "https://example.com/video-mobile.mp4",
        poster: "https://example.com/poster.jpg",
        captions: "https://example.com/captions.vtt",
        label: "Product tour",
        playback: "manual",
      }),
    ],
  });

  const newsletter = makeNode("newsletter", { title: "Join us" }, {
    form: [
      makeNode("form", { action: "newsletter", submitLabel: "Subscribe", successText: "Subscribed" }, {
        fields: [
          makeNode("input", { key: "email", label: "Email", kind: "email", required: true }),
          makeNode("input", { key: "topic", label: "Topic", kind: "select", choices: [{ value: "gear", label: "Gear" }] }),
          makeNode("input", { key: "agree", label: "I agree", kind: "checkbox" }),
        ],
      }),
    ],
  });

  const mobileImg = makeNode("image", {
    asset: sampleAsset,
    mobileAsset: "https://example.com/mobile.jpg",
    alt: "Trail",
    decorative: false,
    fit: "cover",
    ratio: "4:3",
  }, {}, { mobile: { visible: false } });

  const share = makeNode("share-button", { label: "Share page" });
  const compare = makeNode("before-after", { before: sampleAsset, after: "https://example.com/after.jpg", label: "Compare", start: 40 });
  const prodCompare = makeNode("product-comparison", { products: ["fixture:pack"] });
  const customHtml = makeNode("custom-html", { body: parseRichText("Safe **HTML** <script>bad</script>") });
  const mapSec = makeNode("map", { label: "Flagship", address: "123 Trail Way" });

  doc.regions.body.push(videoSection, newsletter, mobileImg, share, compare, prodCompare, customHtml, mapSec);

  const storefrontHtml = renderStorefront(doc);
  assert.match(storefrontHtml, /<video class="video-media"/);
  assert.match(storefrontHtml, /<track kind="captions"/);
  assert.match(storefrontHtml, /<source media="\(max-width:639px\)" srcset="https:\/\/example\.com\/mobile\.jpg"/);
  assert.match(storefrontHtml, /data-hide-0="true"/);
  assert.match(storefrontHtml, /<label for="field-input-1">Email<\/label>/);
  assert.match(storefrontHtml, /<select id="field-input-1"/);
  assert.match(storefrontHtml, /data-share-button/);
  assert.match(storefrontHtml, /type="range" min="0" max="100" value="40"/);
  assert.match(storefrontHtml, /<strong>HTML<\/strong>/);
  assert.match(storefrontHtml, /&lt;script&gt;bad&lt;\/script&gt;/);
  assert.match(storefrontHtml, /123 Trail Way/);

  const editorHtml = renderStorefront(doc, { editor: true });
  assert.match(editorHtml, /Compare products/);
  assert.match(editorHtml, /<button class="cta primary" type="button" disabled>Subscribe<\/button>/);
  assert.doesNotMatch(editorHtml, /<script>/);
});
