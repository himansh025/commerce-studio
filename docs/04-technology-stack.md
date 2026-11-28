# Technology stack

| Layer | Proposed technology | Compatibility gate |
|---|---|---|
| Web | Next.js App Router, React and strict TypeScript | Pin Node LTS, React and Next.js supported combination. Test RSC boundaries, isolated preview and storefront caching before pinning. |
| UI | Tailwind, shadcn/ui primitives adapted to Commerce Studio tokens | Test dialogs, menus and tree focus with screen readers. Keep merchant CSS token output separate from editor CSS. |
| Editing | dnd-kit sensors plus explicit cross-frame adapter, Zustand/Immer for ephemeral state and patches | Verify touch scrolling and keyboard transfers. Test postMessage bridge prototype before choosing adapter details. |
| Contracts | Zod runtime validation and generated JSON Schema/OpenAPI where compatible | Contract parity fixtures, exhaustive TypeScript dispatch and bundle inspection. |
| Storage | PostgreSQL JSONB, portable migration SQL, object storage with signed puts, CDN | Test tenant keys, backups, worker queue/outbox, upload limits and cache invalidation. Select driver/migration tools in Phase 1. |
| Checks | Vitest, Playwright and axe database/browser CI fixtures | Pin toolchain, verify Linux CI, and document exact commands in README after implementation. |

Evaluate versions during Phase 1 using upstream support matrices, license and dependency scans and a minimal compatibility build. Commit one lockfile and node-version policy. Hosted services and exact versions are open decisions.

Evaluate Sharp for bounded derivatives and prototype cross-frame geometry with the parent-managed overlay.
