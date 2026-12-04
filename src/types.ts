export type StepStatus = "pending" | "running" | "done" | "failed" | "skipped";
export type RiskLevel = "low" | "medium" | "high";

export interface AgentStep {
  id: string;
  title: string; // already localized
  detail?: string;
  status: StepStatus;
  risk: RiskLevel;
  reversible: boolean;
}
