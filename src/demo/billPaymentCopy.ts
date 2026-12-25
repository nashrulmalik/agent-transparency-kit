import { ltr } from "../i18n/bidi";
import type { Locale } from "../i18n/useLocale";

/*
 * What the agent says in the demo, per locale. Dummy data only. In an app this
 * text comes from the agent, already localized; labels of the demo itself are
 * in src/i18n/*.json under "billDemo".
 */
export type BillId = "december" | "november";

interface StepText {
  title: string;
  /** Before the step has run, and after it is done. */
  before: string;
  after: string;
}

export interface BillPaymentCopy {
  goal: string;
  currency: string;
  amounts: Record<BillId, number>;
  steps: { find: StepText; pay: StepText; save: StepText };
  payFailed: string;
  saveUndone: string;
  provider: string;
  customer: string;
  choose: { title: string; reason: string; soFar: string };
  bills: Record<BillId, { label: string; describe: (amount: string) => string; inSentence: string }>;
  account: { text: string; reason: string; options: string[]; value: string };
  folder: { text: string; reason: string; value: string };
  confirm: { title: string; describe: (bill: string, account: string) => string; undoHint: string; label: string };
  saved: (folder: string) => string;
  paidTo: string;
  paidFrom: string;
  savedTo: string;
  undoHint: string;
}

export const billPaymentCopy: Record<Locale, BillPaymentCopy> = {
  en: {
    goal: "Pay the electricity bill",
    currency: "USD",
    amounts: { december: 50, november: 45 },
    steps: {
      find: {
        title: "Find the bill in your email",
        before: "Looks for messages from Example Power Co.",
        after: "Found two unpaid bills from Example Power Co.",
      },
      pay: {
        title: "Pay the bill",
        before: "The agent asks you before it pays.",
        after: "Paid to Example Power Co. · customer no. 0000-0000",
      },
      save: { title: "Save the receipt", before: "Goes into a folder of yours.", after: "The receipt is in the folder." },
    },
    payFailed: "The payment page did not respond. Nothing was paid.",
    saveUndone: "You undid this. The receipt is no longer in the folder.",
    provider: "Example Power Co.",
    customer: "customer no. 0000-0000",
    choose: {
      title: "Which bill should be paid?",
      reason: "There are two unpaid bills from Example Power Co., and you asked for one.",
      soFar: "found both bills in your email. Nothing has been paid.",
    },
    bills: {
      december: { label: "The December bill", describe: (a) => `${a}, due 20 December`, inSentence: "the December bill" },
      november: {
        label: "The November bill",
        describe: (a) => `${a}, overdue since 20 November`,
        inSentence: "the November bill",
      },
    },
    account: {
      text: "The bill should be paid from your main account.",
      reason: "Last month's bill was paid from it.",
      options: ["Savings account"],
      value: "Main account",
    },
    folder: {
      text: "The receipt should go to your Finance folder.",
      reason: "That is where last month's receipt is.",
      value: "Finance",
    },
    confirm: {
      title: "Pay the electricity bill",
      describe: (bill, account) => `The agent will pay ${bill}. Account: ${account}.`,
      undoHint: "You can cancel it from the receipt for 24 hours.",
      label: "Pay now",
    },
    saved: (folder) => `The receipt was saved. Folder: ${folder}.`,
    paidTo: "Paid to",
    paidFrom: "Paid from",
    savedTo: "Receipt saved to",
    undoHint: "Example Power Co. lets you cancel a payment within 24 hours. The money goes back to the same account.",
  },
  id: {
    goal: "Bayar tagihan listrik",
    currency: "IDR",
    amounts: { december: 500000, november: 450000 },
    steps: {
      find: {
        title: "Cari tagihan di email Anda",
        before: "Mencari pesan dari Contoh Listrik.",
        after: "Ditemukan dua tagihan Contoh Listrik yang belum dibayar.",
      },
      pay: {
        title: "Bayar tagihan",
        before: "Agen bertanya kepada Anda sebelum membayar.",
        after: "Dibayar ke Contoh Listrik · no. pelanggan 0000-0000",
      },
      save: { title: "Simpan bukti bayar", before: "Disimpan di salah satu folder Anda.", after: "Bukti bayar ada di folder." },
    },
    payFailed: "Halaman pembayaran tidak merespons. Tidak ada uang yang terpotong.",
    saveUndone: "Anda membatalkan ini. Bukti bayar tidak lagi ada di folder.",
    provider: "Contoh Listrik",
    customer: "no. pelanggan 0000-0000",
    choose: {
      title: "Tagihan mana yang harus dibayar?",
      reason: "Ada dua tagihan Contoh Listrik yang belum dibayar, sedangkan Anda hanya meminta satu.",
      soFar: "menemukan kedua tagihan di email Anda. Belum ada yang dibayar.",
    },
    bills: {
      december: { label: "Tagihan Desember", describe: (a) => `${a}, jatuh tempo 20 Desember`, inSentence: "tagihan Desember" },
      november: {
        label: "Tagihan November",
        describe: (a) => `${a}, lewat jatuh tempo sejak 20 November`,
        inSentence: "tagihan November",
      },
    },
    account: {
      text: "Tagihan dibayar dari rekening utama Anda.",
      reason: "Tagihan bulan lalu dibayar dari rekening ini.",
      options: ["Rekening tabungan"],
      value: "Rekening utama",
    },
    folder: {
      text: "Bukti bayar disimpan di folder Keuangan Anda.",
      reason: "Bukti bayar bulan lalu ada di sana.",
      value: "Keuangan",
    },
    confirm: {
      title: "Bayar tagihan listrik",
      describe: (bill, account) => `Agen akan membayar ${bill}. Rekening: ${account}.`,
      undoHint: "Anda bisa membatalkannya dari tanda terima selama 24 jam.",
      label: "Bayar sekarang",
    },
    saved: (folder) => `Bukti bayar sudah disimpan. Folder: ${folder}.`,
    paidTo: "Dibayar ke",
    paidFrom: "Dibayar dari",
    savedTo: "Bukti bayar disimpan di",
    undoHint: "Contoh Listrik mengizinkan pembatalan dalam 24 jam. Uang kembali ke rekening yang sama.",
  },
  ar: {
    goal: "دفع فاتورة الكهرباء",
    currency: "SAR",
    amounts: { december: 200, november: 180 },
    steps: {
      find: {
        title: "البحث عن الفاتورة في بريدك",
        before: `يبحث عن رسائل من ${ltr("Example Power Co.")}`,
        after: `عُثر على فاتورتين غير مدفوعتين من ${ltr("Example Power Co.")}`,
      },
      pay: {
        title: "دفع الفاتورة",
        before: "يسألك الوكيل قبل الدفع.",
        after: `دُفعت إلى ${ltr("Example Power Co.")} · رقم العميل 0000-0000`,
      },
      save: { title: "حفظ الإيصال", before: "يُحفظ في أحد مجلداتك.", after: "الإيصال موجود في المجلد." },
    },
    payFailed: "لم تستجب صفحة الدفع. لم يُدفع أي مبلغ.",
    saveUndone: "تراجعت عن هذه الخطوة. لم يعد الإيصال في المجلد.",
    provider: ltr("Example Power Co."),
    customer: "رقم العميل 0000-0000",
    choose: {
      title: "أي فاتورة يجب دفعها؟",
      reason: `هناك فاتورتان غير مدفوعتين من ${ltr("Example Power Co.")}، وقد طلبت دفع واحدة.`,
      soFar: "العثور على الفاتورتين في بريدك الإلكتروني. لم يُدفع أي مبلغ.",
    },
    bills: {
      december: { label: "فاتورة ديسمبر", describe: (a) => `${a}، تُستحق في 20 ديسمبر`, inSentence: "فاتورة ديسمبر" },
      november: { label: "فاتورة نوفمبر", describe: (a) => `${a}، متأخرة منذ 20 نوفمبر`, inSentence: "فاتورة نوفمبر" },
    },
    account: {
      text: "تُدفع الفاتورة من حسابك الرئيسي.",
      reason: "دُفعت فاتورة الشهر الماضي منه.",
      options: ["حساب التوفير"],
      value: "الحساب الرئيسي",
    },
    folder: {
      text: "يُحفظ الإيصال في مجلد المالية.",
      reason: "إيصال الشهر الماضي محفوظ هناك.",
      value: "المالية",
    },
    confirm: {
      title: "دفع فاتورة الكهرباء",
      describe: (bill, account) => `سيدفع الوكيل ${bill}. الحساب: ${account}.`,
      undoHint: "يمكنك إلغاؤها من الإيصال خلال 24 ساعة.",
      label: "ادفع الآن",
    },
    saved: (folder) => `حُفظ الإيصال. المجلد: ${folder}.`,
    paidTo: "دُفع إلى",
    paidFrom: "دُفع من",
    savedTo: "حُفظ الإيصال في",
    undoHint: `تسمح ${ltr("Example Power Co.")} بإلغاء الدفع خلال 24 ساعة، ويعود المبلغ إلى الحساب نفسه.`,
  },
};
