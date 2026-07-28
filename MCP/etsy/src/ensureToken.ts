import { refreshTokens } from "./auth.ts";
import { TokenStore, type TokenSet } from "./tokenStore.ts";
import { remoteTokenBackendFromEnv } from "./remoteTokenStore.ts";

const EXPIRY_SKEW_MS = 60_000;

/**
 * Returns a valid access token, refreshing (and persisting the rotated refresh_token) if needed.
 *
 * On ephemeral runners the local cache file starts empty every run, so a remote R2 mirror is
 * consulted as a fallback when local read misses (see remoteTokenStore.ts) — and updated
 * alongside the local file whenever the token is refreshed.
 */
export async function ensureFreshAccessToken(clientId: string, tokenCachePath: string): Promise<string> {
  const store = new TokenStore(tokenCachePath);
  const remote = remoteTokenBackendFromEnv();

  let cached: TokenSet | null = store.read();
  if (!cached && remote) {
    cached = await remote.read();
    if (cached) store.write(cached);
  }
  if (!cached) {
    throw new Error("No Etsy tokens found. Run `npm run authorize` once to complete the OAuth flow.");
  }
  if (cached.expires_at - EXPIRY_SKEW_MS > Date.now()) return cached.access_token;

  const refreshed = await refreshTokens(clientId, cached.refresh_token);
  store.write(refreshed);
  if (remote) await remote.write(refreshed);
  return refreshed.access_token;
}
