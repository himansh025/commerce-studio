# Project structure

Proposed workspace: apps/editor, apps/storefront, packages/schema, packages/registry, packages/renderer, packages/editor-core, packages/ui, packages/media, packages/commerce, packages/persistence, tests/e2e. Keep schema framework-independent, renderer free of editor dependencies, and tenant secrets server-only. Co-locate definition, renderer, presets and tests per component; expose public interfaces through package exports.
