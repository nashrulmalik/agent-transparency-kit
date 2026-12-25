# Design rationale

Design decisions and the reasons behind them. Conventions live in `AGENTS.md`.

## Approach

Each component answers one question a person has while an AI agent acts for them: *What will it do? Is it risky? Can I undo it? What happened?* Decisions are grounded in the Guidelines for Human-AI Interaction (Amershi et al., CHI 2019) and mixed-initiative design principles (Horvitz, 1999), and are designed English-, Indonesian- and Arabic-first rather than translated afterwards.

## Tokens and Tailwind

- **Tailwind's type scale, fonts and leading are mapped to `--atk-*` tokens** in `src/index.css` (`text-sm` → `--atk-text-sm`, and so on), not only colors and radius. Otherwise `text-sm` would quietly use Tailwind's own values and drift from the tokens. Tailwind's spacing scale (`0.25rem` steps) already matches the 4px spacing tokens, so it is left as is.
- **RTL uses Tailwind's built-in `rtl:` variant**, which follows the `dir` attribute that `useLocale` sets on `<html>`.

## i18n

- **No i18n library.** `useLocale` is a small context plus a lookup over the JSON catalogs. The kit needs three locales and simple `{name}` interpolation; `Intl` covers numbers and dates.
- **Catalog keys are type-checked.** `id.json` and `ar.json` are typed as the shape of `en.json`, so a missing key fails `pnpm build`, and `t()` only accepts keys that exist.
- **`_review` notes** sit next to the Arabic strings they refer to and are ignored by `t()`.
- **Localized text takes the locale's direction; numbers and codes detect their own.** Text props (goal, step titles and details, description, target, undo hint, change values, link and button labels) are documented as already localized, so their `<bdi>` gets `dir` from `useLocale`. With plain `<bdi>` the browser guesses the direction from the first strong letter, so an Arabic line starting with a brand name ("Example Power Co. · رقم العميل 0000-0000") was laid out left to right. Formatted amounts, dates and references keep auto direction.
- **Latin runs inside RTL strings are isolated in the data.** A period or separator next to an English name takes the surrounding direction, so "Example Power Co." showed as ".Example Power Co" in Arabic. A component can't know where a name ends inside a string, so the caller wraps it in Unicode isolates (LRI … PDI, the plain-text `<bdi>`); `ltr()` in `src/i18n/bidi.ts` does this, and the Arabic demo data uses it.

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

## AgentPlan

- **Status, risk and reversibility on every step, as text plus icon.** Before approving, people need to see not only what the agent will do but which steps are risky and which can't be taken back (G2, G16). Status icons (dashed circle, clock, check, cross, minus) are not directional; "skipped" uses a minus rather than a skip-forward arrow so nothing has to flip in RTL.
- **Summary as label + count** ("High risk 1", "Can't be undone 2") rather than a sentence. Arabic has six plural forms and the kit has no plural helper; a label and a number reads correctly in all three languages without one.
- **Edit is per step and only on `pending` steps** (G9): correcting one step is cheaper than rejecting the plan. Steps that have run can't be edited, so the button is not shown rather than disabled.
- **Approve and Cancel only while nothing has started** (all steps `pending` or `skipped`). After that, the plan is a record of progress; stopping a running agent is a different action and belongs with `ActionTimeline`.
- **Approve is the filled button.** Unlike `ConfirmAction`, approving a plan is the expected path and does not itself run an irreversible step; high-risk steps are still meant to pass through `ConfirmAction` when the agent reaches them.
- **No live region.** Status changes are announced by `ActionTimeline`; announcing them here too would read every change twice on a page that shows both.
- **Ordered list with `role="list"` and an `aria-hidden` visible number.** The list gives screen readers the position; `role="list"` keeps it a list in Safari, which drops list semantics with `list-style: none`. The running step gets `aria-current="step"`.
- **Status tokens mapped to Tailwind** (`--color-status-running`, `--color-status-running-bg`, `--color-status-done`) in `src/index.css`. The `--atk-status-*` tokens already existed with checked contrast; failed reuses the high-risk pair, pending and skipped use muted text.
- **Arabic wording:** status labels agree with «خطوة» (feminine), «اعتماد الخطة» for "Approve plan". Marked for review.

## ActionTimeline

- **Two hidden live regions, always mounted.** `role="status"` (polite) for steps that start, finish or are skipped; `role="alert"` for failures, which interrupt. A region that is inserted at the moment it gets text is often not read, so both are rendered from the start and only their text changes.
- **One sentence per changed step, with its position** ("Step 3 of 4, …: Done"), built from the previous and new statuses. Several changes in one update (one step done, the next running) are read together rather than as separate, competing announcements. Steps that newly appear in the list are not announced, and neither is the first render: what is already on screen is not news.
- **Announcements are derived while rendering**, by keeping the last-heard statuses in state and comparing ("adjust state when a prop changes"), not in an effect. No extra render pass, and no flash of stale text.
- **Stop is shown only while a step is running; Retry only on failed steps.** Stopping a running agent was left out of `AgentPlan` on purpose and lives here. The component reports the intent (`onStop`, `onRetry`); the parent decides what happens to the remaining steps (the stories mark them skipped).
- **Stop is an outlined button, not a danger fill.** Stopping is the safe action; it should be easy to find, but it does not commit the agent to anything.
- **Progress as label + count plus a decorative bar.** Same reason as `AgentPlan`'s summary: no plural forms needed in Arabic or Indonesian. The bar is `aria-hidden` because the sentence already says the same thing.
- **No spinner.** A looping animation can't be tied to the `--atk-duration-*` tokens without stopping it completely under reduced motion; the clock icon and "In progress" label carry the running state instead.
- **Shared status visuals.** The status icons moved to `src/components/shared/stepStatus.tsx` and the status labels to a top-level `stepStatus.*` catalog key, used by both `AgentPlan` and `ActionTimeline`, so a step reads the same in the plan and in the timeline.
- **Arabic wording:** «تقدّم الوكيل» (the agent's progress) as the eyebrow rather than a literal "What the agent is doing"; «إيقاف الوكيل» for Stop. Marked for review.

## ActionReceipt

- **Outcome derived from the steps, not passed in.** Any failed step means "Finished with problems", any other unfinished step "Stopped before the end", otherwise "Completed". The receipt can't claim success that the steps don't show.
- **Undo is always answered, one way or the other.** With `onUndo`, an Undo button with the deadline and how it works; without it, a lock note "This can't be undone" plus what to do instead (e.g. contact the provider). Silence about undo would leave people guessing at the moment it matters most.
- **"Nothing to undo" is a third answer.** A task stopped before it changed anything is not irreversible, and "This can't be undone" would suggest that something happened. The component only assumes this when no step ran; a failed step may have changed something, so otherwise the parent says so with `nothingToUndo`. The per-step "Can be undone" labels are hidden then, because they would contradict it.
- **Whether undo is possible is the parent's call.** It depends on the provider and on time, not just on each step's `reversible` flag, so the component only shows each done step's reversibility as information and takes `onUndo` as the switch.
- **Undo is outlined, not filled.** It is a correction rather than a commitment, the same weight as Stop in `ActionTimeline`. A parent that wants a confirmation puts `ConfirmAction` in front of it.
- **Announce only the change to undone.** A receipt that appears is already on screen; reading it out would repeat it. The `role="status"` region is always mounted and gets text only when `undone` turns true, derived while rendering like `ActionTimeline`.
- **The undo deadline is split out of the sentence** ("You can undo this until {time}.") so the date sits in its own `<time><bdi>`. Without vars `t()` leaves `{time}` in place, so the catalog keeps a whole sentence per language and word order stays free.
- **Outcome labels don't reuse step status words.** In Indonesian "Selesai" is already the "Done" step status, so the outcome is "Tugas selesai"; a receipt-level label should not read like one more step.
- **Guidelines:** mapped to G9, G11 and G16. The kit README used to list G18; G18 ("Notify users about changes") is about the AI's capabilities changing, so it is left out here.
- **Arabic wording:** «إيصال» for receipt, outcome labels agree with «المهمة» (feminine). Marked for review.

## UndoBar

- **A shortcut, not the only way back.** The bar goes away; the lasting undo lives in `ActionReceipt`. People who read slowly, use a screen reader or look away for a moment must not lose the chance to undo, so an app should offer both, or pass `durationMs={null}`.
- **The clock stops while the person is using the bar** (pointer over it, or keyboard focus inside) and while the tab is hidden. This reduces the time pressure but does not by itself meet WCAG 2.2.1 (Timing Adjustable), which is why the lasting undo matters.
- **Only `:focus-visible` pauses.** A mouse click also moves focus, and would otherwise hold the bar open until the next click elsewhere.
- **The clock also stops once Undo is pressed**, so a slow undo can't time out halfway. "This was undone" appears only when the parent sets `undone`; the component never claims success itself.
- **Time left as text, no shrinking bar.** A looping or shrinking animation can't use the `--atk-duration-*` tokens and disappears under reduced motion. `Intl.NumberFormat` with `unit: "second"` picks the right form in each language, so no plural rules are needed.
- **Never takes focus when it appears.** It is announced through an always-mounted `role="status"` region with what happened and that it can be undone. The countdown is outside that region, so it is not read out every second.
- **Focus is not lost.** After a keyboard undo, focus moves to Dismiss because the Undo button is gone; dismissing returns focus to where the person came from.
- **Undo is outlined**, the same weight as in `ActionReceipt`.
- **Guidelines:** mapped to G9 (efficient correction) and G8 (easy to dismiss or ignore). The kit README used to list G17; G17 ("Provide global controls") is about settings for the whole system, so it is left out here.
- **Arabic wording:** «تراجع» as in the receipt. Marked for review.

## AssumptionNote

- **Assumptions are shown, not asked up front.** Stopping for every small doubt makes an agent tiring; guessing silently makes it untrustworthy. The agent goes ahead with a visible guess the person can correct. A doubt that should stop the work belongs in `ConfirmAction` or `HandoffPrompt`.
- **Each assumption can say why** ("Your last three bills were for this office"). The reason lets people judge the guess instead of only accepting or rejecting it.
- **No confidence score.** A percentage looks precise, but the component can't know whether it is calibrated. "Not confirmed yet" says plainly that this is a guess.
- **Correct in place.** The form opens under the assumption, with likely alternatives first and always "Something else": the agent's list can be as wrong as its guess.
- **Nothing is preselected,** so saving without choosing shows an error instead of recording an answer the person did not give.
- **Confirming is optional.** An assumption left alone stays "Not confirmed yet"; the component never treats silence as consent.
- **The original stays visible, struck through, next to the correction,** and Change stays available. The parent decides what the agent redoes.
- **Validation messages come from the catalog,** not the browser, whose messages follow the browser language rather than the app's.
- **Focus:** opening the form moves focus to its first field; saving, cancelling and confirming move it to Change, the control that remains.
- **Announce changes only:** new assumptions, confirmations and corrections, through one always-mounted `role="status"` region.
- **The question-mark icon flips in RTL,** because Arabic writes it mirrored (؟).
- **Guidelines:** mapped to G9 (efficient correction), G10 (disambiguate when in doubt) and G11 (why). The kit README used to list G2; G2 is about how well the system performs overall, so it is left out here.
- **Arabic wording:** «افتراض» for assumption. Marked for review.

## HandoffPrompt

- **Different from `ConfirmAction`.** `ConfirmAction` is a gate before something the agent is able to do. `HandoffPrompt` is for what the agent can't or shouldn't do itself: choose between equals, sign in, or check something in the real world. It is not a dialog, because the person may need to look elsewhere on the page, or in another tab, to answer.
- **Says why it stopped and what is already done.** Someone who comes back later needs both to pick up the thread, and "nothing has been paid" is often the first thing they want to know.
- **No password field, ever.** Signing in happens on the service's own page. A prompt written by an agent that asks for a password is exactly what a phishing page looks like, and people should not learn to trust one.
- **The sign-in address is shown, not only the service name.** Both come from the agent, which may have been misled by a page or an email it read. The host is taken from the real link with the URL parser, so the text can't differ from where the link goes, and look-alike letters show up in their `xn--` form. Only `http` and `https` links open. This helps people notice a wrong address; it does not prove that an address is right.
- **Yes and No look the same,** and no option is preselected. The agent is asking because it doesn't know; the design should not hint at an answer.
- **Stop the task is always separate from the answers,** so ending the task is never mistaken for one of them.
- **One answer per request.** The controls go away once an answer is sent. To ask again, the parent passes a new `id`, with a `reason` that says what went wrong.
- **Polite announcement, no focus change.** The agent is waiting, so nothing is lost if the person finishes their sentence first. After answering, focus stays at the prompt's place instead of jumping to the top of the page.
- **Guidelines:** mapped to G10 (ask when in doubt) and G11 (why it stopped).
- **Arabic wording:** «توقف الوكيل ويحتاج إليك» for the eyebrow. Marked for review.

## Bill-payment demo

- **One active request at a time.** The plan, the question, the review and the receipt each take the top of the page in turn, with the timeline below, so it is always clear whether the agent or the person has the next move.
- **Assumptions are checked before the confirmation, with no time pressure.** `ConfirmAction` is modal, so an assumption could not be corrected behind it. The agent waits at "The payment is ready" until the person asks to review it.
- **What the person corrects shows up in what follows:** the account in the confirmation and the receipt, the folder in the undo bar. Otherwise correcting would look like it did nothing.
- **A failed payment goes back to the review.** Trying again is a new payment, so it gets its own confirmation.
- **Stop is not offered while a payment is on its way.** The agent could not keep that promise. Cancelling the payment is offered on the receipt instead.
- **Two kinds of undo.** `UndoBar` takes back the last small step (saving the receipt); the receipt takes back the payment, for as long as the provider allows.
- **Focus stays in the demo.** Each phase replaces the button that was just pressed, so focus moves to the demo's container instead of the top of the page.

## Limitations and next steps

- **Not yet evaluated with users.** These are design hypotheses, informed by published guidelines, not findings.
- **Arabic copy is not yet reviewed by a native speaker**; strings marked `_review` are provisional.
- **Planned evaluation:** a task-based study with Indonesian- and Arabic-speaking participants comparing an agent flow with and without these components, measuring whether people can predict what the agent will do, notice high-risk and irreversible steps, and recover from mistakes.

## References

- Amershi, S. et al. (2019). Guidelines for Human-AI Interaction. *CHI 2019*.
- Horvitz, E. (1999). Principles of Mixed-Initiative User Interfaces. *CHI 1999*.
- Liao, Q. V., Gruen, D., Miller, S. (2020). Questioning the AI: Informing Design Practices for Explainable AI User Experiences. *CHI 2020*.