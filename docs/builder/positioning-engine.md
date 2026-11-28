# Positioning

A capable container establishes a relative positioning and isolated stacking context. Background fills inset 0 at level 0 with no pointer events. Overlay at level 1, foreground normal flow at level 2 and explicitly anchored decorative badge at level 3. Clipping applies to media to preserve radius and leaves foreground focus outlines visible.

Anchored badge settings are logical start/end inline and block edges (default inline-end block-start), inline/block offsets 0–48 px (8 default). Advanced absolute position is opt-in per registry capability, limited to noninteractive decorations and a parent with established dimensions. Allow bounded offsets and clamp to container; never persist page coordinates. Focusable controls remain in flow. Disable absolute positioning where content might overlap at narrow widths, with fallback to static flow. Tests cover RTL, overflow, click-through layers and focus rings.
