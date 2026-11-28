# Pages and templates

A page points to one template revision in its current draft plus title, normalized slug, locale, indexing options and optional resource reference. Multiple pages share template layout and have independent metadata/context. Duplicate template before variation. Routes are unique per site/release under normalized lower-case slug policy and reserve /api, /preview and platform route prefixes. Site-level groups wrap applicable templates; 404 resolves via error template with HTTP 404.

| Kind | Routing and default structure |
|---|---|
| Home | /, hero + optional body |
| Product | /products/{handle}, required featured-product section |
| Collection | /collections/{handle}, required product-grid |
| Cart | /cart, provider Cart View |
| Search | /search, provider Search Results |
| Content | authored slug, custom layout |
| Blog | /blog and /blog/{slug}, content layout with typed blog context once available |
| Error | unmatched paths, required error message and home link seeded in custom layout |

Provider Cart View and Search Results are route-owned server regions outside the editable catalog, with landmark, empty and error states; their commerce integration is Phase 7. Content and home first. Save slug changes in draft and atomically update live routes on publish. Offer redirect only with explicit old/new path mapping in a release and validate acyclicity. Missing required template produces publish error.

Contact and FAQ begin as content-template profiles backed by catalog presets. Article is the per-entry blog route.
