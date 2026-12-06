import { useState } from "react";
import { expect, fn } from "storybook/test";
import preview from "../../../.storybook/preview";
import { ltr } from "../../i18n/bidi";
import { createT, useLocale, type Locale } from "../../i18n/useLocale";
import type { AgentStep, StepStatus } from "../../types";
import { ActionTimeline, type ActionTimelineProps } from "./ActionTimeline";

/*
 * Dummy, per-locale demo copy for the bill-payment scenario. In an app this
 * comes from the agent, already localized; the component never invents it.
 * `advance` labels a story-only button that moves the fake agent forward.
 */
type StepCopy = { title: string; detail: string };
const demo: Record<
  Locale,
  {
    goal: string;
    advance: string;
    steps: [StepCopy, StepCopy, StepCopy, StepCopy];
    long: { goal: string; step: StepCopy };
  }
> = {
  en: {
    goal: "Pay this month's electricity bill",
    advance: "Move the demo agent forward",
    steps: [
      { title: "Find the latest bill in your email", detail: "Found a bill from Example Power Co. dated 1 December." },
      { title: "Compare it with last month's bill", detail: "About the same as last month." },
      { title: "Pay the bill from your main account", detail: "Example Power Co. · customer no. 0000-0000" },
      { title: "Email the receipt to the office manager", detail: "Sent from your address to manager@example.com." },
    ],
    long: {
      goal: "Pay the electricity, water and internet bills for the Jakarta office and the two branch offices, then file the receipts",
      step: {
        title: "Pay all three bills in a row from the main business account, then save the receipts to the shared Finance folder",
        detail:
          "Example Power Co. · Example Water Utility · Example Internet Provider · customer no. 0000-0000, 1111-1111, 2222-2222. The provider's payment page did not respond after 30 seconds.",
      },
    },
  },
  id: {
    goal: "Bayar tagihan listrik bulan ini",
    advance: "Majukan agen demo",
    steps: [
      { title: "Cari tagihan terbaru di email Anda", detail: "Ditemukan tagihan dari Contoh Listrik tertanggal 1 Desember." },
      { title: "Bandingkan dengan tagihan bulan lalu", detail: "Kurang lebih sama dengan bulan lalu." },
      { title: "Bayar tagihan dari rekening utama Anda", detail: "Contoh Listrik · no. pelanggan 0000-0000" },
      { title: "Kirim bukti bayar ke manajer kantor", detail: "Dikirim dari alamat Anda ke manager@example.com." },
    ],
    long: {
      goal: "Bayar tagihan listrik, air dan internet untuk kantor Jakarta serta dua kantor cabang, lalu simpan bukti bayarnya",
      step: {
        title: "Bayar ketiga tagihan berturut-turut dari rekening bisnis utama, lalu simpan bukti bayar ke folder Keuangan bersama",
        detail:
          "Contoh Listrik · Contoh Air · Contoh Internet · no. pelanggan 0000-0000, 1111-1111, 2222-2222. Halaman pembayaran penyedia tidak merespons setelah 30 detik.",
      },
    },
  },
  ar: {
    goal: "دفع فاتورة الكهرباء لهذا الشهر",
    advance: "تقديم الوكيل التجريبي خطوة",
    steps: [
      { title: "البحث عن أحدث فاتورة في بريدك", detail: `عُثر على فاتورة من ${ltr("Example Power Co.")} بتاريخ 1 ديسمبر.` },
      { title: "مقارنتها بفاتورة الشهر الماضي", detail: "قريبة من فاتورة الشهر الماضي." },
      { title: "دفع الفاتورة من حسابك الرئيسي", detail: `${ltr("Example Power Co.")} · رقم العميل 0000-0000` },
      { title: "إرسال الإيصال إلى مدير المكتب", detail: `يُرسل من عنوانك إلى ${ltr("manager@example.com")}.` },
    ],
    long: {
      goal: "دفع فواتير الكهرباء والمياه والإنترنت لمكتب جاكرتا والفرعين الآخرين، ثم حفظ الإيصالات",
      step: {
        title: "دفع الفواتير الثلاث على التوالي من حساب العمل الرئيسي، ثم حفظ الإيصالات في مجلد المالية المشترك",
        detail:
          `${ltr("Example Power Co.")} · ${ltr("Example Water Utility")} · ${ltr("Example Internet Provider")} · 0000-0000، 1111-1111، 2222-2222. لم تستجب صفحة الدفع لدى المزوّد بعد 30 ثانية.`,
      },
    },
  },
};

const shape: Pick<AgentStep, "id" | "risk" | "reversible">[] = [
  { id: "find-bill", risk: "low", reversible: true },
  { id: "compare", risk: "low", reversible: true },
  { id: "pay", risk: "high", reversible: false },
  { id: "email-receipt", risk: "medium", reversible: false },
];

const scenarios = {
  notStarted: ["pending", "pending", "pending", "pending"],
  inProgress: ["done", "done", "running", "pending"],
  failed: ["done", "skipped", "failed", "pending"],
  stopped: ["done", "done", "skipped", "skipped"],
  finished: ["done", "done", "done", "done"],
} satisfies Record<string, StepStatus[]>;

type Scenario = keyof typeof scenarios | "empty";

type DemoArgs = Pick<ActionTimelineProps, "onRetry" | "onStop"> & {
  scenario?: Scenario;
  long?: boolean;
  /** Show a story-only button that moves the fake agent one step on. The payment step fails the first time. */
  live?: boolean;
};

/** One move of the fake agent: finish (or fail) the running step, then start the next pending one. */
function advance(statuses: StepStatus[], payFailed: boolean): StepStatus[] {
  const next = [...statuses];
  const running = next.indexOf("running");
  if (running !== -1) {
    next[running] = shape[running].id === "pay" && !payFailed ? "failed" : "done";
    if (next[running] === "failed") return next;
  }
  const pending = next.indexOf("pending");
  if (pending !== -1) next[pending] = "running";
  return next;
}

function Timeline({ scenario = "inProgress", long = false, live = false, onRetry, onStop }: DemoArgs) {
  const { locale } = useLocale();
  const copy = demo[locale];
  const [statuses, setStatuses] = useState<StepStatus[]>(scenario === "empty" ? [] : scenarios[scenario]);
  const [payFailed, setPayFailed] = useState(false);

  const steps: AgentStep[] = statuses.map((status, i) => ({
    ...shape[i],
    ...(long && shape[i].id === "pay" ? copy.long.step : copy.steps[i]),
    status,
  }));

  return (
    <div className="flex max-w-2xl flex-col items-start gap-4">
      <ActionTimeline
        goal={long ? copy.long.goal : copy.goal}
        steps={steps}
        onRetry={(id) => {
          onRetry?.(id);
          setPayFailed(true);
          setStatuses((s) => s.map((status, i) => (shape[i].id === id ? "running" : status)));
        }}
        onStop={() => {
          onStop?.();
          setStatuses((s) => s.map((status) => (status === "running" || status === "pending" ? "skipped" : status)));
        }}
      />
      {live && (
        <button
          type="button"
          onClick={() => setStatuses((s) => advance(s, payFailed))}
          className="min-h-(--atk-target-min) rounded-md border border-dashed border-border-strong px-4 text-sm text-text"
        >
          {copy.advance}
        </button>
      )}
    </div>
  );
}

/* Remount when the scenario control changes, so the demo state starts again from that scenario. */
function Demo(args: DemoArgs) {
  return <Timeline key={`${args.scenario}-${args.live}`} {...args} />;
}

/* Play functions read labels from the catalog, so they pass in every locale the a11y run uses. */
const labels = (globals: Record<string, unknown>) => {
  const locale = (globals.locale as Locale | undefined) ?? "en";
  return { t: createT(locale), copy: demo[locale] };
};

const meta = preview.meta({
  title: "Components/ActionTimeline",
  component: Demo,
  args: { scenario: "inProgress", long: false, live: false, onRetry: fn(), onStop: fn() },
  argTypes: {
    scenario: {
      control: "inline-radio",
      options: ["notStarted", "inProgress", "failed", "stopped", "finished", "empty"],
    },
  },
});

/** Two steps done, the payment running, one step to go. Stopping skips what has not finished and announces it. */
export const Default = meta.story({
  play: async ({ args, canvas, globals, userEvent }) => {
    const { t, copy } = labels(globals);
    const current = canvas.getByRole("listitem", { current: "step" });
    await expect(current).toHaveTextContent(copy.steps[2].title);
    await expect(current).toHaveTextContent(t("stepStatus.running"));
    await expect(canvas.getByRole("status")).toBeEmptyDOMElement();

    await userEvent.click(canvas.getByRole("button", { name: t("actionTimeline.stop") }));
    await expect(args.onStop).toHaveBeenCalledTimes(1);
    await expect(canvas.getByRole("status")).toHaveTextContent(`${copy.steps[2].title}: ${t("stepStatus.skipped")}`);
    await expect(canvas.queryByRole("button")).toBeNull();
  },
});

export const NotStarted = meta.story({
  args: { scenario: "notStarted" },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("listitem", { current: "step" })).toBeNull();
    await expect(canvas.queryByRole("button")).toBeNull();
  },
});

/** A failed payment after a skipped check. "Try again" restarts the step and the change is announced. */
export const WithFailure = meta.story({
  args: { scenario: "failed" },
  play: async ({ args, canvas, globals, userEvent }) => {
    const { t, copy } = labels(globals);
    await expect(canvas.getByText(t("actionTimeline.failedNote"))).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: `${t("actionTimeline.retry")} ${copy.steps[2].title}` }),
    );
    await expect(args.onRetry).toHaveBeenCalledWith("pay");
    await expect(canvas.getByRole("status")).toHaveTextContent(`${copy.steps[2].title}: ${t("stepStatus.running")}`);
  },
});

/** The person stopped the agent: the steps that had not finished are skipped. */
export const Stopped = meta.story({ args: { scenario: "stopped" } });

export const Finished = meta.story({
  args: { scenario: "finished" },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull();
  },
});

export const Empty = meta.story({
  args: { scenario: "empty" },
  play: async ({ canvas, globals }) => {
    const { t } = labels(globals);
    await expect(canvas.getByText(t("actionTimeline.empty"))).toBeVisible();
  },
});

/**
 * Drives the fake agent from the first step to a failed payment, then retries it to the end.
 * Checks what screen readers hear: progress through role="status", the failure through role="alert".
 */
export const Live = meta.story({
  args: { scenario: "notStarted", live: true },
  play: async ({ canvas, globals, userEvent }) => {
    const { t, copy } = labels(globals);
    const next = () => userEvent.click(canvas.getByRole("button", { name: copy.advance }));
    const status = canvas.getByRole("status");
    const alert = canvas.getByRole("alert");

    await next();
    await expect(status).toHaveTextContent(`${copy.steps[0].title}: ${t("stepStatus.running")}`);
    await next();
    await expect(status).toHaveTextContent(`${copy.steps[0].title}: ${t("stepStatus.done")}`);
    await expect(status).toHaveTextContent(`${copy.steps[1].title}: ${t("stepStatus.running")}`);
    await next();
    await next();
    await expect(alert).toHaveTextContent(`${copy.steps[2].title}: ${t("stepStatus.failed")}`);

    await userEvent.click(canvas.getByRole("button", { name: new RegExp(`^${t("actionTimeline.retry")} `) }));
    await expect(alert).toBeEmptyDOMElement();
    await next();
    await next();
    await expect(status).toHaveTextContent(t("actionTimeline.allDone"));
  },
});

export const LongText = meta.story({ args: { long: true, scenario: "failed" } });

export const Indonesian = meta.story({ globals: { locale: "id" } });

export const IndonesianWithFailure = meta.story({
  name: "Indonesian, with failure",
  globals: { locale: "id" },
  args: { scenario: "failed" },
});

export const ArabicRTL = meta.story({
  name: "Arabic (RTL)",
  globals: { locale: "ar" },
});

export const ArabicWithFailure = meta.story({
  name: "Arabic (RTL), with failure",
  globals: { locale: "ar" },
  args: { scenario: "failed" },
});

export const Dark = meta.story({ globals: { theme: "dark" } });

export const DarkWithFailure = meta.story({
  name: "Dark, with failure",
  globals: { theme: "dark" },
  args: { scenario: "failed" },
});

export const DarkArabic = meta.story({
  name: "Dark, Arabic (RTL)",
  globals: { theme: "dark", locale: "ar" },
});
