# Phase gates

Phases are dependency-ordered and authorize work only when separately scheduled. Metrics in [quality specs](docs/quality/testing-strategy.md) apply to each shipped capability.

| Phase | Work and exit evidence |
|---|---|
| 0 | Deliver linked research with three pinned revisions, contracts, catalogs, editor specifications and open decisions. Verify docs tree, links and documentation-only diff. |
| 1 | Scaffold workspace, pin tools and validate node/theme schemas. CI passes strict TS, lint, valid/invalid fixture tests, migrations and clean install. Invalid cycles/IDs/keys fail deterministically. |
| 2 | Render 100% of MVP catalog types through shared renderer. Confirm layer ordering and no horizontal overflow on 320, 390, 768 and 1440 px fixtures; render identical normalized structure in preview and public modes. |
| 3 | Implement command-based pointer, touch and keyboard DnD with undo. Automated cases cover same/cross-parent moves, locks, capacity, invalid drops, scrolling and one undo per successful drop. |
| 4 | Deliver six panels with scoped availability, inspector and isolated canvas. Complete keyboard path from page selector to inspector to publish dialog; malformed/foreign frame messages have zero state effects. |
| 5 | Release MVP catalog presets as tested fixtures. Insert hero, add/remove/reorder children, configure row/column, background and alignment and preview mobile in one automated run. Preset creation regenerates every node ID. |
| 6 | Securely store themes/pages/assets and publish. Save/reload preserves IDs and screen result, racing saves produce one winner, simulated failures produce no partial release, rollback restores earlier storefront and its assets. |
| 7 | Integrate provider and approved extension model. Product/variant price and stock agree with provider fixtures; retry cannot duplicate cart actions; revoked apps lose preview/storefront permission and render safe fallback. |
| 8 | Pass accessibility, isolation, SEO, browser regression and performance gates; exercise backup restore and rollback on a staging deployment. |

MVP requires Phases 1–6 and applicable Phase 8 gates even if provider and app functionality stays unavailable. Pilot commerce requires Phases 7–8. Catalog expansion requires schema, preset, binding, responsive and acceptance coverage per entry. Marketplace, localization expansion, collaboration and optional media generation need separately approved gates.
