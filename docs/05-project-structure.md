# Project structure

The proposed pnpm workspace is introduced in Phase 1. Repository root holds the project spec, workspace metadata and docs. A workspace task runner is optional until measured build needs justify it.

| Path | Ownership |
|---|---|
| `apps/studio` | Editor routes, workspace management, HTTP endpoints and session policies |
| `apps/storefront` | Public route resolution and preview entry point with separate origin policy |
| `apps/worker` | Outbox dispatch, media ingest and retries |
| `packages/schema` | Node/theme snapshots, validators, command algebra and migrations |
| `packages/registry` | Definitions, renderer keys, schemas and preset fixtures |
| `packages/renderer` | SSR tree walker, layout CSS, rendering, client enhancement boundaries |
| `packages/editor` | Interaction state, history, inspector and canvas bridge |
| `packages/media` | Asset DTOs and rendition/fit contracts; server exports for storage |
| `packages/commerce` | Normalized resources, adapter contracts and fixtures; server exports for providers |
| `packages/data` | Tenant-scoped repositories, migrations, transactions, outbox |
| `packages/ui` | Editor design tokens and reusable accessible controls |
| `tests/e2e` | Fixtures plus published/preview parity tests across apps |

Dependency direction is apps → packages, editor → metadata/schema/UI, renderer → registry/schema/media/commerce, data → schema. Schema never imports React, framework, provider or database modules. Expose explicit server-only entry points. Contract fixtures use stable IDs without secrets or production data.
