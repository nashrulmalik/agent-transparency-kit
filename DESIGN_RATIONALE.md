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

## ConfirmAction

- **Native `<dialog>` with `showModal()`**, no dialog library. The browser makes the rest of the page inert (so focus cannot leave), handles `Esc`, and puts the dialog in the top layer. The component only adds focus return, since it opens from props rather than a click it can see.
- **Controlled through `open`.** The parent decides when the agent may continue; any close the parent did not ask for (`Esc`, a browser close request) is reported as `onCancel`, never as a silent close.
- **Focus always starts on Cancel**, whatever the risk. Enter right after the dialog opens should never commit the agent to anything; an extra Tab for low-risk actions is a small price.
- **High risk: the confirm button is filled with the high-risk color; Cancel stays outlined.** Following `AGENTS.md`, Cancel is not the dominant button. The danger fill plus a specific verb ("Pay now", not "OK") makes it clear what the person is committing to, and initial focus on Cancel covers the accidental-confirm case. New token `--atk-on-risk-high` (8.4:1 light, 9.9:1 dark) gives the button text its own contrast-checked pair.
- **Reversibility is a row of its own**, with an undo-arrow or lock icon and a text answer, plus a warning note when it cannot be undone. Whether an action can be taken back is the main thing people need before an agent acts on their behalf (G16).
- **"The agent is asking before it acts" eyebrow** makes clear the pause comes from the agent, not from an ordinary app confirmation.
- **Demo amounts use a different currency per locale** (USD, IDR, SAR) to check `Intl` formatting and `<bdi>` with Latin and Arabic digits; it is demo data only.
- **Arabic wording:** «الوكيل» for agent and «الوجهة» for "Where". Both marked for review.
