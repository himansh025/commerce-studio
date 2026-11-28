# Section architecture

Sections are template-root components with specialized layout and optional typed child slots. Header/footer groups constrain placement. Section registry shares base contracts with blocks but section insertion cannot target a normal block slot. Allow presets with nested children and locked structural slots. Section-specific behavior (product queries, slideshow controllers) is implemented once. Each renderer declares supported style and responsive capabilities. Removing a section removes its subtree atomically.

Shared regions and page body are ordered arrays with distinct eligibility. See [section defaults](section-catalog.md) and [template requirements](../themes/page-templates.md).
