# Product components

Featured Product binds a route product or explicit reference. Scoped variant selection initializes first available variant, or first existing when sold out. Product media, price, availability and buy action update from the same selected variant. Price uses minor units and currency, compare-at shows only when greater. Missing rating is omitted; media offers alt and native video support. A card is a repeated projection with unique render-instance key derived from node and resource ID, without duplicating editable nodes.

Add to Cart uses server-validated variant and quantity plus idempotency, announces result and rejects stale availability with revalidation guidance. Preview never mutates a real cart. Test add retry, sold-out state, currency, unavailable combinations and keyboard selection.
