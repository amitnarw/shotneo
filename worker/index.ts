import { parseCopyRequest } from "./schema";
import { callRouter } from "./router";
import { sanitizeModelOutput } from "./validate";
import { sha256Hex } from "./hash";
import { verifyTurnstile } from "./turnstile";
import type { Env, HandlerDeps, KVLike } from "./types";

/**
 * Shotwright Copilot worker.
 *
 * One POST endpoint that turns descriptors into headlines. The contract with the
 * browser is unusual on purpose: **every** failure is `204 No Content`. Missing
 * provider, quota, Turnstile, timeout, malformed model output, an internal throw —
 * all of them are the same answer, because the UI is not allowed to show an AI error.
 * Studio is always behind it.
 */

const CACHE_TTL_SECONDS = 60 * 60 * 24 * 30;
const MAX_BODY_BYTES = 16 * 1024;
const DEFAULT_DAILY_LIMIT = 30;

function cors(env: Env): Record<string, string> {
  return {
    "access-control-allow-origin": env.ALLOWED_ORIGIN ?? "*",
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "content-type, x-turnstile-token",
    "access-control-max-age": "86400",
    vary: "origin",
  };
}

function noContent(env: Env): Response {
  return new Response(null, { status: 204, headers: cors(env) });
}

function json(env: Env, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors(env), "content-type": "application/json; charset=utf-8" },
  });
}

function utcDay(now: Date): string {
  return now.toISOString().slice(0, 10);
}

function clientIp(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

/** Returns false when the counter cannot be read, so an outage cannot uncap spend. */
async function withinQuota(
  kv: KVLike | undefined,
  ip: string,
  limit: number,
  now: Date,
): Promise<boolean> {
  if (!kv) return true;
  const key = `q:${ip}:${utcDay(now)}`;
  try {
    const current = Number.parseInt((await kv.get(key)) ?? "0", 10) || 0;
    if (current >= limit) return false;
    await kv.put(key, String(current + 1), { expirationTtl: 60 * 60 * 36 });
    return true;
  } catch {
    return false;
  }
}

export async function handleRequest(
  request: Request,
  env: Env,
  deps: HandlerDeps = {},
): Promise<Response> {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const now = deps.now?.() ?? new Date();

  try {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors(env) });
    }

    // A cheap, cacheable readiness answer. `ok: false` still returns 200 so the
    // client can distinguish "configured off" from "network is down".
    if (request.method === "GET") {
      const configured = Boolean(env.ROUTER_URL && env.ROUTER_KEY && env.MODELS);
      return json(
        env,
        { ok: configured, models: configured ? (env.MODELS ?? "").split(",").length : 0 },
        200,
      );
    }

    if (request.method !== "POST") return noContent(env);

    const url = new URL(request.url);
    if (url.pathname !== "/ai/copy" && url.pathname !== "/") return noContent(env);

    const declared = Number.parseInt(request.headers.get("content-length") ?? "0", 10);
    if (declared > MAX_BODY_BYTES) return noContent(env);

    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      return noContent(env);
    }

    const parsed = parseCopyRequest(raw);
    if (!parsed) return noContent(env);

    const ip = clientIp(request);
    const token = request.headers.get("x-turnstile-token") ?? "";
    const human = await verifyTurnstile({
      token,
      ...(env.TURNSTILE_SECRET ? { secret: env.TURNSTILE_SECRET } : {}),
      ...(ip !== "unknown" ? { ip } : {}),
      fetchImpl,
    });
    if (!human) return noContent(env);

    const limit = Number.parseInt(env.DAILY_LIMIT ?? "", 10) || DEFAULT_DAILY_LIMIT;
    if (!(await withinQuota(env.COPY_CACHE, ip, limit, now))) return noContent(env);

    const cacheKey = `c:${await sha256Hex(JSON.stringify(parsed))}`;
    try {
      const cached = await env.COPY_CACHE?.get(cacheKey);
      if (cached) {
        const body = JSON.parse(cached) as unknown;
        return json(env, body, 200);
      }
    } catch {
      /* a broken cache must not break generation */
    }

    const result = await callRouter(parsed, env, fetchImpl);
    if (!result) return noContent(env);

    const response = sanitizeModelOutput(result.text, parsed, result.model);
    if (!response) return noContent(env);

    try {
      await env.COPY_CACHE?.put(cacheKey, JSON.stringify(response), {
        expirationTtl: CACHE_TTL_SECONDS,
      });
    } catch {
      /* cache writes are best effort */
    }

    return json(env, response, 200);
  } catch {
    // The whole point: an unexpected throw is indistinguishable from "no AI today".
    return noContent(env);
  }
}

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    return handleRequest(request, env);
  },
};
