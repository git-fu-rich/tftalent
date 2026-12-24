import type { SetData } from "@tftalent/core";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { COLS, ROWS, cloneItems, type PlacedUnit } from "./board";
import { allowDrop, readDrop, startDrag, type DragPayload } from "./dnd";
import { useI18n } from "./i18n";
import { Icon } from "./Icon";

// Hex size follows the space the board has: bigger on wide screens, smaller on narrow ones
const MIN_HEX_W = 36;
const MAX_HEX_W = 84;
const HEX_RATIO = 96 / 84; // Height / width of a pointy-top hex
const HEX_SHAPE = "polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)";

// Hex border colour by champion cost
const COST_COLOR: Record<number, string> = {
  1: "#a3a3a3",
  2: "#22c55e",
  3: "#0ea5e9",
  4: "#d946ef",
  5: "#fbbf24",
  7: "#f43f5e",
};
const CLONE_COLOR = "#22d3ee";
const CARD_W = 232; // Width of the selected unit's info card

// Star colour by level, like the game: bronze, silver, gold
const STAR_COLOR: Record<number, string> = { 1: "text-amber-600", 2: "text-slate-200", 3: "text-yellow-300" };

interface Props {
  units: PlacedUnit[];
  data: SetData;
  selectedUid: string | null;
  onSelect: (uid: string | null) => void;
  onDrop: (payload: DragPayload, row: number, col: number) => void;
  onDropItem: (uid: string, itemId: string) => void;
  onRemove: (uid: string) => void;
  onStar: (uid: string, star: number) => void; // Set a unit's star level from the stars above it
  card?: ReactNode; // Info card of the selected unit, shown beside it
}

export function HexBoard({ units, data, selectedUid, onSelect, onDrop, onDropItem, onRemove, onStar, card }: Props) {
  // Measure the width the board may use and size the hexes to fit it
  const frame = useRef<HTMLDivElement>(null);
  const [HEX_W, setHexW] = useState(72);
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const fit = Math.floor(entry.contentRect.width / (COLS + 0.5));
      setHexW(Math.max(MIN_HEX_W, Math.min(MAX_HEX_W, fit)));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const HEX_H = Math.round(HEX_W * HEX_RATIO);
  const ROW_STEP = HEX_H * 0.75; // Rows overlap by a quarter of a hex
  const width = COLS * HEX_W + HEX_W / 2;
  const height = (ROWS - 1) * ROW_STEP + HEX_H + 16; // Extra room for item icons under the last row

  return (
    <div ref={frame} className="w-full min-w-0">
    {/* The whole board accepts drops (and ignores them between hexes), so only a unit
        dragged off the board counts as removed */}
    <div
      className="relative mx-auto"
      style={{ width, height }}
      onClick={() => onSelect(null)}
      onDragOver={allowDrop}
      onDrop={(e) => e.preventDefault()}
    >
      {Array.from({ length: ROWS }, (_, row) =>
        Array.from({ length: COLS }, (_, col) => {
          const unit = units.find((u) => u.row === row && u.col === col);
          const left = col * HEX_W + (row % 2 ? HEX_W / 2 : 0);
          const top = row * ROW_STEP;
          return (
            <div
              key={`${row}-${col}`}
              data-hex={`${row}-${col}`}
              className="absolute"
              style={{ left, top, width: HEX_W, height: HEX_H }}
              onDragOver={allowDrop}
              onDrop={(e) => {
                const payload = readDrop(e);
                if (!payload) return;
                e.preventDefault();
                // An item dropped on a unit goes onto that unit; anything else is placed or moved here
                if (payload.kind === "item") {
                  if (unit) onDropItem(unit.uid, payload.itemId);
                } else {
                  onDrop(payload, row, col);
                }
              }}
            >
              {unit ? (
                <UnitHex
                  unit={unit}
                  data={data}
                  items={unit.clone ? cloneItems(units, unit, data) : unit.itemIds}
                  selected={unit.uid === selectedUid}
                  onSelect={onSelect}
                  onRemove={onRemove}
                  onStar={onStar}
                />
              ) : (
                // Drawn 2px smaller than its hex, so a thin dark line shows between neighbours
                <div className="absolute inset-[2px] bg-neutral-800" style={{ clipPath: HEX_SHAPE }} />
              )}
            </div>
          );
        }),
      )}
      {card && (
        <CardBeside unit={units.find((u) => u.uid === selectedUid)} hexW={HEX_W} rowStep={ROW_STEP} onDropItem={onDropItem}>
          {card}
        </CardBeside>
      )}
    </div>
    </div>
  );
}

// Places the info card next to its unit: to the right of units on the left half, to the left of
// units on the right half, so it never covers the unit itself. Items can be dropped on it too
interface CardBesideProps {
  unit?: PlacedUnit;
  hexW: number;
  rowStep: number;
  onDropItem: (uid: string, itemId: string) => void;
  children: ReactNode;
}

function CardBeside({ unit, hexW: HEX_W, rowStep: ROW_STEP, onDropItem, children }: CardBesideProps) {
  if (!unit) return null;
  const hexLeft = unit.col * HEX_W + (unit.row % 2 ? HEX_W / 2 : 0);
  const left = unit.col <= 3 ? hexLeft + HEX_W + 8 : hexLeft - CARD_W - 8;
  const top = Math.max(-8, unit.row * ROW_STEP - 24);
  return (
    <div
      className="absolute z-30"
      style={{ left, top, width: CARD_W }}
      onClick={(e) => e.stopPropagation()} // Clicks inside the card don't close it
      onContextMenu={(e) => e.preventDefault()}
      onDragOver={allowDrop}
      onDrop={(e) => {
        const payload = readDrop(e);
        e.preventDefault();
        e.stopPropagation();
        if (payload?.kind === "item") onDropItem(unit.uid, payload.itemId);
      }}
    >
      {children}
    </div>
  );
}

interface UnitHexProps {
  unit: PlacedUnit;
  data: SetData;
  items: string[]; // The unit's items, or for a clone the items it copies
  selected: boolean;
  onSelect: (uid: string) => void;
  onRemove: (uid: string) => void;
  onStar: (uid: string, star: number) => void;
}

function UnitHex({ unit, data, items, selected, onSelect, onRemove, onStar }: UnitHexProps) {
  const champ = data.champions[unit.championId];
  const star = unit.star ?? 1;
  const slots = champ.teamSlots ?? 1;
  const { t, name } = useI18n();
  const champName = name(champ);
  const border = selected ? "#ffffff" : unit.clone ? CLONE_COLOR : COST_COLOR[champ.cost];
  return (
    <div
      draggable
      onDragStart={(e) => startDrag(e, { kind: "unit", uid: unit.uid })}
      // Let go anywhere that isn't the board: the unit leaves the board
      onDragEnd={(e) => {
        if (e.dataTransfer.dropEffect === "none") onRemove(unit.uid);
      }}
      // Right click opens the unit's details
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onSelect(unit.uid);
      }}
      // Left click removes the unit. A clone can't be removed on its own, so it opens its details instead
      onClick={(e) => {
        e.stopPropagation(); // Don't let the board's click clear the selection
        if (unit.clone) onSelect(unit.uid);
        else onRemove(unit.uid);
      }}
      className="group relative h-full w-full cursor-pointer"
      title={
        unit.clone
          ? t("cloneTip", { name: champName })
          : slots > 1
            ? t("unitSlotsTip", { name: champName, n: slots })
            : t("unitTip", { name: champName })
      }
      data-clone={unit.clone ? "" : undefined}
    >
      {/* Border hex, then the portrait inset inside it. Clones are cyan and see-through */}
      <div className="absolute inset-0" style={{ clipPath: HEX_SHAPE, background: border }} />
      <div className="absolute inset-[3px] overflow-hidden bg-neutral-900" style={{ clipPath: HEX_SHAPE }}>
        {champ.icon && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={champ.icon}
            alt={champName}
            className={`h-full w-full object-cover ${unit.clone ? "opacity-45 grayscale-[40%]" : ""}`}
            draggable={false}
          />
        )}
      </div>

      {/* Top: star level, or "Clone" for a clone */}
      {unit.clone ? (
        <span className="pointer-events-none absolute inset-x-0 top-1.5 text-center text-[10px] font-bold uppercase leading-none tracking-wide text-cyan-300 [text-shadow:0_0_3px_#000]">
          {t("clone")}
        </span>
      ) : (
        // Three stars across the top edge: click one to set that star level. Unreached stars show on hover
        <div className="absolute inset-x-0 -top-1.5 z-10 flex justify-center leading-none">
          {[1, 2, 3].map((n) => (
            <button
              key={n}
              type="button"
              draggable={false}
              aria-label={t("setStar", { n })}
              title={t("setStar", { n })}
              onClick={(e) => {
                e.stopPropagation(); // A star click must not remove the unit
                onStar(unit.uid, n);
              }}
              className={`px-px text-sm [text-shadow:0_0_3px_#000,0_0_2px_#000] hover:scale-125 ${
                n <= star ? STAR_COLOR[star] : "text-neutral-500 opacity-0 group-hover:opacity-100"
              }`}
            >
              ★
            </button>
          ))}
        </div>
      )}

      {/* A champion that takes more than one team slot gets a small badge */}
      {!unit.clone && slots > 1 && (
        <span className="pointer-events-none absolute right-2 top-[30%] rounded bg-black/70 px-1 text-[10px] font-bold text-rose-300">
          {t("slots", { n: slots })}
        </span>
      )}

      <span className="pointer-events-none absolute inset-x-0 bottom-5 truncate px-2 text-center text-[11px] font-semibold text-white [text-shadow:0_1px_2px_#000,0_0_4px_#000]">
        {champName}
      </span>

      {/* Items sit just under the hex. A clone's copied items are faded */}
      {items.length > 0 && (
        <div className={`pointer-events-none absolute -bottom-2 left-1/2 flex -translate-x-1/2 gap-0.5 ${unit.clone ? "opacity-60" : ""}`}>
          {items.map((id, i) => (
            <div key={i} className="rounded-sm ring-1 ring-black">
              <Icon src={data.items[id]?.icon ?? ""} alt={name(data.items[id], id)} size={18} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
