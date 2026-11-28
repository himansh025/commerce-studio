# Commerce Studio

Commerce Studio is an independent, multi-tenant visual commerce builder. Merchants will compose reusable sections and blocks, preview responsive pages and publish immutable storefront releases. Commerce providers supply catalog, cart and checkout capabilities.

The foundation branch provides two Next.js entry points and shared document, theme and preset validation. Editor interaction and storefront rendering follow in later phases.

## Develop locally

Use Node.js 24.22.3 and pnpm 11.25.0, pinned in the workspace.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Studio starts on port 3000. Run `pnpm dev:storefront` for the storefront on port 3001. The storefront returns 404 until it can resolve an active release.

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
