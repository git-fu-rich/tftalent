import type { Comp, CompMatch, CompStage, SetData } from "@tftalent/core";
import { useState } from "react";
import { useI18n, type StringKey } from "./i18n";
import { Icon } from "./Icon";
import { COST_BORDER } from "./styles";

const DIFFICULTY: Record<Comp["difficulty"], { label: StringKey; className: string }> = {
  1: { label: "easy", className: "bg-green-700 text-green-100" },
  2: { label: "medium", className: "bg-yellow-600 text-yellow-50" },
  3: { label: "hard", className: "bg-red-700 text-red-100" },
};

interface Props {
  matches: CompMatch[];
  data: SetData;
  boardEmpty: boolean;
  onBoard: Map<string, number>; // Champion id -> how many are on the board
  onAdd: (championId: string) => void;
  onApply: (comp: Comp, level: number) => void; // Put this level's board on the planner
}

export function RecommendPanel({ matches, data, boardEmpty, onBoard, onAdd, onApply }: Props) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-neutral-400">
        {boardEmpty ? t("beginnerComps") : t("closestComps")}
      </p>
      {matches.length === 0 && <p className="text-sm text-neutral-500">{t("noComps")}</p>}
      {matches.map((m) => (
        <CompCard
          key={m.comp.id}
          match={m}
          data={data}
          showScore={!boardEmpty}
          onBoard={onBoard}
          onAdd={onAdd}
          onApply={onApply}
        />
      ))}
    </div>
  );
}

// The final board: the stage at the comp's usual level, or else its first real stage
function finalStage(comp: Comp): CompStage {
  const real = (comp.stages ?? []).filter((s) => !s.estimated);
  return (
    real.find((s) => s.level === comp.level) ??
    real[0] ?? { level: comp.level, units: [...comp.carries, ...comp.core, ...comp.flex] }
  );
}

interface CardProps {
  match: CompMatch;
  data: SetData;
  showScore: boolean;
  onBoard: Map<string, number>;
  onAdd: (id: string) => void;
  onApply: (comp: Comp, level: number) => void;
}

function CompCard({ match, data, showScore, onBoard, onAdd, onApply }: CardProps) {
  const { t, compName } = useI18n();
  const { comp, score } = match;
  const difficulty = DIFFICULTY[comp.difficulty];
  const stats = comp.stats;
  const stages = comp.stages ?? [];
  const main = finalStage(comp);
  const [open, setOpen] = useState(false);
  const [level, setLevel] = useState(main.level);
  const shown = open ? (stages.find((s) => s.level === level) ?? main) : main;
  const have = shown.units.filter((id) => onBoard.has(id)).length;

  return (
    <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-3">
      <div className="mb-1 flex items-center justify-between gap-2">
        <h3 className="truncate text-sm font-semibold">{compName(comp, data)}</h3>
        <span className={`shrink-0 rounded px-1.5 py-0.5 text-xs ${difficulty.className}`}>{t(difficulty.label)}</span>
      </div>

      <p className="mb-2 text-xs text-neutral-400">
        {stats && t("stats", { avg: stats.avgPlacement.toFixed(2), top4: Math.round(stats.top4Rate * 100), games: stats.games })}
      </p>

      {showScore && (
        <div className="mb-2 h-1.5 overflow-hidden rounded bg-neutral-800" title={t("match", { n: Math.round(score * 100) })}>
          <div className="h-full bg-sky-500" style={{ width: `${Math.round(score * 100)}%` }} />
        </div>
      )}

      {open && stages.length > 1 && (
        <div className="mb-2 flex gap-1">
          {stages.map((s) => (
            <button
              key={s.level}
              onClick={() => setLevel(s.level)}
              className={`rounded px-2 py-0.5 text-xs ${s.level === shown.level ? "bg-neutral-700 text-white" : "text-neutral-400 hover:text-white"}`}
            >
              {s.estimated ? t("levelEst", { n: s.level }) : t("level", { n: s.level })}
            </button>
          ))}
        </div>
      )}

      <p className="mb-1 text-xs text-neutral-500">
        {t("levelBoard", { n: shown.level, have, total: shown.units.length })}
        {shown.estimated && t("estimated")}
      </p>
      <UnitRow ids={shown.units} data={data} carries={comp.carries} onBoard={onBoard} onAdd={onAdd} />

      <div className="mt-2 flex items-center gap-2">
        <button
          onClick={() => onApply(comp, shown.level)}
          title={t("applyTip")}
          className="rounded bg-amber-500 px-2.5 py-1 text-xs font-semibold text-black hover:bg-amber-400"
        >
          {t("apply", { n: shown.level })}
        </button>
        {stages.length > 1 && (
          <button onClick={() => setOpen(!open)} className="text-xs text-sky-400 hover:text-sky-300">
            {open ? t("hideLevels") : t("showLevels")}
          </button>
        )}
      </div>

    </div>
  );
}

interface UnitRowProps {
  ids: string[];
  data: SetData;
  carries: string[];
  onBoard: Map<string, number>;
  onAdd: (id: string) => void;
}

// Units of a comp: ones already on the board in full colour, missing ones faded and clickable
function UnitRow({ ids, data, carries, onBoard, onAdd }: UnitRowProps) {
  const { t, name, unlockText } = useI18n();
  return (
    <div className="flex flex-wrap gap-1">
      {ids.map((id) => {
        const c = data.champions[id];
        if (!c) return null;
        const have = onBoard.has(id);
        const carry = carries.includes(id);
        const tip = [
          name(c),
          carry ? t("carry") : "",
          c.unlock ? t("unlock", { text: unlockText(c.unlock) }) : "",
          have ? t("onBoard") : t("clickToAdd"),
        ]
          .filter(Boolean)
          .join(" · ");
        return (
          <button
            key={id}
            onClick={have ? undefined : () => onAdd(id)}
            disabled={have}
            title={tip}
            className={`relative rounded border-2 ${COST_BORDER[c.cost]} ${carry ? "ring-2 ring-amber-300" : ""} ${
              have ? "cursor-default" : "opacity-40 hover:opacity-100"
            }`}
          >
            <Icon src={c.icon} alt={name(c)} size={28} />
            {c.unlock && <span className="absolute -right-1 -top-1 text-[10px]">🔒</span>}
          </button>
        );
      })}
    </div>
  );
}
