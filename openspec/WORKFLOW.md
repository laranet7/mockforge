# Delivery workflow

## Start a change

Read the [index](changes/INDEX.md), reserve the next five-digit number and branch from develop. Use the same slug for the change and branch, e.g. `feature/00002-static-response`. Record the start date in America/Santiago. Use `fix/` or `docs/` when applicable. Keep release fixes isolated.

The commands below assume OpenSpec CLI 2.4.1. Replace `openspec` with `pnpm dlx @fission-ai/openspec@2.4.1` if needed.

```sh
openspec new change 00002-static-response
openspec status --change 00002-static-response
openspec instructions product --change 00002-static-response
```

Repeat status and instructions with the next available artifact. Record facts, decisions, assumptions and open questions separately. Keep low-risk reviews brief and justify each inapplicable area.

## Plan and review

| Stage | Owner | Decision |
| --- | --- | --- |
| Product, proposal | PO, LT | User value, priority, scope, exclusions and localization |
| Analysis, specs | AF | Rules, actors, errors and observable acceptance |
| Architecture, security, design | ARQ, SEC, LT | Boundaries, abuse cases, contracts and rollback |
| Database, DevOps | DBA, OPS | Data lifecycle, migrations, runtime limits and deployment |
| Specialists | UX, LOC, PERF, FINOPS, DOC, CQ | Usability, languages, latency, cost, documentation and quality |
| QA, tasks | QA, LT | Reproducible tests, ownership, evidence and approval |

Keep deltas in `specs/<capability>/spec.md` inside the change. Use ADDED, MODIFIED, REMOVED or RENAMED Requirements as appropriate. Include the entire updated requirement for modifications. Use SHALL or MUST and WHEN/THEN scenarios. Keep accepted behavior in openspec/specs after archival.

Check route collisions, isolation by project and environment, request limits, safe JSON generation, log redaction and reset permissions where relevant. Never evaluate supplied templates as code. For UI changes assess ES/EN keys and accessibility. Keep user JSON and HTTP contracts unchanged by localization.

## Implement, learn and close

1. Validate the schema and run `openspec validate --all --strict`. Review the proposal and record explicit human approval. Artifact completeness alone does not authorize coding.
2. Implement small approved slices with BE, FE, DBA or OPS ownership. Provide a Spanish learning note with one exercise, a verification command and review questions. Check tasks only with evidence.
3. Record post-change SEC, code quality, QA and technical lead review. Run applicable checks locally before PRs to develop. Use Conventional Commits.
4. Promote develop to main by PR. Only opened, updated and reopened PRs targeting main trigger CI. Resolve failures before human merge.
5. After acceptance and evidence, run `openspec archive <change-id>` in a follow-up branch. Inspect the resulting specs, update the index and rerun strict validation. Never archive a proposal as delivered.
