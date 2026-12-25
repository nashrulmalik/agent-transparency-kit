import { useState } from "react";
import { expect, fn } from "storybook/test";
import preview from "../../../.storybook/preview";
import { ltr } from "../../i18n/bidi";
import { createT, useLocale, type Locale } from "../../i18n/useLocale";
import { HandoffPrompt, type HandoffPromptProps, type HandoffRequest } from "./HandoffPrompt";

/* Dummy, per-locale demo copy for the bill-payment scenario. In an app this comes from the agent, already localized. */
type Of<K extends HandoffRequest["kind"]> = Extract<HandoffRequest, { kind: K }>;
const demo: Record<Locale, { run: string; decide: Of<"decide">; signIn: Of<"signIn">; confirm: Of<"confirm">; long: Of<"decide"> }> = {
  en: {
    run: "Let the agent continue",
    decide: {
      kind: "decide",
      id: "which-bill",
      title: "Which bill should be paid?",
      reason: "There are two unpaid bills from Example Power Co., and your request mentions only one.",
      soFar: "found both bills in your email. Nothing has been paid.",
      options: [
        { id: "december", label: "The December bill", description: "$50, due 20 December" },
        { id: "november", label: "The November bill", description: "$45, overdue since 20 November" },
        { id: "both", label: "Both bills", description: "$95 in total" },
      ],
    },
    signIn: {
      kind: "signIn",
      id: "sign-in",
      title: "Sign in to see the bill",
      reason: "The bill is only shown after signing in, and that is something only you should do.",
      service: "Example Power Co.",
      href: "https://power.example.com/sign-in",
    },
    confirm: {
      kind: "confirm",
      id: "meter",
      title: "Does your meter show about 1,000 kWh?",
      reason: "The bill is based on this reading, and the agent can't see your meter.",
    },
    long: {
      kind: "decide",
      id: "long",
      title: "Which account should pay the electricity, water and internet bills for the Jakarta office and the two branch offices?",
      reason:
        "The main business account does not have enough for all three bills this month, and last month each branch office paid part of its own bills.",
      soFar: "collected all three bills, compared them with last month and prepared the payments. Nothing has been paid.",
      options: [
        {
          id: "split",
          label: "Pay each branch office's bills from its own account, and the Jakarta office's bills from the main business account",
          description: "Each branch office gets a separate receipt, and the agent asks again before every payment.",
        },
        { id: "wait", label: "Wait until the main business account has enough", description: "The water bill may be late." },
      ],
    },
  },
  id: {
    run: "Biarkan agen melanjutkan",
    decide: {
      kind: "decide",
      id: "which-bill",
      title: "Tagihan mana yang harus dibayar?",
      reason: "Ada dua tagihan Contoh Listrik yang belum dibayar, sedangkan permintaan Anda hanya menyebut satu.",
      soFar: "menemukan kedua tagihan di email Anda. Belum ada yang dibayar.",
      options: [
        { id: "december", label: "Tagihan Desember", description: "Rp 500.000, jatuh tempo 20 Desember" },
        { id: "november", label: "Tagihan November", description: "Rp 450.000, lewat jatuh tempo sejak 20 November" },
        { id: "both", label: "Kedua tagihan", description: "Total Rp 950.000" },
      ],
    },
    signIn: {
      kind: "signIn",
      id: "sign-in",
      title: "Masuk untuk melihat tagihan",
      reason: "Tagihan baru terlihat setelah masuk, dan sebaiknya hanya Anda yang melakukannya.",
      service: "Contoh Listrik",
      href: "https://listrik.example.com/masuk",
    },
    confirm: {
      kind: "confirm",
      id: "meter",
      title: "Apakah meteran Anda menunjukkan sekitar 1.000 kWh?",
      reason: "Tagihan dihitung dari angka ini, dan agen tidak bisa melihat meteran Anda.",
    },
    long: {
      kind: "decide",
      id: "long",
      title: "Rekening mana yang dipakai untuk membayar tagihan listrik, air, dan internet kantor Jakarta dan dua kantor cabang?",
      reason:
        "Saldo rekening bisnis utama tidak cukup untuk ketiga tagihan bulan ini, dan bulan lalu tiap cabang membayar sebagian tagihannya sendiri.",
      soFar: "mengumpulkan ketiga tagihan, membandingkannya dengan bulan lalu, dan menyiapkan pembayaran. Belum ada yang dibayar.",
      options: [
        {
          id: "split",
          label: "Bayar tagihan tiap cabang dari rekeningnya sendiri, dan tagihan kantor Jakarta dari rekening bisnis utama",
          description: "Tiap cabang mendapat bukti bayar terpisah, dan agen bertanya lagi sebelum setiap pembayaran.",
        },
        { id: "wait", label: "Tunggu sampai saldo rekening bisnis utama cukup", description: "Tagihan air mungkin terlambat dibayar." },
      ],
    },
  },
  ar: {
    run: "دع الوكيل يتابع",
    decide: {
      kind: "decide",
      id: "which-bill",
      title: "أي فاتورة يجب دفعها؟",
      reason: `هناك فاتورتان غير مدفوعتين من ${ltr("Example Power Co.")}، وطلبك يذكر فاتورة واحدة فقط.`,
      soFar: "العثور على الفاتورتين في بريدك الإلكتروني. لم يُدفع أي مبلغ.",
      options: [
        { id: "december", label: "فاتورة ديسمبر", description: "200 ر.س.، تُستحق في 20 ديسمبر" },
        { id: "november", label: "فاتورة نوفمبر", description: "180 ر.س.، متأخرة منذ 20 نوفمبر" },
        { id: "both", label: "الفاتورتان معًا", description: "380 ر.س. إجمالًا" },
      ],
    },
    signIn: {
      kind: "signIn",
      id: "sign-in",
      title: "تسجيل الدخول لعرض الفاتورة",
      reason: "لا تظهر الفاتورة إلا بعد تسجيل الدخول، ومن الأفضل أن تقوم بذلك بنفسك.",
      service: "Example Power Co.",
      href: "https://power.example.com/sign-in",
    },
    confirm: {
      kind: "confirm",
      id: "meter",
      title: `هل يُظهر عدّادك نحو ${ltr("1,000\u00a0kWh")}؟`,
      reason: "تعتمد الفاتورة على هذه القراءة، ولا يستطيع الوكيل رؤية عدّادك.",
    },
    long: {
      kind: "decide",
      id: "long",
      title: "من أي حساب تُدفع فواتير الكهرباء والمياه والإنترنت لمكتب جاكرتا والفرعين الآخرين؟",
      reason: "رصيد حساب العمل الرئيسي لا يكفي للفواتير الثلاث هذا الشهر، وفي الشهر الماضي دفع كل فرع جزءًا من فواتيره.",
      soFar: "جمع الفواتير الثلاث ومقارنتها بالشهر الماضي وتجهيز الدفعات. لم يُدفع أي مبلغ.",
      options: [
        {
          id: "split",
          label: "دفع فواتير كل فرع من حسابه الخاص، وفواتير مكتب جاكرتا من حساب العمل الرئيسي",
          description: "يحصل كل فرع على إيصال منفصل، ويسأل الوكيل مرة أخرى قبل كل دفعة.",
        },
        { id: "wait", label: "الانتظار حتى يكفي رصيد حساب العمل الرئيسي", description: "قد تتأخر فاتورة المياه." },
      ],
    },
  },
};

type DemoArgs = Pick<HandoffPromptProps, "onRespond" | "onStop"> & {
  request?: "decide" | "signIn" | "confirm" | "long";
  /** Start before the agent stops, to hear the announcement. */
  startEmpty?: boolean;
  /** Clear the request as soon as it is answered. */
  clearOnAnswer?: boolean;
  /** Replace the sign-in address, to show how a bad one is handled. */
  href?: string;
};

function Demo({ request = "decide", startEmpty = false, clearOnAnswer = false, href, onRespond, onStop }: DemoArgs) {
  const { locale } = useLocale();
  const copy = demo[locale];
  const [waiting, setWaiting] = useState(!startEmpty);
  const base = copy[request];
  const current = base.kind === "signIn" && href ? { ...base, href } : base;

  return (
    <div className="flex max-w-2xl flex-col items-start gap-4">
      {/* Stands in for the agent reaching a point where it can't go on. */}
      {startEmpty && (
        <button
          type="button"
          onClick={() => setWaiting(true)}
          className="min-h-(--atk-target-min) rounded-md border border-border-strong bg-surface px-4 font-medium text-text"
        >
          {copy.run}
        </button>
      )}
      <div className="w-full">
        <HandoffPrompt
          request={waiting ? current : null}
          onRespond={(id, response) => {
            onRespond(id, response);
            if (clearOnAnswer) setWaiting(false);
          }}
          onStop={onStop}
        />
      </div>
    </div>
  );
}

/* Play functions read labels from the catalog, so they pass in every locale. */
const labels = (globals: Record<string, unknown>) => {
  const locale = (globals.locale as Locale | undefined) ?? "en";
  return { t: createT(locale), copy: demo[locale] };
};

const meta = preview.meta({
  title: "Components/HandoffPrompt",
  component: Demo,
  args: { request: "decide", startEmpty: false, clearOnAnswer: false, onRespond: fn(), onStop: fn() },
  argTypes: { request: { control: "inline-radio", options: ["decide", "signIn", "confirm", "long"] } },
});

/** The agent needs a decision. No option is preselected, and nothing is announced: it was already on screen. */
export const Default = meta.story({
  play: async ({ canvas, globals }) => {
    const { copy } = labels(globals);
    await expect(canvas.getByRole("group", { name: copy.decide.title })).toBeVisible();
    for (const radio of canvas.getAllByRole("radio")) await expect(radio).not.toBeChecked();
    await expect(canvas.getByRole("status")).toBeEmptyDOMElement();
  },
});

/** Choose and send. The answer goes out once, is announced, and the controls go away. */
export const Decide = meta.story({
  play: async ({ args, canvas, globals, userEvent }) => {
    const { t, copy } = labels(globals);
    const [, november] = copy.decide.options;
    const radio = canvas.getByRole("radio", { name: november.label });
    await expect(radio).toHaveAccessibleDescription(november.description);
    await userEvent.click(radio);
    await userEvent.click(canvas.getByRole("button", { name: t("handoffPrompt.submit") }));
    await expect(args.onRespond).toHaveBeenCalledTimes(1);
    await expect(args.onRespond).toHaveBeenCalledWith("which-bill", { kind: "decide", optionId: "november" });
    await expect(canvas.getByRole("status")).toHaveTextContent(t("handoffPrompt.sent"));
    await expect(canvas.queryByRole("button")).toBeNull();
  },
});

/** Sending without a choice shows an error and reports nothing. */
export const NothingPicked = meta.story({
  play: async ({ args, canvas, globals, userEvent }) => {
    const { t, copy } = labels(globals);
    await userEvent.click(canvas.getByRole("button", { name: t("handoffPrompt.submit") }));
    await expect(canvas.getByRole("group")).toHaveAccessibleDescription(t("handoffPrompt.errorPick"));
    await expect(canvas.getByRole("radio", { name: copy.decide.options[0].label })).toHaveFocus();
    await expect(args.onRespond).not.toHaveBeenCalled();
  },
});

/** Sign in on the service's own page, with the address in view. The kit never asks for a password. */
export const SignIn = meta.story({
  args: { request: "signIn" },
  play: async ({ args, canvas, globals, userEvent }) => {
    const { t, copy } = labels(globals);
    const link = canvas.getByRole("link");
    await expect(link).toHaveAttribute("href", copy.signIn.href);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(canvas.getByText(new URL(copy.signIn.href).host)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: t("handoffPrompt.signedIn") }));
    await expect(args.onRespond).toHaveBeenCalledWith("sign-in", { kind: "signIn" });
  },
});

/** The address comes from the agent. Anything that is not a web address is not opened. */
export const SignInBadAddress = meta.story({
  name: "Sign In, unsafe address",
  args: { request: "signIn", href: "data:text/html,hello" },
  play: async ({ canvas, globals }) => {
    const { t } = labels(globals);
    await expect(canvas.queryByRole("link")).toBeNull();
    await expect(canvas.queryByRole("button", { name: t("handoffPrompt.signedIn") })).toBeNull();
    await expect(canvas.getByText(t("handoffPrompt.badAddress"))).toBeVisible();
  },
});

/** Something only the person can check. Yes and No carry the same weight. */
export const Confirm = meta.story({
  args: { request: "confirm" },
  play: async ({ args, canvas, globals, userEvent }) => {
    const { t } = labels(globals);
    await userEvent.click(canvas.getByRole("button", { name: t("handoffPrompt.no") }));
    await expect(args.onRespond).toHaveBeenCalledTimes(1);
    await expect(args.onRespond).toHaveBeenCalledWith("meter", { kind: "confirm", confirmed: false });
  },
});

/** The person can end the task instead of answering. */
export const Stop = meta.story({
  play: async ({ args, canvas, globals, userEvent }) => {
    const { t } = labels(globals);
    await userEvent.click(canvas.getByRole("button", { name: t("handoffPrompt.stop") }));
    await expect(args.onStop).toHaveBeenCalledTimes(1);
    await expect(args.onStop).toHaveBeenCalledWith("which-bill");
    await expect(args.onRespond).not.toHaveBeenCalled();
    await expect(canvas.getByRole("status")).toHaveTextContent(t("handoffPrompt.stopSent"));
  },
});

/** The agent stops while the person does something else: announced, without taking focus. */
export const Announced = meta.story({
  args: { startEmpty: true, request: "confirm", clearOnAnswer: true },
  play: async ({ canvas, globals, userEvent }) => {
    const { t, copy } = labels(globals);
    const run = canvas.getByRole("button", { name: copy.run });
    await expect(canvas.queryByRole("region")).toBeNull();
    await userEvent.click(run);
    await expect(canvas.getByRole("status").textContent).toBe(
      t("handoffPrompt.announce", { title: copy.confirm.title }),
    );
    await expect(run).toHaveFocus();

    /* The request is cleared at once, yet the answer is announced and focus does not fall back to the page. */
    await userEvent.tab();
    await expect(canvas.getByRole("button", { name: t("handoffPrompt.yes") })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(canvas.queryByRole("region")).toBeNull();
    await expect(canvas.getByRole("status")).toHaveTextContent(t("handoffPrompt.sent"));
    await expect(document.activeElement).not.toBe(document.body);
  },
});

export const LongText = meta.story({ args: { request: "long" } });

export const Indonesian = meta.story({ globals: { locale: "id" } });

export const IndonesianSignIn = meta.story({
  name: "Indonesian, sign in",
  globals: { locale: "id" },
  args: { request: "signIn" },
});

export const ArabicRTL = meta.story({ name: "Arabic (RTL)", globals: { locale: "ar" } });

export const ArabicSignIn = meta.story({
  name: "Arabic (RTL), sign in",
  globals: { locale: "ar" },
  args: { request: "signIn" },
});

export const Dark = meta.story({ globals: { theme: "dark" } });

export const DarkSignIn = meta.story({
  name: "Dark, sign in",
  globals: { theme: "dark" },
  args: { request: "signIn" },
});

export const DarkArabic = meta.story({
  name: "Dark, Arabic (RTL)",
  globals: { theme: "dark", locale: "ar" },
  args: { request: "confirm" },
});
