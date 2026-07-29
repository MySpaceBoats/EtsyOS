import { createHash } from "node:crypto";
import axios from "axios";
import { createHiggsfieldClient } from "@higgsfield/client/v2";

export const HIGGSFIELD_BASE_URL = "https://platform.higgsfield.ai";
/**
 * D-01's original default was Flux — confirmed unavailable on this account/API (live `GET /models`
 * on 2026-07-29 returned 13 models, zero Flux-branded). Owner-approved replacement default:
 * Popcorn Auto, the closest fast/general-purpose text2image match to D-01's original intent.
 */
export const DEFAULT_MODEL_ENDPOINT = "higgsfield-ai/popcorn/auto";
export const POLL_INTERVAL_MS = 2000;
export const TIMEOUT_MS = 60_000;
export const DEFAULT_ASPECT_RATIO = "1:1";

export interface HiggsfieldCreds {
  apiKey: string;
  apiSecret: string;
}

export function higgsfieldCredsFromEnv(): HiggsfieldCreds {
  const require_ = (name: string): string => {
    const v = process.env[name];
    if (!v) throw new Error(`Missing ${name} — see MCP/higgsfield/.env.example`);
    return v;
  };
  return {
    apiKey: require_("HF_API_KEY"),
    apiSecret: require_("HF_API_SECRET"),
  };
}

export type V2Status = "queued" | "in_progress" | "completed" | "failed" | "nsfw";

export interface V2StatusResponse {
  status: V2Status;
  request_id: string;
  images?: { url: string }[];
  video?: { url: string };
}

export class HiggsfieldTimeoutError extends Error {
  readonly requestId: string;

  constructor(requestId: string) {
    super(`Generation ${requestId} did not complete within ${TIMEOUT_MS}ms`);
    this.name = "HiggsfieldTimeoutError";
    this.requestId = requestId;
  }
}

export class HiggsfieldGenerationError extends Error {
  readonly requestId: string;
  readonly status: V2Status;

  constructor(requestId: string, status: V2Status, message: string) {
    super(message);
    this.name = "HiggsfieldGenerationError";
    this.requestId = requestId;
    this.status = status;
  }
}

export interface StatusHttp {
  get<T>(path: string): Promise<{ data: T }>;
}

export type KickoffFn = (input: {
  prompt: string;
  aspect_ratio: string;
}) => Promise<{ request_id: string }>;

interface HiggsfieldClientDeps {
  http?: StatusHttp;
  kickoff?: KickoffFn;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
}

export const REQUEST_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

export class HiggsfieldClient {
  private http: StatusHttp;
  private kickoff: KickoffFn;
  private sleep: (ms: number) => Promise<void>;
  private now: () => number;

  /** promptHash -> request_id, kept after completion so a later retry can check the prior job. */
  private jobs = new Map<string, string>();
  /** promptHash -> in-flight generateImage() promise, so concurrent calls dedupe to one kickoff. */
  private inFlight = new Map<string, Promise<{ request_id: string; url: string }>>();

  constructor(creds: HiggsfieldCreds, deps: HiggsfieldClientDeps = {}) {
    this.http =
      deps.http ??
      (axios.create({
        baseURL: HIGGSFIELD_BASE_URL,
        headers: { Authorization: `Key ${creds.apiKey}:${creds.apiSecret}` },
        timeout: POLL_INTERVAL_MS * 2,
      }) as unknown as StatusHttp);

    this.kickoff =
      deps.kickoff ??
      (async (input) => {
        const client = createHiggsfieldClient({ apiKey: creds.apiKey, apiSecret: creds.apiSecret });
        const response = await client.subscribe(DEFAULT_MODEL_ENDPOINT, { input, withPolling: false });
        return { request_id: response.request_id };
      });

    this.sleep = deps.sleep ?? ((ms: number) => new Promise((resolve) => setTimeout(resolve, ms)));
    this.now = deps.now ?? (() => Date.now());
  }

  private assertRequestId(id: string): void {
    if (!REQUEST_ID_RE.test(id)) {
      throw new Error(`Invalid request id: ${JSON.stringify(id)}`);
    }
  }

  async getStatus(requestId: string): Promise<V2StatusResponse> {
    this.assertRequestId(requestId);
    const { data } = await this.http.get<V2StatusResponse>(`/requests/${requestId}/status`);
    return data;
  }

  private async pollUntilDoneOrTimeout(requestId: string): Promise<V2StatusResponse> {
    const start = this.now();
    for (;;) {
      if (this.now() - start > TIMEOUT_MS) throw new HiggsfieldTimeoutError(requestId);
      const data = await this.getStatus(requestId);
      if (data.status === "completed" || data.status === "failed" || data.status === "nsfw") {
        return data;
      }
      await this.sleep(POLL_INTERVAL_MS);
    }
  }

  private normalise(data: V2StatusResponse): { request_id: string; url: string } {
    const url = data.images?.[0]?.url;
    if (data.status !== "completed" || !url) {
      throw new HiggsfieldGenerationError(
        data.request_id,
        data.status,
        `Generation ${data.request_id} ended with status "${data.status}"${
          data.status === "completed" ? " but returned no image URL" : ""
        }`
      );
    }
    return { request_id: data.request_id, url };
  }

  /**
   * Serializes the pair (rather than joining with a delimiter) so no prompt text can be
   * re-split to collide with another pair's derivation — the correctness guarantee
   * HIGGS-03/D-05 depend on (02-REVIEW.md CR-01).
   */
  private hashKey(prompt: string, aspectRatio: string): string {
    return createHash("sha256").update(JSON.stringify([prompt, aspectRatio])).digest("hex");
  }

  async generateImage(
    prompt: string,
    aspectRatio: string = DEFAULT_ASPECT_RATIO
  ): Promise<{ request_id: string; url: string }> {
    const key = this.hashKey(prompt, aspectRatio);
    const existing = this.inFlight.get(key);
    if (existing) return existing;

    const work = (async (): Promise<{ request_id: string; url: string }> => {
      const priorRequestId = this.jobs.get(key);
      if (priorRequestId) {
        const priorStatus = await this.getStatus(priorRequestId);
        if (priorStatus.status === "completed") {
          return this.normalise(priorStatus);
        }
        if (priorStatus.status === "queued" || priorStatus.status === "in_progress") {
          const resumed = await this.pollUntilDoneOrTimeout(priorRequestId);
          return this.normalise(resumed);
        }
        // failed/nsfw: fall through to a fresh kickoff
      }

      const { request_id } = await this.kickoff({ prompt, aspect_ratio: aspectRatio });
      this.jobs.set(key, request_id);
      const finalStatus = await this.pollUntilDoneOrTimeout(request_id);
      return this.normalise(finalStatus);
    })();

    this.inFlight.set(key, work);
    try {
      return await work;
    } finally {
      this.inFlight.delete(key);
    }
  }
}
