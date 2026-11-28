# Multi-tenancy

Resolve tenant from authenticated membership or verified storefront hostname, never trust client tenant header alone. Enforce scoped queries and composite foreign keys; consider RLS defense in depth. Cache, queues, assets and logs include tenant scope. Roles: owner/admin/editor/viewer with explicit publish and app permissions. Test cross-tenant ID substitution, asset access, cache poisoning and invitation revocation.
