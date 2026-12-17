# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

"Later" is a feed-like notes app. Users create, edit, tier and delete notes, and work through their stalest notes in a feed. They gather notes on one topic into projects. A dashboard shows the total number of notes. The domain terms are defined in `CONTEXT.md`.

It's a pnpm + Turborepo monorepo (Node >= 20.19, pnpm 9):

- `apps/api`: NestJS 11 API. Postgres goes through Prisma 7 (`@prisma/adapter-pg`).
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

CI (`.github/workflows/ci.yaml`) runs `prisma generate`, `turbo build` and `turbo lint`. Tests don't run in CI.

## Architecture

### API (`apps/api/src`)

- Every feature folder follows the same layout: `*.module.ts`, `*.controller.ts`, `*.service.ts`, `*.dto.ts` (class-validator), `*.types.ts`, `*.utils.ts` and `*.constants.ts`. Controllers return the `@later/types` response shapes, `{ message, data }` (see `BaseSuccessResponse`).
- Routes have the global prefix `api` (except `health`), and controllers are versioned in their path, e.g. `@Controller('v1/feed')`.
- **Auth is global and on by default.** `AuthGuard` is registered as `APP_GUARD`. It reads a JWT from the `access_token` cookie and sets `req['user']`. Use `@Public()` to opt a route out. Controllers get the user id from `req['user']?.id`.
- The global `ValidationPipe` uses `whitelist` + `forbidNonWhitelisted` + `transform`, so a DTO must declare every field the client sends.
- **Ownership checks:** `NotesService.checkNoteAccess` (a missing note or someone else's note → 403). Every write path to a note must call it. `ProjectsService.checkProjectAccess` does the same for a project, and every route that takes a project id calls it (the membership routes check the note first). There are three exceptions to `checkNoteAccess`. The two routes that take a list of ids (`GET v1/notes?ids=` and `POST v1/feed/notes/seen`) filter by `id IN (…) AND user_id = …` instead, so a missing or foreign id is skipped and can't block the rest. `DELETE v1/projects/:projectId` with `noteIds` in the body checks the project, then deletes those of the listed notes that are in that project and in no other, filtered by `user_id` and by membership.
- **One database.** Postgres (Prisma, `prisma/schema.prisma`) holds the domain data (`users`, `notes`, `text_notes`, `projects` and `note_projects`; a note is a `Note` with a `TextNote`, and a `NoteProject` puts a note in a `Project`) and performance analytics: `PerformanceInterceptor` (global `APP_INTERCEPTOR`) records the duration of every request into `performance_events` through `PerformanceAnalyticsService`. Stats are computed from the domain tables only.
- Prisma generates DROP/CREATE for a renamed model or column, which loses the data. Create such migrations with `--create-only` and hand-write `ALTER … RENAME` statements (see `prisma/migrations/*_rename_messages_to_notes`).
- The Prisma client is generated into `apps/api/generated/prisma` (gitignored) and imported as `generated/prisma/client`.
- `src/prisma/DEV__prisma.service.ts` is a drop-in `PrismaService` that logs every query with its inlined params to `logs/prisma-queries.log`. Swap it in by hand for SQL performance work. `sql/backfills/` holds one-off data scripts that the owner runs by hand.
- The feed has no page route. `GET v1/feed/notes/order` returns all of the user's note ids in rotation order, `GET v1/notes?ids=` (`notes` module) returns 1 to 50 notes by id, and `POST v1/feed/notes/seen` sets the `seenAt` of 1 to 50 notes. The two GET routes change nothing. Note create (with an optional `projectId`), edit, tier and delete also live in the `notes` module (`v1/notes`), and so does a note's membership in a project: `PUT` and `DELETE v1/notes/:noteId/projects/:projectId`.
- The `projects` module (`v1/projects`) lists, creates, renames and deletes projects, and `GET v1/projects/:projectId/notes` returns a project with all its notes, without paging. Project names are unique per user regardless of case through a hand-written index on `lower(name)`: the service turns its `P2002` into a 409. No project route or membership change touches a note's tier or `seenAt`.

### Web (`apps/web/src`)

- Feature-sliced layout: `features/<feature>/{api,components,hooks,pages,types,utils,const}`. Cross-feature code lives in `shared/`, and layout lives in `widgets/`. The `@/` alias maps to `src/`.
- Pages are lazy-loaded in `App.tsx`. Authenticated routes are wrapped in `WithAuth` + `AppLayout`: `/` redirects to `/feed`, plus `/projects`, `/projects/:projectId` and `/dashboard`.
- Each feature has its own RTK Query `createApi`. All of them must be registered in `store.ts` (both the reducer and the middleware). They share `baseQueryWithCookies` (`shared/api/api.ts`), which sends cookies and, on a 401/403, calls `v1/auth/refresh` once behind a mutex, then retries.
- Feed cache rule: a visit's list lives in two `feedApi` queries, `feedOrder` (the ranked ids and the counter's total) and `feedNotes` (the notes, loaded by position). `feedOrder` is requested when the page opens, on "Start over" and by its retry button; refetching it starts a new visit. `feedNotes` loads the next page while the end of the cards is on screen, and its retry buttons request a failed page again; refetching it reloads every loaded page of the same list, one request per page. A create, delete, tier change, edit or project change must never refetch or invalidate either. The note mutations live in `notesApi` (`features/notes/api/notes.api.ts`). A card holds its note's tier and text itself while it's on the page, so a tier change and an edit patch nothing. A project change patches that entry of `projects` at once, and back on failure, and a delete removes the note, in every loaded `feedNotes` and `projectNotes` list; a delete also lowers `feedOrder`'s `total`. All use `updateQueryData`. A create patches nothing in the feed.
- Project page cache rule: `projectNotes` (`projectsApi`, `features/projects/api/projects.api.ts`) holds one project with its notes. It is requested when the page opens and by its retry button, and dropped when the page closes. Never refetch or invalidate it otherwise, because that would reorder the page under the reader: the note mutations patch it as above, and a create with a `projectId` puts the note on top of that project's list. The `projects` list is an ordinary tagged query.
- A query that loads a page's data sets `extraOptions: { afterSaves: true }` (`shared/api/api.ts`), so it waits for the running mutations instead of reading the data from before them: `feedOrder`, `projectNotes` and `projects`. Don't set it on `feedNotes`: the response of a next page replaces the loaded pages with a copy made when the request started, and waiting would make that copy older.
- shadcn components live in `shared/components/ui` (aliases are set in `components.json`). After running `shadcn add`, check the generated files for a bogus `cn` import or dependency and fix it.
- Prettier settings: single quotes, trailing commas, 2-space indent.

## Workflow conventions

- Branches are named `<issue#>-<type>-<slug>` (e.g. `150-feature-add-deleting-notes-from-feed`), and PRs are squash-merged with that name.
- **Spec-driven development with OpenSpec** (`openspec/`). The `openspec` CLI 1.15.x must be first on PATH; the machine-wide profile is core + `continue` + `verify`, with delivery `both`.
  - `openspec/specs/<capability>/spec.md` is the agreed current behavior. The capabilities are `auth`, `notes`, `projects`, `feed` and `dashboard`, and each one gets its spec from the first change that touches it. Read the relevant spec, if there is one, before you change behavior.
  - Each piece of work is one change, `openspec/changes/<branch-name>/`, holding `ask.md` (the raw ask), `proposal.md`, delta `specs/`, `design.md` and `tasks.md`.
  - The loop: `/opsx:explore` + grilling → `/opsx:propose <branch-name>` → review → `/opsx:apply` in a fresh session → `/opsx:verify` → `/opsx:archive`, as the PR's last commit. The step-by-step runbook is `docs/sdd-workflow.md`.
  - A change with no behavior change (tooling, docs, pure refactor) sets `skip_specs: true` in its `.openspec.yaml`.
  - Don't edit `.claude/skills/openspec-*` or `.claude/commands/opsx/`; `openspec update` regenerates them. Customize in `openspec/config.yaml`.
- `CONTEXT.md` is the domain glossary, and `docs/adr/` holds long-lived decisions (the first ADR creates the folder). Maintain both with the `domain-modeling` skill.
- `brainstorm/` is the frozen pre-OpenSpec history. Read it for background, but don't add to it, and don't treat it as current behavior.
- Project skills (`domain-modeling`, `grilling`) live in `.claude/skills/`.
