# ActionTimeline

Shows the agent's progress while it runs: one entry per step with its live status (not started, in progress, done, failed, skipped), a "steps done" count, and the step details. Status changes are announced to screen readers. The person can stop the agent while a step is running and retry a step that failed.

```tsx
import { ActionTimeline } from "agent-transparency-kit";

<ActionTimeline
  goal="Pay this month's electricity bill"
  steps={[
    { id: "find-bill", title: "Find the latest bill in your email", status: "done", risk: "low", reversible: true },
    { id: "pay", title: "Pay the bill from your main account", detail: "Example Power Co. · customer no. 0000-0000", status: "running", risk: "high", reversible: false },
  ]}
  onStop={() => agent.stop()}
  onRetry={(id) => agent.retry(id)}
/>
```

## Props

| Prop           | Type                       | Notes                                                                       |
| -------------- | -------------------------- | --------------------------------------------------------------------------- |
| `goal`         | `string`                   | Required, localized. What the agent is doing.                               |
| `steps`        | `AgentStep[]`              | Required. In run order. An empty array shows a "not started yet" message.   |
| `onRetry`      | `(stepId: string) => void` | Shows a "Try again" button on every `failed` step.                          |
| `onStop`       | `() => void`               | Shows a "Stop the agent" button while a step is `running`.                  |
| `headingLevel` | `2 \| 3 \| 4`              | Level of the goal heading; step titles sit one level below. Defaults to 2.  |

`AgentStep` comes from `src/types.ts`. Status labels come from `stepStatus.*` (shared with `AgentPlan`), the rest from `actionTimeline.*` in `src/i18n/*.json`.

## Design notes

- **Announcements.** A visually hidden `role="status"` (`aria-live="polite"`) region reads one sentence per changed step: "Step 3 of 4, Pay the bill from your main account: Done". A failed step goes to a separate `role="alert"` region instead. Both regions are always in the DOM, so screen readers are listening before the first change. The first render announces nothing; when every step has finished, "The agent has finished all steps." is added.
- Status is shown as **text plus icon**: the marker icon on the line and the status word under the title. The failure note adds the octagon icon used for high risk. None of these icons is directional, so none flips in RTL.
- The progress count is **label + count** ("Steps done: 2 of 4"), so no plural rules are needed. The bar under it is decorative (`aria-hidden`) and fills from the start edge in RTL too.
- Steps are an ordered list with `role="list"`; the running step has `aria-current="step"`. "Try again" carries the step title in visually hidden text, so each button has a unique name.
- Motion: colour and bar-width transitions use the `--atk-duration-*` tokens, which drop to 0ms with reduced motion. There is no spinner or looping animation.

## Human-AI guidelines (Amershi et al., CHI 2019)

- **G1, Make clear what the system can do**: every step stays visible, not only the current one.
- **G9, Support efficient correction**: retry just the step that failed.
- **G11, Make clear why the system did what it did**: status and details per step show what the agent has done so far and where it stopped.
- **G17, Provide global controls**: the person can stop the agent at any point while it runs.

## Screenshots

| EN | ID | AR (RTL) |
| -- | -- | -------- |
| _todo_ | _todo_ | _todo_ |

Take them from the Storybook stories `Default`, `Indonesian` and `Arabic (RTL)`.
