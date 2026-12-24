"use client";

import { useEffect, useMemo, useState } from "react";
import {
  COMPS,
  CURRENT_SET,
  POSITIONS,
  MAX_TEAM_SIZE,
  SETS,
  TEAM_CODES,
  calcTraits,
  encodeTeamCode,
  fitTeam,
  slotsOf,
  matchComp,
  placeComp,
  recommendComps,
  teamSize,
  type Comp,
} from "@tftalent/core";
import { COLS, MAX_ITEMS, MAX_STAR, cloneItems, cloneLeader, firstFreeHex, newUid, syncClones, type PlacedUnit } from "./board";
import { ChampionPool } from "./ChampionPool";
import type { DragPayload } from "./dnd";
import { HexBoard } from "./HexBoard";
import { ItemBar } from "./ItemBar";
import { RecommendPanel } from "./RecommendPanel";
import { decodeBoard, encodeBoard } from "./share";
import { TraitPanel } from "./TraitPanel";
import { UnitPopover } from "./UnitPopover";
import { useI18n } from "./i18n";

const SHOWN_COMPS = 10; // The list scrolls when they don't all fit
const MAX_UNDO = 30;

export function Planner() {
  const { t, name, compName } = useI18n();
  const data = SETS[CURRENT_SET];
  const comps = COMPS[CURRENT_SET];
  const [units, setUnits] = useState<PlacedUnit[]>([]);
  const [history, setHistory] = useState<PlacedUnit[][]>([]); // Earlier boards, newest last
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [notice, setNotice] = useState("");

  // Every board change goes through here: it can be undone, and clones always match their champion
  const update = (next: PlacedUnit[]) => {
    setHistory([...history.slice(-(MAX_UNDO - 1)), units]);
    setUnits(syncClones(next, data));
  };

  function undo() {
    if (!history.length) return;
    setUnits(history[history.length - 1]);
    setHistory(history.slice(0, -1));
    setSelectedUid(null);
    setNotice("");
  }

  // A shared link carries the board in ?b=...; load it once when the page opens
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("b");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading the link can only happen in the browser
    if (code) setUnits(fitTeam(decodeBoard(code, data), data));
  }, [data]);

  const champions = useMemo(() => units.filter((u) => !u.clone), [units]);
  const traits = useMemo(() => calcTraits(units, data), [units, data]);
  const slots = useMemo(() => teamSize(units, data), [units, data]);
  const selected = units.find((u) => u.uid === selectedUid);

  // Closest comps to the board. With an empty board, suggest the easiest well-ranked comps instead
  const matches = useMemo(() => {
    if (champions.length > 0) return recommendComps(units, comps, data, SHOWN_COMPS);
    return [...comps]
      .sort((a, b) => a.difficulty - b.difficulty) // Stable sort: keeps the ranking within each difficulty
      .slice(0, SHOWN_COMPS)
      .map((comp) => matchComp(units, comp, data));
  }, [units, champions, comps, data]);

  // Champion id -> copies on the board (clones not counted)
  const onBoard = useMemo(() => {
    const counts = new Map<string, number>();
    for (const u of champions) counts.set(u.championId, (counts.get(u.championId) ?? 0) + 1);
    return counts;
  }, [champions]);

  // Whether a champion still fits within the team size, after taking out the unit it would replace
  function fits(championId: string, replacing?: PlacedUnit) {
    const used = teamSize(units.filter((u) => u !== replacing), data);
    if (used + slotsOf(championId, data) <= MAX_TEAM_SIZE) return true;
    setNotice(t("teamFull", { max: MAX_TEAM_SIZE }));
    return false;
  }

  // Place a champion in the first free hex. The same champion can be placed more than once
  function addChampion(championId: string) {
    if (!fits(championId)) return;
    const hex = firstFreeHex(units);
    if (hex) update([...units, { uid: newUid(), championId, itemIds: [], star: 1, ...hex }]);
  }

  // Something dropped on a hex: a champion from the pool, or a unit moved from another hex
  function dropOnHex(payload: DragPayload, row: number, col: number) {
    const occupant = units.find((u) => u.row === row && u.col === col);
    if (payload.kind === "champion") {
      if (!fits(payload.championId, occupant)) return;
      const placed = { uid: newUid(), championId: payload.championId, itemIds: [], star: 1, row, col };
      update([...units.filter((u) => u !== occupant), placed]); // Replaces whoever was there
    } else if (payload.kind === "unit") {
      const moving = units.find((u) => u.uid === payload.uid);
      if (!moving || moving === occupant) return;
      // Move there; if the hex was taken, the two units swap places
      update(
        units.map((u) => {
          if (u === moving) return { ...u, row, col };
          if (u === occupant) return { ...u, row: moving.row, col: moving.col };
          return u;
        }),
      );
    }
  }

  // Clones can't be removed on their own: they leave with their champion
  function removeUnit(uid: string) {
    if (units.find((u) => u.uid === uid)?.clone) return;
    update(units.filter((u) => u.uid !== uid));
    if (uid === selectedUid) setSelectedUid(null);
  }

  // Keyboard: Escape closes the info card, Delete or Backspace removes the selected unit, Cmd/Ctrl+Z undoes.
  // Both are left alone while the user is typing in a box
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "Escape") {
        setSelectedUid(null);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undo();
        return;
      }
      if ((e.key === "Delete" || e.key === "Backspace") && selectedUid) {
        e.preventDefault();
        removeUnit(selectedUid);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Up to three items per unit; the same item can be held more than once.
  // A clone holds no items of its own, so an item dropped on it goes to the champion it copies
  function addItem(uid: string, itemId: string) {
    const target = units.find((u) => u.uid === uid);
    const owner = target?.clone ? cloneLeader(units, target.championId) : target;
    if (!owner) return;
    update(units.map((u) => (u === owner && u.itemIds.length < MAX_ITEMS ? { ...u, itemIds: [...u.itemIds, itemId] } : u)));
  }

  function removeItem(uid: string, index: number) {
    update(units.map((u) => (u.uid === uid ? { ...u, itemIds: u.itemIds.filter((_, i) => i !== index) } : u)));
  }

  // 1 to 3 stars. Star-counted traits (K/DA) add up the star levels, and clone counts follow them
  function setStar(uid: string, star: number) {
    const clamped = Math.min(Math.max(star, 1), MAX_STAR);
    update(units.map((u) => (u.uid === uid ? { ...u, star: clamped } : u)));
  }

  // Replace the board with a comp's board at one level: its usual items, star levels and positions
  function applyComp(comp: Comp, level: number) {
    const stage = comp.stages?.find((s) => s.level === level);
    const ids = stage?.units ?? [...comp.carries, ...comp.core];
    const placed = placeComp(comp, ids, level, data, POSITIONS[CURRENT_SET]);
    update(fitTeam(placed.map((p) => ({ uid: newUid(), ...p })), data));
    setSelectedUid(null);
    const tuned = POSITIONS[CURRENT_SET]?.[comp.id]?.[String(level)];
    setNotice(t("applied", { name: compName(comp, data), level }) + (tuned ? "" : t("suggestedPositions")));
  }

  // Swap the board left to right, e.g. to put the carries in the other corner
  function flipBoard() {
    update(units.map((u) => ({ ...u, col: COLS - 1 - u.col })));
  }

  async function copyLink() {
    const url = new URL(window.location.href);
    if (units.length) url.searchParams.set("b", encodeBoard(units));
    else url.searchParams.delete("b");
    window.history.replaceState(null, "", url); // Keep the address bar in step with the board
    await navigator.clipboard.writeText(url.toString());
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  // Copy an in-game team planner code: champions only, no positions, items or stars
  async function copyTeamCode() {
    const result = encodeTeamCode(units, TEAM_CODES[CURRENT_SET] ?? {}, CURRENT_SET);
    await navigator.clipboard.writeText(result.code);
    setCodeCopied(true);
    setTimeout(() => setCodeCopied(false), 1500);
    const names = (ids: string[]) => ids.map((id) => name(data.champions[id])).join(", ");
    let message = t("teamCodeCopied", { n: result.included.length });
    if (result.unknown.length) message += t("teamCodeUnknown", { names: names(result.unknown) });
    if (result.overflow.length) message += t("teamCodeOverflow", { names: names(result.overflow) });
    setNotice(message);
  }

  function clearBoard() {
    update([]);
    setSelectedUid(null);
  }

  const button = "rounded bg-neutral-800 px-2 py-1 text-xs hover:bg-neutral-700 disabled:opacity-40";

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_300px] gap-5">
      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex items-stretch gap-5">
          {/* Board area: traits on the left, the board on the right */}
          <section className="flex min-w-0 flex-1 gap-4 rounded-xl border border-neutral-800 bg-neutral-900/40 p-4">
            <aside className="relative w-48 shrink-0 2xl:w-60">
              {/* Positioned so a long trait list scrolls instead of making the area taller */}
              <div className="absolute inset-0 flex flex-col">
                <h2 className="mb-2 text-sm font-semibold text-neutral-300">{t("traits")}</h2>
                <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                  <TraitPanel results={traits} data={data} />
                </div>
              </div>
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold text-neutral-300" title={t("teamSizeTip")}>
                  {t("teamSize", { n: slots, max: MAX_TEAM_SIZE })}
                </h2>
                <div className="ml-auto flex gap-1.5">
                  <button onClick={undo} disabled={!history.length} className={button} title={t("undoTip")}>
                    {t("undo")}
                  </button>
                  <button onClick={flipBoard} disabled={!units.length} className={button} title={t("flipTip")}>
                    {t("flip")}
                  </button>
                  <button onClick={clearBoard} disabled={!units.length} className={button}>
                    {t("clear")}
                  </button>
                  <button onClick={copyLink} className={button}>
                    {copied ? t("linkCopied") : t("copyLink")}
                  </button>
                  <button onClick={copyTeamCode} disabled={!units.length} className={button} title={t("teamCodeTip")}>
                    {codeCopied ? t("teamCodeDone") : t("teamCode")}
                  </button>
                </div>
              </div>
              <HexBoard
                units={units}
                data={data}
                selectedUid={selectedUid}
                onSelect={setSelectedUid}
                onDrop={dropOnHex}
                onDropItem={addItem}
                onRemove={removeUnit}
                onStar={setStar}
                card={
                  selected && (
                    <UnitPopover
                      unit={selected}
                      data={data}
                      copiedItems={selected.clone ? cloneItems(units, selected, data) : []}
                      onClose={() => setSelectedUid(null)}
                      onRemove={() => removeUnit(selected.uid)}
                      onRemoveItem={(index) => removeItem(selected.uid, index)}
                      onSetStar={(star) => setStar(selected.uid, star)}
                    />
                  )
                }
              />
              <p className="mt-1 text-center text-xs text-neutral-500">
                {notice || t("boardHint")}
              </p>
            </div>
          </section>

          {/* Items: as tall as the board area, scrolling inside */}
          <div className="relative w-48 shrink-0">
            <div className="absolute inset-0">
              <ItemBar
                data={data}
                target={selected ? name(data.champions[selected.championId]) : undefined}
                onPick={selected ? (itemId) => addItem(selected.uid, itemId) : undefined}
              />
            </div>
          </div>
        </div>

        <ChampionPool data={data} onBoard={onBoard} onAdd={addChampion} />
      </div>

      <aside className="sticky top-4 max-h-[calc(100vh-8rem)] self-start overflow-y-auto pr-1">
        <h2 className="mb-2 text-sm font-semibold text-neutral-300">{t("recommended")}</h2>
        <RecommendPanel
          matches={matches}
          data={data}
          boardEmpty={champions.length === 0}
          onBoard={onBoard}
          onAdd={addChampion}
          onApply={applyComp}
        />
      </aside>
    </div>
  );
}
