import { describe, expect, it, vi } from "vitest";
import { handleRequest } from "../worker/index";
import type { Env, KVLike } from "../worker/types";
import type { CopyRequest } from "../src/core/ai/schema";

/**
 * The worker's one invariant: **failure is 204**.
 *
 * Each test here is a distinct way the outside world can break — quota, provider
 * downtime, bad model output, a bot, a broken KV — and each must be indistinguishable
 * from "no AI today" to the browser.
 */

class MemoryKV implements KVLike {
  readonly map = new Map<string, string>();
  throwOnGet = false;
  throwOnPut = false;

  async get(key: string): Promise<string | null> {
    if (this.throwOnGet) throw new Error("kv down");
    return this.map.get(key) ?? null;
  }

  async put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void> {
    if (this.throwOnPut) throw new Error("kv down");
    void options;
    this.map.set(key, value);
  }
}

const REQUEST_BODY: CopyRequest = {
  v: 1,
  app: { name: "Bloom", category: "Health & Fitness" },
  tone: "bold",
  profile: "ios",
  screens: [
    { slot: 1, kind: "list", summary: "12 habit rows, dark" },
    { slot: 2, kind: "chart", summary: "7-bar chart, 3 KPI cards" },
  ],
  banned: ["free", "best", "#1"],
};

const GOOD_MODEL_JSON = JSON.stringify({
  headlines: [
    { slot: 1, h: "Know your week", s: "Patterns, not guesses" },
    { slot: 2, h: "Watch it climb", s: null },
  ],
});

function env(overrides: Partial<Env> = {}): Env {
  return {
    ROUTER_URL: "https://router.test/v1",
    ROUTER_KEY: "key",
    MODELS: "gemini-test",
    COPY_CACHE: new MemoryKV(),
    ALLOWED_ORIGIN: "*",
    ...overrides,
  };
}

function post(body: unknown = REQUEST_BODY, headers: Record<string, string> = {}): Request {
  return new Request("https://worker.test/ai/copy", {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": "1.2.3.4", ...headers },
    body: JSON.stringify(body),
  });
}

function routerResponse(content: string, status = 200): Response {
  return new Response(
    JSON.stringify({ choices: [{ message: { content } }] }),
    { status, headers: { "content-type": "application/json" } },
  );
}

describe("health", () => {
  it("reports configured and unconfigured as 200 with a flag", async () => {
    const ready = await handleRequest(new Request("https://worker.test/ai/copy"), env());
    expect(ready.status).toBe(200);
    expect(await ready.json()).toEqual({ ok: true, models: 1 });

    const off = await handleRequest(
      new Request("https://worker.test/ai/copy"),
      env({ ROUTER_KEY: undefined }),
    );
    expect(off.status).toBe(200);
    expect(await off.json()).toEqual({ ok: false, models: 0 });
  });
});

describe("request validation", () => {
  it("returns 204 for a malformed body", async () => {
    const response = await handleRequest(
      new Request("https://worker.test/ai/copy", {
        method: "POST",
        body: "{nope",
        headers: { "content-type": "application/json" },
      }),
      env(),
      { fetchImpl: vi.fn() as unknown as typeof fetch },
    );
    expect(response.status).toBe(204);
  });

  it("returns 204 when the shape is wrong", async () => {
    const response = await handleRequest(post({ ...REQUEST_BODY, screens: [] }), env(), {
      fetchImpl: vi.fn() as unknown as typeof fetch,
    });
    expect(response.status).toBe(204);
  });

  it("returns 204 for an oversized declared body", async () => {
    const response = await handleRequest(
      post(REQUEST_BODY, { "content-length": "999999" }),
      env(),
      { fetchImpl: vi.fn() as unknown as typeof fetch },
    );
    expect(response.status).toBe(204);
  });

  it("returns 204 for unsupported methods and paths", async () => {
    const put = await handleRequest(
      new Request("https://worker.test/ai/copy", { method: "PUT" }),
      env(),
    );
    expect(put.status).toBe(204);

    const otherPath = await handleRequest(
      new Request("https://worker.test/other", { method: "POST", body: "{}" }),
      env(),
    );
    expect(otherPath.status).toBe(204);
  });
});

describe("turnstile", () => {
  it("rejects a request with no token when a secret is configured", async () => {
    const response = await handleRequest(post(), env({ TURNSTILE_SECRET: "secret" }), {
      fetchImpl: vi.fn() as unknown as typeof fetch,
    });
    expect(response.status).toBe(204);
  });

  it("proceeds when Cloudflare accepts the token", async () => {
    const fetchImpl = vi.fn(async (url: string | URL | Request) => {
      if (String(url).includes("siteverify")) {
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      }
      return routerResponse(GOOD_MODEL_JSON);
    });

    const response = await handleRequest(
      post(REQUEST_BODY, { "x-turnstile-token": "token" }),
      env({ TURNSTILE_SECRET: "secret" }),
      { fetchImpl: fetchImpl as unknown as typeof fetch },
    );
    expect(response.status).toBe(200);
  });

  it("returns 204 when Cloudflare rejects the token", async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ success: false }), { status: 200 }),
    );
    const response = await handleRequest(
      post(REQUEST_BODY, { "x-turnstile-token": "token" }),
      env({ TURNSTILE_SECRET: "secret" }),
      { fetchImpl: fetchImpl as unknown as typeof fetch },
    );
    expect(response.status).toBe(204);
  });
});

describe("quota", () => {
  it("allows the daily limit and then returns 204", async () => {
    const kv = new MemoryKV();
    const fetchImpl = vi.fn(async () => routerResponse(GOOD_MODEL_JSON));
    const config = env({ COPY_CACHE: kv, DAILY_LIMIT: "1" });

    const first = await handleRequest(post(), config, {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(first.status).toBe(200);

    // Same body: the quota check runs before the cache, so this is still refused.
    const second = await handleRequest(post(), config, {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(second.status).toBe(204);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("fails closed when the quota counter cannot be read", async () => {
    const kv = new MemoryKV();
    kv.throwOnGet = true;
    const response = await handleRequest(post(), env({ COPY_CACHE: kv }), {
      fetchImpl: vi.fn() as unknown as typeof fetch,
    });
    expect(response.status).toBe(204);
  });

  it("counts per IP", async () => {
    const kv = new MemoryKV();
    const config = env({ COPY_CACHE: kv, DAILY_LIMIT: "1" });
    const fetchImpl = vi.fn(async () => routerResponse(GOOD_MODEL_JSON));

    await handleRequest(post(), config, { fetchImpl: fetchImpl as unknown as typeof fetch });
    const other = await handleRequest(
      post(REQUEST_BODY, { "cf-connecting-ip": "9.9.9.9" }),
      config,
      { fetchImpl: fetchImpl as unknown as typeof fetch },
    );
    expect(other.status).toBe(200);
  });
});

describe("provider chain", () => {
  it("returns 204 when the router is not configured", async () => {
    const response = await handleRequest(post(), env({ MODELS: undefined }), {
      fetchImpl: vi.fn() as unknown as typeof fetch,
    });
    expect(response.status).toBe(204);
  });

  it("returns 204 after one retry per model on 5xx", async () => {
    const fetchImpl = vi.fn(async () => new Response("down", { status: 502 }));
    const response = await handleRequest(post(), env(), {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(response.status).toBe(204);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("falls through the model list", async () => {
    let call = 0;
    const fetchImpl = vi.fn(async () => {
      call++;
      if (call <= 2) return new Response("down", { status: 503 });
      return routerResponse(GOOD_MODEL_JSON);
    });

    const response = await handleRequest(post(), env({ MODELS: "first, second" }), {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(response.status).toBe(200);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it("returns 204 when the model output is not JSON", async () => {
    const fetchImpl = vi.fn(async () => routerResponse("Sure! Here are some headlines."));
    const response = await handleRequest(post(), env(), {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(response.status).toBe(204);
  });

  it("returns 204 when every headline is banned", async () => {
    const fetchImpl = vi.fn(async () =>
      routerResponse(JSON.stringify({ headlines: [{ slot: 1, h: "Best free app" }] })),
    );
    const response = await handleRequest(post({ ...REQUEST_BODY, profile: "play" }), env(), {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(response.status).toBe(204);
  });

  it("drops bad slots but keeps good ones", async () => {
    const fetchImpl = vi.fn(async () =>
      routerResponse(
        JSON.stringify({
          headlines: [
            { slot: 1, h: "Best free app" },
            { slot: 2, h: "Watch it climb", s: "Live trends" },
          ],
        }),
      ),
    );
    const response = await handleRequest(post({ ...REQUEST_BODY, profile: "play" }), env(), {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      headlines: Array<{ slot: number; h: string; s: string | null }>;
      source: string;
    };
    // Play has no subhead budget, so the subhead is dropped even for a good slot.
    expect(body.headlines).toEqual([{ slot: 2, h: "Watch it climb", s: null }]);
    expect(body.source).toBe("9router:gemini-test");
  });

  it("strips a markdown fence", async () => {
    const fetchImpl = vi.fn(async () => routerResponse("```json\n" + GOOD_MODEL_JSON + "\n```"));
    const response = await handleRequest(post(), env(), {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(response.status).toBe(200);
  });
});

describe("cache", () => {
  it("serves a repeat request without calling the model", async () => {
    const kv = new MemoryKV();
    const fetchImpl = vi.fn(async () => routerResponse(GOOD_MODEL_JSON));
    const config = env({ COPY_CACHE: kv, DAILY_LIMIT: "30" });

    const first = await handleRequest(post(), config, {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    const second = await handleRequest(post(), config, {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("still generates when the cache read throws", async () => {
    const inner = new MemoryKV();
    const selective: KVLike = {
      get: async (key) => {
        if (key.startsWith("c:")) throw new Error("cache read failed");
        return inner.get(key);
      },
      put: (key, value, options) => inner.put(key, value, options),
    };

    const response = await handleRequest(post(), env({ COPY_CACHE: selective }), {
      fetchImpl: (async () => routerResponse(GOOD_MODEL_JSON)) as unknown as typeof fetch,
    });
    expect(response.status).toBe(200);
  });

  it("still answers when the cache write fails", async () => {
    const inner = new MemoryKV();
    const selective: KVLike = {
      get: (key) => inner.get(key),
      put: async (key, value, options) => {
        if (key.startsWith("c:")) throw new Error("cache write failed");
        return inner.put(key, value, options);
      },
    };

    const response = await handleRequest(post(), env({ COPY_CACHE: selective }), {
      fetchImpl: (async () => routerResponse(GOOD_MODEL_JSON)) as unknown as typeof fetch,
    });
    expect(response.status).toBe(200);
  });
});

describe("cors", () => {
  it("answers preflight with the configured origin", async () => {
    const response = await handleRequest(
      new Request("https://worker.test/ai/copy", { method: "OPTIONS" }),
      env({ ALLOWED_ORIGIN: "https://shotwright.test" }),
    );
    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe("https://shotwright.test");
  });
});
