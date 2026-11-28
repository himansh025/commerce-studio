# Image optimization

Use validated decode, orientation normalization, metadata stripping as appropriate, bounded pixel count and worker processing. Produce width-based WebP/AVIF and fallback formats, preserve transparency where needed. Cache immutable content hashes; set sizes per actual layout. No upscaling by default. Use eager priority for single critical hero, lazy for below fold. Measure LCP/CLS on storefront.
