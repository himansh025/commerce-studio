import { z } from "zod";

export const limits = {
  bytes: 2 * 1024 * 1024,
  nodes: 1500,
  descendants: 200,
  blockDepth: 8,
  children: 50,
  regions: { header: 8, body: 30, footer: 8 },
} as const;

export const breakpoints = {
  mobile: 0,
  tablet: 640,
  desktop: 1024,
} as const;

export type Breakpoint = keyof typeof breakpoints;

export const historyLimits = {
  maxTransactions: 100,
  mergeWindowMs: 750,
} as const;

export const richTextLimits = {
  maxBytes: 64 * 1024,
  maxTextLength: 250,
  maxLongTextLength: 5000,
} as const;

export const idSchema = z.uuid();
export const keySchema = z.string().regex(/^[a-z][a-zA-Z0-9-]{0,79}$/);
export const settingsSchema = z.record(keySchema, z.json());
export const responsiveSchema = z.strictObject({
  mobile: settingsSchema.optional(),
  tablet: settingsSchema.optional(),
  desktop: settingsSchema.optional(),
});
export const bindingSourceSchema = z.enum(["site", "page", "product", "variant", "collection"]);
export const bindingExpectedTypeSchema = z.enum(["text", "rich", "link", "image", "video", "date", "money", "boolean"]);
export const bindingSchema = z.strictObject({
  source: bindingSourceSchema,
  field: keySchema,
  expectedType: bindingExpectedTypeSchema,
  fallback: z.json(),
});

const id = idSchema;
const key = keySchema;
const settings = settingsSchema;
const responsive = responsiveSchema;
const binding = bindingSchema;

export const nodeShape = z.strictObject({
  id,
  type: key,
  schemaVersion: z.number().int().positive(),
  enabled: z.boolean(),
  label: z.string().max(250).optional(),
  settings,
  responsive,
  bindings: z.record(key, binding),
  slots: z.record(key, z.array(z.unknown()).max(limits.children)),
});

export const tokenNameSchema = z.string().regex(/^[a-z][a-z0-9-]{0,63}$/);
export const colorSchema = z.string().regex(/^#[\da-f]{6}$/i);
const tokenName = tokenNameSchema;
const color = colorSchema;
const scheme = z.strictObject({ surface: color, text: color, muted: color, border: color, accent: color });
export type ColorScheme = z.infer<typeof scheme>;
export const themeSchema = z.strictObject({
  schemaVersion: z.literal(1),
  name: z.string().trim().min(1).max(100),
  registryVersion: z.number().int().positive(),
  tokens: z.strictObject({
    baseScheme: tokenName,
    schemes: z.record(tokenName, scheme),
    maxContentWidth: z.number().int().min(640).max(1600),
    bodyFont: tokenName,
    headingFont: tokenName,
  }),
}).refine(theme => Object.hasOwn(theme.tokens.schemes, theme.tokens.baseScheme), {
  path: ["tokens", "baseScheme"],
  message: "Base scheme must refer to a registered color scheme",
});

export type Theme = z.infer<typeof themeSchema>;

export const defaultTheme: Theme = {
  schemaVersion: 1,
  name: "Default",
  registryVersion: 1,
  tokens: {
    baseScheme: "base",
    schemes: {
      base: {
        surface: "#f7f6f2",
        text: "#1c2924",
        muted: "#536158",
        border: "#d3d5cd",
        accent: "#263e35",
      },
      inverse: {
        surface: "#1c2924",
        text: "#f7f6f2",
        muted: "#c6ccc6",
        border: "#3b4c45",
        accent: "#eaf4c8",
      },
    },
    maxContentWidth: 1200,
    bodyFont: "sans",
    headingFont: "serif",
  },
};

export type Region = keyof typeof limits.regions;
export type BindingSource = z.infer<typeof bindingSourceSchema>;
export type BindingExpectedType = z.infer<typeof bindingExpectedTypeSchema>;
export type Binding = z.infer<typeof bindingSchema>;
export type ResponsiveOverrides = z.infer<typeof responsiveSchema>;
export type Node = Omit<z.infer<typeof nodeShape>, "slots"> & { slots: Record<string, Node[]> };
export type Document = { schemaVersion: 1; theme?: Theme; regions: Record<Region, Node[]> };
export type Slot = {
  accepts: readonly string[];
  min: number;
  max: number;
  locked?: boolean;
  role?: string;
};
export type Definition = {
  kind: "section" | "block";
  version: number;
  title?: string;
  category?: string;
  rendererKey?: string;
  capabilities?: readonly string[];
  presetIds?: readonly string[];
  settings: Record<string, z.ZodType>;
  responsive?: readonly string[];
  bindings?: Readonly<Record<string, {
    expectedType: z.infer<typeof binding>["expectedType"];
    fields: Partial<Record<z.infer<typeof binding>["source"], readonly string[]>>;
  }>>;
  slots?: Readonly<Record<string, Slot>>;
  regions?: readonly Region[];
  singleton?: boolean;
};
export type Registry = ReadonlyMap<string, Definition>;
export type Issue = { path: string; code: string; message: string };
export type ValidationResult = { ok: true; document: Document } | { ok: false; issues: Issue[] };

export const documentShape = z.strictObject({
  schemaVersion: z.literal(1),
  theme: themeSchema.optional(),
  regions: z.strictObject({
    header: z.array(z.unknown()).max(limits.regions.header),
    body: z.array(z.unknown()).max(limits.regions.body),
    footer: z.array(z.unknown()).max(limits.regions.footer),
  }),
});
export const documentSchema = documentShape;

export function pointer(base: string, part: string | number): string {
  return base + "/" + String(part).replaceAll("~", "~0").replaceAll("/", "~1");
}

function firstJsonIssue(
  value: unknown,
  path = "",
  ancestors = new Set<object>(),
  budget = { remaining: limits.bytes },
  depth = 0,
): Issue | undefined {
  budget.remaining -= typeof value === "string" ? value.length + 1 : 1;
  if (budget.remaining < 0) return { path, code: "size", message: "Document exceeds 2 MiB" };
  if (depth > 64) return { path, code: "json_depth", message: "JSON is too deeply nested" };
  if (value === null || typeof value === "boolean" || typeof value === "string"
    || (typeof value === "number" && Number.isFinite(value))) return;
  if (typeof value !== "object" || (!Array.isArray(value) && Object.getPrototypeOf(value) !== Object.prototype
    && Object.getPrototypeOf(value) !== null)) {
    return { path, code: "invalid_json", message: "Expected a JSON value" };
  }
  if (ancestors.has(value)) return { path, code: "cycle", message: "Cyclic input" };
  ancestors.add(value);
  if (Array.isArray(value) && Object.keys(value).length !== value.length) {
    return { path, code: "invalid_json", message: "Expected a dense JSON array" };
  }
  for (const [name, child] of Object.entries(value)) {
    const issue = firstJsonIssue(child, pointer(path, name), ancestors, budget, depth + 1);
    if (issue) return issue;
  }
  ancestors.delete(value);
}

function schemaIssues(error: z.ZodError, base = ""): Issue[] {
  return error.issues.map(issue => ({
    path: issue.path.reduce<string>((path, key) => pointer(path, String(key)), base),
    code: issue.code,
    message: issue.message,
  }));
}

export function validateDocument(input: unknown, registry: Registry): ValidationResult {
  const invalidJson = firstJsonIssue(input);
  if (invalidJson) return { ok: false, issues: [invalidJson] };
  if (new TextEncoder().encode(JSON.stringify(input)).length > limits.bytes) {
    return { ok: false, issues: [{ path: "", code: "size", message: "Document exceeds 2 MiB" }] };
  }

  const root = documentShape.safeParse(input);
  if (!root.success) return { ok: false, issues: schemaIssues(root.error) };
  const issues: Issue[] = [];
  const seenIds = new Set<string>();
  const singletons = new Set<string>();
  let total = 0;
  const report = (path: string, code: string, message: string) => issues.push({ path, code, message });

  function visit(input: unknown, region: Region, path: string, depth: number, section: { count: number }, parent?: Slot): void {
    total++;
    if (total > limits.nodes) {
      if (total === limits.nodes + 1) report(path, "node_limit", "Document exceeds node limit");
      return;
    }
    if (depth > limits.blockDepth) {
      report(path, "depth", "Block nesting exceeds eight levels");
      return;
    }
    if (depth > 0 && ++section.count > limits.descendants) {
      if (section.count === limits.descendants + 1) report(path, "section_limit", "Section exceeds descendant limit");
      return;
    }

    const parsed = nodeShape.safeParse(input);
    if (!parsed.success) {
      issues.push(...schemaIssues(parsed.error, path));
      return;
    }
    const node = parsed.data;
    if (seenIds.has(node.id)) report(pointer(path, "id"), "duplicate_id", "Node ID must be unique");
    seenIds.add(node.id);

    const definition = registry.get(node.type);
    if (!definition || node.schemaVersion !== definition.version) {
      report(path, "unknown_definition", "Unknown component type or version");
      return;
    }
    if (depth === 0) {
      if (definition.kind !== "section" || !definition.regions?.includes(region)) {
        report(path, "region", "Component is in an incompatible region");
      }
      if (definition.singleton && singletons.has(node.type)) report(path, "singleton", "Section may appear only once");
      if (definition.singleton) singletons.add(node.type);
    } else if (definition.kind !== "block" || !parent?.accepts.includes(node.type)) {
      report(path, "slot_type", "Component is incompatible with parent slot");
    }

    const { settings: settingsCodecs, responsive: responsiveKeys } = definition;
    function validateSettings(values: Record<string, unknown>, base: string, overrides: boolean): void {
      for (const [name, value] of Object.entries(values)) {
        const codec = Object.hasOwn(settingsCodecs, name) ? settingsCodecs[name] : undefined;
        const field = pointer(base, name);
        if (!codec || (overrides && !responsiveKeys?.includes(name))) {
          report(field, "setting", "Setting is unavailable in this scope");
          continue;
        }
        const result = codec.safeParse(value);
        if (!result.success) issues.push(...schemaIssues(result.error, field));
      }
    }

    validateSettings(node.settings, pointer(path, "settings"), false);
    for (const [scope, values] of Object.entries(node.responsive)) {
      validateSettings(values, pointer(pointer(path, "responsive"), scope), true);
    }
    for (const [name, value] of Object.entries(node.bindings)) {
      const field = pointer(pointer(path, "bindings"), name);
      const policy = definition.bindings?.[name];
      if (!policy || policy.expectedType !== value.expectedType || !policy.fields[value.source]?.includes(value.field)) {
        report(field, "binding", "Binding source or type is unavailable");
        continue;
      }
      const fallback = definition.settings[name]?.safeParse(value.fallback);
      if (fallback && !fallback.success) {
        issues.push(...schemaIssues(fallback.error, pointer(field, "fallback")));
      }
    }

    const slots = definition.slots ?? {};
    for (const name of Object.keys(node.slots)) {
      if (!Object.hasOwn(slots, name)) report(pointer(pointer(path, "slots"), name), "slot", "Unknown slot");
    }
    for (const [name, policy] of Object.entries(slots)) {
      const children = node.slots[name];
      const slotPath = pointer(pointer(path, "slots"), name);
      if (!children || children.length < policy.min || children.length > policy.max) {
        report(slotPath, "cardinality", "Missing slot or invalid child count");
      }
      children?.forEach((child, i) => visit(child, region, pointer(slotPath, i), depth + 1, section, policy));
    }
  }

  for (const [region, nodes] of Object.entries(root.data.regions)) {
    nodes.forEach((node, i) => visit(node, region as Region, "/regions/" + region + "/" + i, 0, { count: 0 }));
  }
  return issues.length ? { ok: false, issues } : { ok: true, document: structuredClone(input as Document) };
}

// --- Layout schemas and types (docs/builder/layout-engine.md) ---

export const layoutFlowSchema = z.enum(["row", "column", "grid"]);
export const layoutAlignmentSchema = z.enum(["start", "center", "end", "stretch"]);
export const layoutDistributionSchema = z.enum(["start", "center", "end", "space-between"]);
export const layoutWidthModeSchema = z.enum(["full", "contained"]);
export const sizingModeSchema = z.enum(["fit", "fill", "fixed"]);
export const childAlignmentSchema = z.enum(["auto", "start", "center", "end", "stretch"]);

export const dimensionSchema = z.strictObject({
  mode: sizingModeSchema,
  value: z.number().int().min(1).max(1920).optional(),
  min: z.number().int().min(0).max(1920).optional(),
  max: z.number().int().min(0).max(1920).optional(),
}).refine(
  (d) => d.min === undefined || d.max === undefined || d.min <= d.max,
  { message: "Minimum dimension must not exceed maximum dimension" },
);

export const containerLayoutSchema = z.strictObject({
  flow: layoutFlowSchema.optional(),
  align: layoutAlignmentSchema.optional(),
  justify: layoutDistributionSchema.optional(),
  wrap: z.boolean().optional(),
  gap: z.number().int().min(0).max(96).optional(),
  paddingBlockStart: z.number().int().min(0).max(128).optional(),
  paddingBlockEnd: z.number().int().min(0).max(128).optional(),
  paddingInlineStart: z.number().int().min(0).max(128).optional(),
  paddingInlineEnd: z.number().int().min(0).max(128).optional(),
  widthMode: layoutWidthModeSchema.optional(),
  columns: z.number().int().min(1).max(12).optional(),
});

export const childLayoutSchema = z.strictObject({
  width: dimensionSchema.optional(),
  height: dimensionSchema.optional(),
  alignSelf: childAlignmentSchema.optional(),
});

export type LayoutFlow = z.infer<typeof layoutFlowSchema>;
export type LayoutAlignment = z.infer<typeof layoutAlignmentSchema>;
export type LayoutDistribution = z.infer<typeof layoutDistributionSchema>;
export type LayoutWidthMode = z.infer<typeof layoutWidthModeSchema>;
export type SizingMode = z.infer<typeof sizingModeSchema>;
export type ChildAlignment = z.infer<typeof childAlignmentSchema>;
export type DimensionConstraint = z.infer<typeof dimensionSchema>;
export type ContainerLayout = z.infer<typeof containerLayoutSchema>;
export type ChildLayout = z.infer<typeof childLayoutSchema>;

// --- Rich text AST schemas and types (docs/components/component-schema.md) ---

export const richTextMarkSchema = z.enum(["strong", "em"]);
export type RichTextMark = z.infer<typeof richTextMarkSchema>;

export const richTextTextNodeSchema = z.strictObject({
  type: z.literal("text"),
  text: z.string(),
  marks: z.array(richTextMarkSchema).max(2).optional(),
});

export const richTextLinkNodeSchema = z.strictObject({
  type: z.literal("link"),
  href: z.string().min(1).max(2048),
  children: z.array(richTextTextNodeSchema).min(1).max(50),
});

export type RichTextTextNode = z.infer<typeof richTextTextNodeSchema>;
export type RichTextLinkNode = z.infer<typeof richTextLinkNodeSchema>;
export type RichTextInlineNode = RichTextTextNode | RichTextLinkNode;

export const richTextInlineNodeSchema = z.discriminatedUnion("type", [
  richTextTextNodeSchema,
  richTextLinkNodeSchema,
]);

export const richTextParagraphNodeSchema = z.strictObject({
  type: z.literal("paragraph"),
  children: z.array(richTextInlineNodeSchema).max(200),
});

export const richTextHeadingNodeSchema = z.strictObject({
  type: z.literal("heading"),
  level: z.union([z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6)]),
  children: z.array(richTextInlineNodeSchema).max(200),
});

export const richTextListItemNodeSchema = z.strictObject({
  type: z.literal("listItem"),
  children: z.array(richTextInlineNodeSchema).max(200),
});

export const richTextListNodeSchema = z.strictObject({
  type: z.literal("list"),
  ordered: z.boolean(),
  children: z.array(richTextListItemNodeSchema).max(200),
});

export type RichTextParagraphNode = z.infer<typeof richTextParagraphNodeSchema>;
export type RichTextHeadingNode = z.infer<typeof richTextHeadingNodeSchema>;
export type RichTextListItemNode = z.infer<typeof richTextListItemNodeSchema>;
export type RichTextListNode = z.infer<typeof richTextListNodeSchema>;
export type RichTextBlockNode = RichTextParagraphNode | RichTextHeadingNode | RichTextListNode;

export const richTextBlockNodeSchema = z.discriminatedUnion("type", [
  richTextParagraphNodeSchema,
  richTextHeadingNodeSchema,
  richTextListNodeSchema,
]);

export const richTextDocumentSchema = z.array(richTextBlockNodeSchema).max(200).refine(
  (blocks) => new TextEncoder().encode(JSON.stringify(blocks)).length <= richTextLimits.maxBytes,
  { message: "Rich text content exceeds 64 KiB" },
);

export type RichTextDocument = z.infer<typeof richTextDocumentSchema>;

// --- History command and operation types (docs/builder/history-engine.md) ---

export const regionSchema = z.enum(["header", "body", "footer"]);

export const nodeLocationSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("region"),
    region: regionSchema,
    index: z.number().int().nonnegative(),
  }),
  z.strictObject({
    kind: z.literal("slot"),
    parentId: idSchema,
    slot: keySchema,
    index: z.number().int().nonnegative(),
  }),
]);

export type NodeLocation = z.infer<typeof nodeLocationSchema>;

export const selectionSnapshotSchema = z.strictObject({
  nodeId: idSchema.nullable(),
  region: regionSchema.optional(),
  slot: keySchema.optional(),
});

export type SelectionSnapshot = z.infer<typeof selectionSnapshotSchema>;

export const nodePatchSchema = z.strictObject({
  enabled: z.boolean().optional(),
  label: z.string().max(250).optional(),
  settings: z.record(keySchema, z.json()).optional(),
  responsive: z.strictObject({
    mobile: z.record(keySchema, z.json()).optional(),
    tablet: z.record(keySchema, z.json()).optional(),
    desktop: z.record(keySchema, z.json()).optional(),
  }).optional(),
  bindings: z.record(keySchema, bindingSchema.nullable()).optional(),
});

export type NodePatch = {
  enabled?: boolean;
  label?: string;
  settings?: Record<string, unknown>;
  responsive?: Partial<Record<Breakpoint, Record<string, unknown>>>;
  bindings?: Record<string, Binding | null>;
};

export type InsertCommand = {
  type: "insert";
  node: Node;
  target: NodeLocation;
};

export type DeleteCommand = {
  type: "delete";
  nodeId: string;
  removed?: Node;
  from?: NodeLocation;
};

export type MoveCommand = {
  type: "move";
  nodeId: string;
  from?: NodeLocation;
  to: NodeLocation;
};

export type UpdateCommand = {
  type: "update";
  nodeId: string;
  patch: NodePatch;
  previous?: NodePatch;
};

export type HistoryCommand = InsertCommand | DeleteCommand | MoveCommand | UpdateCommand;

export const insertCommandSchema = z.strictObject({
  type: z.literal("insert"),
  node: z.unknown(),
  target: nodeLocationSchema,
});

export const deleteCommandSchema = z.strictObject({
  type: z.literal("delete"),
  nodeId: idSchema,
  removed: z.unknown().optional(),
  from: nodeLocationSchema.optional(),
});

export const moveCommandSchema = z.strictObject({
  type: z.literal("move"),
  nodeId: idSchema,
  from: nodeLocationSchema.optional(),
  to: nodeLocationSchema,
});

export const updateCommandSchema = z.strictObject({
  type: z.literal("update"),
  nodeId: idSchema,
  patch: nodePatchSchema,
  previous: nodePatchSchema.optional(),
});

export const historyCommandSchema = z.discriminatedUnion("type", [
  insertCommandSchema,
  deleteCommandSchema,
  moveCommandSchema,
  updateCommandSchema,
]);

export type HistoryEntry = {
  id: string;
  timestamp: number;
  forward: HistoryCommand;
  inverse: HistoryCommand;
  beforeSelection: SelectionSnapshot;
  afterSelection: SelectionSnapshot;
  mergeKey?: string;
};

export type HistoryState = {
  undoStack: HistoryEntry[];
  redoStack: HistoryEntry[];
  localSequence: number;
  acknowledgedRevision: number;
};

export const historyEntrySchema = z.strictObject({
  id: idSchema,
  timestamp: z.number().int().nonnegative(),
  forward: historyCommandSchema,
  inverse: historyCommandSchema,
  beforeSelection: selectionSnapshotSchema,
  afterSelection: selectionSnapshotSchema,
  mergeKey: z.string().max(120).optional(),
});

// --- Tree operation helpers ---

export type FoundNode = {
  node: Node;
  location: NodeLocation;
  siblings: Node[];
  parent?: Node;
  path: string;
};

export function findNode(document: Document, nodeId: string): FoundNode | undefined {
  function visitList(
    siblings: Node[],
    parent: Node | undefined,
    region: Region,
    slot: string | undefined,
    basePath: string,
  ): FoundNode | undefined {
    for (let index = 0; index < siblings.length; index++) {
      const node = siblings[index];
      if (!node) continue;
      const nodePath = pointer(basePath, index);
      if (node.id === nodeId) {
        const location: NodeLocation = parent && slot !== undefined
          ? { kind: "slot", parentId: parent.id, slot, index }
          : { kind: "region", region, index };
        return { node, location, siblings, parent, path: nodePath };
      }
      for (const [slotName, children] of Object.entries(node.slots)) {
        const found = visitList(children, node, region, slotName, pointer(pointer(nodePath, "slots"), slotName));
        if (found) return found;
      }
    }
    return undefined;
  }

  for (const region of ["header", "body", "footer"] as const) {
    const found = visitList(document.regions[region], undefined, region, undefined, "/regions/" + region);
    if (found) return found;
  }
  return undefined;
}

export function cloneNodeWithFreshIds(
  node: Node,
  generateId: () => string = () => crypto.randomUUID(),
): Node {
  const clonedSlots: Record<string, Node[]> = {};
  for (const [slotName, children] of Object.entries(node.slots)) {
    clonedSlots[slotName] = children.map((child) => cloneNodeWithFreshIds(child, generateId));
  }
  return {
    ...structuredClone(node),
    id: generateId(),
    slots: clonedSlots,
  };
}

function isDescendant(root: Node, targetId: string): boolean {
  for (const children of Object.values(root.slots)) {
    for (const child of children) {
      if (child.id === targetId || isDescendant(child, targetId)) return true;
    }
  }
  return false;
}

function isSlotLocked(parent: Node | undefined, slotName: string | undefined, registry: Registry): boolean {
  if (!parent || slotName === undefined) return false;
  return Boolean(registry.get(parent.type)?.slots?.[slotName]?.locked);
}

export function insertNode(
  document: Document,
  node: Node,
  target: NodeLocation,
  registry: Registry,
): ValidationResult {
  const checked = validateDocument(document, registry);
  if (!checked.ok) return checked;
  const draft = checked.document;

  if (target.kind === "region") {
    const siblings = draft.regions[target.region];
    if (target.index < 0 || target.index > siblings.length) {
      return { ok: false, issues: [{ path: "/regions/" + target.region, code: "index", message: "Insert index out of bounds" }] };
    }
    siblings.splice(target.index, 0, structuredClone(node));
    return validateDocument(draft, registry);
  }

  const parent = findNode(draft, target.parentId);
  if (!parent) {
    return { ok: false, issues: [{ path: "", code: "not_found", message: "Target parent node not found" }] };
  }
  if (isSlotLocked(parent.node, target.slot, registry)) {
    return { ok: false, issues: [{ path: pointer(pointer(parent.path, "slots"), target.slot), code: "locked", message: "Target slot is locked" }] };
  }
  if (!Object.hasOwn(parent.node.slots, target.slot)) {
    return { ok: false, issues: [{ path: pointer(pointer(parent.path, "slots"), target.slot), code: "slot", message: "Unknown target slot" }] };
  }
  const siblings = parent.node.slots[target.slot];
  if (!siblings || target.index < 0 || target.index > siblings.length) {
    return { ok: false, issues: [{ path: pointer(pointer(parent.path, "slots"), target.slot), code: "index", message: "Insert index out of bounds" }] };
  }
  siblings.splice(target.index, 0, structuredClone(node));
  return validateDocument(draft, registry);
}

export function deleteNode(
  document: Document,
  nodeId: string,
  registry: Registry,
): ValidationResult {
  const checked = validateDocument(document, registry);
  if (!checked.ok) return checked;
  const draft = checked.document;

  const found = findNode(draft, nodeId);
  if (!found) {
    return { ok: false, issues: [{ path: "", code: "not_found", message: "Node not found" }] };
  }
  if (found.location.kind === "slot" && isSlotLocked(found.parent, found.location.slot, registry)) {
    return { ok: false, issues: [{ path: found.path, code: "locked", message: "Parent slot is locked" }] };
  }
  found.siblings.splice(found.location.index, 1);
  return validateDocument(draft, registry);
}

export function duplicateNode(
  document: Document,
  nodeId: string,
  registry: Registry,
  generateId: () => string = () => crypto.randomUUID(),
): ValidationResult {
  const checked = validateDocument(document, registry);
  if (!checked.ok) return checked;
  const draft = checked.document;

  const found = findNode(draft, nodeId);
  if (!found) {
    return { ok: false, issues: [{ path: "", code: "not_found", message: "Node not found" }] };
  }
  if (found.location.kind === "slot" && isSlotLocked(found.parent, found.location.slot, registry)) {
    return { ok: false, issues: [{ path: found.path, code: "locked", message: "Parent slot is locked" }] };
  }
  const copy = cloneNodeWithFreshIds(found.node, generateId);
  found.siblings.splice(found.location.index + 1, 0, copy);
  return validateDocument(draft, registry);
}

export function updateNode(
  document: Document,
  nodeId: string,
  patch: NodePatch,
  registry: Registry,
): ValidationResult {
  const checked = validateDocument(document, registry);
  if (!checked.ok) return checked;
  const draft = checked.document;

  const found = findNode(draft, nodeId);
  if (!found) {
    return { ok: false, issues: [{ path: "", code: "not_found", message: "Node not found" }] };
  }
  const target = found.node;

  if (patch.enabled !== undefined) target.enabled = patch.enabled;
  if (patch.label !== undefined) target.label = patch.label;

  if (patch.settings) {
    for (const [name, value] of Object.entries(patch.settings)) {
      if (value === undefined) {
        delete target.settings[name];
      } else {
        target.settings[name] = structuredClone(value) as Node["settings"][string];
      }
    }
  }

  if (patch.responsive) {
    for (const bp of ["mobile", "tablet", "desktop"] as const) {
      const overrides = patch.responsive[bp];
      if (!overrides) continue;
      const current = target.responsive[bp] ?? {};
      for (const [name, value] of Object.entries(overrides)) {
        if (value === undefined) {
          delete current[name];
        } else {
          current[name] = structuredClone(value) as Node["settings"][string];
        }
      }
      if (Object.keys(current).length === 0) {
        delete target.responsive[bp];
      } else {
        target.responsive[bp] = current;
      }
    }
  }

  if (patch.bindings) {
    for (const [name, value] of Object.entries(patch.bindings)) {
      if (value === null || value === undefined) {
        delete target.bindings[name];
      } else {
        target.bindings[name] = structuredClone(value);
      }
    }
  }

  return validateDocument(draft, registry);
}

export function applyCommand(
  document: Document,
  command: HistoryCommand,
  registry: Registry,
): ValidationResult {
  switch (command.type) {
    case "insert":
      return insertNode(document, command.node, command.target, registry);
    case "delete":
      return deleteNode(document, command.nodeId, registry);
    case "update":
      return updateNode(document, command.nodeId, command.patch, registry);
    case "move": {
      const checked = validateDocument(document, registry);
      if (!checked.ok) return checked;
      const draft = checked.document;

      const source = findNode(draft, command.nodeId);
      if (!source) {
        return { ok: false, issues: [{ path: "", code: "not_found", message: "Node to move not found" }] };
      }
      if (source.location.kind === "slot" && isSlotLocked(source.parent, source.location.slot, registry)) {
        return { ok: false, issues: [{ path: source.path, code: "locked", message: "Source slot is locked" }] };
      }

      if (command.to.kind === "region") {
        source.siblings.splice(source.location.index, 1);
        const dest = draft.regions[command.to.region];
        if (command.to.index < 0 || command.to.index > dest.length) {
          return { ok: false, issues: [{ path: "/regions/" + command.to.region, code: "index", message: "Move index out of bounds" }] };
        }
        dest.splice(command.to.index, 0, source.node);
        return validateDocument(draft, registry);
      }

      if (command.to.parentId === source.node.id || isDescendant(source.node, command.to.parentId)) {
        return { ok: false, issues: [{ path: source.path, code: "cycle", message: "Cannot move a node into its own subtree" }] };
      }
      const destParent = findNode(draft, command.to.parentId);
      if (!destParent) {
        return { ok: false, issues: [{ path: "", code: "not_found", message: "Target parent node not found" }] };
      }
      if (isSlotLocked(destParent.node, command.to.slot, registry)) {
        return { ok: false, issues: [{ path: pointer(pointer(destParent.path, "slots"), command.to.slot), code: "locked", message: "Target slot is locked" }] };
      }
      const dest = destParent.node.slots[command.to.slot];
      if (!dest) {
        return { ok: false, issues: [{ path: pointer(pointer(destParent.path, "slots"), command.to.slot), code: "slot", message: "Unknown target slot" }] };
      }
      source.siblings.splice(source.location.index, 1);
      if (command.to.index < 0 || command.to.index > dest.length) {
        return { ok: false, issues: [{ path: pointer(pointer(destParent.path, "slots"), command.to.slot), code: "index", message: "Move index out of bounds" }] };
      }
      dest.splice(command.to.index, 0, source.node);
      return validateDocument(draft, registry);
    }
  }
}

// --- Versioned migration contracts (AGENTS.md & docs/components/component-schema.md) ---

export type MigrationStep<T = unknown> = {
  fromVersion: number;
  toVersion: number;
  description?: string;
  migrate: (input: T) => T;
};

export type NodeMigration = MigrationStep<Node>;
export type DocumentMigration = MigrationStep<unknown>;

export type MigrationFixture<T = unknown> = {
  name: string;
  version: number;
  input: T;
  expected: T;
};

export function migrateNode(
  node: Node,
  migrations: readonly NodeMigration[],
  targetVersion: number,
): Node {
  let current = structuredClone(node);
  const visitedVersions = new Set<number>([current.schemaVersion]);

  while (current.schemaVersion !== targetVersion) {
    const step = migrations.find((m) => m.fromVersion === current.schemaVersion);
    if (!step) {
      throw new Error(
        `No migration path for node "${current.type}" (${current.id}) from v${current.schemaVersion} to v${targetVersion}`,
      );
    }
    if (visitedVersions.has(step.toVersion)) {
      throw new Error(
        `Cyclic migration detected for node "${current.type}" at v${step.toVersion}`,
      );
    }
    visitedVersions.add(step.toVersion);
    const next = step.migrate(current);
    current = {
      ...next,
      id: current.id,
      schemaVersion: step.toVersion,
    };
  }

  return current;
}
