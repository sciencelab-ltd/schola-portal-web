# OpenSchola Web

Web front ends of OpenSchola, the student portal for THPT Chuyên Lương Văn Chánh. It works with [schola-portal-api](https://github.com/sciencelab-ltd/schola-portal-api) and [schola-portal-infra](https://github.com/sciencelab-ltd/schola-portal-infra).

| Workspace | What it is | Runs as |
| --- | --- | --- |
| `cms` | Public pages and the editor, Astro with EmDash | Image `cms`, Node 26, port 4321 |
| `app` | PWA for students, Astro with Svelte 5 | Static files in image `web`, Nginx, port 8080 |
| `admin` | Administration, Astro with Svelte 5 | Static files in image `web` |
| `shared` | Design tokens, layout, API client | Built into the others |

[Architecture](docs/architecture.md#folders) says what each folder holds.

The repository holds the foundation. The features are not built yet. The [diagrams](docs/diagrams/README.md) show how the parts work together.

## Run locally

Requires [Bun](https://bun.sh/) 1.3 and [Node.js](https://nodejs.org/) 26.

```bash
bun install
bun run dev:app      # http://localhost:5173
bun run dev:admin    # http://localhost:5174
bun run dev:cms      # http://localhost:4321
```

`app` and `admin` pass `/api` on to `http://localhost:1114`, where schola-portal-api listens. They also open without it.

`cms` needs PostgreSQL and S3 from schola-portal-infra, which opens both on this machine in development. Copy the `cms` part of [`.env.example`](.env.example) to `cms/.env`, fill in the passwords and change the two addresses:

```dotenv
DATABASE_URL=postgres://schola_cms:CHANGE_ME@localhost:5432/schola_cms
S3_ENDPOINT=http://localhost:7070
```

The editor is at <http://localhost:4321/_emdash/admin>.

With Docker, on the network that schola-portal-infra creates:

```bash
cp .env.example .env    # then replace every CHANGE_ME
docker compose -f compose.yml -f compose.dev.yml up --build
```

[`compose.dev.yml`](compose.dev.yml) opens the ports on this machine. Staging and production use `compose.yml` alone, which opens none.

`web` picks the site from the host name: `http://app.localhost:1115` and `http://admin.localhost:1115`.

## Check a change

```bash
scripts/verify.sh            # lint, types, unit tests, all builds
scripts/test-suite.sh e2e    # both images in a browser, with PostgreSQL 18 and Versity
```

## Learn more

- [Architecture](docs/architecture.md)
- [Diagrams](docs/diagrams/README.md) (Vietnamese)
- [Design](DESIGN.md)
- [Contributing](CONTRIBUTING.md)
- [Repository settings](docs/repository-setup.md)

## License

[AGPL-3.0-or-later](LICENSE), except the emblem of the school and the logo of Science Lab, which have [their own terms](shared/assets/brand/README.md). The repository tooling started from [ai-engineering-frontend-template](https://github.com/vanlinhtruongdang/ai-engineering-frontend-template), MIT, © 2026 Frontend Template Maintainers. Be Vietnam Pro is under the [SIL Open Font License](https://github.com/bettergui/BeVietnamPro/blob/main/OFL.txt), Material Symbols under [Apache-2.0](https://github.com/google/material-design-icons/blob/master/LICENSE), and the icons in the diagrams are from Microsoft under the [MIT license](docs/diagrams/frontend-architecture/fluent.LICENSE.txt).
