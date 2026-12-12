# Tasks

One group, one commit: the schema, the migration and the code that relies on `tier` being NOT NULL must land together to keep the build green. Everything is in `apps/api`, apart from one line in `openspec/config.yaml`. No group runs in parallel.

**Setup**

- **Gate:** from the repo root, run `pnpm --filter api exec prisma generate && pnpm build && pnpm lint`.
- **Local database:** Postgres 17 from `apps/api/docker-compose.yaml` (`docker compose up -d`). There is no psql on the host, so run queries with `docker exec later-postgres-1 psql -U postgres -d later -c "<sql>"`.
- **Servers:** for the manual check, start the `api` and `web` servers from `.claude/launch.json` (ports 3000 and 5175).

## 1. Drop `rating`, make `tier` required

- [x] 1.1 Check that the local database has no untiered notes: `SELECT count(*) FROM notes WHERE tier IS NULL;` must return 0. If it doesn't, stop and ask the owner to run their backfill locally. The backfill is theirs to run by hand (proposal, Out of scope), and the migration in 1.3 would fail. Don't write an `UPDATE` yourself.
- [x] 1.2 In `apps/api/prisma/schema.prisma`, model `Note`:
  - remove the `rating` field and its comment;
  - change `tier` to `NoteTier @default(D)`, not nullable, and drop its "NULL only on notes from before #151" comment.

  Verify with `pnpm --filter api exec prisma validate`.

- [x] 1.3 Create the migration in `apps/api`:
  1. Run `pnpm db:migrate:local --create-only --name drop_note_rating_require_tier`.
  2. Edit the generated `prisma/migrations/<timestamp>_drop_note_rating_require_tier/migration.sql` so it holds two separate statements, `ALTER TABLE "notes" ALTER COLUMN "tier" SET NOT NULL;` first and `ALTER TABLE "notes" DROP COLUMN "rating";` second (proposal, Decision 3). Add no `UPDATE` (Decision 4).
  3. Apply it with `pnpm db:migrate:local`.

  Verify:
  - by reading `migration.sql`: exactly those two statements, in that order;
  - `prisma migrate status` reports the database up to date;
  - `\d notes` in psql shows no `rating` column and `tier` as `not null` with default `'D'`.

  _Note:_ `migrate dev --create-only` refuses to run in a non-interactive shell because of the data-loss warning on `rating`. The SQL came from `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script` instead (one combined `ALTER TABLE`, the same two changes), and was then split and reordered by hand into `20261212104109_drop_note_rating_require_tier/migration.sql`.

- [x] 1.4 In `apps/api/src/notes/notes.types.ts`, change `DbNote.tier` from `NoteTier | null` to `NoteTier`. In `apps/api/src/notes/notes.utils.ts`, make `mapToNoteEntity` return `tier: note.tier` and drop the "NULL until the owner's backfill" comment. Verify with `pnpm --filter api run build`, after `prisma generate`.
- [x] 1.5 In `apps/api/src/feed/feed.utils.ts`:
  - in `buildTierFactorSql`, change `CASE COALESCE(n.tier::text, 'D')` to `CASE n.tier::text`. Keep the `::text` cast and the comment that explains it, and drop "A note without a tier counts as D." from the doc comment;
  - in `buildFeedOrderSql`, change `COALESCE(n.tier, 'D') ASC` to `n.tier ASC`.

  Verify that `grep -rn "COALESCE\|?? 'D'\|rating" apps/api/src` finds nothing.

- [x] 1.6 In `openspec/config.yaml` line 4, change "creates, rates and deletes notes" to "creates, tiers and deletes notes". Verify that `openspec validate 167-chore-cleanup-old-ratings` still passes.
- [x] 1.7 Manual check against the local API, signed in as a local test user with a few notes (sign up through the app if needed, never a real account):
  - `GET /api/v1/feed/notes/order` returns the ids;
  - `GET /api/v1/notes?ids=…` returns the notes, each with a `tier`;
  - `PUT /api/v1/notes/:id/tier` with `{ "tier": "A" }` returns 200, and the order changes as before;
  - `POST /api/v1/notes` creates a note at tier D;
  - in the browser, `/feed` loads the cards with their tier sliders, and `/dashboard` loads the total.
- [x] 1.8 Gate: prisma generate, `pnpm build`, `pnpm lint`. Commit.

## Workflow follow-up

- `/opsx:verify`, then `/opsx:archive` as the PR's last commit. Archive removes "A note without a tier ranks as D" from `openspec/specs/feed/spec.md`.
- **Owner-only, after the merge, in this order:**
  1. Backfill `tier` from `rating` on prod by hand, then confirm that `SELECT count(*) FROM notes WHERE tier IS NULL;` returns 0.
  2. Deploy the new API. Until the next step, it runs against a database that still has `rating`, which it never reads, and the column's default fills it on insert.
  3. Run `db:migrate:prod`. If it fails on `SET NOT NULL`, `rating` is still there: run the backfill, mark the failed migration with `prisma migrate resolve --rolled-back <migration_name>`, and run `db:migrate:prod` again.
