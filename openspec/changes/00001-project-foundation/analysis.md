# Functional analysis

**Confirmed goal.** Contributors can study Node.js and NestJS through a useful public project.

**Proposed behavior.** A contributor starts the backend with pnpm and calls GET /health. The route checks process liveness only. Unknown routes return 404. No credentials or database are required.

**Open question.** Confirm the supported pnpm version during implementation. Acceptance requires a clean install and repeatable HTTP tests.
