import { createContext, useContext, useEffect, type ReactNode } from "react";
import type { AppLanguage } from "../types";

export const LANGUAGE_OPTIONS: { id: AppLanguage; label: string; native: string }[] = [
  { id: "en", label: "English", native: "EN" },
  { id: "fr", label: "Français", native: "FR" },
  { id: "es", label: "Español", native: "ES" },
  { id: "de", label: "Deutsch", native: "DE" },
];

export const LOCALE_BY_LANG: Record<AppLanguage, string> = {
  fr: "fr-FR",
  en: "en-US",
  es: "es-ES",
  de: "de-DE",
};

let activeLang: AppLanguage = "en";

export function normalizeLang(raw?: string | null): AppLanguage {
  if (raw === "en" || raw === "fr" || raw === "es" || raw === "de") return raw;
  return "en";
}

export function getActiveLanguage(): AppLanguage {
  return activeLang;
}

export function setActiveLanguage(lang: AppLanguage) {
  activeLang = normalizeLang(lang);
}

export function pickText(
  lang: AppLanguage,
  fr: string,
  en: string,
  es?: string,
  de?: string
): string {
  switch (lang) {
    case "en":
      return en;
    case "es":
      return es ?? en;
    case "de":
      return de ?? en;
    default:
      return fr;
  }
}

interface I18nContextValue {
  lang: AppLanguage;
  locale: string;
  pick: (fr: string, en: string, es?: string, de?: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  lang: "en",
  locale: "en-US",
  pick: (_fr, en) => en,
});

export function I18nProvider({
  language,
  children,
}: {
  language?: string | null;
  children: ReactNode;
}) {
  const lang = normalizeLang(language);
  setActiveLanguage(lang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value: I18nContextValue = {
    lang,
    locale: LOCALE_BY_LANG[lang],
    pick: (fr, en, es, de) => pickText(lang, fr, en, es, de),
  };

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
