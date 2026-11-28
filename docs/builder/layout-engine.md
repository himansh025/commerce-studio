# Layout

Use logical CSS properties. Containers expose flow (row/column/grid, column default), axis alignment (start/center/end/stretch, stretch cross-axis and start main-axis by default), distribution (start/center/end/space-between, start default), wrap (false), gap (0–96 px, 16), padding per logical edge (0–128, 0), and width mode (full/contained, contained). Grid exposes columns (1–12, 1 mobile/2 tablet/3 desktop) and uses equal minmax(0,1fr) tracks. No dense packing. Contained width uses the theme max content width and minimum gutters.

Children support width and height fit/fill/fixed (fit default), fixed values 1–1920 px, optional min/max 0–1920 and alignment auto/start/center/end/stretch (auto). Validate min ≤ max and clamp fixed dimensions to both configured bounds and available width. Gap/padding, dimensions and alignment are responsive. CSS uses border-box, min-inline-size:0, max-inline-size:100% and eligible overflow wrapping. Background/overlay styling is rendered separately. Preview and storefront use the same CSS and rounding.

Test row, column, grid, nested wrap, RTL logical direction, 200% text zoom and long text at 320 px. CSS flow order stays aligned with reading order for any interactive content.
