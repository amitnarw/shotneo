# 07 — Copy, AI and the edge function

---

## 1. What AI is and is not for

| Job | Who does it | Why |
|---|---|---|
| Cropping, quality gates, palette, ordering | **Code** | Deterministic, instant, explainable, free |
| Choosing the template | **Code** | Colour-distance match; measurable, not vibes |
| Drawing anything | **Code** | AI cannot produce valid pixels |
| **Writing headlines** | **AI in Copilot mode, phrase library in Studio** | Language is the only genuinely generative part |
| Localisation (v3) | AI | 40 locales is real AI work |

AI earns its place only where variability is valuable. Everything measurable stays code.

---

## 2. Studio: the phrase library

`src/core/copy/phrases.ts`

A curated map from `ScreenDescriptor.kind` → outcome-first phrases, 3–5 words, plus a
`tone` variant axis (`bold | warm | technical | playful`).

```ts
export const PHRASES: Record<ScreenKind, Record<Tone, Phrase[]>> = {
  chart: {
    bold:      [{ h: "See your progress", s: "Every week, at a glance" },
                { h: "Know your numbers", s: "Trends, not guesses" }],
    technical: [{ h: "Track 40+ metrics", s: "Export anything" }],
    ...
  },
  ...
};
```

Rules for every phrase that enters this file:

1. **3–5 words**, ≤26 characters for `h` (Play-safe), ≤34 for iOS.
2. **Outcome first**, not feature-first. "Never miss a habit" > "Habit tracking with streaks".
3. One idea. If it needs a comma to explain, it is the wrong phrase.
4. No emoji. They render inconsistently across 39 locales.
5. No superlatives, no price, no competitor names.
6. Subheadings optional, ≤60 characters, used only in the iOS profile.

Selection is seeded by the app's palette + `kind` + user's `tone` from the taste vector, so
repeat generations feel consistent rather than random.

**Honest limitation:** a 300-phrase library produces competent but not surprising copy.
That is the acceptable floor. Copilot exists to exceed it.

---

## 3. Copilot: the edge function

### 3.1 Request (client → Worker)

```ts
POST /ai/copy
{
  "app": { "name": "Habit Loop", "category": "Health & Fitness",
           "tagline": "Build habits that stick",   // optional, from store URL
           "locale": "en-US" },
  "tone": "bold",
  "profile": "ios",
  "screens": [                                  // ≤8, ordered by the ranker
    { "slot": 1, "kind": "chart", "summary": "7-bar weekly chart, 3 KPI cards, dark theme, large focal number" },
    { "slot": 2, "kind": "list",  "summary": "12 habit rows with checkboxes, 40% complete, green accents" }
  ],
  "banned": ["#1", "best", "free", "download now", "top"]
}
```

**Never send images, file names, bundle IDs, or any PII.** Enforce this by having the
client construct the payload from `ScreenDescriptor` only — the type makes images
unrepresentable.

### 3.2 Response

```json
{
  "headlines": [
    { "slot": 1, "h": "Your week, at a glance", "s": "Trends, not guesses" },
    { "slot": 2, "h": "Build the streak",       "s": null }
  ],
  "source": "9router:gemini-2.5-flash"
}
```

Validated with Zod on the client. Any slot missing, any string over the length budget, any
banned term → that slot falls back to the phrase library. **Partial success is normal and
must be handled per slot.**

### 3.3 System prompt (verbatim, keep this exact)

```
You write App Store / Google Play screenshot headlines.

Rules:
- 3 to 5 words. Maximum 26 characters for "h" unless the profile is "ios" (then 34).
- Lead with the user's outcome, never the feature name.
- Present tense, second person is fine. No exclamation marks. No emoji.
- Never claim a ranking, price, award, or comparison. Never use "best", "#1", "free",
  "download", "top", "leading", or a competitor's name.
- Do not invent features that are not implied by the screen summaries.
- "s" (subheadline) is optional, max 60 characters, only when it adds information.
- Write for the app's category and the requested tone.
- Return ONLY JSON matching the schema. No prose, no markdown.

Schema:
{"headlines":[{"slot":number,"h":string,"s":string|null}]}
```

### 3.4 Worker responsibilities

```ts
// worker/index.ts
1. Verify Cloudflare Turnstile token (bot protection).
2. KV quota check: `q:<ip>:<yyyy-mm-dd>` — default 30 calls/day/IP.
3. KV cache lookup: `c:<sha256(payload)>` → return on hit (TTL 30 days).
4. Call 9Router with fallback chain; 8 s timeout; 1 retry on 5xx.
5. Validate response with the same Zod schema; reject on mismatch.
6. Lint against `banned` list server-side as well.
7. Write cache. Return.
8. On any failure: `204 No Content`. Client falls back silently.
```

**Never** return an error status the UI would surface as a failure. QUOTA/NO_PROVIDER/
TIMEOUT all resolve to `204`.

### 3.5 9Router configuration

9Router is a self-hosted, OpenAI-compatible gateway with tiered fallback across many
providers (verified: 40–60 providers, ~248 free models listed).

**Critical constraint:** most of its "free" models are reached through **OAuth logins to
consumer coding subscriptions** (iFlow, Qwen Code, Gemini CLI). Those are licensed for the
account holder's own interactive use, **not** for serving third-party traffic from a public
website. Using them that way will get keys banned and is a terms violation.

**Permitted configuration:** only provider keys whose terms allow API use, with their own
free quotas —

| Provider | Free tier | Fit |
|---|---|---|
| Google Gemini API | yes, daily request cap | Best quality/latency for this prompt |
| Groq | generous free tier | Fastest fallback |
| Cerebras | free tier | Fallback |
| Cloudflare Workers AI | ~10k neurons/day, no key | Last resort; quality is weak for copy |

Order the chain: Gemini → Groq → Cerebras → Workers AI → 204.

**Quota math:** a request is ~400 input tokens and ~150 output. A single free Gemini key
therefore serves thousands of generations/day. With KV caching, real volume costs almost
nothing.

---

## 4. Claim linter

`src/core/copy/lint.ts` — runs on **both** the AI output and the phrase library (defence in
depth), and is surfaced as a warning in the editor if the user types their own text.

```ts
const BANNED_PLAY = [
  /\b#\s?1\b/i, /\bbest\b/i, /\btop\b/i, /\bno\.?\s?1\b/i,
  /\bfree\b/i, /\bdownload now\b/i, /\bnumber one\b/i,
  /\b(?:award|winner|leading|most popular)\b/i,
  /\$\d|\bprice\b/i,
];

export function lintCopy(text: string, profile: "ios" | "play"): LintResult {
  // returns { ok, violations: {term, rule, severity}[] }
}
```

Also enforced:
- Length budgets per profile.
- No emoji on iOS.
- No duplicate headline within a set (a real amateur tell).
- Two headlines must not share the same first word across slots 1–3.

---

## 5. Caching and cost control

| Cache | Key | TTL |
|---|---|---|
| AI copy | `sha256(appMeta + screen descriptors + tone + profile + locale)` | 30 days, KV |
| Analyzer results | `dHash` per screenshot (in-memory, per session) | session |
| Template lookup | palette bucket → template id (pure function) | none needed |

Never call AI twice for the same app + descriptor set. Because descriptors are stable for a
given app, repeat users cost nothing.

---

## 6. Failure behaviour (must be tested)

| Scenario | Expected |
|---|---|
| Worker unreachable | Copilot button disabled with tooltip "AI unavailable — using templates"; Studio still works |
| `204` response | Silent fallback per slot; no toast |
| Malformed JSON | Zod rejects → fallback per slot |
| Banned phrase in output | That slot falls back; log to analytics |
| All slots fail | Mode silently degrades to Studio; UI shows "Templates" selected |
| User offline | Copilot hidden entirely |

The product must be **indistinguishable from working** when AI is down. That is the whole
point of D6.

---

## 7. Panels, style and colour persistence

### Panel types and what copy applies to them

`src/core/schema/content.ts` defines seven panel types: `app`, `statement`, `feature`,
`stat`, `proof`, `compare`, `cta`. Only `app` and `compare` consume an uploaded screenshot;
every other panel draws copy over the theme background.

Copy (phrase library or Copilot) applies to `headline`/`subhead` only:

| Panel | Headline/subhead | Other fields | Who writes them |
|---|---|---|---|
| `app` | yes | `screenId` | analyzer picks the screen |
| `statement` | yes | none | phrase library / AI |
| `feature` | yes | none | phrase library / AI |
| `stat` | no | `value`, `label` | **user-typed only, never generated** |
| `proof` | no | `quote`, `source` | **user-typed only, never generated** |
| `compare` | labels only | `beforeScreenId`, `afterScreenId`, `beforeLabel`, `afterLabel` | user-typed labels |
| `cta` | `line`, `sub` | none | phrase library / AI |

`stat` and `proof` values are deliberately excluded from AI and phrase generation: a
screenshot set must never contain an invented "50% faster" stat or a fabricated review
quote. See D13.

### Style and colour persistence

Each panel carries an optional `PanelStyleOverride` (`src/core/schema/style.ts`): a
`TypeStyle` (pairing, weight, scale, tracking, align, uppercase) and a `ColourStyle`
(headline, accent, background base, in `adapt` or `manual` mode). Overrides fall back to
the template default, then the project default.

- **Persisted per panel** in the `ContentSpec`, so a user who re-tints the CTA panel keeps
  that tint across reloads and re-exports (the project file stores the full spec).
- **Not regenerated by AI.** The Copilot prompt returns `headline`/`subhead` only; it never
  touches `type` or `colour`. Styling is a deterministic, local decision.
- **Bounded.** `CLAMP_TYPE_STYLE` forces scale into 0.85–1.25 and tracking into
  –0.03–0.03 em at every boundary, so a persisted override can never produce unreadable
  type.

Copy budgets stay per profile (`COPY_BUDGETS`: iOS headline 34 / subhead 60; Play headline
26 / subhead 0) and are enforced on phrase library output, AI output, and anything the
user types in the editor.
