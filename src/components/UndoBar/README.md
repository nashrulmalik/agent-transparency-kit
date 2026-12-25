# UndoBar

Appears right after the agent has done something reversible, says what happened, and offers undo for a short time. It is a shortcut: keep a lasting undo elsewhere, for example in `ActionReceipt`.

```tsx
import { UndoBar } from "agent-transparency-kit";

<UndoBar
  action={lastAction} // { id: "save-1", message: "The bill was saved to your Finance folder." } or null
  onUndo={(id) => agent.undo(id)}
  undone={wasUndone}
  onClose={() => setLastAction(null)}
/>
```

Keep it mounted and pass `action={null}` when there is nothing to undo, so screen readers are already listening when an action arrives. Where it sits (inline, or fixed at the bottom) is up to the parent; a fixed bar must not cover focused controls.

## Props

| Prop         | Type                                     | Notes                                                                                                        |
| ------------ | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `action`     | `{ id: string; message: string } \| null` | Required. `message` is a full sentence, localized. A new `id` restarts the time and is announced.            |
| `onUndo`     | `(id: string) => void`                   | Required. The person wants to undo. The clock stops until `undone` turns true or `action` changes.           |
| `onClose`    | `(reason: "timeout" \| "dismiss") => void` | Required. The time ran out or the person dismissed the bar. Set `action` to `null`.                       |
| `undone`     | `boolean`                                | The undo succeeded. Hides the Undo button; the change to `true` is announced. Reset it for the next action.  |
| `durationMs` | `number \| null`                         | How long undo is offered. `null` means no limit. Defaults to the `--atk-undo-window` token (8 seconds).      |

If an undo fails, leave `undone` as `false`: the bar stays, and the person can try again or dismiss it.

Strings come from `undoBar.*` in `src/i18n/*.json`.

## Design notes

- **The clock stops** while the pointer is over the bar, while keyboard focus is inside it, and while the tab is hidden.
- **Timing (WCAG 2.2.1).** Pausing helps but is not enough on its own. Offer the same undo in `ActionReceipt`, or pass `durationMs={null}`.
- **Announcement.** An always-mounted `role="status"` region reads the message and that it can be undone, then "This was undone." The countdown is never announced. Nothing is announced if the bar is already open on first render.
- **Focus.** The bar never takes focus when it appears. After a keyboard undo, focus moves to Dismiss; dismissing returns it to where the person came from.
- **Mixed direction.** The message sits in `<bdi>` with the locale's direction, the time left in its own; wrap English names inside Arabic strings with `ltr()` from `src/i18n/bidi.ts`. The undo arrow flips in RTL; the cross does not.

## Human-AI guidelines (Amershi et al., CHI 2019)

- **G9, Support efficient correction**: undo the last action in one step, at the moment it happened.
- **G8, Support efficient dismissal**: the bar can be ignored or dismissed, and never interrupts.

## Screenshots

English, Indonesian and Arabic (RTL), side by side:

![UndoBar after the agent saved a bill, with the time left to undo, shown in English, Bahasa Indonesia and Arabic (right-to-left)](../../../docs/screenshots/UndoBar.png)
