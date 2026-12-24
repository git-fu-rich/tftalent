// Turn cached matches (.cache/matches) into comps for the recommender:
// packages/core/data/set<N>.comps.json.
// Usage: npm run build-comps            (optional: -- <min games per comp>)
//
// Comps are defined from finished boards only: level 8 or higher AND a top 4 placement.
// Their stats (average placement, top 4 rate) come from every level 8+ board that played
// them, top 4 or not, so they aren't flattered by only counting winners.
// Boards below level 8 (players knocked out early, low-level reroll boards) are not used.
// By default a comp needs 8 finished boards or 0.3% of them, whichever is more.
import { readdir, readFile, writeFile } from "node:fs/promises";
import type { Comp, CompStage, CompUnit, Role, SetData } from "../packages/core/src/types";
import type { SavedBoard, SavedMatch } from "./collect-matches";

const SET = Number(process.env.SET ?? 19);
const MIN_LEVEL = 8; // Boards below this level are left out entirely
const MAX_FINISHED_PLACEMENT = 4; // Only top 4 boards define what a comp is
const SIMILARITY = 0.5; // How alike two boards must be to count as the same comp
const MERGE_SIMILARITY = 0.6; // Groups whose core units are this alike are merged afterwards
const CORE_SHARE = 0.7; // In at least 70% of a comp's boards -> core unit
const FLEX_SHARE = 0.35; // In 35-70% -> flex unit
const MAX_COMPS = 50;
const PRIOR_GAMES = 100; // Ranking treats every comp as if it also had this many average (4.5) games
const STAGE_LEVELS = [8, 9, 10]; // Levels to show the comp at, when enough boards reached them
const MIN_STAGE_BOARDS = 5; // Boards at a level needed to show that level's version
const EARLY_LEVEL = 6; // The estimated transition board
const EARLY_MAX_COST = 4; // Units above this cost are rarely held at level 6

// Items that make a unit a front-liner, by name (their Radiant versions count too).
// Items in NEUTRAL_ITEMS are held by tanks and carries alike, so they decide nothing.
// Every other normal or Radiant item counts as a damage item
const TANK_ITEMS = new Set([
  "Bramble Vest", "Dragon's Claw", "Evenshroud", "Gargoyle Stoneplate", "Protector's Vow",
  "Spirit Visage", "Steadfast Heart", "Sunfire Cape", "Warmog's Armor",
]);
const NEUTRAL_ITEMS = new Set([
  "Adaptive Helm", "Crownguard", "Edge of Night", "Sterak's Gage", "Titan's Resolve", "Hand Of Justice",
  "Thief's Gloves", "Tactician's Cape", "Tacticians Crown", "Tacticians Shield",
]);
const TANK_SHARE = 0.6; // A unit is a tank when 60% of its deciding items are tank items

// Share of units two sets have in common (Jaccard similarity)
function similarity(a: Set<string>, b: Set<string>): number {
  let both = 0;
  for (const id of a) if (b.has(id)) both++;
  return both / (a.size + b.size - both);
}

interface Cluster {
  boards: SavedBoard[]; // Finished boards that define the comp
  counts: Map<string, number>; // Unit -> finished boards it appears on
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

  // Tank, damage or neither, for one item
  const itemSide = (id: string): "tank" | "damage" | null => {
    const item = data.items[id];
    if (!item || (item.kind && item.kind !== "normal" && item.kind !== "radiant")) return null;
    const name = item.name.replace(/^Radiant /, "");
    if (TANK_ITEMS.has(name)) return "tank";
    if (NEUTRAL_ITEMS.has(name)) return null;
    return "damage";
  };
  const sides = (items: string[]) => {
    let tank = 0;
    let damage = 0;
    for (const id of items) {
      const side = itemSide(id);
      if (side === "tank") tank++;
      if (side === "damage") damage++;
    }
    return { tank, damage };
  };
  const unknownItems = new Set<string>();

  const files = (await readdir(".cache/matches")).filter((f) => f.endsWith(".json"));
  const lateBoards: SavedBoard[] = []; // Level 8+: used for stats
  for (const f of files) {
    const m = JSON.parse(await readFile(`.cache/matches/${f}`, "utf8")) as SavedMatch;
    if (m.set !== SET) continue;
    for (const b of m.boards) {
      if (b.level < MIN_LEVEL) continue;
      lateBoards.push(b);
      for (const u of b.units) for (const id of u.items) if (!data.items[id]) unknownItems.add(id);
    }
  }
  const finished = lateBoards.filter((b) => b.placement <= MAX_FINISHED_PLACEMENT);
  const minGames = Number(process.argv[2] ?? Math.max(8, Math.round(finished.length * 0.003)));
  console.log(
    `Matches: ${files.length}, level ${MIN_LEVEL}+ boards: ${lateBoards.length}, finished (top ${MAX_FINISHED_PLACEMENT}): ${finished.length}, min finished boards per comp: ${minGames}`,
  );

  // Group similar finished boards. Best placements first, so each group starts from a winning board
  finished.sort((a, b) => a.placement - b.placement);
  const clusters: Cluster[] = [];
  for (const board of finished) {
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

  // Grouping goes board by board, so the same comp can end up in two groups. Merge groups whose
  // core units are nearly the same. Variants (same carry, different units) stay separate comps
  const signatures = new Map<Cluster, Set<string>>(); // Cached; recomputed when a group changes
  const sig = (c: Cluster) => {
    if (!signatures.has(c)) signatures.set(c, signature(c));
    return signatures.get(c)!;
  };
  let merged = 0;
  for (let i = 0; i < clusters.length; i++) {
    for (let j = i + 1; j < clusters.length; j++) {
      if (similarity(sig(clusters[i]), sig(clusters[j])) < MERGE_SIMILARITY) continue;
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

  const kept = clusters.filter((c) => c.boards.length >= minGames);

  // Stats: every level 8+ board, top 4 or not, counts for the comp it is most like
  const statsBoards = new Map<Cluster, SavedBoard[]>(kept.map((c) => [c, []]));
  for (const board of lateBoards) {
    const units = new Set(board.units.map((u) => u.id));
    let best: Cluster | undefined;
    let bestSim = SIMILARITY;
    for (const c of kept) {
      const sim = similarity(units, sig(c));
      if (sim >= bestSim) [best, bestSim] = [c, sim];
    }
    if (best) statsBoards.get(best)!.push(board);
  }

  // Main carries and main trait of a group: what players would call the comp
  function identity(c: Cluster) {
    const games = c.boards.length;
    // Carries: units holding three items, mostly damage items, on at least half of the boards.
    // A tank holding Warmog's, Bramble Vest and Dragon's Claw is not a carry
    const fullItems = new Map<string, number>();
    for (const b of c.boards) {
      for (const u of b.units) {
        const { tank, damage } = sides(u.items);
        if (u.items.length >= 3 && damage > tank) fullItems.set(u.id, (fullItems.get(u.id) ?? 0) + 1);
      }
    }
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

  // The board at each level: the units most often seen on finished boards of that level,
  // plus an estimated level 6 transition built from the cheaper, most played units
  function stages(c: Cluster, carries: string[]): CompStage[] {
    const result: CompStage[] = [];
    const share = (id: string) => (c.counts.get(id) ?? 0) / c.boards.length;

    const early = [...c.counts.keys()]
      .filter((id) => (data.champions[id]?.cost ?? 99) <= EARLY_MAX_COST)
      .sort((a, b) => {
        // Carries that are cheap enough come first, then the most played units, then the cheapest
        const carry = Number(carries.includes(b)) - Number(carries.includes(a));
        return carry || share(b) - share(a) || (data.champions[a]?.cost ?? 0) - (data.champions[b]?.cost ?? 0);
      })
      .slice(0, EARLY_LEVEL);
    if (early.length === EARLY_LEVEL) result.push({ level: EARLY_LEVEL, units: early, estimated: true });

    for (const level of STAGE_LEVELS) {
      const atLevel = c.boards.filter((b) => b.level === level);
      if (atLevel.length < MIN_STAGE_BOARDS) continue;
      const counts = new Map<string, number>();
      for (const b of atLevel) for (const u of b.units) counts.set(u.id, (counts.get(u.id) ?? 0) + 1);
      const size = median(atLevel.map((b) => b.units.length));
      const units = [...counts]
        .sort((a, b) => Number(carries.includes(b[0])) - Number(carries.includes(a[0])) || b[1] - a[1])
        .slice(0, size)
        .map(([id]) => id);
      result.push({ level, units });
    }
    return result;
  }

  // How each unit is played in a comp: its role from the items it holds, its most common star
  // level, and its most common items
  function unitInfo(c: Cluster, carries: string[]): Record<string, CompUnit> {
    const seen = new Map<string, { stars: number[]; holds: string[][] }>();
    for (const b of c.boards) {
      for (const u of b.units) {
        if (!seen.has(u.id)) seen.set(u.id, { stars: [], holds: [] });
        seen.get(u.id)!.stars.push(u.star);
        seen.get(u.id)!.holds.push(u.items.filter((id) => data.items[id]));
      }
    }
    const result: Record<string, CompUnit> = {};
    for (const [id, { stars, holds }] of seen) {
      // Role from all items it held in this comp
      const { tank, damage } = sides(holds.flat());
      let role: Role = "flex";
      if (carries.includes(id)) role = "carry";
      else if (tank + damage >= holds.length * 0.5 && tank >= (tank + damage) * TANK_SHARE) role = "tank";

      // Items: the most common full set of three, else the items it holds most often
      const sets = new Map<string, number>();
      for (const h of holds) if (h.length === 3) sets.set([...h].sort().join("|"), (sets.get([...h].sort().join("|")) ?? 0) + 1);
      const bestSet = [...sets].sort((a, b) => b[1] - a[1])[0];
      let items: string[] = [];
      if (bestSet && bestSet[1] >= holds.length * 0.15) items = bestSet[0].split("|");
      else {
        const singles = new Map<string, number>();
        for (const h of holds) for (const i of h) singles.set(i, (singles.get(i) ?? 0) + 1);
        const usual = Math.round(holds.reduce((s, h) => s + h.length, 0) / holds.length);
        items = [...singles].filter(([, n]) => n >= holds.length * 0.25).sort((a, b) => b[1] - a[1]).slice(0, usual).map(([i]) => i);
      }

      const starCounts = new Map<number, number>();
      for (const s of stars) starCounts.set(s, (starCounts.get(s) ?? 0) + 1);
      const star = [...starCounts].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
      result[id] = { role, star, items };
    }
    return result;
  }

  const comps: Comp[] = [];
  for (const c of kept) {
    const games = c.boards.length;
    const { carries, mainTrait } = identity(c);

    const share = (id: string) => (c.counts.get(id) ?? 0) / games;
    const byShare = [...c.counts.keys()].filter((id) => !carries.includes(id)).sort((a, b) => share(b) - share(a));
    const core = byShare.filter((id) => share(id) >= CORE_SHARE);
    const flex = byShare.filter((id) => share(id) >= FLEX_SHARE && share(id) < CORE_SHARE);

    // Name: the comp's main trait + its main carry
    const carryName = carries[0] ? data.champions[carries[0]]?.name : undefined;
    const name = [mainTrait && data.traits[mainTrait]?.name, carryName].filter(Boolean).join(" ") || "Unnamed comp";
    const nameParts = { ...(mainTrait ? { trait: mainTrait } : {}), ...(carries[0] ? { carry: carries[0] } : {}) };

    // Difficulty: a higher level and depending on unlocks make a comp harder.
    // Unlocking only counts when the plan depends on it: a locked carry, or two or more locked core units
    const level = median(c.boards.map((b) => b.level));
    const lockedCarry = carries.some((u) => data.champions[u]?.unlock);
    const lockedCore = core.filter((u) => data.champions[u]?.unlock).length;
    const hardness = (level >= 9 ? 1 : 0) + (lockedCarry || lockedCore >= 2 ? 1 : 0);
    const difficulty = (Math.min(hardness, 2) + 1) as Comp["difficulty"];

    const placements = statsBoards.get(c)!.map((b) => b.placement);
    comps.push({
      id: "",
      setId: SET,
      name,
      nameParts,
      difficulty,
      carries,
      core,
      flex,
      level,
      stats: {
        games: placements.length,
        avgPlacement: Math.round((placements.reduce((s, p) => s + p, 0) / placements.length) * 100) / 100,
        top4Rate: Math.round((placements.filter((p) => p <= 4).length / placements.length) * 100) / 100,
      },
      stages: stages(c, carries),
      units: {},
    });
    // Keep unit info only for units the comp shows, at any level
    const comp = comps[comps.length - 1];
    const shown = new Set([...carries, ...core, ...flex, ...comp.stages!.flatMap((st) => st.units)]);
    comp.units = Object.fromEntries(Object.entries(unitInfo(c, carries)).filter(([id]) => shown.has(id)));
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
      if (telling) {
        v.name = `${v.name} (${data.champions[telling]?.name ?? telling})`;
        v.nameParts = { ...v.nameParts, variant: telling };
      }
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

  console.log(`Comp groups found: ${clusters.length}, with at least ${minGames} finished boards: ${comps.length}\n`);
  for (const c of out) {
    const s = c.stats!;
    const levels = c.stages!.map((st) => `${st.level}${st.estimated ? "*" : ""}`).join("/");
    console.log(
      `${c.name.padEnd(28)} rank ${rankScore(c).toFixed(2)}  avg ${s.avgPlacement.toFixed(2)}  top4 ${Math.round(s.top4Rate * 100)}%  games ${s.games}  lvl ${c.level}  difficulty ${c.difficulty}  stages ${levels}`,
    );
  }
  console.log(`\n(* = estimated) Saved ${out.length} comps to ${file}`);
  const roles = out.flatMap((c) => Object.values(c.units ?? {}).map((u) => u.role));
  console.log(
    `Unit roles: ${roles.filter((r) => r === "carry").length} carry, ${roles.filter((r) => r === "tank").length} tank, ${roles.filter((r) => r === "flex").length} flex`,
  );
  if (unknownItems.size) {
    console.log(`Note: ${unknownItems.size} item id(s) in the matches aren't in the set data and were skipped, e.g. ${[...unknownItems].slice(0, 3).join(", ")}`);
  }
}

main().catch((err) => {
  console.error(err.message ?? err);
  process.exit(1);
});
