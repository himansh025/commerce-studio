# Commerce Studio

Commerce Studio is an independent, multi-tenant visual commerce builder. Merchants will compose reusable sections and blocks, preview responsive pages and publish immutable storefront releases. Commerce providers supply catalog, cart and checkout capabilities.

Studio opens an editable sample page. Add sections and nested blocks, edit content and layout, reorder through the layer tree, and preview desktop, tablet and mobile widths. Save draft stores the page in the current browser.

## Develop locally

Use Node.js 24.22.3 and pnpm 11.25.0, pinned in the workspace.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Studio starts on port 3000. Run `pnpm dev:storefront` for the storefront on port 3001. Open `http://localhost:3001/sample` to see the standalone sample rendered by the same package as the Studio canvas. The storefront root returns 404 until publishing is implemented. The sample uses an [Unsplash image](https://images.unsplash.com/photo-1464822759023-fed622ff2c3b).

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
