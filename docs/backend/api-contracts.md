# API contracts

Proposed endpoints: GET /themes/:id/draft; PATCH /themes/:id/draft with baseRevision and validated commands; POST /themes/:id/publish with revisionId; POST /themes/:id/rollback with releaseId; GET /pages; POST /assets/upload-intent. Return revision IDs and typed errors (400 invalid, 401 unauthenticated, 403 forbidden, 409 conflict, 422 invalid tree, 429 throttled). Authenticate every request; resolve tenant server-side; idempotency keys for publish. Define OpenAPI before implementation.
