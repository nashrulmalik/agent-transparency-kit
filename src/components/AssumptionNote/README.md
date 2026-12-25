# AssumptionNote

Lists what the agent assumed while working, and why, so the person can confirm or correct it. The agent keeps going with a visible guess instead of guessing silently.

```tsx
import { AssumptionNote } from "agent-transparency-kit";

<AssumptionNote
  assumptions={[
    {
      id: "office",
      text: "You meant the Jakarta office.",
      reason: "Your last three bills were for this office.",
      options: ["Bandung office", "Surabaya office"],
    },
  ]}
  onConfirm={(id) => agent.confirm(id)}
  onCorrect={(id, answer) => agent.correct(id, answer)}
/>
```

Keep it mounted with an empty list when there are no assumptions, so new ones are announced. After `onConfirm` or `onCorrect`, the parent updates `status` (and `correction`); the component doesn't change them itself.

## Props

| Prop           | Type                                   | Notes                                                                              |
| -------------- | -------------------------------------- | ---------------------------------------------------------------------------------- |
| `assumptions`  | `Assumption[]`                         | Required. Empty shows nothing.                                                     |
| `onCorrect`    | `(id: string, answer: string) => void` | Shows a Change button. `answer` is one of the `options`, or the person's own words. |
| `onConfirm`    | `(id: string) => void`                 | Shows "That's right" on open assumptions.                                          |
| `headingLevel` | `2 \| 3 \| 4`                          | Defaults to 2.                                                                     |

### `Assumption`

| Field        | Type                                   | Notes                                                                   |
| ------------ | -------------------------------------- | ----------------------------------------------------------------------- |
| `id`         | `string`                               | Required.                                                               |
| `text`       | `string`                               | Required, localized. A full sentence.                                   |
| `reason`     | `string`                               | Optional, localized. Why the agent assumed it.                          |
| `options`    | `string[]`                             | Optional, localized. "Something else" is always added. Without options, the form is one text field. |
| `status`     | `"open" \| "confirmed" \| "corrected"` | Defaults to `"open"`.                                                   |
| `correction` | `string`                               | What the person said instead.                                           |

Leave out both callbacks for a read-only list. Strings come from `assumptionNote.*` in `src/i18n/*.json`.

## Design notes

- **Status as text plus icon** (question mark, check, pencil), never color alone.
- **Nothing is preselected** in the form; saving without an answer shows an error and moves focus to the field.
- **Focus.** Change moves focus into the form; saving, cancelling and confirming move it back to Change.
- **Announcement.** An always-mounted `role="status"` region reads new assumptions, confirmations and corrections, not what is on screen at first render.
- **Mixed direction.** Localized text sits in `<bdi>` with the locale's direction. The person's own answer detects its direction, both in the field and when shown. The question mark flips in RTL; the check and pencil do not.

## Human-AI guidelines (Amershi et al., CHI 2019)

- **G9, Support efficient correction**: correct one assumption in place, without starting over.
- **G10, Scope services when in doubt**: the agent shows where it was unsure and offers alternatives.
- **G11, Make clear why the system did what it did**: each assumption can carry its reason.

## Screenshots

English, Indonesian and Arabic (RTL), side by side:

![AssumptionNote with two assumptions the agent made about a bill, shown in English, Bahasa Indonesia and Arabic (right-to-left)](../../../docs/screenshots/AssumptionNote.png)
