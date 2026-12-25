# HandoffPrompt

Shown when the agent has stopped because it needs the person: to decide between options, to sign in somewhere, or to check something the agent can't. For approving an action the agent is about to take, use `ConfirmAction`.

```tsx
import { HandoffPrompt } from "agent-transparency-kit";

<HandoffPrompt
  request={{
    kind: "decide",
    id: "which-bill",
    title: "Which bill should be paid?",
    reason: "There are two unpaid bills, and your request mentions only one.",
    soFar: "found both bills in your email. Nothing has been paid.",
    options: [
      { id: "december", label: "The December bill", description: "$50, due 20 December" },
      { id: "november", label: "The November bill", description: "$45, overdue since 20 November" },
    ],
  }}
  onRespond={(id, response) => agent.resume(id, response)}
  onStop={() => agent.stop()}
/>
```

Keep it mounted and pass `request={null}` while the agent is working, so a new request is announced. The agent must really be paused while a request is open.

## Props

| Prop           | Type                                              | Notes                                                                     |
| -------------- | ------------------------------------------------- | ------------------------------------------------------------------------- |
| `request`      | `HandoffRequest \| null`                          | Required. What the agent is waiting for.                                  |
| `onRespond`    | `(id: string, response: HandoffResponse) => void` | Required. Called at most once per request `id`.                           |
| `onStop`       | `(id: string) => void`                            | Shows "Stop the task".                                                    |
| `headingLevel` | `2 \| 3 \| 4`                                     | Defaults to 2.                                                            |

### `HandoffRequest`

Every request has `id`, `title`, and optionally `reason` and `soFar` (all localized), plus:

| `kind`      | Extra fields                                   | Response                                    |
| ----------- | ---------------------------------------------- | ------------------------------------------- |
| `"decide"`  | `options: { id, label, description? }[]`       | `{ kind: "decide", optionId }`              |
| `"signIn"`  | `service: string`, `href: string` (absolute)   | `{ kind: "signIn" }`                        |
| `"confirm"` | none                                           | `{ kind: "confirm", confirmed: boolean }`   |

`{ kind: "signIn" }` only means the person says they have signed in; check it before going on. If it didn't work, pass a request with a new `id` and a `reason` that says so.

Strings come from `handoffPrompt.*` in `src/i18n/*.json`.

## Design notes

- **Never asks for a password.** Signing in happens on the service's own page, in a new tab.
- **The address is visible.** The host is read from the link itself. Links that are not `http` or `https` are not opened, and the prompt says so. This does not verify the address: check it against the services your app knows.
- **Neutral choices.** No option is preselected; Yes and No carry the same weight.
- **Announcement.** An always-mounted `role="status"` region reads a new request and that an answer was sent, not a request already on screen at first render.
- **Focus.** The prompt never takes focus when it appears. After answering, focus stays at its place on the page.
- **Mixed direction.** Localized text sits in `<bdi>` with the locale's direction, the service name in its own, the address always left to right. The "opens elsewhere" arrow flips in RTL; the hand does not.

## Human-AI guidelines (Amershi et al., CHI 2019)

- **G10, Scope services when in doubt**: the agent asks instead of guessing when a guess would matter.
- **G11, Make clear why the system did what it did**: it says why it stopped and what is already done.

## Screenshots

English, Indonesian and Arabic (RTL), side by side:

![HandoffPrompt asking which of two electricity bills to pay, shown in English, Bahasa Indonesia and Arabic (right-to-left)](../../../docs/screenshots/HandoffPrompt.png)
