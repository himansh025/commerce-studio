# Performance

Proposed p75 public Core Web Vitals budgets for mobile storefront: LCP ≤2.5 s, INP ≤200 ms, CLS ≤0.1. Initial JavaScript budget ≤180 KiB compressed on static marketing fixture. Measure cold and warm rendering on agreed mobile hardware and network; track real-user values after launch. Editor p95 command-to-outline ≤100 ms on 500 visible nodes, collapse/virtualize only when focus and DnD stay correct. Benchmark 1,500-node input with 2 MiB cap, avoid full tree serialization for each keystroke.

SSR product/static content, hydrate only interactive parts. Keep immutable asset cache and release-scoped pages. Instrument draft save, renderer duration, outbox backlog and CDN hit ratio. Alert on ingest backlog or failed invalidation; inspect traces without draft content.
