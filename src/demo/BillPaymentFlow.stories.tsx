import { expect, screen, waitFor } from "storybook/test";
import preview from "../../.storybook/preview";
import { createT, useLocale, type Locale } from "../i18n/useLocale";
import { BillPaymentFlow, type BillPaymentFlowProps } from "./BillPaymentFlow";
import { billPaymentCopy } from "./billPaymentCopy";

function Demo(args: BillPaymentFlowProps) {
  const { t } = useLocale();
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <p className="text-muted">{t("billDemo.intro")}</p>
      <BillPaymentFlow {...args} />
    </div>
  );
}

const meta = preview.meta({
  title: "Demo/Bill payment",
  component: Demo,
  args: { stepMs: 1500, failFirstPayment: false },
});

/* Helpers for the play functions. Labels come from the catalog, so they pass in every locale. */
const slow = { timeout: 5000 };

const start = (globals: Record<string, unknown>) => {
  const locale = (globals.locale as Locale | undefined) ?? "en";
  const t = createT(locale);
  const copy = billPaymentCopy[locale];
  const button = (name: string) => screen.findByRole("button", { name }, slow);
  return {
    t,
    copy,
    button,
    /** Approve the plan and answer which bill to pay, up to "The payment is ready". */
    async toReady(userEvent: { click: (el: Element) => Promise<void> }) {
      await userEvent.click(await button(t("agentPlan.approve")));
      await userEvent.click(await screen.findByRole("radio", { name: copy.bills.november.label }, slow));
      await userEvent.click(await button(t("handoffPrompt.submit")));
      await screen.findByRole("heading", { name: t("billDemo.readyTitle") }, slow);
    },
    /** Review and confirm the payment. */
    async pay(userEvent: { click: (el: Element) => Promise<void> }) {
      await userEvent.click(await button(t("billDemo.review")));
      await userEvent.click(await button(copy.confirm.label));
    },
  };
};

/** Try it: approve the plan and follow the agent. Nothing runs by itself. */
export const Default = meta.story();

/** The first payment fails. Nothing is paid, and trying again asks for a new confirmation. */
export const FailedPayment = meta.story({ name: "Try it: a failed payment", args: { failFirstPayment: true } });

export const Indonesian = meta.story({ name: "Try it: Indonesian", globals: { locale: "id" } });

export const ArabicRTL = meta.story({ name: "Try it: Arabic (RTL)", globals: { locale: "ar" } });

export const Dark = meta.story({ name: "Try it: dark", globals: { theme: "dark" } });

/** The agent stops to ask which bill to pay. */
export const AsksWhichBill = meta.story({
  name: "Test: asks which bill",
  args: { stepMs: 50 },
  play: async ({ globals, userEvent }) => {
    const { t, copy, button } = start(globals);
    await userEvent.click(await button(t("agentPlan.approve")));
    await expect(await screen.findByRole("heading", { name: copy.choose.title }, slow)).toBeVisible();
    await expect(screen.queryByRole("dialog")).toBeNull();
  },
});

/** Correct both assumptions, pay, and find the corrections in the confirmation and the receipt. Then undo everything. */
export const FullRun = meta.story({
  name: "Test: full run",
  args: { stepMs: 50 },
  play: async ({ canvasElement, globals, userEvent }) => {
    const { t, copy, button, toReady } = start(globals);
    await toReady(userEvent);

    const savings = copy.account.options[0];
    await userEvent.click(await button(`${t("assumptionNote.change")} ${copy.account.text}`));
    await userEvent.click(screen.getByRole("radio", { name: savings }));
    await userEvent.click(await button(t("assumptionNote.save")));
    await userEvent.click(await button(`${t("assumptionNote.change")} ${copy.folder.text}`));
    await userEvent.type(screen.getByRole("textbox"), "2026{Enter}");

    await userEvent.click(await button(t("billDemo.review")));
    await expect(await screen.findByRole("dialog")).toHaveTextContent(savings);
    await userEvent.click(await button(copy.confirm.label));

    const bar = await screen.findByRole("region", { name: t("undoBar.label") }, slow);
    await expect(bar).toHaveTextContent("2026");
    const receipt = screen.getByRole("region", { name: copy.goal });
    await expect(receipt).toHaveTextContent(savings);
    await expect(receipt).toHaveTextContent(t("actionReceipt.outcome.completed"));
    await waitFor(() => expect(canvasElement).toContainElement(document.activeElement as HTMLElement));

    await userEvent.click(screen.getByRole("button", { name: new RegExp(`^${t("undoBar.undo")} .*2026`) }));
    await expect(receipt).toHaveTextContent(copy.saveUndone);
    await userEvent.click(await button(`${t("actionReceipt.undo")} ${copy.goal}`));
    await expect(receipt).toHaveTextContent(t("actionReceipt.outcome.undone"));

    await userEvent.click(await button(t("billDemo.restart")));
    await expect(await button(t("agentPlan.approve"))).toBeVisible();
  },
});

/** A failed payment is reported as such. Trying again needs a new confirmation. */
export const FailAndRetry = meta.story({
  name: "Test: fail and try again",
  args: { stepMs: 50, failFirstPayment: true },
  play: async ({ globals, userEvent }) => {
    const { t, copy, toReady, pay } = start(globals);
    await toReady(userEvent);
    await pay(userEvent);
    await expect(await screen.findByText(copy.payFailed, undefined, slow)).toBeVisible();
    await userEvent.click(await screen.findByRole("button", { name: new RegExp(`^${t("actionTimeline.retry")}`) }));
    await expect(screen.queryByRole("dialog")).toBeNull();
    await pay(userEvent);
    await expect(await screen.findByText(t("actionReceipt.outcome.completed"), undefined, slow)).toBeVisible();
  },
});

/** Cancelling the confirmation pays nothing and keeps the review open. Stopping then shows a receipt without a payment. */
export const CancelAndStop = meta.story({
  name: "Test: cancel and stop",
  args: { stepMs: 50 },
  play: async ({ globals, userEvent }) => {
    const { t, copy, button, toReady } = start(globals);
    await toReady(userEvent);
    const review = await button(t("billDemo.review"));
    await userEvent.click(review);
    await userEvent.click(await button(t("confirmAction.cancel")));
    await waitFor(() => expect(review).toHaveFocus());
    await userEvent.click(await button(t("handoffPrompt.stop")));
    const receipt = await screen.findByRole("region", { name: copy.goal });
    await expect(receipt).toHaveTextContent(t("actionReceipt.outcome.stopped"));
    await expect(receipt).toHaveTextContent(t("actionReceipt.nothingToUndo"));
    await expect(receipt).toHaveTextContent(t("billDemo.nothingPaid"));
    await expect(receipt).not.toHaveTextContent(t("actionReceipt.irreversible"));
    await expect(receipt).not.toHaveTextContent("TRX-");
  },
});

/** Turning the plan down: the agent does nothing. */
export const Declined = meta.story({
  name: "Test: plan declined",
  args: { stepMs: 50 },
  play: async ({ globals, userEvent }) => {
    const { t, button } = start(globals);
    await userEvent.click(await button(t("agentPlan.reject")));
    await expect(screen.queryByRole("list")).toBeNull();
    await expect(screen.getAllByText(t("billDemo.declined")).length).toBeGreaterThan(0);
    await expect(await button(t("billDemo.restart"))).toBeVisible();
  },
});
