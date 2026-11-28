# Component schema

Proposed TypeScript contract:

```ts
interface Node { id: string; type: string; version: number; settings: Record<string, unknown>; style: Record<string, unknown>; responsive: Partial<Record<'mobile'|'tablet'|'desktop', Record<string, unknown>>>; slots: Record<string, Node[]> }
interface Document { schemaVersion: number; templateId: string; sections: Node[] }
interface Slot { id: string; accepts: string[]; min: number; max: number; locked?: boolean }
```

Registry supplies Zod schemas for each settings/style payload and slot definitions; generic records are not a substitute for per-type validation. Enforce unique IDs, finite numbers, allowed tokens, bounded depth and count. Migrations are deterministic version-to-version functions; preserve unknown draft data for repair but reject publication. Never accept executable functions in JSON.
