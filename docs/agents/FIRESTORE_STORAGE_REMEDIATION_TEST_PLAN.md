# Firestore & Storage Rules — Remediation and Test Plan

Branch: `audit/firestore-storage-test-plan`
Status: planning only; no production rules or application code changed.

## A03 — Security review decisions

### 1. Pet shop inventory
Do not immediately make all inventory private: the product may intentionally expose a public catalogue. First separate:
- Public catalogue fields: product name, brand, public price, images, public availability label.
- Private tenant fields: exact stock, supplier, internal notes, cost price, reorder threshold, sales metrics.

Target design: public catalogue documents in a dedicated collection; private inventory documents remain scoped by `petShopId == request.auth.uid` (or a trusted tenant membership record). Avoid relying on query filters as the only security boundary.

### 2. User/business profile separation
Create a dedicated public business profile collection with an allowlisted schema. Keep `users/{uid}` private to owner/admin, except explicitly approved minimal public fields. Firestore rules cannot redact individual fields, so client-side field hiding is insufficient.

### 3. Admin authorization
Target privileged authorization on server-issued custom claims. Before changing rules:
- Inventory all admin-only client and server operations.
- Confirm the trusted claim provisioning process.
- Confirm recovery/bootstrap access.
- Migrate current admin access safely.
- Add tests proving a forged `users/{uid}.role = admin` does not grant privileges.
Do not remove the current fallback until migration and recovery are verified.

### 4. Clinic triage
Define immutable fields: `clinicId`, creator/owner IDs, creation timestamp.
Define an explicit status transition graph and validate all changed fields and sizes. Prefer append-only triage event history for clinical auditability.

### 5. Storage
Keep private verification documents owner/admin-only. Add content signature validation in a trusted backend before parsing or processing uploads. MIME metadata and file extension alone are not proof of content type. Define retention/deletion policy for identity and professional verification files.

## A13 — Required emulator test matrix

### Firestore
- Unauthenticated user cannot read/write private user, inventory, clinical or payment documents.
- Shop A cannot read/write Shop B private inventory.
- Public catalogue read returns only intentionally public records.
- Unrelated signed-in user cannot read private business account fields.
- Public business profile contains only allowlisted public fields.
- User cannot self-promote role, plan, verification, suspension or admin status.
- Document role alone does not confer admin privileges after claims migration.
- Clinic A cannot alter Clinic B triage records.
- Clinic cannot change immutable triage ownership fields.
- Invalid triage status transition and malformed fields are denied.
- Pet owner can cancel own appointment but cannot confirm it or alter clinic/owner IDs.
- Payment and abuse report client writes remain denied.

### Storage
- Owner can upload allowed pet image within size bound.
- Unrelated user cannot read, overwrite or delete another user's pet image.
- Oversized files are rejected.
- Disallowed MIME types are rejected.
- Verification documents are private to owner/admin.
- Unrelated user cannot read or delete verification documents.
- Admin access uses the same trusted claim policy as Firestore.

## A13 — Reproducible test tooling gate
Before writing/running tests, verify package manager and lockfile. Root `package.json` currently lacks a test script and does not declare Vitest or `@firebase/rules-unit-testing`, while `tests/firestore-rules.test.ts` imports them. Add exact compatible devDependencies and a test script only after checking the lockfile and CI workflow. Add Storage rules tests using the matching Firebase rules testing SDK.

## A04 — Data migration and compatibility
- Produce a collection inventory mapping: path, owner key, public/private classification, writers, readers, lifecycle and retention.
- Define public/private schema for business profiles and pet shop catalogue.
- Document timestamp representation (Firestore Timestamp vs ISO string) per collection.
- Add migration/backfill scripts only after staging fixture tests and rollback strategy exist.
- No production migration or deletion in this phase.

## Acceptance criteria
1. Every finding has a regression test.
2. Cross-tenant reads/writes are denied in emulator tests.
3. Public business/catalogue data is explicitly allowlisted.
4. Admin privilege depends on trusted server-issued claims after a reviewed migration.
5. Storage tests verify owner isolation, file size and type restrictions.
6. CI runs lint, build and emulator rules tests reproducibly.
7. No production deployment or data migration without explicit human approval.

## Agent ownership
- A03: authorization policy, threat model, rules changes review.
- A04: collection map, public/private schema, migration and rollback.
- A13: emulator tests and test dependencies.
- A15: CI execution and evidence.
- A01: integration and human approval gate.
