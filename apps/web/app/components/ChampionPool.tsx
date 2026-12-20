import type { BoardUnit, SetData } from "@tftalent/core";
import { Icon } from "./Icon";
import { COST_BORDER } from "./styles";

interface Props {
  data: SetData;
  board: BoardUnit[];
  onToggle: (championId: string) => void;
}

export function ChampionPool({ data, board, onToggle }: Props) {
  const onBoard = new Set(board.map((u) => u.championId));
  const costs = [...new Set(Object.values(data.champions).map((c) => c.cost))].sort((a, b) => a - b);

  return (
    <div className="flex flex-col gap-3">
      {costs.map((cost) => (
        <div key={cost}>
          <h3 className="mb-1 text-xs font-semibold text-neutral-400">{cost}-cost</h3>
          <div className="flex flex-wrap gap-2">
            {Object.values(data.champions)
              .filter((c) => c.cost === cost)
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((c) => (
                <button
                  key={c.id}
                  onClick={() => onToggle(c.id)}
                  className={`relative rounded border-2 ${COST_BORDER[c.cost]} ${
                    onBoard.has(c.id) ? "ring-2 ring-white" : "opacity-80 hover:opacity-100"
                  }`}
                  title={c.unlock ? `${c.name} (unlock: ${c.unlock.description})` : c.name}
                >
                  <Icon src={c.icon} alt={c.name} size={44} />
                  {c.unlock && <span className="absolute -right-1 -top-1 text-xs">🔒</span>}
                </button>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}
