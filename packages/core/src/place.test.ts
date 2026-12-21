import { describe, expect, it } from "vitest";
import { placeComp } from "./place";
import type { Comp, SetData } from "./types";

const champ = (id: string, range?: "melee" | "ranged") => ({ id, setId: 0, name: id, cost: 1, traits: [], icon: "", range });
const data: SetData = {
  traits: {},
  champions: {
    Gun: champ("Gun", "ranged"),
    Blade: champ("Blade", "melee"),
    Wall: champ("Wall", "melee"),
    Mage: champ("Mage"),
    Brawler: champ("Brawler", "melee"),
  },
  items: { IE: { id: "IE", setId: 0, name: "IE", icon: "" }, Vest: { id: "Vest", setId: 0, name: "Vest", icon: "" } },
};
const comp: Comp = {
  id: "c", setId: 0, name: "c", difficulty: 1, carries: ["Gun"], core: ["Wall", "Mage", "Brawler"], flex: [], level: 8,
  units: {
    Gun: { role: "carry", star: 2, items: ["IE", "IE", "Gone"] },
    Wall: { role: "tank", star: 2, items: ["Vest"] },
    Mage: { role: "flex", star: 1, items: [] },
  },
};
const units = ["Gun", "Wall", "Mage", "Brawler"];
const at = (placed: ReturnType<typeof placeComp>, id: string) => placed.find((u) => u.championId === id)!;

describe("placeComp", () => {
  it("puts the carry in a back corner and the tank in front", () => {
    const p = placeComp(comp, units, 8, data);
    expect([at(p, "Gun").row, at(p, "Gun").col]).toEqual([3, 0]);
    expect(at(p, "Wall").row).toBe(0);
  });

  it("puts other melee units in the second row and the rest at the back", () => {
    const p = placeComp(comp, units, 8, data);
    expect(at(p, "Brawler").row).toBe(1);
    expect(at(p, "Mage").row).toBeGreaterThanOrEqual(2);
  });

  it("puts a melee carry in the second row", () => {
    const p = placeComp({ ...comp, carries: ["Blade"] }, ["Blade", "Wall"], 8, data);
    expect(at(p, "Blade").row).toBe(1);
  });

  it("brings the usual items and star level, dropping unknown items", () => {
    const gun = at(placeComp(comp, units, 8, data), "Gun");
    expect(gun.star).toBe(2);
    expect(gun.itemIds).toEqual(["IE", "IE"]);
  });

  it("uses hand-tuned hexes when saved for that level", () => {
    const p = placeComp(comp, units, 8, data, { c: { "8": [["Gun", 3, 6], ["Wall", 0, 5]] } });
    expect([at(p, "Gun").row, at(p, "Gun").col]).toEqual([3, 6]);
    expect([at(p, "Wall").row, at(p, "Wall").col]).toEqual([0, 5]);
    // Saved positions for another level don't apply
    expect(at(placeComp(comp, units, 9, data, { c: { "8": [["Gun", 3, 6]] } }), "Gun").col).toBe(0);
  });

  it("never puts two units on one hex", () => {
    const many = Array.from({ length: 12 }, (_, i) => `U${i}`);
    const d = { ...data, champions: Object.fromEntries(many.map((id) => [id, champ(id, "melee")])) };
    const p = placeComp({ ...comp, carries: [], units: {} }, many, 10, d);
    expect(new Set(p.map((u) => `${u.row},${u.col}`)).size).toBe(12);
  });

  it("mirrors to the other side", () => {
    expect(at(placeComp(comp, units, 8, data, undefined, true), "Gun").col).toBe(6);
  });
});
