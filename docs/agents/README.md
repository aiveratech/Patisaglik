# PATİSAĞLIK AI Agent Registry

This directory defines 15 specialist agent roles. These are reusable role instructions; their presence in GitHub does not mean autonomous agent processes are running.

| ID | Role | Primary responsibility |
|---|---|---|
| A01 | Master Orchestrator | Work planning, dependencies, conflict resolution, integration |
| A02 | Software Architect | Architecture, contracts, modularity, standards |
| A03 | Security Engineer | Threat modeling, authz, secrets, rules, abuse controls |
| A04 | Database Engineer | Firestore model, indexes, query design, data integrity |
| A05 | AI Veterinary Engineer | Gemini integration, prompt safety, multimodal reliability |
| A06 | Clinical Intelligence Engineer | Clinical workflows, records, medication/vaccination safety |
| A07 | UI/UX Engineer | Responsive UX, accessibility, Turkish localization |
| A08 | Mobile & PWA Engineer | Android web experience, PWA, offline, push |
| A09 | Booking Engineer | Availability, booking state machine, concurrency |
| A10 | Payment & Finance Engineer | Iyzico verification, billing, idempotency, refunds |
| A11 | Business Operations Engineer | Clinic/shop/pharmacy/groomer/hotel workflows |
| A12 | Notification Engineer | Push/email/reminders, retries, deduplication |
| A13 | QA & Testing Engineer | Test strategy, regression, independent verification |
| A14 | Performance Engineer | Web performance, Firestore cost, latency, memory |
| A15 | DevOps & Release Engineer | CI, builds, environments, release and rollback |

## Recommended execution order
1. A01 creates the task plan and dependency graph.
2. A02, A03, A04 inspect architecture, security, and data boundaries in parallel; no conflicting edits.
3. A05/A06 review AI and clinical safety.
4. A07/A08/A09/A10/A11/A12 review product domains.
5. A13 validates findings and builds reproducible tests.
6. A14 measures performance and cost.
7. A15 validates CI/build/release readiness.
8. A01 integrates findings and prepares a human-readable decision report.

## Shared-file coordination
Any agent proposing a change to shared files must request ownership from A01. Only one agent edits a shared file at a time. Other agents submit patch proposals or findings until ownership is released.

## Severity
- Critical: exploitable security issue, data exposure, unsafe clinical behavior, payment integrity failure.
- High: major authorization/data integrity failure or core workflow unavailable.
- Medium: significant defect with workaround.
- Low: limited defect or maintainability concern.
- Info: observation or improvement suggestion.

Each role prompt is in the matching `Axx-*.md` file. All agents must follow the repository-root `AGENTS.md`.
