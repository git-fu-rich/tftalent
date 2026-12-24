import { describe, expect, it } from "vitest";
import { decodeTeamCode, encodeTeamCode } from "./teamcode";
import { TEAM_CODES } from "./sets";

const numbers = TEAM_CODES[19];
const unit = (championId: string, extra = {}) => ({ championId, itemIds: [], ...extra });

describe("encodeTeamCode", () => {
  it("matches a real team code from the game", () => {
    // Pentakill Mordekaiser, checked in op.gg's importer
    const board = ["DA_Olaf19", "DA_Karthus19", "DA_Viego19", "DA_Yorick19", "DA_Mel19", "DA_Garen19", "DA_Mordekaiser19", "DA_Nidalee19", "DA_Rell19"];
    const result = encodeTeamCode(board.map((id) => unit(id)), numbers, 19);
    expect(result.code).toBe("0244740b43943f41940144b41d422000TFTSet19");
    expect(result.unknown).toEqual([]);
  });

  it("skips clones and repeated champions", () => {
    const result = encodeTeamCode(
      [unit("DA_Olaf19"), unit("DA_Olaf19", { clone: true }), unit("DA_Olaf19")],
      numbers,
      19,
    );
    expect(result.included).toEqual(["DA_Olaf19"]);
  });

  it("leaves out unknown champions and lists them", () => {
    const result = encodeTeamCode([unit("DA_Olaf19"), unit("NOT_A_CHAMPION")], { DA_Olaf19: 1095 }, 19);
    expect(result.code).toBe("02447" + "000".repeat(9) + "TFTSet19");
    expect(result.unknown).toEqual(["NOT_A_CHAMPION"]);
  });

  it("keeps at most 10 champions", () => {
    const table = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`C${i}`, 1001 + i]));
    const result = encodeTeamCode(Object.keys(table).map((id) => unit(id)), table, 19);
    expect(result.included).toHaveLength(10);
    expect(result.overflow).toEqual(["C10", "C11"]);
  });

  it("gives an empty code for an empty board", () => {
    expect(encodeTeamCode([], numbers, 19).code).toBe("02" + "0".repeat(30) + "TFTSet19");
  });
});

describe("decodeTeamCode", () => {
  it("reads numbers back", () => {
    expect(decodeTeamCode("024474053fa40a3f642d437000000000TFTSet19")).toEqual({
      setId: 19,
      numbers: [1095, 1029, 1018, 1034, 1014, 1069, 1079],
    });
  });

  it("rejects anything else", () => {
    expect(decodeTeamCode("hello")).toBeNull();
  });
});

describe("set 19 numbers", () => {
  it("has no number twice", () => {
    const values = Object.values(numbers);
    expect(new Set(values).size).toBe(values.length);
  });
});
