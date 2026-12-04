import type { ReactNode } from "react";
import { useLocale } from "../../i18n/useLocale";
import type { RiskLevel } from "../../types";

export interface RiskBadgeProps {
  /** How risky the agent's action is. Shown as text, icon shape and color together. */
  risk: RiskLevel;
  className?: string;
}

const tone: Record<RiskLevel, string> = {
  low: "bg-risk-low-bg text-risk-low",
  medium: "bg-risk-medium-bg text-risk-medium",
  high: "bg-risk-high-bg text-risk-high",
};

/*
 * Each level has its own icon shape (circle, triangle, octagon) so the levels
 * stay distinguishable without color. None of them is directional, so none flips in RTL.
 */
const icons: Record<RiskLevel, ReactNode> = {
  low: (
    <>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M5.25 8.25 7 10l3.75-4" />
    </>
  ),
  medium: (
    <>
      <path d="M8 1.75 14.5 13.5h-13L8 1.75Z" />
      <path d="M8 6v3.5" />
      <path d="M8 11.5v.01" />
    </>
  ),
  high: (
    <>
      <path d="M5.4 1.75h5.2l3.65 3.65v5.2l-3.65 3.65H5.4L1.75 10.6V5.4L5.4 1.75Z" />
      <path d="M8 4.75v4" />
      <path d="M8 11.25v.01" />
    </>
  ),
};

export function RiskBadge({ risk, className }: RiskBadgeProps) {
  const { t } = useLocale();
  return (
    <span
      data-risk={risk}
      className={[
        // The transparent border becomes visible in forced-colors mode, where backgrounds are removed.
        "inline-flex max-w-full items-center gap-1.5 rounded-sm border border-transparent px-2 py-0.5",
        "text-sm font-medium leading-tight",
        tone[risk],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4 shrink-0"
      >
        {icons[risk]}
      </svg>
      <span className="min-w-0">{t(`riskBadge.${risk}`)}</span>
    </span>
  );
}
