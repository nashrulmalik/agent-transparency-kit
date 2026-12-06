# ConfirmAction

A gate the agent stops at before a risky or irreversible action. It says what will happen, where, how much, how risky it is and whether it can be undone, then lets the person continue or cancel.

```tsx
import { ConfirmAction } from "agent-transparency-kit";

<ConfirmAction
  open={open}
  title="Pay the electricity bill"
  description="The agent will pay this month's bill from your main account."
  target="Example Power Co. · customer no. 0000-0000"
  amount={{ value: 500000, currency: "IDR" }}
  risk="high"
  reversible={false}
  confirmLabel="Pay now"
  onConfirm={() => { setOpen(false); agent.continue(); }}
  onCancel={() => setOpen(false)}
/>
```

## Props

| Prop           | Type                                  | Notes                                                                             |
| -------------- | ------------------------------------- | --------------------------------------------------------------------------------- |
| `open`         | `boolean`                             | Required. Controlled: close it yourself in `onConfirm` / `onCancel`.              |
| `title`        | `string`                              | Required, localized. The action in a few words.                                   |
| `description`  | `string`                              | What will happen. Also the dialog's accessible description.                      |
| `target`       | `string`                              | Where it lands: account, recipient, system.                                       |
| `amount`       | `{ value: number; currency: string }` | Formatted with `Intl.NumberFormat` in the active locale.                          |
| `risk`         | `"low" \| "medium" \| "high"`         | Required. Shown with `RiskBadge`; `high` also styles the confirm button as danger. |
| `reversible`   | `boolean`                             | Required. `false` adds a lock icon and a "can't be undone" warning.               |
| `undoHint`     | `string`                              | How to undo, shown only when `reversible` is true.                                |
| `confirmLabel` | `string`                              | A specific verb ("Pay now"). Defaults to "Continue".                              |
| `onConfirm`    | `() => void`                          | Required.                                                                         |
| `onCancel`     | `() => void`                          | Required. Called on Cancel, `Esc` and any other dismissal.                        |

Fixed labels (Cancel, Continue, row headings, the warning) come from `confirmAction.*` in `src/i18n/*.json`.

## Design notes

- Native `<dialog>` opened with `showModal()`: the page behind becomes inert, so focus stays inside, and `Esc` cancels. Focus goes back to whatever opened it.
- Focus always starts on **Cancel**, so a stray Enter never confirms.
- For high risk, the confirm button is filled with the high-risk color and carries the action's own verb, so the person sees what they are committing to; Cancel stays an outlined, secondary button.
- Reversibility is text plus icon (undo arrow or lock), never color alone. The undo arrow mirrors in RTL; the lock and warning icons do not.
- Title, description, target, amount and button label sit in `<bdi>`, so English names and numbers inside Arabic text keep their order. Text props take the locale's direction; wrap English names inside Arabic strings with `ltr()` from `src/i18n/bidi.ts` so punctuation next to them stays in place.

## Human-AI guidelines (Amershi et al., CHI 2019)

- **G10, Scope services when in doubt**: the agent stops and asks instead of acting on its own when the stakes are high.
- **G16, Convey the consequences of user actions**: the dialog states what will happen, the amount, the risk level and whether it can be undone, before the person approves.
- **G9, Support efficient correction**: Cancel is always one key away (`Esc`) and focused first.

## Screenshots

| EN | ID | AR (RTL) |
| -- | -- | -------- |
| _todo_ | _todo_ | _todo_ |

Take them from the Storybook stories `High Risk Irreversible`, `Indonesian` and `Arabic (RTL)`.
