import set19 from "../data/set19.json";
import set19Comps from "../data/set19.comps.json";
import type { Comp, SetData } from "./types";

// Every set the app supports, keyed by set number
export const SETS: Record<number, SetData> = {
  19: set19 as unknown as SetData,
};

// Comps built from match data, best ranked first
export const COMPS: Record<number, Comp[]> = {
  19: set19Comps as Comp[],
};

export const CURRENT_SET = 19;
