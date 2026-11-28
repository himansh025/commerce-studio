# Commerce adapter

Server interface exposes capabilities and getProduct(id), getCollection(id), listProducts(collectionId,cursor,limit,sort), search(query,cursor), getCart(session), addLine(cart,variant,quantity,requestKey) and getCheckoutUrl(cart). Return tagged success or normalized NotFound, Unavailable, Unauthorized, RateLimited, Conflict. IDs include provider namespace, money minor units/currency, variant options, availability and version. Enforce latency budget (2 s read default), cursor bounds and scoped credentials.

Fixture adapter deterministically supports products with variants, collection pagination and in-memory test carts. Real provider selection remains open. Retry idempotent reads and mutation only with verified idempotency. Signed webhooks dedupe by provider event ID and invalidate scoped caches; checkout URL must pass provider/domain allowlist. Inventory, payment and order truth belong to provider. Cover supported/unsupported capability contracts per adapter.
