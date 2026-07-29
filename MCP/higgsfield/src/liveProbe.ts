import { HiggsfieldClient, higgsfieldCredsFromEnv } from "./higgsfieldClient.ts";

/**
 * One-shot live generation probe (plan 02-03, D-07).
 *
 * Builds a real HiggsfieldClient from process.env only (no injected http/kickoff/sleep/now —
 * the actual network path) and calls generateImage() with a fixed sample niche+product brief.
 * Prints a single JSON line: { request_id, url, elapsed_ms }.
 *
 * Never prints process.env, axios request config, or any header (T-02-11) — on failure only the
 * error's message and constructor name are printed.
 *
 * Pass --repeat to run the same brief twice within this one process and confirm the second call
 * reuses the first's request_id (D-05 / ROADMAP criterion 3), issuing no second generation job.
 */

const SAMPLE_PROMPT =
  "A minimalist line-art illustration of a golden retriever wearing a tiny party hat, " +
  "for a print-on-demand mug design, clean vector style, white background";

async function runOnce(client: HiggsfieldClient): Promise<{ request_id: string; url: string; elapsed_ms: number }> {
  const start = Date.now();
  const { request_id, url } = await client.generateImage(SAMPLE_PROMPT);
  const elapsed_ms = Date.now() - start;
  return { request_id, url, elapsed_ms };
}

async function main(): Promise<void> {
  const repeat = process.argv.includes("--repeat");
  const client = new HiggsfieldClient(higgsfieldCredsFromEnv());

  const first = await runOnce(client);
  console.log(JSON.stringify(first));

  if (repeat) {
    const second = await runOnce(client);
    console.log(JSON.stringify(second));
    if (second.request_id !== first.request_id) {
      console.error(
        JSON.stringify({
          error: "Repeat call issued a second generation job — expected the same request_id",
          first_request_id: first.request_id,
          second_request_id: second.request_id,
        })
      );
      process.exit(1);
    }
  }
}

main().catch((err: unknown) => {
  const name = err instanceof Error ? err.constructor.name : "UnknownError";
  const message = err instanceof Error ? err.message : String(err);
  console.error(JSON.stringify({ error: message, type: name }));
  process.exit(1);
});
