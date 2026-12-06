# ActionReceipt

Shown after the agent has finished a task: how it ended (completed, finished with problems, stopped, undone), what changed, a reference, links to the result, every step with its final status, and whether the task can be undone. If it can, the person can undo it from here; if not, the receipt says so and what to do instead.

```tsx
import { ActionReceipt } from "agent-transparency-kit";

<ActionReceipt
  goal="Pay this month's electricity bill"
  steps={[
    { id: "find-bill", title: "Find the latest bill in your email", status: "done", risk: "low", reversible: true },
    { id: "pay", title: "Pay the bill from your main account", status: "done", risk: "high", reversible: true },
  ]}
  finishedAt={new Date()}
  amount={{ value: 50, currency: "USD" }}
  reference="TRX-0000-0000-0000"
  changes={[{ label: "Paid to", value: "Example Power Co. · customer no. 0000-0000" }]}
  links={[{ label: "View the paid bill", href: "/bills/0000" }]}
  undoUntil={cancelDeadline}
  undoHint="Example Power Co. lets you cancel a payment within 24 hours."
  onUndo={() => agent.undo()}
  undone={wasUndone}
/>
```

## Props

| Prop           | Type                                 | Notes                                                                                   |
| -------------- | ------------------------------------ | --------------------------------------------------------------------------------------- |
| `goal`         | `string`                             | Required, localized. What the agent was asked to do.                                    |
| `steps`        | `AgentStep[]`                        | Required. Final statuses (`done`, `failed`, `skipped`). Empty shows "no steps taken".   |
| `finishedAt`   | `Date`                               | Required. Formatted with `Intl.DateTimeFormat` in the active locale.                    |
| `amount`       | `{ value: number; currency: string }`| Optional. Formatted with `Intl.NumberFormat`.                                           |
| `reference`    | `string`                             | Optional. A transaction or case number, shown as is in monospace.                       |
| `changes`      | `{ label: string; value: string }[]` | Optional, localized. What the task changed.                                             |
| `links`        | `{ label: string; href: string }[]`  | Optional, localized labels. Where to see the result.                                    |
| `onUndo`       | `() => void`                         | Shows an "Undo" button. Leave it out when the task can't be undone.                     |
| `undoUntil`    | `Date`                               | Optional. "You can undo this until …" next to the button.                               |
| `undoHint`     | `string`                             | Optional, localized. How undo works, or what to do instead when it isn't possible.      |
| `undone`       | `boolean`                            | The task was undone. Hides the button; the change to `true` is announced.               |
| `headingLevel` | `2 \| 3 \| 4`                        | Level of the goal heading; section headings sit one level below. Defaults to 2.         |

The outcome is derived from `steps` and `undone`: any `failed` step → "Finished with problems"; any other step not `done` → "Stopped before the end"; otherwise "Completed". Strings come from `actionReceipt.*` and `stepStatus.*` in `src/i18n/*.json`.

## Design notes

- **Outcome as text plus icon** (check, octagon, minus, undo arrow), never color alone. Each done step also says whether it can be undone, with an undo-arrow or lock icon.
- **Undo is always answered.** Either an Undo button (with the deadline and how it works) or a lock note saying it can't be undone, plus `undoHint` for what to do instead. The component never decides whether undo is possible; the parent does, by passing `onUndo` or not.
- **Undo is an outlined button**, like Stop in `ActionTimeline`: it is a correction, not a commitment. Its accessible name includes the goal, so it stays unique on a page with several receipts. The parent may put `ConfirmAction` in front of it.
- **Announcement.** A hidden `role="status"` region, always mounted, reads "This task was undone." only when `undone` changes to `true`. Opening the receipt announces nothing.
- **Mixed direction.** Goal, step text, amounts, dates, references and change values sit in `<bdi>` (text in the locale's direction, amounts, dates and references in their own); wrap English names inside Arabic strings with `ltr()` from `src/i18n/bidi.ts`. The undo deadline sits in its own `<time><bdi>` inside the sentence. The undo arrow flips in RTL; the other icons are not directional.
- Motion: only the outcome badge's colour transitions, with `--atk-duration-*` tokens.

## Human-AI guidelines (Amershi et al., CHI 2019)

- **G11, Make clear why the system did what it did**: every step with its final status and detail, plus what changed.
- **G9, Support efficient correction**: undo the task from the receipt, while the provider allows it.
- **G16, Convey the consequences of user actions**: the receipt says plainly whether the result can be taken back, and until when.

## Screenshots

| EN | ID | AR (RTL) |
| -- | -- | -------- |
| _todo_ | _todo_ | _todo_ |

Take them from the Storybook stories `Default`, `Indonesian` and `Arabic (RTL)`.
