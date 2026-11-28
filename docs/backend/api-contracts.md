# HTTP API v1

Prefix /api/v1/sites/{siteId}; resolve workspace from session membership and site lookup. JSON envelope {data, requestId} on success, {error:{code,message,issues?},requestId} on failure. Each issue has code and JSON Pointer path. IDs are UUIDs; list queries accept cursor and limit 1–100 (25 default). Sessions require CSRF protections on unsafe requests. Mutations that enqueue side effects require Idempotency-Key; reused key with different hash returns 409. Whitelist serialized properties.

| Endpoint | Input and success |
|---|---|
| GET /documents/{id} | 200 {revisionId, sequence, snapshot}; ETag revision ID |
| PATCH /documents/{id} | If-Match revision, {operations:[command], clientEditId}; max 100 ops; 200 {revisionId, sequence, snapshotHash}; atomic |
| GET /documents/{id}/revisions | Cursor list of immutable revision summaries |
| POST /documents/{id}/restore | If-Match, {revisionId}; new immutable draft revision |
| GET/POST /pages | List route drafts or create {title,path,templateId}; 201 with document ID and revision |
| PATCH /pages/{id} | If-Match, {title?,path?,templateId?,archived?}; revised route document |
| GET/POST /themes | List workspace themes or duplicate/import validated package; 201 draft theme |
| POST /assets/uploads | {filename,kind,byteCount,checksum}; 201 {assetId,uploadUrl,expiresAt,requiredHeaders} |
| POST /assets/{id}/complete | Confirm checksum and upload existence; 202 ingest queued |
| GET /assets | Filter kind/state; 200 cursor items |
| PATCH /assets/{id} | If-Match metadata revision, {alt?,focalPoint?}; returns metadata revision |
| DELETE /assets/{id} | 204 archived or 409 referenced by a retained snapshot |
| POST /preview-sessions | {documentId,revisionId}; 201 {previewUrl,expiresAt,sessionId}; no-store |
| POST /publish | {expectedGeneration,documentRevisions}; 201 {releaseId,generation}; all-or-nothing |
| GET /releases | Cursor list with current pointer |
| POST /releases/{id}/activate | {expectedGeneration}; 200 {releaseId,generation}; rollback is activation |
| GET /apps | Installation/capability status |
| POST /apps | Owner: {extensionKey,manifestVersion,grants}; 201 installation record |
| DELETE /apps/{id} | Owner: revoke grants; 204 after permission state commit |

Commands are insertPreset (parent/slot/beforeId/presetId/version), move (nodeId/parent/slot/beforeId), remove (nodeId), duplicate (nodeId/parent/slot/beforeId), set (nodeId/key/value/scope), reset (nodeId/key/scope), setBinding (nodeId/key/binding or null), label (nodeId/value), and toggle (nodeId/enabled). Region destinations identify template/shared region as parent. All list positions refer to stable IDs. Reject cycles, missing operands and unsafe stale anchors. Client-generated preset/duplicate IDs must be passed as a complete ordered ID list so preview and server identities agree.

Return 400 malformed, 401 unauthenticated, 403 insufficient role on a visible resource, 404 missing/foreign, 409 conflicting state/idempotency, 412 stale If-Match with current revision, 413 too large, 422 semantic validation, 428 missing required precondition and 429 rate limit with Retry-After. Log tracing ID server-side. Private APIs are no-store.

Structural undo uses a restoreSubtree command with a validated subtree, insertion anchor and absent-ID preconditions. Apply tab label and panel edits atomically when slot membership changes. A PATCH may coalesce several commands, but a failed command aborts the batch.
