# Testing strategy

Unit: schema, registry, migration, tree move, responsive resolution, bindings. Integration: authorization, revision conflict, asset processing, publish rollback. E2E: insert hero, add nested group, reorder horizontally/vertically, invalid drop, keyboard, undo/redo, mobile preview, save/reload/publish. Visual regression at 320/768/1024/1440 widths. Compare preview and storefront without editor chrome. CI blocks release on failures; document measured results.
