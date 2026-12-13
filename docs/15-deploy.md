# Deploying shotneo

> **Status (2026-12-13):** code is deploy-ready via Wrangler CLI (`npm run deploy`);
> remaining manual steps are `wrangler login`, creating the `shotneo` Pages project,
> and attaching `shotneo.com` (see "Deploy via Wrangler CLI" below).
> The AI Copilot worker is intentionally **not** deployed for the no-storage launch:
> it needs KV (`COPY_CACHE`) + router secrets, and the UI disables the button when the
> probe fails. Everything else works with zero configuration.

shotneo is a static Vite build: no server, no backend, no build-time secrets
leak into the page. It is intended for static hosts such as Cloudflare Pages.

## Build

```sh
npm ci
npm run build        # tsc --noEmit && vite build
```

- Build command: `npm run build`
- Publish directory: `dist`
- Node version: 20+

`vite build` writes to `dist/`; the *contents* of `public/` are copied into the
site root, so `public/og.png` is served at `/og.png`, `public/_headers` becomes
the Pages headers file, and `robots.txt`/`sitemap.xml` sit at the root —
matching the icon and `og:*` tags in `index.html`.

## Deploy via Wrangler CLI (preferred)

Wrangler is a pinned devDependency, so deploys are scriptable and repeatable:

```sh
npx wrangler login                       # once, browser OAuth (or set
                                         # CLOUDFLARE_API_TOKEN in .env, see .env.example)
npx wrangler pages project create shotneo   # once
npm run deploy                           # build + wrangler pages deploy dist
```

Custom domain: if `shotneo.com` DNS is on Cloudflare, attach it with
`npx wrangler pages domain add shotneo.com --project-name shotneo`.
If DNS is at another registrar, add a CNAME `shotneo.com -> shotneo.pages.dev`
(with apex flattening if offered) and then attach the domain the same way.
Rollback: `npx wrangler pages deployment list --project-name shotneo`, then
re-deploy any previous `dist/` build.

There is intentionally no root `wrangler.toml` (it would collide with
`worker/wrangler.toml` for the Copilot worker); the deploy script passes
`--project-name shotneo` explicitly.

## Routing

shotneo uses hash routing (`#/`, `#/build`, `#/validate`, `#/privacy`, `#/terms`,
`#/legal/device-frames`). The hash is never sent to the server, so a static
host serves `index.html` for every path and no SPA rewrite/fallback is
needed. On Cloudflare Pages no `_redirects` is required.

## Offline testing

```sh
npm run preview          # serves dist/ locally at http://localhost:4173
```

Always test through `vite preview` (HTTP). Never open `dist/index.html` as
`file://`: relative asset paths, canvas rendering and service-worker-style
behaviour will not work correctly from `file://`.

## Environment variables (Cloudflare Pages → Settings → Environment variables)

| Variable | Required | Notes |
| --- | --- | --- |
| `COPY_CACHE` | yes | Worker KV namespace binding for the AI copy cache (30-day descriptor cache). |
| `ROUTER_URL` | yes | Base URL of the copy router worker. |
| `ROUTER_KEY` | yes | Secret key for authenticating to the router worker. |
| `MODELS` | yes | Model list the router may call. |
| `DAILY_LIMIT` | yes | Per-day model call budget for the deployment. |
| `ALLOWED_ORIGIN` | yes | Origin allowed to call the router (your Pages domain). |
| `TURNSTILE_SECRET` | optional | Cloudflare Turnstile secret, if you gate the AI endpoint behind a turnstile check. |
| `VITE_COPILOT_URL` | optional | Only needed when the copilot router is not same-origin. When unset, `/ai/copy` is proxied same-origin. |

Secrets (`ROUTER_KEY`, `TURNSTILE_SECRET`) should be added as encrypted
secrets, not plain variables.

### Notes

- Security/cache headers ship in `public/_headers` (CSP `default-src 'self'`,
  immutable caching for hashed `/assets/*`).
- `SPONSOR` is hard-coded to `null` in `src/app/ads.ts`: no ad slot is
  rendered until a real sponsor exists, so nothing overlaps rendered
  screenshots. There is no ad slot to configure for launch.
- The build is static: `VITE_*` variables are inlined at build time. Changing
  them requires a redeploy.

## Preview checklist

```sh
npm run build
npm run preview
```

Open the preview URL, confirm:

1. `#/` shows the landing page and "Build a set" opens `#/build`.
2. `#/validate` opens the screenshot validator.
3. `#/privacy` and `#/legal/device-frames` render and return to `#/build`.
4. `npm run typecheck` and `npm test` are green before deploying.
