import { useEffect, useId, useReducer, useRef } from "react";
import {
  ActionReceipt,
  ActionTimeline,
  AgentPlan,
  AssumptionNote,
  ConfirmAction,
  HandoffPrompt,
  UndoBar,
  type Assumption,
} from "../components";
import { useLocale } from "../i18n/useLocale";
import type { AgentStep, StepStatus } from "../types";
import { billPaymentCopy, type BillId } from "./billPaymentCopy";

export interface BillPaymentFlowProps {
  /** How long each pretend step takes, in ms. */
  stepMs?: number;
  /** Let the first payment fail, to show how the agent reports it and tries again. */
  failFirstPayment?: boolean;
}

/*
 * plan → finding → choosing → ready ⇄ confirming → paying → saving → finished
 * The person can also turn the plan down (declined) or stop the agent (stopped).
 * A failed payment waits in `failed` until the person tries again.
 */
type Phase =
  | "plan"
  | "declined"
  | "finding"
  | "choosing"
  | "ready"
  | "confirming"
  | "paying"
  | "failed"
  | "saving"
  | "finished"
  | "stopped";

type AssumptionId = "account" | "folder";
type Answer = Pick<Assumption, "status" | "correction">;

interface State {
  phase: Phase;
  bill: BillId;
  answers: Partial<Record<AssumptionId, Answer>>;
  /** Payment attempts so far. */
  attempts: number;
  statuses: Record<"find" | "pay" | "save", StepStatus>;
  finishedAt: Date | null;
  undoBarOpen: boolean;
  saveUndone: boolean;
  paymentUndone: boolean;
}

type Action =
  | { type: "approve" | "decline" | "review" | "cancelConfirm" | "pay" | "retry" | "undoSave" | "closeUndoBar" | "undoPayment" | "restart" }
  | { type: "choose"; bill: BillId }
  | { type: "answer"; id: AssumptionId; answer: Answer }
  | { type: "stop"; at: Date }
  | { type: "stepEnded"; failed: boolean; at: Date };

const initial: State = {
  phase: "plan",
  bill: "december",
  answers: {},
  attempts: 0,
  statuses: { find: "pending", pay: "pending", save: "pending" },
  finishedAt: null,
  undoBarOpen: false,
  saveUndone: false,
  paymentUndone: false,
};

function reducer(state: State, action: Action): State {
  const { statuses } = state;
  switch (action.type) {
    case "approve":
      return { ...state, phase: "finding", statuses: { ...statuses, find: "running" } };
    case "decline":
      return { ...state, phase: "declined" };
    case "choose":
      return { ...state, phase: "ready", bill: action.bill };
    case "answer":
      return { ...state, answers: { ...state.answers, [action.id]: action.answer } };
    case "review":
      return { ...state, phase: "confirming" };
    case "cancelConfirm":
      return { ...state, phase: "ready" };
    case "pay":
      return { ...state, phase: "paying", attempts: state.attempts + 1, statuses: { ...statuses, pay: "running" } };
    case "retry":
      // Back to the review, not straight to paying: every payment gets its own confirmation.
      return { ...state, phase: "ready", statuses: { ...statuses, pay: "pending" } };
    case "stepEnded":
      if (state.phase === "finding") return { ...state, phase: "choosing", statuses: { ...statuses, find: "done" } };
      if (state.phase === "paying") {
        return action.failed
          ? { ...state, phase: "failed", statuses: { ...statuses, pay: "failed" } }
          : { ...state, phase: "saving", statuses: { ...statuses, pay: "done", save: "running" } };
      }
      if (state.phase === "saving") {
        return {
          ...state,
          phase: "finished",
          statuses: { ...statuses, save: "done" },
          finishedAt: action.at,
          undoBarOpen: true,
        };
      }
      return state;
    case "stop": {
      const skip = (s: StepStatus): StepStatus => (s === "done" || s === "failed" ? s : "skipped");
      return {
        ...state,
        phase: "stopped",
        statuses: { find: skip(statuses.find), pay: skip(statuses.pay), save: skip(statuses.save) },
        finishedAt: action.at,
      };
    }
    case "undoSave":
      return { ...state, saveUndone: true };
    case "closeUndoBar":
      return { ...state, undoBarOpen: false };
    case "undoPayment":
      return { ...state, paymentUndone: true, undoBarOpen: false };
    case "restart":
      return initial;
  }
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Isolates text whose direction is not known, the plain-text <bdi>: the person's own words, or an amount. */
const isolate = (text: string) => `\u2068${text}\u2069`;

const buttonBase =
  "inline-flex min-h-(--atk-target-min) items-center justify-center rounded-md px-4 py-2 font-medium " +
  "transition-[background-color] duration-(--atk-duration-fast) ease-(--atk-ease)";
const outlined = `${buttonBase} border border-border-strong bg-surface text-text hover:bg-surface-subtle`;
const filled = `${buttonBase} bg-accent text-on-accent`;

/** The whole kit in one task: a pretend agent pays an electricity bill. Nothing leaves the page. */
export function BillPaymentFlow({ stepMs = 1500, failFirstPayment = false }: BillPaymentFlowProps) {
  const { locale, t } = useLocale();
  const copy = billPaymentCopy[locale];
  const [state, dispatch] = useReducer(reducer, initial);
  const { phase, bill, answers, attempts, statuses, finishedAt } = state;
  const rootRef = useRef<HTMLDivElement>(null);
  const acted = useRef(false);
  const readyId = useId();

  /* The pretend work: a running step ends by itself after a moment. */
  const working = phase === "finding" || phase === "paying" || phase === "saving";
  const willFail = phase === "paying" && failFirstPayment && attempts === 1;
  useEffect(() => {
    if (!working) return;
    const timer = setTimeout(() => dispatch({ type: "stepEnded", failed: willFail, at: new Date() }), stepMs);
    return () => clearTimeout(timer);
  }, [phase, working, willFail, stepMs]);

  /* Something the person pressed may be gone in the next phase. Keep the keyboard position in the demo. */
  const act = (action: Action) => {
    acted.current = true;
    dispatch(action);
  };
  useEffect(() => {
    if (!acted.current) return;
    acted.current = false;
    // Wait a frame: a closing dialog hands focus back first.
    const frame = requestAnimationFrame(() => {
      const active = document.activeElement;
      if (!active || active === document.body || active.closest("dialog:not([open])")) {
        rootRef.current?.focus({ preventScroll: true });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  const amount = { value: copy.amounts[bill], currency: copy.currency };
  const formatAmount = (value: number) =>
    isolate(
      new Intl.NumberFormat(locale, { style: "currency", currency: copy.currency, maximumFractionDigits: 0 }).format(value),
    );
  const valueOf = (id: AssumptionId) => {
    const correction = answers[id]?.correction;
    return correction ? isolate(correction) : copy[id].value;
  };

  const detail = (id: "find" | "pay" | "save") => {
    if (id === "pay" && statuses.pay === "failed") return copy.payFailed;
    if (id === "save" && state.saveUndone) return copy.saveUndone;
    return statuses[id] === "done" ? copy.steps[id].after : copy.steps[id].before;
  };
  const step = (id: "find" | "pay" | "save", risk: AgentStep["risk"]): AgentStep => ({
    id,
    title: copy.steps[id].title,
    detail: detail(id),
    status: statuses[id],
    risk,
    reversible: true,
  });
  const steps = [step("find", "low"), step("pay", "high"), step("save", "low")];

  const paid = statuses.pay === "done";
  const over = phase === "finished" || phase === "stopped";
  const stop = () => act({ type: "stop", at: new Date() });

  const announcements: Partial<Record<Phase, string>> = {
    declined: t("billDemo.declined"),
    ready: t("billDemo.readyTitle"),
    finished: t("billDemo.finished"),
    stopped: t("billDemo.stopped"),
  };

  /* Components that announce themselves stay mounted and may be empty, so each block brings its own space. */
  const block = "has-[section]:mb-6";

  return (
    <div ref={rootRef} tabIndex={-1} data-phase={phase} className="flex flex-col text-start outline-none">
      <div role="status" aria-live="polite" className="sr-only">
        {announcements[phase]}
      </div>

      {phase === "plan" && (
        <div className={block}>
          <AgentPlan
            goal={copy.goal}
            steps={steps}
            onApprove={() => act({ type: "approve" })}
            onReject={() => act({ type: "decline" })}
          />
        </div>
      )}

      <div className={block}>
        <HandoffPrompt
          request={
            phase === "choosing"
              ? {
                  kind: "decide",
                  id: "which-bill",
                  ...copy.choose,
                  options: (["december", "november"] as const).map((id) => ({
                    id,
                    label: copy.bills[id].label,
                    description: copy.bills[id].describe(formatAmount(copy.amounts[id])),
                  })),
                }
              : null
          }
          onRespond={(_, response) => {
            if (response.kind === "decide") act({ type: "choose", bill: response.optionId as BillId });
          }}
          onStop={stop}
        />
      </div>

      {(phase === "ready" || phase === "confirming") && (
        <section
          aria-labelledby={readyId}
          className="mb-6 flex flex-col items-start gap-3 rounded-lg border border-border-strong bg-surface p-6 text-text shadow-(--atk-shadow-card)"
        >
          <h2 id={readyId} className="text-xl font-semibold leading-tight">
            {t("billDemo.readyTitle")}
          </h2>
          <p>{t("billDemo.readyText")}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => act({ type: "review" })} className={filled}>
              {t("billDemo.review")}
            </button>
            <button type="button" onClick={stop} className={outlined}>
              {t("handoffPrompt.stop")}
            </button>
          </div>
        </section>
      )}

      <div className={block}>
        <AssumptionNote
          assumptions={
            phase === "ready" || phase === "confirming"
              ? (["account", "folder"] as const).map((id) => ({ id, ...copy[id], ...answers[id] }))
              : []
          }
          onConfirm={(id) => dispatch({ type: "answer", id: id as AssumptionId, answer: { status: "confirmed" } })}
          onCorrect={(id, correction) =>
            dispatch({ type: "answer", id: id as AssumptionId, answer: { status: "corrected", correction } })
          }
        />
      </div>

      <ConfirmAction
        open={phase === "confirming"}
        title={copy.confirm.title}
        description={copy.confirm.describe(copy.bills[bill].inSentence, valueOf("account"))}
        target={`${copy.provider} · ${copy.customer}`}
        amount={amount}
        risk="high"
        reversible
        undoHint={copy.confirm.undoHint}
        confirmLabel={copy.confirm.label}
        onConfirm={() => act({ type: "pay" })}
        onCancel={() => act({ type: "cancelConfirm" })}
      />

      {!over && phase !== "plan" && phase !== "declined" && (
        <div className={block}>
          <ActionTimeline
            goal={copy.goal}
            steps={steps}
            onRetry={() => act({ type: "retry" })}
            // A payment that is on its way can't be called back, so Stop is not offered then.
            onStop={phase === "paying" ? undefined : stop}
          />
        </div>
      )}

      <div className={block}>
        <UndoBar
          action={state.undoBarOpen ? { id: "save-receipt", message: copy.saved(valueOf("folder")) } : null}
          undone={state.saveUndone}
          onUndo={() => dispatch({ type: "undoSave" })}
          onClose={() => dispatch({ type: "closeUndoBar" })}
        />
      </div>

      {over && finishedAt && (
        <div className={block}>
          <ActionReceipt
            goal={copy.goal}
            steps={steps}
            finishedAt={finishedAt}
            amount={paid ? amount : undefined}
            reference={paid ? "TRX-0000-0000-0000" : undefined}
            changes={
              paid
                ? [
                    { label: copy.paidTo, value: `${copy.provider} · ${copy.customer}` },
                    { label: copy.paidFrom, value: valueOf("account") },
                    ...(statuses.save === "done" && !state.saveUndone
                      ? [{ label: copy.savedTo, value: valueOf("folder") }]
                      : []),
                  ]
                : []
            }
            undoUntil={paid ? new Date(finishedAt.getTime() + DAY_MS) : undefined}
            undoHint={paid ? copy.undoHint : t("billDemo.nothingPaid")}
            nothingToUndo={!paid}
            onUndo={paid ? () => act({ type: "undoPayment" }) : undefined}
            undone={state.paymentUndone}
          />
        </div>
      )}

      {phase === "declined" && <p className="mb-6">{t("billDemo.declined")}</p>}

      {(over || phase === "declined") && (
        <div>
          <button type="button" onClick={() => act({ type: "restart" })} className={outlined}>
            {t("billDemo.restart")}
          </button>
        </div>
      )}
    </div>
  );
}
