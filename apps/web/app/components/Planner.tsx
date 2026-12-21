"use client";

import { useEffect, useMemo, useState } from "react";
import { COMPS, CURRENT_SET, SETS, calcTraits, matchComp, recommendComps, teamSize } from "@tftalent/core";
import { MAX_ITEMS, MAX_STAR, cloneItems, cloneLeader, firstFreeHex, newUid, syncClones, type PlacedUnit } from "./board";
import { ChampionPool } from "./ChampionPool";
import type { DragPayload } from "./dnd";
import { HexBoard } from "./HexBoard";
import { ItemBar } from "./ItemBar";
import { RecommendPanel } from "./RecommendPanel";
import { decodeBoard, encodeBoard } from "./share";
import { TraitPanel } from "./TraitPanel";
import { UnitPopover } from "./UnitPopover";

const SHOWN_COMPS = 3;

export function Planner() {
  const data = SETS[CURRENT_SET];
  const comps = COMPS[CURRENT_SET];
  const [units, setUnits] = useState<PlacedUnit[]>([]);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Every board change goes through here, so clones always match their champion
  const update = (next: PlacedUnit[]) => setUnits(syncClones(next, data));

  // A shared link carries the board in ?b=...; load it once when the page opens
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("b");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading the link can only happen in the browser
    if (code) setUnits(decodeBoard(code, data));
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

  // Place a champion in the first free hex. The same champion can be placed more than once
  function addChampion(championId: string) {
    const hex = firstFreeHex(units);
    if (hex) update([...units, { uid: newUid(), championId, itemIds: [], star: 1, ...hex }]);
  }

  // Something dropped on a hex: a champion from the pool, or a unit moved from another hex
  function dropOnHex(payload: DragPayload, row: number, col: number) {
    const occupant = units.find((u) => u.row === row && u.col === col);
    if (payload.kind === "champion") {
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

  // Delete or Backspace removes the selected unit, unless the user is typing in a box
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Delete" && e.key !== "Backspace") return;
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, [contenteditable]")) return;
      if (!selectedUid) return;
      e.preventDefault();
      removeUnit(selectedUid);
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

  async function copyLink() {
    const url = new URL(window.location.href);
    if (units.length) url.searchParams.set("b", encodeBoard(units));
    else url.searchParams.delete("b");
    window.history.replaceState(null, "", url); // Keep the address bar in step with the board
    await navigator.clipboard.writeText(url.toString());
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function clearBoard() {
    setUnits([]);
    setSelectedUid(null);
  }

  return (
    <div className="flex gap-6">
      <aside className="w-60 shrink-0">
        <h2 className="mb-2 text-sm font-semibold text-neutral-300">Traits</h2>
        <TraitPanel results={traits} data={data} />
      </aside>

      <main className="flex min-w-0 flex-1 flex-col gap-5">
        <section>
          <div className="mb-3 flex items-center gap-2">
            <h2 className="text-sm font-semibold text-neutral-300" title="Team slots used. Clones take none; some champions take 2">
              Team size {slots}
            </h2>
            <div className="ml-auto flex gap-2">
              <button onClick={clearBoard} disabled={!units.length} className="rounded bg-neutral-800 px-2 py-1 text-xs hover:bg-neutral-700 disabled:opacity-40">
                Clear board
              </button>
              <button onClick={copyLink} className="rounded bg-neutral-800 px-2 py-1 text-xs hover:bg-neutral-700">
                {copied ? "Link copied!" : "Copy link"}
              </button>
              <button
                disabled
                title="Coming soon: needs Set 19 team planner data from the game"
                className="cursor-not-allowed rounded bg-neutral-800 px-2 py-1 text-xs opacity-40"
              >
                Copy team code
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
          />
          <p className="mt-1 text-center text-xs text-neutral-500">
            Click a unit to remove it · right-click for details · drag to move it, or off the board to remove it
          </p>
          {selected && (
            <UnitPopover
              unit={selected}
              data={data}
              copiedItems={selected.clone ? cloneItems(units, selected, data) : []}
              onClose={() => setSelectedUid(null)}
              onRemove={() => removeUnit(selected.uid)}
              onRemoveItem={(index) => removeItem(selected.uid, index)}
              onSetStar={(star) => setStar(selected.uid, star)}
            />
          )}
        </section>

        <ItemBar data={data} />

        <section>
          <h2 className="mb-2 text-sm font-semibold text-neutral-300">Champions</h2>
          <ChampionPool data={data} onBoard={onBoard} onAdd={addChampion} />
        </section>
      </main>

      <aside className="w-80 shrink-0">
        <h2 className="mb-2 text-sm font-semibold text-neutral-300">Recommended comps</h2>
        <RecommendPanel matches={matches} data={data} boardEmpty={champions.length === 0} onBoard={onBoard} onAdd={addChampion} />
      </aside>
    </div>
  );
}
