# Settings resolution and validation

The inspector is generated from the registry's localized metadata. Pickers use workspace-scoped queries. Text values update local draft; bounded numeric values parse on blur or Enter, retain raw invalid input separately and do not enqueue writes until valid. Condition-controlled fields retain values. Bindings show source, typed fallback and detach action. Server uses strict codecs and emits field-level issues; inspector reveals hidden ancestors for the first failing field.

Base precedence: definition default → seeded preset override → authored setting; unset token values inherit from token scheme. Sparse breakpoint overrides apply after base. Resolve eligible dynamic bindings against current scope last, falling back to the already resolved literal. Hide defaults in storage only if explicit migrations preserve appearance after definition-version upgrades. Setting labels and editor-only metadata never affect storefront HTML.
