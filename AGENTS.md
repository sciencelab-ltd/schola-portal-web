# Instructions for coding agents

`AGENTS.md` is the entry point for every coding agent in the OpenSchola web repository.

## Project

OpenSchola is a web app (PWA) for students of THPT Chuyên Lương Văn Chánh. Students run it; it is not an official channel of the school. The MVP covers a class space (news, documents, timetable, exams), clubs and exam teams, a private gradebook, and public pages.

| Repository | Owns |
| --- | --- |
| [schola-portal-api](https://github.com/sciencelab-ltd/schola-portal-api) | TypeScript API and background jobs |
| [schola-portal-web](https://github.com/sciencelab-ltd/schola-portal-web) | Public site (Astro, EmDash), student app and admin app |
| [schola-portal-infra](https://github.com/sciencelab-ltd/schola-portal-infra) | PostgreSQL 18, Versity S3 Gateway, Cloudflare Tunnel and the shared Docker network |

Rules that hold in all three repositories:

- **No real student data** in code, fixtures, logs, issues or screenshots. Use invented data until the school approves the pilot and the students consent. A student under 16 also needs the consent of a legal representative, collected on paper, outside the app.
- **The gradebook is end-to-end encrypted.** Grades are encrypted on the student's device. The server stores ciphertext and wrapped keys only; no role, including Admin, can read grades. Never send a passkey PRF result, a rescue code or a plain grade to the server, and never log one.
- **Check permission on every record**, including in search and file downloads. A role is valid only inside its own group (class, club or team).
- **Push notifications say only that there is news, unless the student chooses more.** The student can turn on the subject, time and room of a changed lesson. A grade never appears in one.
- **Issue first, pull request after.** Every pull request comes from an issue and names it with `Refs #<number>`.
- **Reuse before building.** Prefer the current stack and maintained open source over new code or new services.

## Before you change something

1. Run `git status --short` and leave work outside your task untouched.
2. Read the guide for the task and the code it touches, including its callers.

| Task | Read |
| --- | --- |
| Pages, islands, styling, API calls, offline | [Frontend conventions](.agents/frontend-conventions.md) |
| Colors, type, focus, touch, motion | [Design](DESIGN.md) |
| How the parts fit together | [Architecture](docs/architecture.md), [diagrams](docs/diagrams/README.md) |
| Tests | [Testing guidelines](.agents/testing-guidelines.md) |
| Issues, branches, commits, releases | [Git conventions](.agents/git-conventions.md) |

## Working rules

- Use Bun to install libraries and Node to run the code and the tests.
- React belongs to `cms` only, because EmDash needs it. Interactive parts of ours are Svelte 5 islands.
- Put code in the [folders of the architecture](docs/architecture.md#folders). Lint rejects an unknown folder, an import between workspaces and an import between features.
- Every color, spacing, radius and type size comes from `shared/tokens.ts`. Lint rejects anything else.
- Design for phones first. `app` must still open offline, and the service worker never handles `/api`.
- `app` and `admin` are static files. Everything in them is public, so never put a secret there.
- Add a library with the first feature that uses it. The [planned ones](docs/architecture.md#planned-not-installed) are listed.
- `scripts/verify.sh` is the default check. Report what you ran and what you could not check.
- Never put credentials in source, logs, fixtures or documentation. `.env.example` holds placeholders only.
- Ask before pushing, opening a pull request, releasing, deleting data or changing an external system.
