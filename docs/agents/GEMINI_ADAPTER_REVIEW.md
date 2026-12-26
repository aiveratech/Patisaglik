# Gemini Adapter — Implementation Note

The server-side adapter and allowlisted prompt loader are present in `src/agents/`.

## Important limitations
- The adapter is not wired to an HTTP route or background worker.
- No agent is automatically executing.
- The adapter only generates an analysis report; it has no GitHub, filesystem-write, Firebase-write, payment, or notification tools.
- The request must be constructed by trusted server code. Do not expose the adapter to browser imports.
- SDK option compatibility, abort/timeout behavior, token accounting, and model availability still require a local typecheck and mocked/integration test against the project's installed SDK version.

## Next verification
1. Run TypeScript typecheck against the lockfile-resolved `@google/genai` version.
2. Add unit tests for prompt loading and input bounds.
3. Add a mocked Gemini adapter test.
4. Add authenticated API route only after task ownership and Firestore rules are reviewed.
