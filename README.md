# nextshop-storefront

[![CI](https://github.com/dmitra088/nextshop-storefront/actions/workflows/ci.yml/badge.svg)](https://github.com/dmitra088/nextshop-storefront/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

> Part of **[NextShop](https://github.com/dmitra088/nextshop-infra)**: Next.js 16 multi-zone microfrontends with Express 5 + PostgreSQL
> services. [Live demo](https://140-245-254-0.sslip.io) · [Architecture](https://github.com/dmitra088/nextshop-infra/blob/main/docs/architecture.md) ·
> [All eleven repos](https://github.com/dmitra088/nextshop-infra#repos)

The **default zone** of NextShop's Next.js 16 multi-zones setup. It serves every path no other app claims: the home
page, the catalog, product pages, search, guest order tracking, the sign-in pages and the site-wide 404. The gateway
(Caddy, behind CloudFront on AWS) routes `/cart`, `/checkout`, `/order` to the checkout zone, `/account` to the
account zone, `/admin` to the admin zone and `/api/*` to the services; everything else comes here.

Shared chrome, the catalog client, mock commerce data, cookie stores, zone routing and auth helpers come from
[`@dmitra088/nextshop-web-kit`](https://github.com/dmitra088/nextshop-web-kit). The workspace's `docs/contracts.md`
is the binding contract (routes, ports, env, cookies, auth behaviour, Docker, CI).

## Where the data comes from

- **Catalog: catalog-service.** The home page's rails, `/products`, `/category/...`, `/search` and the product page
  read `catalog_db` through web-kit's `api/catalog` (`listProducts`, `getDepartmentCounts`, `refineSearch`,
  `getProduct`). The calls run on the server only, straight to `CATALOG_INTERNAL_URL`, and Next's fetch cache keeps each
  answer for 30 s, so a page can lag an admin edit (stock included) by up to 30 s. Labels, order and links in the rails
  and breadcrumbs still come from web-kit's static taxonomy; only the counts come from the service.
- **Sign-in: auth-service** (`AUTH_INTERNAL_URL` on the server, `/api/auth` from the browser).
- **Still demo data:** the cart (`addToCart` checks web-kit's compiled mock catalog), the wishlist and the product
  page's saved state (`wishlist` cookie), and guest order tracking (`orders` cookie plus the seed orders).

What the catalog pages do with the service's answers:

| Case | Page |
|---|---|
| A category path the taxonomy doesn't have, or a malformed product id (not `1` to `999999999`) | 404, without a call |
| A draft or unknown product | 404 |
| An archived product | It still opens, with a "No longer available" notice instead of the buy box |
| An active product at stock 0 | Both Add to cart buttons read "Out of stock" and are disabled; saving still works |
| An active product at stock 1–5 | "Only N left" under the price |
| catalog-service unreachable, timing out or answering 5xx | The error page (`app/error.tsx`) |

Nothing calls catalog-service at build time: every catalog page reads the request (the shell, `searchParams` or
`params`), and the home page waits for one with `connection()`, so `next build` works with the service stopped.

## Install

`@dmitra088/nextshop-web-kit` comes from GitHub Packages, which needs a token even for your own private packages.
`.npmrc` reads it from `NODE_AUTH_TOKEN`, and the GitHub CLI's token works (it has `read:packages`):

```powershell
# PowerShell (the variable lasts for this terminal only)
$env:NODE_AUTH_TOKEN = gh auth token
npm ci
```

```sh
# Git Bash, macOS, Linux
NODE_AUTH_TOKEN=$(gh auth token) npm ci
```

Without it npm stops with `E401 Unauthorized … nextshop-web-kit`. If a failed install leaves a half-written
`node_modules` that Windows won't let npm remove (`EPERM`), close editors using the folder, delete `node_modules` and
run the install again.

On its own this repo runs only the storefront zone, at http://localhost:3100. To run the whole site, clone
[nextshop-infra](https://github.com/dmitra088/nextshop-infra), the workspace root: `npm run clone` there fetches every
repo into place, then `npm install` (with the same token) and `npm run dev` serve it at http://localhost:3000.

## Routes

| Path | What | Notes |
|---|---|---|
| `/` | Home: hero, departments, today's deals, popular | |
| `/products` | All products (`?deals=1` → Today's deals) | Facets in the URL: `q`, `type`, `min`, `max`, `rating`, `deals`, `sort`, `page` |
| `/category/[...slug]` | Department, category and subcategory listings | Rail with category nav and a Type facet where the children are product types |
| `/search` | Search landing (no `?q=`) and results | "Refine within" rail promotes the query to a department |
| `/products/[productId]` | Product detail | Buy box, wishlist, tabs (`#overview`, `#specifications`, `#reviews`, `#shipping`), mobile buy bar, toast |
| `/track` | Guest order tracking (order number + email) | Public |
| `/login` | Sign in (Google, email) | `?next=`, `?error=<code>`, `?reset=1` |
| `/register` | Create an account | `?next=` |
| `/forgot-password` | Request a reset link | Always shows the same confirmation |
| `/reset-password` | Choose a new password from the emailed link | `?token=` or `?error=INVALID_TOKEN` |
| `/healthz` | Health: `{"ok":true,"service":"storefront","sha":"<GIT_SHA>"}`, `cache-control: no-store` | |
| anything else | Site-wide 404 inside the storefront chrome | `app/(shop)/[...missing]` |

`proxy.ts` (web-kit's `createZoneProxy("storefront")`) lets `/healthz` through and answers paths another app owns with
a plain `404 Not served by the storefront zone.`, so a zone browsed on its own port can't pose as the whole site. The
storefront owns no protected path itself; pages and Server Actions check the session themselves.

### Server Actions (`lib/actions.ts`)

Server Actions are public POST endpoints, so each validates its input and checks the session where it needs one.

| Action | Auth | Does |
|---|---|---|
| `addToCart` | public | Adds a product and colour to the `cart` cookie; returns the state the product page's toast shows |
| `toggleWishlist` | `requireUser()` | Saves or unsaves a product in the `wishlist` cookie; signed out → `/login?next=/products/<id>` |
| `trackOrder` | public | Finds an order by number and email (`findOrderForGuest`) for `/track` |

Sign-in, sign-up and password reset run **in the browser** through web-kit's `authClient` (Better Auth), which sends the
`Origin` header auth-service checks. Success is a full page load (`window.location.assign(next)`), because `next` is
usually another zone. `/login` and `/register` redirect a shopper only when auth-service confirms the session; a cookie
alone never does, so a stale cookie can't cause a redirect loop.

## Environment

Server-side, read at runtime (never `NEXT_PUBLIC_*`), so one image runs everywhere. `instrumentation.ts` validates them
with zod when the server starts; in production every URL is required, and outside production the local values below
fill any gap.

| Variable | Local | Production |
|---|---|---|
| `PUBLIC_URL` | `http://localhost:3000` (the gateway) | `https://140-245-254-0.sslip.io` (the VM; `https://dXXXX.cloudfront.net` on AWS) |
| `AUTH_INTERNAL_URL` | `http://localhost:4000` | `http://auth-service:4000` |
| `CATALOG_INTERNAL_URL` | `http://localhost:4001` | `http://catalog-service:4000` |
| `GIT_SHA` | `dev` | set by the deploy workflow (build arg → env) |

Copy `.env.example` to `.env.local` for local runs. `npm run start` runs in production mode, so its `.env.local` needs
every URL, `CATALOG_INTERNAL_URL` included.

## Local development

From the workspace root (`nextshop-infra`, with this repo cloned inside it at `zones/storefront`):

```sh
npm run dev                                   # everything, with the gateway on http://localhost:3000
npm run dev -w zones/storefront               # just this zone, next dev on :3100
```

Browse through **http://localhost:3000**. On :3100 directly, other apps' paths answer `Not served by the storefront
zone.` by design, and sign-in needs auth-service behind the gateway. The catalog pages need catalog-service on :4001
(the root `npm run dev` starts it); without it they show the error page, while `/track` and the sign-in pages still
work.

On its own, as CI does:

```sh
export NODE_AUTH_TOKEN=$(gh auth token)       # read:packages, for @dmitra088/nextshop-web-kit
npm ci
cp .env.example .env.local
npm run dev
```

| Script | Does |
|---|---|
| `npm run dev` | `next dev -p 3100` |
| `npm run build` | `next build` (standalone output) |
| `npm run start` | `next start -p 3100` (for a quick local check; the image runs `node server.js`) |
| `npm run lint` | ESLint (`eslint-config-next`, and `next/link` is banned: use `ZoneLink` / `ZoneNavLink`) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | vitest: checkout-step resume, pagination, env validation, the catalog pages' calls (client stubbed) |

### Conventions

- **Links.** Every link goes through web-kit's `ZoneLink` / `ZoneNavLink`: `next/link` for this zone's paths, a plain
  `<a>` (full page load) for every other zone. Redirects into another zone use `redirect()` with a relative path.
- **Styles.** `app/globals.css` is just the two imports; tokens and component classes come from web-kit's `theme.css`.
  Port, don't redesign: the monolith's Tailwind classes and copy, aligned to `design/Ecommerce Prototype v2.dc.html`.
- **Static files.** This zone serves the favicon (`app/favicon.ico`). Anything in `public/` is served at the site root.

## Deploy

`Dockerfile` is a multi-stage `node:24-alpine` build of the standalone server, run as uid 1001 on port 3000 with a
Node `fetch` healthcheck against `/healthz`:

```sh
docker build --secret id=npm_token,env=NODE_AUTH_TOKEN --build-arg GIT_SHA=$(git rev-parse HEAD) -t storefront .
```

- **CI** (`.github/workflows/ci.yml`): on pull requests, `npm ci` then lint, typecheck, test, build.
- **Deploy** (`.github/workflows/deploy.yml`): on push to `main`, once the repository variable `DEPLOY_ENABLED` is
  `true`, calls `dmitra088/nextshop-infra/.github/workflows/deploy-app.yml@main` with `app: storefront` and
  `health-path: /healthz`. That workflow builds the image for the deploy target's platform, rolls it out and asserts
  the SHA `/healthz` reports on the public URL. Today the target is the Oracle VM behind the live demo (linux/amd64,
  streamed over SSH: `deploy/vps/README.md` in nextshop-infra); on AWS it would be arm64 via ECR, checked through
  CloudFront. A deploy of today's `main` would fail its health check, though: in production the storefront won't start
  without `CATALOG_INTERNAL_URL`, which nextshop-infra's `render-env.sh` doesn't write yet, and its catalog pages need
  catalog-service, which isn't deployed anywhere yet (nextshop-infra's backend plan, B1b and B7).
- **Dependabot**: monthly, grouped (`better-auth`, Next/React, runtime, tooling, actions). It ignores the NextShop
  kits, which move with nextshop-infra's `scripts/bump-kit.mjs` after a kit release.

The repository needs Read access to the `nextshop-web-kit` package (package settings → Manage Actions access) for CI
and the image build.

## License

[MIT](LICENSE) © 2026 Debjoy Mitra
