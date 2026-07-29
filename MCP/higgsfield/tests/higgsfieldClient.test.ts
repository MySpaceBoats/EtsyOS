import { test } from "node:test";
import assert from "node:assert/strict";
import {
  higgsfieldCredsFromEnv,
  HiggsfieldClient,
  HiggsfieldTimeoutError,
  HiggsfieldGenerationError,
  TIMEOUT_MS,
} from "../src/higgsfieldClient.ts";
import type { V2StatusResponse, StatusHttp, KickoffFn } from "../src/higgsfieldClient.ts";

test("higgsfieldCredsFromEnv: throws with a helpful message when HF_API_KEY is missing", () => {
  const savedKey = process.env.HF_API_KEY;
  const savedSecret = process.env.HF_API_SECRET;
  delete process.env.HF_API_KEY;
  process.env.HF_API_SECRET = "secret";
  assert.throws(() => higgsfieldCredsFromEnv(), /Missing HF_API_KEY/);
  if (savedKey !== undefined) process.env.HF_API_KEY = savedKey;
  else delete process.env.HF_API_KEY;
  if (savedSecret !== undefined) process.env.HF_API_SECRET = savedSecret;
  else delete process.env.HF_API_SECRET;
});

test("higgsfieldCredsFromEnv: throws with a helpful message when HF_API_SECRET is missing", () => {
  const savedKey = process.env.HF_API_KEY;
  const savedSecret = process.env.HF_API_SECRET;
  process.env.HF_API_KEY = "key";
  delete process.env.HF_API_SECRET;
  assert.throws(() => higgsfieldCredsFromEnv(), /Missing HF_API_SECRET/);
  if (savedKey !== undefined) process.env.HF_API_KEY = savedKey;
  else delete process.env.HF_API_KEY;
  if (savedSecret !== undefined) process.env.HF_API_SECRET = savedSecret;
  else delete process.env.HF_API_SECRET;
});

test("higgsfieldCredsFromEnv: returns both creds when present", () => {
  const savedKey = process.env.HF_API_KEY;
  const savedSecret = process.env.HF_API_SECRET;
  process.env.HF_API_KEY = "key-123";
  process.env.HF_API_SECRET = "secret-456";
  const creds = higgsfieldCredsFromEnv();
  assert.deepEqual(creds, { apiKey: "key-123", apiSecret: "secret-456" });
  if (savedKey !== undefined) process.env.HF_API_KEY = savedKey;
  else delete process.env.HF_API_KEY;
  if (savedSecret !== undefined) process.env.HF_API_SECRET = savedSecret;
  else delete process.env.HF_API_SECRET;
});

// --- Test fixtures ---

function makeFakeTime() {
  let now = 0;
  return {
    now: () => now,
    sleep: async (ms: number) => {
      now += ms;
    },
  };
}

function makeClient(opts: {
  http: StatusHttp;
  kickoff: KickoffFn;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}) {
  return new HiggsfieldClient(
    { apiKey: "k", apiSecret: "s" },
    { http: opts.http, kickoff: opts.kickoff, now: opts.now, sleep: opts.sleep }
  );
}

test("generateImage: poll loop rejects with HiggsfieldTimeoutError naming the request id and 60000ms budget when status never completes", async () => {
  const { now, sleep } = makeFakeTime();
  let kickoffCalls = 0;
  const kickoff: KickoffFn = async () => {
    kickoffCalls++;
    return { request_id: "req-timeout-1" };
  };
  const http: StatusHttp = {
    get: async <T>() =>
      ({ data: { status: "in_progress", request_id: "req-timeout-1" } as unknown as T }),
  };
  const client = makeClient({ http, kickoff, now, sleep });

  await assert.rejects(
    () => client.generateImage("a prompt that never completes"),
    (err: unknown) => {
      assert.ok(err instanceof HiggsfieldTimeoutError);
      assert.match(err.message, /req-timeout-1/);
      assert.match(err.message, new RegExp(String(TIMEOUT_MS)));
      return true;
    }
  );
  assert.equal(kickoffCalls, 1);
});

test("generateImage: second call for same prompt+aspect_ratio reuses a prior completed job and issues zero additional kickoff POSTs", async () => {
  const { now, sleep } = makeFakeTime();
  let kickoffCalls = 0;
  const kickoff: KickoffFn = async () => {
    kickoffCalls++;
    return { request_id: "req-idempotent-1" };
  };
  const http: StatusHttp = {
    get: async <T>() =>
      ({
        data: {
          status: "completed",
          request_id: "req-idempotent-1",
          images: [{ url: "https://platform.higgsfield.ai/results/idempotent-1.png" }],
        } as unknown as T,
      }),
  };
  const client = makeClient({ http, kickoff, now, sleep });

  const first = await client.generateImage("same prompt", "1:1");
  const second = await client.generateImage("same prompt", "1:1");

  assert.equal(kickoffCalls, 1);
  assert.equal(first.request_id, "req-idempotent-1");
  assert.equal(second.request_id, "req-idempotent-1");
  assert.equal(second.url, "https://platform.higgsfield.ai/results/idempotent-1.png");
});

test("generateImage: two concurrent calls for the same prompt+aspect_ratio issue exactly one kickoff POST and resolve to the same request_id", async () => {
  const { now, sleep } = makeFakeTime();
  let kickoffCalls = 0;
  const kickoff: KickoffFn = async () => {
    kickoffCalls++;
    return { request_id: "req-concurrent-1" };
  };
  const http: StatusHttp = {
    get: async <T>() =>
      ({
        data: {
          status: "completed",
          request_id: "req-concurrent-1",
          images: [{ url: "https://platform.higgsfield.ai/results/concurrent-1.png" }],
        } as unknown as T,
      }),
  };
  const client = makeClient({ http, kickoff, now, sleep });

  const [a, b] = await Promise.all([
    client.generateImage("concurrent prompt", "1:1"),
    client.generateImage("concurrent prompt", "1:1"),
  ]);

  assert.equal(kickoffCalls, 1);
  assert.equal(a.request_id, "req-concurrent-1");
  assert.equal(b.request_id, "req-concurrent-1");
});

test("generateImage: a failed terminal status rejects with HiggsfieldGenerationError, never returns a URL", async () => {
  const { now, sleep } = makeFakeTime();
  const kickoff: KickoffFn = async () => ({ request_id: "req-failed-1" });
  const http: StatusHttp = {
    get: async <T>() =>
      ({ data: { status: "failed", request_id: "req-failed-1" } as unknown as T }),
  };
  const client = makeClient({ http, kickoff, now, sleep });

  await assert.rejects(
    () => client.generateImage("a prompt that fails"),
    (err: unknown) => {
      assert.ok(err instanceof HiggsfieldGenerationError);
      assert.equal(err.status, "failed");
      return true;
    }
  );
});

test("generateImage: nsfw terminal status rejects with HiggsfieldGenerationError", async () => {
  const { now, sleep } = makeFakeTime();
  const kickoff: KickoffFn = async () => ({ request_id: "req-nsfw-1" });
  const http: StatusHttp = {
    get: async <T>() =>
      ({ data: { status: "nsfw", request_id: "req-nsfw-1" } as unknown as T }),
  };
  const client = makeClient({ http, kickoff, now, sleep });

  await assert.rejects(
    () => client.generateImage("a prompt flagged nsfw"),
    (err: unknown) => {
      assert.ok(err instanceof HiggsfieldGenerationError);
      assert.equal(err.status, "nsfw");
      return true;
    }
  );
});

test("generateImage: a completed response with no images[0].url rejects, never returns a URL", async () => {
  const { now, sleep } = makeFakeTime();
  const kickoff: KickoffFn = async () => ({ request_id: "req-empty-1" });
  const http: StatusHttp = {
    get: async <T>() =>
      ({ data: { status: "completed", request_id: "req-empty-1", images: [] } as unknown as T }),
  };
  const client = makeClient({ http, kickoff, now, sleep });

  await assert.rejects(
    () => client.generateImage("a prompt with no image url"),
    (err: unknown) => {
      assert.ok(err instanceof HiggsfieldGenerationError);
      return true;
    }
  );
});

test("generateImage: two distinct (prompt, aspect_ratio) pairs that share a separator-ambiguous concatenation issue two kickoffs and never share a cached image", async () => {
  const { now, sleep } = makeFakeTime();
  const kickoffs: { prompt: string; aspect_ratio: string }[] = [];
  const kickoff: KickoffFn = async (input) => {
    kickoffs.push(input);
    return { request_id: `req-collision-${kickoffs.length}` };
  };
  const http: StatusHttp = {
    get: async <T>(path: string) => {
      const id = path.split("/")[2];
      return {
        data: {
          status: "completed",
          request_id: id,
          images: [{ url: `https://platform.higgsfield.ai/results/${id}.png` }],
        } as unknown as T,
      };
    },
  };
  const client = makeClient({ http, kickoff, now, sleep });

  const first = await client.generateImage("retro::poster", "1:1");
  const second = await client.generateImage("retro", "poster::1:1");

  assert.equal(kickoffs.length, 2);
  assert.notEqual(first.request_id, second.request_id);
  assert.notEqual(first.url, second.url);
});

test("getStatus: rejects before any HTTP call when the request id contains an invalid character", async () => {
  let httpCalls = 0;
  const http: StatusHttp = {
    get: async <T>() => {
      httpCalls++;
      return { data: { status: "completed", request_id: "x" } as unknown as T };
    },
  };
  const kickoff: KickoffFn = async () => ({ request_id: "unused" });
  const client = makeClient({ http, kickoff });

  await assert.rejects(() => client.getStatus("bad id with spaces"));
  await assert.rejects(() => client.getStatus("../path-traversal"));
  assert.equal(httpCalls, 0);
});

test("getStatus: single status check, no loop", async () => {
  let httpCalls = 0;
  const http: StatusHttp = {
    get: async <T>() => {
      httpCalls++;
      return {
        data: { status: "in_progress", request_id: "req-status-1" } as unknown as T,
      };
    },
  };
  const kickoff: KickoffFn = async () => ({ request_id: "unused" });
  const client = makeClient({ http, kickoff });

  const result: V2StatusResponse = await client.getStatus("req-status-1");
  assert.equal(result.status, "in_progress");
  assert.equal(httpCalls, 1);
});
