// Fetch one recent high-elo TFT match and print what its data looks like.
// Needs RIOT_API_KEY set in the environment (export it, or put it in .env). Usage: npm run probe-riot
import { mkdir, writeFile } from "node:fs/promises";

try {
  process.loadEnvFile(); // Reads .env into process.env, if the file exists
} catch {
  // No .env file: use the environment as it is
}

const KEY = process.env.RIOT_API_KEY;
const PLATFORM = process.env.RIOT_PLATFORM ?? "na1"; // Server, used by league endpoints
const REGION = process.env.RIOT_REGION ?? "americas"; // Region group, used by match endpoints
const hostUrl = (host: string) => process.env.RIOT_BASE_URL ?? `https://${host}.api.riotgames.com`;

async function get<T>(host: string, path: string): Promise<T> {
  const res = await fetch(hostUrl(host) + path, { headers: { "X-Riot-Token": KEY ?? "" } });
  if (!res.ok) {
    const hint =
      res.status === 401 || res.status === 403
        ? " (key missing, wrong or expired: development keys last 24 hours)"
        : res.status === 429
          ? " (rate limit hit: wait two minutes)"
          : "";
    throw new Error(`HTTP ${res.status} for ${path}${hint}\n${await res.text()}`);
  }
  return (await res.json()) as T;
}

interface LeagueEntry { puuid?: string; leaguePoints: number }
interface Unit { character_id: string; tier: number; itemNames?: string[] }
interface TraitInfo { name: string; num_units: number; tier_current: number }
interface Participant { placement: number; level: number; units: Unit[]; traits: TraitInfo[] }
interface Match { info: { tft_set_number?: number; game_version?: string; queue_id?: number; participants: Participant[] } }

async function main() {
  if (!KEY) {
    console.error("RIOT_API_KEY is not set. Run: export RIOT_API_KEY=RGAPI-...");
    process.exit(1);
  }

  const league = await get<{ entries: LeagueEntry[] }>(PLATFORM, "/tft/league/v1/challenger");
  const top = [...league.entries].sort((a, b) => b.leaguePoints - a.leaguePoints)[0];
  if (!top?.puuid) {
    console.error("League entry has no puuid. Fields:", Object.keys(top ?? {}).join(", "));
    process.exit(1);
  }
  console.log(`Challenger players on ${PLATFORM}: ${league.entries.length}`);

  const ids = await get<string[]>(REGION, `/tft/match/v1/matches/by-puuid/${top.puuid}/ids?count=1`);
  if (!ids.length) {
    console.error("That player has no recent matches.");
    process.exit(1);
  }
  const match = await get<Match>(REGION, `/tft/match/v1/matches/${ids[0]}`);

  // Keep the raw match for reference (in .cache, which git ignores)
  await mkdir(".cache", { recursive: true });
  await writeFile(".cache/match-sample.json", JSON.stringify(match, null, 2) + "\n");

  const { info } = match;
  console.log(`\nMatch ${ids[0]}: set ${info.tft_set_number}, queue ${info.queue_id}, ${info.game_version}`);
  const winner = info.participants.find((p) => p.placement === 1) ?? info.participants[0];
  console.log(`\nWinner (placement ${winner.placement}, level ${winner.level})`);
  console.log("Units:");
  for (const u of winner.units) console.log(`  ${u.character_id}  ${u.tier}-star  ${(u.itemNames ?? []).join(", ")}`);
  console.log("Active traits:");
  for (const t of winner.traits.filter((t) => t.tier_current > 0)) console.log(`  ${t.name}  x${t.num_units}`);
  console.log("\nFull match saved to .cache/match-sample.json");
}

main().catch((err) => {
  console.error(err.message ?? err);
  process.exit(1);
});
