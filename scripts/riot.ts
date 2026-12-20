// Shared helpers for calling the Riot API politely (one request at a time, within rate limits)

try {
  process.loadEnvFile(); // Reads .env into process.env, if the file exists
} catch {
  // No .env file: use the environment as it is
}

export const KEY = process.env.RIOT_API_KEY;
export const PLATFORM = process.env.RIOT_PLATFORM ?? "na1"; // Server, used by league endpoints
export const REGION = process.env.RIOT_REGION ?? "americas"; // Region group, used by match endpoints
const hostUrl = (host: string) => process.env.RIOT_BASE_URL ?? `https://${host}.api.riotgames.com`;

// Development keys allow 100 requests per 2 minutes: one every 1.2 s keeps us under it
const GAP_MS = Number(process.env.RIOT_GAP_MS ?? 1250);
let last = 0;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function riotGet<T>(host: string, path: string): Promise<T> {
  for (;;) {
    const wait = last + GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    last = Date.now();

    const res = await fetch(hostUrl(host) + path, { headers: { "X-Riot-Token": KEY ?? "" } });
    if (res.status === 429) {
      // Rate limited anyway: wait as long as Riot asks, then retry
      const seconds = Number(res.headers.get("Retry-After") ?? 10);
      console.log(`  rate limited, waiting ${seconds}s ...`);
      await sleep(seconds * 1000);
      continue;
    }
    if (!res.ok) {
      const hint =
        res.status === 401 || res.status === 403
          ? " (key missing, wrong or expired: development keys last 24 hours)"
          : "";
      throw new Error(`HTTP ${res.status} for ${path}${hint}\n${await res.text()}`);
    }
    return (await res.json()) as T;
  }
}

export function requireKey() {
  if (!KEY) {
    console.error("RIOT_API_KEY is not set. Run: export RIOT_API_KEY=RGAPI-...");
    process.exit(1);
  }
}
