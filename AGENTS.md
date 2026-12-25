# AGENTS.md

Instructions for AI coding agents (Claude Code and others) working in this repository. Read this file and `README.md` before making changes.

## What this project is

A small React component kit that makes an AI agent's plan, actions, risks and mistakes visible and correctable, in **English (`en`), Bahasa Indonesia (`id`) and Arabic (`ar`, right-to-left)**. It is a design and engineering exploration for an HCI portfolio. It has not been tested with users; never write copy, docs or commit messages that claim otherwise.

## Stack

- React 19 + TypeScript (strict), Vite
- Tailwind CSS v4 via `@tailwindcss/vite`
- Storybook for the component gallery
- Playwright + `@axe-core/playwright` for accessibility tests
- Runtime: Node.js 24 LTS (see `.nvmrc`). Package manager: **pnpm** (`pnpm-lock.yaml` is committed; do not add `package-lock.json` or `bun.lock`). Node was installed with `pnpm runtime`, so npm/npx are not available: use `pnpm exec` and `pnpm dlx`.

Commands:

```
pnpm install          # install dependencies
pnpm dev              # demo app
pnpm storybook        # component gallery
pnpm build            # type-check + production build
pnpm test:a11y        # axe-core over every story in en, id and ar
```

## Folder layout

```
src/tokens/tokens.css        # the only place colors, type, spacing, radius, motion are defined
src/i18n/{en,id,ar}.json     # all user-facing strings
src/i18n/useLocale.ts        # returns { locale, dir, t } and sets <html lang dir>
src/components/<Name>/       # <Name>.tsx, <Name>.stories.tsx, README.md, index.ts
src/demo/BillPaymentFlow.tsx # end-to-end demo with dummy data (agent text in billPaymentCopy.ts)
tests/a11y.spec.ts
```

One component per folder. Export it from `src/components/index.ts`.

## Design tokens

- Use only the `--atk-*` custom properties from `src/tokens/tokens.css`. **No raw hex, px font sizes or ad-hoc shadows in components.**
- Tailwind is wired to the tokens in `src/index.css`:

```css
@import "tailwindcss";
@import "./tokens/tokens.css";

@theme inline {
  --color-bg: var(--atk-bg);
  --color-surface: var(--atk-surface);
  --color-surface-subtle: var(--atk-surface-subtle);
  --color-text: var(--atk-text);
  --color-muted: var(--atk-text-muted);
  --color-border: var(--atk-border);
  --color-border-strong: var(--atk-border-strong);
  --color-accent: var(--atk-accent);
  --color-on-accent: var(--atk-on-accent);
  --color-risk-low: var(--atk-risk-low-fg);
  --color-risk-low-bg: var(--atk-risk-low-bg);
  --color-risk-medium: var(--atk-risk-medium-fg);
  --color-risk-medium-bg: var(--atk-risk-medium-bg);
  --color-risk-high: var(--atk-risk-high-fg);
  --color-risk-high-bg: var(--atk-risk-high-bg);
  --radius-sm: var(--atk-radius-sm);
  --radius-md: var(--atk-radius-md);
  --radius-lg: var(--atk-radius-lg);
}
```

- If a token is missing, add it to `tokens.css` (light and dark) and check contrast before using it.

## RTL and languages

- Every component must work in `dir="rtl"`. Use **logical properties only**: `ms-*`/`me-*`, `ps-*`/`pe-*`, `start-*`/`end-*`, `text-start`/`text-end`, `border-s`/`border-e`. Never `ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right`.
- Directional icons (arrows, chevrons, "next") flip in RTL with `rtl:-scale-x-100`. Icons that are not directional (check, warning, clock) do not flip.
- Mixed-direction content (English product names, numbers, amounts, code inside Arabic text) goes in `<bdi>` or `dir="auto"`.
- Numbers, dates and currency use `Intl.NumberFormat` / `Intl.DateTimeFormat` with the active locale. Never hard-code formats.
- **No hard-coded user-facing strings in components.** Add keys to all three JSON files in the same change. Keep keys in sync; a missing key is a bug.
- Copy is written per language, not machine-translated word for word. Indonesian uses the polite but plain "Anda" register. Mark any Arabic string you are unsure of with a `"_review"` note in `ar.json` so the author can check it.

## Accessibility (WCAG 2.2 AA)

- Fully keyboard operable, with a visible focus ring: `outline: var(--atk-focus-width) solid var(--atk-focus-ring)`.
- Touch targets are at least `var(--atk-target-min)` (44px).
- Risk and status are never conveyed by color alone: always a text label plus an icon.
- `ActionTimeline` announces step changes through an `aria-live="polite"` region; failures use `role="alert"`.
- `ConfirmAction` is a proper dialog: focus moves in, is trapped, `Esc` cancels, focus returns to the trigger. The safe option (Cancel) is never the visually dominant button for high-risk actions, and it is never pre-focused into the destructive one.
- Respect `prefers-reduced-motion`: animate only with the `--atk-duration-*` tokens, which drop to 0ms.
- Every story must pass `pnpm test:a11y` in all three locales.

## Component conventions

- Function components with typed props; export the props type (`export type AgentPlanProps`).
- Components are presentational: they receive state through props and report user intent through callbacks (`onApprove`, `onEditStep`, `onUndo`). No data fetching, no global state.
- Shared step type lives in `src/types.ts`:

```ts
export type StepStatus = "pending" | "running" | "done" | "failed" | "skipped";
export type RiskLevel = "low" | "medium" | "high";
export interface AgentStep {
  id: string;
  title: string;          // already localized
  detail?: string;
  status: StepStatus;
  risk: RiskLevel;
  reversible: boolean;
}
```

- Each component folder has a short `README.md`: purpose, props, the Human-AI guideline(s) it addresses (Amershi et al., CHI 2019), and an EN / ID / AR screenshot.
- Each component has stories for: default, every status/risk variant, long text, `id` locale, `ar` locale (RTL), and dark theme.

## Demo data

Use dummy data only (fake names, fake account numbers like `0000-0000`, round amounts). Never put real personal or payment data in the repo.

## Working style

- Small, focused changes. Run `pnpm build` and `pnpm test:a11y` before declaring a task done.
- Do not add dependencies without saying why; prefer the platform (`Intl`, `<dialog>`, CSS) over libraries.
- Commit messages in English, imperative mood ("Add RiskBadge RTL stories").
- When a design decision is made, record it in `DESIGN_RATIONALE.md` with the reason, so this file stays about conventions and the rationale stays about design.