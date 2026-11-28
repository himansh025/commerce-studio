import { z } from "zod";
import { validateDocument } from "@commerce-studio/schema";
import type { Definition, Document, Node, Registry } from "@commerce-studio/schema";

const content = ["heading", "paragraph", "button", "group", "image"];
const axis = z.enum(["start", "center", "end", "stretch"]);
const nullableId = z.uuid().nullable();
const href = z.union([
  z.strictObject({ pageId: z.uuid() }),
  z.url({ protocol: /^(https|mailto|tel)$/ }),
  z.null(),
]);
const background = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("none") }),
  z.strictObject({ kind: z.enum(["image", "video"]), asset: nullableId, mobileAsset: nullableId.optional() }),
]);
const textBinding = { expectedType: "text", fields: { page: ["title", "description"], site: ["name"] } } as const;

export const registry: Registry = new Map<string, Definition>([
  ["hero", {
    kind: "section", version: 1, regions: ["body"],
    settings: { minHeight: z.number().int().min(160).max(900), background, alignment: axis, overlayOpacity: z.number().int().min(0).max(80) },
    responsive: ["minHeight", "alignment"],
    slots: { foreground: { accepts: content, min: 1, max: 20 } },
  }],
  ["custom-layout", {
    kind: "section", version: 1, regions: ["body"],
    settings: { width: z.enum(["contained", "full"]), flow: z.enum(["row", "column", "grid"]) },
    responsive: ["width", "flow"],
    slots: { body: { accepts: content, min: 0, max: 50 } },
  }],
  ["group", {
    kind: "block", version: 1,
    settings: { flow: z.enum(["row", "column", "grid"]), gap: z.number().int().min(0).max(96), alignment: axis },
    responsive: ["flow", "gap", "alignment"],
    slots: { children: { accepts: content, min: 0, max: 50 } },
  }],
  ["heading", {
    kind: "block", version: 1,
    settings: { text: z.string().max(250), level: z.number().int().min(1).max(6), scale: z.enum(["heading", "body", "label"]) },
    bindings: { text: textBinding },
  }],
  ["paragraph", {
    kind: "block", version: 1,
    settings: { text: z.string().max(5000), alignment: z.enum(["start", "center", "end"]) },
    responsive: ["alignment"], bindings: { text: textBinding },
  }],
  ["button", {
    kind: "block", version: 1,
    settings: { label: z.string().max(250), href, style: z.enum(["primary", "secondary", "text"]), newTab: z.boolean() },
    bindings: { label: textBinding },
  }],
  ["image", {
    kind: "block", version: 1,
    settings: {
      asset: nullableId, mobileAsset: nullableId, alt: z.string().max(250).nullable(),
      decorative: z.boolean(), fit: z.enum(["cover", "contain", "original", "smart"]),
      ratio: z.enum(["auto", "1:1", "4:3", "16:9"]),
    },
    responsive: ["fit", "ratio"],
  }],
]);

type Blueprint = Omit<Node, "id" | "slots"> & { slots: Record<string, Blueprint[]> };
function blueprint(type: string, settings: Node["settings"], slots: Blueprint["slots"] = {}): Blueprint {
  return { type, schemaVersion: 1, enabled: true, settings, slots, bindings: {}, responsive: {} };
}
const hero = blueprint("hero", {
  minHeight: 360, background: { kind: "none" }, alignment: "center", overlayOpacity: 0,
}, {
  foreground: [blueprint("group", { flow: "column", gap: 16, alignment: "center" }, {
    children: [
      blueprint("heading", { text: "Heading", level: 2, scale: "heading" }),
      blueprint("button", { label: "Shop now", href: null, style: "primary", newTab: false }),
    ],
  })],
});
hero.responsive.mobile = { minHeight: 320 };

const presets = [
  { id: "hero-centered", version: 1, root: hero },
  { id: "custom-layout-empty", version: 1, root: blueprint("custom-layout", { flow: "column", width: "contained" }, { body: [] }) },
] as const;

export function instantiatePreset(presetId: string, version: number, makeId = () => crypto.randomUUID()): Node {
  const preset = presets.find(item => item.id === presetId && item.version === version);
  if (!preset) throw new Error("Unknown preset or version");
  function instantiate(root: Blueprint): Node {
    return {
      ...root, id: makeId(),
      slots: Object.fromEntries(Object.entries(root.slots).map(([name, children]) => [name, children.map(instantiate)])),
    };
  }

  const root = instantiate(structuredClone(preset.root));
  const document: Document = { schemaVersion: 1, regions: { header: [], body: [root], footer: [] } };
  const result = validateDocument(document, registry);
  if (!result.ok) throw new Error("Invalid preset: " + JSON.stringify(result.issues));
  return root;
}
