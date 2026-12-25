import { useId, useState, type ReactNode } from "react";
import { useLocale } from "../../i18n/useLocale";
import type { AgentStep, StepStatus } from "../../types";
import { iconProps, statusIcons } from "../shared/stepStatus";

export interface ActionReceiptAmount {
  value: number;
  /** ISO 4217 code, e.g. "IDR". Formatted with the active locale. */
  currency: string;
}

/** One thing the task changed, e.g. { label: "Paid to", value: "Example Power Co. · 0000-0000" }. Both already localized. */
export interface ActionReceiptChange {
  label: string;
  value: string;
}

export interface ActionReceiptLink {
  /** Already localized, e.g. "View the bill". */
  label: string;
  href: string;
}

export interface ActionReceiptProps {
  /** What the agent was asked to do, already localized, e.g. "Pay this month's electricity bill". */
  goal: string;
  /** The steps as they ended: done, failed or skipped. Titles and details are already localized. */
  steps: AgentStep[];
  /** When the agent finished. Formatted with the active locale. */
  finishedAt: Date;
  /** Money involved, if any. */
  amount?: ActionReceiptAmount;
  /** A reference the person can quote to a provider, e.g. a transaction number. Shown as is. */
  reference?: string;
  /** What changed, as label / value pairs. */
  changes?: ActionReceiptChange[];
  /** Where to see the result, e.g. the paid bill or the sent email. */
  links?: ActionReceiptLink[];
  /** Undo the task. When given, an "Undo" button is shown; when left out, the receipt says it can't be undone, or see `nothingToUndo`. */
  onUndo?: () => void;
  /** Until when undo is possible. Shown next to the Undo button. */
  undoUntil?: Date;
  /** How undo works, or what to do instead when it is not possible. Already localized. */
  undoHint?: string;
  /**
   * The task changed nothing, e.g. it was stopped before paying. Without `onUndo`, the receipt then says there is
   * nothing to undo instead of "can't be undone". Defaults to true only when no step ran: a failed step may have
   * changed something, so say so yourself when you know it did not.
   */
  nothingToUndo?: boolean;
  /** The task has been undone. Hides the Undo button and is announced when it turns true. */
  undone?: boolean;
  /** Heading level of the goal, so the receipt fits the page outline. Defaults to 2. */
  headingLevel?: 2 | 3 | 4;
}

type Outcome = "completed" | "partial" | "stopped" | "undone";

/** Failed steps make it "finished with problems"; anything else that did not run to done means it was stopped. */
function outcomeOf(steps: AgentStep[], undone: boolean): Outcome {
  if (undone) return "undone";
  if (steps.some((s) => s.status === "failed")) return "partial";
  if (steps.some((s) => s.status !== "done")) return "stopped";
  return "completed";
}

/* Undo arrow is directional, so it mirrors in RTL. */
const undoIcon = (
  <svg {...iconProps} className={`${iconProps.className} rtl:-scale-x-100`}>
    <path d="M5.5 3 2.75 5.75 5.5 8.5" />
    <path d="M2.75 5.75h6.5a4 4 0 0 1 0 8h-3" />
  </svg>
);

/* Lock is not directional. */
const lockIcon = (
  <svg {...iconProps}>
    <rect x="3" y="7" width="10" height="7" rx="1.5" />
    <path d="M5.25 7V5a2.75 2.75 0 0 1 5.5 0v2" />
  </svg>
);

/* Info circle: neither a success nor a warning. Not directional. */
const infoIcon = (
  <svg {...iconProps}>
    <circle cx="8" cy="8" r="6.25" />
    <path d="M8 7.25v3.5" />
    <path d="M8 5v.01" />
  </svg>
);

/* Warning octagon, the same shape as high risk and the failed-step note in ActionTimeline. Not directional. */
const warningIcon = (
  <svg {...iconProps}>
    <path d="M5.4 1.75h5.2l3.65 3.65v5.2l-3.65 3.65H5.4L1.75 10.6V5.4L5.4 1.75Z" />
    <path d="M8 4.75v4" />
    <path d="M8 11.25v.01" />
  </svg>
);

const outcomeVisual: Record<Outcome, { icon: ReactNode; tone: string }> = {
  completed: { icon: <svg {...iconProps}>{statusIcons.done}</svg>, tone: "bg-risk-low-bg text-status-done" },
  partial: { icon: warningIcon, tone: "bg-risk-high-bg text-risk-high" },
  stopped: { icon: <svg {...iconProps}>{statusIcons.skipped}</svg>, tone: "bg-surface-subtle text-muted" },
  undone: { icon: undoIcon, tone: "bg-surface-subtle text-text" },
};

const labelTone: Record<StepStatus, string> = {
  pending: "text-muted",
  running: "text-status-running",
  done: "text-status-done",
  failed: "text-risk-high",
  skipped: "text-muted",
};

export function ActionReceipt({
  goal,
  steps,
  finishedAt,
  amount,
  reference,
  changes = [],
  links = [],
  onUndo,
  undoUntil,
  undoHint,
  nothingToUndo = steps.every((s) => s.status === "pending" || s.status === "skipped"),
  undone = false,
  headingLevel = 2,
}: ActionReceiptProps) {
  const { locale, dir, t } = useLocale();
  const headingId = useId();
  const Heading = `h${headingLevel}` as const;
  const SubHeading = `h${headingLevel + 1}` as "h3" | "h4" | "h5";

  /*
   * Announce only the change to "undone", not the receipt itself: what is already on screen is not news.
   * Derived while rendering from the last value, like ActionTimeline, so there is no effect.
   */
  const [wasUndone, setWasUndone] = useState(undone);
  const [announcement, setAnnouncement] = useState("");
  if (wasUndone !== undone) {
    setWasUndone(undone);
    setAnnouncement(undone ? t("actionReceipt.undoneNote") : "");
  }

  const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });
  const formattedAmount =
    amount &&
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: amount.currency,
      ...(Number.isInteger(amount.value) && { minimumFractionDigits: 0, maximumFractionDigits: 0 }),
    }).format(amount.value);

  /* Without vars, t() leaves "{time}" in place, so the date can sit in its own <time><bdi> inside the sentence. */
  const [undoUntilBefore = "", undoUntilAfter = ""] = t("actionReceipt.undoUntil").split("{time}");

  const outcome = outcomeOf(steps, undone);
  const showNothingToUndo = nothingToUndo && !onUndo && !undone;
  const { icon: outcomeIcon, tone: outcomeTone } = outcomeVisual[outcome];

  const button =
    "inline-flex min-h-(--atk-target-min) min-w-(--atk-target-min) items-center justify-center gap-2 rounded-md border border-border-strong " +
    "bg-surface px-4 font-medium text-text hover:bg-surface-subtle " +
    "transition-[background-color] duration-(--atk-duration-fast) ease-(--atk-ease)";

  return (
    <section
      aria-labelledby={headingId}
      data-outcome={outcome}
      className="flex flex-col gap-5 rounded-lg border border-border bg-surface p-6 text-start text-text shadow-(--atk-shadow-card)"
    >
      <header className="flex flex-col items-start gap-2">
        <p className="text-sm text-muted">{t("actionReceipt.eyebrow")}</p>
        <Heading id={headingId} className="text-xl font-semibold leading-tight">
          <bdi dir={dir}>{goal}</bdi>
        </Heading>
        <p
          className={`inline-flex items-center gap-1.5 rounded-sm px-2 py-1 text-sm font-medium transition-[background-color,color] duration-(--atk-duration-base) ease-(--atk-ease) ${outcomeTone}`}
        >
          {outcomeIcon}
          {t(`actionReceipt.outcome.${outcome}`)}
        </p>
      </header>

      {/* Always in the DOM, so screen readers are already listening when the receipt is undone. */}
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      <dl className="flex flex-col gap-3 rounded-md bg-surface-subtle p-4">
        {formattedAmount && (
          <div className="flex flex-col gap-0.5">
            <dt className="text-sm text-muted">{t("actionReceipt.amount")}</dt>
            <dd className={`text-lg font-semibold tabular-nums ${undone ? "line-through" : ""}`}>
              <bdi>{formattedAmount}</bdi>
            </dd>
          </div>
        )}
        {changes.map((change, i) => (
          <div key={i} className="flex flex-col gap-0.5">
            <dt className="text-sm text-muted">
              <bdi dir={dir}>{change.label}</bdi>
            </dt>
            <dd className="break-words">
              <bdi dir={dir}>{change.value}</bdi>
            </dd>
          </div>
        ))}
        <div className="flex flex-col gap-0.5">
          <dt className="text-sm text-muted">{t("actionReceipt.finishedAt")}</dt>
          <dd>
            <time dateTime={finishedAt.toISOString()}>
              <bdi>{dateTime.format(finishedAt)}</bdi>
            </time>
          </dd>
        </div>
        {reference && (
          <div className="flex flex-col gap-0.5">
            <dt className="text-sm text-muted">{t("actionReceipt.reference")}</dt>
            <dd className="break-all font-mono text-sm">
              <bdi>{reference}</bdi>
            </dd>
          </div>
        )}
      </dl>

      <div className="flex flex-col gap-2">
        <SubHeading className="font-semibold leading-tight">{t("actionReceipt.stepsHeading")}</SubHeading>
        {steps.length === 0 ? (
          <p className="text-muted">{t("actionReceipt.empty")}</p>
        ) : (
          /* role="list" keeps list semantics in Safari, which drops them with list-style: none. */
          <ol role="list" className="flex list-none flex-col gap-3 p-0">
            {steps.map((step) => (
              <li key={step.id} data-status={step.status} className="flex gap-3">
                <span aria-hidden="true" className={`mt-0.5 ${labelTone[step.status]}`}>
                  <svg {...iconProps}>{statusIcons[step.status]}</svg>
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p
                    className={[
                      "min-w-0 break-words font-medium leading-tight",
                      step.status === "skipped" ? "text-muted line-through" : "",
                    ].join(" ")}
                  >
                    <bdi dir={dir}>{step.title}</bdi>
                  </p>
                  <p className="flex flex-wrap gap-x-3 gap-y-0.5 text-sm">
                    <span className={`font-medium ${labelTone[step.status]}`}>{t(`stepStatus.${step.status}`)}</span>
                    {/* "Can be undone" on a step would contradict "nothing to undo" below. */}
                    {step.status === "done" && !showNothingToUndo && (
                      <span className="inline-flex items-center gap-1 text-muted">
                        {step.reversible ? undoIcon : lockIcon}
                        {step.reversible ? t("actionReceipt.stepReversible") : t("actionReceipt.stepIrreversible")}
                      </span>
                    )}
                  </p>
                  {step.detail && (
                    <p className="break-words text-sm text-muted">
                      <bdi dir={dir}>{step.detail}</bdi>
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>

      {links.length > 0 && (
        <div className="flex flex-col gap-1">
          <SubHeading className="font-semibold leading-tight">{t("actionReceipt.linksHeading")}</SubHeading>
          <ul role="list" className="flex list-none flex-col p-0">
            {links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="inline-flex min-h-(--atk-target-min) items-center break-words rounded-sm font-medium text-accent underline underline-offset-2 hover:no-underline"
                >
                  <bdi dir={dir}>{link.label}</bdi>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {undone ? (
        <p className="flex items-start gap-2 rounded-md bg-surface-subtle p-3 text-sm">
          <span className="mt-0.5">{undoIcon}</span>
          <span>{t("actionReceipt.undoneNote")}</span>
        </p>
      ) : onUndo ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border p-3">
          <div className="flex min-w-0 flex-col gap-0.5 text-sm">
            <p className="font-medium">
              {undoUntil ? (
                <>
                  {undoUntilBefore}
                  <time dateTime={undoUntil.toISOString()}>
                    <bdi>{dateTime.format(undoUntil)}</bdi>
                  </time>
                  {undoUntilAfter}
                </>
              ) : (
                t("actionReceipt.undoAvailable")
              )}
            </p>
            {undoHint && (
              <p className="break-words text-muted">
                <bdi dir={dir}>{undoHint}</bdi>
              </p>
            )}
          </div>
          <button type="button" onClick={onUndo} className={button}>
            {undoIcon}
            {t("actionReceipt.undo")}
            <span className="sr-only">
              {" "}
              <bdi dir={dir}>{goal}</bdi>
            </span>
          </button>
        </div>
      ) : (
        <div className="flex items-start gap-2 rounded-md bg-surface-subtle p-3 text-sm">
          <span className="mt-0.5">{showNothingToUndo ? infoIcon : lockIcon}</span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="font-medium">
              {showNothingToUndo ? t("actionReceipt.nothingToUndo") : t("actionReceipt.irreversible")}
            </p>
            {undoHint && (
              <p className="break-words text-muted">
                <bdi dir={dir}>{undoHint}</bdi>
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
