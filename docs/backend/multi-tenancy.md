# Tenancy and roles

Workspace membership is the authorization source; site belongs to exactly one workspace. Owner manages membership, domain, installations and role grants. Publisher can edit and activate releases. Editor edits drafts and uploads. Viewer can inspect saved draft/preview. Owner inherits Publisher capabilities. Public requests see only verified-domain release projections. Every lookup binds all tenant identifiers from authenticated access, including updates, signed media URLs and background work.

Use PostgreSQL row-level security as defense in depth on tenant data with transaction-bound role/tenant context, non-owner application role and no bypass. Worker jobs have scoped service identities and revalidate records. Include tenant, site and visibility in cache keys. Authorization tests attempt cross-tenant IDs for read, write, preview, upload, publish and asynchronous work.
