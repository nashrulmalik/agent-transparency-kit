import { useEffect, useState } from "react";
import { RiskBadge } from "./components";
import { LOCALES, LocaleProvider, useLocale, type Locale } from "./i18n/useLocale";

type Theme = "light" | "dark";

const localeNames: Record<Locale, string> = { en: "English", id: "Bahasa Indonesia", ar: "العربية" };

function Showcase({
  locale,
  onLocale,
  theme,
  onTheme,
}: {
  locale: Locale;
  onLocale: (l: Locale) => void;
  theme: Theme;
  onTheme: (t: Theme) => void;
}) {
  const { t } = useLocale();
  const selectClass =
    "min-h-(--atk-target-min) rounded-md border border-border-strong bg-surface px-3 text-text";
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <h1 className="text-xl font-semibold">
        <bdi>{t("app.title")}</bdi>
      </h1>
      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-2">
          {t("app.language")}
          <select className={selectClass} value={locale} onChange={(e) => onLocale(e.target.value as Locale)}>
            {LOCALES.map((l) => (
              <option key={l} value={l} lang={l}>
                {localeNames[l]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2">
          {t("app.theme")}
          <select className={selectClass} value={theme} onChange={(e) => onTheme(e.target.value as Theme)}>
            <option value="light">{t("app.themeLight")}</option>
            <option value="dark">{t("app.themeDark")}</option>
          </select>
        </label>
      </div>
      <div className="flex flex-wrap gap-3">
        <RiskBadge risk="low" />
        <RiskBadge risk="medium" />
        <RiskBadge risk="high" />
      </div>
    </main>
  );
}

export default function App() {
  const [locale, setLocale] = useState<Locale>("en");
  const [theme, setTheme] = useState<Theme>("light");
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  return (
    <LocaleProvider locale={locale}>
      <Showcase locale={locale} onLocale={setLocale} theme={theme} onTheme={setTheme} />
    </LocaleProvider>
  );
}
