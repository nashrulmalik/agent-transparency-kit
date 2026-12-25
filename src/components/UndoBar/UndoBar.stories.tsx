import { useState } from "react";
import { expect, fn, waitFor } from "storybook/test";
import preview from "../../../.storybook/preview";
import { ltr } from "../../i18n/bidi";
import { createT, useLocale, type Locale } from "../../i18n/useLocale";
import { UndoBar, type UndoBarProps } from "./UndoBar";

/* Dummy, per-locale demo copy. In an app the message comes from the agent, already localized. */
const demo: Record<Locale, { run: string; message: string; long: string }> = {
  en: {
    run: "Save the bill",
    message: "The bill was saved to your Finance folder.",
    long: "The electricity, water and internet bills for the Jakarta office and the two branch offices were moved from your inbox to Shared drive › Finance › Utilities › 2026 › December.",
  },
  id: {
    run: "Simpan tagihan",
    message: "Tagihan sudah disimpan ke folder Keuangan Anda.",
    long: "Tagihan listrik, air, dan internet untuk kantor Jakarta dan dua kantor cabang sudah dipindahkan dari kotak masuk Anda ke Drive bersama › Keuangan › Utilitas › 2026 › Desember.",
  },
  ar: {
    run: "حفظ الفاتورة",
    message: `حُفظت فاتورة ${ltr("Example Power Co.")} في مجلد المالية.`,
    long: "نُقلت فواتير الكهرباء والمياه والإنترنت لمكتب جاكرتا والفرعين الآخرين من بريدك الوارد إلى المجلد المشترك › المالية › المرافق › 2026 › ديسمبر.",
  },
};

type DemoArgs = Pick<UndoBarProps, "onUndo" | "onClose" | "durationMs"> & {
  initial?: "open" | "undone" | "closed";
  long?: boolean;
};

/* The button stands in for the agent doing something reversible; the bar never needs it. */
function Demo({ initial = "open", long = false, onUndo, onClose, durationMs }: DemoArgs) {
  const { locale } = useLocale();
  const copy = demo[locale];
  const [run, setRun] = useState(initial === "closed" ? 0 : 1);
  const [open, setOpen] = useState(initial !== "closed");
  const [undone, setUndone] = useState(initial === "undone");

  return (
    <div className="flex max-w-xl flex-col items-start gap-4">
      <button
        type="button"
        onClick={() => {
          setRun(run + 1);
          setUndone(false);
          setOpen(true);
        }}
        className="min-h-(--atk-target-min) rounded-md border border-border-strong bg-surface px-4 font-medium text-text"
      >
        {copy.run}
      </button>
      <div className="w-full">
        <UndoBar
          action={open ? { id: `save-${run}`, message: long ? copy.long : copy.message } : null}
          undone={undone}
          durationMs={durationMs}
          onUndo={(id) => {
            onUndo(id);
            setUndone(true);
          }}
          onClose={(reason) => {
            onClose(reason);
            setOpen(false);
          }}
        />
      </div>
    </div>
  );
}

/* Play functions read labels from the catalog, so they pass in every locale the a11y run uses. */
const labels = (globals: Record<string, unknown>) => {
  const locale = (globals.locale as Locale | undefined) ?? "en";
  const t = createT(locale);
  const copy = demo[locale];
  return { t, copy, undo: `${t("undoBar.undo")} ${copy.message}` };
};

const meta = preview.meta({
  title: "Components/UndoBar",
  component: Demo,
  args: { initial: "open", long: false, onUndo: fn(), onClose: fn() },
  argTypes: { initial: { control: "inline-radio", options: ["open", "undone", "closed"] } },
});

/** Undo is offered for the time in `--atk-undo-window`. Undoing reports the intent and is announced. */
export const Default = meta.story({
  play: async ({ args, canvas, globals, userEvent }) => {
    const { t, undo } = labels(globals);
    await expect(canvas.getByRole("status")).toBeEmptyDOMElement();
    await userEvent.click(canvas.getByRole("button", { name: undo }));
    await expect(args.onUndo).toHaveBeenCalledTimes(1);
    await expect(args.onUndo).toHaveBeenCalledWith("save-1");
    await expect(canvas.getByRole("status")).toHaveTextContent(t("undoBar.undone"));
    await expect(canvas.queryByRole("button", { name: undo })).toBeNull();
    await expect(args.onClose).not.toHaveBeenCalled();
  },
});

/** A new action is announced without moving focus away from what the person is doing. */
export const Announced = meta.story({
  args: { initial: "closed" },
  play: async ({ canvas, globals, userEvent }) => {
    const { t, copy } = labels(globals);
    const run = canvas.getByRole("button", { name: copy.run });
    await expect(canvas.queryByRole("region")).toBeNull();
    await userEvent.click(run);
    await expect(canvas.getByRole("region", { name: t("undoBar.label") })).toBeVisible();
    await expect(canvas.getByRole("status").textContent).toBe(t("undoBar.announce", { message: copy.message }));
    await expect(run).toHaveFocus();
  },
});

/** When the time runs out, the bar asks to close. */
export const TimesOut = meta.story({
  args: { durationMs: 600 },
  play: async ({ args, canvas }) => {
    await waitFor(() => expect(args.onClose).toHaveBeenCalledWith("timeout"), { timeout: 3000 });
    await expect(args.onClose).toHaveBeenCalledTimes(1);
    await expect(canvas.queryByRole("region")).toBeNull();
    await expect(args.onUndo).not.toHaveBeenCalled();
  },
});

/** Keyboard focus inside the bar stops the clock; leaving starts it again. Dismissing returns focus. */
export const PausesOnFocus = meta.story({
  args: { durationMs: 1000 },
  play: async ({ args, canvas, globals, userEvent }) => {
    const { t, copy, undo } = labels(globals);
    await userEvent.tab();
    await userEvent.tab();
    await expect(canvas.getByRole("button", { name: undo })).toHaveFocus();
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await expect(args.onClose).not.toHaveBeenCalled();
    await userEvent.tab();
    await expect(canvas.getByRole("button", { name: t("undoBar.dismiss") })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(args.onClose).toHaveBeenCalledTimes(1);
    await expect(args.onClose).toHaveBeenCalledWith("dismiss");
    await expect(canvas.getByRole("button", { name: copy.run })).toHaveFocus();
  },
});

/** The pointer over the bar stops the clock too; moving away starts it again. */
export const PausesOnHover = meta.story({
  args: { durationMs: 1000 },
  play: async ({ args, canvas, userEvent }) => {
    const bar = canvas.getByRole("region");
    await userEvent.hover(bar);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await expect(args.onClose).not.toHaveBeenCalled();
    await userEvent.unhover(bar);
    await waitFor(() => expect(args.onClose).toHaveBeenCalledWith("timeout"), { timeout: 3000 });
    await expect(args.onClose).toHaveBeenCalledTimes(1);
  },
});

/** Undoing with the keyboard moves focus to Dismiss, because the Undo button is gone. */
export const KeyboardUndo = meta.story({
  play: async ({ canvas, globals, userEvent }) => {
    const { t, undo } = labels(globals);
    await userEvent.tab();
    await userEvent.tab();
    await expect(canvas.getByRole("button", { name: undo })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(canvas.getByRole("button", { name: t("undoBar.dismiss") })).toHaveFocus();
  },
});

/** `durationMs={null}`: the bar stays until the person undoes or dismisses. */
export const NoTimeLimit = meta.story({
  args: { durationMs: null },
  play: async ({ canvas, globals }) => {
    const { t, undo } = labels(globals);
    await expect(canvas.getByRole("button", { name: undo })).toBeVisible();
    await expect(canvas.queryByText(t("undoBar.timeLeft").split("{time}")[0].trim(), { exact: false })).toBeNull();
  },
});

/** Already undone when it opens: shown, but not announced again. */
export const Undone = meta.story({
  args: { initial: "undone", durationMs: null },
  play: async ({ canvas, globals }) => {
    const { t } = labels(globals);
    await expect(canvas.getByText(t("undoBar.undone"))).toBeVisible();
    await expect(canvas.getByRole("status")).toBeEmptyDOMElement();
  },
});

export const LongText = meta.story({ args: { long: true, durationMs: 60000 } });

export const Indonesian = meta.story({ globals: { locale: "id" }, args: { durationMs: 60000 } });

export const ArabicRTL = meta.story({
  name: "Arabic (RTL)",
  globals: { locale: "ar" },
  args: { durationMs: 60000 },
});

export const Dark = meta.story({ globals: { theme: "dark" }, args: { durationMs: 60000 } });

export const DarkUndone = meta.story({
  name: "Dark, undone",
  globals: { theme: "dark" },
  args: { initial: "undone", durationMs: null },
});

export const DarkArabic = meta.story({
  name: "Dark, Arabic (RTL)",
  globals: { theme: "dark", locale: "ar" },
  args: { durationMs: 60000 },
});
