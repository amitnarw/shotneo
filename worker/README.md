# Shotwright Copilot worker

One endpoint that turns screenshot descriptors into headlines. Optional by design:
when it is down or unconfigured, the Studio still produces a complete set.

```
GET  /ai/copy   -> 200 {"ok":true|false,"models":n}   readiness for the UI
POST /ai/copy   -> 200 {"headlines":[...],"source":"9router:<model>"}
                -> 204 on every failure
OPTIONS         -> 204 + CORS
```

`204` is the whole error model. Quota, Turnstile, provider downtime, timeout,
malformed model output and internal throws all look identical to the browser, and
the client never shows an AI error.

## Deploy

```bash
npx wrangler kv namespace create COPY_CACHE   # put the id in wrangler.toml
npx wrangler secret put ROUTER_URL            # https://<gateway>/v1
npx wrangler secret put ROUTER_KEY
npx wrangler secret put TURNSTILE_SECRET      # optional
npx wrangler deploy
```

Then route `/ai/*` on the Pages project to this worker, or set
`VITE_COPILOT_URL=https://<worker-host>/ai/copy` at build time.

## Local

```bash
npx wrangler dev worker/index.ts --port 8787
VITE_COPILOT_URL=http://127.0.0.1:8787/ai/copy npm run dev
```

Without `ROUTER_*` the health check reports `ok:false` and the UI disables the
button with the tooltip “AI is unavailable - using templates”.

## Rules that must not be relaxed

- **Text only.** The request schema has no image, filename, URL or bundle-id field.
  The client builds it from `ScreenDescriptor` alone.
- **Permitted providers only.** `MODELS` must list models reached with a provider API
  key whose terms allow serving third-party traffic. OAuth-login coding
  subscriptions are for the account holder's own use and must not be added; doing so
  gets keys banned.
- **Failure is silent.** Never change `204` to a surfaced error status.
- **Server-side lint.** Model output is re-checked against the same claim linter and
  character budgets as the client before it is returned or cached.
- **Cache is per descriptor set**, keyed by SHA-256 of the request, for 30 days.

## Cost

A request is roughly 400 input + 150 output tokens. A free provider key serves
thousands of generations a day; the KV cache means an unchanged set costs nothing
after the first call. That is why this is the only paid component and why it is kept
off the critical path.
