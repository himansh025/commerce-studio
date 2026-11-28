# Responsive rules

Mobile is base (<640 CSS px), tablet begins at 640, desktop at 1024. Sparse overrides cascade mobile → tablet → desktop. Editor viewport toggles change canvas only; inspector scope determines write target and shows inheritance. Reset removes one key, not the entire breakpoint. Media mobile override uses the mobile size range, falling back to default asset.

Eligible overrides include flow, wrap, grid tracks, gap, spacing, sizing, alignment, explicit visibility and decorative ordering. Visibility uses display:none and excludes hidden content from focus and accessibility tree. Hidden nodes remain selectable in layer tree. Responsive visual order may reorder only noninteractive, non-semantic decorations with no reading-order dependency; all other order changes require canonical tree operations. Verify 639/640/1023/1024 boundary behavior and reduced-motion settings.
