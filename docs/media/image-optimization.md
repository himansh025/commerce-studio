# Media delivery

Generate immutable variants keyed by source digest, orientation, crop, width, format, quality and pipeline version. Provisional widths 320/480/640/960/1280/1600/1920, never upscale by default. Negotiate AVIF/WebP with compatible source fallback and use CDN cache keys that include format. Render picture for art direction and srcset/sizes using actual slot geometry. Reserve intrinsic size/aspect before load. Give one probable LCP image eager/high priority, lazy-load downstream content. Ensure meaningful images have alt and decorative images empty alt.

Video uses poster, aspect, native controls, captions for speech, preload metadata and adaptive formats when supported. Background clips are decorative, muted/inline, optional on reduced motion and use poster when autoplay is blocked. Defer external media until approved provider/consent and user activation. Test bytes, cache hits and poster fallback with slow network.
