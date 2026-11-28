# Nesting rules

Template roots accept sections; sections accept declared blocks; groups accept compatible content/layout children; leaves accept none. Product fields require product context; form inputs require a form; tabs/accordion panels use declared slots. No form inside form, no cycles, no cross-tenant references, no moving locked slots. Proposed safety limits: depth 8, 50 dynamic descendants per section, 25 sections per template; validate exact counting policy before release. Validate full resulting tree on insert, move, duplicate, import and publish.
