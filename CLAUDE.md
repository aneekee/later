# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

"Later" is a feed-like notes app. Users create, edit, tier and delete notes, and work through their stalest notes in a feed. They gather notes on one topic into projects. A dashboard shows the total number of notes. The domain terms are defined in `CONTEXT.md`.

It's a pnpm + Turborepo monorepo (Node >= 24.11, pnpm 9):

- `apps/api`: NestJS 12 API, still CommonJS. Postgres goes through Prisma 7 (`@prisma/adapter-pg`).
- `apps/web`: React 19 + Vite SPA, using Redux Toolkit / RTK Query, react-router 7, shadcn/ui (Tailwind 4), react-hook-form + zod. Deployed to Vercel.
- `packages/types` (`@later/types`): request/response types shared by both apps. Its `exports` points at `src/index.ts`, so consumers read the source directly.

## Commands

From the root:

```sh
pnpm install
pnpm dev                             # turbo: api (port 3000) + web (port 5175)
pnpm build                           # turbo build, the same as CI
pnpm lint
pnpm check-types
pnpm --filter api exec prisma generate   # required before building/typing the api (CI does this)
pnpm --filter web run dev            # one app only
```

API (`apps/api`):

```sh
docker compose up -d                 # local Postgres 17 (5432)
pnpm db:migrate:local                # prisma migrate dev, using .env
pnpm test                            # jest unit tests (*.spec.ts under src/)
pnpm test -- src/auth/auth.service.spec.ts     # a single test file
pnpm test -- -t "name of test"       # a single test by name
pnpm test:e2e
```

The API needs `DATABASE_URL`, `FRONTEND_URL`, `PORT`, `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` in `apps/api/.env`. The web app needs `VITE_BASE_URL` in `apps/web/.env`. Swagger is served at `/api/docs`.

The `@nestjs/*` packages are ESM-only, so Jest needs `--experimental-vm-modules`. The `test*` scripts pass it; a bare `jest` (e.g. from an IDE) needs `NODE_OPTIONS=--experimental-vm-modules`.

Lint is oxlint with type-aware rules (`oxlint --type-aware`, through `oxlint-tsgolint`). Each app's `.oxlintrc.json` lists its rules by name, with oxlint's categories off, so a new rule is on only once it's added there. `docs/code-style.md` explains every style rule for people, linted or not: update it in the same commit as a rule. The API's `lint` also checks formatting with Prettier; `pnpm --filter api format` fixes it.

CI (`.github/workflows/ci.yaml`) runs `prisma generate`, `turbo build` and `turbo lint`. Tests don't run in CI.

## Architecture

### API (`apps/api/src`)

- Every feature folder follows the same layout: `*.module.ts`, `*.controller.ts`, `*.service.ts`, `*.dto.ts` (class-validator), `*.types.ts`, `*.utils.ts` and `*.constants.ts`. Controllers return the `@later/types` response shapes, `{ message, data }` (see `BaseSuccessResponse`).
- Routes have the global prefix `api` (except `health`), and controllers are versioned in their path, e.g. `@Controller('v1/feed')`.
- **Auth is global and on by default.** `AuthGuard` is registered as `APP_GUARD`. It reads a JWT from the `access_token` cookie and sets `req['user']`. Use `@Public()` to opt a route out. Controllers get the user id from `req['user']?.id`.
- The global `ValidationPipe` uses `whitelist` + `forbidNonWhitelisted` + `transform`, so a DTO must declare every field the client sends.
- **Ownership checks:** `NotesService.checkNoteAccess` (a missing note or someone else's note → 403). Every write path to a note must call it. `ProjectsService.checkProjectAccess` does the same for a project, and every route that takes a project id calls it (the membership routes check the note first). There are three exceptions to `checkNoteAccess`. The two routes that take a list of ids (`GET v1/notes?ids=` and `POST v1/feed/notes/seen`) filter by `id IN (…) AND user_id = …` instead, so a missing or foreign id is skipped and can't block the rest. `DELETE v1/projects/:projectId?deleteNotes=true` checks the project, then deletes the notes that are in no other project, filtered by `user_id` and by membership in that project.
- **One database.** Postgres (Prisma, `prisma/schema.prisma`) holds the domain data (`users`, `notes`, `text_notes`, `projects` and `note_projects`; a note is a `Note` with a `TextNote`, and a `NoteProject` puts a note in a `Project`) and performance analytics: `PerformanceInterceptor` (global `APP_INTERCEPTOR`) records the duration of every request into `performance_events` through `PerformanceAnalyticsService`, with its query params. Two of them are replaced: `ids` by `idsCount`, and the feed's keyword `q` by `qLength`, because it's the user's own text. Stats are computed from the domain tables only.
- Prisma generates DROP/CREATE for a renamed model or column, which loses the data. Create such migrations with `--create-only` and hand-write `ALTER … RENAME` statements (see `prisma/migrations/*_rename_messages_to_notes`).
- The Prisma client is generated into `apps/api/generated/prisma` (gitignored) and imported as `generated/prisma/client`.
- `src/prisma/DEV__prisma.service.ts` is a drop-in `PrismaService` that logs every query with its inlined params to `logs/prisma-queries.log`. Swap it in by hand for SQL performance work. `sql/backfills/` holds one-off data scripts that the owner runs by hand.
- The feed has no page route. `GET v1/feed/notes/order` returns the user's note ids in rotation order: all of them, or the ones that match every given filter (`q`, `tier` and `project`, which is `none` or a project's id that goes through `checkProjectAccess`), `GET v1/notes?ids=` (`notes` module) returns 1 to 50 notes by id, and `POST v1/feed/notes/seen` sets the `seenAt` of 1 to 50 notes. The two GET routes change nothing. Note create (with an optional `projectId`), edit, tier and delete also live in the `notes` module (`v1/notes`), and so does a note's membership in a project: `PUT` and `DELETE v1/notes/:noteId/projects/:projectId`.
- The feed order is raw SQL, built in `feed.utils.ts`, and a new filter is one more condition in `buildFeedWhereSql`. Besides `notes`, it reads `text_notes` (`note_id`, `content`) and `note_projects` (`note_id`, `project_id`). Nothing type-checks it, so renaming one of these columns means changing `feed.utils.ts` by hand, and a change to it is only checked by calling the route with each filter.
- The `projects` module (`v1/projects`) lists, creates, renames and deletes projects, and `GET v1/projects/:projectId/notes` returns a project with all its notes, without paging. Project names are unique per user regardless of case through a hand-written index on `lower(name)`: the service turns its `P2002` into a 409. No project route or membership change touches a note's tier or `seenAt`.

### Web (`apps/web/src`)

- Feature-sliced layout: `features/<feature>/{api,components,hooks,pages,types,utils,const}`. Cross-feature code lives in `shared/`, and layout lives in `widgets/`. The `@/` alias maps to `src/`.
- Pages are lazy-loaded in `App.tsx`. Authenticated routes are wrapped in `WithAuth` + `AppLayout`: `/` redirects to `/feed`, plus `/projects`, `/projects/:projectId` and `/dashboard`.
- There is one RTK Query `createApi`, `api` in `shared/api/api.ts`, because tags work only within one API. It holds all the `tagTypes`, and each feature adds its endpoints with `api.injectEndpoints` in `features/<feature>/api/<feature>.api.ts`. Its base query sends cookies and, on a 401/403, calls `v1/auth/refresh` once behind a mutex, then retries. `keepUnusedDataFor: 0` drops a page's data when it closes, so each opening requests it again.
- Cache rule: only queries, mutations, `providesTags` and `invalidatesTags`. Don't patch the cache (`updateQueryData`, `onQueryStarted`); an extra request or a rare stale value is preferred. `deleteNote` and `setNoteProject` invalidate `{ type: 'Notes', id }` and `ProjectNotes`, and `createNote` invalidates `ProjectNotes`. A card reads its note's tier and text once and holds them itself while it's on the page, so `setNoteTier` and `updateNote` invalidate nothing.
- Feed: the filters live in the page's URL (`useFeedFilters`), and they are the argument of `feedOrder`, as the URL holds them: the API checks them, not the web app. `feedOrder` holds the visit's ranked ids. It has no tags, because requesting it again starts a new visit: only opening the page, a filter change, "Start over" and its retry button may do it. `FeedContainer` splits the ids into pages of 10, and each `FeedPage` is an ordinary `notes({ ids })` query (`notes.api.ts`) with a tag per note, so a changed note reloads only its own page. Don't turn them into an infinite query: invalidating one reloads every loaded page, one after another. `FeedPage` marks its notes as seen once, when they first arrive, and only in a visit without filters.
- Project page: `projectNotes` is requested again after a note is created, deleted, ticked or unticked. `ProjectContent` keeps the cards in the order the page opened with and puts new notes on top, so a refetch moves nothing under the reader.
- shadcn components live in `shared/components/ui` (aliases are set in `components.json`). After running `shadcn add`, check the generated files for a bogus `cn` import or dependency and fix it.
- Prettier settings: single quotes, trailing commas, 2-space indent.

## Workflow conventions

- Branches are named `<issue#>-<type>-<slug>` (e.g. `150-feature-add-deleting-notes-from-feed`), and PRs are squash-merged with that name.
- Releases are SemVer tags on `main`, made by hand in the GitHub UI with generated notes. Follow `docs/branching-and-releases.md`.
- **Spec-driven development with OpenSpec** (`openspec/`). The `openspec` CLI 1.15.x must be first on PATH; the machine-wide profile is core + `continue` + `verify`, with delivery `both`.
  - `openspec/specs/<capability>/spec.md` is the agreed current behavior. The capabilities are `auth`, `notes`, `projects`, `feed` and `dashboard`, and each one gets its spec from the first change that touches it. Read the relevant spec, if there is one, before you change behavior.
  - Each piece of work is one change, `openspec/changes/<branch-name>/`, holding `ask.md` (the raw ask), `proposal.md`, delta `specs/`, `design.md` and `tasks.md`.
  - The loop: `/opsx:explore` + grilling → `/opsx:propose <branch-name>` → review → `/opsx:apply` in a fresh session → `/opsx:verify` → `/opsx:archive`, as the PR's last commit. The step-by-step runbook is `docs/sdd-workflow.md`.
  - A change with no behavior change (tooling, docs, pure refactor) sets `skip_specs: true` in its `.openspec.yaml`.
  - Don't edit `.claude/skills/openspec-*` or `.claude/commands/opsx/`; `openspec update` regenerates them. Customize in `openspec/config.yaml`.
- `CONTEXT.md` is the domain glossary, and `docs/adr/` holds long-lived decisions (the first ADR creates the folder). Maintain both with the `domain-modeling` skill.
- `brainstorm/` is the frozen pre-OpenSpec history. Read it for background, but don't add to it, and don't treat it as current behavior.
- Project skills (`domain-modeling`, `grilling`) live in `.claude/skills/`.
