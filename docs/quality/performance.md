# Performance

Keep editor shell separate from storefront bundles. Memoize node rendering by ID/revision, virtualize large trees, batch geometry and lazy load inspector/media. Optimize images and cache published output by tenant/release/locale. Proposed storefront targets p75 LCP <=2.5s, CLS <=0.1, INP <=200ms; measure representative devices and networks. Profile large nested documents before increasing limits.
