# PATİSAĞLIK AI — Security & Database Audit (2026-12-26)

## Scope and evidence
Read-only review of the current `main` branch:
- `firestore.rules`
- `storage.rules`
- `firebase-blueprint.json`
- `package.json`
- `tests/firestore-rules.test.ts`
- `functions/src/payment.ts`
- `functions/src/notifications.ts`
- `functions/src/rateLimiter.ts`
- `src/context/AuthContext.tsx`

No source or security rules were changed in this review. No emulator, build, or automated test was run. Findings below are static-review findings and require regression tests.

## Findings

### F-01 — Pet shop inventory read access is not tenant-scoped
- Severity: High
- Evidence: `firestore.rules`, `match /pet_shop_inventory/{itemId}`, `allow get: if isAuth(); allow list: if isAuth();`
- Impact: Any authenticated user can read inventory documents across pet shops, including prices and stock fields.
- Recommendation: Restrict document reads to the owning `petShopId` or a deliberately public catalogue projection. Separate public product catalogue data from private stock quantities and business-only fields. Do not simply add an owner filter if the app intentionally exposes public listings; define the intended public/private field boundary first.
- Required tests: unauthenticated denied; shop A can read own stock; shop B cannot read shop A private stock; public catalogue only exposes approved fields.

### F-02 — User directory list/get exposes complete business profile documents
- Severity: High
- Evidence: `firestore.rules`, `match /users/{uid}`: authenticated users may get documents whose role is veterinarian, pet shop, groomer, or pharmacy; list is permitted for those roles. Firestore rules do not redact fields.
- Impact: Fields in the same user document (for example email, phone, address, verification/suspension and other profile metadata) may be readable by any authenticated user when the document qualifies.
- Recommendation: Move public business-card fields into a separate public collection with an explicit minimal schema. Keep private account and verification fields owner/admin-only. Do not rely on client-side field hiding.
- Required tests: authenticated unrelated user cannot read private user document; public business profile contains only approved fields; owner/admin access remains.

### F-03 — Storage upload rules trust MIME metadata and lack explicit file-type/content validation
- Severity: Medium
- Evidence: `storage.rules`, `pet_photos` accepts any content type matching `image/.*`; `verification_docs` accepts PDF or image MIME metadata.
- Impact: MIME metadata can be client-controlled; malformed or active content may be stored under an allowed content type. Verification documents contain sensitive identity/business information.
- Recommendation: Keep strict size limits, validate file signatures/content in a trusted backend before processing, use randomized object names, avoid public URLs, and define retention/deletion controls for verification documents. Consider narrower allowlists for image formats.
- Required tests: reject oversized uploads and disallowed MIME types; verify owner isolation and admin access; test deletion/retention workflow.

### F-04 — User role is used as an admin authorization source in Firestore rules
- Severity: High
- Evidence: `firestore.rules` `isAdmin()` trusts `users/{uid}.role == 'admin'`; `src/context/AuthContext.tsx` also treats fetchedRole === 'admin' as admin in the client.
- Impact: A user document becomes a security-sensitive authorization source. Current self-update rules appear to prevent ordinary self-promotion, but any alternate privileged write path or rules regression could grant broad admin access. Client UI state is not an authorization boundary.
- Recommendation: Use server-issued custom claims as the sole admin authority for privileged operations, set only by trusted Admin SDK code. Remove document-role fallback from security-sensitive rules and server authorization after a migration plan. Keep client admin UI derived from verified claims only.
- Required tests: ordinary user cannot self-promote; forged user profile role does not grant admin; custom-claim admin retains intended permissions.

### F-05 — Clinic triage update allows owner to alter arbitrary fields
- Severity: Medium
- Evidence: `firestore.rules`, `match /clinic_triage/{id}`: update checks only existing `clinicId` ownership or admin; it does not constrain changed fields or validate the new document.
- Impact: A clinic account may rewrite identifiers, urgency, status, timestamps, or other fields without a defined state transition policy.
- Recommendation: Define allowed status transitions and immutable fields; validate field types and allowed keys on create/update. Keep clinical triage history append-only where feasible.
- Required tests: clinic cannot change clinicId; only allowed status transitions; owner/admin access; reject malformed urgency and oversized fields.

### F-06 — Storage admin authorization differs from Firestore admin authorization
- Severity: Medium
- Evidence: `storage.rules` `isAdmin()` checks custom claim or verified bootstrap email only; Firestore also checks user document role.
- Impact: The same operator may have different access in Storage and Firestore. Document-role admins may unexpectedly lack Storage access; more importantly, policy is inconsistent and difficult to audit.
- Recommendation: Standardize admin authorization around trusted custom claims and document the migration/claim provisioning process.
- Required tests: same claim-based admin access matrix for Firestore and Storage.

### F-07 — Firestore rules test coverage misses the highest-risk cases
- Severity: Medium
- Evidence: `tests/firestore-rules.test.ts` has six tests and does not cover pet shop inventory cross-tenant reads, public user profile field exposure, clinic triage mutation, or Storage rules.
- Impact: Key authorization regressions can pass the current test suite.
- Recommendation: Add emulator tests for F-01 through F-06, plus Storage rules tests. Confirm dependencies and scripts are installed before relying on the tests.
- Note: `package.json` currently has no `test` script and does not list `vitest` or `@firebase/rules-unit-testing` in devDependencies, while the test imports Vitest and rules-unit-testing. Test execution is therefore not currently reproducible from the declared root dependencies alone.

### F-08 — Firestore schema blueprint and deployed rules/data shapes are not fully aligned
- Severity: Medium
- Evidence: `firebase-blueprint.json` defines selected entities and paths but does not describe all collections present in rules (for example `pet_shop_inventory`, `pharmacy_inventory`, `scheduled_notifications`, `payments`, and `abuse_reports` are not all represented consistently); several schema fields use date-time strings while runtime code uses Firestore timestamps.
- Impact: Client/server assumptions can diverge, leading to invalid writes, weak validation, or undocumented data retention/access patterns.
- Recommendation: Establish one versioned schema source, document timestamp conventions, required/optional fields, ownership keys, and lifecycle for every collection. Generate or test rule/schema compatibility where practical.

## Priority plan
1. P0: Define intended public vs private pet-shop catalogue fields and close cross-tenant private inventory reads.
2. P0: Split public business cards from private user account documents.
3. P1: Move admin authorization to trusted custom claims with a safe migration plan.
4. P1: Restrict clinic triage field changes and status transitions.
5. P1: Add Storage validation/retention controls and Storage emulator tests.
6. P2: Align schema blueprint, runtime types, rules, and test scripts.

## Agent handoff
- A03 Security Engineer: own F-01, F-02, F-04, F-05, F-06.
- A04 Database Engineer: own public/private data split, schema alignment, indexes and migration/rollback design.
- A13 QA & Testing Engineer: add reproducible Firestore and Storage rules tests.
- A15 DevOps & Release Engineer: verify emulator/test dependencies and CI execution.

## Approval boundary
This is a static review only. Do not change production rules, migrate production documents, alter admin claims, or deploy without explicit human approval.
