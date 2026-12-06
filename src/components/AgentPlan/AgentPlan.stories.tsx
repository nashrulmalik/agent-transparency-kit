import { expect, fn } from "storybook/test";
import preview from "../../../.storybook/preview";
import { ltr } from "../../i18n/bidi";
import { createT, useLocale, type Locale } from "../../i18n/useLocale";
import type { AgentStep, RiskLevel, StepStatus } from "../../types";
import { AgentPlan, type AgentPlanProps } from "./AgentPlan";

/*
 * Dummy, per-locale demo copy for the bill-payment scenario. In an app this
 * comes from the agent, already localized; the component never invents it.
 */
type StepCopy = { title: string; detail: string };
const demo: Record<
  Locale,
  { goal: string; steps: [StepCopy, StepCopy, StepCopy, StepCopy]; long: { goal: string; step: StepCopy } }
> = {
  en: {
    goal: "Pay this month's electricity bill",
    steps: [
      { title: "Find the latest bill in your email", detail: "Looks for messages from Example Power Co. in the last 30 days." },
      { title: "Compare it with last month's bill", detail: "Flags the bill if it is much higher than usual." },
      { title: "Pay the bill from your main account", detail: "Example Power Co. · customer no. 0000-0000" },
      { title: "Email the receipt to the office manager", detail: "Sent from your address to manager@example.com." },
    ],
    long: {
      goal: "Pay the electricity, water and internet bills for the Jakarta office and the two branch offices, then file the receipts",
      step: {
        title: "Pay all three bills in a row from the main business account, then save the receipts to the shared Finance folder",
        detail:
          "Example Power Co. · Example Water Utility · Example Internet Provider · customer no. 0000-0000, 1111-1111, 2222-2222. If one payment fails, the agent stops and does not try the others.",
      },
    },
  },
  id: {
    goal: "Bayar tagihan listrik bulan ini",
    steps: [
      { title: "Cari tagihan terbaru di email Anda", detail: "Mencari pesan dari Contoh Listrik dalam 30 hari terakhir." },
      { title: "Bandingkan dengan tagihan bulan lalu", detail: "Menandai tagihan jika jauh lebih tinggi dari biasanya." },
      { title: "Bayar tagihan dari rekening utama Anda", detail: "Contoh Listrik · no. pelanggan 0000-0000" },
      { title: "Kirim bukti bayar ke manajer kantor", detail: "Dikirim dari alamat Anda ke manager@example.com." },
    ],
    long: {
      goal: "Bayar tagihan listrik, air dan internet untuk kantor Jakarta serta dua kantor cabang, lalu simpan bukti bayarnya",
      step: {
        title: "Bayar ketiga tagihan berturut-turut dari rekening bisnis utama, lalu simpan bukti bayar ke folder Keuangan bersama",
        detail:
          "Contoh Listrik · Contoh Air · Contoh Internet · no. pelanggan 0000-0000, 1111-1111, 2222-2222. Jika satu pembayaran gagal, agen berhenti dan tidak mencoba yang lain.",
      },
    },
  },
  ar: {
    goal: "دفع فاتورة الكهرباء لهذا الشهر",
    steps: [
      { title: "البحث عن أحدث فاتورة في بريدك", detail: `يبحث عن رسائل من ${ltr("Example Power Co.")} خلال آخر 30 يومًا.` },
      { title: "مقارنتها بفاتورة الشهر الماضي", detail: "ينبّهك إذا كانت الفاتورة أعلى بكثير من المعتاد." },
      { title: "دفع الفاتورة من حسابك الرئيسي", detail: `${ltr("Example Power Co.")} · رقم العميل 0000-0000` },
      { title: "إرسال الإيصال إلى مدير المكتب", detail: `يُرسل من عنوانك إلى ${ltr("manager@example.com")}.` },
    ],
    long: {
      goal: "دفع فواتير الكهرباء والمياه والإنترنت لمكتب جاكرتا والفرعين الآخرين، ثم حفظ الإيصالات",
      step: {
        title: "دفع الفواتير الثلاث على التوالي من حساب العمل الرئيسي، ثم حفظ الإيصالات في مجلد المالية المشترك",
        detail:
          `${ltr("Example Power Co.")} · ${ltr("Example Water Utility")} · ${ltr("Example Internet Provider")} · 0000-0000، 1111-1111، 2222-2222. إذا فشلت دفعة واحدة، يتوقف الوكيل ولا يحاول الباقي.`,
      },
    },
  },
};

/* Risk and reversibility per step: read, check, pay, send. */
const shape: { id: string; risk: RiskLevel; reversible: boolean }[] = [
  { id: "find-bill", risk: "low", reversible: true },
  { id: "compare", risk: "low", reversible: true },
  { id: "pay", risk: "high", reversible: false },
  { id: "email-receipt", risk: "medium", reversible: false },
];

const scenarios = {
  review: ["pending", "pending", "pending", "pending"],
  inProgress: ["done", "done", "running", "pending"],
  failed: ["done", "skipped", "failed", "pending"],
  finished: ["done", "done", "done", "done"],
} satisfies Record<string, StepStatus[]>;

type Scenario = keyof typeof scenarios | "empty";

type DemoArgs = Pick<AgentPlanProps, "onApprove" | "onReject" | "onEditStep"> & {
  scenario?: Scenario;
  /** Show the plan as read-only: no Approve, Cancel or Edit. */
  readOnly?: boolean;
  long?: boolean;
};

function Demo({ scenario = "review", readOnly = false, long = false, onApprove, onReject, onEditStep }: DemoArgs) {
  const { locale } = useLocale();
  const copy = demo[locale];
  const steps: AgentStep[] =
    scenario === "empty"
      ? []
      : shape.map((s, i) => ({
          ...s,
          ...(long && s.id === "pay" ? copy.long.step : copy.steps[i]),
          status: scenarios[scenario][i],
        }));
  return (
    <div className="max-w-2xl">
      <AgentPlan
        goal={long ? copy.long.goal : copy.goal}
        steps={steps}
        onApprove={readOnly ? undefined : onApprove}
        onReject={readOnly ? undefined : onReject}
        onEditStep={readOnly ? undefined : onEditStep}
      />
    </div>
  );
}

/* Play functions read labels from the catalog, so they pass in every locale the a11y run uses. */
const labels = (globals: Record<string, unknown>) => {
  const locale = (globals.locale as Locale | undefined) ?? "en";
  return { t: createT(locale), copy: demo[locale] };
};

const meta = preview.meta({
  title: "Components/AgentPlan",
  component: Demo,
  args: { scenario: "review", readOnly: false, long: false, onApprove: fn(), onReject: fn(), onEditStep: fn() },
  argTypes: {
    scenario: { control: "inline-radio", options: ["review", "inProgress", "failed", "finished", "empty"] },
  },
});

/** The plan before it runs: every step pending, with low, medium and high risk. */
export const Default = meta.story({
  play: async ({ args, canvas, globals, userEvent }) => {
    const { t, copy } = labels(globals);
    await userEvent.click(canvas.getByRole("button", { name: `${t("agentPlan.edit")} ${copy.steps[2].title}` }));
    await expect(args.onEditStep).toHaveBeenCalledWith("pay");
    await userEvent.click(canvas.getByRole("button", { name: t("agentPlan.approve") }));
    await expect(args.onApprove).toHaveBeenCalledTimes(1);
    await expect(args.onReject).not.toHaveBeenCalled();
  },
});

export const Rejected = meta.story({
  play: async ({ args, canvas, globals, userEvent }) => {
    const { t } = labels(globals);
    await userEvent.click(canvas.getByRole("button", { name: t("agentPlan.reject") }));
    await expect(args.onReject).toHaveBeenCalledTimes(1);
    await expect(args.onApprove).not.toHaveBeenCalled();
  },
});

/** Running: done, running and pending steps. Only the pending step can still be edited; Approve and Cancel are gone. */
export const InProgress = meta.story({
  args: { scenario: "inProgress" },
  play: async ({ canvas, globals }) => {
    const { t, copy } = labels(globals);
    await expect(canvas.getAllByRole("button", { name: new RegExp(`^${t("agentPlan.edit")} `) })).toHaveLength(1);
    const current = canvas.getByRole("listitem", { current: "step" });
    await expect(current).toHaveTextContent(copy.steps[2].title);
    await expect(current).toHaveTextContent(t("stepStatus.running"));
  },
});

/** A failed payment, a skipped check, and a step that never started. */
export const WithFailure = meta.story({ args: { scenario: "failed" } });

export const Finished = meta.story({
  args: { scenario: "finished" },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull();
  },
});

/** No callbacks: the plan is shown for reference only, with no footer or Edit buttons. */
export const ReadOnly = meta.story({
  args: { readOnly: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull();
  },
});

export const Empty = meta.story({
  args: { scenario: "empty" },
  play: async ({ canvas, globals }) => {
    const { t } = labels(globals);
    await expect(canvas.getByText(t("agentPlan.empty"))).toBeVisible();
    await expect(canvas.queryByRole("button")).toBeNull();
  },
});

export const LongText = meta.story({ args: { long: true } });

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

export const DarkInProgress = meta.story({
  name: "Dark, in progress",
  globals: { theme: "dark" },
  args: { scenario: "inProgress" },
});

export const DarkArabic = meta.story({
  name: "Dark, Arabic (RTL)",
  globals: { theme: "dark", locale: "ar" },
  args: { scenario: "failed" },
});
