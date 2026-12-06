import { useState } from "react";
import { fn } from "storybook/test";
import preview from "../../../.storybook/preview";
import { ltr } from "../../i18n/bidi";
import { useLocale, type Locale } from "../../i18n/useLocale";
import type { RiskLevel } from "../../types";
import { ConfirmAction, type ConfirmActionProps } from "./ConfirmAction";

/*
 * Dummy, per-locale demo copy for the bill-payment scenario. In an app this
 * comes from the agent, already localized; the component never invents it.
 */
const demo: Record<
  Locale,
  {
    trigger: string;
    title: string;
    description: string;
    target: string;
    undoHint: string;
    confirmLabel: string;
    amount: ConfirmActionProps["amount"];
    long: { title: string; description: string; target: string };
  }
> = {
  en: {
    trigger: "Review the payment",
    title: "Pay the electricity bill",
    description: "The agent will pay this month's bill from your main account.",
    target: "Example Power Co. · customer no. 0000-0000",
    undoHint: "You can cancel it from the receipt for 24 hours.",
    confirmLabel: "Pay now",
    amount: { value: 50, currency: "USD" },
    long: {
      title: "Pay the electricity, water and internet bills for the Jakarta office and the two branch offices",
      description:
        "The agent will pay three bills in a row from your main business account, then save the receipts to the shared Finance folder and email a summary to the office manager.",
      target: "Example Power Co. · Example Water Utility · Example Internet Provider · customer no. 0000-0000, 1111-1111, 2222-2222",
    },
  },
  id: {
    trigger: "Tinjau pembayaran",
    title: "Bayar tagihan listrik",
    description: "Agen akan membayar tagihan bulan ini dari rekening utama Anda.",
    target: "Contoh Listrik · no. pelanggan 0000-0000",
    undoHint: "Anda bisa membatalkannya dari bukti bayar selama 24 jam.",
    confirmLabel: "Bayar sekarang",
    amount: { value: 500000, currency: "IDR" },
    long: {
      title: "Bayar tagihan listrik, air dan internet untuk kantor Jakarta serta dua kantor cabang",
      description:
        "Agen akan membayar tiga tagihan berturut-turut dari rekening bisnis utama Anda, lalu menyimpan bukti bayar ke folder Keuangan bersama dan mengirim ringkasan lewat email ke manajer kantor.",
      target: "Contoh Listrik · Contoh Air · Contoh Internet · no. pelanggan 0000-0000, 1111-1111, 2222-2222",
    },
  },
  ar: {
    trigger: "مراجعة الدفع",
    title: "دفع فاتورة الكهرباء",
    description: "سيدفع الوكيل فاتورة هذا الشهر من حسابك الرئيسي.",
    target: "شركة الكهرباء التجريبية · رقم العميل 0000-0000",
    undoHint: "يمكنك إلغاؤها من الإيصال خلال 24 ساعة.",
    confirmLabel: "ادفع الآن",
    amount: { value: 200, currency: "SAR" },
    long: {
      title: "دفع فواتير الكهرباء والمياه والإنترنت لمكتب جاكرتا والفرعين الآخرين",
      description:
        "سيدفع الوكيل ثلاث فواتير متتالية من حساب عملك الرئيسي، ثم يحفظ الإيصالات في مجلد المالية المشترك ويرسل ملخصًا بالبريد الإلكتروني إلى مدير المكتب.",
      target: `${ltr("Example Power Co.")} · ${ltr("Example Water Utility")} · ${ltr("Example Internet Provider")} · 0000-0000، 1111-1111، 2222-2222`,
    },
  },
};

type DemoArgs = Pick<ConfirmActionProps, "risk" | "reversible" | "onConfirm" | "onCancel"> & {
  long?: boolean;
  withAmount?: boolean;
};

/** Owns the open state and a trigger, so focus return and Esc can be tried in the canvas. */
function Demo({ risk, reversible, onConfirm, onCancel, long = false, withAmount = true }: DemoArgs) {
  const { locale } = useLocale();
  const copy = demo[locale];
  const [open, setOpen] = useState(true);
  return (
    <div className="min-h-[32rem]">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="min-h-(--atk-target-min) rounded-md border border-border-strong bg-surface px-4 font-medium text-text"
      >
        {copy.trigger}
      </button>
      <ConfirmAction
        open={open}
        risk={risk}
        reversible={reversible}
        title={long ? copy.long.title : copy.title}
        description={long ? copy.long.description : copy.description}
        target={long ? copy.long.target : copy.target}
        amount={withAmount ? copy.amount : undefined}
        undoHint={copy.undoHint}
        confirmLabel={copy.confirmLabel}
        onConfirm={() => {
          onConfirm();
          setOpen(false);
        }}
        onCancel={() => {
          onCancel();
          setOpen(false);
        }}
      />
    </div>
  );
}

const levels: RiskLevel[] = ["low", "medium", "high"];

const meta = preview.meta({
  title: "Components/ConfirmAction",
  component: Demo,
  args: { risk: "medium", reversible: true, onConfirm: fn(), onCancel: fn() },
  argTypes: {
    risk: { control: "inline-radio", options: levels },
    reversible: { control: "boolean" },
  },
});

export const Default = meta.story({});

export const LowRisk = meta.story({ args: { risk: "low", reversible: true, withAmount: false } });

export const MediumRisk = meta.story({ args: { risk: "medium", reversible: true } });

/** High risk and irreversible: danger-styled confirm button, warning note, focus still starts on Cancel. */
export const HighRiskIrreversible = meta.story({ args: { risk: "high", reversible: false } });

export const HighRiskReversible = meta.story({ args: { risk: "high", reversible: true } });

export const MediumRiskIrreversible = meta.story({ args: { risk: "medium", reversible: false } });

export const LongText = meta.story({ args: { risk: "high", reversible: false, long: true } });

export const Indonesian = meta.story({
  globals: { locale: "id" },
  args: { risk: "high", reversible: false },
});

export const ArabicRTL = meta.story({
  name: "Arabic (RTL)",
  globals: { locale: "ar" },
  args: { risk: "high", reversible: false },
});

export const ArabicReversible = meta.story({
  name: "Arabic (RTL), reversible",
  globals: { locale: "ar" },
  args: { risk: "medium", reversible: true },
});

export const Dark = meta.story({
  globals: { theme: "dark" },
  args: { risk: "high", reversible: false },
});

export const DarkArabic = meta.story({
  name: "Dark, Arabic (RTL)",
  globals: { theme: "dark", locale: "ar" },
  args: { risk: "high", reversible: false },
});
