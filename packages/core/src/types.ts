// One activation tier of a trait, e.g. "3 units unlock the first tier"
export interface TraitBreakpoint {
  minUnits: number;
  style: "bronze" | "silver" | "gold" | "prismatic" | "unique";
}

// How a locked champion is added to the shop. Champions without this start unlocked
export interface UnlockCondition {
  description: string; // e.g. "Field 3 Heartsteel champions"
  descriptionZh?: string; // The same in Simplified Chinese
  minLevel?: number; // Some unlocks also need a minimum player level
}

export interface Trait {
  id: string; // Official ID
  setId: number; // Which set this belongs to, e.g. 19
  name: string;
  nameZh?: string; // Simplified Chinese name, from Riot's zh_CN data
  description: string;
  breakpoints: TraitBreakpoint[];
  icon: string;
  countBy?: "units" | "stars"; // What the breakpoints count: champions (default) or their total star level
}

export interface Champion {
  id: string; // Official ID, e.g. "DA_19_Ahri"
  setId: number;
  name: string;
  nameZh?: string; // Simplified Chinese name, from Riot's zh_CN data
  cost: number;
  traits: string[]; // Trait IDs this champion has
  icon: string;
  unlock?: UnlockCondition;
  teamSlots?: number; // Team slots this champion takes, 1 when left out (Baron Nashor takes 2 in set 19)
  clones?: CloneRule; // Placeable copies that come with this champion (Rakan in set 19)
  range?: "melee" | "ranged"; // Hand-tagged in the manual file; helps place units on the board
}

// Copies a champion brings onto the board. They take no team slot and add no traits
export interface CloneRule {
  count: number[]; // Clones by star level of the champion: [1 star, 2 star, 3 star]
  copies: ItemKind[]; // Kinds of the champion's items the clones copy
}

// Which tab of the item bar an item belongs to
export type ItemKind = "normal" | "emblem" | "artifact" | "radiant" | "support";

export interface Item {
  id: string;
  setId: number;
  name: string;
  nameZh?: string; // Simplified Chinese name, from Riot's zh_CN data
  icon: string;
  kind?: ItemKind;
  grantsTrait?: string; // Emblems only: the trait ID granted when equipped
}

// A unit on the board: which champion and which items it holds
export interface BoardUnit {
  championId: string;
  itemIds: string[]; // Up to 3 items
  star?: number; // 1 to 3, 1 when left out
  clone?: boolean; // A clone brought by another unit, not a champion of its own
}

// All data for one set, keyed by ID
export interface SetData {
  champions: Record<string, Champion>;
  traits: Record<string, Trait>;
  items: Record<string, Item>;
}

// A target end-game team
export interface Comp {
  id: string; // e.g. "heartsteel-yone"
  setId: number;
  name: string; // e.g. "Heartsteel Yone"
  nameParts?: CompNameParts; // What the name is made of, so it can be shown in any language
  difficulty: 1 | 2 | 3; // 1 = easy, 3 = hard
  carries: string[]; // Main carries (champion IDs)
  core: string[]; // Other must-have units
  flex: string[]; // Replaceable units
  level: number; // Level the comp is complete at, e.g. 8
  stats?: CompStats; // Present when the comp comes from match data
  stages?: CompStage[]; // The board at different levels, lowest level first
  units?: Record<string, CompUnit>; // How each unit is usually played in this comp, from match data
}

// What a unit usually does in a comp, from the items it holds there
export type Role = "carry" | "tank" | "flex";

export interface CompUnit {
  role: Role;
  star: number; // Most common star level
  items: string[]; // Most common items, up to 3
}

// Hand-tuned positions: comp id -> board level -> [championId, row, col] per unit
export type CompPositions = Record<string, Record<string, [string, number, number][]>>;

// A comp's name is its main trait and main carry, plus a telling unit for variants:
// "Heartsteel Yone (Sett)"
export interface CompNameParts {
  trait?: string; // Trait ID
  carry?: string; // Champion ID
  variant?: string; // Champion ID
}

// What a comp looks like at one level
export interface CompStage {
  level: number;
  units: string[]; // Champion IDs, most important first
  estimated?: boolean; // True when guessed from the final board rather than seen in matches
}

// How a comp performed in the matches it was built from
export interface CompStats {
  games: number; // Boards that played this comp
  avgPlacement: number; // 1 to 8, lower is better
  top4Rate: number; // 0 to 1
}
