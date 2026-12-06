import { useEffect, useId, useRef } from "react";
import { useLocale } from "../../i18n/useLocale";
import type { RiskLevel } from "../../types";
import { RiskBadge } from "../RiskBadge";

export interface ConfirmActionAmount {
  value: number;
  /** ISO 4217 code, e.g. "IDR". Formatted with the active locale. */
  currency: string;
}

export interface ConfirmActionProps {
  /** Whether the dialog is shown. Controlled: close it from `onConfirm` / `onCancel`. */
  open: boolean;
  /** The action in a few words, already localized, e.g. "Pay the electricity bill". */
  title: string;
  /** What will happen, in one or two plain sentences. Already localized. */
  description?: string;
  /** Where the action lands: an account, a recipient, a system. Already localized. */
  target?: string;
  /** Money involved, if any. */
  amount?: ConfirmActionAmount;
  risk: RiskLevel;
  /** Whether the action can be undone after it runs. */
  reversible: boolean;
  /** How to undo it, shown when `reversible` is true, e.g. "You can cancel it from the receipt for 24 hours." */
  undoHint?: string;
  /** Specific verb for the confirm button, e.g. "Pay now". Defaults to "Continue". */
  confirmLabel?: string;
  onConfirm: () => void;
  /** Called on the Cancel button, on `Esc`, and when the dialog is dismissed any other way. */
  onCancel: () => void;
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

export function ConfirmAction({
  open,
  title,
  description,
  target,
  amount,
  risk,
  reversible,
  undoHint,
  confirmLabel,
  onConfirm,
  onCancel,
}: ConfirmActionProps) {
  const { locale, dir, t } = useLocale();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const openRef = useRef(open);
  const onCancelRef = useRef(onCancel);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    onCancelRef.current = onCancel;
  }, [onCancel]);

  useEffect(() => {
    openRef.current = open;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
      // Always start on the safe option, so a stray Enter never confirms.
      cancelRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // If the component unmounts while open, still hand focus back.
  useEffect(() => () => returnFocusRef.current?.focus(), []);

  const handleClose = () => {
    // The dialog closed without the parent asking (Esc, or the browser's close request): treat it as Cancel.
    if (openRef.current) onCancelRef.current();
    returnFocusRef.current?.focus();
    returnFocusRef.current = null;
  };

  const formattedAmount =
    amount &&
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: amount.currency,
      ...(Number.isInteger(amount.value) && { minimumFractionDigits: 0, maximumFractionDigits: 0 }),
    }).format(amount.value);

  const confirmTone =
    risk === "high" ? "bg-risk-high text-on-risk-high" : "bg-accent text-on-accent";
  const button =
    "inline-flex min-h-(--atk-target-min) min-w-(--atk-target-min) items-center justify-center rounded-md px-4 font-medium " +
    "transition-[filter,background-color] duration-(--atk-duration-fast) ease-(--atk-ease)";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onClose={handleClose}
      data-risk={risk}
      className={[
        "m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto",
        "rounded-lg border border-border bg-surface p-6 text-start text-text shadow-(--atk-shadow-dialog)",
        "backdrop:bg-scrim",
      ].join(" ")}
    >
      <div className="flex flex-col gap-4">
        <header className="flex flex-col items-start gap-2">
          <p className="text-sm text-muted">{t("confirmAction.eyebrow")}</p>
          <h2 id={titleId} className="text-xl font-semibold leading-tight">
            <bdi dir={dir}>{title}</bdi>
          </h2>
          <RiskBadge risk={risk} />
        </header>

        <dl className="flex flex-col gap-3 rounded-md bg-surface-subtle p-4">
          {description && (
            <div className="flex flex-col gap-0.5">
              <dt className="text-sm text-muted">{t("confirmAction.whatHappens")}</dt>
              <dd id={descId}>
                <bdi dir={dir}>{description}</bdi>
              </dd>
            </div>
          )}
          {target && (
            <div className="flex flex-col gap-0.5">
              <dt className="text-sm text-muted">{t("confirmAction.target")}</dt>
              <dd className="break-words">
                <bdi dir={dir}>{target}</bdi>
              </dd>
            </div>
          )}
          {formattedAmount && (
            <div className="flex flex-col gap-0.5">
              <dt className="text-sm text-muted">{t("confirmAction.amount")}</dt>
              <dd className="text-lg font-semibold tabular-nums">
                <bdi>{formattedAmount}</bdi>
              </dd>
            </div>
          )}
          <div className="flex flex-col gap-0.5">
            <dt className="text-sm text-muted">{t("confirmAction.undo")}</dt>
            <dd className="flex flex-col gap-0.5">
              <span className="flex items-center gap-1.5 font-medium">
                {reversible ? (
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
                {reversible ? t("confirmAction.reversibleYes") : t("confirmAction.reversibleNo")}
              </span>
              {reversible && undoHint && (
                <span className="text-sm text-muted">
                  <bdi dir={dir}>{undoHint}</bdi>
                </span>
              )}
            </dd>
          </div>
        </dl>

        {!reversible && (
          <p className="flex items-start gap-2 rounded-md border border-transparent bg-risk-high-bg p-3 text-sm text-risk-high">
            <svg {...icon} className={`${icon.className} mt-0.5`}>
              <path d="M8 1.75 14.5 13.5h-13L8 1.75Z" />
              <path d="M8 6v3.5" />
              <path d="M8 11.5v.01" />
            </svg>
            <span>{t("confirmAction.irreversibleWarning")}</span>
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-3">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className={`${button} border border-border-strong bg-surface text-text hover:bg-surface-subtle`}
          >
            {t("confirmAction.cancel")}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`${button} border border-transparent hover:brightness-110 ${confirmTone}`}
          >
            <bdi dir={dir}>{confirmLabel ?? t("confirmAction.confirm")}</bdi>
          </button>
        </div>
      </div>
    </dialog>
  );
}
