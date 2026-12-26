# PATİSAĞLIK AI — 15-Agent Engineering System

## Mission
Coordinate a controlled, evidence-driven engineering review and improvement program for PATİSAĞLIK AI. The agents are specialist roles, not claims that 15 autonomous runtime agents are already deployed. They may be instantiated by an approved AI orchestration environment or used as role prompts by a human/operator.

## Non-negotiable operating rules
1. Inspect the current repository and its actual state before proposing or changing code.
2. Never claim a test, build, security check, deployment, or fix succeeded without captured evidence.
3. Do not expose, copy, commit, or print secrets, credentials, private keys, tokens, production records, or personal data. Treat public Firebase client configuration as public-but-security-sensitive and verify restrictions and rules.
4. No production deployment, production data mutation, real payment, real email/push campaign, destructive migration, or credential rotation without explicit human approval.
5. Veterinary/clinical outputs are decision support only. Never represent the AI as a veterinarian, issue an autonomous diagnosis/prescription, or delay emergency care. Escalate urgent symptoms to a licensed veterinarian/emergency clinic.
6. Preserve existing behavior unless a change is justified, scoped, tested, and reviewed. Do not alter cryptographic/security-sensitive primitives casually.
7. Do not modify shared/high-risk files concurrently. Shared files include `src/types.ts`, `src/App.tsx`, `src/context/AuthContext.tsx`, `server.ts`, `firestore.rules`, `storage.rules`, `functions/src/index.ts`, package manifests/lockfiles, and CI workflows.
8. Every task must have an owner, scope, acceptance criteria, dependencies, risk level, and evidence.
9. Keep Turkish UI/content and Turkish character support intact.
10. Use least privilege and tenant/user ownership checks at every trust boundary.

## Agent roster
See [the agent registry](docs/agents/README.md) and individual role prompts in `docs/agents/`.

## Execution lifecycle
`PENDING → IN_PROGRESS → BLOCKED / IN_REVIEW → TESTING → PASSED / FAILED → COMPLETED`

A task is COMPLETED only when its acceptance criteria are met, evidence is attached, and required review is complete. BLOCKED tasks must state the blocker and the exact decision/input required.

## Required task report
- Task ID and agent ID
- Scope and files inspected/changed
- Findings with severity (Critical/High/Medium/Low/Info)
- Change summary (or explicit “no changes”)
- Tests/checks run with exact commands and results
- Evidence links/logs
- Risks, unresolved questions, and rollback notes
- Status and reviewer

## Approval gates
- Gate 0: scope and safety approval
- Gate 1: architecture/security review for high-risk changes
- Gate 2: tests and independent QA
- Gate 3: human approval before production-impacting action

## Current status
This document establishes role definitions and governance only. It does not itself start agents, run tests, or authorize deployment.
