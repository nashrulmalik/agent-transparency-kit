import type { ReactNode } from "react";
import type { StepStatus } from "../../types";

/* Shared by AgentPlan and ActionTimeline, so a status looks the same wherever a step appears. */

export const iconProps = {
  className: "size-4 shrink-0",
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  focusable: false,
} as const;

/* None of the status icons is directional, so none flips in RTL. */
export const statusIcons: Record<StepStatus, ReactNode> = {
  pending: <circle cx="8" cy="8" r="6.25" strokeDasharray="2.5 2" />,
  running: (
    <>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M8 4.5V8l2.25 1.5" />
    </>
  ),
  done: (
    <>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M5.25 8.25 7 10l3.75-4" />
    </>
  ),
  failed: (
    <>
      <circle cx="8" cy="8" r="6.25" />
      <path d="m5.75 5.75 4.5 4.5M10.25 5.75l-4.5 4.5" />
    </>
  ),
  skipped: (
    <>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M5.25 8h5.5" />
    </>
  ),
};
