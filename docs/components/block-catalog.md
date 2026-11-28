# Block catalog

These 30 definitions cover the currently named block scope. MVP marks the hero path and general composition needed to support it. All settings use the [codecs and defaults](component-schema.md); slot names and limits below apply in addition to [nesting](nesting-rules.md). Each row's initial configuration is the default preset, with child seeds stated where applicable. Use common [responsive controls](../builder/responsive-engine.md) only where the type permits layout dimensions or visibility. Test the final column at phone and desktop widths and verify invalid settings are rejected.

| ID and phase | Settings and default preset | Slots / bindings | Responsive and acceptance |
|---|---|---|---|
| heading · MVP | text=Heading; level=2 (1–6); scale=heading token | text may bind text | Wrap long words; heading tag matches configured level. |
| paragraph · MVP | text=Paragraph (long); alignment=start (start/center/end) | text may bind text | Wrap and honor logical alignment in RTL. |
| rich-text · MVP | body=empty rich AST | body may bind rich text | Safe links and lists; reject script nodes. |
| link · MVP | label=Learn more; href=null; newTab=false | label/href bind compatible fields | Native link wraps; omit absent href and warn if intended for publish. |
| badge · MVP | text=New; tone=accent (neutral/accent/success); placement=flow (flow or corner) | text binds text; corner requires capable parent | Badge stays within container at 320 px. |
| image · MVP | asset=null; mobileAsset=null; alt=asset default; decorative=false; fit=cover (cover/contain/original/smart); ratio=auto or 1:1/4:3/16:9; focal override=null | asset binds image | Source switch at 640 px; meaningful alt or explicit decorative is required for used image. |
| video · MVP | asset=null; mobileAsset=null; poster=null; captions=null; label=Video; playback=manual (manual/muted-loop); fit=contain (cover/contain) | asset binds video | Mobile source override; native controls for meaningful video; captions required for speech. |
| icon · MVP | key=star (star/check/arrow/heart); size=24 px (12–96); label=empty | — | Inline approved glyph; empty label hides from accessibility tree. |
| group · MVP | shared layout settings; flow=column; gap=16 px | children content 0–50 | Nested layout and independent layering; test row→column override. |
| row · MVP | shared layout; direction=row; wrap=true | children content 0–50 | Mobile column default; tab order stays coherent. |
| column · MVP | shared layout; direction=column; gap=16 px | children content 0–50 | Long text cannot force horizontal scroll. |
| grid · MVP | shared grid settings; columns=1/2/3 mobile/tablet/desktop | children content 0–50 | Grid tracks shrink; same reading order. |
| spacer · MVP | space=16 px (0–128, responsive) | — | Empty non-focusable block matches configured size. |
| divider · MVP | thickness=1 px (1–8); color=border; orientation=horizontal (horizontal/vertical) | — | Width/height follows orientation; semantic separator. |
| button · MVP | label=Shop now; href=null; style=primary (primary/secondary/text); newTab=false | label and href bind compatible fields | Valid link or inert draft treatment; hit area min 44 px on touch. |
| form · 7 | action=contact (contact/newsletter); submitLabel=Send; successText=Thanks | fields input 1–12, seed email; no nested forms or iframe apps | Inline errors and server error summary; one server submission per retry key. |
| input · 7 | key=email; label=Email; kind=email (text/email/textarea/checkbox); required=true; placeholder=empty | Form fields only; no binding | Real label and unique keys per form; visible errors on keyboard submit. |
| product-image · 7 | ratio=1:1 (1:1/4:3/auto); fit=contain (cover/contain); position=0 (0–19) | product media context | Responsive sources; no broken image for absent media. |
| product-title · 7 | level=2 (1–6); linkToProduct=true | product title/URL | Heading wraps and points to product when eligible. |
| product-price · 7 | showCompareAt=true | active variant price/currency | Sale pricing has text alternative; formats minor units correctly. |
| product-rating · 7 | showCount=true | product rating summary | Hide absent rating; announce value/scale/count. |
| variant-picker · 7 | display=buttons (buttons/select); showUnavailable=true | product variants; one per product detail form | Selection updates scoped variant/availability; disabled value is explained. |
| add-to-cart · 7 | label=Add to cart; quantity=1 (1–99) | active in-stock variant; one per product form | Pending, error and success announced; prevent duplicate submit. |
| collection-image · 7 | ratio=4:3 (1:1/4:3/auto); fit=cover (contain/cover) | collection image | Responsive rendition and descriptive alt. |
| collection-title · 7 | linkToCollection=true; level=2 (1–6) | collection title/URL | Wrap and route to collection. |
| collection-description · 7 | truncate=0 (0–500, 0 shows full) | collection description | Rich output sanitized; truncate by visible characters only. |
| accordion · 5 | label=Details; defaultOpen=false | body panel 1–12, seed Paragraph | Native disclosure semantics; collapsed content unreachable by Tab. |
| tabs · 5 | labels=[Overview, Details] (2–6 text); initial=0 (valid index) | panels Group 2–6 seeded with two Groups; one label per panel, operations keep pair aligned | Narrow view scrolls tab list; arrow/Home/End and selected panel work. |
| countdown · 5 | endsAt=null (ISO-8601 instant); finishedText=Offer ended | optional date binding | UTC instant with server clock base; no per-second live announcements. |
| app-block · 7 | installationId and extensionId required; settings validated against manifest | extension slots only; app-scoped capability data | Declared sizing, sandbox policy and revocation fallback. |

The remaining original block candidates and their dispositions are specified in [catalog expansion](catalog-expansion.md).
