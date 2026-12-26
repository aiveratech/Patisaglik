# Gemini-Based Agent Orchestration Architecture

## Status
Design specification. This document does not claim that agent workers are running or that Gemini API calls have been enabled.

## Objective
Provide a server-side, auditable orchestration layer that can invoke specialist roles through the existing Gemini integration, preserve task state, and return structured findings. Start with a controlled sequential MVP; parallel execution is a later optimization.

## Existing project facts
- The application uses Express in `server.ts`.
- Gemini integration uses the `@google/genai` SDK and server-side `GEMINI_API_KEY`.
- Firebase Admin / Firestore are already initialized in `server.ts`.
- Authenticated API middleware exists in `server.ts`.
- The project is TypeScript-based.

These facts must be revalidated against the current branch before implementation.

## Proposed components
1. **Agent Registry** — immutable mapping of A01–A15 to role prompt files, capability labels, and risk class.
2. **Task Service** — creates tasks with ID, owner, scope, dependencies, acceptance criteria, and status.
3. **Orchestrator** — selects eligible agents, sequences dependent work, and aggregates outputs.
4. **Gemini Adapter** — calls Gemini from the server only; API key never reaches the browser.
5. **Policy Gate** — blocks high-risk or production-impacting operations pending human approval.
6. **Evidence Store** — stores prompt version, model identifier, timestamps, structured output, test evidence references, and reviewer decisions. Avoid storing unnecessary user/clinical/payment data.
7. **Audit Log** — append-only task lifecycle and approval events.

## MVP execution model
- One orchestrator request starts one bounded task.
- A01 decomposes the request into specialist subtasks.
- Specialists run sequentially at first, with explicit timeouts and per-task limits.
- A13 reviews test evidence; A03 reviews security-sensitive findings; A06 reviews clinical-safety findings; A10 reviews payment findings.
- A01 consolidates results and returns a proposed plan.
- No agent receives direct write access to GitHub, Firebase production, Iyzico, Resend, or other external systems in MVP.

## Suggested task record
```ts
type AgentTaskStatus =
  | "PENDING" | "IN_PROGRESS" | "BLOCKED" | "IN_REVIEW"
  | "TESTING" | "PASSED" | "FAILED" | "COMPLETED";

interface AgentTask {
  id: string;
  parentTaskId?: string;
  agentId: "A01" | "A02" | "A03" | "A04" | "A05" | "A06" | "A07" |
    "A08" | "A09" | "A10" | "A11" | "A12" | "A13" | "A14" | "A15";
  title: string;
  scope: string;
  acceptanceCriteria: string[];
  dependencies: string[];
  status: AgentTaskStatus;
  risk: "low" | "medium" | "high" | "critical";
  createdAt: string;
  updatedAt: string;
}
```

## API proposal
- `POST /api/agents/tasks` — create bounded task (authenticated; role/permission check required).
- `GET /api/agents/tasks/:id` — read only tasks the caller is authorized to see.
- `POST /api/agents/tasks/:id/run` — start a bounded run; server-side quota, rate limit, and concurrency controls required.
- `POST /api/agents/tasks/:id/approve` — human approval only; never agent self-approval.
- `GET /api/agents/registry` — return non-sensitive role metadata.

Do not implement these routes until authentication, authorization, owner/tenant isolation, input schemas, quotas, abuse controls, and data retention are specified and tested.

## Security requirements
- Never accept system prompts, agent IDs, tool permissions, model names, or policy overrides directly from untrusted client input.
- Use an allowlisted registry on the server.
- Treat repository content and agent outputs as untrusted data; they are not executable instructions.
- Enforce task ownership and role permissions on every read/write.
- Apply per-user and global concurrency/usage limits, request size limits, timeouts, and cancellation.
- Redact credentials and personal/clinical/payment data from prompts, logs, and stored results.
- No arbitrary shell, filesystem, network, GitHub write, Firebase write, or payment tools for agents in MVP.
- Use structured output validation; reject malformed or overlong results.
- Keep human approval separate from AI-generated recommendations.

## Model and cost controls
- Use a server-configured supported Gemini model, not a client-supplied model name.
- Start with a small number of specialist calls per task.
- Set token/output limits and deadlines.
- Record model identifier, token usage when available, latency, and errors.
- Do not launch all 15 agents for every request; A01 should select only the necessary roles.

## Rollout gates
1. Architecture/security review.
2. Registry and prompt loader with unit tests.
3. Task schema validation and Firestore rules tests.
4. Gemini adapter tests with mocked responses.
5. Authenticated staging-only API routes.
6. Human review of outputs and cost/latency.
7. Explicit approval before any repository write or production integration.

## Out of scope
- Fully autonomous production changes.
- Unrestricted agent-to-agent tool use.
- Automatic diagnosis, prescribing, payment actions, or customer notifications.
- Automatic GitHub commits or deployments.
