"use client";

import { LocaleProvider, RIOT_DISCLAIMER, useI18n } from "./i18n";
import { Logo } from "./Logo";
import { Planner } from "./Planner";

// The whole page, inside the language provider so every part can be shown in English or Chinese
export function Shell() {
  return (
    <LocaleProvider>
      <Page />
    </LocaleProvider>
  );
}

function Page() {
  const { t, locale, setLocale } = useI18n();
  return (
    <div className="flex min-h-full flex-col bg-neutral-950 p-6 text-neutral-100">
      <header className="mb-6 flex items-end gap-4 border-b border-neutral-800 pb-4">
        <h1 aria-label="tftalent">
          <Logo />
        </h1>
        <p className="pb-0.5 text-sm text-neutral-400">{t("tagline")}</p>
        <span className="mb-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-amber-300">{t("demo")}</span>
        <button
          onClick={() => setLocale(locale === "zh" ? "en" : "zh")}
          title={t("switchLanguageTitle")}
          className="mb-0.5 ml-auto rounded border border-neutral-700 px-2.5 py-1 text-xs text-neutral-300 hover:border-neutral-500 hover:text-white"
        >
          {t("switchLanguage")}
        </button>
      </header>

      {/* The planner is built for a mouse and a wide screen; say so on phones and small windows */}
      <p className="mb-4 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-200 xl:hidden">
        {t("smallScreen")}
      </p>

      <Planner />

      {/* Required by Riot's developer policies: visible to every player */}
      <footer className="mt-8 border-t border-neutral-800 pt-4 text-xs leading-relaxed text-neutral-500">
        <p>{RIOT_DISCLAIMER}</p>
        {locale === "zh" && <p className="mt-1">{t("disclaimer")}</p>}
        <p className="mt-1">{t("dataSource")}</p>
      </footer>
    </div>
  );
}
