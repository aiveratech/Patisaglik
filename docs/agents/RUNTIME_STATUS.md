# Runtime Status

| Capability | Status | Evidence |
|---|---|---|
| 15 role prompts | Defined | `docs/agents/A01-*.md` through `A15-*.md` |
| Global operating protocol | Defined | `docs/agents/OPERATING_PROTOCOL.md` |
| Typed agent registry | Implemented in source | `src/agents/registry.ts` |
| Task input validator | Implemented in source | `src/agents/taskSchema.ts` |
| Server-side Gemini adapter | Implemented, unverified | `src/agents/geminiAdapter.ts` |
| Allowlisted prompt loader | Implemented, unverified | `src/agents/promptLoader.ts` |
| Gemini orchestration execution | Not wired to an API or worker | See `GEMINI_ADAPTER_REVIEW.md` |
| Persistent task storage | Not implemented | Firestore schema/rules review pending |
| Authenticated task API | Not implemented | Authorization design and tests pending |
| Automated agent workers | Not running | Requires runtime implementation and deployment |
| Production actions | Disabled by design | Human approval required |

Do not mark an item complete without implementation and test evidence.
