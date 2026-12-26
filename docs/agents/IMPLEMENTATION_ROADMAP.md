# Agent Orchestration Implementation Roadmap

## Phase 0 — Governance (completed as repository documentation)
- [x] Define 15 specialist roles.
- [x] Define global operating protocol.
- [x] Define shared-file coordination and approval gates.

## Phase 1 — Runtime design (documented)
- [x] Define server-side Gemini orchestration architecture.
- [x] Define task lifecycle and schema.
- [x] Define security and cost controls.
- [ ] Review design against current repository and Firebase rules.

## Phase 2 — Safe MVP implementation
- [ ] Implement typed agent registry and prompt loader.
- [ ] Add unit tests for registry and task validation.
- [ ] Implement Gemini adapter with mocked tests and strict timeout/output bounds.
- [ ] Implement Firestore task repository and ownership rules.
- [ ] Add authenticated, rate-limited task APIs.
- [ ] Add audit events and retention policy.
- [ ] Verify no client-side API key exposure.

## Phase 3 — Staging validation
- [ ] Validate auth and tenant isolation with emulator tests.
- [ ] Validate quota, concurrency, timeout, and cancellation behavior.
- [ ] Evaluate specialist output quality and refusal/safety behavior.
- [ ] Measure token cost and latency per task.
- [ ] Obtain security and clinical review.

## Phase 4 — Controlled expansion
- [ ] Add dependency-aware multi-agent sequencing.
- [ ] Add reviewer agents for security, clinical, payments, and QA.
- [ ] Add optional parallel execution for independent low-risk tasks.
- [ ] Add human-approved GitHub PR creation only after separate security review.

## Release rule
No phase is complete without reproducible evidence. Documentation checkboxes must be updated only after the corresponding work is actually implemented and verified.
