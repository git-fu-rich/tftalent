import type { BoardUnit, SetData } from "@tftalent/core";
import { Icon } from "./Icon";
import { COST_BORDER } from "./styles";

const MAX_ITEMS = 3;

interface Props {
  board: BoardUnit[];
  data: SetData;
  maxUnits: number;
  onRemove: (index: number) => void;
  onAddItem: (index: number, itemId: string) => void;
  onRemoveItem: (index: number, itemId: string) => void;
}

export function Board({ board, data, maxUnits, onRemove, onAddItem, onRemoveItem }: Props) {
  const emblems = Object.values(data.items)
    .filter((i) => i.grantsTrait)
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="grid grid-cols-5 gap-3">
      {Array.from({ length: maxUnits }, (_, index) => {
        const unit = board[index];
        if (!unit) {
          return <div key={index} className="h-36 rounded-lg border border-dashed border-neutral-700" />;
        }
        const champ = data.champions[unit.championId];
        return (
          <div
            key={unit.championId}
            className={`flex h-36 flex-col items-center gap-1 rounded-lg border-2 bg-neutral-900 p-2 ${COST_BORDER[champ.cost]}`}
          >
            <button onClick={() => onRemove(index)} title="Remove from board">
              <Icon src={champ.icon} alt={champ.name} size={48} />
            </button>
            <span className="truncate text-xs">{champ.name}</span>

            {/* Items on this unit; click one to take it off */}
            <div className="flex gap-1">
              {unit.itemIds.map((id) => (
                <button key={id} onClick={() => onRemoveItem(index, id)} title={`Remove ${data.items[id].name}`}>
                  <Icon src={data.items[id].icon} alt={data.items[id].name} size={18} />
                </button>
              ))}
            </div>

            {unit.itemIds.length < MAX_ITEMS && (
              <select
                className="w-full rounded bg-neutral-800 text-xs"
                value=""
                onChange={(e) => onAddItem(index, e.target.value)}
              >
                <option value="">+ Emblem</option>
                {emblems
                  .filter((e) => !unit.itemIds.includes(e.id))
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                    </option>
                  ))}
              </select>
            )}
          </div>
        );
      })}
    </div>
  );
}
