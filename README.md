# nextshop-storefront

The **default zone** of NextShop's Next.js 16 multi-zones setup. It serves every path no other app claims: the home
page, the catalog, product pages, search, guest order tracking, the sign-in pages and the site-wide 404. The gateway
(Caddy, behind CloudFront in production) routes `/cart`, `/checkout`, `/order` to the checkout zone, `/account` to the
account zone, `/admin` to the admin zone and `/api/*` to the services; everything else comes here.

Shared chrome, mock commerce data, cookie stores, zone routing and auth helpers come from
[`@dmitra088/nextshop-web-kit`](https://github.com/dmitra088/nextshop-web-kit). The workspace's `docs/contracts.md`
is the binding contract (routes, ports, env, cookies, auth behaviour, Docker, CI).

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
with zod when the server starts; in production both URLs are required.

| Variable | Local | Production |
|---|---|---|
| `PUBLIC_URL` | `http://localhost:3000` (the gateway) | `https://dXXXX.cloudfront.net` |
| `AUTH_INTERNAL_URL` | `http://localhost:4000` | `http://auth-service:4000` |
| `GIT_SHA` | `dev` | set by the deploy workflow (build arg → env) |

Copy `.env.example` to `.env.local` for local runs.

## Local development

In the NextShop workspace (`nextshop-infra` with the repos cloned beside it), from the workspace root:

```sh
npm run dev                                   # everything, with the gateway on http://localhost:3000
npm run dev -w zones/storefront               # just this zone, next dev on :3100
```

Browse through **http://localhost:3000**. On :3100 directly, other apps' paths answer `Not served by the storefront
zone.` by design, and sign-in needs auth-service behind the gateway.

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
| `npm test` | vitest: checkout-step resume, pagination, env validation |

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
  `health-path: /healthz`. That workflow builds the arm64 image, pushes it to ECR, rolls it out on the host and asserts
  the SHA `/healthz` reports through CloudFront.
- **Dependabot**: monthly, grouped (`better-auth`, the NextShop kits, Next/React, runtime, tooling, actions).

The repository needs Read access to the `nextshop-web-kit` package (package settings → Manage Actions access) for CI,
Dependabot and the image build.
