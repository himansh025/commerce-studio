# Commerce Studio development instructions

Read [PROJECT_SPEC.md](PROJECT_SPEC.md) and the relevant domain specs before changing the repository. Check [delivery gates](ROADMAP.md) and keep implementation within the authorized phase. Phase 0 is documentation only. Use Commerce Studio branding and independently authored code, assets, interaction design and copy.

| Work area | Required reading |
|---|---|
| Runtime and package boundaries | [Architecture](docs/03-system-architecture.md), [stack](docs/04-technology-stack.md), [structure](docs/05-project-structure.md) |
| Settings and structure | [Component schema](docs/components/component-schema.md), [nesting](docs/components/nesting-rules.md), [presets](docs/components/presets.md) |
| Editor interaction | [Editor](docs/builder/editor-ui-ux.md), [drag and drop](docs/builder/drag-and-drop.md), [canvas](docs/builder/canvas-engine.md), [history](docs/builder/history-engine.md) |
| Saved data and permissions | [Database](docs/backend/database-schema.md), [API](docs/backend/api-contracts.md), [tenancy](docs/backend/multi-tenancy.md), [publishing](docs/backend/draft-and-publish.md) |
| Media, themes and commerce | [Assets](docs/media/asset-management.md), [theme engine](docs/themes/theme-engine.md), [adapters](docs/commerce/commerce-integration.md) |
| Review | [Security](docs/quality/security.md), [testing](docs/quality/testing-strategy.md), [accessibility](docs/quality/accessibility.md), [performance](docs/quality/performance.md) |

- Keep dependencies directional and runtime validators shared; the server is authoritative. Use the renderer for both preview and storefront.
- Treat node IDs, persisted setting keys and operation payloads as contracts. Introduce explicit versioned migrations with fixtures from prior versions and preserve IDs, order and authored values.
- Validate every mutation against eligibility, capacity, locks, references and tenant scope. Move whole subtrees atomically. Put remote side effects behind idempotent interfaces or an outbox.
- Derive authorization from authenticated membership and the resource tenant. Protect signed media and preview capabilities. Avoid merchant executable input and exposure of credentials or draft data.
- Use accessible native interactions where possible. Verify keyboard and pointer flows, focus restoration, responsive overflow and live parity whenever editing behavior changes.
- Document deviations and material decisions with alternatives, constraints, migration impact and acceptance evidence. Cite upstream behavior with official docs and immutable source links. Record research scope and distinguish observations from Commerce Studio proposals.
- Before handing off, report actual verification, affected contracts, migrations, unresolved risks and runtime stage. Avoid claims of delivered features before tests or direct evidence. Add scripts and commands only once they exist.

Use a focused branch and PR as described in [CONTRIBUTING.md](CONTRIBUTING.md). Once tooling exists, run lint, typecheck and relevant unit and E2E tests. Obtain required review for schema, authorization and publication changes. Escalate unresolved decisions affecting data loss or trust boundaries.
