import { createContext, createElement, useContext, useEffect, useMemo, type ReactNode } from "react";
import en from "./en.json";
import id from "./id.json";
import ar from "./ar.json";

export type Locale = "en" | "id" | "ar";
export type Dir = "ltr" | "rtl";

type Messages = typeof en;

/** Dotted keys of the English catalog, e.g. "riskBadge.high". `_review` notes are not keys. */
type KeyPaths<T, P extends string = ""> = {
  [K in keyof T & string]: K extends `_${string}`
    ? never
    : T[K] extends string
      ? `${P}${K}`
      : KeyPaths<T[K], `${P}${K}.`>;
}[keyof T & string];

export type MessageKey = KeyPaths<Messages>;

// Assigning to `Messages` makes `tsc` fail when id/ar are missing a key that en has.
const catalogs: Record<Locale, Messages> = { en, id, ar };

export const LOCALES: readonly Locale[] = ["en", "id", "ar"];

export const localeDir = (locale: Locale): Dir => (locale === "ar" ? "rtl" : "ltr");

function lookup(messages: unknown, key: string): string | undefined {
  let node: unknown = messages;
  for (const part of key.split(".")) {
    if (node === null || typeof node !== "object") return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === "string" ? node : undefined;
}

export type TFunction = (key: MessageKey, vars?: Record<string, string | number>) => string;

export function createT(locale: Locale): TFunction {
  return (key, vars) => {
    let text = lookup(catalogs[locale], key);
    if (text === undefined) {
      if (import.meta.env.DEV) console.warn(`[i18n] Missing "${key}" in ${locale}.json`);
      text = lookup(catalogs.en, key) ?? key;
    }
    if (!vars) return text;
    return text.replace(/\{(\w+)\}/g, (match, name: string) =>
      name in vars ? String(vars[name]) : match,
    );
  };
}

const LocaleContext = createContext<Locale>("en");

export interface LocaleProviderProps {
  locale: Locale;
  children?: ReactNode;
}

/** Provides the active locale and keeps `<html lang dir>` in sync with it. */
export function LocaleProvider({ locale, children }: LocaleProviderProps) {
  useEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    root.dir = localeDir(locale);
  }, [locale]);
  return createElement(LocaleContext.Provider, { value: locale }, children);
}

export interface UseLocaleResult {
  locale: Locale;
  dir: Dir;
  t: TFunction;
}

export function useLocale(): UseLocaleResult {
  const locale = useContext(LocaleContext);
  return useMemo(() => ({ locale, dir: localeDir(locale), t: createT(locale) }), [locale]);
}
