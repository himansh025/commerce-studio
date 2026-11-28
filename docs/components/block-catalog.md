# Block catalog

Proposed 65 block identifiers; final definitions require research and implementation review. Category does not imply compatibility. All blocks inherit versioned schema, ID, responsive visibility, spacing and token settings where supported. Leaf blocks reject children; containers declare slots. Each renderer must pass schema/default, invalid-parent, desktop/mobile, keyboard and editor/storefront parity tests. Commerce blocks require typed resource context; missing context renders a safe editor placeholder and explicit storefront fallback.

| Category | ID | Initial contract |
|---|---|---|
| Text | `heading` | text, level H1–H6; default H2; preserve semantic hierarchy |
| Text | `paragraph` | plain text; default short paragraph; wrap long words |
| Text | `rich-text` | sanitized structured document; default one paragraph |
| Text | `badge` | Editable badge content; validated settings, responsive sizing and accessible output |
| Text | `link` | Editable link content; validated settings, responsive sizing and accessible output |
| Text | `marquee` | Editable marquee content; validated settings, responsive sizing and accessible output |
| Media | `image` | asset, alt, ratio, fit, focal point; default placeholder; preserve proportions |
| Media | `video` | asset/provider, poster, controls, mute, loop; default controls enabled |
| Media | `icon` | Validated media asset or approved source; accessibility fallback and responsive dimensions |
| Media | `svg` | Validated media asset or approved source; accessibility fallback and responsive dimensions |
| Media | `gif` | Validated media asset or approved source; accessibility fallback and responsive dimensions |
| Media | `model-3d` | asset, poster, accessible fallback; lazy load |
| Layout | `group` | direction, align, justify, gap, width; default column; general children |
| Layout | `row` | group preset with horizontal direction; stack on mobile |
| Layout | `column` | group preset with vertical direction |
| Layout | `grid` | columns, tracks, gap; default two columns; collapse on mobile |
| Layout | `stack` | group preset with vertical gap |
| Layout | `divider` | Spacing/layout primitive; no arbitrary positioning; responsive bounds |
| Layout | `spacer` | Spacing/layout primitive; no arbitrary positioning; responsive bounds |
| Layout | `container` | max width, padding, alignment; accepts layout/content children |
| Actions | `button` | label, destination, appearance; default link; no arbitrary JS |
| Actions | `icon-button` | Editable icon button content; validated settings, responsive sizing and accessible output |
| Actions | `button-group` | gap, align; accepts button/icon-button/cta |
| Actions | `cta` | Editable cta content; validated settings, responsive sizing and accessible output |
| Product | `product-image` | product context, asset fallback, fit; default primary image |
| Product | `product-title` | Resolve product title from current product/variant context; safe missing-data state |
| Product | `product-price` | product/variant context, currency formatting; never hardcode price |
| Product | `product-description` | Resolve product description from current product/variant context; safe missing-data state |
| Product | `product-rating` | Resolve product rating from current product/variant context; safe missing-data state |
| Product | `product-sku` | Resolve product sku from current product/variant context; safe missing-data state |
| Product | `quantity` | Resolve quantity from current product/variant context; safe missing-data state |
| Product | `variant-picker` | product variants; select valid available combination; synchronize price/stock |
| Product | `add-to-cart` | selected product/variant, quantity; submit via commerce adapter; error state |
| Product | `buy-now` | selected valid variant; adapter checkout capability required |
| Product | `wishlist` | Resolve wishlist from current product/variant context; safe missing-data state |
| Product | `stock-status` | Resolve stock status from current product/variant context; safe missing-data state |
| Product | `discount` | Resolve discount from current product/variant context; safe missing-data state |
| Product | `vendor` | Resolve vendor from current product/variant context; safe missing-data state |
| Product | `swatches` | Resolve swatches from current product/variant context; safe missing-data state |
| Collection | `collection-image` | Resolve collection image from collection context; safe missing-data state |
| Collection | `collection-title` | Resolve collection title from collection context; safe missing-data state |
| Collection | `collection-description` | Resolve collection description from collection context; safe missing-data state |
| Collection | `collection-link` | Resolve collection link from collection context; safe missing-data state |
| Forms | `form` | action capability, fields, consent; default no external endpoint; validated submission |
| Forms | `text-input` | name, label, placeholder, required; parent form |
| Forms | `email-input` | name, label, consent/required; parent form; validate email |
| Forms | `phone-input` | name, label, country hint; parent form |
| Forms | `textarea` | name, label, max length; parent form |
| Forms | `select` | name, label, choices; parent form |
| Forms | `checkbox` | name, label, required; parent form |
| Forms | `submit` | label; parent form; prevent duplicate submit |
| Interactive | `accordion` | repeatable titled panels; accessible expanded state; nested content |
| Interactive | `tabs` | repeatable labeled panels; keyboard tab behavior; nested content |
| Interactive | `countdown` | Explicit interaction settings; keyboard support; reduced motion; no global side effects |
| Interactive | `popup` | Explicit interaction settings; keyboard support; reduced motion; no global side effects |
| Interactive | `tooltip` | Explicit interaction settings; keyboard support; reduced motion; no global side effects |
| Interactive | `collapsible` | Explicit interaction settings; keyboard support; reduced motion; no global side effects |
| Social | `social-icons` | Editable social icons content; validated settings, responsive sizing and accessible output |
| Social | `share-button` | Editable share button content; validated settings, responsive sizing and accessible output |
| Social | `review` | Editable review content; validated settings, responsive sizing and accessible output |
| Social | `trust-badge` | Editable trust badge content; validated settings, responsive sizing and accessible output |
| Advanced | `custom-html` | sanitized HTML only; advanced role; no scripts |
| Advanced | `embed` | Restricted capability with validation and safe fallback |
| Advanced | `custom-css` | scoped validated styling; advanced role; forbid unsafe URLs and selectors |
| Advanced | `app-block` | approved extension manifest, version, slot; sandbox; no arbitrary execution |

