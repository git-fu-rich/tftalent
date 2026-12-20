// Turn cached matches (.cache/matches) into comps for the recommender:
// packages/core/data/set<N>.comps.json.
// Usage: npm run build-comps            (optional: -- <min games per comp>)
// By default a comp needs 8 games or 0.3% of all boards, whichever is more: the more data,
// the higher the bar, so rare one-off boards don't show up as comps
import { readdir, readFile, writeFile } from "node:fs/promises";
import type { Comp, SetData } from "../packages/core/src/types";
import type { SavedBoard, SavedMatch } from "./collect-matches";

const SET = Number(process.env.SET ?? 19);
const MIN_UNITS = 7; // Ignore boards that died before they were built
const SIMILARITY = 0.5; // How alike two boards must be to count as the same comp
const MERGE_SIMILARITY = 0.6; // Groups whose core units are this alike are merged afterwards
const CORE_SHARE = 0.7; // In at least 70% of a comp's boards -> core unit
const FLEX_SHARE = 0.35; // In 35-70% -> flex unit
const MAX_COMPS = 50;
const PRIOR_GAMES = 100; // Ranking treats every comp as if it also had this many average (4.5) games

// Share of units two sets have in common (Jaccard similarity)
function similarity(a: Set<string>, b: Set<string>): number {
  let both = 0;
  for (const id of a) if (b.has(id)) both++;
  return both / (a.size + b.size - both);
}

interface Cluster {
  boards: SavedBoard[];
  counts: Map<string, number>; // Unit -> boards it appears on
}

// Units on at least half of the cluster's boards: what the comp "is"
function signature(c: Cluster): Set<string> {
  return new Set([...c.counts].filter(([, n]) => n >= c.boards.length / 2).map(([id]) => id));
}

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

function slug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// Average placement pulled towards 4.5 when a comp has few games, so one that happened to do
// well in its first 40 games doesn't top the list (a Bayesian average)
function rankScore(c: Comp): number {
  const { avgPlacement, games } = c.stats!;
  return (avgPlacement * games + 4.5 * PRIOR_GAMES) / (games + PRIOR_GAMES);
}

async function main() {
  const data = JSON.parse(await readFile(`packages/core/data/set${SET}.json`, "utf8")) as SetData;

  const files = (await readdir(".cache/matches")).filter((f) => f.endsWith(".json"));
  const boards: SavedBoard[] = [];
  for (const f of files) {
    const m = JSON.parse(await readFile(`.cache/matches/${f}`, "utf8")) as SavedMatch;
    if (m.set !== SET) continue;
    for (const b of m.boards) if (b.units.length >= MIN_UNITS) boards.push(b);
  }
  const minGames = Number(process.argv[2] ?? Math.max(8, Math.round(boards.length * 0.003)));
  console.log(`Matches: ${files.length}, boards used: ${boards.length}, min games per comp: ${minGames}`);

  // Group similar boards. Best placements first, so each group starts from a finished comp
  boards.sort((a, b) => a.placement - b.placement);
  const clusters: Cluster[] = [];
  for (const board of boards) {
    const units = new Set(board.units.map((u) => u.id));
    let best: Cluster | undefined;
    let bestSim = 0;
    for (const c of clusters) {
      const sim = similarity(units, signature(c));
      if (sim > bestSim) [best, bestSim] = [c, sim];
    }
    if (!best || bestSim < SIMILARITY) {
      best = { boards: [], counts: new Map() };
      clusters.push(best);
    }
    best.boards.push(board);
    for (const id of units) best.counts.set(id, (best.counts.get(id) ?? 0) + 1);
  }

  // Main carries and main trait of a group: what players would call the comp
  function identity(c: Cluster) {
    const games = c.boards.length;
    // Carries: units holding three items on at least half of the boards
    const fullItems = new Map<string, number>();
    for (const b of c.boards) for (const u of b.units) if (u.items.length >= 3) fullItems.set(u.id, (fullItems.get(u.id) ?? 0) + 1);
    let carries = [...fullItems].filter(([, n]) => n >= games / 2).sort((a, b) => b[1] - a[1]).map(([id]) => id).slice(0, 2);
    if (!carries.length) carries = [...fullItems].sort((a, b) => b[1] - a[1]).slice(0, 1).map(([id]) => id);

    // Main trait: the biggest non-unique active trait, most often
    const traitHits = new Map<string, number>();
    for (const b of c.boards) {
      const top = b.traits
        .filter((t) => t.tier > 0 && (data.traits[t.id]?.breakpoints.length ?? 0) > 1)
        .sort((x, y) => y.units - x.units)[0];
      if (top) traitHits.set(top.id, (traitHits.get(top.id) ?? 0) + 1);
    }
    const mainTrait = [...traitHits].sort((a, b) => b[1] - a[1])[0]?.[0];
    return { carries, mainTrait };
  }

  // Grouping goes board by board, so the same comp can end up in two groups. Merge groups whose
  // core units are nearly the same. Variants (same carry, different units) stay separate comps
  const signatures = new Map<Cluster, Set<string>>(); // Cached; recomputed when a group changes
  const sig = (c: Cluster) => {
    if (!signatures.has(c)) signatures.set(c, signature(c));
    return signatures.get(c)!;
  };
  const sameComp = (a: Cluster, b: Cluster) => similarity(sig(a), sig(b)) >= MERGE_SIMILARITY;
  let merged = 0;
  for (let i = 0; i < clusters.length; i++) {
    for (let j = i + 1; j < clusters.length; j++) {
      if (!sameComp(clusters[i], clusters[j])) continue;
      const [a, b] = [clusters[i], clusters[j]];
      a.boards.push(...b.boards);
      for (const [id, n] of b.counts) a.counts.set(id, (a.counts.get(id) ?? 0) + n);
      clusters.splice(j, 1);
      signatures.delete(a);
      merged++;
      j = i; // Group i changed: compare it with the rest again
    }
  }
  if (merged) console.log(`Merged ${merged} duplicate group(s)`);

  const comps: Comp[] = [];
  for (const c of clusters) {
    const games = c.boards.length;
    if (games < minGames) continue;

    const { carries, mainTrait } = identity(c);

    const share = (id: string) => (c.counts.get(id) ?? 0) / games;
    const byShare = [...c.counts.keys()].filter((id) => !carries.includes(id)).sort((a, b) => share(b) - share(a));
    const core = byShare.filter((id) => share(id) >= CORE_SHARE);
    const flex = byShare.filter((id) => share(id) >= FLEX_SHARE && share(id) < CORE_SHARE);

    // Name: the comp's main trait + its main carry
    const carryName = carries[0] ? data.champions[carries[0]]?.name : undefined;
    const name = [mainTrait && data.traits[mainTrait]?.name, carryName].filter(Boolean).join(" ") || "Unnamed comp";

    // Difficulty: a higher level and depending on unlocks make a comp harder.
    // Unlocking only counts when the plan depends on it: a locked carry, or two or more locked core units
    const level = median(c.boards.map((b) => b.level));
    const lockedCarry = carries.some((u) => data.champions[u]?.unlock);
    const lockedCore = core.filter((u) => data.champions[u]?.unlock).length;
    const hardness = (level >= 9 ? 1 : 0) + (lockedCarry || lockedCore >= 2 ? 1 : 0);
    const difficulty = (Math.min(hardness, 2) + 1) as Comp["difficulty"];

    const placements = c.boards.map((b) => b.placement);
    comps.push({
      id: "",
      setId: SET,
      name,
      difficulty,
      carries,
      core,
      flex,
      level,
      stats: {
        games,
        avgPlacement: Math.round((placements.reduce((s, p) => s + p, 0) / games) * 100) / 100,
        top4Rate: Math.round((placements.filter((p) => p <= 4).length / games) * 100) / 100,
      },
    });
  }

  // Variants share a name. The most played keeps it; the others add their most telling unit,
  // e.g. "Ionic Spark Jinx (Annie)"
  const byName = new Map<string, Comp[]>();
  for (const c of comps) byName.set(c.name, [...(byName.get(c.name) ?? []), c]);
  for (const group of byName.values()) {
    group.sort((a, b) => b.stats!.games - a.stats!.games);
    const main = group[0];
    const mainUnits = new Set([...main.carries, ...main.core]);
    for (const v of group.slice(1)) {
      const telling = [...v.core, ...v.flex].find((id) => !mainUnits.has(id));
      if (telling) v.name = `${v.name} (${data.champions[telling]?.name ?? telling})`;
    }
  }
  const usedIds = new Set<string>();
  for (const c of comps) {
    let id = slug(c.name);
    for (let n = 2; usedIds.has(id); n++) id = `${slug(c.name)}-${n}`;
    usedIds.add(id);
    c.id = id;
  }

  comps.sort((a, b) => rankScore(a) - rankScore(b));
  const out = comps.slice(0, MAX_COMPS);
  const file = `packages/core/data/set${SET}.comps.json`;
  await writeFile(file, JSON.stringify(out, null, 2) + "\n");

  console.log(`Comp groups found: ${clusters.length}, with at least ${minGames} games: ${comps.length}\n`);
  for (const c of out) {
    const s = c.stats!;
    console.log(`${c.name.padEnd(28)} rank ${rankScore(c).toFixed(2)}  avg ${s.avgPlacement.toFixed(2)}  top4 ${Math.round(s.top4Rate * 100)}%  games ${s.games}  lvl ${c.level}  difficulty ${c.difficulty}`);
  }
  console.log(`\nSaved ${out.length} comps to ${file}`);
}

main().catch((err) => {
  console.error(err.message ?? err);
  process.exit(1);
});
