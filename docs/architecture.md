# Architecture

The [diagrams](diagrams/README.md) show the parts, one page of `app` at work, and the path from a design token to a class. This page holds the decisions behind them.

## Three parts, two images

- `cms` renders the public pages for each request and serves the editor under `/_emdash`. EmDash needs a server, so it runs on Node, with its own database and bucket. It never reads the data of the API.
- `app` and `admin` are built to static files once. Nginx sends them, so a change to the interface does not redeploy the API, and a later mobile app can use the same files.
- Nginx only sends files. The tunnel routes `/api/*` on the `app` and `admin` hosts to `api`. A request for `/api` that reaches Nginx is a routing mistake, and it answers 404 as `application/problem+json`, never with a page.

`web` chooses the site by the start of the host name: `app.` or `app-`, `admin.` or `admin-`. Any other host gets 404, except `/health`.

## Configuration

`app` and `admin` have no settings. The API is on their own origin, so one image runs everywhere.

`cms` reads these variables when it starts. A build never sees them.

| Variable | Meaning |
| --- | --- |
| `DATABASE_URL` | Database `schola_cms`, with a role that owns its tables. EmDash applies its migrations on the first request. |
| `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Bucket `cms-media`. The region must be `us-east-1`; Versity rejects the default of EmDash. |
| `EMDASH_SITE_URL` | Public address. Passkeys are bound to its host, so changing it later means new passkeys. |

## Editor and Cloudflare Access

- Browsers cannot reach the S3 port. The [storage adapter](../cms/src/adapters/s3.ts) refuses signed uploads, and EmDash then takes the file itself and stores it.
- Visitors load some images from `/_emdash/api/media/file/*`. Access must protect `/_emdash/*` with a bypass for that path, or images break for everyone who is not an editor.
- Whoever opens `/_emdash/admin` first on an empty database becomes the administrator. Turn Access on before the first start.
- Sessions of editors are files in the volume `cms-sessions`. Losing it signs editors out and nothing more.

## Caching

| Files | `Cache-Control` | Why |
| --- | --- | --- |
| `/_astro/*` | One year, `immutable` | The name contains a hash of the content |
| Pages, `sw.js`, manifest | `no-cache` | The browser asks each time, so a release shows at once |
| Errors | `no-store` | A missing file must not be remembered |

The service worker of `app` stores the built pages, scripts, styles and fonts. It has no route for `/api` and no fallback page, because a fallback would answer for `/api` too.

## Overrides

`overrides` in [`package.json`](../package.json) lifts `domutils` and `parse5` past versions with known vulnerabilities. Astro and EmDash still ask for older ones. Remove a line when `bun why <name>` shows that nobody does.

## Planned, not installed

| Library | Arrives with |
| --- | --- |
| Nano Stores | The first state shared by two islands, for example the day chosen in the timetable |
| Ark UI for Svelte, Zag.js | The first complex widget, for example a combobox |
| A plugin of our own for EmDash | The approval of public posts |
| Tauri 2 | The mobile app, after phase 1 |
