// Collect recent high-elo ranked TFT matches into .cache/matches/<matchId>.json.
// Only placements, levels, units and traits are kept: no player identifiers.
// Usage: npm run collect-matches -- 300      (number of matches to collect)
import { existsSync } from "node:fs";
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { PLATFORM, REGION, requireKey, riotGet } from "./riot";

const SET = Number(process.env.SET ?? 19);
const RANKED_QUEUE = 1100;
// Only look at matches since the set went live (seconds since 1970)
const SET_START = Math.floor(Date.parse(process.env.SET_START ?? "2026-12-02T00:00:00Z") / 1000);
const MATCHES_PER_PLAYER = 20;
const DIR = ".cache/matches";

interface RawUnit { character_id: string; tier: number; itemNames?: string[] }
interface RawTrait { name: string; num_units: number; tier_current: number }
interface RawParticipant { placement: number; level: number; units: RawUnit[]; traits: RawTrait[] }
interface RawMatch {
  info: { tft_set_number?: number; queue_id?: number; game_datetime?: number; participants: RawParticipant[] };
}

// What we keep for each board
export interface SavedBoard {
  placement: number;
  level: number;
  units: { id: string; star: number; items: string[] }[];
  traits: { id: string; units: number; tier: number }[];
}
export interface SavedMatch { id: string; set: number; time: number; boards: SavedBoard[] }

async function main() {
  requireKey();
  const target = Number(process.argv[2] ?? 300);
  await mkdir(DIR, { recursive: true });
  const have = new Set((await readdir(DIR)).map((f) => f.replace(/\.json$/, "")));
  console.log(`Already cached: ${have.size} matches. Target: ${target}.`);

  // High-elo players, best first
  const players: string[] = [];
  for (const tier of ["challenger", "grandmaster", "master"]) {
    const league = await riotGet<{ entries: { puuid?: string; leaguePoints: number }[] }>(
      PLATFORM,
      `/tft/league/v1/${tier}`,
    );
    const sorted = [...league.entries].sort((a, b) => b.leaguePoints - a.leaguePoints);
    for (const e of sorted) if (e.puuid) players.push(e.puuid);
    console.log(`${tier}: ${league.entries.length} players`);
    if (players.length * MATCHES_PER_PLAYER > target * 3) break; // Enough players to find the target
  }

  const seen = new Set(have);
  let saved = 0;
  let skipped = 0;
  for (const puuid of players) {
    if (have.size + saved >= target) break;
    const ids = await riotGet<string[]>(
      REGION,
      `/tft/match/v1/matches/by-puuid/${puuid}/ids?count=${MATCHES_PER_PLAYER}&startTime=${SET_START}`,
    );

    for (const id of ids) {
      if (have.size + saved >= target) break;
      if (seen.has(id)) continue;
      seen.add(id);

      const raw = await riotGet<RawMatch>(REGION, `/tft/match/v1/matches/${id}`);
      const { info } = raw;
      if (info.queue_id !== RANKED_QUEUE || info.tft_set_number !== SET) {
        skipped++;
        continue;
      }

      const match: SavedMatch = {
        id,
        set: SET,
        time: info.game_datetime ?? 0,
        boards: info.participants.map((p) => ({
          placement: p.placement,
          level: p.level,
          units: p.units.map((u) => ({ id: u.character_id, star: u.tier, items: u.itemNames ?? [] })),
          traits: p.traits.map((t) => ({ id: t.name, units: t.num_units, tier: t.tier_current })),
        })),
      };
      const file = `${DIR}/${id}.json`;
      if (!existsSync(file)) await writeFile(file, JSON.stringify(match) + "\n");
      saved++;
      if (saved % 10 === 0) console.log(`  saved ${saved} (${have.size + saved}/${target})`);
    }
  }

  console.log(`\nDone. New matches: ${saved}, skipped (other modes or sets): ${skipped}, total cached: ${have.size + saved}.`);
}

main().catch((err) => {
  console.error(err.message ?? err);
  process.exit(1);
});
