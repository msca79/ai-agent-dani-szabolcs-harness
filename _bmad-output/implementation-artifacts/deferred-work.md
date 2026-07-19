- source_spec: `_bmad-output/implementation-artifacts/spec-customer-distance-rest-api.md`
  summary: Add automated HTTP/integration tests for GET /customers/count and GET /customers/by-distance (currently only manual curl verification + service-level unit tests).
  evidence: Blind Hunter review (review_loop_iteration 1) flagged as major -- the PRD's stated acceptance criteria for the routes have no automated check in `npm test`. Deferred rather than patched because it needs a running seeded Postgres in the test environment, which is a bigger investment than a hobby/internal-stakes PRD (SM-1) strictly requires.

- source_spec: `_bmad-output/implementation-artifacts/spec-customer-distance-rest-api.md`
  summary: Add graceful shutdown (SIGINT/SIGTERM handlers calling prisma.$disconnect()) to src/server.ts.
  evidence: Blind Hunter review (review_loop_iteration 1) flagged as a low-severity operational nicety, not required by any PRD FR/NFR.
