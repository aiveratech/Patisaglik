import { AGENT_IDS, type AgentId, type AgentRisk } from "./registry";

export const TASK_STATUSES = [
  "PENDING", "IN_PROGRESS", "BLOCKED", "IN_REVIEW",
  "TESTING", "PASSED", "FAILED", "COMPLETED",
] as const;
export type AgentTaskStatus = (typeof TASK_STATUSES)[number];

export interface AgentTaskInput {
  agentId: AgentId;
  title: string;
  scope: string;
  acceptanceCriteria: string[];
  dependencies?: string[];
  risk: AgentRisk;
}

export interface AgentTask extends AgentTaskInput {
  id: string;
  ownerUid: string;
  status: AgentTaskStatus;
  dependencies: string[];
  createdAt: string;
  updatedAt: string;
}

const RISKS = ["low", "medium", "high", "critical"] as const;

export function validateAgentTaskInput(value: unknown):
  | { valid: true; value: AgentTaskInput }
  | { valid: false; error: string } {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { valid: false, error: "Task body must be an object." };
  }
  const v = value as Record<string, unknown>;
  if (typeof v.agentId !== "string" || !AGENT_IDS.includes(v.agentId as AgentId)) {
    return { valid: false, error: "Unknown agentId." };
  }
  if (typeof v.title !== "string" || v.title.trim().length < 3 || v.title.length > 160) {
    return { valid: false, error: "Title must be 3–160 characters." };
  }
  if (typeof v.scope !== "string" || v.scope.trim().length < 10 || v.scope.length > 5000) {
    return { valid: false, error: "Scope must be 10–5000 characters." };
  }
  if (!Array.isArray(v.acceptanceCriteria) || v.acceptanceCriteria.length < 1 || v.acceptanceCriteria.length > 20 ||
      !v.acceptanceCriteria.every((x) => typeof x === "string" && x.trim().length > 0 && x.length <= 500)) {
    return { valid: false, error: "Provide 1–20 valid acceptance criteria." };
  }
  const risk = typeof v.risk === "string" ? v.risk : "medium";
  if (!RISKS.includes(risk as AgentRisk)) {
    return { valid: false, error: "Invalid risk level." };
  }
  const dependencies = v.dependencies === undefined ? [] : v.dependencies;
  if (!Array.isArray(dependencies) || dependencies.length > 20 ||
      !dependencies.every((x) => typeof x === "string" && x.length <= 128)) {
    return { valid: false, error: "Invalid dependencies." };
  }
  return {
    valid: true,
    value: {
      agentId: v.agentId as AgentId,
      title: v.title.trim(),
      scope: v.scope.trim(),
      acceptanceCriteria: (v.acceptanceCriteria as string[]).map((x) => x.trim()),
      dependencies: dependencies as string[],
      risk: risk as AgentRisk,
    },
  };
}
