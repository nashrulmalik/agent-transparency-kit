import { useId, type ReactNode } from "react";
import { useLocale } from "../../i18n/useLocale";
import type { AgentStep, StepStatus } from "../../types";
import { RiskBadge } from "../RiskBadge";

export interface AgentPlanProps {
  /** What the agent is trying to do, in a few words, already localized, e.g. "Pay this month's bills". */
  goal: string;
  /** The steps in the order the agent will run them. Titles and details are already localized. */
  steps: AgentStep[];
  /** Approve the whole plan. When omitted (with `onReject`), the plan is read-only and has no footer. */
  onApprove?: () => void;
  /** Turn the plan down. */
  onReject?: () => void;
  /** Ask to change one step. An Edit button appears on steps that have not started yet. */
  onEditStep?: (stepId: string) => void;
  /** Heading level of the goal, so the plan fits the page outline. Defaults to 2. */
  headingLevel?: 2 | 3 | 4;
}

const icon = {
  className: "size-4 shrink-0",
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  focusable: false,
} as const;

/* None of the status icons is directional, so none flips in RTL. */
const statusIcons: Record<StepStatus, ReactNode> = {
  pending: <circle cx="8" cy="8" r="6.25" strokeDasharray="2.5 2" />,
  running: (
    <>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M8 4.5V8l2.25 1.5" />
    </>
  ),
  done: (
    <>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M5.25 8.25 7 10l3.75-4" />
    </>
  ),
  failed: (
    <>
      <circle cx="8" cy="8" r="6.25" />
      <path d="m5.75 5.75 4.5 4.5M10.25 5.75l-4.5 4.5" />
    </>
  ),
  skipped: (
    <>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M5.25 8h5.5" />
    </>
  ),
};

const statusTone: Record<StepStatus, string> = {
  pending: "border-border-strong text-muted",
  running: "border-transparent bg-status-running-bg text-status-running",
  done: "border-transparent text-status-done",
  failed: "border-transparent bg-risk-high-bg text-risk-high",
  skipped: "border-border-strong text-muted",
};

export function AgentPlan({
  goal,
  steps,
  onApprove,
  onReject,
  onEditStep,
  headingLevel = 2,
}: AgentPlanProps) {
  const { locale, t } = useLocale();
  const headingId = useId();
  const Heading = `h${headingLevel}` as const;
  const StepHeading = `h${headingLevel + 1}` as "h3" | "h4" | "h5";
  const number = new Intl.NumberFormat(locale);

  const highRisk = steps.filter((s) => s.risk === "high").length;
  const irreversible = steps.filter((s) => !s.reversible).length;
  // Approve and Cancel only make sense before the agent starts. Once a step has run, stopping belongs to ActionTimeline.
  const notStarted = steps.every((s) => s.status === "pending" || s.status === "skipped");
  const hasFooter = Boolean(onApprove || onReject) && steps.length > 0 && notStarted;

  const button =
    "inline-flex min-h-(--atk-target-min) min-w-(--atk-target-min) items-center justify-center rounded-md px-4 font-medium " +
    "transition-[filter,background-color] duration-(--atk-duration-fast) ease-(--atk-ease)";
  const secondary = `${button} border border-border-strong bg-surface text-text hover:bg-surface-subtle`;

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-6 text-start text-text shadow-(--atk-shadow-card)"
    >
      <header className="flex flex-col items-start gap-1">
        <p className="text-sm text-muted">{t("agentPlan.eyebrow")}</p>
        <Heading id={headingId} className="text-xl font-semibold leading-tight">
          <bdi>{goal}</bdi>
        </Heading>
      </header>

      {steps.length === 0 ? (
        <p className="rounded-md bg-surface-subtle p-4 text-muted">{t("agentPlan.empty")}</p>
      ) : (
        <>
          {/* Plain labels and counts, so no plural rules are needed in any language. */}
          <dl className="flex flex-wrap gap-x-6 gap-y-2 rounded-md bg-surface-subtle px-4 py-3 text-sm">
            {(
              [
                ["agentPlan.summarySteps", steps.length],
                ["agentPlan.summaryHighRisk", highRisk],
                ["agentPlan.summaryIrreversible", irreversible],
              ] as const
            ).map(([key, count]) => (
              <div key={key} className="flex items-baseline gap-1.5">
                <dt className="text-muted">{t(key)}</dt>
                <dd className="font-semibold tabular-nums">{number.format(count)}</dd>
              </div>
            ))}
          </dl>

          {/* role="list" keeps list semantics in Safari, which drops them with list-style: none. */}
          <ol role="list" className="flex list-none flex-col gap-3 p-0">
            {steps.map((step, index) => {
              const editable = onEditStep && step.status === "pending";
              return (
                <li
                  key={step.id}
                  data-status={step.status}
                  aria-current={step.status === "running" ? "step" : undefined}
                  className={[
                    "flex gap-3 rounded-md border p-4",
                    step.status === "running" ? "border-border-strong" : "border-border",
                  ].join(" ")}
                >
                  {/* The list already tells screen readers the position; the visible number is for sighted readers. */}
                  <span
                    aria-hidden="true"
                    className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-sm font-semibold tabular-nums"
                  >
                    {number.format(index + 1)}
                  </span>

                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                      <StepHeading
                        className={[
                          "min-w-0 break-words font-medium leading-tight",
                          step.status === "skipped" ? "text-muted line-through" : "",
                        ].join(" ")}
                      >
                        <bdi>{step.title}</bdi>
                      </StepHeading>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-sm font-medium leading-tight ${statusTone[step.status]}`}
                      >
                        <svg {...icon}>{statusIcons[step.status]}</svg>
                        {t(`agentPlan.status.${step.status}`)}
                      </span>
                    </div>

                    {step.detail && (
                      <p className="break-words text-sm text-muted">
                        <bdi>{step.detail}</bdi>
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      <RiskBadge risk={step.risk} />
                      <span className="inline-flex items-center gap-1.5 text-sm">
                        {step.reversible ? (
                          // Undo arrow is directional, so it mirrors in RTL.
                          <svg {...icon} className={`${icon.className} rtl:-scale-x-100`}>
                            <path d="M5.5 3 2.75 5.75 5.5 8.5" />
                            <path d="M2.75 5.75h6.5a4 4 0 0 1 0 8h-3" />
                          </svg>
                        ) : (
                          // Lock is not directional.
                          <svg {...icon}>
                            <rect x="3" y="7" width="10" height="7" rx="1.5" />
                            <path d="M5.25 7V5a2.75 2.75 0 0 1 5.5 0v2" />
                          </svg>
                        )}
                        {step.reversible ? t("agentPlan.reversible") : t("agentPlan.irreversible")}
                      </span>
                      {editable && (
                        <button
                          type="button"
                          onClick={() => onEditStep(step.id)}
                          className={`${secondary} ms-auto px-3 text-sm`}
                        >
                          {t("agentPlan.edit")}
                          <span className="sr-only">
                            {" "}
                            <bdi>{step.title}</bdi>
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}

      {hasFooter && (
        <div className="flex flex-wrap justify-end gap-3">
          {onReject && (
            <button type="button" onClick={onReject} className={secondary}>
              {t("agentPlan.reject")}
            </button>
          )}
          {onApprove && (
            <button
              type="button"
              onClick={onApprove}
              className={`${button} border border-transparent bg-accent text-on-accent hover:brightness-110`}
            >
              {t("agentPlan.approve")}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
