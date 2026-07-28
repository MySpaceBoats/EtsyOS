import { test } from "node:test";
import assert from "node:assert/strict";
import { remoteTokenBackendFromEnv } from "../src/remoteTokenStore.ts";

const R2_VARS = ["R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET"] as const;

function withEnv<T>(vars: Record<string, string | undefined>, fn: () => T): T {
  const saved = R2_VARS.map((k) => [k, process.env[k]] as const);
  for (const [k, v] of Object.entries(vars)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  try {
    return fn();
  } finally {
    for (const [k, v] of saved) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

test("remoteTokenBackendFromEnv: null when R2 env vars are unset (local-only dev)", () => {
  withEnv({ R2_ACCOUNT_ID: undefined, R2_ACCESS_KEY_ID: undefined, R2_SECRET_ACCESS_KEY: undefined, R2_BUCKET: undefined }, () => {
    assert.equal(remoteTokenBackendFromEnv(), null);
  });
});

test("remoteTokenBackendFromEnv: null when only some R2 env vars are set", () => {
  withEnv({ R2_ACCOUNT_ID: "acct", R2_ACCESS_KEY_ID: "key", R2_SECRET_ACCESS_KEY: undefined, R2_BUCKET: undefined }, () => {
    assert.equal(remoteTokenBackendFromEnv(), null);
  });
});

test("remoteTokenBackendFromEnv: returns a backend when all four R2 env vars are set", () => {
  withEnv({ R2_ACCOUNT_ID: "acct", R2_ACCESS_KEY_ID: "key", R2_SECRET_ACCESS_KEY: "secret", R2_BUCKET: "bucket" }, () => {
    const backend = remoteTokenBackendFromEnv();
    assert.ok(backend);
    assert.equal(typeof backend!.read, "function");
    assert.equal(typeof backend!.write, "function");
  });
});
