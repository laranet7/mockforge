# Contributing to MockForge

MockForge is a public local-first developer toolkit and learning project. Bug reports, documentation improvements, synthetic examples and focused changes are welcome. Please read the [code of conduct](CODE_OF_CONDUCT.md) and [security policy](SECURITY.md).

## Getting started

Use Node.js 24 and pnpm 11.25.0. A separate local clone can be used without Docker:

```sh
git clone https://github.com/laranet7/mockforge.git
cd mockforge
git checkout develop
pnpm install --frozen-lockfile
pnpm db:generate
```

Copy `apps/backend/.env.example` to `apps/backend/.env` in your own clone and use a database that contains only synthetic records. Do not commit the environment file or database. Then run:

```sh
pnpm db:migrate
pnpm dev:backend
```

In another terminal run `pnpm dev:frontend` and browse http://127.0.0.1:4200. Read the [technical reference](docs/usage-reference.md) for native development, or the [Docker guide](docs/docker-local.md) for the containerized route.

## Propose and develop a change

1. Discuss scope and acceptance criteria before editing. Read [AGENTS.md](AGENTS.md), the [OpenSpec workflow](openspec/WORKFLOW.md), [configuration](openspec/config.yaml) and [change index](openspec/changes/INDEX.md).
2. Branch from current develop, using a descriptive feature or docs branch with the allocated OpenSpec ID. Use the mockforge-v1 schema, record approval and the pre-change security review, then implement only agreed scope.
3. Keep code, commits, specifications and contributor docs in English. User-facing guides need equal EN/ES coverage; the learning notes are in Spanish. Edit the typed guide source under Angular and run `pnpm docs:generate` when changing the manual. Generated manuals are checked against that source.
4. Use the existing modular boundaries, DTO validation, SQLite model, and frontend patterns. Add focused tests for behavior changes. Do not add dependencies without justification and license review. Use synthetic data only.
5. Record post-change security, code quality, QA and technical lead review evidence, including anything not tested. Role labels describe responsibilities, not independent reviewer approvals.

## Run the checks

```sh
pnpm docs:check
pnpm typecheck
pnpm build
pnpm test
pnpm --filter @mockforge/frontend exec playwright install chromium
pnpm test:frontend
```

Also exercise browser tests with `MOCKFORGE_E2E_ADMIN_PASSWORD` set to a disposable synthetic test password. The browser harness uses its own temporary database. On Linux, Playwright may require `install --with-deps chromium`. See [presentation captures](docs/presentation.md) for the separate optional screenshot harness.

```sh
npx --yes @fission-ai/openspec@2.4.1 schema validate mockforge-v1
npx --yes @fission-ai/openspec@2.4.1 validate --all --strict
```

## Review and release

Open a pull request targeting develop with the scope, OpenSpec ID, verification results, screenshots for UI changes and any remaining risks. CI is configured for pull requests targeting main only; develop is locally validated before integration. The maintainer explicitly authorizes merges and archival. A passing CI run is not human acceptance of a stable release.

Read the [architecture](docs/architecture.md), [current roadmap](docs/roadmap.md) and [release candidate record](docs/release-candidate.md). Report security issues privately as described in SECURITY.md, not in public technical details.
