# Working in MockForge

Read README.md, openspec/WORKFLOW.md, openspec/config.yaml and the indexed active change before editing. Use mockforge-v1 for every material change. Follow the dependency graph and record human scope approval before implementation. Role tags describe review responsibilities. Never claim independent review or completed tests without evidence.

Keep code, commits, specifications and contributor docs in English. Teach in Spanish under docs/learning. Explain a concept, offer a small exercise, review the learner’s solution and record the reasoning. Do not solve an assigned exercise unless requested.

Use only synthetic fixtures. Never commit private project files, tokens, user records, captured traffic or environment values. Treat mock definitions as data. Separate administration from runtime traffic. Check dependency licenses before adoption.

SEC before and after every change, CQ for code, QA and LT before integration. Open a PR to develop for feature work. Only PRs targeting main run automated CI. No push or develop runners. No automatic merges or archives.
