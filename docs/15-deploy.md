# Deploying shotwright

> **Status: not deployed (2026-11-29).** Nothing has been published. No Cloudflare Pages
> project exists, the worker KV binding `COPY_CACHE` is not configured, and `ROUTER_URL`,
> `ROUTER_KEY`, `MODELS`, `ALLOWED_ORIGIN` and `VITE_COPILOT_URL` are unset. The build is
> deployable as a static site, but the AI path will stay on its template fallback until those
> are provisioned. Treat the rest of this file as the runbook, not a record of a live site.

shotwright is a static Vite build: no server, no backend, no build-time secrets
leak into the page. It is intended for static hosts such as Cloudflare Pages.

## Build

```sh
npm ci
npm run build        # tsc --noEmit && vite build
```

- Build command: `npm run build`
- Publish directory: `dist`
- Node version: 20+

`vite build` writes to `dist/`; `public/` is copied into the site root, so
`public/og.png`, `public/favicon.svg`, `public/favicon-32.png` and
`public/apple-touch-icon.png` are served at `/public/...` — matching the icon
and `og:*` tags in `index.html`.

## Routing

shotwright uses hash routing (`#/`, `#/build`, `#/validate`, `#/privacy`,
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
