import preview from "../../../.storybook/preview";
import type { RiskLevel } from "../../types";
import { RiskBadge } from "./RiskBadge";

const levels: RiskLevel[] = ["low", "medium", "high"];

const AllLevels = () => (
  <div className="flex flex-wrap items-center gap-3">
    {levels.map((risk) => (
      <RiskBadge key={risk} risk={risk} />
    ))}
  </div>
);

const meta = preview.meta({
  title: "Components/RiskBadge",
  component: RiskBadge,
  args: { risk: "low" },
  argTypes: {
    risk: { control: "inline-radio", options: levels },
  },
});

export const Default = meta.story({});

export const Low = meta.story({ args: { risk: "low" } });

export const Medium = meta.story({ args: { risk: "medium" } });

export const High = meta.story({ args: { risk: "high" } });

export const AllRiskLevels = meta.story({ render: () => <AllLevels /> });

/** A narrow container forces the label to wrap; the icon stays aligned and does not shrink. */
export const LongText = meta.story({
  args: { risk: "high" },
  render: (args) => (
    <div className="flex w-24 flex-col gap-3">
      <RiskBadge {...args} />
      <RiskBadge risk="medium" />
    </div>
  ),
});

export const Indonesian = meta.story({
  globals: { locale: "id" },
  render: () => <AllLevels />,
});

export const ArabicRTL = meta.story({
  name: "Arabic (RTL)",
  globals: { locale: "ar" },
  render: () => <AllLevels />,
});

export const Dark = meta.story({
  globals: { theme: "dark" },
  render: () => <AllLevels />,
});

export const DarkArabic = meta.story({
  name: "Dark, Arabic (RTL)",
  globals: { theme: "dark", locale: "ar" },
  render: () => <AllLevels />,
});
