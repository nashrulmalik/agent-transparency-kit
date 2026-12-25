import { useState } from "react";
import { expect, fn } from "storybook/test";
import preview from "../../../.storybook/preview";
import { ltr } from "../../i18n/bidi";
import { createT, useLocale, type Locale } from "../../i18n/useLocale";
import { AssumptionNote, type Assumption, type AssumptionNoteProps } from "./AssumptionNote";

/* Dummy, per-locale demo copy. In an app this comes from the agent, already localized. */
type Copy = Required<Pick<Assumption, "text" | "reason">> & { options?: string[] };
const demo: Record<Locale, { add: string; office: Copy & { options: string[] }; folder: Copy; long: Copy }> = {
  en: {
    add: "Let the agent continue",
    office: {
      text: "You meant the Jakarta office.",
      reason: "Your last three electricity bills were for this office.",
      options: ["Bandung office", "Surabaya office"],
    },
    folder: {
      text: "The receipt should go to your Finance folder.",
      reason: "That is where last month's receipt is.",
    },
    long: {
      text: "The electricity, water and internet bills for the Jakarta office and the two branch offices should all be paid from the main business account, not from the accounts of the branches.",
      reason:
        "Last month all three were paid from the main business account, and the branch accounts have not been used for utilities since the beginning of the year.",
      options: ["Pay each branch office's bills from its own account, and only the Jakarta office's bills from the main business account"],
    },
  },
  id: {
    add: "Biarkan agen melanjutkan",
    office: {
      text: "Yang Anda maksud adalah kantor Jakarta.",
      reason: "Tiga tagihan listrik terakhir Anda untuk kantor ini.",
      options: ["Kantor Bandung", "Kantor Surabaya"],
    },
    folder: {
      text: "Bukti bayar disimpan di folder Keuangan Anda.",
      reason: "Bukti bayar bulan lalu ada di sana.",
    },
    long: {
      text: "Tagihan listrik, air, dan internet untuk kantor Jakarta dan dua kantor cabang semuanya dibayar dari rekening bisnis utama, bukan dari rekening masing-masing cabang.",
      reason:
        "Bulan lalu ketiganya dibayar dari rekening bisnis utama, dan rekening cabang belum pernah dipakai untuk tagihan utilitas sejak awal tahun.",
      options: ["Bayar tagihan tiap cabang dari rekeningnya sendiri, dan hanya tagihan kantor Jakarta dari rekening bisnis utama"],
    },
  },
  ar: {
    add: "دع الوكيل يتابع",
    office: {
      text: "تقصد مكتب جاكرتا.",
      reason: `آخر ثلاث فواتير من ${ltr("Example Power Co.")} كانت لهذا المكتب.`,
      options: ["مكتب باندونغ", "مكتب سورابايا"],
    },
    folder: {
      text: "يُحفظ الإيصال في مجلد المالية.",
      reason: "إيصال الشهر الماضي محفوظ هناك.",
    },
    long: {
      text: "تُدفع فواتير الكهرباء والمياه والإنترنت لمكتب جاكرتا والفرعين الآخرين كلها من حساب العمل الرئيسي، وليس من حسابات الفروع.",
      reason: "في الشهر الماضي دُفعت الفواتير الثلاث من حساب العمل الرئيسي، ولم تُستخدم حسابات الفروع لدفع فواتير المرافق منذ بداية العام.",
      options: ["دفع فواتير كل فرع من حسابه الخاص، وفواتير مكتب جاكرتا فقط من حساب العمل الرئيسي"],
    },
  },
};

type DemoArgs = Pick<AssumptionNoteProps, "onCorrect" | "onConfirm"> & {
  scenario?: "open" | "answered" | "empty" | "long";
  readOnly?: boolean;
};

type Answers = Record<string, Pick<Assumption, "status" | "correction">>;

function Note({ scenario = "open", readOnly = false, onCorrect, onConfirm }: DemoArgs) {
  const { locale } = useLocale();
  const copy = demo[locale];
  const [started, setStarted] = useState(scenario !== "empty");
  const [answers, setAnswers] = useState<Answers>(
    scenario === "answered"
      ? { office: { status: "corrected", correction: copy.office.options[0] }, folder: { status: "confirmed" } }
      : {},
  );
  const items: Assumption[] =
    scenario === "long"
      ? [{ id: "long", ...copy.long }]
      : [
          { id: "office", ...copy.office },
          { id: "folder", ...copy.folder },
        ];

  return (
    <div className="flex max-w-2xl flex-col items-start gap-4">
      {/* Stands in for the agent reaching a point where it has to guess. */}
      {scenario === "empty" && (
        <button
          type="button"
          onClick={() => setStarted(true)}
          className="min-h-(--atk-target-min) rounded-md border border-border-strong bg-surface px-4 font-medium text-text"
        >
          {copy.add}
        </button>
      )}
      <div className="w-full">
        <AssumptionNote
          assumptions={started ? items.map((item) => ({ ...item, ...answers[item.id] })) : []}
          onCorrect={
            readOnly
              ? undefined
              : (id, correction) => {
                  onCorrect?.(id, correction);
                  setAnswers({ ...answers, [id]: { status: "corrected", correction } });
                }
          }
          onConfirm={
            readOnly
              ? undefined
              : (id) => {
                  onConfirm?.(id);
                  setAnswers({ ...answers, [id]: { status: "confirmed" } });
                }
          }
        />
      </div>
    </div>
  );
}

/* Remount when the locale or scenario changes, so the demo answers match the language. */
function Demo(args: DemoArgs) {
  const { locale } = useLocale();
  return <Note key={`${locale}-${args.scenario}`} {...args} />;
}

/* Play functions read labels from the catalog, so they pass in every locale. */
const labels = (globals: Record<string, unknown>) => {
  const locale = (globals.locale as Locale | undefined) ?? "en";
  const t = createT(locale);
  const copy = demo[locale];
  return {
    t,
    copy,
    change: (item: Copy) => `${t("assumptionNote.change")} ${item.text}`,
    confirm: (item: Copy) => `${t("assumptionNote.confirm")} ${item.text}`,
  };
};

const meta = preview.meta({
  title: "Components/AssumptionNote",
  component: Demo,
  args: { scenario: "open", readOnly: false, onCorrect: fn(), onConfirm: fn() },
  argTypes: { scenario: { control: "inline-radio", options: ["open", "answered", "empty", "long"] } },
});

/** Two assumptions, each with its reason. Nothing is announced: they were already on screen. */
export const Default = meta.story({
  play: async ({ canvas, globals }) => {
    const { t } = labels(globals);
    await expect(canvas.getAllByText(t("assumptionNote.status.open"))).toHaveLength(2);
    await expect(canvas.getByRole("status")).toBeEmptyDOMElement();
  },
});

/** Pick one of the alternatives. Focus returns to Change and the correction is announced. */
export const CorrectWithOption = meta.story({
  play: async ({ args, canvas, globals, userEvent }) => {
    const { t, copy, change } = labels(globals);
    const button = canvas.getByRole("button", { name: change(copy.office) });
    await userEvent.click(button);
    await expect(button).toHaveAttribute("aria-expanded", "true");
    const answer = copy.office.options[1];
    await expect(canvas.getByRole("radio", { name: copy.office.options[0] })).toHaveFocus();
    await userEvent.click(canvas.getByRole("radio", { name: answer }));
    await userEvent.click(canvas.getByRole("button", { name: t("assumptionNote.save") }));
    await expect(args.onCorrect).toHaveBeenCalledTimes(1);
    await expect(args.onCorrect).toHaveBeenCalledWith("office", answer);
    await expect(canvas.getByRole("status").textContent).toBe(t("assumptionNote.announceCorrected", { answer }));
    await expect(button).toHaveFocus();
    await expect(button).toHaveAttribute("aria-expanded", "false");
  },
});

/** The alternatives can be wrong too: "Something else" asks for the person's own words. */
export const CorrectInOwnWords = meta.story({
  play: async ({ args, canvas, globals, userEvent }) => {
    const { t, copy, change } = labels(globals);
    await userEvent.click(canvas.getByRole("button", { name: change(copy.office) }));
    await userEvent.click(canvas.getByRole("radio", { name: t("assumptionNote.other") }));
    await userEvent.type(canvas.getByRole("textbox", { name: t("assumptionNote.answer") }), "  Medan  {Enter}");
    await expect(args.onCorrect).toHaveBeenCalledWith("office", "Medan");
    await expect(canvas.getByText("Medan")).toBeVisible();
  },
});

/** Saving without an answer shows an error and does not report anything. The form stays open. */
export const MissingAnswer = meta.story({
  play: async ({ args, canvas, globals, userEvent }) => {
    const { t, copy, change } = labels(globals);
    await userEvent.click(canvas.getByRole("button", { name: change(copy.folder) }));
    const field = canvas.getByRole("textbox", { name: t("assumptionNote.question") });
    await expect(field).toHaveFocus();
    await userEvent.click(canvas.getByRole("button", { name: t("assumptionNote.save") }));
    await expect(field).toHaveFocus();
    await expect(field).toBeInvalid();
    await expect(field).toHaveAccessibleDescription(t("assumptionNote.errorText"));
    await expect(args.onCorrect).not.toHaveBeenCalled();
  },
});

/** The same with alternatives: none is preselected, so saving asks for a choice. */
export const NothingPicked = meta.story({
  play: async ({ args, canvas, globals, userEvent }) => {
    const { t, copy, change } = labels(globals);
    await userEvent.click(canvas.getByRole("button", { name: change(copy.office) }));
    await userEvent.click(canvas.getByRole("button", { name: t("assumptionNote.save") }));
    await expect(canvas.getByRole("group")).toHaveAccessibleDescription(t("assumptionNote.errorPick"));
    await expect(args.onCorrect).not.toHaveBeenCalled();
  },
});

/** Cancel closes the form without reporting anything. */
export const CancelChange = meta.story({
  play: async ({ args, canvas, globals, userEvent }) => {
    const { t, copy, change } = labels(globals);
    const button = canvas.getByRole("button", { name: change(copy.office) });
    await userEvent.click(button);
    await userEvent.click(canvas.getByRole("button", { name: t("assumptionNote.cancel") }));
    await expect(canvas.queryByRole("radio")).toBeNull();
    await expect(button).toHaveFocus();
    await expect(args.onCorrect).not.toHaveBeenCalled();
  },
});

/** Confirming settles the assumption and is announced. It can still be changed. */
export const Confirm = meta.story({
  play: async ({ args, canvas, globals, userEvent }) => {
    const { t, copy, change, confirm } = labels(globals);
    await userEvent.click(canvas.getByRole("button", { name: confirm(copy.office) }));
    await expect(args.onConfirm).toHaveBeenCalledTimes(1);
    await expect(args.onConfirm).toHaveBeenCalledWith("office");
    await expect(canvas.getByText(t("assumptionNote.status.confirmed"))).toBeVisible();
    await expect(canvas.queryByRole("button", { name: confirm(copy.office) })).toBeNull();
    await expect(canvas.getByRole("button", { name: change(copy.office) })).toHaveFocus();
    await expect(canvas.getByRole("status").textContent).toBe(
      t("assumptionNote.announceConfirmed", { text: copy.office.text }),
    );
  },
});

/** Nothing shown until the agent has to guess; then the new assumptions are announced. */
export const Empty = meta.story({
  args: { scenario: "empty" },
  play: async ({ canvas, globals, userEvent }) => {
    const { copy } = labels(globals);
    await expect(canvas.queryByRole("list")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: copy.add }));
    await expect(canvas.getAllByRole("listitem")).toHaveLength(2);
    await expect(canvas.getByRole("status")).toHaveTextContent(copy.folder.text);
  },
});

/** One corrected, one confirmed. */
export const Answered = meta.story({
  args: { scenario: "answered" },
  play: async ({ canvas, globals }) => {
    const { t } = labels(globals);
    await expect(canvas.getByText(t("assumptionNote.status.corrected"))).toBeVisible();
    await expect(canvas.getByText(t("assumptionNote.status.confirmed"))).toBeVisible();
    await expect(canvas.getByRole("status")).toBeEmptyDOMElement();
  },
});

/** Without callbacks the note only informs. */
export const ReadOnly = meta.story({
  args: { readOnly: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull();
  },
});

export const LongText = meta.story({ args: { scenario: "long" } });

export const Indonesian = meta.story({ globals: { locale: "id" } });

export const ArabicRTL = meta.story({ name: "Arabic (RTL)", globals: { locale: "ar" } });

export const ArabicAnswered = meta.story({
  name: "Arabic (RTL), answered",
  globals: { locale: "ar" },
  args: { scenario: "answered" },
});

export const Dark = meta.story({ globals: { theme: "dark" } });

export const DarkForm = meta.story({
  name: "Dark, form with an error",
  globals: { theme: "dark" },
  play: async ({ canvas, globals, userEvent }) => {
    const { t, copy, change } = labels(globals);
    await userEvent.click(canvas.getByRole("button", { name: change(copy.office) }));
    await userEvent.click(canvas.getByRole("button", { name: t("assumptionNote.save") }));
    await expect(canvas.getByText(t("assumptionNote.errorPick"))).toBeVisible();
  },
});

export const DarkArabic = meta.story({
  name: "Dark, Arabic (RTL)",
  globals: { theme: "dark", locale: "ar" },
});
