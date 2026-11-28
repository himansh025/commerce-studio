# Media engine

Original asset records store tenant, MIME, dimensions, checksum, alt, focal point and processing state. Derivatives keyed by asset hash and transform version. Use responsive sizes/srcset, lazy loading outside critical hero, explicit dimensions to prevent layout shift. Video requires poster, controls policy and accessible fallback; autoplay muted only where enabled. Failed derivatives fall back safely.

Ingest validates bytes before readiness. See [asset lifecycle](asset-management.md), [delivery](image-optimization.md) and [smart fit](smart-image-fit.md).
