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

// Details of the selected unit, shown under the board so it never covers other units:
// star level, traits and items, with ways to change or remove them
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
    <div className="mx-auto mt-3 w-full max-w-2xl rounded-lg border border-neutral-700 bg-neutral-900 p-3" data-unit-panel>
      <div className="mb-2 flex items-center gap-2">
        <Icon src={champ.icon} alt={champ.name} size={36} />
        <div className="flex-1">
          <p className="text-sm font-semibold">{champ.name}</p>
          <p className="text-xs text-neutral-400">
            {champ.cost}-cost
            {(champ.teamSlots ?? 1) > 1 && ` · takes ${champ.teamSlots} team slots`}
            {champ.clones && ` · brings ${champ.clones.count.join(" / ")} clones at 1 / 2 / 3 stars`}
          </p>
        </div>
        <button onClick={onClose} className="text-neutral-400 hover:text-white" aria-label="Close">
          ✕
        </button>
      </div>

      <div className="mb-3 flex items-center gap-2">
        <span className="text-xs text-neutral-500">Star level</span>
        <button
          onClick={() => onSetStar(star - 1)}
          disabled={star <= 1}
          className="h-6 w-6 rounded bg-neutral-800 text-sm hover:bg-neutral-700 disabled:opacity-30"
          aria-label="One star less"
        >
          −
        </button>
        <span className="w-12 text-center text-sm text-yellow-300">{"★".repeat(star)}</span>
        <button
          onClick={() => onSetStar(star + 1)}
          disabled={star >= MAX_STAR}
          className="h-6 w-6 rounded bg-neutral-800 text-sm hover:bg-neutral-700 disabled:opacity-30"
          aria-label="One star more"
        >
          +
        </button>
      </div>

      <p className="mb-1 text-xs text-neutral-500">Traits</p>
      <div className="mb-3 flex flex-wrap gap-1">
        {traitIds.map((id) => (
          <span key={id} className="flex items-center gap-1 rounded bg-neutral-800 px-1.5 py-0.5 text-xs">
            <Icon src={data.traits[id]?.icon ?? ""} alt="" size={14} />
            {data.traits[id]?.name ?? id}
          </span>
        ))}
      </div>

      <p className="mb-1 text-xs text-neutral-500">
        Items ({unit.itemIds.length}/{MAX_ITEMS}){unit.itemIds.length > 0 && " · click to remove"}
      </p>
      <div className="mb-3 flex min-h-8 flex-wrap gap-1">
        {unit.itemIds.length === 0 && <span className="text-xs text-neutral-500">Drag items here from the item bar.</span>}
        {unit.itemIds.map((id, i) => (
          <button key={i} onClick={() => onRemoveItem(i)} title={`Remove ${data.items[id]?.name ?? id}`} className="rounded hover:opacity-60">
            <Icon src={data.items[id]?.icon ?? ""} alt={data.items[id]?.name ?? id} size={28} />
          </button>
        ))}
      </div>

      {champ.unlock && <p className="mb-3 text-xs text-amber-300">🔒 Unlock: {champ.unlock.description}</p>}

      <button onClick={onRemove} className="w-full rounded bg-red-800 py-1 text-xs hover:bg-red-700">
        Remove from board
      </button>
    </div>
  );
}

// A clone can't be changed on its own: it comes and goes with its champion and copies its items
function ClonePanel({ unit, data, copiedItems, onClose }: { unit: PlacedUnit; data: SetData; copiedItems: string[]; onClose: () => void }) {
  const champ = data.champions[unit.championId];
  return (
    <div className="mx-auto mt-3 w-full max-w-2xl rounded-lg border border-cyan-800 bg-neutral-900 p-3" data-unit-panel>
      <div className="mb-2 flex items-center gap-2">
        <div className="opacity-60">
          <Icon src={champ.icon} alt={champ.name} size={36} />
        </div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-cyan-300">{champ.name} clone</p>
          <p className="text-xs text-neutral-400">Comes with {champ.name} · takes no team slot · adds no traits</p>
        </div>
        <button onClick={onClose} className="text-neutral-400 hover:text-white" aria-label="Close">
          ✕
        </button>
      </div>
      <p className="mb-1 text-xs text-neutral-500">Copied items (from {champ.name})</p>
      <div className="mb-2 flex min-h-8 flex-wrap gap-1">
        {copiedItems.length === 0 && <span className="text-xs text-neutral-500">None yet. Items dropped here go to {champ.name}.</span>}
        {copiedItems.map((id, i) => (
          <span key={i} title={data.items[id]?.name ?? id}>
            <Icon src={data.items[id]?.icon ?? ""} alt={data.items[id]?.name ?? id} size={28} />
          </span>
        ))}
      </div>
      <p className="text-xs text-neutral-500">Drag it to move it. Remove {champ.name} to remove its clones.</p>
    </div>
  );
}
