# OpenSchola Web

Web app of OpenSchola, the student portal for THPT Chuyên Lương Văn Chánh. It is a PWA built with React 19, TypeScript 7 and Vite 8, and it works with [schola-portal-api](https://github.com/sciencelab-ltd/schola-portal-api).

The repository currently holds the foundation: routing, API client, error handling, runtime configuration, offline app shell, tests and the container. The only screen is a system status page. The app icons are placeholders.

## Run locally

Requires [Bun](https://bun.sh/) 1.3 or later and Node.js `^22.18.0 || >=24.11.0`.

```bash
bun install --frozen-lockfile
bun run dev
```

The app listens on `http://localhost:5173` and expects the API at `http://localhost:1114`.

With Docker, on `http://127.0.0.1:1115`:

```bash
docker compose --env-file .env.dev -f docker-compose.dev.yml up --build
```

## Check a change

```bash
scripts/verify.sh           # lint, types, tests with coverage, production build
scripts/test-suite.sh e2e   # browser tests, after a build
```

Install the test browser once with `bunx playwright install chromium`.

## PWA and settings

The app can be installed and opens offline. The container writes `/env-config.js` at start, so one image runs in every environment; the service worker always asks the network for that file first. Every `VITE_*` value is public in the browser, so never put a secret there.

Add a UI component with `bunx shadcn@latest add <component>`. Regenerate API types with `bun run api:types` while the API is running.

## Learn more

- [Architecture](docs/architecture.md)
- [Contributing](CONTRIBUTING.md)
- [Repository settings](docs/repository-setup.md)

## License

[MIT](LICENSE).
