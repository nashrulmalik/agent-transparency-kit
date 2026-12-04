# Design rationale

Design decisions and the reasons behind them. Conventions live in `AGENTS.md`.

## Tokens and Tailwind

- **Tailwind's type scale, fonts and leading are mapped to `--atk-*` tokens** in `src/index.css` (`text-sm` → `--atk-text-sm`, and so on), not only colors and radius. Otherwise `text-sm` would quietly use Tailwind's own values and drift from the tokens. Tailwind's spacing scale (`0.25rem` steps) already matches the 4px spacing tokens, so it is left as is.
- **RTL uses Tailwind's built-in `rtl:` variant**, which follows the `dir` attribute that `useLocale` sets on `<html>`.

## i18n

- **No i18n library.** `useLocale` is a small context plus a lookup over the JSON catalogs. The kit needs three locales and simple `{name}` interpolation; `Intl` covers numbers and dates.
- **Catalog keys are type-checked.** `id.json` and `ar.json` are typed as the shape of `en.json`, so a missing key fails `pnpm build`, and `t()` only accepts keys that exist.
- **`_review` notes** sit next to the Arabic strings they refer to and are ignored by `t()`.

## RiskBadge

- **One icon shape per level** (circle, triangle, octagon) on top of the text label, so the three levels stay distinct in grayscale, for color-blind readers and at a glance, not just through color.
- **Not interactive and no ARIA role.** It is a label; making it a `status` or giving it an `aria-label` would either announce it out of context or hide the visible text from screen readers.
- **Arabic wording:** «خطورة» (severity) rather than «مخاطر» (risks). Marked for review.
