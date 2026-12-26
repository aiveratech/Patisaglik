export const AGENT_IDS = [
  "A01", "A02", "A03", "A04", "A05", "A06", "A07", "A08",
  "A09", "A10", "A11", "A12", "A13", "A14", "A15",
] as const;

export type AgentId = (typeof AGENT_IDS)[number];
export type AgentRisk = "low" | "medium" | "high" | "critical";

export interface AgentDefinition {
  id: AgentId;
  name: string;
  promptPath: string;
  domains: readonly string[];
  defaultRisk: AgentRisk;
  requiresHumanReview: boolean;
}

export const AGENT_REGISTRY: Readonly<Record<AgentId, AgentDefinition>> = {
  A01: { id: "A01", name: "Master Orchestrator", promptPath: "docs/agents/A01-master-orchestrator.md", domains: ["planning", "coordination", "integration"], defaultRisk: "high", requiresHumanReview: true },
  A02: { id: "A02", name: "Software Architect", promptPath: "docs/agents/A02-software-architect.md", domains: ["architecture", "contracts", "refactoring"], defaultRisk: "medium", requiresHumanReview: false },
  A03: { id: "A03", name: "Security Engineer", promptPath: "docs/agents/A03-security-engineer.md", domains: ["security", "authorization", "threat-model"], defaultRisk: "high", requiresHumanReview: true },
  A04: { id: "A04", name: "Database Engineer", promptPath: "docs/agents/A04-database-engineer.md", domains: ["firestore", "data-integrity", "indexes"], defaultRisk: "high", requiresHumanReview: true },
  A05: { id: "A05", name: "AI Veterinary Engineer", promptPath: "docs/agents/A05-ai-veterinary-engineer.md", domains: ["gemini", "multimodal", "ai-safety"], defaultRisk: "high", requiresHumanReview: true },
  A06: { id: "A06", name: "Clinical Intelligence Engineer", promptPath: "docs/agents/A06-clinical-intelligence.md", domains: ["clinical-workflows", "records", "clinical-safety"], defaultRisk: "critical", requiresHumanReview: true },
  A07: { id: "A07", name: "UI/UX Engineer", promptPath: "docs/agents/A07-ui-ux-engineer.md", domains: ["ui", "ux", "accessibility", "localization"], defaultRisk: "low", requiresHumanReview: false },
  A08: { id: "A08", name: "Mobile & PWA Engineer", promptPath: "docs/agents/A08-mobile-pwa-engineer.md", domains: ["mobile", "pwa", "offline", "push"], defaultRisk: "medium", requiresHumanReview: false },
  A09: { id: "A09", name: "Booking Engineer", promptPath: "docs/agents/A09-booking-engineer.md", domains: ["appointments", "availability", "concurrency"], defaultRisk: "high", requiresHumanReview: true },
  A10: { id: "A10", name: "Payment & Finance Engineer", promptPath: "docs/agents/A10-payment-finance-engineer.md", domains: ["iyzico", "billing", "webhooks"], defaultRisk: "critical", requiresHumanReview: true },
  A11: { id: "A11", name: "Business Operations Engineer", promptPath: "docs/agents/A11-business-operations-engineer.md", domains: ["business-roles", "inventory", "marketplace"], defaultRisk: "medium", requiresHumanReview: false },
  A12: { id: "A12", name: "Notification Engineer", promptPath: "docs/agents/A12-notification-engineer.md", domains: ["email", "push", "reminders"], defaultRisk: "high", requiresHumanReview: true },
  A13: { id: "A13", name: "QA & Testing Engineer", promptPath: "docs/agents/A13-qa-testing-engineer.md", domains: ["testing", "regression", "verification"], defaultRisk: "medium", requiresHumanReview: false },
  A14: { id: "A14", name: "Performance Engineer", promptPath: "docs/agents/A14-performance-engineer.md", domains: ["performance", "cost", "scalability"], defaultRisk: "medium", requiresHumanReview: false },
  A15: { id: "A15", name: "DevOps & Release Engineer", promptPath: "docs/agents/A15-devops-release-engineer.md", domains: ["ci", "build", "release"], defaultRisk: "high", requiresHumanReview: true },
};

export function getAgentDefinition(id: string): AgentDefinition | null {
  return Object.prototype.hasOwnProperty.call(AGENT_REGISTRY, id)
    ? AGENT_REGISTRY[id as AgentId]
    : null;
}
