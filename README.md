# Commerce Studio

Commerce Studio is an independent, multi-tenant visual commerce builder. Merchants will compose reusable sections and blocks, preview responsive pages and publish immutable storefront releases. Commerce providers supply catalog, cart and checkout capabilities.

Studio opens an editable sample page. Add sections and nested blocks, edit content and layout, reorder through the layer tree, and preview desktop, tablet and mobile widths. Save draft stores the page in the current browser.

The editor currently supports **Hero**, **Custom layout**, **Announcement**, **Promotional banner**, **Image with text**, **Gallery**, **FAQ**, **Testimonials**, **Specifications**, **Size guide**, and **Logo list** sections. Content slots accept Heading, Text, Button, Link, Group, Row, Column, Grid, Spacer, Divider, Badge, Icon, Image, Accordion, Review, Icon button, Button group and Social icons blocks. The Image block uses the bundled sample reference. The larger documentation catalog describes planned components.

In **Sections**, add a section or select one in the layer tree. Use **Add block inside** in the inspector or the plus control beside a container. Select a component in the tree or click it in the canvas to edit its settings. The Hero height control edits the active preview breakpoint. To make a Button navigate, enter its destination and apply the link. Links are active in Preview and on the storefront.

## Develop locally

Use Node.js 24.22.3 or newer in the 24.x line, or 26.13.1 or newer in the 26.x line, with pnpm 11.25.0. The workspace no longer pins a single local Node executable. CI checks both supported Node lines; dependencies and the frozen lockfile are unchanged.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Studio starts on port 3000. Run `pnpm dev:storefront` for the storefront on port 3001. Open `http://localhost:3001/sample` to see the standalone sample rendered by the same package as the Studio canvas. The storefront root has no default site. Published pages are served under `/sites/<workspace>`. The sample uses an [Unsplash image](https://images.unsplash.com/photo-1464822759023-fed622ff2c3b).

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

- [Project requirements](PROJECT_SPEC.md)
- [Product vision](docs/01-product-vision.md)
- [Shopify research](docs/02-shopify-research.md)
- [System architecture and decisions](docs/03-system-architecture.md)
- [Implementation roadmap](ROADMAP.md)
- [Repository instructions](AGENTS.md)

## Run the workspace MVP

```sh
docker compose up -d --wait
export DATABASE_URL=postgres://commerce:commerce_local@127.0.0.1:55432/commerce
export STUDIO_ORIGIN=http://localhost:3000
export STOREFRONT_ORIGIN=http://localhost:3001
export STUDIO_ALLOW_REGISTRATION=true
pnpm db:migrate
pnpm dev
```

Run `pnpm dev:storefront` in a second terminal with the same database URL. At `http://localhost:3000`, create a workspace, choose a page and starter template, save a draft, then publish the saved pages. Public routes are under `http://localhost:3001/sites/<workspace>`. Activate an older release from Releases to roll back. Renaming or archiving a page affects draft routing until the next publish. `/demo` still offers a browser-local sample.

Run `pnpm test:db` against a disposable migrated PostgreSQL database. The integration test creates unique workspaces and leaves their records for inspection.

This runnable MVP uses password sign-in, one owner and optional role-scoped teammates per workspace, server-side sessions and workspace-scoped database access. Registration defaults to disabled. Public deployment needs an HTTPS origin, managed database credentials, a reverse proxy with request throttling, an operator recovery and user lifecycle policy, and a production security and accessibility review. The published URL uses a workspace slug. Custom domains, managed identity, shared theme-template editing, commerce integrations and marketplace support remain roadmap items.

### Invite teammates and recover an account

Open **Team** as the workspace owner to issue a 48-hour invitation for a new email address. Share the code privately, then have the recipient choose **Use invitation** on the sign-in page. Publishers can edit and publish, editors can save drafts, and viewers can preview saved pages. Only owners can change roles, revoke invitations, or remove members. An account belongs to one workspace.

In **Account**, re-enter your password to generate a one-time recovery code. Store it privately. Use **Use recovery code** on the sign-in page to set a new password. A successful reset revokes existing sessions, and generating a replacement code invalidates the previous one. This flow requires a code saved in advance. Email delivery and operator-assisted recovery require separate setup.

### Share a layout across pages

In **Edit page details**, name a shared template from the current saved draft. Select that template when creating another page. Saving layout edits from a linked page updates all linked page drafts atomically, while each page keeps its own title and slug. Publishing switches all reviewed drafts together. Detach a page to keep its current layout as an independent draft.

### Responsive image controls

Select an Image block to edit its fit, aspect ratio and horizontal/vertical focal position at the active preview breakpoint. Original proportions ignore the requested ratio. Cover crops; contain preserves the entire image. Existing documents default to a centered focal point. Focal settings use integer percentages (0–100) at the instance level; asset-level normalized coordinates remain future work. Smart currently uses a conservative contain fallback, not subject detection or background matching. Image upload and asset processing are still pending. Tests cover the new schema and shared rendering output; browser verification is required before release.

### Canvas drag and drop (incremental implementation)

Editor nodes can be dragged directly in the same-origin edit canvas, and layer handles can target the canvas. Drop indicators distinguish before/after in row, column and grid layouts and an inside zone for compatible containers. Sidebar rows use before/after; the plus control accepts inside drops. A shared move operation validates the entire resulting tree before history changes; missing targets, incompatible slots and cycles leave the source intact. This uses native desktop drag events in the existing script-disabled iframe, not the future dedicated-origin pointer bridge. Touch, palette dragging, auto-scroll, keyboard target navigation and browser verification remain pending.

### Content sections

Image with text provides independent content and image slots, an editable media position and per-device aspect ratio. Gallery exposes responsive column count and gap; add images through its media slot. FAQ seeds an Accordion with a nested text answer; add entries, edit questions and configure whether each opens by default. Edit mode opens disclosures for child editing; preview/storefront use native details/summary behavior. Media slots currently accept images only (video ingestion remains pending); the bundled sample asset is used until the media library exists. The full theme and commerce catalog is not implemented by these additions.

### Catalog expansion

The section picker reads public preset metadata from the registry and both pickers offer text search. New content sections include editable testimonial rows, specifications, a chest/waist size table (cm/in), and a logo grid using Image children. New blocks include Review, Icon button, Button group and Social icons (accessible lettermark links). No fictitious testimonials are seeded. Composition presets add two columns, three cards, multirow, brand story, spacer, badge row, two actions, social links, quote feature and split hero. Logo upload, arbitrary size-table columns, provider reviews, commerce/form actions, video assets and extensions remain capability-gated. Existing types and preset versions are unchanged. Browser checks and full catalog expansion remain outstanding.

### Rich content and motion

Rich text uses an allowlisted, 64 KiB JSON AST with paragraph, heading, list, link, strong and emphasis rendering. The inspector edits a limited Markdown-like notation; unsupported markup remains literal text. Marquee supports up to eight messages, a rate control, pause and reduced-motion fallback. Slideshow uses native scroll snapping and previous/next fragment links, with an optional wrap mode. It does not yet implement timed autoplay or the complete pointer/keyboard carousel specification. No executable merchant HTML or JavaScript is introduced. The searchable picker includes four more presets: Slideshow, Rich text, Scrolling marquee and Editorial content.

### Global header and footer sections

The section picker targets Header, Body or Footer according to the registry. Header and Footer are singleton types. Edit store name, sticky header behavior, authored navigation links and footer legal links/copyright, and add nested extras. Mobile navigation is a native disclosure; desktop navigation uses native links. Existing documents without authored global sections retain the sample shell. Navigation, Footer links, Social links and Copyright are additional presets, not distinct component types. Menu-resource selection, internal page ID resolution, real logo uploads, cart integration and the full mobile drawer focus/escape behavior remain pending.

### Nested tabbed content

Tabs and Tab panel are independently editable nested blocks. The Tabs and Collapsible content presets are available in the picker. Native radio controls provide keyboard navigation and visible focus; the final ARIA tabs pattern remains pending.

### Interactive catalog

Countdown, Popup and Tooltip blocks and three new presets are implemented. Countdown uses an ISO UTC deadline with server-rendered initial values and a small trusted storefront runtime. Popup uses native modal dialogs with nested content; tooltip uses focus/hover and Escape dismissal. No merchant-authored JavaScript is evaluated. Edit mode remains script-free; sandboxed preview currently shows static countdown values and cannot open modal dialogs. Production browser testing and script policy review are required. Forms, media ingestion and commerce adapter components remain pending.

### Commerce catalog (fixture-backed)

Six commerce section definitions and sixteen scoped block definitions support deterministic editor fixture previews. The shared renderer accepts an explicit catalog and omits public commerce sections when no catalog is configured. Purchases are disabled; variant picker currently shows availability without changing selection, and real provider reads, source selection, variant synchronization, cart mutations, checkout, provider sorts, complete settings coverage and browser tests remain pending. Fixture records are never published implicitly. This is a catalog increment, not production commerce integration.
