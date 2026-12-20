import set19 from "../data/set19.json";
import type { SetData } from "./types";

// Every set the app supports, keyed by set number
export const SETS: Record<number, SetData> = {
  19: set19 as unknown as SetData,
};

export const CURRENT_SET = 19;
