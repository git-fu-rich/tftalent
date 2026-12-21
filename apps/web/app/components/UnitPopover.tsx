import type { SetData } from "@tftalent/core";
import { MAX_ITEMS, MAX_STAR, type PlacedUnit } from "./board";
import { Icon } from "./Icon";

interface Props {
  unit: PlacedUnit;
  data: SetData;
  onClose: () => void;
  onRemove: () => void;
  onRemoveItem: (index: number) => void;
  onSetStar: (star: number) => void;
  copiedItems: string[]; // For a clone: the items it copies from its champion
}

// Info card of the selected unit, shown next to it on the board: star level, traits and items,
// with ways to change or remove them. Tall and narrow, with room for more about the champion later
export function UnitPopover({ unit, data, onClose, onRemove, onRemoveItem, onSetStar, copiedItems }: Props) {
  const star = unit.star ?? 1;
  const champ = data.champions[unit.championId];
  if (unit.clone) return <ClonePanel unit={unit} data={data} copiedItems={copiedItems} onClose={onClose} />;
  // Traits from the champion, plus any emblem it holds
  const traitIds = [
    ...champ.traits,
    ...unit.itemIds.map((id) => data.items[id]?.grantsTrait).filter((t): t is string => !!t && !champ.traits.includes(t)),
  ];

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-neutral-600 bg-neutral-900/95 p-3 shadow-2xl shadow-black/60 backdrop-blur" data-unit-panel>
      <div className="flex items-start gap-2">
        <Icon src={champ.icon} alt={champ.name} size={52} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold leading-tight">{champ.name}</p>
          <p className="text-xs text-neutral-400">{champ.cost}-cost</p>
          <p className="text-sm leading-tight text-yellow-300" aria-label={`${star} star`}>
            {"★".repeat(star)}
          </p>
        </div>
        <button onClick={onClose} className="px-1 text-neutral-400 hover:text-white" aria-label="Close">
          ✕
        </button>
      </div>

      <div className="flex items-center gap-2">
        <span className="flex-1 text-xs text-neutral-500">Star level</span>
        <button
          onClick={() => onSetStar(star - 1)}
          disabled={star <= 1}
          className="h-7 w-7 rounded bg-neutral-800 hover:bg-neutral-700 disabled:opacity-30"
          aria-label="One star less"
        >
          −
        </button>
        <button
          onClick={() => onSetStar(star + 1)}
          disabled={star >= MAX_STAR}
          className="h-7 w-7 rounded bg-neutral-800 hover:bg-neutral-700 disabled:opacity-30"
          aria-label="One star more"
        >
          +
        </button>
      </div>

      <div>
        <p className="mb-1 text-xs text-neutral-500">Items</p>
        <div className="grid grid-cols-3 gap-1.5">
          {Array.from({ length: MAX_ITEMS }, (_, i) => {
            const id = unit.itemIds[i];
            return id ? (
              <button
                key={i}
                onClick={() => onRemoveItem(i)}
                title={`${data.items[id]?.name ?? id} · click to remove`}
                className="flex aspect-square items-center justify-center rounded bg-neutral-800 hover:opacity-60"
              >
                <Icon src={data.items[id]?.icon ?? ""} alt={data.items[id]?.name ?? id} size={36} />
              </button>
            ) : (
              <span key={i} className="aspect-square rounded border border-dashed border-neutral-700" />
            );
          })}
        </div>
        <p className="mt-1 text-[11px] text-neutral-500">
          {unit.itemIds.length < MAX_ITEMS ? "Click an item in the item list, or drag one here" : "Click an item to remove it"}
        </p>
      </div>

      <div>
        <p className="mb-1 text-xs text-neutral-500">Traits</p>
        <ul className="flex flex-col gap-1">
          {traitIds.map((id) => (
            <li key={id} className="flex items-center gap-1.5 text-xs">
              <Icon src={data.traits[id]?.icon ?? ""} alt="" size={16} />
              {data.traits[id]?.name ?? id}
            </li>
          ))}
        </ul>
      </div>

      {((champ.teamSlots ?? 1) > 1 || champ.clones || champ.unlock) && (
        <div className="flex flex-col gap-1 text-[11px] text-neutral-400">
          {(champ.teamSlots ?? 1) > 1 && <p>Takes {champ.teamSlots} team slots</p>}
          {champ.clones && <p>Brings {champ.clones.count.join(" / ")} clones at 1 / 2 / 3★</p>}
          {champ.unlock && <p className="text-amber-300">🔒 Unlock: {champ.unlock.description}</p>}
        </div>
      )}

      <button onClick={onRemove} className="rounded bg-red-800 py-1.5 text-xs hover:bg-red-700">
        Remove from board
      </button>
    </div>
  );
}

// A clone can't be changed on its own: it comes and goes with its champion and copies its items
function ClonePanel({ unit, data, copiedItems, onClose }: { unit: PlacedUnit; data: SetData; copiedItems: string[]; onClose: () => void }) {
  const champ = data.champions[unit.championId];
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-cyan-800 bg-neutral-900/95 p-3 shadow-2xl shadow-black/60 backdrop-blur" data-unit-panel>
      <div className="flex items-start gap-2">
        <div className="opacity-60">
          <Icon src={champ.icon} alt={champ.name} size={52} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-tight text-cyan-300">{champ.name} clone</p>
          <p className="text-xs text-neutral-400">Takes no team slot · adds no traits</p>
        </div>
        <button onClick={onClose} className="px-1 text-neutral-400 hover:text-white" aria-label="Close">
          ✕
        </button>
      </div>
      <div>
        <p className="mb-1 text-xs text-neutral-500">Copied from {champ.name}</p>
        <div className="flex min-h-9 flex-wrap gap-1.5">
          {copiedItems.length === 0 && <span className="text-xs text-neutral-500">None yet. Items given here go to {champ.name}.</span>}
          {copiedItems.map((id, i) => (
            <span key={i} title={data.items[id]?.name ?? id}>
              <Icon src={data.items[id]?.icon ?? ""} alt={data.items[id]?.name ?? id} size={36} />
            </span>
          ))}
        </div>
      </div>
      <p className="text-[11px] text-neutral-500">Drag it to move it. Remove {champ.name} to remove its clones.</p>
    </div>
  );
}
