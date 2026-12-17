# DevOps impact

DevOps Required: Yes. Use Node 24 Debian image and Nginx stable Alpine image; retain locked pnpm dependencies. Container run requires Linux containers with Docker Compose V2. Bind both ports to 127.0.0.1, expose no database port. CI Docker smoke job only on pull requests to main, consistent with repository policy.
