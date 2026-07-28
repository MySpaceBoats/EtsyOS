import { S3Client, PutObjectCommand, GetObjectCommand, NoSuchKey } from "@aws-sdk/client-s3";
import type { TokenSet } from "./tokenStore.ts";

const REMOTE_KEY = "etsy/tokens.json";

/**
 * R2-backed mirror of the local token cache, so a refreshed refresh_token survives ephemeral
 * GitHub Actions runners (see MCP/etsy/README.md "Known limitation"). Optional: only active when
 * all four R2_* env vars are set, so local dev (no R2 configured) is unaffected.
 */
export interface RemoteTokenBackend {
  read(): Promise<TokenSet | null>;
  write(tokens: TokenSet): Promise<void>;
}

export function remoteTokenBackendFromEnv(): RemoteTokenBackend | null {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET } = process.env;
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET) return null;

  const s3 = new S3Client({
    region: "auto",
    endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
  });

  return {
    async read() {
      try {
        const res = await s3.send(new GetObjectCommand({ Bucket: R2_BUCKET, Key: REMOTE_KEY }));
        const text = await res.Body!.transformToString();
        return JSON.parse(text) as TokenSet;
      } catch (err) {
        if (err instanceof NoSuchKey) return null;
        throw err;
      }
    },
    async write(tokens: TokenSet) {
      await s3.send(
        new PutObjectCommand({
          Bucket: R2_BUCKET,
          Key: REMOTE_KEY,
          Body: JSON.stringify(tokens, null, 2),
          ContentType: "application/json",
        })
      );
    },
  };
}
