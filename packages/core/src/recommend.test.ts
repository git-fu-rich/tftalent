import { describe, expect, it } from "vitest";
import { recommendComps } from "./recommend";
import type { BoardUnit, Comp, SetData } from "./types";

// Made-up champions; only cost and unlock matter here
const champ = (id: string, cost: number, locked = false) => ({
  id, setId: 0, name: id, cost, traits: [], icon: "",
  ...(locked ? { unlock: { description: "test" } } : {}),
});
const data: SetData = {
  champions: Object.fromEntries(
    [champ("A", 1), champ("B", 2), champ("C", 3), champ("D", 4), champ("E", 5, true), champ("F", 1), champ("G", 2)]
      .map((c) => [c.id, c]),
  ),
  traits: {},
  items: {},
};

const comp = (id: string, carries: string[], core: string[], flex: string[], difficulty: Comp["difficulty"] = 1): Comp =>
  ({ id, setId: 0, name: id, difficulty, carries, core, flex, level: 8 });

const board = (...ids: string[]): BoardUnit[] => ids.map((championId) => ({ championId, itemIds: [] }));

describe("recommendComps", () => {
  it("prefers the comp whose carry is on the board", () => {
    const comps = [comp("X", ["D"], ["A", "B"], []), comp("Y", ["E"], ["A", "C"], [])];
    const r = recommendComps(board("D", "A"), comps, data);
    expect(r[0].comp.id).toBe("X");
  });

  it("weights carries above core and core above flex", () => {
    const comps = [comp("carry", ["A"], [], ["F"]), comp("core", ["D"], ["A"], []), comp("flex", ["D"], [], ["A"])];
    const r = recommendComps(board("A"), comps, data);
    expect(r.map((m) => m.comp.id)).toEqual(["carry", "core", "flex"]);
  });

  it("skips comps with nothing on the board", () => {
    const r = recommendComps(board("A"), [comp("X", ["D"], ["B"], [])], data);
    expect(r).toHaveLength(0);
  });

  it("lists missing units cheapest first and flags locked ones", () => {
    const r = recommendComps(board("A"), [comp("X", ["E"], ["A", "D", "B"], ["G"])], data);
    expect(r[0].have).toEqual(["A"]);
    expect(r[0].missing).toEqual(["B", "D", "E"]); // flex G is not "missing"
    expect(r[0].missingLocked).toEqual(["E"]);
  });

  it("breaks close calls in favour of the easier comp", () => {
    const comps = [comp("hard", ["A"], ["B"], [], 3), comp("easy", ["A"], ["B"], [], 1)];
    const r = recommendComps(board("A"), comps, data);
    expect(r[0].comp.id).toBe("easy");
  });

  it("returns at most the limit", () => {
    const comps = ["1", "2", "3", "4"].map((id) => comp(id, ["A"], [], []));
    expect(recommendComps(board("A"), comps, data)).toHaveLength(3);
    expect(recommendComps(board("A"), comps, data, 2)).toHaveLength(2);
  });
});
