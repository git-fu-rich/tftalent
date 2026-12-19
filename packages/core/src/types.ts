// One activation tier of a trait, e.g. "3 units unlock the first tier"
export interface TraitBreakpoint {
  minUnits: number;
  style: "bronze" | "silver" | "gold" | "prismatic" | "unique";
}

export interface Trait {
  id: string; // Official ID, e.g. "TFT19_XXX"
  setId: number; // Which set this belongs to, e.g. 19
  name: string;
  description: string;
  breakpoints: TraitBreakpoint[];
  icon: string;
}

export interface Champion {
  id: string; // Official ID, e.g. "TFT19_Ahri"
  setId: number;
  name: string;
  cost: number;
  traits: string[]; // Trait IDs this champion has
  icon: string;
}

export interface Item {
  id: string;
  setId: number;
  name: string;
  icon: string;
  grantsTrait?: string; // Emblems only: the trait ID granted when equipped
}

// A unit on the board: which champion and which items it holds
export interface BoardUnit {
  championId: string;
  itemIds: string[]; // Up to 3 items
}

// All data for one set, keyed by ID
export interface SetData {
  champions: Record<string, Champion>;
  traits: Record<string, Trait>;
  items: Record<string, Item>;
}
