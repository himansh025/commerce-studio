# Component styles

Style-capable definitions expose scheme (inherit/base/inverse/accent or theme token ID), text tone (inherit/default/muted/accent), typography role (inherit/body/heading/label), surface (transparent or color token), border (none/solid), border color (border token), border width (0–4 px, 1), radius (none/sm/md/lg/pill token) and shadow (none/sm/md token). Component values override nearest scheme values. Editor management surfaces use separate tokens.

Background is a tagged value none/image/video (none default) with same-site desktop and optional mobile asset, fit (cover default), focal override and optional poster. Overlay defaults to black at 0% opacity; permit token or color and opacity 0–80%. Compile allowlisted CSS variables without merchant stylesheets. Validate contrast on known solid colors and show an advisory for image-dependent cases. See [positioning](positioning-engine.md).
