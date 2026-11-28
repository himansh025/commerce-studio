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

const layoutSettings = {
  flow: z.enum(["row", "column", "grid"]),
  gap: z.number().int().min(0).max(96),
  alignment: axis,
  wrap: z.boolean(),
  columns: z.number().int().min(1).max(12),
};
const containerDefinition = {
  kind: "block",
  version: 1,
  settings: layoutSettings,
  responsive: ["flow", "gap", "alignment", "wrap", "columns"],
  slots: { children: { accepts: content, min: 0, max: 50 } },
} satisfies Definition;

export const registry: Registry = new Map<string, Definition>([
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
      },
      responsive: ["width", "flow"],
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
]);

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
const presets = [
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
] as const;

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
    regions: { header: [], body: [root], footer: [] },
  };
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
