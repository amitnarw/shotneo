import { describe, expect, it, vi } from "vitest";
import { buildCopyRequest, mergeCopy } from "../src/core/ai/descriptor";
import { generateCopy } from "../src/core/ai/client";
import { probeCopilot } from "../src/core/ai/probe";
import type { CopyRequest, CopyResponse } from "../src/core/ai/schema";
import type { ContentSpec } from "../src/core/schema/content";

/**
 * The Copilot's fallback matrix.
 *
 * Every branch here is a way the AI can fail, and every one must end with the
 * template set still usable. The tests assert the *content* that survives, not just
 * a status, because "fallback" that loses a slot is worse than no AI at all.
 */

const BASE: ContentSpec = {
  tone: "bold",
  source: "library",
  slots: [
    { slot: 1, type: "app", screenId: "a", headline: "Own every task", subhead: "One list", layout: "hero" },
    { slot: 2, type: "app", screenId: "b", headline: "Watch it climb", subhead: null, layout: "device-top" },
    { slot: 3, type: "app", screenId: "c", headline: "Set it once", subhead: null, layout: "media" },
    { slot: 4, type: "app", screenId: "d", headline: "Quietly brilliant", subhead: null, layout: "split" },
  ],
};

const REQUEST: CopyRequest = {
  v: 1,
  app: {},
  tone: "bold",
  profile: "ios",
  screens: [
    { slot: 1, kind: "list", summary: "12 habit rows, dark" },
    { slot: 2, kind: "chart", summary: "7-bar chart, 3 KPI cards" },
    { slot: 3, kind: "settings", summary: "5 settings rows, light" },
    { slot: 4, kind: "detail", summary: "habit detail, streak" },
  ],
  banned: ["free", "best"],
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function response(headlines: CopyResponse["headlines"]): CopyResponse {
  return { headlines, source: "9router:test" };
}

// ---------------------------------------------------------------- payload

describe("buildCopyRequest", () => {
  it("contains only descriptors, with no field that could carry an image", () => {
    const request = buildCopyRequest({
      app: { name: "Bloom", category: "Health & Fitness", locale: "en-US" },
      tone: "warm",
      profile: "ios",
      screens: [
        { slot: 1, descriptor: { kind: "chart", summary: "7-bar chart, dark" } },
        { slot: 2, descriptor: { kind: "list", summary: "12 rows" } },
      ],
    });

    expect(request.v).toBe(1);
    expect(request.app).toEqual({
      name: "Bloom",
      category: "Health & Fitness",
      locale: "en-US",
    });
    expect(request.screens).toEqual([
      { slot: 1, kind: "chart", summary: "7-bar chart, dark" },
      { slot: 2, kind: "list", summary: "12 rows" },
    ]);

    const wire = JSON.stringify(request).toLowerCase();
    for (const forbidden of ["image", "png", "jpeg", "dataurl", "base64", "filename", "canvas"]) {
      expect(wire).not.toContain(forbidden);
    }
  });

  it("omits an app name it was not given", () => {
    const request = buildCopyRequest({
      app: {},
      tone: "bold",
      profile: "play",
      screens: [{ slot: 1, descriptor: { kind: "list", summary: "rows" } }],
    });
    expect(request.app.name).toBeUndefined();
  });

  it("caps the set at eight and sorts by slot", () => {
    const screens = Array.from({ length: 10 }, (_, i) => ({
      slot: i + 1,
      descriptor: { kind: "list" as const, summary: `screen ${i + 1}` },
    })).reverse();

    const request = buildCopyRequest({ app: {}, tone: "bold", profile: "ios", screens });
    expect(request.screens).toHaveLength(8);
    expect(request.screens.map((s) => s.slot)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it("sends the banned list the linter enforces", () => {
    const request = buildCopyRequest({
      app: {},
      tone: "bold",
      profile: "play",
      screens: [{ slot: 1, descriptor: { kind: "list", summary: "rows" } }],
    });
    expect(request.banned).toContain("free");
    expect(request.banned).toContain("#1");
    expect(request.banned).toContain("download now");
  });
});

// ---------------------------------------------------------------- merge

describe("mergeCopy", () => {
  it("replaces only the slots the model answered", () => {
    const result = mergeCopy(
      BASE,
      response([
        { slot: 1, h: "Know your week", s: "Patterns, not guesses" },
        { slot: 3, h: "Tune it once", s: null },
      ]),
      "ios",
    );

    expect(result.accepted.map((s) => s.slot)).toEqual([1, 3]);
    expect(result.content.source).toBe("ai");
    expect(result.content.slots.map((s) => s.headline)).toEqual([
      "Know your week",
      "Watch it climb",
      "Tune it once",
      "Quietly brilliant",
    ]);
    expect(result.content.slots[0]?.subhead).toBe("Patterns, not guesses");
    // Layout and screen binding are untouched by AI.
    expect(result.content.slots[0]?.layout).toBe("hero");
    const third = result.content.slots[2];
    expect(third?.type).toBe("app");
    if (third?.type === "app") expect(third.screenId).toBe("c");
  });

  it("rejects a banned claim on Play and keeps the template line", () => {
    const result = mergeCopy(BASE, response([{ slot: 2, h: "Free forever" }]), "play");
    expect(result.accepted).toHaveLength(0);
    expect(result.rejected[0]?.reason).toBe("banned");
    expect(result.content).toBe(BASE);
  });

  it("accepts the same claim on iOS as a warning, not a block", () => {
    const result = mergeCopy(BASE, response([{ slot: 2, h: "Free forever" }]), "ios");
    expect(result.accepted).toHaveLength(1);
    expect(result.content.slots[1]?.headline).toBe("Free forever");
  });

  it("rejects a headline over the profile budget", () => {
    const long = "Track absolutely everything you do every single day";
    const ios = mergeCopy(BASE, response([{ slot: 2, h: long }]), "ios");
    expect(ios.accepted).toHaveLength(0);
    expect(ios.rejected[0]?.reason).toBe("too-long");

    const play = mergeCopy(BASE, response([{ slot: 2, h: "Track every single day easily" }]), "play");
    expect(play.accepted).toHaveLength(0);
    expect(play.rejected[0]?.reason).toBe("too-long");
  });

  it("rejects a duplicate of a headline kept from the template", () => {
    const result = mergeCopy(BASE, response([{ slot: 2, h: "Quietly brilliant" }]), "ios");
    expect(result.accepted).toHaveLength(0);
    expect(result.rejected[0]?.reason).toBe("duplicate-headline");
  });

  it("rejects two answers that open slots 1-3 with the same word", () => {
    const result = mergeCopy(
      BASE,
      response([
        { slot: 1, h: "Track every habit" },
        { slot: 2, h: "Track every trend" },
      ]),
      "ios",
    );
    expect(result.accepted.map((s) => s.slot)).toEqual([1]);
    expect(result.rejected[0]?.reason).toBe("repeated-first-word");
  });

  it("does not compare a replaced slot against its own old first word", () => {
    // Slot 1 keeps "Own..." replaced by "See..."; slot 2 may then also start with
    // "See" only if slot 1 did not use it. Here slot 2's "Own" answer would clash
    // with nothing, because slot 1's original is being replaced.
    const result = mergeCopy(
      BASE,
      response([
        { slot: 1, h: "See your week" },
        { slot: 2, h: "Own the streak" },
      ]),
      "ios",
    );
    expect(result.accepted.map((s) => s.slot)).toEqual([1, 2]);
  });

  it("ignores unknown slots and repeated answers for one slot", () => {
    const result = mergeCopy(
      BASE,
      response([
        { slot: 9, h: "Not a slot" },
        { slot: 2, h: "Watch it grow" },
        { slot: 2, h: "Watch it move" },
      ]),
      "ios",
    );
    expect(result.accepted.map((s) => s.slot)).toEqual([2]);
    expect(result.rejected.map((r) => r.reason)).toEqual(["unknown-slot", "duplicate-slot"]);
  });

  it("drops subheads on Play but keeps them on iOS", () => {
    const play = mergeCopy(BASE, response([{ slot: 1, h: "Know your week", s: "Extra detail" }]), "play");
    expect(play.accepted[0]?.subhead).toBeNull();

    const ios = mergeCopy(BASE, response([{ slot: 1, h: "Know your week", s: "Extra detail" }]), "ios");
    expect(ios.accepted[0]?.subhead).toBe("Extra detail");
  });

  it("returns the template set when nothing is accepted", () => {
    const result = mergeCopy(BASE, response([]), "ios");
    expect(result.content).toBe(BASE);
    expect(result.content.source).toBe("library");
    expect(result.accepted).toEqual([]);
  });
});

// ---------------------------------------------------------------- client

describe("generateCopy", () => {
  it("returns the merged set on success", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse(response([{ slot: 1, h: "Know your week", s: null }])),
    ) as unknown as typeof fetch;

    const outcome = await generateCopy(REQUEST, BASE, {
      endpoint: "https://worker.test/ai/copy",
      fetchImpl,
    });

    expect(outcome.status).toBe("ok");
    if (outcome.status !== "ok") return;
    expect(outcome.merged.content.slots[0]?.headline).toBe("Know your week");
    expect(fetchImpl).toHaveBeenCalledOnce();
    const [url, init] = (fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as [
      string,
      RequestInit,
    ];
    expect(url).toBe("https://worker.test/ai/copy");
    expect(init.method).toBe("POST");
  });

  it("treats 204 as unavailable, not as an error", async () => {
    const fetchImpl = vi.fn(async () => new Response(null, { status: 204 }));
    const outcome = await generateCopy(REQUEST, BASE, {
      endpoint: "/ai/copy",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(outcome).toEqual({ status: "unavailable" });
  });

  it("treats a 5xx as unavailable", async () => {
    const fetchImpl = vi.fn(async () => new Response("nope", { status: 500 }));
    const outcome = await generateCopy(REQUEST, BASE, {
      endpoint: "/ai/copy",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(outcome.status).toBe("unavailable");
  });

  it("treats a network throw as unavailable", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });
    const outcome = await generateCopy(REQUEST, BASE, {
      endpoint: "/ai/copy",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(outcome.status).toBe("unavailable");
  });

  it("aborts a slow worker and falls back", async () => {
    const fetchImpl = (_url: string, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
      });

    const started = Date.now();
    const outcome = await generateCopy(REQUEST, BASE, {
      endpoint: "/ai/copy",
      fetchImpl: fetchImpl as unknown as typeof fetch,
      timeoutMs: 30,
    });
    expect(outcome.status).toBe("unavailable");
    expect(Date.now() - started).toBeLessThan(2000);
  });

  it("treats malformed JSON as invalid", async () => {
    const fetchImpl = vi.fn(async () => new Response("{not json", { status: 200 }));
    const outcome = await generateCopy(REQUEST, BASE, {
      endpoint: "/ai/copy",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(outcome.status).toBe("invalid");
  });

  it("treats a schema mismatch as invalid", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ headlines: "nope" }));
    const outcome = await generateCopy(REQUEST, BASE, {
      endpoint: "/ai/copy",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(outcome.status).toBe("invalid");
  });

  it("reports rejected when every answer fails the linter", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse(response([{ slot: 1, h: "Best free app" }])),
    );
    const outcome = await generateCopy({ ...REQUEST, profile: "play" }, BASE, {
      endpoint: "/ai/copy",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(outcome.status).toBe("rejected");
    if (outcome.status !== "rejected") return;
    expect(outcome.merged.content).toBe(BASE);
  });

  it("sends the Turnstile token only when one exists", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(response([])));
    await generateCopy(REQUEST, BASE, {
      endpoint: "/ai/copy",
      fetchImpl: fetchImpl as unknown as typeof fetch,
      turnstileToken: "token-123",
    });

    const init = (fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls[0]?.[1] as RequestInit;
    expect((init.headers as Record<string, string>)["x-turnstile-token"]).toBe("token-123");
  });
});

describe("probeCopilot", () => {
  it("is ready only for 200 with ok:true", async () => {
    const ready = await probeCopilot({
      endpoint: "/ai/copy",
      fetchImpl: (async () => jsonResponse({ ok: true })) as unknown as typeof fetch,
    });
    expect(ready).toBe(true);

    const notConfigured = await probeCopilot({
      endpoint: "/ai/copy",
      fetchImpl: (async () => jsonResponse({ ok: false })) as unknown as typeof fetch,
    });
    expect(notConfigured).toBe(false);

    const missing = await probeCopilot({
      endpoint: "/ai/copy",
      fetchImpl: (async () => new Response(null, { status: 204 })) as unknown as typeof fetch,
    });
    expect(missing).toBe(false);
  });

  it("is not ready when the network fails", async () => {
    const ready = await probeCopilot({
      endpoint: "/ai/copy",
      fetchImpl: (async () => {
        throw new Error("offline");
      }) as unknown as typeof fetch,
    });
    expect(ready).toBe(false);
  });
});
