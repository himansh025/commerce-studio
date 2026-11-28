# Product components

Product card template receives product context; repeated cards share one editable template. Image/title/price/rating/actions resolve typed fields. Variant selection drives price, availability and media. Cart actions call adapter and surface pending/error/success states; server revalidates prices and stock. Do not make independent product cards persist per catalog row. Test unavailable variant and missing image.
