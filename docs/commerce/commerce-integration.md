# Commerce integration

Define adapter ports for list/get products and collections, resolve variants, cart mutations and checkout handoff. Capability flags disable unsupported actions. Mock adapter is explicitly labeled development-only. Server verifies tenant and resource permissions; price/stock authority remains commerce service. Define timeout/retry and idempotency behavior; never retry unsafe mutations without key. Payments/orders outside initial builder scope.
