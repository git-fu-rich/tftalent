import type { SetData } from "@tftalent/core";
import { MAX_ITEMS, MAX_STAR, type PlacedUnit } from "./board";
import { useI18n } from "./i18n";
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
  const { t, name, unlockText } = useI18n();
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
        <Icon src={champ.icon} alt={name(champ)} size={52} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold leading-tight">{name(champ)}</p>
          <p className="text-xs text-neutral-400">{t("cost", { n: champ.cost })}</p>
          <p className="text-sm leading-tight text-yellow-300" aria-label={t("star", { n: star })}>
            {"★".repeat(star)}
          </p>
        </div>
        <button onClick={onClose} className="px-1 text-neutral-400 hover:text-white" aria-label={t("close")}>
          ✕
        </button>
      </div>

      <div className="flex items-center gap-2">
        <span className="flex-1 text-xs text-neutral-500">{t("starLevel")}</span>
        <button
          onClick={() => onSetStar(star - 1)}
          disabled={star <= 1}
          className="h-7 w-7 rounded bg-neutral-800 hover:bg-neutral-700 disabled:opacity-30"
          aria-label={t("oneStarLess")}
        >
          −
        </button>
        <button
          onClick={() => onSetStar(star + 1)}
          disabled={star >= MAX_STAR}
          className="h-7 w-7 rounded bg-neutral-800 hover:bg-neutral-700 disabled:opacity-30"
          aria-label={t("oneStarMore")}
        >
          +
        </button>
      </div>

      <div>
        <p className="mb-1 text-xs text-neutral-500">{t("items")}</p>
        <div className="grid grid-cols-3 gap-1.5">
          {Array.from({ length: MAX_ITEMS }, (_, i) => {
            const id = unit.itemIds[i];
            return id ? (
              <button
                key={i}
                onClick={() => onRemoveItem(i)}
                title={t("itemRemoveTip", { name: name(data.items[id], id) })}
                className="flex aspect-square items-center justify-center rounded bg-neutral-800 hover:opacity-60"
              >
                <Icon src={data.items[id]?.icon ?? ""} alt={name(data.items[id], id)} size={36} />
              </button>
            ) : (
              <span key={i} className="aspect-square rounded border border-dashed border-neutral-700" />
            );
          })}
        </div>
        <p className="mt-1 text-[11px] text-neutral-500">
          {unit.itemIds.length < MAX_ITEMS ? t("itemsHintAdd") : t("itemsHintFull")}
        </p>
      </div>

      <div>
        <p className="mb-1 text-xs text-neutral-500">{t("traits")}</p>
        <ul className="flex flex-col gap-1">
          {traitIds.map((id) => (
            <li key={id} className="flex items-center gap-1.5 text-xs">
              <Icon src={data.traits[id]?.icon ?? ""} alt="" size={16} />
              {name(data.traits[id], id)}
            </li>
          ))}
        </ul>
      </div>

      {((champ.teamSlots ?? 1) > 1 || champ.clones || champ.unlock) && (
        <div className="flex flex-col gap-1 text-[11px] text-neutral-400">
          {(champ.teamSlots ?? 1) > 1 && <p>{t("takesSlots", { n: champ.teamSlots ?? 1 })}</p>}
          {champ.clones && <p>{t("bringsClones", { counts: champ.clones.count.join(" / ") })}</p>}
          {champ.unlock && <p className="text-amber-300">🔒 {t("unlock", { text: unlockText(champ.unlock) })}</p>}
        </div>
      )}

      <button onClick={onRemove} className="rounded bg-red-800 py-1.5 text-xs hover:bg-red-700">
        {t("removeFromBoard")}
      </button>
    </div>
  );
}

// A clone can't be changed on its own: it comes and goes with its champion and copies its items
function ClonePanel({ unit, data, copiedItems, onClose }: { unit: PlacedUnit; data: SetData; copiedItems: string[]; onClose: () => void }) {
  const { t, name } = useI18n();
  const champ = data.champions[unit.championId];
  const champName = name(champ);
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-cyan-800 bg-neutral-900/95 p-3 shadow-2xl shadow-black/60 backdrop-blur" data-unit-panel>
      <div className="flex items-start gap-2">
        <div className="opacity-60">
          <Icon src={champ.icon} alt={champName} size={52} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-tight text-cyan-300">{t("cloneOf", { name: champName })}</p>
          <p className="text-xs text-neutral-400">{t("cloneInfo")}</p>
        </div>
        <button onClick={onClose} className="px-1 text-neutral-400 hover:text-white" aria-label={t("close")}>
          ✕
        </button>
      </div>
      <div>
        <p className="mb-1 text-xs text-neutral-500">{t("copiedFrom", { name: champName })}</p>
        <div className="flex min-h-9 flex-wrap gap-1.5">
          {copiedItems.length === 0 && <span className="text-xs text-neutral-500">{t("noCopiedItems", { name: champName })}</span>}
          {copiedItems.map((id, i) => (
            <span key={i} title={name(data.items[id], id)}>
              <Icon src={data.items[id]?.icon ?? ""} alt={name(data.items[id], id)} size={36} />
            </span>
          ))}
        </div>
      </div>
      <p className="text-[11px] text-neutral-500">{t("cloneHint", { name: champName })}</p>
    </div>
  );
}
