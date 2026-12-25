import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useLocale } from "../../i18n/useLocale";
import { iconProps } from "../shared/stepStatus";

export interface HandoffOption {
  id: string;
  /** Already localized, e.g. "Pay the December bill". */
  label: string;
  /** What choosing this means, already localized. */
  description?: string;
}

interface HandoffBase {
  /** Identifies the request. To ask again (say, a sign-in that didn't work), pass a new id. */
  id: string;
  /** What the agent needs, already localized, e.g. "Which bill should be paid?" */
  title: string;
  /** Why the agent can't go on by itself, already localized. */
  reason?: string;
  /** What the agent has already done, already localized. */
  soFar?: string;
}

export type HandoffRequest = HandoffBase &
  (
    | { /** Pick one of several ways forward. */ kind: "decide"; options: HandoffOption[] }
    | { /** Sign in on the service's own page. `service` is its name, `href` the sign-in page. */ kind: "signIn"; service: string; href: string }
    | { /** Answer yes or no about something the agent can't check. */ kind: "confirm" }
  );

export type HandoffResponse =
  | { kind: "decide"; optionId: string }
  | { kind: "signIn" }
  | { kind: "confirm"; confirmed: boolean };

export interface HandoffPromptProps {
  /** What the agent is waiting for, or `null`. Keep the component mounted either way. */
  request: HandoffRequest | null;
  /** The person answered. Each request is answered at most once. */
  onRespond: (id: string, response: HandoffResponse) => void;
  /** The person wants to end the task instead. Without it, there is no Stop button. */
  onStop?: (id: string) => void;
  /** Heading level, so the prompt fits the page outline. Defaults to 2. */
  headingLevel?: 2 | 3 | 4;
}

/* Raised hand: the agent has stopped. Not directional. */
const handIcon = (
  <svg {...iconProps}>
    <path d="M5 8.5V4a1 1 0 0 1 2 0v3.5M7 7V2.75a1 1 0 0 1 2 0V7M9 7.25V3.5a1 1 0 0 1 2 0v4M11 7.5V5.75a1 1 0 0 1 2 0V10a4.25 4.25 0 0 1-4.25 4.25c-1.6 0-2.5-.6-3.35-1.8L3 9.1a.95.95 0 0 1 1.5-1.15L5 8.5" />
  </svg>
);

/* "Opens elsewhere" arrow is directional, so it mirrors in RTL. */
const externalIcon = (
  <svg {...iconProps} className={`${iconProps.className} rtl:-scale-x-100`}>
    <path d="M6.5 3.5h-3v9h9v-3" />
    <path d="M9.25 2.75h4v4" />
    <path d="m13 3-5.5 5.5" />
  </svg>
);

const buttonBase =
  "inline-flex min-h-(--atk-target-min) min-w-(--atk-target-min) items-center justify-center gap-2 rounded-md px-4 py-2 font-medium " +
  "transition-[background-color] duration-(--atk-duration-fast) ease-(--atk-ease)";
const outlined = `${buttonBase} border border-border-strong bg-surface text-text hover:bg-surface-subtle`;
const filled = `${buttonBase} bg-accent text-on-accent`;

/** The link comes from the agent, so only web addresses are opened. `host` is what the person should check. */
function webAddress(href: string): { href: string; host: string } | null {
  try {
    const url = new URL(href);
    return url.protocol === "https:" || url.protocol === "http:" ? { href: url.href, host: url.host } : null;
  } catch {
    return null;
  }
}

function DecideForm({
  options,
  headingId,
  onPick,
}: {
  options: HandoffOption[];
  headingId: string;
  onPick: (optionId: string) => void;
}) {
  const { dir, t } = useLocale();
  const baseId = useId();
  const errorId = `${baseId}-error`;
  const firstRef = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (picked !== null) {
      onPick(picked);
      return;
    }
    setInvalid(true);
    firstRef.current?.focus();
  };

  return (
    <form noValidate onSubmit={submit} className="flex flex-col items-start gap-3">
      <fieldset
        aria-labelledby={headingId}
        aria-describedby={invalid ? errorId : undefined}
        className="flex w-full flex-col gap-2"
      >
        {options.map((option, i) => (
          <label
            key={option.id}
            className="flex min-h-(--atk-target-min) items-start gap-3 rounded-md border border-border p-3 has-checked:border-accent"
          >
            <input
              ref={i === 0 ? firstRef : undefined}
              type="radio"
              name={`${baseId}-option`}
              checked={picked === option.id}
              onChange={() => {
                setPicked(option.id);
                setInvalid(false);
              }}
              aria-labelledby={`${baseId}-${i}-label`}
              aria-describedby={option.description ? `${baseId}-${i}-description` : undefined}
              className="mt-1 size-4 shrink-0 accent-accent"
            />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span id={`${baseId}-${i}-label`} className="break-words font-medium">
                <bdi dir={dir}>{option.label}</bdi>
              </span>
              {option.description && (
                <span id={`${baseId}-${i}-description`} className="break-words text-sm text-muted">
                  <bdi dir={dir}>{option.description}</bdi>
                </span>
              )}
            </span>
          </label>
        ))}
        {invalid && (
          <p id={errorId} className="text-sm font-medium text-risk-high">
            {t("handoffPrompt.errorPick")}
          </p>
        )}
      </fieldset>
      <button type="submit" className={filled}>
        {t("handoffPrompt.submit")}
      </button>
    </form>
  );
}

function SignIn({ service, href, onDone }: { service: string; href: string; onDone: () => void }) {
  const { t } = useLocale();
  const address = webAddress(href);

  if (!address) {
    return <p className="rounded-md bg-risk-high-bg p-3 text-sm text-risk-high">{t("handoffPrompt.badAddress")}</p>;
  }

  /* Without vars, t() leaves the placeholder in place, so names and addresses can sit in their own <bdi>. */
  const [linkBefore = "", linkAfter = ""] = t("handoffPrompt.signIn").split("{service}");
  const [hostBefore = "", hostAfter = ""] = t("handoffPrompt.checkAddress").split("{host}");
  return (
    <div className="flex flex-col gap-3">
      <p className="break-words rounded-md bg-surface-subtle p-3 text-sm">
        {hostBefore}
        <bdi dir="ltr" className="break-words font-mono font-medium">
          {address.host}
        </bdi>
        {hostAfter}
      </p>
      <div className="flex flex-wrap gap-2">
        <a href={address.href} target="_blank" rel="noopener noreferrer" className={filled}>
          <span>
            {linkBefore}
            <bdi>{service}</bdi>
            {linkAfter}
          </span>
          {externalIcon}
          <span className="sr-only"> {t("handoffPrompt.newTab")}</span>
        </a>
        <button type="button" onClick={onDone} className={outlined}>
          {t("handoffPrompt.signedIn")}
        </button>
      </div>
    </div>
  );
}

export function HandoffPrompt({ request, onRespond, onStop, headingLevel = 2 }: HandoffPromptProps) {
  const { dir, t } = useLocale();
  const headingId = useId();
  const Heading = `h${headingLevel}` as const;
  const rootRef = useRef<HTMLDivElement>(null);
  const hadFocus = useRef(false);

  /* Announce a new request, not one that is already on screen. Derived while rendering, like ActionTimeline. */
  const id = request?.id ?? null;
  const [heard, setHeard] = useState(id);
  const [answered, setAnswered] = useState<{ id: string; stopped: boolean } | null>(null);
  const [announcement, setAnnouncement] = useState("");
  if (heard !== id) {
    setHeard(id);
    if (request) setAnnouncement(t("handoffPrompt.announce", { title: request.title }));
  }

  const done = answered !== null && answered.id === id;

  /* Answering removes the controls. Keep the keyboard position here instead of at the top of the page. */
  useEffect(() => {
    if (hadFocus.current && document.activeElement === document.body) rootRef.current?.focus();
    hadFocus.current = false;
  }, [id, done]);

  const finish = (stopped: boolean) => {
    if (id === null) return;
    hadFocus.current = rootRef.current?.contains(document.activeElement) ?? false;
    setAnswered({ id, stopped });
    setAnnouncement(stopped ? t("handoffPrompt.stopSent") : t("handoffPrompt.sent"));
  };

  const respond = (response: HandoffResponse) => {
    if (id === null) return;
    finish(false);
    onRespond(id, response);
  };

  return (
    <div ref={rootRef} tabIndex={-1} className="outline-none">
      {/* Always in the DOM, so screen readers are already listening when the agent stops. */}
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>
      {request && (
        <section
          key={request.id}
          aria-labelledby={headingId}
          data-kind={request.kind}
          className="flex flex-col gap-4 rounded-lg border border-border-strong bg-surface p-6 text-start text-text shadow-(--atk-shadow-card)"
        >
          <header className="flex flex-col gap-2">
            <p className="flex items-center gap-1.5 text-sm font-medium text-accent">
              {handIcon}
              {t("handoffPrompt.eyebrow")}
            </p>
            <Heading id={headingId} className="break-words text-xl font-semibold leading-tight">
              <bdi dir={dir}>{request.title}</bdi>
            </Heading>
            {request.reason && (
              <p className="break-words">
                <bdi dir={dir}>{request.reason}</bdi>
              </p>
            )}
            {request.soFar && (
              <p className="break-words text-sm text-muted">
                {t("handoffPrompt.soFar")} <bdi dir={dir}>{request.soFar}</bdi>
              </p>
            )}
          </header>

          {done ? (
            <p className="rounded-md bg-surface-subtle p-3 text-sm">
              {answered.stopped ? t("handoffPrompt.stopSent") : t("handoffPrompt.sent")}
            </p>
          ) : (
            <>
              {request.kind === "decide" && (
                <DecideForm
                  options={request.options}
                  headingId={headingId}
                  onPick={(optionId) => respond({ kind: "decide", optionId })}
                />
              )}
              {request.kind === "signIn" && (
                <SignIn service={request.service} href={request.href} onDone={() => respond({ kind: "signIn" })} />
              )}
              {request.kind === "confirm" && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => respond({ kind: "confirm", confirmed: true })} className={outlined}>
                    {t("handoffPrompt.yes")}
                  </button>
                  <button type="button" onClick={() => respond({ kind: "confirm", confirmed: false })} className={outlined}>
                    {t("handoffPrompt.no")}
                  </button>
                </div>
              )}
              {onStop && (
                <div className="border-t border-border pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      finish(true);
                      onStop(request.id);
                    }}
                    className={outlined}
                  >
                    {t("handoffPrompt.stop")}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
