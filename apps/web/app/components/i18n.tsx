"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Champion, Comp, Item, SetData, Trait, UnlockCondition } from "@tftalent/core";

export type Locale = "en" | "zh";
const STORAGE_KEY = "tftalent.locale";

// Every piece of interface text, in English and Simplified Chinese.
// {name}-style placeholders are filled in by t()
const STRINGS = {
  en: {
    tagline: "Set 19 team planner · new set, no panic",
    demo: "Demo",
    smallScreen: "tftalent works best on a computer with a wide window for now. A phone version is coming.",
    disclaimer:
      "tftalent isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, Teamfight Tactics, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.",
    dataSource: "Comps and stats come from ranked games through the official Riot Games API.",
    switchLanguage: "中文",
    switchLanguageTitle: "切换到中文",

    traits: "Traits",
    noTraits: "Add champions to see traits.",
    starTrait: "Counts total star level, not champions",
    starTraitTip: "{name}: counts the total star level of its champions",
    toNext: "{n} more to reach {next}",

    teamSize: "Team size {n}/{max}",
    teamFull: "Team is full ({max} slots). Remove a unit first",
    teamSizeTip: "Team slots used. Clones take none; some champions take 2",
    undo: "Undo",
    undoTip: "Undo (⌘Z / Ctrl+Z)",
    flip: "Flip",
    flipTip: "Swap the board left to right",
    clear: "Clear",
    copyLink: "Copy link",
    linkCopied: "Link copied!",
    teamCode: "Team code",
    teamCodeTip: "Copy a code for the in-game team planner (Import). Champions only: no positions, items or stars",
    teamCodeDone: "Code copied!",
    teamCodeCopied: "Team code copied with {n} champions · in game, open the team planner and choose Import",
    teamCodeUnknown: " · left out (code not known yet): {names}",
    teamCodeOverflow: " · left out (the planner holds 10): {names}",
    boardHint: "Click a unit to remove it · right-click for its info card · drag to move it, or off the board to remove it",
    applied: "Applied {name} · Lv {level}",
    suggestedPositions: " · suggested positions, drag to adjust",

    unitTip: "{name} · click to remove, right-click for details",
    unitSlotsTip: "{name} (takes {n} team slots) · click to remove, right-click for details",
    cloneTip: "{name} clone",
    clone: "Clone",
    slots: "{n} slots",
    star: "{n} star",
    setStar: "Set to {n} star",

    cost: "{n}-cost",
    starLevel: "Star level",
    oneStarLess: "One star less",
    oneStarMore: "One star more",
    close: "Close",
    items: "Items",
    itemRemoveTip: "{name} · click to remove",
    itemsHintAdd: "Click an item in the item list, or drag one here",
    itemsHintFull: "Click an item to remove it",
    takesSlots: "Takes {n} team slots",
    bringsClones: "Brings {counts} clones at 1 / 2 / 3★",
    unlock: "Unlock: {text}",
    removeFromBoard: "Remove from board",
    cloneOf: "{name} clone",
    cloneInfo: "Takes no team slot · adds no traits",
    copiedFrom: "Copied from {name}",
    noCopiedItems: "None yet. Items given here go to {name}.",
    cloneHint: "Drag it to move it. Remove {name} to remove its clones.",

    itemsHint: "Drag onto a unit, or right-click a unit and click items",
    itemsTarget: "Click an item to give it to {name}",
    searchItems: "Search all items",
    noItems: "No items found.",
    itemGiveTip: "{name} · click to give it to {target}",
    itemDragTip: "{name} · drag onto a unit",
    tabNormal: "Normal",
    tabEmblem: "Emblem",
    tabArtifact: "Artifact",
    tabRadiant: "Radiant",
    tabSupport: "Support",

    champions: "Champions",
    searchChampions: "Search champions or traits",
    all: "All",
    noChampion: "No champion matches “{q}”.",
    unlockTip: "{name} (unlock: {text})",

    recommended: "Recommended comps",
    beginnerComps: "Beginner-friendly comps to aim for:",
    closestComps: "Comps your board is closest to:",
    noComps: "No comp matches these champions yet.",
    easy: "Easy",
    medium: "Medium",
    hard: "Hard",
    stats: "Avg #{avg} · Top 4 {top4}% · {games} games",
    match: "{n}% match",
    levelEst: "Lv {n} (est.)",
    level: "Lv {n}",
    levelBoard: "Level {n} board · you have {have}/{total}",
    estimated: " · estimated from the final board",
    apply: "Apply Lv {n}",
    applyTip: "Put this board on the planner with its usual items, star levels and suggested positions. Undo brings your board back",
    showLevels: "Show other levels",
    hideLevels: "Hide other levels",
    carry: "carry",
    onBoard: "on your board",
    clickToAdd: "click to add",
    unnamedComp: "Unnamed comp",
  },
  zh: {
    tagline: "第 19 赛季阵容规划 · 新赛季，不迷路",
    demo: "测试版",
    smallScreen: "tftalent 目前在电脑宽窗口下效果最好，手机版正在路上。",
    disclaimer:
      "tftalent 未获得 Riot Games 认可，不代表 Riot Games 或任何正式参与制作、管理 Riot Games 产品的人员的观点或意见。Riot Games、云顶之弈及所有相关产品均为 Riot Games, Inc. 的商标或注册商标。",
    dataSource: "阵容和数据来自 Riot Games 官方 API 的排位对局。",
    switchLanguage: "EN",
    switchLanguageTitle: "Switch to English",

    traits: "羁绊",
    noTraits: "放入英雄后显示羁绊。",
    starTrait: "按星级总和计算，而不是英雄数量",
    starTraitTip: "{name}：按英雄的星级总和计算",
    toNext: "再 {n} 个达到 {next}",

    teamSize: "人口 {n}/{max}",
    teamFull: "人口已满（最多 {max}），请先移除英雄",
    teamSizeTip: "已用人口。分身不占人口，部分英雄占 2 人口",
    undo: "撤销",
    undoTip: "撤销（⌘Z / Ctrl+Z）",
    flip: "镜像",
    flipTip: "棋盘左右翻转",
    clear: "清空",
    copyLink: "复制链接",
    linkCopied: "已复制！",
    teamCode: "阵容码",
    teamCodeTip: "复制游戏内阵容规划器的阵容码（导入）。只含英雄，不含站位、装备和星级",
    teamCodeDone: "已复制！",
    teamCodeCopied: "已复制阵容码，含 {n} 个英雄 · 在游戏中打开阵容规划器，选择导入",
    teamCodeUnknown: " · 未包含（暂无阵容码数据）：{names}",
    teamCodeOverflow: " · 未包含（规划器最多 10 个）：{names}",
    boardHint: "左键移除英雄 · 右键查看信息 · 拖动调整位置，拖出棋盘即移除",
    applied: "已应用 {name} · {level} 级",
    suggestedPositions: " · 站位为推荐，可拖动调整",

    unitTip: "{name} · 左键移除，右键查看详情",
    unitSlotsTip: "{name}（占 {n} 人口）· 左键移除，右键查看详情",
    cloneTip: "{name} 分身",
    clone: "分身",
    slots: "{n} 人口",
    star: "{n} 星",
    setStar: "设为 {n} 星",

    cost: "{n} 费",
    starLevel: "星级",
    oneStarLess: "降低一星",
    oneStarMore: "提升一星",
    close: "关闭",
    items: "装备",
    itemRemoveTip: "{name} · 点击移除",
    itemsHintAdd: "点击装备栏里的装备，或拖到这里",
    itemsHintFull: "点击装备可移除",
    takesSlots: "占 {n} 人口",
    bringsClones: "1 / 2 / 3 星时带 {counts} 个分身",
    unlock: "解锁条件：{text}",
    removeFromBoard: "移出棋盘",
    cloneOf: "{name} 分身",
    cloneInfo: "不占人口 · 不提供羁绊",
    copiedFrom: "复制自 {name}",
    noCopiedItems: "暂无装备。给这里的装备会给到 {name}。",
    cloneHint: "可拖动调整位置。移除 {name} 时分身一起移除。",

    itemsHint: "拖到英雄身上，或右键英雄后点击装备",
    itemsTarget: "点击装备，给到 {name}",
    searchItems: "搜索装备",
    noItems: "没有找到装备。",
    itemGiveTip: "{name} · 点击给到 {target}",
    itemDragTip: "{name} · 拖到英雄身上",
    tabNormal: "普通",
    tabEmblem: "纹章",
    tabArtifact: "神器",
    tabRadiant: "光明",
    tabSupport: "辅助",

    champions: "英雄",
    searchChampions: "搜索英雄或羁绊",
    all: "全部",
    noChampion: "没有匹配“{q}”的英雄。",
    unlockTip: "{name}（解锁条件：{text}）",

    recommended: "推荐阵容",
    beginnerComps: "适合新手的阵容：",
    closestComps: "和你的棋盘最接近的阵容：",
    noComps: "暂时没有包含这些英雄的阵容。",
    easy: "简单",
    medium: "中等",
    hard: "困难",
    stats: "平均第 {avg} 名 · 前四率 {top4}% · {games} 局",
    match: "匹配度 {n}%",
    levelEst: "{n} 级（估算）",
    level: "{n} 级",
    levelBoard: "{n} 级阵容 · 已有 {have}/{total}",
    estimated: " · 根据终局阵容估算",
    apply: "应用 {n} 级",
    applyTip: "把这个阵容放到棋盘上，带上常用装备、星级和推荐站位。可以用撤销恢复原来的棋盘",
    showLevels: "查看其他等级",
    hideLevels: "收起其他等级",
    carry: "主C",
    onBoard: "已在棋盘上",
    clickToAdd: "点击添加",
    unnamedComp: "未命名阵容",
  },
} satisfies Record<Locale, Record<string, string>>;

export type StringKey = keyof (typeof STRINGS)["en"];

// Riot's required wording, always shown in English as written by Riot
export const RIOT_DISCLAIMER = STRINGS.en.disclaimer;
type Named = Pick<Champion | Trait | Item, "name" | "nameZh">;

interface I18n {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: StringKey, vars?: Record<string, string | number>) => string;
  name: (thing: Named | undefined, fallback?: string) => string; // A champion's, trait's or item's name
  compName: (comp: Comp, data: SetData) => string;
  unlockText: (unlock: UnlockCondition) => string; // How a locked champion is unlocked
}

const I18nContext = createContext<I18n | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  // The page is first drawn in English; then switch to the saved choice, else the browser language
  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch {
      // Storage can be blocked; fall back to the browser language
    }
    const preferred: Locale = saved === "zh" || saved === "en" ? saved : navigator.language.toLowerCase().startsWith("zh") ? "zh" : "en";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the saved choice is only readable in the browser
    setLocaleState(preferred);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale === "zh" ? "zh-CN" : "en";
  }, [locale]);

  function setLocale(next: Locale) {
    setLocaleState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Not saved; the choice still applies until the page is closed
    }
  }

  const t: I18n["t"] = (key, vars) =>
    STRINGS[locale][key].replace(/\{(\w+)\}/g, (_, k: string) => (vars && k in vars ? String(vars[k]) : `{${k}}`));
  const name: I18n["name"] = (thing, fallback = "") => (thing ? (locale === "zh" && thing.nameZh) || thing.name : fallback);

  // Built from its parts so it follows the language; comps built before parts existed keep their name
  const compName: I18n["compName"] = (comp, data) => {
    const parts = comp.nameParts;
    if (!parts) return comp.name;
    const base = [parts.trait && name(data.traits[parts.trait]), parts.carry && name(data.champions[parts.carry])]
      .filter(Boolean)
      .join(" ");
    const variant = parts.variant ? name(data.champions[parts.variant]) : "";
    return (base || t("unnamedComp")) + (variant ? (locale === "zh" ? `（${variant}）` : ` (${variant})`) : "");
  };

  const unlockText: I18n["unlockText"] = (unlock) => (locale === "zh" && unlock.descriptionZh) || unlock.description;

  return <I18nContext.Provider value={{ locale, setLocale, t, name, compName, unlockText }}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside LocaleProvider");
  return value;
}

// Search text for a champion, trait or item: matches its English or Chinese name
export function matchesName(thing: Named | undefined, query: string): boolean {
  if (!thing) return false;
  return thing.name.toLowerCase().includes(query) || (thing.nameZh ?? "").includes(query);
}
