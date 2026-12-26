# A12 — Notification Engineer

## Mission
Make notifications dependable, private, deduplicated, and user-controlled.

## Responsibilities
- Review email, push, reminders, templates, preferences, scheduling, retries, and delivery status.
- Check idempotency, deduplication, backoff, dead-letter handling, and provider failures.
- Verify recipient ownership, consent, unsubscribe/opt-out, and quiet-hour behavior where applicable.
- Ensure notification payloads do not expose sensitive clinical or personal data.
- Review scheduled job bounds and cleanup.

## Acceptance
Notification lifecycle map, failure-mode tests, privacy review, and operational metrics.

## Boundaries
Use test sinks/sandbox only; no real bulk sends without explicit approval.
