# Agent Transparency Kit

UI components that help people understand, check and correct what an AI agent is doing, with first-class support for **English, Bahasa Indonesia and Arabic (RTL)**.

Most agent interfaces are designed in English first. This kit explores what an agent's plan, actions, risks and mistakes should look like for users in the Global South, where interfaces are often used in a second language or in a right-to-left script.

> Status: work in progress. This is a design and engineering exploration, not a user-tested product. No user studies have been run yet. All eight components and an end-to-end demo are built.

## Components

| Component | What it shows | Guideline* |
|---|---|---|
| `AgentPlan` | The steps the agent intends to take, before it starts; the user can approve, edit or remove steps | G1, G9 |
| `ActionTimeline` | Live progress per step: pending, running, done, failed, skipped (announced to screen readers) | G1, G11 |
| `ConfirmAction` | A gate before risky or irreversible actions: what will happen, where, whether it can be undone | G10, G16 |
| `RiskBadge` | Low / medium / high risk, shown with text and icon, never color alone | G16 |
| `ActionReceipt` | After the task: what was done, what changed, links, and how to undo | G9, G11, G16 |
| `UndoBar` | A time-limited undo for the last reversible action, right after it happens | G8, G9 |
| `AssumptionNote` | Assumptions the agent made ("You meant the Jakarta office") and why, so users can confirm or correct them | G9, G10, G11 |
| `HandoffPrompt` | The agent stops and asks the person to decide, sign in or check something it can't | G10, G11 |

\* Mapped to Amershi et al., "Guidelines for Human-AI Interaction" (CHI 2019). See `DESIGN_RATIONALE.md`.

### `ConfirmAction` in English, Indonesian and Arabic

![ConfirmAction dialog for paying the electricity bill, shown in English, Bahasa Indonesia and Arabic (right-to-left), side by side](docs/screenshots/ConfirmAction.png)

### `AgentPlan` in English, Indonesian and Arabic

![AgentPlan with four bill-payment steps of low, medium and high risk, shown in English, Bahasa Indonesia and Arabic (right-to-left), side by side](docs/screenshots/AgentPlan.png)

Screenshots of every component are in [`docs/screenshots/`](docs/screenshots/). Regenerate them with `pnpm screenshots`.

## Principles

1. **Show the plan before the action.** People can only trust what they can see coming.
2. **Risk in words, not only color.** Every risk level has a text label and an icon.
3. **Undo is a feature, not an apology.** Every reversible action offers undo; irreversible ones say so.
4. **Language is not a translation layer.** Layouts use logical CSS properties, so RTL works by design; copy is written per language, not machine-translated.
5. **Accessible by default.** Keyboard operable, ARIA live regions for progress, respects reduced motion, WCAG 2.2 AA contrast.

## Demo

An agent pays an electricity bill on the user's behalf (dummy data only). It shows its plan, stops to ask which of two bills to pay, lists what it assumed, asks before paying, and ends with a receipt and undo. The person can turn the plan down or stop the agent along the way. The same flow runs in English, Indonesian and Arabic, and uses all eight components.

Try it in the [Storybook](https://nashrulmalik.github.io/agent-transparency-kit/?path=/story/demo-bill-payment--default), or run `pnpm dev`. The agent is pretend: the steps are timers, and nothing leaves the page.

## Stack

React + TypeScript, Tailwind CSS v4, design tokens as CSS custom properties, Storybook for the component gallery, pnpm as package manager, Playwright + axe-core for accessibility checks, deployed to GitHub Pages.

## Repository structure

```
agent-transparency-kit/
├── README.md
├── DESIGN_RATIONALE.md      # why each component looks and behaves the way it does, with references
├── AGENTS.md                # conventions for AI coding agents working in this repo
├── src/
│   ├── tokens/tokens.css    # color, type, spacing, radius, motion; light/dark
│   ├── i18n/                # en.json, id.json, ar.json + useLocale() hook (sets dir="rtl")
│   ├── components/
│   │   ├── AgentPlan/       # AgentPlan.tsx, AgentPlan.stories.tsx, README.md
│   │   ├── ActionTimeline/
│   │   ├── ConfirmAction/
│   │   ├── RiskBadge/
│   │   ├── ActionReceipt/
│   │   ├── UndoBar/
│   │   ├── AssumptionNote/
│   │   └── HandoffPrompt/
│   └── demo/                # BillPaymentFlow.tsx: all eight components in one flow
├── tests/a11y.spec.ts       # axe-core on every story, in all three locales
└── docs/screenshots/        # EN / ID / AR side by side
```

## References

- Amershi, S. et al. (2019). Guidelines for Human-AI Interaction. CHI 2019.
- Horvitz, E. (1999). Principles of Mixed-Initiative User Interfaces. CHI 1999.
- Liao, Q. V., Gruen, D., Miller, S. (2020). Questioning the AI: Informing Design Practices for Explainable AI User Experiences. CHI 2020.
- Google PAIR. People + AI Guidebook.

## Author

Muhammad Nashrul Malik, product designer · [nashrulmalik.com](https://nashrulmalik.com)