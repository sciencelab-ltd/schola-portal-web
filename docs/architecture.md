# Architecture

The [diagrams](diagrams/README.md) show the parts, one page of `app` at work, and the path from a design token to a class. This page holds the decisions behind them.

## Folders

| Folder | Holds | Does not hold | Imported from |
| --- | --- | --- | --- |
| `shared/tokens.ts` | Colors, spacing, radius, type sizes | Anything computed from them, which is in `uno.config.ts` | Anywhere |
| `shared/ui/` | Layout and components that two workspaces use | Components of one workspace | All workspaces |
| `shared/api/` | API client, error type, types generated from OpenAPI in `generated/` | Calls that belong to one feature | `shared/ui/`, all workspaces |
| `shared/assets/` | Images that two workspaces use; `brand/` has its own terms | Icons, which come from Material Symbols | `shared/ui/`, all workspaces |
| `*/src/pages/` | Routes: each file is a URL. A page puts features together | Logic, API calls | Nowhere |
| `*/src/layouts/` | Frame around the pages: head, navigation | Content of one page | `pages` |
| `*/src/features/<name>/` | Everything of one feature: islands, API calls, logic, its own stores | Code of another feature | `pages`, `layouts`, itself |
| `*/src/components/` | Interface parts without knowledge of a feature | API calls, shared state | `pages`, `layouts`, `features` |
| `*/src/stores/` | State that two features share | State of one feature | `pages`, `layouts`, `features` |
| `cms/src/plugins/` | EmDash plugins of ours | Changes to EmDash itself | `astro.config.ts`, `pages`, `layouts`, `components` |
| `cms/src/adapters/` | Database and storage adapters, which read the environment at start | Settings fixed at build time | `astro.config.ts` |
| `*/src/lib/` | Plain TypeScript that several folders use | Astro, Svelte, state | Every folder of the workspace |

Rules that `scripts/verify.sh` and CI check with [`lint/import-boundaries.ts`](../lint/import-boundaries.ts):

- `app`, `admin` and `cms` never import each other. They only import `shared`, which imports none of them.
- Inside a workspace, a folder is imported only from the places in the last column, and from itself. Pages do not import each other.
- One feature never imports another. A page combines them, and what they share moves to `stores/`, `components/` or `lib/`.
- A folder that is not in the table is an error, and so is a loose file next to the folders, except `shared/tokens.ts` and `cms/src/live.config.ts`. To add one, change the table and the rule in the same pull request.

A folder with only a `.gitkeep` waits for the features in the specification:

| Folder | Features |
| --- | --- |
| `app/src/features/account/` | Join a class, consent, delete own data (F01, F01a, F07a) |
| `app/src/features/schedule/` | Timetable, exams, changes, conflicts, reports of errors (F03, F04 to F04c, F10, F12) |
| `app/src/features/posts/` | News and documents of a group, search (F06, F09) |
| `app/src/features/groups/` | Members and handover (F08) |
| `app/src/features/notifications/` | Push and the list of notices (F05) |
| `app/src/features/gradebook/` | Encrypted gradebook (F07) |
| `admin/src/features/exceptions/` | Exceptions that need a person (F08a) |

What comes next for a student (F02) is a page that combines `schedule` and `posts`. The tests in `tests/unit/` follow the same folders.

## Three parts, one image

- `cms` renders the public pages for each request and serves the editor under `/_emdash`. EmDash needs a server, so it runs on Node, with its own database and bucket. It never reads the data of the API.
- Planned: `api` asks `cms` for published exam papers over `http://cms:4321`, inside the Docker network. `cms` does the search without accents, for visitors and for `api`, and returns published posts only. `api` never reads the database `schola_cms`. Nothing of this is built, and the endpoint has no name yet.
- `app` and `admin` are built to static files once. Cloudflare serves them as [static assets of a Worker](https://developers.cloudflare.com/workers/static-assets/) without Worker code, which is free and takes no memory on the VPS. A change to the interface does not redeploy the API, and a later mobile app can use the same files.
- They hold no student data. The files are ordinary, so any web server can send them if the project leaves Cloudflare.
- `/api/*` on the `app` and `admin` hosts skips the Worker and reaches `api` through the tunnel. The routes are described in schola-portal-infra.
- Whoever can deploy `app` can read grades before they are encrypted. Keep the deployment token in a protected GitHub environment that needs the approval of a second person.

## Configuration

`app` and `admin` have no settings. The API is on their own origin, so one build runs everywhere. `wrangler.jsonc` in each folder says how Cloudflare serves the files, and `public/_headers` holds the response headers.

`cms` reads these variables when it starts. A build never sees them.

| Variable | Meaning |
| --- | --- |
| `DATABASE_URL` | Database `schola_cms`, with a role that owns its tables. EmDash applies its migrations on the first request. |
| `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Bucket `cms-media`. The region must be `us-east-1`; Versity rejects the default of EmDash. |
| `EMDASH_SITE_URL` | Public address. Passkeys are bound to its host, so changing it later means new passkeys. |

## Editor and Cloudflare Access

- Browsers cannot reach the S3 port. The [storage adapter](../cms/src/adapters/s3.ts) refuses signed uploads, and EmDash then takes the file itself and stores it.
- The SEO fields of EmDash stay off in `cms/seed/seed.json`. A change to them on a published post goes live at once, without approval ([emdash#4028](https://github.com/emdash-cms/emdash/issues/4028)). EmDash skips a collection that exists, so editing the seed does not change a database that is already set up.
- Visitors load some images from `/_emdash/api/media/file/*`. Access must protect `/_emdash/*` with a bypass for that path, or images break for everyone who is not an editor.
- Whoever opens `/_emdash/admin` first on an empty database becomes the administrator. Turn Access on before the first start.
- Sessions of editors are files in the volume `cms-sessions`. Losing it signs editors out and nothing more.

## Caching

| Files | `Cache-Control` | Why |
| --- | --- | --- |
| `/_astro/*` | One year, `immutable` | The name contains a hash of the content |
| Pages, `sw.js`, manifest | `public, max-age=0, must-revalidate`, the default of Cloudflare | The browser asks each time, so a release shows at once |
| Errors | Never `immutable` | A missing file must not be remembered for a year |

The service worker of `app` stores the built pages, scripts, styles and fonts. It has no route for `/api` and no fallback page, because a fallback would answer for `/api` too.

A new version waits until the student presses the button in `UpdateNotice.svelte`. Replacing the running version by itself could lose what the student is typing, and an open page could ask for files that the new version no longer has. Keep `registerType: "prompt"`: changing it after the first release is hard, because the installed service workers follow the old rule.

## Overrides

`overrides` in [`package.json`](../package.json) lifts `domutils` and `parse5` past versions with known vulnerabilities. Astro and EmDash still ask for older ones. Remove a line when `bun why <name>` shows that nobody does.

## Planned, not installed

| Library | Arrives with |
| --- | --- |
| Nano Stores | The first state shared by two islands, for example the day chosen in the timetable |
| Ark UI for Svelte, Zag.js | The first complex widget, for example a combobox |
| A plugin of our own for EmDash | The approval of public posts |
| Tauri 2 | The mobile app, after phase 1 |
