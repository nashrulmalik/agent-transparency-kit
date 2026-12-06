import { useId, useState } from "react";
import { useLocale, type TFunction } from "../../i18n/useLocale";
import type { AgentStep, StepStatus } from "../../types";
import { iconProps, statusIcons } from "../shared/stepStatus";

export interface ActionTimelineProps {
  /** What the agent is doing, in a few words, already localized, e.g. "Pay this month's electricity bill". */
  goal: string;
  /** The steps in run order, with their live status. Titles and details are already localized. */
  steps: AgentStep[];
  /** Ask the agent to run a failed step again. A "Try again" button appears on every failed step. */
  onRetry?: (stepId: string) => void;
  /** Ask the agent to stop. A "Stop the agent" button appears while a step is running. */
  onStop?: () => void;
  /** Heading level of the goal, so the timeline fits the page outline. Defaults to 2. */
  headingLevel?: 2 | 3 | 4;
}

/* The round marker on the line. The icon inside it is decorative; the status is also written next to the title. */
const markerTone: Record<StepStatus, string> = {
  pending: "border-border-strong bg-surface text-muted",
  running: "border-transparent bg-status-running-bg text-status-running",
  done: "border-transparent bg-risk-low-bg text-status-done",
  failed: "border-transparent bg-risk-high-bg text-risk-high",
  skipped: "border-border-strong bg-surface-subtle text-muted",
};

const labelTone: Record<StepStatus, string> = {
  pending: "text-muted",
  running: "text-status-running",
  done: "text-status-done",
  failed: "text-risk-high",
  skipped: "text-muted",
};

const isFinished = (s: StepStatus) => s === "done" || s === "skipped";

interface Announcements {
  /** Read out politely: steps that started, finished or were skipped. */
  polite: string;
  /** Read out at once (role="alert"): steps that failed. */
  alert: string;
}

/**
 * Compares the statuses the person last heard with the new ones and writes one sentence per changed step.
 * Steps that are new in the list are not announced: they have not changed, they have appeared.
 */
function announce(
  before: ReadonlyMap<string, StepStatus>,
  steps: AgentStep[],
  t: TFunction,
  number: Intl.NumberFormat,
): Announcements {
  const polite: string[] = [];
  const alert: string[] = [];
  steps.forEach((step, index) => {
    const previous = before.get(step.id);
    if (previous === undefined || previous === step.status) return;
    const sentence = t("actionTimeline.announce", {
      n: number.format(index + 1),
      total: number.format(steps.length),
      title: step.title,
      status: t(`stepStatus.${step.status}`),
    });
    (step.status === "failed" ? alert : polite).push(sentence);
  });
  if (polite.length > 0 && steps.every((s) => isFinished(s.status))) polite.push(t("actionTimeline.allDone"));
  return { polite: polite.join(" "), alert: alert.join(" ") };
}

const statusMap = (steps: AgentStep[]) => new Map(steps.map((s) => [s.id, s.status]));
const signatureOf = (steps: AgentStep[]) => steps.map((s) => `${s.id}:${s.status}`).join("|");

export function ActionTimeline({ goal, steps, onRetry, onStop, headingLevel = 2 }: ActionTimelineProps) {
  const { locale, dir, t } = useLocale();
  const headingId = useId();
  const Heading = `h${headingLevel}` as const;
  const StepHeading = `h${headingLevel + 1}` as "h3" | "h4" | "h5";
  const number = new Intl.NumberFormat(locale);

  /*
   * Announcements are derived while rendering, from the previous statuses kept in state
   * (React's "adjust state when a prop changes" pattern), so there is no effect and no extra render pass.
   * The first render announces nothing: what is already on screen is not news.
   */
  const signature = signatureOf(steps);
  const [heard, setHeard] = useState(() => ({ signature, statuses: statusMap(steps) }));
  const [messages, setMessages] = useState<Announcements>({ polite: "", alert: "" });
  if (heard.signature !== signature) {
    setMessages(announce(heard.statuses, steps, t, number));
    setHeard({ signature, statuses: statusMap(steps) });
  }

  const done = steps.filter((s) => s.status === "done").length;
  const running = steps.some((s) => s.status === "running");
  const percent = steps.length === 0 ? 0 : Math.round((done / steps.length) * 100);

  const button =
    "inline-flex min-h-(--atk-target-min) min-w-(--atk-target-min) items-center justify-center rounded-md border border-border-strong " +
    "bg-surface px-4 font-medium text-text hover:bg-surface-subtle " +
    "transition-[background-color] duration-(--atk-duration-fast) ease-(--atk-ease)";

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-6 text-start text-text shadow-(--atk-shadow-card)"
    >
      <header className="flex flex-col items-start gap-1">
        <p className="text-sm text-muted">{t("actionTimeline.eyebrow")}</p>
        <Heading id={headingId} className="text-xl font-semibold leading-tight">
          <bdi dir={dir}>{goal}</bdi>
        </Heading>
      </header>

      {/* Always in the DOM, so screen readers are already listening when the text changes. */}
      <div role="status" aria-live="polite" className="sr-only">
        {messages.polite}
      </div>
      <div role="alert" className="sr-only">
        {messages.alert}
      </div>

      {steps.length === 0 ? (
        <p className="rounded-md bg-surface-subtle p-4 text-muted">{t("actionTimeline.empty")}</p>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium tabular-nums">
              {t("actionTimeline.progress", { done: number.format(done), total: number.format(steps.length) })}
            </p>
            {/* Decorative: the sentence above carries the same information. Fills from the start edge in RTL too. */}
            <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-border">
              <div
                className="h-full rounded-full bg-status-done transition-[width] duration-(--atk-duration-slow) ease-(--atk-ease)"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>

          {/* role="list" keeps list semantics in Safari, which drops them with list-style: none. */}
          <ol role="list" className="flex list-none flex-col p-0">
            {steps.map((step, index) => {
              const last = index === steps.length - 1;
              return (
                <li
                  key={step.id}
                  data-status={step.status}
                  aria-current={step.status === "running" ? "step" : undefined}
                  className="flex gap-3"
                >
                  <div aria-hidden="true" className="flex flex-col items-center">
                    <span
                      className={[
                        "flex size-8 shrink-0 items-center justify-center rounded-full border",
                        "transition-[background-color,color] duration-(--atk-duration-base) ease-(--atk-ease)",
                        markerTone[step.status],
                        step.status === "pending" ? "border-dashed" : "",
                      ].join(" ")}
                    >
                      <svg {...iconProps}>{statusIcons[step.status]}</svg>
                    </span>
                    {!last && (
                      <span
                        className={[
                          "my-1 w-0.5 flex-1 rounded-full",
                          step.status === "done" ? "bg-status-done" : "bg-border",
                        ].join(" ")}
                      />
                    )}
                  </div>

                  <div className={`flex min-w-0 flex-1 flex-col gap-1 pt-1 ${last ? "" : "pb-6"}`}>
                    <StepHeading
                      className={[
                        "min-w-0 break-words font-medium leading-tight",
                        step.status === "skipped" ? "text-muted line-through" : "",
                      ].join(" ")}
                    >
                      <bdi dir={dir}>{step.title}</bdi>
                    </StepHeading>
                    <p className={`text-sm font-medium ${labelTone[step.status]}`}>{t(`stepStatus.${step.status}`)}</p>

                    {step.detail && (
                      <p className="break-words text-sm text-muted">
                        <bdi dir={dir}>{step.detail}</bdi>
                      </p>
                    )}

                    {step.status === "failed" && (
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-md border border-transparent bg-risk-high-bg p-3 text-risk-high">
                        <p className="flex min-w-0 items-start gap-2 text-sm font-medium">
                          {/* Warning octagon, the same shape as high risk. Not directional. */}
                          <svg {...iconProps} className={`${iconProps.className} mt-0.5`}>
                            <path d="M5.4 1.75h5.2l3.65 3.65v5.2l-3.65 3.65H5.4L1.75 10.6V5.4L5.4 1.75Z" />
                            <path d="M8 4.75v4" />
                            <path d="M8 11.25v.01" />
                          </svg>
                          {t("actionTimeline.failedNote")}
                        </p>
                        {onRetry && (
                          <button type="button" onClick={() => onRetry(step.id)} className={`${button} text-sm`}>
                            {t("actionTimeline.retry")}
                            <span className="sr-only">
                              {" "}
                              <bdi dir={dir}>{step.title}</bdi>
                            </span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}

      {onStop && running && (
        <div className="flex justify-end">
          <button type="button" onClick={onStop} className={button}>
            {/* Square "stop" symbol. Not directional. */}
            <svg {...iconProps} className={`${iconProps.className} me-2`}>
              <rect x="4" y="4" width="8" height="8" rx="1" />
            </svg>
            {t("actionTimeline.stop")}
          </button>
        </div>
      )}
    </section>
  );
}
