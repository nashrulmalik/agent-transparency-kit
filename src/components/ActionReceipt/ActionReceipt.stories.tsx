import { useState } from "react";
import { expect, fn } from "storybook/test";
import preview from "../../../.storybook/preview";
import { ltr } from "../../i18n/bidi";
import { createT, useLocale, type Locale } from "../../i18n/useLocale";
import type { AgentStep, StepStatus } from "../../types";
import { ActionReceipt, type ActionReceiptProps } from "./ActionReceipt";

/*
 * Dummy, per-locale demo copy for the bill-payment scenario. In an app this
 * comes from the agent, already localized; the component never invents it.
 * Amounts use a different currency per locale to exercise Intl and <bdi>.
 */
type StepCopy = { title: string; detail: string };
const demo: Record<
  Locale,
  {
    goal: string;
    steps: [StepCopy, StepCopy, StepCopy];
    payFailed: string;
    amount: NonNullable<ActionReceiptProps["amount"]>;
    changes: NonNullable<ActionReceiptProps["changes"]>;
    links: NonNullable<ActionReceiptProps["links"]>;
    undoHint: string;
    noUndoHint: string;
    long: { goal: string; step: StepCopy; change: { label: string; value: string } };
  }
> = {
  en: {
    goal: "Pay this month's electricity bill",
    steps: [
      { title: "Find the latest bill in your email", detail: "Found a bill from Example Power Co. dated 1 December." },
      { title: "Compare it with last month's bill", detail: "About the same as last month." },
      { title: "Pay the bill from your main account", detail: "Example Power Co. · customer no. 0000-0000" },
    ],
    payFailed: "The provider's payment page did not respond. Nothing was paid.",
    amount: { value: 50, currency: "USD" },
    changes: [
      { label: "Paid to", value: "Example Power Co. · customer no. 0000-0000" },
      { label: "Paid from", value: "Main account · 0000-0000" },
    ],
    links: [
      { label: "View the paid bill", href: "#bill" },
      { label: "Open the payment in your bank", href: "#bank" },
    ],
    undoHint: "Example Power Co. lets you cancel a payment within 24 hours. The money goes back to your main account.",
    noUndoHint: "To question this payment, contact Example Power Co. and quote the reference.",
    long: {
      goal: "Pay the electricity, water and internet bills for the Jakarta office and the two branch offices, then file the receipts",
      step: {
        title: "Pay all three bills in a row from the main business account, then save the receipts to the shared Finance folder",
        detail:
          "Example Power Co. · Example Water Utility · Example Internet Provider · customer no. 0000-0000, 1111-1111, 2222-2222",
      },
      change: {
        label: "Receipts saved to",
        value: "Shared drive › Finance › Utilities › 2026 › December › Jakarta office and branch offices",
      },
    },
  },
  id: {
    goal: "Bayar tagihan listrik bulan ini",
    steps: [
      { title: "Cari tagihan terbaru di email Anda", detail: "Ditemukan tagihan dari Contoh Listrik tertanggal 1 Desember." },
      { title: "Bandingkan dengan tagihan bulan lalu", detail: "Kurang lebih sama dengan bulan lalu." },
      { title: "Bayar tagihan dari rekening utama Anda", detail: "Contoh Listrik · no. pelanggan 0000-0000" },
    ],
    payFailed: "Halaman pembayaran penyedia tidak merespons. Tidak ada uang yang terpotong.",
    amount: { value: 500000, currency: "IDR" },
    changes: [
      { label: "Dibayar ke", value: "Contoh Listrik · no. pelanggan 0000-0000" },
      { label: "Dibayar dari", value: "Rekening utama · 0000-0000" },
    ],
    links: [
      { label: "Lihat tagihan yang sudah dibayar", href: "#bill" },
      { label: "Buka transaksi di aplikasi bank Anda", href: "#bank" },
    ],
    undoHint: "Contoh Listrik mengizinkan pembatalan pembayaran dalam 24 jam. Uang akan kembali ke rekening utama Anda.",
    noUndoHint: "Jika ada yang keliru, hubungi Contoh Listrik dan sebutkan nomor referensinya.",
    long: {
      goal: "Bayar tagihan listrik, air dan internet untuk kantor Jakarta serta dua kantor cabang, lalu simpan bukti bayarnya",
      step: {
        title: "Bayar ketiga tagihan berturut-turut dari rekening bisnis utama, lalu simpan bukti bayar ke folder Keuangan bersama",
        detail: "Contoh Listrik · Contoh Air · Contoh Internet · no. pelanggan 0000-0000, 1111-1111, 2222-2222",
      },
      change: {
        label: "Bukti bayar disimpan di",
        value: "Drive bersama › Keuangan › Utilitas › 2026 › Desember › Kantor Jakarta dan kantor cabang",
      },
    },
  },
  ar: {
    goal: "دفع فاتورة الكهرباء لهذا الشهر",
    steps: [
      { title: "البحث عن أحدث فاتورة في بريدك", detail: `عُثر على فاتورة من ${ltr("Example Power Co.")} بتاريخ 1 ديسمبر.` },
      { title: "مقارنتها بفاتورة الشهر الماضي", detail: "قريبة من فاتورة الشهر الماضي." },
      { title: "دفع الفاتورة من حسابك الرئيسي", detail: `${ltr("Example Power Co.")} · رقم العميل 0000-0000` },
    ],
    payFailed: "لم تستجب صفحة الدفع لدى المزوّد. لم يُدفع أي مبلغ.",
    amount: { value: 200, currency: "SAR" },
    changes: [
      { label: "دُفع إلى", value: `${ltr("Example Power Co.")} · رقم العميل 0000-0000` },
      { label: "دُفع من", value: "الحساب الرئيسي · 0000-0000" },
    ],
    links: [
      { label: "عرض الفاتورة المدفوعة", href: "#bill" },
      { label: "فتح العملية في تطبيق البنك", href: "#bank" },
    ],
    undoHint: `تسمح ${ltr("Example Power Co.")} بإلغاء الدفع خلال 24 ساعة، ويعود المبلغ إلى حسابك الرئيسي.`,
    noUndoHint: `للاستفسار عن هذا الدفع، تواصل مع ${ltr("Example Power Co.")} واذكر الرقم المرجعي.`,
    long: {
      goal: "دفع فواتير الكهرباء والمياه والإنترنت لمكتب جاكرتا والفرعين الآخرين، ثم حفظ الإيصالات",
      step: {
        title: "دفع الفواتير الثلاث على التوالي من حساب العمل الرئيسي، ثم حفظ الإيصالات في مجلد المالية المشترك",
        detail: `${ltr("Example Power Co.")} · ${ltr("Example Water Utility")} · ${ltr("Example Internet Provider")} · 0000-0000، 1111-1111، 2222-2222`,
      },
      change: {
        label: "حُفظت الإيصالات في",
        value: "المجلد المشترك › المالية › المرافق › 2026 › ديسمبر › مكتب جاكرتا والفروع",
      },
    },
  },
};

const shape: Pick<AgentStep, "id" | "risk">[] = [
  { id: "find-bill", risk: "low" },
  { id: "compare", risk: "low" },
  { id: "pay", risk: "high" },
];

const scenarios = {
  /** Paid, and the provider allows cancelling for 24 hours. */
  undoable: { statuses: ["done", "done", "done"], payReversible: true },
  /** Paid, and the payment can't be taken back. */
  irreversible: { statuses: ["done", "done", "done"], payReversible: false },
  partial: { statuses: ["done", "done", "failed"], payReversible: false },
  stopped: { statuses: ["done", "skipped", "skipped"], payReversible: false },
} satisfies Record<string, { statuses: StepStatus[]; payReversible: boolean }>;

type Scenario = keyof typeof scenarios | "undone" | "empty";

type DemoArgs = Pick<ActionReceiptProps, "onUndo"> & { scenario?: Scenario; long?: boolean };

const finishedAt = new Date("2026-12-01T09:30:00Z");
const undoUntil = new Date("2026-12-02T09:30:00Z");

function Receipt({ scenario = "undoable", long = false, onUndo }: DemoArgs) {
  const { locale } = useLocale();
  const copy = demo[locale];
  const [undone, setUndone] = useState(scenario === "undone");

  const base = scenario === "undone" ? scenarios.undoable : scenario === "empty" ? null : scenarios[scenario];
  const steps: AgentStep[] = base
    ? base.statuses.map((status, i) => {
        const isPay = shape[i].id === "pay";
        const text = long && isPay ? copy.long.step : copy.steps[i];
        return {
          ...shape[i],
          ...text,
          ...(isPay && status === "failed" && { detail: copy.payFailed }),
          status,
          reversible: isPay ? base.payReversible : true,
        };
      })
    : [];
  const paid = steps.some((s) => s.id === "pay" && s.status === "done");
  const undoable = base === scenarios.undoable;

  return (
    <div className="max-w-2xl">
      <ActionReceipt
        goal={long ? copy.long.goal : copy.goal}
        steps={steps}
        finishedAt={finishedAt}
        amount={paid ? copy.amount : undefined}
        reference={paid ? "TRX-0000-0000-0000" : undefined}
        changes={paid ? (long ? [...copy.changes, copy.long.change] : copy.changes) : []}
        links={paid ? copy.links : []}
        // Nothing was paid, and finding or comparing a bill changes nothing.
        nothingToUndo={!paid}
        undone={undone}
        undoUntil={undoable ? undoUntil : undefined}
        undoHint={undoable ? copy.undoHint : paid ? copy.noUndoHint : undefined}
        onUndo={
          undoable
            ? () => {
                onUndo?.();
                setUndone(true);
              }
            : undefined
        }
      />
    </div>
  );
}

/* Remount when the scenario control changes, so the demo state starts again from that scenario. */
function Demo(args: DemoArgs) {
  return <Receipt key={`${args.scenario}-${args.long}`} {...args} />;
}

/* Play functions read labels from the catalog, so they pass in every locale the a11y run uses. */
const labels = (globals: Record<string, unknown>) => {
  const locale = (globals.locale as Locale | undefined) ?? "en";
  return { t: createT(locale), copy: demo[locale] };
};

const meta = preview.meta({
  title: "Components/ActionReceipt",
  component: Demo,
  args: { scenario: "undoable", long: false, onUndo: fn() },
  argTypes: {
    scenario: {
      control: "inline-radio",
      options: ["undoable", "irreversible", "partial", "stopped", "undone", "empty"],
    },
  },
});

/** The bill is paid and the provider allows cancelling for 24 hours. Undo reports the intent and is announced. */
export const Default = meta.story({
  play: async ({ args, canvas, globals, userEvent }) => {
    const { t, copy } = labels(globals);
    await expect(canvas.getByText(t("actionReceipt.outcome.completed"))).toBeVisible();
    await expect(canvas.getByRole("status")).toBeEmptyDOMElement();
    await expect(canvas.getAllByRole("link")).toHaveLength(copy.links.length);

    await userEvent.click(canvas.getByRole("button", { name: `${t("actionReceipt.undo")} ${copy.goal}` }));
    await expect(args.onUndo).toHaveBeenCalledTimes(1);
    await expect(canvas.getByRole("status")).toHaveTextContent(t("actionReceipt.undoneNote"));
    await expect(canvas.getByText(t("actionReceipt.outcome.undone"))).toBeVisible();
    await expect(canvas.queryByRole("button")).toBeNull();
  },
});

/** The payment can't be taken back: no Undo button, and the receipt says so with what to do instead. */
export const Irreversible = meta.story({
  args: { scenario: "irreversible" },
  play: async ({ args, canvas, globals }) => {
    const { t, copy } = labels(globals);
    await expect(canvas.queryByRole("button")).toBeNull();
    await expect(canvas.getByText(t("actionReceipt.irreversible"))).toBeVisible();
    await expect(canvas.getByText(copy.noUndoHint)).toBeVisible();
    await expect(args.onUndo).not.toHaveBeenCalled();
  },
});

/** The payment failed: nothing was paid, so there is no amount, reference or link. */
export const Partial = meta.story({
  name: "Finished with problems",
  args: { scenario: "partial" },
  play: async ({ canvas, globals }) => {
    const { t, copy } = labels(globals);
    await expect(canvas.getByText(t("actionReceipt.outcome.partial"))).toBeVisible();
    await expect(canvas.getByText(copy.payFailed)).toBeVisible();
    await expect(canvas.queryByText(t("actionReceipt.amount"))).toBeNull();
    await expect(canvas.queryByRole("link")).toBeNull();
    await expect(canvas.getByText(t("actionReceipt.nothingToUndo"))).toBeVisible();
  },
});

/** The person stopped the agent after the first step. Nothing changed, so there is nothing to undo. */
export const Stopped = meta.story({
  args: { scenario: "stopped" },
  play: async ({ canvas, globals }) => {
    const { t } = labels(globals);
    await expect(canvas.getByText(t("actionReceipt.outcome.stopped"))).toBeVisible();
    await expect(canvas.getByText(t("actionReceipt.nothingToUndo"))).toBeVisible();
    await expect(canvas.queryByText(t("actionReceipt.irreversible"))).toBeNull();
    await expect(canvas.queryByText(t("actionReceipt.stepReversible"))).toBeNull();
  },
});

/** Already undone when the receipt opens: shown, but not announced again. */
export const Undone = meta.story({
  args: { scenario: "undone" },
  play: async ({ canvas, globals }) => {
    const { t } = labels(globals);
    await expect(canvas.getByText(t("actionReceipt.outcome.undone"))).toBeVisible();
    await expect(canvas.getByRole("status")).toBeEmptyDOMElement();
    await expect(canvas.queryByRole("button")).toBeNull();
  },
});

export const Empty = meta.story({
  args: { scenario: "empty" },
  play: async ({ canvas, globals }) => {
    const { t } = labels(globals);
    await expect(canvas.getByText(t("actionReceipt.empty"))).toBeVisible();
  },
});

export const LongText = meta.story({ args: { long: true } });

export const Indonesian = meta.story({ globals: { locale: "id" } });

export const IndonesianIrreversible = meta.story({
  name: "Indonesian, irreversible",
  globals: { locale: "id" },
  args: { scenario: "irreversible" },
});

export const ArabicRTL = meta.story({
  name: "Arabic (RTL)",
  globals: { locale: "ar" },
});

export const ArabicPartial = meta.story({
  name: "Arabic (RTL), finished with problems",
  globals: { locale: "ar" },
  args: { scenario: "partial" },
});

export const Dark = meta.story({ globals: { theme: "dark" } });

export const DarkPartial = meta.story({
  name: "Dark, finished with problems",
  globals: { theme: "dark" },
  args: { scenario: "partial" },
});

export const DarkArabic = meta.story({
  name: "Dark, Arabic (RTL)",
  globals: { theme: "dark", locale: "ar" },
});
