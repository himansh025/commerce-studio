# Component schema

Each definition registers a stable type key, kind (section or block), positive schema version, title, category, capabilities, allowed regions, typed settings, named slots, preset IDs and renderer key. A setting declares key, codec, default, optional condition, breakpoint eligibility and eligible binding types. Conditions only read sibling discriminants and never erase hidden values. A slot declares accepted IDs or an explicitly enumerated category, minimum, maximum, and ordered role locks. Validate registry, fixture presets and migration graph at build time.

A persisted node is {id, type, schemaVersion, enabled, settings, responsive, bindings, slots}. IDs are UUIDs unique within the site snapshot. Each slot is an ordered array of nodes. Settings are values, separate from typed binding descriptors, with an explicit fallback literal. Unknown keys, versions, slot names and types fail validation with JSON Pointer paths. Validate document size and depth before recursion. Disable retains structure. Required slots are structurally present even in draft. Required content, asset readiness and referenced capability availability are checked at publish. Resolve remaining absent values with definition defaults. A node's provenance may record preset ID/version for display, without tracking future preset changes.

## Setting codecs

| Notation | Stored shape and rules |
|---|---|
| text / long / rich | Plain string ≤ 250 / 5,000 characters; rich text is an allowlisted JSON AST ≤ 64 KiB (paragraph, heading levels 2–6, list, list item, text, link, strong/em marks). |
| link | Null, internal page ID, or validated HTTPS/mailto/tel URL. Media embeds use separate provider validators. |
| image, video, asset | Null or same-site ready asset ID of accepted kind; local selection can show ingest status. |
| enum / bool / int | Listed string, true/false, bounded integer inclusive. |
| resource | Null or namespaced provider resource ID validated by adapter. |
| token, color | A token reference or, for eligible color fields, a canonical sRGB hex value. |
| items | Ordered arrays of the declared element shape, with limits per field. |
| responsive | Sparse mobile/tablet/desktop values for tagged fields. Mobile defaults apply upwards. Null means empty only where codec allows it; reset deletes override. |

Common authored settings for all entries are enabled=true and optional editor label (empty text default). Visibility, styling and inherited values follow the [settings](../builder/settings-engine.md) and [layout](../builder/layout-engine.md) specs. In the catalogs, an unlisted slot means leaf and unlisted binding means literal-only. Null references and omitted optional strings default to null and empty respectively. Preset-seeded empty content is valid in draft; renderer omits empty optional output. Publish errors identify missing required content.
