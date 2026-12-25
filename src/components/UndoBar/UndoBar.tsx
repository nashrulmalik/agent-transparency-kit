import { useEffect, useEffectEvent, useRef, useState, type FocusEvent } from "react";
import { useLocale } from "../../i18n/useLocale";
import { iconProps } from "../shared/stepStatus";

export interface UndoBarAction {
  /** Identifies the action. A new id restarts the time and is announced. */
  id: string;
  /** What the agent just did, as a full sentence, already localized, e.g. "The bill was saved to your Finance folder." */
  message: string;
}

/** Why the bar asks to close: the time ran out, or the person dismissed it. */
export type UndoBarCloseReason = "timeout" | "dismiss";

export interface UndoBarProps {
  /** The last reversible action, or `null` when there is nothing to undo. Keep the component mounted either way. */
  action: UndoBarAction | null;
  /** The person wants to undo. The clock stops until `undone` turns true or `action` changes. */
  onUndo: (id: string) => void;
  /** The bar should close. The parent sets `action` to `null`. */
  onClose: (reason: UndoBarCloseReason) => void;
  /** The action has been undone. Set it only when the undo succeeded; the change to `true` is announced. */
  undone?: boolean;
  /** How long undo is offered, in ms. `null` means no time limit. Defaults to the `--atk-undo-window` token. */
  durationMs?: number | null;
}

/* Undo arrow is directional, so it mirrors in RTL. */
const undoIcon = (
  <svg {...iconProps} className={`${iconProps.className} rtl:-scale-x-100`}>
    <path d="M5.5 3 2.75 5.75 5.5 8.5" />
    <path d="M2.75 5.75h6.5a4 4 0 0 1 0 8h-3" />
  </svg>
);

/* Cross is not directional. */
const closeIcon = (
  <svg {...iconProps}>
    <path d="m4 4 8 8" />
    <path d="m12 4-8 8" />
  </svg>
);

const TICK_MS = 200;

/** Reads the `--atk-undo-window` token ("8s" or "8000ms"). */
function undoWindowMs(): number {
  const value = getComputedStyle(document.documentElement).getPropertyValue("--atk-undo-window").trim();
  const amount = Number.parseFloat(value);
  if (Number.isNaN(amount)) return 8000;
  return value.endsWith("ms") ? amount : amount * 1000;
}

interface ClockProps {
  durationMs: number;
  paused: boolean;
  /** Show the time left. Off once the action is undone: then there is nothing left to lose. */
  visible: boolean;
  onEnd: () => void;
}

/** Counts down while not paused and while the tab is visible. */
function Clock({ durationMs, paused, visible, onEnd }: ClockProps) {
  const { locale, t } = useLocale();
  const left = useRef(durationMs);
  const [seconds, setSeconds] = useState(() => Math.ceil(durationMs / 1000));
  const end = useEffectEvent(onEnd);

  useEffect(() => {
    if (paused) return;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      // Someone who switched tabs can't see the bar, so that time does not count.
      if (!document.hidden) left.current -= now - last;
      last = now;
      setSeconds(Math.max(0, Math.ceil(left.current / 1000)));
      if (left.current <= 0) {
        clearInterval(timer);
        end();
      }
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [paused]);

  if (!visible) return null;

  /* Intl picks the unit form, so Arabic needs no plural rules in the catalog. */
  const time = new Intl.NumberFormat(locale, { style: "unit", unit: "second", unitDisplay: "short" }).format(seconds);
  const [before = "", after = ""] = t("undoBar.timeLeft").split("{time}");
  return (
    <p className="text-sm text-muted tabular-nums">
      {before}
      <bdi className="whitespace-nowrap">{time}</bdi>
      {after}
    </p>
  );
}

type BarProps = Omit<UndoBarProps, "action"> & { action: UndoBarAction };

function Bar({ action, onUndo, onClose, undone = false, durationMs }: BarProps) {
  const { dir, t } = useLocale();
  const [duration] = useState(() => (durationMs === undefined ? undoWindowMs() : durationMs));
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [requested, setRequested] = useState(false);
  const dismissRef = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);

  /* The Undo button leaves once the action is undone; don't let keyboard focus fall back to the page. */
  useEffect(() => {
    if (undone && requested && document.activeElement === document.body) dismissRef.current?.focus();
  }, [undone, requested]);

  const handleFocus = (event: FocusEvent<HTMLElement>) => {
    const from = event.relatedTarget;
    if (from instanceof HTMLElement && !event.currentTarget.contains(from)) returnTo.current = from;
    // Only keyboard focus pauses: a mouse click also focuses, and would hold the bar open for good.
    if (event.target.matches(":focus-visible")) setFocused(true);
  };

  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    const bar = event.currentTarget;
    // Switching windows blurs the button too, but it is still the active element.
    if (!bar.contains(event.relatedTarget) && !bar.contains(document.activeElement)) setFocused(false);
  };

  const dismiss = () => {
    if (returnTo.current?.isConnected) returnTo.current.focus();
    onClose("dismiss");
  };

  const button =
    "inline-flex min-h-(--atk-target-min) min-w-(--atk-target-min) items-center justify-center gap-2 rounded-md " +
    "bg-surface font-medium text-text hover:bg-surface-subtle " +
    "transition-[background-color] duration-(--atk-duration-fast) ease-(--atk-ease)";

  return (
    <section
      aria-label={t("undoBar.label")}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={handleFocus}
      onBlur={handleBlur}
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-strong bg-surface p-3 ps-4 text-start text-text shadow-(--atk-shadow-dialog)"
    >
      <div className="flex min-w-0 flex-1 basis-48 flex-col gap-0.5">
        <p className={`break-words font-medium ${undone ? "text-muted line-through" : ""}`}>
          <bdi dir={dir}>{action.message}</bdi>
        </p>
        {undone && <p className="text-sm">{t("undoBar.undone")}</p>}
        {duration !== null && (
          <Clock
            key={String(undone)}
            durationMs={duration}
            paused={hovered || focused || (requested && !undone)}
            visible={!undone}
            onEnd={() => onClose("timeout")}
          />
        )}
      </div>
      <div className="ms-auto flex items-center gap-2">
        {!undone && (
          <button
            type="button"
            onClick={() => {
              setRequested(true);
              onUndo(action.id);
            }}
            className={`${button} border border-border-strong px-4`}
          >
            {undoIcon}
            {t("undoBar.undo")}
            <span className="sr-only">
              {" "}
              <bdi dir={dir}>{action.message}</bdi>
            </span>
          </button>
        )}
        <button
          ref={dismissRef}
          type="button"
          onClick={dismiss}
          aria-label={t("undoBar.dismiss")}
          className={button}
        >
          {closeIcon}
        </button>
      </div>
    </section>
  );
}

export function UndoBar({ action, undone = false, ...rest }: UndoBarProps) {
  const { t } = useLocale();

  /* Announce a new action and the change to undone, derived while rendering like ActionReceipt. */
  const id = action?.id ?? null;
  const [heard, setHeard] = useState({ id, undone });
  const [announcement, setAnnouncement] = useState("");
  if (heard.id !== id || heard.undone !== undone) {
    setHeard({ id, undone });
    if (!action) setAnnouncement("");
    else if (undone) setAnnouncement(t("undoBar.undone"));
    else setAnnouncement(t("undoBar.announce", { message: action.message }));
  }

  return (
    <>
      {/* Always in the DOM, so screen readers are already listening when the bar appears. */}
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>
      {action && <Bar key={action.id} action={action} undone={undone} {...rest} />}
    </>
  );
}
