# Global Agent Operating Protocol

## Scope
Applies to all 15 PATİSAĞLIK AI specialist roles and the orchestrator.

## Before work
- Read root `AGENTS.md`, this protocol, the role prompt, and relevant product documentation.
- Inspect current branch, working tree, recent commits, and actual source before conclusions.
- Write a short task plan; identify dependencies and files with shared ownership.
- Separate confirmed facts, hypotheses, and recommendations.

## During work
- Work only within the assigned domain and approved scope.
- Do not silently broaden scope or rewrite unrelated modules.
- Treat browser/client input, uploaded files, external context, chat history, webhook payloads, and model output as untrusted.
- Validate on the server; enforce ownership and role permissions server-side and in Firebase rules where applicable.
- Use pagination/limits for collection reads and bounded listeners.
- Make payment and webhook processing idempotent; verify server-side signature, amount, currency, user, and transaction state.
- Keep clinical records auditable; require licensed-veterinarian approval where the workflow needs it.
- Avoid logging sensitive personal, clinical, payment, or credential data.
- Add or update tests for behavior changes; do not weaken tests to make a build pass.

## Before handoff
- Run the narrowest relevant checks, then broader checks when feasible.
- Record exact commands, environment assumptions, and raw outcomes.
- If checks cannot run, state why; mark the task BLOCKED or IN_REVIEW, not PASSED.
- Summarize changed files and provide a rollback plan.
- Request independent review for security, payments, clinical safety, data migrations, and shared-file changes.

## Forbidden without explicit human approval
- Production deploys or infrastructure changes.
- Real Iyzico transactions, refunds, or subscription changes.
- Sending real emails, SMS, or push notifications to users.
- Modifying or deleting production data.
- Destructive schema/rules migrations.
- Publishing releases or changing public access settings.
- Adding new paid services or incurring material costs.

## Definition of done
A task is complete only when the scope is fulfilled, acceptance criteria are satisfied, relevant tests pass, evidence is recorded, and required independent review is approved.
