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

## Run the workspace MVP

```sh
docker compose up -d --wait
export DATABASE_URL=postgres://commerce:commerce_local@127.0.0.1:55432/commerce
export STUDIO_ORIGIN=http://localhost:3000
export STOREFRONT_ORIGIN=http://localhost:3001
export STUDIO_ALLOW_REGISTRATION=true
pnpm db:migrate
pnpm dev
```

Run `pnpm dev:storefront` in a second terminal with the same database URL. At `http://localhost:3000`, create a workspace, choose a page and starter template, save a draft, then publish the saved pages. Public routes are under `http://localhost:3001/sites/<workspace>`. Activate an older release from Releases to roll back. Renaming or archiving a page affects draft routing until the next publish. `/demo` still offers a browser-local sample.

Run `pnpm test:db` against a disposable migrated PostgreSQL database. The integration test creates unique workspaces and leaves their records for inspection.

This runnable MVP uses password sign-in, one owner per workspace, server-side sessions and workspace-scoped database access. Registration defaults to disabled. Public deployment needs an HTTPS origin, managed database credentials, a reverse proxy with request throttling, account recovery and user lifecycle policy, and a production security and accessibility review. The published URL uses a workspace slug. Custom domains, managed identity, shared theme-template editing, commerce integrations and marketplace support remain roadmap items.
