# Catalog expansion

These proposals carry forward the identifiers from the original repository catalogs. A type marked **preset** reuses its named definition and counts toward preset coverage only. A **gated** entry needs the stated capability before it can be registered. Section and block names are namespaced by kind. Each settings cell gives seed values for the entry's default preset; missing required refs start empty in draft. Child slots have zero minimum unless a seed or explicit minimum is given. Each test also runs the [common catalog checks](presets.md). Values inherit [component codecs](component-schema.md) and shared responsive settings. Levels and ratios use the main catalog domains.

## Blocks

Unless specified, blocks are leaves placed in content slots only after their type is explicitly added to the registry allowlist. Product/collection blocks are restricted to their named commerce contexts. Form-field presets go in Form fields only. Any motion pauses on reduced motion and receives a static fallback.

| ID | Default settings, slots and data | Responsive behavior and acceptance |
|---|---|---|
| marquee | messages=[New arrivals] (1–8 text); rate=30 px/s (10–60), pause=true; literal | Fit narrow container; pause accessible and duplicates hidden from AT. |
| svg · gated | asset=null, alt=asset default; approved sanitized static vector rendition only | Preserve ratio; malicious markup rejected by ingest. |
| gif · gated | asset=null, poster=null, autoplay=false; animation ingest capability | Show poster on reduced motion; pause control works. |
| model-3d · gated | asset=null, poster=null, label=Product model; model ingest and viewer | Lazy mobile viewer; keyboard can reach fallback and exit. |
| stack · preset | Column with gap=24 px; content children, empty | Preserve DOM order and spacing on mobile. |
| container · preset | Group with contained width and padding=24 px; content children, empty | Max-width and gutters clamp to viewport. |
| icon-button | icon=arrow, label=Details, href=null; link binding | Visible focus, accessible name and 44 px target. |
| button-group | gap=8 px, alignment=start; actions Button/Icon Button 1–4, seed Button | Wrap without changing focus order. |
| cta · preset | Button with label=Explore, style=secondary | CTA supports same bindings and wraps as Button. |
| product-description | truncate=0 (0–500, 0 full); sanitized product description | Long lists wrap; safe fallback on absence. |
| product-sku | prefix=SKU; variant SKU | Updates with variant; omit absent SKU. |
| quantity | minimum=1, maximum=10, step=1 (each 1–99); product form scoped | Keyboard change updates add-to-cart quantity; server clamps allowed range. |
| buy-now · gated | label=Buy now; selected variant and checkout capability | Pending/error visible; approved checkout URL only. |
| wishlist · gated | label=Save item; product ID and provider wishlist capability | Toggle accessible state; sign-in status handled at all sizes. |
| stock-status | availableText=In stock, unavailableText=Sold out; variant availability | Text survives forced colors, state follows selection. |
| discount | mode=percent (percent/amount); active compare-at and price | Hide absent or zero discount; minor-unit math verified. |
| vendor | prefix=empty; provider vendor text | Wrap and omit absent vendor. |
| swatches · preset | Variant Picker with buttons and approved swatch token hints | Text names accessible; unavailable variants announced. |
| collection-link | label=View collection; collection URL | Omit absent URL; keyboard activates real link. |
| text-input · preset | Input kind=text, key=name, label=Name, required=false | Label and validation follow Input. |
| email-input · preset | Input kind=email, key=email, label=Email, required=true | Email keyboard and server validation. |
| phone-input · gated preset | Input adds tel enum, key=phone, label=Phone, required=false | No locale-specific rejection without declared policy. |
| textarea · preset | Input kind=textarea, key=message, label=Message, required=true | Label remains visible and text area resizes vertically. |
| select · gated preset | Input adds select enum, key=option, label=Option, choices=[{value:general,label:General}] (1–30) | Native selection and rejected tampered choice. |
| checkbox · preset | Input kind=checkbox, key=consent, label=I agree, required=false | Label hit target and explicit bool serialization. |
| submit · preset | Form submit label control, label=Send when preset applied | Form has one native submit action and pending state. |
| popup | label=More information; dialog panel 1–8, seed Paragraph; user activation only | Modal fits viewport and restores focus after Escape. |
| tooltip | label=More info; text=Details (≤160); plain noninteractive | Shown on focus/hover, dismissible and absence of click trap. |
| collapsible · preset | Accordion defaultOpen=true, label=Read more, seeded Paragraph | Native disclosure keyboard behavior. |
| social-icons | channels=[] (≤8 channel enum and HTTPS URL), size=24 px (16–48) | Label links by channel and wrap on mobile. |
| share-button | label=Share; page canonical binding | Use native share or clipboard with accessible feedback. |
| review | quote=empty, author=empty; optional authorized review ID | Omit absent review; never generate rating statistics. |
| trust-badge · preset | Badge text=Secure checkout, tone=neutral; editable factual claim | Text remains legible; merchant must confirm claim before publish. |
| custom-html · gated | approved rich text AST=empty, allowed HTML import normalized to AST | Discard unsupported markup and prove no script execution. |
| embed · gated | provider=null, externalId=empty, label=Embedded content, ratio=16:9; approved provider only | Consent and activation before network; sandbox and aspect stable. |
| custom-css · gated | structured style overrides={} with existing property codecs; advanced role | Reject raw selectors/URLs; verify scoped CSS and responsive parity. |

## Sections

Unlisted section candidates use body. Header variants use header, footer variants use footer. Content slot means the exact catalog eligibility in [nesting rules](nesting-rules.md). Product and collection profile presets inherit the parent scope, cards and settings. Query strategies require matching adapter capability and a configured source before live use.

| ID | Default settings, slots and context | Responsive behavior and acceptance |
|---|---|---|
| announcement-bar · preset | Announcement with text=Welcome; retain header/body placement | Wrap and respect dismissal behavior. |
| mega-menu · gated | menu=null, columns=3 (1–5); optional promo content 0–4; menu tree depth ≤3 | Collapse to labeled drawer; keyboard submenus and focus recovery. |
| navigation · preset | Header with logo null and showCart=false | Menu drawer and active route markers. |
| promotion-bar · preset | Announcement with text=Explore the offer, dismissible=true | Session dismissal and no overlay overlap. |
| image-banner · preset | Hero with background=image and null image; seeded Heading/Button | Required image before publish; focal preview and contrast. |
| slideshow · preset | Slider with two seeded Groups each with Heading, autoplay=false | Keyboard and swipe advance without reordering document. |
| video-hero · preset | Hero with background=video, null asset/poster | Reduced-motion and blocked-autoplay poster. |
| split-hero · preset | Split hero preset; content and media in Row/Column | Stack media then text without focus-order reversal. |
| parallax-hero · gated | Hero plus scroll effect (off default; offset 0–24 px) | Disable effect on mobile/reduced motion and verify no CLS. |
| 3d-hero · gated | Hero foreground with required Model 3D placement | Poster fallback and lazy loading. |
| bestsellers · preset | Product grid, provider sort=sales desc, limit=8 | Fallback to configured collection order when unsupported. |
| new-arrivals · preset | Product grid, provider sort=created desc, limit=8 | Verify pagination preserves provider ordering. |
| recommendations · gated | source=current product, limit=4 (1–12), card seeded product parts | Omit section when no recommendations, verify scoped products. |
| quick-shop · gated | Product grid with modal details, default closed; product context plus cart capability | Dialog fits view and restores focus; price/stock match variant. |
| product-comparison · gated | products=[] (2–4 refs), fields=[price,availability] | Table uses labeled headers and controlled horizontal scrolling. |
| collection-carousel | collections=[] (≤24), visible=1/2/3; card collection parts seeded image/title | Snap, keyboard and empty handling. |
| featured-collection · preset | Product Grid scoped to selected collection, limit=4 | Render selected collection products with no implicit fallback source. |
| category-cards · preset | Collection Grid, columns=2/3/4 | Verify card context follows intended collection. |
| collection-banner | collection=null or route context; card collection parts 1–3 seeded title/image | Stack media and text and omit missing optional image. |
| rich-text · preset | Custom Layout with one Rich Text block | Sanitize nested links and preserve heading hierarchy. |
| multicolumn · preset | Custom Layout with Grid and 3 Columns seeded Heading | Collapse to one track on mobile. |
| multirow · preset | Custom Layout with two Image With Text-style nested Rows made from Image + Column | Stack and retain DOM order. |
| collage · preset | Gallery with columns=2/2/3 and aspect-varied assets | Preserve ratio; no dense reordering. |
| tabs · preset | Custom Layout with Tabs | Tab/tabpanel keyboard contract at every size. |
| accordion · preset | FAQ with one Accordion | Native disclosure semantics. |
| custom-html · gated preset | Custom Layout with gated Custom HTML | Sanitized AST only, no unsupported markup. |
| countdown · preset | Promotional Banner with Heading + Countdown + Button | Timer expiry verified under controlled clock. |
| logo-list | images Image 1–16, seed Image; columns=2/4/6 | Intrinsic logos use contain and meaningful alt. |
| reviews · gated | source=current product, limit=6 (1–12); authorized reviews | Omit empty; display verified data only. |
| trust-badges · preset | Custom Layout → Row with three Badge instances | Wrap and require factual merchant claims. |
| scrolling-marquee · preset | Custom Layout with Marquee | Pausable motion and static reduced-motion fallback. |
| video · preset | Video Section with media Video, manual | Captions and poster responsive. |
| before-after | before=null, after=null image, label=Compare, start=50% (0–100) | Keyboard slider, paired alt and same reserved ratio. |
| shoppable-image · gated | image=null; hotspots=[] (1–8 when live; normalized x/y and product ref) | Keyboard product list mirrors hotspots; bounds check. |
| lookbook · gated | Shoppable Image-style scenes as 1–8 typed image/hotspot records | Stack scenes on mobile; no focus loss switching scenes. |
| product-information · preset | Featured Product using route scope and centered media | Required media/details rules and variant synchronization. |
| specifications | rows=[] (≤30 label/value), optional typed product attributes | Definition list reflows with long values. |
| size-guide | rows=[] (≤30 labels and measurement cells), unit=cm (cm/in) | Accessible table headers and bounded scroll. |
| related-products · preset | Recommendations profile with limit=4 | No current product repeated. |
| bundle-offers · gated | groups=[] (1–6 lists of 2–6 products), label=Add bundle | Atomic provider bundle capability required; disable if stock changes. |
| contact-form · preset | Custom Layout with Form action=contact and email/message fields | Required fields, error summary and no edit-mode submission. |
| map · gated | label=Store location, lat/lng null (±90/±180), approved provider | Show address fallback; no network before consent. |
| blog-posts · gated | blog=null, limit=6 (1–12); titled links via typed blog adapter | Cards stack with date, headline and alt; omit absent image. |
| spacer · preset | Custom Layout with one Spacer at 24 px | No extra landmark/heading or focus. |
| footer-links · preset | Footer with menus=[] and empty extras | Menus labeled and wrap. |
| social-links · preset | Footer extras with Social Icons | Channel labels and keyboard navigation. |
| payment-badges · gated preset | Footer extras from approved payment brand assets, configured providers only | Logos scale; affirm actual accepted methods. |
| copyright · preset | Footer copyright text authored by merchant | Wrap and no fabricated legal claim. |

Original identifiers that become presets keep searchable labels and can map into versioned preset IDs. Presets share behavioral code and do not satisfy distinct runtime component targets by themselves. Promotion requires registry capability review and tests. Further expansion beyond these candidates is a later product decision.
