# Draft and publish

Autosave debounced validated changes with optimistic revision check. On 409, preserve local edits and present reload/merge choice; never silently overwrite. Publish validates complete document, assets, bindings, registry versions and permissions; create immutable release and swap active pointer transactionally. Public renderer reads active release only. Invalidate relevant cache after commit; retry invalidation via durable job. Test failed publish leaves previous storefront unchanged.
