# System architecture

Proposed modular monolith. Next.js App Router serves the editor and its versioned HTTP API. A separately deployed Next.js storefront/preview entry point uses the shared renderer, with distinct public, preview and editor origins. A worker handles durable media processing and post-commit events. PostgreSQL is authoritative for configuration and release pointers. Object storage retains assets and renditions. The CDN caches immutable renditions and storefront content keyed by release.

A workspace owns sites. Each site owns themes, pages, assets and releases. A theme supplies region definitions, templates, tokens and registry/preset compatibility. Templates contain sections; sections contain blocks; eligible blocks may own ordered slots. Shared header/footer regions live outside page bodies. Pages supply route metadata and typed context. Draft configuration holds ordered child arrays with stable UUIDs. Resolver order is explicit setting override, preset/definition default and inherited theme tokens per field. Preview and production validate and resolve the same snapshot before rendering. Production selects the release once per request.

Editor commands apply validated user intent to an optimistic draft, append local history and queue a revision-checked write. The editor preview receives only the selected document and fixtures through its capability-scoped channel. The renderer depends on schema, registry, media resolution and normalized commerce contracts. Registry definitions contain metadata and renderer handles; browser-safe metadata exports do not import server credentials or component implementation.

| Decision | Proposed default and rationale | Evidence needed |
|---|---|---|
| Document topology | Nested JSONB snapshots and relational tenant/route metadata. Read/write a coherent document and retain original order. | Benchmark 1,500 nodes and conflict rates against normalized rows before persistence rollout. |
| Concurrency | Document revision CAS, immutable revisions and explicit conflict handling. Scope real-time collaboration to future design if conflicts prove frequent. | Two-editor and reconnect integration tests. |
| Deploy topology | Separate editor, preview and storefront origins with shared packages. | Choose providers and validate domain/TLS, CDN release routing and iframe authorization before public beta. |
| Commerce provider | Deterministic fixture adapter first. One real provider for pilot. | Product owner confirms provider, markets, cart handoff and webhook rights before Phase 7. |
| Identity | Managed OIDC with server sessions, local membership and role checks. | Provider, session revocation and GDPR/data-residency terms before Phase 1 deployment. |
| Extension execution | Declarative trusted renderer with optional sandboxed remote app UI in later phase. | Decide iframe browser/cookie requirements, review workflow and commercial terms before enabling third parties. |
| Media automation | Deterministic fit recommendations. AI-generated extension gated behind separate product and data review. | Validate representative merchant assets and approval/retention policy. |

Outstanding product decisions include localization/market routing, cross-template customizations, service budgets/RPO, data retention and marketplace billing. Until decided use one store locale and currency, template-shared compositions, no billing and the operational targets documented as proposals. Details live in the [technology plan](04-technology-stack.md) and [release roadmap](../ROADMAP.md).

Earlier drafts contemplated desktop-first layout inheritance, theme-only write endpoints and tighter tree caps. This proposal uses mobile-first inheritance, document-level revision APIs and configurable size limits. Validate breakpoints and caps before freezing contracts.
