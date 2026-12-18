# Project presentation

MockForge helps developers and QA engineers work against realistic synthetic HTTP contracts before a real backend is ready. It combines a NestJS runtime, Angular management workspace and SQLite persistence, packaged for local use with Docker Compose.

## Demonstration walkthrough

| Step | Actual application |
| --- | --- |
| Organize development and QA environments | ![Projects](assets/projects.webp) |
| Configure literal and dynamic HTTP endpoints | ![Endpoints](assets/endpoints.webp) |
| Trigger a real mock request and inspect the response | ![Request tester](assets/request.webp) |
| Manage persistent synthetic collection records | ![Collections](assets/collections.webp) |
| Inspect aggregate successes, failures and route-level traffic | ![Traffic dashboard](assets/dashboard.webp) |
| Learn features from the bilingual integrated guide | ![Spanish user guide](assets/guide.webp) |

## What this demonstrates

- A contract-driven workflow: an HTTP consumer can develop and test independently from the provider.
- Clear backend boundaries: controllers, services, Prisma repositories, administrative guards and a separate runtime namespace.
- Safe defaults for local learning: synthetic data, optional admin access, opt-in traffic observations and disabled outbound calls by default.
- Practical engineering: SQLite migrations, repeatable tests, bilingual documentation, Docker packaging and specification-led development.

## Reproduce the screenshots

The published WebP assets are genuine screenshots of 1.0.0-rc.3. The existing product wordmark is captured from the application, not a generated logo. The optional Playwright harness starts isolated loopback servers on ports 32100 and 32101 and a new temporary SQLite database; do not run it alongside normal browser tests using those same ports. It does not use an existing mock project or real user data. It uses synthetic products, countries and order routes; makes 32 actual mock requests (27 successful and 5 failed), and captures the guide in Spanish. Timing values may vary.

From the repository root:

```sh
pnpm install --frozen-lockfile
pnpm db:generate
pnpm --filter @mockforge/frontend exec playwright install chromium
pnpm --filter @mockforge/frontend exec playwright test --config playwright.presentation.config.ts
```

Raw PNGs are written to `docs/assets/capture/` (ignored by Git). Optionally set `MOCKFORGE_PREVIEW_DIR` to an isolated output directory and `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to a compatible installed Chromium. To reproduce the compressed assets, use Pillow (optional local imaging tool, not a MockForge dependency):

```python
from pathlib import Path
from PIL import Image

for path in Path("docs/assets/capture").glob("*.png"):
    Image.open(path).convert("RGB").save(
        path.parent.parent / (path.stem + ".webp"),
        "WEBP", quality=91, method=6
    )
```

Review all images before publishing. Never take screenshots from a production system, an existing personal workspace or an environment containing real credentials or customer data.

[Back to project overview](../README.md) · [Architecture](architecture.md) · [Release candidate](release-candidate.md)
