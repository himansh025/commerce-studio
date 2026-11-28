# Commerce Studio — Project specification

Status: initial architecture proposal; implementation not started.

## Vision and scope
Build an independent multi-tenant visual commerce website builder inspired by Shopify's section and block model. Start with the builder and storefront rendering, using a commerce adapter rather than rebuilding payments, orders and inventory immediately. Use original branding and UI.

## Research baseline
Study [Horizon](https://github.com/Shopify/horizon), [Dawn](https://github.com/Shopify/dawn), [Skeleton](https://github.com/Shopify/skeleton-theme) and [official theme architecture](https://shopify.dev/docs/storefronts/themes/architecture). Record source paths, commit hashes, observed behavior and design decisions in docs/02-shopify-research.md. Public theme code does not expose Shopify's private editor backend. A full source audit remains a prerequisite, not a completed milestone.

## Architecture
Theme → template → section → block → nested group/block. A preset is a versioned initial configuration, not a separate rendering engine. Sections own layout and business behavior; blocks are reusable editable primitives or domain components. Some specialized children can be locked. Use a shared registry with versioned schemas, default settings, allowed parents/children, slots, cardinality, capabilities, migrations and renderers. Use stable unique IDs and ordered child arrays; validate on both client and server. Prevent cycles and invalid nesting.

Proposed stack: Next.js, TypeScript, React, Tailwind, shadcn/ui, dnd-kit, Zustand/Immer, Zod, PostgreSQL JSONB, object storage and CDN. Pin versions after compatibility research. Separate editor, schema, registry, renderer, media and commerce adapter packages. Use a shared rendering pipeline for editor and published storefront, with editor chrome excluded from production.

## Editor UX
One compact toolbar: page/template selector, desktop/tablet/mobile viewport, undo/redo, preview, save status and publish. Left navigation: Sections, Blocks, Themes, Pages, Apps, Assets. Show a nested layer tree and contextual searchable insertion library with real component thumbnails. Center isolated storefront canvas; right contextual inspector with content, layout, style, responsive and advanced settings. Resizable collapsible panels; selection outlines only during editing. Include keyboard access, focus management, accessible labels and clear empty/error states.

## Layout and drag/drop
Support vertical/horizontal flex groups, grid groups, nested groups, gap, alignment, wrapping, fill/fit/fixed sizing, min/max bounds and responsive overrides. Background image/video, overlay and foreground are independent layers; anchored badges and optional absolute positioning are explicit capabilities, not default freeform coordinates. Use relative containers, bounded offsets and stacking contexts. Mobile layouts can stack or change order without corrupting the source tree. Provide sidebar and canvas insertion/reordering, cross-container moves, compatible drop targets, pointer and keyboard sensors, auto-scroll, drag previews and axis-aware insertion indicators. Validate moves before atomic commit; invalid drops leave state unchanged. Undo/redo treats one drag as one transaction. Preview iframe communication must validate origin and message schema.

## Component catalogs (proposed)
Target 65+ blocks, 60+ sections and 200+ presets over multiple releases, not MVP requirements. Blocks: heading, paragraph, rich text, link, badge, image, video, icon, group, row, column, grid, spacer, divider, button, form/input, product image/title/price/rating/variant picker/add-to-cart, collection content, accordion, tabs, countdown and app block. Sections: header, announcement, hero, slider, image-with-text, product grid/carousel, featured product, collection grid, newsletter, testimonials, FAQ, gallery, video, promotional banner, footer and custom layout. Every catalog entry must define schema, allowed slots, default preset, responsive behavior, data bindings and acceptance tests. Do not confuse sections with primitive blocks.

## Media
Preserve original assets. Store metadata and focal points separately from per-instance display settings. Support cover, contain, original and smart fit; detect dimensions and background, use safe crops or matching background when suitable, and offer manual override. Optional AI background extension must preserve the actual product and require merchant approval. Complex images cannot always be normalized without trade-offs. Support desktop/mobile assets, responsive srcset, CDN resizing, WebP/AVIF, accessible alt text, video posters and lazy loading. Cache derived variants.

## Themes, pages and commerce
Global design tokens for typography, color schemes, spacing, buttons and radii with component-level overrides. Themes package schemas, presets and templates; support duplicate, preview, import/export and upgrade migrations. Pages bind to templates (home, product, collection, cart, search, content, blog, error). Dynamic bindings use typed resource references and scoped product/collection context, with safe fallbacks. Apps expose validated extension manifests and approved slots; sandbox untrusted code and require permissions.

## Persistence and publishing
Tenant-scoped themes, templates, pages, assets, draft revisions and immutable published releases. Optimistic concurrency via revision IDs; debounce autosave, show conflicts and retry failures without losing edits. Validate complete tree and bindings before atomic publish; allow rollback to an earlier release. Production resolves the published version only. Enforce tenant authorization at every API/storage boundary; sanitize rich text, reject arbitrary scripts by default, protect uploads and rate-limit APIs.

## Quality gates
Unit tests for schemas, migration, tree operations and compatibility; integration tests for persistence and publication; end-to-end tests for nested DnD, keyboard editing, mobile previews, undo/redo and publish/rollback. Verify editor/storefront parity, accessibility, responsive overflow, tenant isolation, SEO and performance. No placeholder functionality presented as complete.

## Documentation roadmap
- README and AGENTS.md: project overview, developer/Codex rules.
- docs/01-product-vision.md, 02-shopify-research.md, 03-system-architecture.md, 04-technology-stack.md, 05-project-structure.md.
- docs/builder/: editor UI, canvas, drag/drop, layout, positioning, responsive, settings, styles, history, shortcuts.
- docs/components/: block/section catalogs, nesting rules, presets, component schema.
- docs/themes/: theme engine, settings, tokens, marketplace, page templates.
- docs/media/: smart fit, optimization, assets.
- docs/commerce/: bindings, product and collection components, adapters.
- docs/backend/: database, API contracts, tenancy, drafts, publishing, versions.
- docs/extensions/: apps, app blocks, SDK.
- docs/quality/: security, performance, accessibility, SEO, testing.
- docs/design/: design system, screen specifications, reference images.

## Delivery sequence
0. Source research and architecture decisions.
1. Project foundation and typed schema.
2. Registry, renderer and layout engine.
3. Nested drag/drop and history.
4. Editor shell, inspector and responsive preview.
5. MVP blocks, sections and presets.
6. Media, themes, pages and persistence.
7. Commerce adapters and extensions.
8. Security, performance and regression testing.

MVP acceptance: create a page, insert a hero preset, add/remove/reorder nested blocks, place groups horizontally or vertically, change background and alignment, preview mobile, undo changes, save/reload and publish with matching storefront output. Additional catalogs follow after this end-to-end path works.

## Development rules
Read relevant specs before coding; document decisions and deviations; preserve saved layouts through explicit migrations; do not duplicate renderer logic; validate edits; test every supported interaction; keep project branding independent. Do not claim features are implemented until verified.
