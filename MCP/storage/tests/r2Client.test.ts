import { test } from "node:test";
import assert from "node:assert/strict";
import { r2ConfigFromEnv } from "../src/r2Client.ts";

test("r2ConfigFromEnv: throws with a helpful message when a var is missing", () => {
  const saved = process.env.R2_ACCOUNT_ID;
  delete process.env.R2_ACCOUNT_ID;
  assert.throws(() => r2ConfigFromEnv(), /Missing R2_ACCOUNT_ID/);
  if (saved !== undefined) process.env.R2_ACCOUNT_ID = saved;
});

test("r2ConfigFromEnv: reads all four vars when present", () => {
  process.env.R2_ACCOUNT_ID = "acct";
  process.env.R2_ACCESS_KEY_ID = "key";
  process.env.R2_SECRET_ACCESS_KEY = "secret";
  process.env.R2_BUCKET = "bucket";

  const config = r2ConfigFromEnv();
  assert.deepEqual(config, {
    accountId: "acct",
    accessKeyId: "key",
    secretAccessKey: "secret",
    bucket: "bucket",
  });
});
