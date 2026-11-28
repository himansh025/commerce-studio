import { z } from "zod";

export const limits = {
  bytes: 2 * 1024 * 1024,
  nodes: 1500,
  descendants: 200,
  blockDepth: 8,
  children: 50,
  regions: { header: 8, body: 30, footer: 8 },
} as const;

const id = z.uuid();
const key = z.string().regex(/^[a-z][a-zA-Z0-9-]{0,79}$/);
const settings = z.record(key, z.json());
const responsive = z.strictObject({
  mobile: settings.optional(),
  tablet: settings.optional(),
  desktop: settings.optional(),
});
const binding = z.strictObject({
  source: z.enum(["site", "page", "product", "variant", "collection"]),
  field: key,
  expectedType: z.enum(["text", "rich", "link", "image", "video", "date", "money", "boolean"]),
  fallback: z.json(),
});
const nodeShape = z.strictObject({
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

export type Region = keyof typeof limits.regions;
export type Node = Omit<z.infer<typeof nodeShape>, "slots"> & { slots: Record<string, Node[]> };
export type Document = { schemaVersion: 1; regions: Record<Region, Node[]> };
export type Slot = { accepts: readonly string[]; min: number; max: number };
export type Definition = {
  kind: "section" | "block";
  version: number;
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

const documentShape = z.strictObject({
  schemaVersion: z.literal(1),
  regions: z.strictObject({
    header: z.array(z.unknown()).max(limits.regions.header),
    body: z.array(z.unknown()).max(limits.regions.body),
    footer: z.array(z.unknown()).max(limits.regions.footer),
  }),
});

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

const tokenName = z.string().regex(/^[a-z][a-z0-9-]{0,63}$/);
const color = z.string().regex(/^#[\da-f]{6}$/i);
const scheme = z.strictObject({ surface: color, text: color, muted: color, border: color, accent: color });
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
