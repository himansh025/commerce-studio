# Section catalog

Initial target scope contains 17 sections. Every row defines its default preset and required tests. Shared layout and style codecs are in [layout](../builder/layout-engine.md) and [styles](../builder/style-engine.md). Unlisted bindings are literal-only; slot aliases are in [nesting](nesting-rules.md). Default empty refs permit insertion in drafts. Commerce sections resolve scoped provider data through the [binding contract](../commerce/dynamic-data-binding.md).

| Section / phase | Settings and default preset | Slots and data context | Responsive and acceptance |
|---|---|---|---|
| header · 6 | logo=null; menu=null; sticky=false; showCart=false | extras content 0–4; nav menu, site name, cart count when provider available | Collapse menu below 1024 px; escape closes drawer and returns focus. |
| announcement · 5 | text=Welcome; href=null; dismissible=false | no children; optional text/link bindings | Wrap full message; dismiss per session and avoid layout overlap. |
| hero · MVP | minHeight=360 px (160–900, responsive); background=none; overlayOpacity=0%; alignment=center | foreground content 1–20; seed Group → Heading and Button with empty link | Stack on mobile, preview focal crop and layering; verify registration in body picker. |
| slider · 5 | autoplay=false; interval=6s (3–15); loop=false | slides Group 1–12, seed one with Heading | Swipe and arrow controls; pause on focus/hover/reduced motion/selection. |
| image-with-text · 5 | mediaSide=start (start/end); ratio=4:3 (1:1/4:3/16:9) | media Image/Video exactly 1 seeded Image; content 1–12 seeded Heading + Paragraph | Stack media then text and preserve interactive order. |
| product-grid · 7 | source=null collection; limit=8 (1–24); columns=2/3/4 | card product parts 1–6 seeded image/title/price; collection context or explicit source | Grid wraps; same card definition rendered against distinct scoped products. |
| product-carousel · 7 | source=null collection; limit=8 (1–24); visible=1/2/4 | same card slot and seed as product-grid | Snap and controls; slide advance never changes document order. |
| featured-product · 7 | product=null; mediaSide=start (start/end) | locked media Product Image and details Group roles; details resolved with named title/price/variant/add-to-cart roles; extras content 0–12; extension 0–4 | Stack gallery above details; stock and selected variant consistent. |
| collection-grid · 7 | collections=[] (≤24 collection refs); columns=1/2/3 | card collection parts 1–3 seeded image/title | Responsive grid; absent collections show editor hint and omit public cards. |
| newsletter · 7 | title=Stay in touch; successText=Subscribed | form exactly one locked Form seeded newsletter action with email; tenant consent policy | Keyboard input and localized server feedback; never collect in edit mode. |
| testimonials · 5 | entries=[{quote:Customer quote, author:Customer}] (1–12; both text/long); columns=1/2/3 | no children | Wrap quotations, preserve attribution, no fabricated rating data. |
| faq · 5 | heading=Frequently asked questions | entries Accordion 1–20, seed one | One disclosure can open without changing other entries. |
| gallery · 5 | columns=2/3/4; gap=16 px (0–64) | media Image/Video 1–24 seeded Image | Reserve aspect ratios; no overflow after deferred loads. |
| video-section · 5 | heading=Video; aspect=16:9 (16:9/4:3/1:1) | media Video exactly one; seed manual playback | Responsive poster, captions and controls; usable with reduced motion. |
| promotional-banner · 5 | background=none; overlayOpacity=0%; width=contained (contained/full) | foreground content 1–12, seed Heading + Button | Long CTA label wraps and focus stays above overlay. |
| footer · 6 | copyright=empty; menus=[] (≤4 menu refs); legalLinks=[] (≤12 label/link); scheme=base | extras content 0–12, no seed; uses site identity | Columns stack and landmarks are labeled. |
| custom-layout · MVP | shared layout; width=contained; flow=column | body content 0–50, seed empty | Supports nested row/grid and predictable empty insertion target. |

Provider-context details in Featured Product are a specialized Group definition instance. Its registry variant accepts locked Product Title and Product Price plus optional single Variant Picker and Add to Cart role. Generic Group eligibility stays unchanged. The seed includes all four roles. Variant Picker and Add to Cart can be disabled only as a pair if purchase is intentionally unavailable.

The remaining original section candidates and their dispositions are specified in [catalog expansion](catalog-expansion.md).
