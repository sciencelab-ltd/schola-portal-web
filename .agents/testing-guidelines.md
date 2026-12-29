# Testing guidelines

| Lane | Command | Needs |
| --- | --- | --- |
| Unit | `scripts/test-suite.sh unit` | Nothing |
| Browser | `scripts/test-suite.sh e2e` | Docker, and Chromium from `bunx playwright install chromium` |

- Vitest runs on Node (`bun run test`, not `bun test`), like production.
- The browser lane runs the CMS image with an empty PostgreSQL and Versity S3 Gateway, all in memory. `wrangler dev` serves `app` and `admin` the way Cloudflare does, without an account. It uses ports 51115, 51116 and 54321 and removes everything at the end.
- Test what is expensive to get wrong: lost or leaked data, access, offline use, configuration. There is no coverage target.
- `tests/unit/` follows the folders of the code: `shared/api/client.ts` is tested in `tests/unit/shared/api/client.test.ts`. `tests/e2e/` has one file for the CMS, one for what both static sites share, and one for `app`.
- Every lint rule of ours has examples that must fail. Add one when a violation gets through.
- Never call the real API or use real data. Mock `/api` with `page.route()` in a context with `serviceWorkers: "block"`.
