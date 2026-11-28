# PostgreSQL schema

UUIDs are generated on server except editor node UUIDs. All site-owned tables include (workspace_id,site_id), use composite foreign keys to site-scoped peers and enforce immutable ownership. Times are timestamptz. JSONB columns carry explicitly versioned validated records. Schema table shows essential columns/indexes; no physical storage migration is part of this phase.

| Table | Columns and integrity |
|---|---|
| users | id PK, oidc_issuer, oidc_subject unique together, created_at |
| workspaces | id PK, unique slug, name, created_at |
| memberships | workspace_id, user_id PK, role enum, status, created_at |
| sites | workspace_id,id PK, locale, currency, live_release_id nullable, publish_generation bigint default 0; FK release in same site |
| domains | normalized_hostname PK, workspace_id/site_id FK, verification_status, verified_at |
| themes | tenant key + id, name, package_key, registry_version, archived_at; display metadata only |
| templates | tenant key + id, theme_id, stable key, kind; unique theme/key |
| pages | tenant key + id, created_at, archived_at; route configuration lives in draft and release manifests |
| draft_heads | tenant key + document_id PK, kind (site/theme/template/page), head_revision_id, sequence bigint |
| draft_revisions | tenant key + id PK, document_id, parent_id, sequence, schema_version, snapshot JSONB, hash, actor_id, created_at; unique document/sequence |
| assets | tenant key + id PK, globally unique object key, checksum, kind, MIME, dimensions, duration, state, metadata JSONB, created_at |
| asset_renditions | tenant key + asset_id + spec_hash PK; unique object key, dimensions, format, byte_count, state |
| releases | tenant key + id PK, sequence unique per site, registry_version, manifest JSONB, manifest_hash, created_by, created_at |
| release_routes | tenant key + release_id + normalized_path PK, page_id, template_id, metadata JSONB |
| release_assets | tenant key + release_id + asset_id PK; protects retention |
| installations | tenant key + id PK, extension_key, manifest_version, status, encrypted secret reference, grants JSONB |
| idempotency | tenant key + actor/capability + endpoint + key PK, request_hash, status, response JSONB, expires_at |
| audit_events | tenant key + id PK, actor_id, action, target ID, details JSONB without secrets, created_at |
| outbox | id PK, tenant key, kind, dedupe_key unique, payload, attempt, available_at, processed_at |

Foreign keys for draft heads and parent revisions include document identity. Represent archive/removal in immutable manifests where applicable. Check enum/state transitions, unique constraints and FKs in SQL; validate domain structure in shared server validators. Index membership lookup, revision history by descending sequence, asset status and unprocessed outbox availability. Use transactions and explicit locking/CAS for pointer changes. Provisional retention keeps 30 days of drafts with latest never pruned, live and last 10 releases plus all releases from last 90 days; user deletion and compliance policy require approval before production.
