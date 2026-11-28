import { z } from "zod";
import { validateDocument } from "@commerce-studio/schema";
import type {
  Definition,
  Document,
  Node,
  Registry,
} from "@commerce-studio/schema";

const content = [
  "heading",
  "paragraph",
  "button",
  "link",
  "group",
  "row",
  "column",
  "grid",
  "spacer",
  "divider",
  "badge",
  "icon",
  "image",
  "accordion",
  "review",
  "icon-button",
  "button-group",
  "social-icons",
  "rich-text",
  "marquee",
  "tabs",
  "countdown",
  "popup",
  "tooltip",
  "video",
  "form",
  "input",
  "share-button",
  "embed",
];
const axis = z.enum(["start", "center", "end", "stretch"]);
const nullableId = z.uuid().nullable();
const href = z.union([
  z.strictObject({ pageId: z.uuid() }),
  z.url({ protocol: /^(https|mailto|tel)$/ }),
  z.null(),
]);
const background = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("none") }),
  z.strictObject({
    kind: z.enum(["image", "video"]),
    asset: nullableId,
    mobileAsset: nullableId.optional(),
  }),
]);
const textBinding = {
  expectedType: "text",
  fields: { page: ["title", "description"], site: ["name"] },
} as const;

const richRun = z.strictObject({
  text: z.string().max(5000), strong: z.boolean().optional(), em: z.boolean().optional(),
  link: z.url({ protocol: /^(https|mailto|tel)$/ }).optional(),
});
const richRuns = z.array(richRun).max(100);
export const richBody = z.array(z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("paragraph"), runs: richRuns }),
  z.strictObject({ kind: z.literal("heading"), level: z.number().int().min(2).max(6), runs: richRuns }),
  z.strictObject({ kind: z.literal("list"), ordered: z.boolean(), items: z.array(richRuns).min(1).max(50) }),
])).max(100).refine(value => new TextEncoder().encode(JSON.stringify(value)).length <= 65536, "Rich text exceeds 64 KiB");
export type RichBody = z.infer<typeof richBody>;

// This deliberately limited, reversible text notation never interprets raw HTML.
export function parseRichText(source: string): RichBody {
  const inline = (line: string): z.infer<typeof richRuns> => {
    const runs: z.infer<typeof richRuns> = [];
    const token = /\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|\[([^\]\n]+)\]\(([^\s()]+)\)/g;
    let last = 0;
    for (const match of line.matchAll(token)) {
      const index = match.index ?? 0;
      if (index > last) runs.push({ text: line.slice(last, index) });
      if (match[1] !== undefined) runs.push({ text: match[1], strong: true });
      else if (match[2] !== undefined) runs.push({ text: match[2], em: true });
      else {
        const url = URL.parse(match[4] ?? "");
        if (!url || !["https:", "mailto:", "tel:"].includes(url.protocol)) throw Error("Rich text links must use HTTPS, mailto or tel.");
        runs.push({ text: match[3] ?? "", link: url.href });
      }
      last = index + match[0].length;
    }
    if (last < line.length) runs.push({ text: line.slice(last) });
    return runs;
  };
  const body: RichBody = [];
  for (const line of source.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const heading = /^(#{2,6}) (.*)$/.exec(line);
    const list = /^(-|\d+\.) (.*)$/.exec(line);
    if (heading) body.push({ kind: "heading", level: heading[1]!.length, runs: inline(heading[2]!) });
    else if (list) {
      const ordered = list[1] !== "-";
      const prior = body.at(-1);
      if (prior?.kind === "list" && prior.ordered === ordered) prior.items.push(inline(list[2]!));
      else body.push({ kind: "list", ordered, items: [inline(list[2]!)] });
    } else body.push({ kind: "paragraph", runs: inline(line) });
  }
  return richBody.parse(body);
}
export function formatRichText(value: unknown): string {
  const parsed = richBody.safeParse(value);
  if (!parsed.success) return "";
  const inline = (runs: z.infer<typeof richRuns>) => runs.map(run => {
    let text = run.text;
    if (run.strong) text = "**" + text + "**";
    if (run.em) text = "*" + text + "*";
    if (run.link) text = "[" + text + "](" + run.link + ")";
    return text;
  }).join("");
  return parsed.data.map(block => block.kind === "list"
    ? block.items.map((item, i) => (block.ordered ? (i + 1) + ". " : "- ") + inline(item)).join("\n")
    : (block.kind === "heading" ? "#".repeat(block.level) + " " : "") + inline(block.runs)).join("\n\n");
}

const menuLink = z.strictObject({ label: z.string().min(1).max(250), url: z.url({ protocol: /^(https|mailto|tel)$/ }) });
const layoutSettings = {
  flow: z.enum(["row", "column", "grid"]),
  gap: z.number().int().min(0).max(96),
  alignment: axis,
  distribution: z.enum(["start", "center", "end", "space-between"]),
  wrap: z.boolean(),
  columns: z.number().int().min(1).max(12),
};
const containerDefinition = {
  kind: "block",
  version: 1,
  settings: layoutSettings,
  responsive: ["flow", "gap", "alignment", "distribution", "wrap", "columns"],
  slots: { children: { accepts: content, min: 0, max: 50 } },
} satisfies Definition;

const resourceId = z.string().regex(/^[a-z][a-z0-9-]*:[a-zA-Z0-9_-]+$/).max(250).nullable();
const productCardParts = ["product-image","product-title","product-price","product-description","product-rating","product-sku","stock-status","vendor","discount"];
const commerceSettings: Record<string, Record<string,z.ZodType>> = {
  "product-image": {ratio: z.enum(["auto","1:1","4:3"]), fit: z.enum(["cover","contain"])},
  "product-title": {level: z.number().int().min(1).max(6), linkToProduct: z.boolean()},
  "product-price": {showCompareAt: z.boolean()},
  "product-description": {truncate: z.number().int().min(0).max(500)},
  "product-rating": {showCount: z.boolean()},
  "product-sku": {prefix: z.string().max(250)},
  "stock-status": {availableText: z.string().max(250), unavailableText: z.string().max(250)},
  "vendor": {prefix: z.string().max(250)},
  "discount": {mode: z.enum(["percent","amount"])},
  "variant-picker": {display: z.enum(["buttons","select"]), showUnavailable: z.boolean()},
  "quantity": {minimum: z.number().int().min(1).max(99), maximum: z.number().int().min(1).max(99), step: z.number().int().min(1).max(99)},
  "add-to-cart": {label: z.string().max(250), quantity: z.number().int().min(1).max(99)},
  "collection-image": {ratio: z.enum(["auto","1:1","4:3"]), fit: z.enum(["cover","contain"])},
  "collection-title": {level: z.number().int().min(1).max(6), linkToCollection: z.boolean()},
  "collection-description": {truncate: z.number().int().min(0).max(500)},
  "collection-link": {label: z.string().max(250)},
};
export const commerceDefaults: Record<string, Node["settings"]> = {"product-image":{"ratio":"1:1","fit":"contain"},"product-title":{"level":2,"linkToProduct":true},"product-price":{"showCompareAt":true},"product-description":{"truncate":0},"product-rating":{"showCount":true},"product-sku":{"prefix":"SKU: "},"stock-status":{"availableText":"In stock","unavailableText":"Sold out"},"vendor":{"prefix":""},"discount":{"mode":"percent"},"variant-picker":{"display":"select","showUnavailable":true},"quantity":{"minimum":1,"maximum":10,"step":1},"add-to-cart":{"label":"Add to cart","quantity":1},"collection-image":{"ratio":"4:3","fit":"cover"},"collection-title":{"level":2,"linkToCollection":true},"collection-description":{"truncate":0},"collection-link":{"label":"View collection"}};
const hexColor = z.string().regex(/^#[\da-f]{6}$/i).nullable();
export const styleSettings = {
  visible: z.boolean(),
  widthMode: z.enum(["fit", "fill", "fixed"]),
  fixedWidth: z.number().int().min(1).max(1920),
  selfAlign: z.enum(["auto", "start", "center", "end", "stretch"]),
  scheme: z.enum(["inherit", "base", "inverse", "accent"]),
  textTone: z.enum(["inherit", "default", "muted", "accent"]),
  textAlign: z.enum(["inherit", "start", "center", "end"]),
  typographyRole: z.enum(["inherit", "body", "heading", "label"]),
  surfaceColor: hexColor,
  textColor: hexColor,
  overlayColor: hexColor,
  fontSize: z.number().int().min(12).max(96),
  fontWeight: z.enum(["inherit", "normal", "medium", "semibold", "bold"]),
  borderStyle: z.enum(["none", "solid"]),
  borderColor: hexColor,
  borderWidth: z.number().int().min(0).max(4),
  radius: z.enum(["inherit", "none", "sm", "md", "lg", "pill"]),
  shadow: z.enum(["inherit", "none", "sm", "md"]),
  padding: z.number().int().min(0).max(64),
} satisfies Record<string, z.ZodType>;

function withStyle(def: Definition): Definition {
  return {
    ...def,
    settings: { ...styleSettings, ...def.settings },
    responsive: Array.from(new Set([...(def.responsive ?? []), "visible", "widthMode", "fixedWidth", "selfAlign", "fontSize", "padding"])),
  };
}

export const registry: Registry = new Map<string, Definition>((([
  [
    "hero",
    {
      kind: "section",
      version: 1,
      regions: ["body"],
      settings: {
        minHeight: z.number().int().min(160).max(900),
        background,
        alignment: axis,
        overlayOpacity: z.number().int().min(0).max(80),
      },
      responsive: ["minHeight", "alignment"],
      slots: { foreground: { accepts: content, min: 1, max: 20 } },
    },
  ],
  [
    "custom-layout",
    {
      kind: "section",
      version: 1,
      regions: ["body"],
      settings: {
        width: z.enum(["contained", "full"]),
        flow: z.enum(["row", "column", "grid"]),
        gap: z.number().int().min(0).max(96),
        alignment: axis,
        distribution: z.enum(["start", "center", "end", "space-between"]),
        wrap: z.boolean(),
        columns: z.number().int().min(1).max(12),
      },
      responsive: ["width", "flow", "gap", "alignment", "distribution", "wrap", "columns"],
      slots: { body: { accepts: content, min: 0, max: 50 } },
    },
  ],
  [
    "image-with-text",
    {
      kind: "section",
      version: 1,
      regions: ["body"],
      settings: {
        mediaSide: z.enum(["start", "end"]),
        ratio: z.enum(["1:1", "4:3", "16:9"]),
      },
      responsive: ["ratio"],
      slots: {
        content: { accepts: content, min: 1, max: 12 },
        media: { accepts: ["image"], min: 1, max: 1 },
      },
    },
  ],
  [
    "gallery",
    {
      kind: "section",
      version: 1,
      regions: ["body"],
      settings: {
        columns: z.number().int().min(1).max(4),
        gap: z.number().int().min(0).max(64),
      },
      responsive: ["columns", "gap"],
      slots: { media: { accepts: ["image"], min: 1, max: 24 } },
    },
  ],
  [
    "faq",
    {
      kind: "section",
      version: 1,
      regions: ["body"],
      settings: { heading: z.string().max(250) },
      slots: { entries: { accepts: ["accordion"], min: 1, max: 20 } },
    },
  ],
  [
    "accordion",
    {
      kind: "block",
      version: 1,
      settings: { label: z.string().max(250), defaultOpen: z.boolean() },
      slots: { body: { accepts: content, min: 1, max: 12 } },
    },
  ],
  ["header", {
    kind: "section", version: 1, regions: ["header"], singleton: true,
    settings: { brand: z.string().max(250), logo: nullableId, sticky: z.boolean(), links: z.array(menuLink).max(12) },
    slots: { extras: { accepts: content, min: 0, max: 4 } },
  }],
  ["footer", {
    kind: "section", version: 1, regions: ["footer"], singleton: true,
    settings: { brand: z.string().max(250), copyright: z.string().max(250), links: z.array(menuLink).max(12), legalLinks: z.array(menuLink).max(12) },
    slots: { extras: { accepts: content, min: 0, max: 12 } },
  }],
  ["testimonials", {
    kind: "section", version: 1, regions: ["body"],
    settings: {
      entries: z.array(z.strictObject({ quote: z.string().max(5000), author: z.string().max(250) })).min(1).max(12),
      columns: z.number().int().min(1).max(3),
    },
    responsive: ["columns"],
  }],
  ["specifications", {
    kind: "section", version: 1, regions: ["body"],
    settings: { rows: z.array(z.strictObject({ label: z.string().max(250), value: z.string().max(5000) })).max(30) },
  }],
  ["size-guide", {
    kind: "section", version: 1, regions: ["body"],
    settings: {
      unit: z.enum(["cm", "in"]),
      rows: z.array(z.strictObject({ label: z.string().max(250), chest: z.string().max(250), waist: z.string().max(250) })).max(30),
    },
  }],
  ["logo-list", {
    kind: "section", version: 1, regions: ["body"],
    settings: { columns: z.number().int().min(1).max(6) },
    responsive: ["columns"],
    slots: { images: { accepts: ["image"], min: 1, max: 16 } },
  }],
  ["review", {
    kind: "block", version: 1,
    settings: { quote: z.string().max(5000), author: z.string().max(250) },
  }],
  ["icon-button", {
    kind: "block", version: 1,
    settings: { icon: z.enum(["star", "check", "arrow", "heart"]), label: z.string().max(250), href },
    bindings: { label: textBinding },
  }],
  ["button-group", {
    kind: "block", version: 1,
    settings: { gap: z.number().int().min(0).max(96), alignment: z.enum(["start", "center", "end"]) },
    responsive: ["gap", "alignment"],
    slots: { actions: { accepts: ["button", "icon-button"], min: 1, max: 4 } },
  }],
  ["social-icons", {
    kind: "block", version: 1,
    settings: {
      channels: z.array(z.strictObject({
        channel: z.enum(["Instagram", "Facebook", "YouTube", "TikTok", "Pinterest", "LinkedIn", "X", "Threads"]),
        url: z.url({ protocol: /^https$/ }),
      })).max(8),
      size: z.number().int().min(16).max(48),
    },
    responsive: ["size"],
  }],
  ["rich-text", {
    kind: "block", version: 1, settings: { body: richBody },
  }],
  ["marquee", {
    kind: "block", version: 1,
    settings: { messages: z.array(z.string().min(1).max(250)).min(1).max(8), rate: z.number().int().min(10).max(60), pause: z.boolean() },
  }],
  ["slider", {
    kind: "section", version: 1, regions: ["body"],
    settings: { loop: z.boolean() },
    slots: { slides: { accepts: ["group"], min: 1, max: 12 } },
  }],
  ["tabs", {
    kind: "block", version: 1, settings: {},
    slots: { panels: { accepts: ["tab-panel"], min: 2, max: 6 } },
  }],
  ["tab-panel", {
    kind: "block", version: 1, settings: { title: z.string().max(250) },
    slots: { body: { accepts: content.filter(type => type !== "tab-panel" && type !== "tabs"), min: 1, max: 12 } },
  }],
  ["countdown", {
    kind: "block", version: 1,
    settings: { endsAt: z.iso.datetime().nullable(), finishedText: z.string().max(250) },
  }],
  ["popup", {
    kind: "block", version: 1,
    settings: { label: z.string().max(250) },
    slots: { panel: { accepts: content, min: 1, max: 8 } },
  }],
  ["tooltip", {
    kind: "block", version: 1,
    settings: { label: z.string().max(250), text: z.string().max(160) },
  }],
  ...(["product-image","product-title","product-price","product-description","product-rating","product-sku","stock-status","vendor","discount","variant-picker","quantity","add-to-cart"].map(type => [type, {kind:"block",version:1,settings: commerceSettings[type]!}] as [string, Definition])),
  ...(["collection-image","collection-title","collection-description","collection-link"].map(type => [type, {kind:"block",version:1,settings: commerceSettings[type]!}] as [string, Definition])),
  ["product-grid", {kind:"section",version:1,regions:["body"],settings:{source: resourceId, limit:z.number().int().min(1).max(24),columns:z.number().int().min(1).max(4),sort:z.enum(["manual","created","sales"])},responsive:["columns"],slots:{card:{accepts:productCardParts,min:1,max:12}}}],
  ["product-carousel", {kind:"section",version:1,regions:["body"],settings:{source: resourceId,limit:z.number().int().min(1).max(24),visible:z.number().int().min(1).max(4)},responsive:["visible"],slots:{card:{accepts:productCardParts,min:1,max:12}}}],
  ["featured-product", {kind:"section",version:1,regions:["body"],settings:{product:resourceId,mediaSide:z.enum(["start","end"])},slots:{details:{accepts:["product-image","product-title","product-price","product-description","product-rating","product-sku","stock-status","vendor","discount","variant-picker","quantity","add-to-cart"],min:1,max:16}}}],
  ["collection-grid", {kind:"section",version:1,regions:["body"],settings:{collections:z.array(resourceId.unwrap()).max(24),columns:z.number().int().min(1).max(4)},responsive:["columns"],slots:{card:{accepts:["collection-image","collection-title","collection-description","collection-link"],min:1,max:4}}}],
  ["collection-carousel", {kind:"section",version:1,regions:["body"],settings:{collections:z.array(resourceId.unwrap()).max(24),visible:z.number().int().min(1).max(4)},responsive:["visible"],slots:{card:{accepts:["collection-image","collection-title","collection-description","collection-link"],min:1,max:4}}}],
  ["collection-banner", {kind:"section",version:1,regions:["body"],settings:{collection:resourceId},slots:{card:{accepts:["collection-image","collection-title","collection-description","collection-link"],min:1,max:4}}}],
  ["group", containerDefinition],
  ["row", containerDefinition],
  ["column", containerDefinition],
  ["grid", containerDefinition],
  [
    "spacer",
    {
      kind: "block",
      version: 1,
      settings: { space: z.number().int().min(0).max(128) },
      responsive: ["space"],
    },
  ],
  [
    "divider",
    {
      kind: "block",
      version: 1,
      settings: {
        thickness: z.number().int().min(1).max(8),
        orientation: z.enum(["horizontal", "vertical"]),
      },
    },
  ],
  [
    "icon",
    {
      kind: "block",
      version: 1,
      settings: {
        key: z.enum(["star", "check", "arrow", "heart"]),
        size: z.number().int().min(12).max(96),
        label: z.string().max(250),
      },
      responsive: ["size"],
    },
  ],
  [
    "badge",
    {
      kind: "block",
      version: 1,
      settings: {
        text: z.string().max(250),
        tone: z.enum(["neutral", "accent", "success"]),
        placement: z.enum(["flow", "corner"]),
        cornerInline: z.enum(["start", "end"]),
        cornerBlock: z.enum(["start", "end"]),
      },
      bindings: { text: textBinding },
    },
  ],
  [
    "link",
    {
      kind: "block",
      version: 1,
      settings: { label: z.string().max(250), href, newTab: z.boolean() },
      bindings: { label: textBinding },
    },
  ],
  [
    "announcement",
    {
      kind: "section",
      version: 1,
      regions: ["header", "body"],
      settings: { text: z.string().max(250), href },
      bindings: { text: textBinding },
    },
  ],
  [
    "promotional-banner",
    {
      kind: "section",
      version: 1,
      regions: ["body"],
      settings: {
        background,
        overlayOpacity: z.number().int().min(0).max(80),
        width: z.enum(["contained", "full"]),
      },
      responsive: ["width"],
      slots: { foreground: { accepts: content, min: 1, max: 12 } },
    },
  ],
  [
    "heading",
    {
      kind: "block",
      version: 1,
      settings: {
        text: z.string().max(250),
        level: z.number().int().min(1).max(6),
        scale: z.enum(["heading", "body", "label"]),
      },
      bindings: { text: textBinding },
    },
  ],
  [
    "paragraph",
    {
      kind: "block",
      version: 1,
      settings: {
        text: z.string().max(5000),
        alignment: z.enum(["start", "center", "end"]),
      },
      responsive: ["alignment"],
      bindings: { text: textBinding },
    },
  ],
  [
    "button",
    {
      kind: "block",
      version: 1,
      settings: {
        label: z.string().max(250),
        href,
        style: z.enum(["primary", "secondary", "text"]),
        newTab: z.boolean(),
      },
      bindings: { label: textBinding },
    },
  ],
  [
    "image",
    {
      kind: "block",
      version: 1,
      settings: {
        asset: nullableId,
        mobileAsset: nullableId,
        alt: z.string().max(250).nullable(),
        decorative: z.boolean(),
        fit: z.enum(["cover", "contain", "original", "smart"]),
        ratio: z.enum(["auto", "1:1", "3:4", "4:5", "4:3", "16:9", "9:16"]),
        focalX: z.number().int().min(0).max(100),
        focalY: z.number().int().min(0).max(100),
      },
      responsive: ["fit", "ratio", "focalX", "focalY"],
    },
  ],
  ["video", {
    kind: "block", version: 1,
    settings: {
      asset: z.url({ protocol: /^https$/ }).nullable(),
      mobileAsset: z.url({ protocol: /^https$/ }).nullable(),
      poster: z.url({ protocol: /^https$/ }).nullable(),
      captions: z.url({ protocol: /^https$/ }).nullable(),
      label: z.string().max(250),
      playback: z.enum(["controls", "muted-loop"]),
    },
  }],
  ["video-section", {
    kind: "section", version: 1, regions: ["body"],
    settings: { heading: z.string().max(250), aspect: z.enum(["16:9", "4:3", "1:1"]) },
    slots: { media: { accepts: ["video"], min: 1, max: 1 } },
  }],
  ["form", {
    kind: "block", version: 1,
    settings: {
      action: z.enum(["contact", "newsletter"]),
      submitLabel: z.string().max(250),
      successText: z.string().max(250),
    },
    slots: { fields: { accepts: ["input"], min: 1, max: 12 } },
  }],
  ["input", {
    kind: "block", version: 1,
    settings: {
      kind: z.enum(["text", "email", "tel", "textarea", "select", "checkbox"]),
      key: z.string().max(80),
      label: z.string().max(250),
      placeholder: z.string().max(250),
      required: z.boolean(),
      choices: z.array(z.strictObject({ value: z.string().max(100), label: z.string().max(250) })).max(30),
    },
  }],
  ["newsletter", {
    kind: "section", version: 1, regions: ["body", "footer"],
    settings: { title: z.string().max(250) },
    slots: { form: { accepts: ["form", "heading", "paragraph"], min: 1, max: 4 } },
  }],
  ["share-button", {
    kind: "block", version: 1,
    settings: { label: z.string().max(250) },
  }],
  ["embed", {
    kind: "block", version: 1,
    settings: { label: z.string().max(250), ratio: z.enum(["16:9", "4:3", "1:1"]) },
  }],
  ["before-after", {
    kind: "section", version: 1, regions: ["body"],
    settings: {
      before: nullableId,
      after: nullableId,
      label: z.string().max(250),
      start: z.number().int().min(0).max(100),
    },
  }],
  ["map", {
    kind: "section", version: 1, regions: ["body"],
    settings: { label: z.string().max(250), address: z.string().max(500) },
  }],
  ["blog-posts", {
    kind: "section", version: 1, regions: ["body"],
    settings: { heading: z.string().max(250), columns: z.number().int().min(1).max(4) },
    responsive: ["columns"],
  }],
  ["parallax-hero", {
    kind: "section", version: 1, regions: ["body"],
    settings: {
      minHeight: z.number().int().min(160).max(900),
      background,
      alignment: axis,
      overlayOpacity: z.number().int().min(0).max(80),
    },
    responsive: ["minHeight", "alignment"],
    slots: { foreground: { accepts: content, min: 1, max: 20 } },
  }],
] as [string, Definition][]).map(([key, def]) => [key, withStyle(def)])));

type Blueprint = Omit<Node, "id" | "slots"> & {
  slots: Record<string, Blueprint[]>;
};
function blueprint(
  type: string,
  settings: Node["settings"],
  slots: Blueprint["slots"] = {},
): Blueprint {
  return {
    type,
    schemaVersion: 1,
    enabled: true,
    settings,
    slots,
    bindings: {},
    responsive: {},
  };
}
const hero = blueprint(
  "hero",
  {
    minHeight: 360,
    background: { kind: "none" },
    alignment: "center",
    overlayOpacity: 0,
  },
  {
    foreground: [
      blueprint(
        "group",
        { flow: "column", gap: 16, alignment: "center" },
        {
          children: [
            blueprint("heading", {
              text: "Heading",
              level: 2,
              scale: "heading",
            }),
            blueprint("button", {
              label: "Shop now",
              href: null,
              style: "primary",
              newTab: false,
            }),
          ],
        },
      ),
    ],
  },
);
hero.responsive.mobile = { minHeight: 320 };

const presetImage = () => blueprint("image", {
  asset: "6d2822a9-2c12-4c55-9465-d7889f6bc989",
  alt: "Mountain peaks under clouds",
  fit: "cover",
  ratio: "4:3",
});
const gallery = blueprint("gallery", { columns: 3, gap: 16 }, { media: [presetImage()] });
gallery.responsive = { mobile: { columns: 2 }, tablet: { columns: 3 }, desktop: { columns: 4 } };
const titleBlock = (text: string) => blueprint("heading", { text, level: 2, scale: "heading" });
const copyBlock = (text: string) => blueprint("paragraph", { text, alignment: "start" });
const actionBlock = (label: string) => blueprint("button", { label, href: null, style: "primary", newTab: false });
const columnBlock = (children: Blueprint[]) => blueprint("column", { flow: "column", gap: 16, alignment: "start" }, { children });
const layoutPreset = (id: string, children: Blueprint[]) => ({
  id, version: 1, root: blueprint("custom-layout", { width: "contained", flow: "column" }, { body: children }),
});
const rowBlock = (children: Blueprint[]) => {
  const row = blueprint("row", { flow: "row", gap: 24, alignment: "stretch", wrap: true }, { children });
  row.responsive = { mobile: { flow: "column" }, tablet: { flow: "row" } };
  return row;
};
const gridBlock = (children: Blueprint[], columns: number) => {
  const grid = blueprint("grid", { flow: "grid", gap: 24, alignment: "stretch", columns }, { children });
  grid.responsive = { mobile: { columns: 1 }, tablet: { columns: Math.min(columns, 2) }, desktop: { columns } };
  return grid;
};
const testimonials = blueprint("testimonials", { entries: [{ quote: "", author: "" }], columns: 3 });
testimonials.responsive = { mobile: { columns: 1 }, tablet: { columns: 2 }, desktop: { columns: 3 } };
const logos = blueprint("logo-list", { columns: 6 }, { images: [blueprint("image", { asset: null, fit: "contain", ratio: "4:3", alt: null })] });
logos.responsive = { mobile: { columns: 2 }, tablet: { columns: 4 }, desktop: { columns: 6 } };
const slide = (heading: string, copy: string) => blueprint("group", { flow: "column", alignment: "center", gap: 16 }, {
  children: [titleBlock(heading), copyBlock(copy), actionBlock("Explore")],
});
const headerPreset = () => blueprint("header", { brand: "Your store", logo: null, sticky: false, links: [] }, { extras: [] });
const footerPreset = (extras: Blueprint[] = []) => blueprint("footer", { brand: "Your store", copyright: "", links: [], legalLinks: [] }, { extras });
const tabPanel = (title: string) => blueprint("tab-panel", {title}, {body: [copyBlock("Add your content here.")]});
const commerceBlock = (type:string) => blueprint(type, commerceDefaults[type]!);
const productCard = () => ["product-image","product-title","product-price"].map(commerceBlock);
const collectionCard = () => ["collection-image","collection-title","collection-description","collection-link"].map(commerceBlock);
const productGrid = (id:string,sort="manual",limit=8) => ({id,version:1,root:blueprint("product-grid",{source:null,limit,columns:3,sort},{card:productCard()})});
const presets = [
  productGrid("product-grid"), productGrid("bestsellers","sales"), productGrid("new-arrivals","created"), productGrid("featured-collection","manual",4),
  {id:"product-carousel",version:1,root:blueprint("product-carousel",{source:null,limit:8,visible:3},{card:productCard()})},
  {id:"featured-product",version:1,root:blueprint("featured-product",{product:null,mediaSide:"start"},{details:["product-image","product-title","product-price","product-description","stock-status","variant-picker","quantity","add-to-cart"].map(commerceBlock)})},
  {id:"collection-grid",version:1,root:blueprint("collection-grid",{collections:[],columns:3},{card:collectionCard()})},
  {id:"collection-carousel",version:1,root:blueprint("collection-carousel",{collections:[],visible:3},{card:collectionCard()})},
  {id:"collection-banner",version:1,root:blueprint("collection-banner",{collection:null},{card:collectionCard()})},
  layoutPreset("countdown", [titleBlock("Limited-time offer"), blueprint("countdown", {endsAt: null, finishedText: "Offer ended"}), actionBlock("Explore")]),
  layoutPreset("popup-content", [blueprint("popup", {label: "More information"}, {panel: [copyBlock("Add your information here.")]})]),
  layoutPreset("tooltip-content", [titleBlock("Helpful information"), blueprint("tooltip", {label: "More info", text: "Add helpful information here."})]),
  layoutPreset("tabs", [blueprint("tabs", {}, {panels: [tabPanel("Overview"), tabPanel("Details")]})]),
  layoutPreset("collapsible-content", [blueprint("accordion", {label: "Read more", defaultOpen: true}, {body: [copyBlock("Add your content here.")]})]),
  { id: "header", version: 1, root: headerPreset() },
  { id: "navigation", version: 1, root: headerPreset() },
  { id: "footer", version: 1, root: footerPreset() },
  { id: "footer-links", version: 1, root: footerPreset([titleBlock("Useful links")]) },
  { id: "social-links", version: 1, root: footerPreset([blueprint("social-icons", { channels: [], size: 24 })]) },
  { id: "copyright", version: 1, root: blueprint("footer", { brand: "", copyright: "", links: [], legalLinks: [] }, { extras: [] }) },
  { id: "slider", version: 1, root: blueprint("slider", { loop: false }, { slides: [
    slide("Discover something new", "Introduce your collection."),
    slide("Made for you", "Share what makes your brand different."),
  ] }) },
  layoutPreset("rich-text", [blueprint("rich-text", { body: parseRichText("## Our story\nShare the inspiration behind your brand.") })]),
  layoutPreset("scrolling-marquee", [blueprint("marquee", { messages: ["New arrivals", "Discover the collection"], rate: 30, pause: true })]),
  layoutPreset("editorial-content", [titleBlock("Journal"), presetImage(), blueprint("rich-text", { body: parseRichText("Share an article or a product story.") })]),
  { id: "testimonials", version: 1, root: testimonials },
  { id: "specifications", version: 1, root: blueprint("specifications", { rows: [] }) },
  { id: "size-guide", version: 1, root: blueprint("size-guide", { unit: "cm", rows: [] }) },
  { id: "logo-list", version: 1, root: logos },
  layoutPreset("two-columns", [rowBlock([
    columnBlock([titleBlock("Our story"), copyBlock("Introduce your brand.")]),
    columnBlock([titleBlock("Our approach"), copyBlock("Describe what makes your products different.")]),
  ])]),
  layoutPreset("three-cards", [gridBlock(Array.from({ length: 3 }, (_, i) =>
    columnBlock([presetImage(), titleBlock("Collection " + (i + 1)), actionBlock("Explore")])), 3)]),
  layoutPreset("multirow", [
    rowBlock([presetImage(), columnBlock([titleBlock("Discover"), copyBlock("Tell your story."), actionBlock("Explore")])]),
    rowBlock([presetImage(), columnBlock([titleBlock("Learn more"), copyBlock("Introduce another collection.")])]),
  ]),
  layoutPreset("brand-story", [titleBlock("Our story"), copyBlock("Share the inspiration behind your brand."), presetImage()]),
  layoutPreset("spacer-section", [blueprint("spacer", { space: 24 })]),
  layoutPreset("badge-row", [rowBlock(["New", "Featured", "Explore"].map(text => blueprint("badge", { text, tone: "neutral" })))]),
  layoutPreset("two-actions", [titleBlock("Find your next favorite"), blueprint("button-group", { gap: 8, alignment: "start" }, {
    actions: [actionBlock("Explore"), blueprint("icon-button", { icon: "arrow", label: "Learn more", href: null })],
  })]),
  layoutPreset("social-links-content", [titleBlock("Follow us"), blueprint("social-icons", { channels: [], size: 24 })]),
  layoutPreset("quote-feature", [blueprint("review", { quote: "", author: "" })]),
  { id: "hero-split", version: 1, root: blueprint("hero", { minHeight: 360, background: { kind: "none" }, alignment: "stretch", overlayOpacity: 0 }, {
    foreground: [rowBlock([presetImage(), columnBlock([titleBlock("Explore the collection"), copyBlock("Find your next favorite."), actionBlock("Shop now")])])],
  }) },
  {
    id: "image-with-text",
    version: 1,
    root: blueprint("image-with-text", { mediaSide: "start", ratio: "4:3" }, {
      media: [presetImage()],
      content: [
        blueprint("heading", { text: "Made for everyday adventures", level: 2, scale: "heading" }),
        blueprint("paragraph", { text: "Explore thoughtful designs for your next journey.", alignment: "start" }),
        blueprint("button", { label: "Learn more", href: null, style: "primary", newTab: false }),
      ],
    }),
  },
  { id: "gallery", version: 1, root: gallery },
  {
    id: "faq",
    version: 1,
    root: blueprint("faq", { heading: "Frequently asked questions" }, {
      entries: [
        blueprint("accordion", { label: "Add a question", defaultOpen: false }, {
          body: [blueprint("paragraph", { text: "Add your answer here.", alignment: "start" })],
        }),
      ],
    }),
  },
  {
    id: "announcement",
    version: 1,
    root: blueprint("announcement", { text: "Welcome", href: null }),
  },
  {
    id: "promotional-banner",
    version: 1,
    root: blueprint(
      "promotional-banner",
      { background: { kind: "none" }, overlayOpacity: 0, width: "contained" },
      {
        foreground: [
          blueprint("heading", { text: "Discover what’s new", level: 2 }),
          blueprint("button", {
            label: "Explore",
            href: null,
            style: "secondary",
          }),
        ],
      },
    ),
  },
  { id: "hero-centered", version: 1, root: hero },
  {
    id: "custom-layout-empty",
    version: 1,
    root: blueprint(
      "custom-layout",
      { flow: "column", width: "contained" },
      { body: [] },
    ),
  },
  {
    id: "newsletter",
    version: 1,
    root: blueprint("newsletter", { title: "Subscribe for updates" }, {
      form: [
        blueprint("form", { action: "newsletter", submitLabel: "Subscribe", successText: "You are subscribed." }, {
          fields: [blueprint("input", { kind: "email", key: "email", label: "Email address", placeholder: "you@example.com", required: true, choices: [] })],
        }),
      ],
    }),
  },
  {
    id: "contact-form",
    version: 1,
    root: blueprint("custom-layout", { width: "contained", flow: "column" }, {
      body: [
        titleBlock("Get in touch"),
        blueprint("form", { action: "contact", submitLabel: "Send message", successText: "Message received." }, {
          fields: [
            blueprint("input", { kind: "text", key: "name", label: "Name", placeholder: "Your name", required: true, choices: [] }),
            blueprint("input", { kind: "email", key: "email", label: "Email", placeholder: "you@example.com", required: true, choices: [] }),
            blueprint("input", { kind: "textarea", key: "message", label: "Message", placeholder: "How can we help?", required: true, choices: [] }),
          ],
        }),
      ],
    }),
  },
  {
    id: "video-section",
    version: 1,
    root: blueprint("video-section", { heading: "Featured video", aspect: "16:9" }, {
      media: [blueprint("video", { asset: null, mobileAsset: null, poster: null, captions: null, label: "Featured video", playback: "controls" })],
    }),
  },
  {
    id: "before-after",
    version: 1,
    root: blueprint("before-after", { before: "6d2822a9-2c12-4c55-9465-d7889f6bc989", after: "6d2822a9-2c12-4c55-9465-d7889f6bc989", label: "Compare", start: 50 }),
  },
  {
    id: "map",
    version: 1,
    root: blueprint("map", { label: "Visit our store", address: "123 Market Street" }),
  },
] as const;

// The editor consumes the public preset descriptors directly.
function sectionRegion(type: string): keyof Document["regions"] {
  const regions = registry.get(type)?.regions;
  return regions?.includes("body") ? "body" : regions?.[0] ?? "body";
}
export const sectionPresets = presets.map(preset => ({ id: preset.id, version: preset.version, type: preset.root.type, region: sectionRegion(preset.root.type) }));
export function createNodeId(): string {
  // getRandomValues is available when Studio is viewed over HTTP on a local network.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
}

export function instantiatePreset(
  presetId: string,
  version: number,
  makeId = createNodeId,
): Node {
  const preset = presets.find(
    (item) => item.id === presetId && item.version === version,
  );
  if (!preset) throw new Error("Unknown preset or version");
  function instantiate(root: Blueprint): Node {
    return {
      ...root,
      id: makeId(),
      slots: Object.fromEntries(
        Object.entries(root.slots).map(([name, children]) => [
          name,
          children.map(instantiate),
        ]),
      ),
    };
  }

  const root = instantiate(structuredClone(preset.root));
  const document: Document = {
    schemaVersion: 1,
    regions: { header: [], body: [], footer: [] },
  };
  document.regions[sectionRegion(root.type)].push(root);
  const result = validateDocument(document, registry);
  if (!result.ok)
    throw new Error("Invalid preset: " + JSON.stringify(result.issues));
  return root;
}

// All editor surfaces use the same atomic structural move. A failed operation
// returns issues without altering the input document or allocating history.
export type DropPosition = "before" | "after" | "inside";

export function moveNode(
  document: Document,
  sourceId: string,
  targetId: string,
  position: DropPosition,
  slotName?: string,
): ReturnType<typeof validateDocument> {
  const invalid = (message: string): ReturnType<typeof validateDocument> => ({
    ok: false,
    issues: [{ path: "", code: "move", message }],
  });
  const checked = validateDocument(document, registry);
  if (!checked.ok) return checked;
  const draft = checked.document;
  function find(id: string, lists: Node[][]): { node: Node; siblings: Node[]; index: number } | undefined {
    for (const siblings of lists) {
      for (const [index, node] of siblings.entries()) {
        if (node.id === id) return { node, siblings, index };
        const child = find(id, Object.values(node.slots));
        if (child) return child;
      }
    }
  }
  const roots = Object.values(draft.regions);
  const source = find(sourceId, roots);
  const target = find(targetId, roots);
  if (!source || !target) return invalid("The drag source or target no longer exists");
  if (sourceId === targetId || find(targetId, Object.values(source.node.slots))) {
    return invalid("Cannot move a component inside its own subtree");
  }
  const slot = position === "inside"
    ? slotName ?? Object.keys(target.node.slots).find((name) =>
      registry.get(target.node.type)?.slots?.[name]?.accepts.includes(source.node.type))
    : undefined;
  if (position === "inside" && (!slot || !Object.hasOwn(target.node.slots, slot))) {
    return invalid("Choose a compatible container");
  }
  const destination = position === "inside" ? target.node.slots[slot!]! : target.siblings;
  source.siblings.splice(source.index, 1);
  const index = position === "inside"
    ? destination.length
    : destination.findIndex((node) => node.id === targetId) + (position === "after" ? 1 : 0);
  destination.splice(index, 0, source.node);
  return validateDocument(draft, registry);
}
