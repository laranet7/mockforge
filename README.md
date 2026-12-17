# MockForge

A self-hosted API mocking tool for frontend developers and testers. The first planned use case is serving a JSON response from a configurable HTTP endpoint.

**Status** — planning and workflow setup. No runnable service yet.

## Start here

- [Foundation proposal](openspec/changes/00001-project-foundation/proposal.md) and [task list](openspec/changes/00001-project-foundation/tasks.md)
- [Contribution workflow](openspec/WORKFLOW.md) and [change index](openspec/changes/INDEX.md)
- [Guía de aprendizaje en español](docs/learning/README.md)

With Node.js 24 and pnpm available, run these commands at the repository root.

```sh
pnpm dlx @fission-ai/openspec@2.4.1 schema validate mockforge-v1
pnpm dlx @fission-ai/openspec@2.4.1 status --change 00001-project-foundation
pnpm dlx @fission-ai/openspec@2.4.1 validate --all --strict
```
