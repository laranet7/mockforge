# Phase 3B verification — bilingual user documentation

Observed on 2026-12-17 (America/Santiago), Node.js 24.24.0, pnpm 11.25.0. Single-session implementation and review; no independent human approval or review claimed.

| Check | Observed result |
| --- | --- |
| Frozen workspace install / Prisma generation | Passed |
| `pnpm docs:generate` / `pnpm docs:check` | Passed: ten chapters in EN and ES, valid JSON blocks, generated Markdown parity |
| Strict typecheck and production builds | Passed; guide lazy-loaded |
| Backend regression | 32/32 passed, four suites |
| Demo-specific final regression | 3/3 passed: auth, origin, arbitrary input, fixed fixtures, CRUD/reset, namespace isolation, triggered database failure rollback |
| Browser suite with administrator enabled | 6/6 passed |
| Browser suite without administrator login | 5 passed, one expected login-specific skip |
| Final guide browser regression with login | Passed; search including accent-insensitive lookup, clipboard, demo, actual mocked response, ES/EN, chapter reload, mobile width |
| Desktop and mobile visual review | Screenshots inspected at 1440 and 390 pixels; no horizontal page overflow at 390 |
| OpenSpec | Schema valid; 15/15 strict validations passed |
| Docker Engine build and local acceptance | Not run in this environment; Docker configuration unchanged. Main-PR CI and maintainer local rebuild remain pending |

The system Chromium wrapper was missing the underlying binary; browser tests were rerun with a temporary Chromium executable outside the repository. No new project package dependency was added. Node emits a non-blocking module format warning when rendering Markdown from the TypeScript source.

## Review

- SEC: demo management controller is behind existing administrator guard and Host/Origin/content-type controls; no caller-supplied project IDs, templates, paths or secrets. Fixed data is validated by existing definition and collection helpers, and writes are transactional. Repeated requests create distinct projects, never overwrite earlier data. Guide renders trusted static strings through Angular interpolation, not HTML or executable templates; code examples use placeholders for credentials.
- CQ: strict TS and Angular compilation passed; shared bilingual article data feeds both the responsive lazy guide and repository Markdown; code is language-neutral. New CI step checks parity only on PRs to main. No schema changes or runtime routing changes.
- QA/LT: author performed the above checks and reviewed the scope; CI policy remains unchanged (main PRs only). PR to develop requires maintainer review and merge; archival remains pending.

## Maintainer acceptance

1. After merging, run `git switch develop`, `git pull --ff-only origin develop`, `docker compose up -d --build`.
2. Open http://127.0.0.1:4200/guide. Switch EN/ES; search by title, body or API path; copy a JSON and command.
3. Click Create demo project. Verify the URL changes to its unique namespace. Open the workspace, test countries, products, generated customers, availability and slow service as documented.
4. Create another demo; ensure existing projects and the first demo remain intact. Change a product and restore its initial records using Reset.
5. Review the guide on narrow/mobile screens and confirm both Markdown manuals match the in-app instructions.
