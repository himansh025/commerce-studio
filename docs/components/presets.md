# Presets

Definitions have immutable preset versions keyed by (namespace, name, version). A preset defines root type/version, setting overrides, responsive overrides and complete slot seeds. Catalog defaults are the first preset for every entry. Required slots are materialized before optional children. Expanding a preset generates new IDs for all descendants and rewrites internal references in one command. Design defaults may evolve with new preset versions; existing documents keep their values. Retain old fixtures and migrate imported presets through the same schema chain as documents.

| Preset | Concrete seed |
|---|---|
| Hero / centered | Default hero, Group column, Heading, Button; center both axes; mobile min height 320 px |
| Hero / split | Hero, Group row on desktop and column on mobile; Image and Column with Heading/Paragraph/Button; start alignment |
| Custom layout / cards | Custom layout → Grid (1/2/3) → three Groups each with Image and Heading |
| Custom layout / two columns | Custom layout → Row → two Columns with Heading and Paragraph each; equal fill width, mobile stack |
| Product grid / compact | Catalog product grid with image, title and price; columns 2/3/4 and limit 8 |

Themes expose a searchable subset by template and slot. Insertion lists only eligible presets by default, and help explains unavailable types. Use original thumbnails generated from fixed fixture data. Each preset test validates expansion, fresh IDs, locks, 320/1440 px rendering and serialized round trip. Product targets of 200+ presets expand through reviewed fixtures with meaningfully distinct composition.

A future style-only preset applies eligible style values and preserves content/bindings. Structural replacement previews removals, requires confirmation and is one reversible command.
