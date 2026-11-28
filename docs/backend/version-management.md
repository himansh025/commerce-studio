# Version management

Document, component and theme versions are separate. Store immutable revisions with parent and author; create new release rather than editing old one. Migrations deterministic, idempotent where possible and tested with historical fixtures. Restore creates new draft or audited release pointer change. Retention preserves referenced assets and releases; purge only after policy review.
