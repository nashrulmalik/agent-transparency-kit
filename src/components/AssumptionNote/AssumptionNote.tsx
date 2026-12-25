import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useLocale, type TFunction } from "../../i18n/useLocale";
import { iconProps, statusIcons } from "../shared/stepStatus";

export type AssumptionStatus = "open" | "confirmed" | "corrected";

export interface Assumption {
  id: string;
  /** What the agent assumed, as a full sentence, already localized, e.g. "You meant the Jakarta office." */
  text: string;
  /** Why the agent assumed it, already localized, e.g. "Your last three bills were for this office." */
  reason?: string;
  /** Likely alternatives to pick from, already localized. The person can always write something else. */
  options?: string[];
  /** Defaults to "open": the person has not said anything about it yet. */
  status?: AssumptionStatus;
  /** What the person said instead, shown when `status` is "corrected". */
  correction?: string;
}

export interface AssumptionNoteProps {
  /** The assumptions behind the agent's work. An empty list shows nothing; keep the component mounted. */
  assumptions: Assumption[];
  /** The person corrected an assumption: one of its `options`, or their own words. Without it, there is no Change button. */
  onCorrect?: (id: string, answer: string) => void;
  /** The person says an assumption is right. Without it, there is no confirm button. */
  onConfirm?: (id: string) => void;
  /** Heading level, so the note fits the page outline. Defaults to 2. */
  headingLevel?: 2 | 3 | 4;
}

/* Question mark in a circle: not settled yet. Arabic mirrors its question mark (؟), so this one flips in RTL. */
const openIcon = (
  <svg {...iconProps} className={`${iconProps.className} rtl:-scale-x-100`}>
    <circle cx="8" cy="8" r="6.25" />
    <path d="M6.25 6.25a1.75 1.75 0 1 1 2.6 1.53c-.5.28-.85.62-.85 1.22" />
    <path d="M8 11.25v.01" />
  </svg>
);

/* Pencil is not directional. */
const correctedIcon = (
  <svg {...iconProps}>
    <path d="m10.5 2.75 2.75 2.75-7.5 7.5-3.25.5.5-3.25Z" />
    <path d="m9 4.25 2.75 2.75" />
  </svg>
);

const statusVisual: Record<AssumptionStatus, { icon: ReactNode; tone: string }> = {
  open: { icon: openIcon, tone: "text-muted" },
  confirmed: { icon: <svg {...iconProps}>{statusIcons.done}</svg>, tone: "text-status-done" },
  corrected: { icon: correctedIcon, tone: "text-text" },
};

const buttonBase =
  "inline-flex min-h-(--atk-target-min) min-w-(--atk-target-min) items-center justify-center rounded-md px-4 text-sm font-medium " +
  "transition-[background-color] duration-(--atk-duration-fast) ease-(--atk-ease)";
const outlined = `${buttonBase} border border-border-strong bg-surface text-text hover:bg-surface-subtle`;
const filled = `${buttonBase} bg-accent text-on-accent`;

interface CorrectionFormProps {
  id: string;
  options: string[];
  onSave: (answer: string) => void;
  onCancel: () => void;
}

function CorrectionForm({ id, options, onSave, onCancel }: CorrectionFormProps) {
  const { dir, t } = useLocale();
  const baseId = useId();
  const errorId = `${baseId}-error`;
  const formRef = useRef<HTMLFormElement>(null);
  const textRef = useRef<HTMLInputElement>(null);
  /* Index of the picked option; options.length is "Something else"; null is nothing picked yet. */
  const [picked, setPicked] = useState<number | null>(options.length === 0 ? 0 : null);
  const [text, setText] = useState("");
  const [invalid, setInvalid] = useState(false);
  const writing = picked === options.length;

  /* The person asked for the form, so focus goes to its first field. */
  useEffect(() => {
    formRef.current?.querySelector("input")?.focus();
  }, []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const answer = writing ? text.trim() : picked === null ? "" : options[picked];
    if (answer) {
      onSave(answer);
      return;
    }
    setInvalid(true);
    (writing ? textRef.current : formRef.current?.querySelector("input"))?.focus();
  };

  const error = invalid && (
    <p id={errorId} className="text-sm font-medium text-risk-high">
      {writing ? t("assumptionNote.errorText") : t("assumptionNote.errorPick")}
    </p>
  );

  const textField = (label: string) => (
    <div className="flex flex-col gap-1">
      <label htmlFor={`${baseId}-text`} className="text-sm font-medium">
        {label}
      </label>
      <input
        ref={textRef}
        id={`${baseId}-text`}
        type="text"
        autoComplete="off"
        // The person may answer in another script; an empty field follows the page.
        dir={text ? "auto" : dir}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setInvalid(false);
        }}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? errorId : undefined}
        className="min-h-(--atk-target-min) w-full rounded-md border border-border-strong bg-surface px-3 text-text"
      />
      {error}
    </div>
  );

  return (
    <form
      ref={formRef}
      id={id}
      noValidate
      onSubmit={submit}
      className="flex flex-col gap-3 rounded-md bg-surface-subtle p-4"
    >
      {options.length === 0 ? (
        textField(t("assumptionNote.question"))
      ) : (
        <>
          <fieldset aria-describedby={invalid && !writing ? errorId : undefined} className="flex flex-col">
            <legend className="text-sm font-medium">{t("assumptionNote.question")}</legend>
            {[...options, null].map((option, i) => (
              <label key={i} className="flex min-h-(--atk-target-min) items-center gap-3">
                <input
                  type="radio"
                  name={`${baseId}-option`}
                  checked={picked === i}
                  onChange={() => {
                    setPicked(i);
                    setInvalid(false);
                  }}
                  className="size-4 shrink-0 accent-accent"
                />
                <span className="min-w-0 break-words">
                  {option === null ? t("assumptionNote.other") : <bdi dir={dir}>{option}</bdi>}
                </span>
              </label>
            ))}
            {!writing && error}
          </fieldset>
          {writing && textField(t("assumptionNote.answer"))}
        </>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={filled}>
          {t("assumptionNote.save")}
        </button>
        <button type="button" onClick={onCancel} className={outlined}>
          {t("assumptionNote.cancel")}
        </button>
      </div>
    </form>
  );
}

const keyOf = ({ status = "open", correction = "" }: Assumption) => `${status}:${correction}`;

/** What changed since the last render, as sentences: new assumptions, confirmations and corrections. */
function describeChanges(assumptions: Assumption[], heard: Record<string, string>, t: TFunction): string {
  return assumptions
    .filter((a) => heard[a.id] !== keyOf(a))
    .map((a) => {
      if (a.status === "confirmed") return t("assumptionNote.announceConfirmed", { text: a.text });
      if (a.status === "corrected") return t("assumptionNote.announceCorrected", { answer: a.correction ?? "" });
      return t("assumptionNote.announceNew", { text: a.text });
    })
    .join(" ");
}

export function AssumptionNote({ assumptions, onCorrect, onConfirm, headingLevel = 2 }: AssumptionNoteProps) {
  const { dir, t } = useLocale();
  const baseId = useId();
  const headingId = `${baseId}-heading`;
  const Heading = `h${headingLevel}` as const;
  const [editing, setEditing] = useState<string | null>(null);
  const changeButtons = useRef(new Map<string, HTMLButtonElement>());

  /* Announce changes, not what is already on screen. Derived while rendering, like ActionTimeline. */
  const current = Object.fromEntries(assumptions.map((a) => [a.id, keyOf(a)]));
  const [heard, setHeard] = useState(current);
  const [announcement, setAnnouncement] = useState("");
  if (JSON.stringify(heard) !== JSON.stringify(current)) {
    setHeard(current);
    setAnnouncement(describeChanges(assumptions, heard, t));
  }

  /* The form and the confirm button go away once used; Change stays, so focus goes there. */
  const finish = (id: string) => {
    setEditing(null);
    changeButtons.current.get(id)?.focus();
  };

  return (
    <>
      {/* Always in the DOM, so screen readers are already listening when an assumption arrives. */}
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>
      {assumptions.length > 0 && (
        <section
          aria-labelledby={headingId}
          className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-6 text-start text-text shadow-(--atk-shadow-card)"
        >
          <header className="flex flex-col gap-1">
            <Heading id={headingId} className="text-lg font-semibold leading-tight">
              {t("assumptionNote.heading")}
            </Heading>
            {onCorrect && <p className="text-sm text-muted">{t("assumptionNote.intro")}</p>}
          </header>

          {/* role="list" keeps list semantics in Safari, which drops them with list-style: none. */}
          <ul role="list" className="flex list-none flex-col gap-3 p-0">
            {assumptions.map((assumption, index) => {
              const { id, text, reason, options = [], status = "open", correction } = assumption;
              const formId = `${baseId}-form-${index}`;
              const open = editing === id && onCorrect !== undefined;
              const { icon, tone } = statusVisual[status];
              const target = (
                <span className="sr-only">
                  {" "}
                  <bdi dir={dir}>{text}</bdi>
                </span>
              );
              return (
                <li
                  key={id}
                  data-status={status}
                  className="flex flex-col gap-3 rounded-md border border-border p-4"
                >
                  <div className="flex flex-col gap-1">
                    <p className={`break-words font-medium ${status === "corrected" ? "text-muted line-through" : ""}`}>
                      <bdi dir={dir}>{text}</bdi>
                    </p>
                    {status === "corrected" && correction && (
                      <p className="break-words font-medium">
                        <span className="text-sm font-normal text-muted">{t("assumptionNote.instead")}</span>{" "}
                        {/* The person's own words: their direction is not known. */}
                        <bdi>{correction}</bdi>
                      </p>
                    )}
                    {reason && status !== "corrected" && (
                      <p className="break-words text-sm text-muted">
                        {t("assumptionNote.reason")} <bdi dir={dir}>{reason}</bdi>
                      </p>
                    )}
                    <p className={`flex items-center gap-1.5 text-sm font-medium ${tone}`}>
                      {icon}
                      {t(`assumptionNote.status.${status}`)}
                    </p>
                  </div>

                  {(onCorrect || (onConfirm && status === "open")) && (
                    <div className="flex flex-wrap gap-2">
                      {onConfirm && status === "open" && (
                        <button
                          type="button"
                          onClick={() => {
                            finish(id);
                            onConfirm(id);
                          }}
                          className={outlined}
                        >
                          {t("assumptionNote.confirm")}
                          {target}
                        </button>
                      )}
                      {onCorrect && (
                        <button
                          ref={(node) => {
                            if (node) changeButtons.current.set(id, node);
                            else changeButtons.current.delete(id);
                          }}
                          type="button"
                          aria-expanded={open}
                          aria-controls={open ? formId : undefined}
                          onClick={() => setEditing(open ? null : id)}
                          className={outlined}
                        >
                          {t("assumptionNote.change")}
                          {target}
                        </button>
                      )}
                    </div>
                  )}

                  {open && (
                    <CorrectionForm
                      id={formId}
                      options={options}
                      onCancel={() => finish(id)}
                      onSave={(answer) => {
                        finish(id);
                        onCorrect(id, answer);
                      }}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}
