// Import the live TFT set from Riot Data Dragon into packages/core/data/set<N>.json.
// Data Dragon has no champion traits or trait breakpoints, so those come from a
// hand-maintained file: packages/core/data/set<N>.manual.json.
// Usage: npm run import-set -- 19
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import type { Champion, CloneRule, Item, ItemKind, SetData, Trait, TraitBreakpoint } from "../packages/core/src/types";

const DDRAGON = process.env.DDRAGON_URL ?? "https://ddragon.leagueoflegends.com";
const LOCALE = "en_US";
const LOCALE_ZH = "zh_CN"; // Simplified Chinese names, shown when the site is in Chinese
const TIER_STYLES: TraitBreakpoint["style"][] = ["bronze", "silver", "gold", "prismatic"];

// Raw Data Dragon shapes (only the fields we use)
interface DDImage { full: string; icon?: string; group: string }
interface DDFile<T> { version: string; data: Record<string, T> }
interface DDChampion { id: string; name: string; cost: number; image: DDImage }
interface DDTrait { id: string; name: string; image: DDImage }
interface DDItem { id: string; name: string; image: DDImage }
interface DDUnlock {
  requiredPlayerLevel?: number;
  conditions?: { description?: string }[];
}

// Hand-maintained data. Traits are written by name, breakpoints as unit counts.
// A trait with "countBy": "stars" counts its champions' total star level instead (K/DA in set 19).
// A champion can take more than one team slot ("teamSlots": 2) or bring clones ("clones").
// "range": "melee" or "ranged" helps the planner place units; leave it out when unsure
interface ManualFile {
  champions: Record<string, { name: string; traits: string[]; teamSlots?: number; clones?: CloneRule; range?: "melee" | "ranged" }>;
  traits: Record<string, { name: string; description: string; breakpoints: number[]; countBy?: "units" | "stars" }>;
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return (await res.json()) as T;
}

// "Earn 320 <img id="Icon.TrueDamage"/> True Damage" -> "Earn 320 True Damage"
function plainText(html: string): string {
  return html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}

// [2, 4, 6] -> bronze, silver, gold. A single breakpoint of 1 is a unique trait
function toBreakpoints(counts: number[]): TraitBreakpoint[] {
  const sorted = [...counts].sort((a, b) => a - b);
  if (sorted.length === 1 && sorted[0] === 1) return [{ minUnits: 1, style: "unique" }];
  return sorted.map((minUnits, i) => ({ minUnits, style: TIER_STYLES[Math.min(i, TIER_STYLES.length - 1)] }));
}

// Support items of this set: completed items meant for a team's tanks and supports
const SUPPORT_ITEMS = new Set(["DA_ChaliceOfPower", "DA_RanduinsOmen", "DA_ZekesHerald", "DA_ZZRotPortal"]);
// Not shown in the item bar: components, consumables, quest and trait reward items
const NOT_EQUIPPABLE = /Component_|Consumable|PrismaticQuest|Encore|LuckyItemChest|Reforger|Salvager|MasterworkUpgrade|UniqueItem|Heavenscale19_/i;

// Which tab of the item bar an item belongs to, from its ID; null leaves it out
function itemKind(id: string): ItemKind | null {
  if (NOT_EQUIPPABLE.test(id)) return null;
  if (/Artifact/i.test(id)) return "artifact";
  if (/Emblem/i.test(id)) return "emblem";
  if (/Radiant/i.test(id)) return "radiant";
  if (SUPPORT_ITEMS.has(id)) return "support";
  if (id.startsWith("DA_")) return "normal";
  return null;
}

async function main() {
  const setId = Number(process.argv[2]);
  if (!Number.isInteger(setId)) {
    console.error("Usage: npm run import-set -- <set number>, e.g. 19");
    process.exit(1);
  }

  const version = (await getJson<string[]>(`${DDRAGON}/api/versions.json`))[0];
  const base = `${DDRAGON}/cdn/${version}`;
  const file = <T>(name: string) => getJson<DDFile<T>>(`${base}/data/${LOCALE}/${name}.json`);
  const img = (image: DDImage, key: "full" | "icon" = "full") =>
    image[key] ? `${base}/img/${image.group}/${image[key]}` : "";

  console.log(`Data Dragon version ${version}`);
  const [ddChampions, ddTraits, ddItems, ddUnlocks] = await Promise.all([
    file<DDChampion>("tft-champion"),
    file<DDTrait>("tft-trait"),
    file<DDItem>("tft-item"),
    file<DDUnlock>("tft-unlockable"),
  ]);
  // Chinese names have the same IDs. If they can't be loaded the import still works, in English only
  const fileZh = <T>(name: string) => getJson<DDFile<T>>(`${base}/data/${LOCALE_ZH}/${name}.json`).catch(() => null);
  const [zhChampions, zhTraits, zhItems, zhUnlocks] = await Promise.all([
    fileZh<DDChampion>("tft-champion"),
    fileZh<DDTrait>("tft-trait"),
    fileZh<DDItem>("tft-item"),
    fileZh<DDUnlock>("tft-unlockable"),
  ]);
  const zh = (names: DDFile<{ name: string }> | null, id: string) => {
    const name = names?.data[id]?.name?.trim();
    return name ? { nameZh: name } : {};
  };

  const warnings: string[] = [];

  // Data Dragon only carries the live set: make sure it is the one asked for
  const wrongSet = Object.keys(ddChampions.data).filter((id) => !id.includes(String(setId)));
  if (wrongSet.length === Object.keys(ddChampions.data).length) {
    console.error(`Data Dragon does not hold set ${setId} (e.g. ${wrongSet[0]}).`);
    process.exit(1);
  }

  // Load the manual file, adding any new champions or traits as blank entries
  await mkdir("packages/core/data", { recursive: true });
  const manualPath = `packages/core/data/set${setId}.manual.json`;
  const manual: ManualFile = existsSync(manualPath)
    ? JSON.parse(await readFile(manualPath, "utf8"))
    : { champions: {}, traits: {} };
  let added = 0;
  for (const c of Object.values(ddChampions.data)) {
    if (!manual.champions[c.id]) {
      manual.champions[c.id] = { name: c.name, traits: [] };
      added++;
    }
  }
  for (const t of Object.values(ddTraits.data)) {
    if (!manual.traits[t.id]) {
      manual.traits[t.id] = { name: t.name, description: "", breakpoints: [] };
      added++;
    }
  }
  await writeFile(manualPath, JSON.stringify(manual, null, 2) + "\n");

  // Traits
  const traits: Record<string, Trait> = {};
  const traitIdByName = new Map<string, string>();
  for (const t of Object.values(ddTraits.data)) {
    const m = manual.traits[t.id];
    if (!m.breakpoints.length) warnings.push(`Trait "${t.name}" has no breakpoints yet`);
    traits[t.id] = {
      id: t.id,
      setId,
      name: t.name,
      ...zh(zhTraits, t.id),
      description: m.description,
      breakpoints: toBreakpoints(m.breakpoints),
      icon: img(t.image),
      ...(m.countBy === "stars" ? { countBy: "stars" as const } : {}),
    };
    if (traitIdByName.has(t.name)) warnings.push(`Two traits are named "${t.name}"`);
    traitIdByName.set(t.name, t.id);
  }

  // Champions
  const champions: Record<string, Champion> = {};
  for (const c of Object.values(ddChampions.data)) {
    const m = manual.champions[c.id];
    if (!m.traits.length) warnings.push(`Champion "${c.name}" has no traits yet`);
    const traitIds: string[] = [];
    for (const name of m.traits) {
      const id = traitIdByName.get(name);
      if (id) traitIds.push(id);
      else warnings.push(`Champion "${c.name}": unknown trait "${name}"`);
    }
    const u = ddUnlocks.data[c.id];
    const description = u?.conditions?.map((x) => plainText(x.description ?? "")).filter(Boolean).join(" / ");
    const descriptionZh = zhUnlocks?.data[c.id]?.conditions?.map((x) => plainText(x.description ?? "")).filter(Boolean).join(" / ");
    champions[c.id] = {
      id: c.id,
      setId,
      name: c.name,
      ...zh(zhChampions, c.id),
      cost: c.cost,
      traits: traitIds,
      icon: img(c.image, "icon"),
      ...(m.teamSlots && m.teamSlots !== 1 ? { teamSlots: m.teamSlots } : {}),
      ...(m.clones ? { clones: m.clones } : {}),
      ...(m.range ? { range: m.range } : {}),
      ...(u
        ? {
            unlock: {
              description: description ?? "",
              ...(descriptionZh ? { descriptionZh } : {}),
              ...(u.requiredPlayerLevel ? { minLevel: u.requiredPlayerLevel } : {}),
            },
          }
        : {}),
    };
  }

  // Items for the item bar, sorted into tabs by their IDs. Components, consumables and quest
  // items are left out. Emblems are matched to their trait by name ("Heartsteel Emblem")
  const traitIdByLowerName = new Map([...traitIdByName].map(([name, id]) => [name.toLowerCase(), id]));
  const items: Record<string, Item> = {};
  const skipped: string[] = [];
  for (const i of Object.values(ddItems.data)) {
    const kind = itemKind(i.id);
    if (!kind) {
      skipped.push(i.id);
      continue;
    }
    let grantsTrait: string | undefined;
    if (kind === "emblem") {
      const traitName = /^(.+) Emblem$/i.exec(i.name)?.[1]?.toLowerCase();
      grantsTrait = traitName ? traitIdByLowerName.get(traitName) : undefined;
      if (!grantsTrait) {
        warnings.push(`Emblem "${i.name}" matches no trait`);
        continue;
      }
    }
    items[i.id] = { id: i.id, setId, name: i.name, ...zh(zhItems, i.id), icon: img(i.image), kind, ...(grantsTrait ? { grantsTrait } : {}) };
  }

  const data: SetData & { meta: { source: string; version: string; fetchedAt: string } } = {
    meta: { source: "Riot Data Dragon + manual", version, fetchedAt: new Date().toISOString() },
    champions,
    traits,
    items,
  };
  const out = `packages/core/data/set${setId}.json`;
  await writeFile(out, JSON.stringify(data, null, 2) + "\n");

  // Summary
  const byCost = new Map<number, number>();
  for (const c of Object.values(champions)) byCost.set(c.cost, (byCost.get(c.cost) ?? 0) + 1);
  const locked = Object.values(champions).filter((c) => c.unlock).length;
  const filledChamps = Object.values(champions).filter((c) => c.traits.length).length;
  const filledTraits = Object.values(traits).filter((t) => t.breakpoints.length).length;

  console.log(`\nSet ${setId} -> ${out}`);
  console.log(`  Champions: ${Object.keys(champions).length} (${locked} need unlocking)`);
  for (const [cost, n] of [...byCost].sort((a, b) => a[0] - b[0])) console.log(`    ${cost}-cost: ${n}`);
  console.log(`  Traits:    ${Object.keys(traits).length}`);
  const byKind = new Map<string, number>();
  for (const i of Object.values(items)) byKind.set(i.kind!, (byKind.get(i.kind!) ?? 0) + 1);
  console.log(`  Items:     ${Object.keys(items).length} (${[...byKind].map(([k, n]) => `${n} ${k}`).join(", ")}), ${skipped.length} left out`);
  const withZh = (o: Record<string, { nameZh?: string }>) => Object.values(o).filter((x) => x.nameZh).length;
  console.log(
    `  Chinese names:  ${withZh(champions)}/${Object.keys(champions).length} champions, ${withZh(traits)}/${Object.keys(traits).length} traits, ${withZh(items)}/${Object.keys(items).length} items`,
  );
  console.log(`\nManual file: ${manualPath}${added ? ` (${added} new blank entries added)` : ""}`);
  console.log(`  Champions with traits filled in:    ${filledChamps}/${Object.keys(champions).length}`);
  console.log(`  Traits with breakpoints filled in:  ${filledTraits}/${Object.keys(traits).length}`);
  const real = warnings.filter((w) => !w.endsWith("yet"));
  if (real.length) {
    console.log(`\n${real.length} warning(s):`);
    for (const w of real.slice(0, 20)) console.log(`  - ${w}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
