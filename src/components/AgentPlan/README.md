# AgentPlan

Shows what the agent intends to do, step by step, before and while it runs: each step's status, risk and whether it can be undone, with a count of high-risk and irreversible steps at the top. The person can edit a step that has not started, approve the plan or cancel it.

```tsx
import { AgentPlan } from "agent-transparency-kit";

<AgentPlan
  goal="Pay this month's electricity bill"
  steps={[
    { id: "find-bill", title: "Find the latest bill in your email", status: "done", risk: "low", reversible: true },
    { id: "pay", title: "Pay the bill from your main account", detail: "Example Power Co. · customer no. 0000-0000", status: "pending", risk: "high", reversible: false },
  ]}
  onEditStep={(id) => openStepEditor(id)}
  onApprove={() => agent.run()}
  onReject={() => agent.discardPlan()}
/>
```

## Props

| Prop           | Type                         | Notes                                                                                  |
| -------------- | ---------------------------- | -------------------------------------------------------------------------------------- |
| `goal`         | `string`                     | Required, localized. What the agent is trying to do.                                   |
| `steps`        | `AgentStep[]`                | Required. In run order. An empty array shows a "no plan yet" message.                  |
| `onApprove`    | `() => void`                 | Shows an "Approve plan" button while no step has started (all `pending` or `skipped`). |
| `onReject`     | `() => void`                 | Shows a "Cancel" button, under the same rule. With neither callback the plan is read-only. |
| `onEditStep`   | `(stepId: string) => void`   | Shows an Edit button on every `pending` step.                                          |
| `headingLevel` | `2 \| 3 \| 4`                | Level of the goal heading; step titles sit one level below. Defaults to 2.             |

`AgentStep` comes from `src/types.ts`. Fixed labels (statuses, summary, buttons) come from `agentPlan.*` in `src/i18n/*.json`.

## Design notes

- Each step shows status, risk and reversibility as **text plus icon**, never color alone. Status icons are not directional; the undo arrow mirrors in RTL.
- The summary uses **label + count** ("High risk 1") instead of sentences, so no plural rules are needed in Indonesian or Arabic. Counts and step numbers use `Intl.NumberFormat`.
- Steps are an ordered list; the visible step number is `aria-hidden` because the list already gives the position. The running step has `aria-current="step"`.
- Edit buttons carry the step title in visually hidden text, so each one has a unique accessible name ("Edit Pay the bill from your main account").
- AgentPlan does not announce status changes; that is `ActionTimeline`'s job, so a page showing both does not announce twice.

## Human-AI guidelines (Amershi et al., CHI 2019)

- **G1, Make clear what the system can do**: the plan lists every step before the agent acts.
- **G2, Make clear how well the system can do what it can do**: risk and reversibility per step, plus the summary counts.
- **G9, Support efficient correction**: edit a single step instead of rejecting the whole plan.
- **G16, Convey the consequences of user actions**: before approving, the person sees how many steps are high risk and how many can't be undone.

## Screenshots

| EN | ID | AR (RTL) |
| -- | -- | -------- |
| _todo_ | _todo_ | _todo_ |

Take them from the Storybook stories `Default`, `Indonesian` and `Arabic (RTL)`.
