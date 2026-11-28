# Section catalog

Proposed 60 section identifiers. Each section definition owns layout and typed slots; presets instantiate fresh IDs. All inherit section width, padding, color scheme, responsive settings and optional background/overlay where supported. Do not allow arbitrary child types. Every entry requires default preset rendering, compatibility tests, mobile overflow tests and accessible output. Specialized commerce actions stay in the renderer/adapter.

| Category | Section | Initial slots / behavior |
|---|---|---|
| Header | `header` | logo, nav, search, account, cart slots; responsive menu |
| Header | `announcement-bar` | Restricted navigation/brand/content slots; responsive and keyboard behavior |
| Header | `mega-menu` | Restricted navigation/brand/content slots; responsive and keyboard behavior |
| Header | `navigation` | Restricted navigation/brand/content slots; responsive and keyboard behavior |
| Header | `promotion-bar` | Restricted navigation/brand/content slots; responsive and keyboard behavior |
| Hero | `image-banner` | background media; foreground group with heading/text/buttons; focal point and overlay |
| Hero | `slideshow` | repeatable slide groups with background media and foreground content; accessible navigation |
| Hero | `video-hero` | Media and compatible content groups; responsive ratio and accessibility controls |
| Hero | `split-hero` | Media and compatible content groups; responsive ratio and accessibility controls |
| Hero | `parallax-hero` | Media and compatible content groups; responsive ratio and accessibility controls |
| Hero | `3d-hero` | Media and compatible content groups; responsive ratio and accessibility controls |
| Products | `featured-product` | product context; media gallery and information group with variant/price/actions |
| Products | `product-grid` | heading, product-card template, optional view-all; query source and responsive columns |
| Products | `product-carousel` | Typed product source/context; editable heading and compatible product content slots |
| Products | `bestsellers` | Typed product source/context; editable heading and compatible product content slots |
| Products | `new-arrivals` | Typed product source/context; editable heading and compatible product content slots |
| Products | `recommendations` | Typed product source/context; editable heading and compatible product content slots |
| Products | `quick-shop` | Typed product source/context; editable heading and compatible product content slots |
| Products | `product-comparison` | Typed product source/context; editable heading and compatible product content slots |
| Collections | `collection-grid` | collection data source and repeated card template; heading and view-all |
| Collections | `collection-carousel` | Typed collection source; card template and optional heading/CTA |
| Collections | `featured-collection` | Typed collection source; card template and optional heading/CTA |
| Collections | `category-cards` | Typed collection source; card template and optional heading/CTA |
| Collections | `collection-banner` | Typed collection source; card template and optional heading/CTA |
| Content | `rich-text` | Content groups with compatible text, media and actions; section-specific layout/settings |
| Content | `image-with-text` | media slot and content group; direction, ratio and mobile stacking |
| Content | `multicolumn` | Content groups with compatible text, media and actions; section-specific layout/settings |
| Content | `multirow` | Content groups with compatible text, media and actions; section-specific layout/settings |
| Content | `collage` | Content groups with compatible text, media and actions; section-specific layout/settings |
| Content | `tabs` | Content groups with compatible text, media and actions; section-specific layout/settings |
| Content | `accordion` | Content groups with compatible text, media and actions; section-specific layout/settings |
| Content | `custom-html` | sanitized content; no scripts |
| Marketing | `countdown` | heading, timer, CTA; expiry behavior and timezone |
| Marketing | `promotional-banner` | Content groups with compatible text, media and actions; section-specific layout/settings |
| Marketing | `newsletter` | heading, description, form with email and submit; consent and error/success states |
| Marketing | `logo-list` | Content groups with compatible text, media and actions; section-specific layout/settings |
| Marketing | `testimonials` | Content groups with compatible text, media and actions; section-specific layout/settings |
| Marketing | `reviews` | Content groups with compatible text, media and actions; section-specific layout/settings |
| Marketing | `trust-badges` | Content groups with compatible text, media and actions; section-specific layout/settings |
| Marketing | `scrolling-marquee` | Content groups with compatible text, media and actions; section-specific layout/settings |
| Media | `video` | Media and compatible content groups; responsive ratio and accessibility controls |
| Media | `gallery` | Media and compatible content groups; responsive ratio and accessibility controls |
| Media | `before-after` | Media and compatible content groups; responsive ratio and accessibility controls |
| Media | `shoppable-image` | Media and compatible content groups; responsive ratio and accessibility controls |
| Media | `lookbook` | Media and compatible content groups; responsive ratio and accessibility controls |
| Product details | `product-information` | Typed product source/context; editable heading and compatible product content slots |
| Product details | `specifications` | Typed product source/context; editable heading and compatible product content slots |
| Product details | `size-guide` | Typed product source/context; editable heading and compatible product content slots |
| Product details | `related-products` | Typed product source/context; editable heading and compatible product content slots |
| Product details | `bundle-offers` | Typed product source/context; editable heading and compatible product content slots |
| Utility | `contact-form` | Content groups with compatible text, media and actions; section-specific layout/settings |
| Utility | `map` | Content groups with compatible text, media and actions; section-specific layout/settings |
| Utility | `faq` | Content groups with compatible text, media and actions; section-specific layout/settings |
| Utility | `blog-posts` | Content groups with compatible text, media and actions; section-specific layout/settings |
| Utility | `spacer` | height with responsive override; no children |
| Footer | `footer` | grouped navigation, brand, social, newsletter and payment information |
| Footer | `footer-links` | Restricted navigation/brand/content slots; responsive and keyboard behavior |
| Footer | `social-links` | Restricted navigation/brand/content slots; responsive and keyboard behavior |
| Footer | `payment-badges` | Restricted navigation/brand/content slots; responsive and keyboard behavior |
| Footer | `copyright` | Restricted navigation/brand/content slots; responsive and keyboard behavior |

