# Proposal

## Why

Issue #167. #151 replaced votes with tiers, but it left two things behind. `notes.rating` is still in the schema even though no code reads it. `notes.tier` is still nullable because of notes from before #151, so the API keeps `?? 'D'` and `COALESCE` fallbacks for a state that ends once the owner backfills those notes. This chore drops `rating`, makes `tier` required and removes the fallbacks.

No observable behavior changes. Once the backfill has run, every note already has a tier, so the feed order and the notes the API returns stay the same. The feed spec loses its "A note without a tier ranks as D" requirement because that state can no longer exist. Nothing replaces it.

## What Changes

- **Schema and migration:** in `Note`, `rating` is removed and `tier` becomes `NoteTier @default(D)`, no longer nullable. One Prisma migration, its SQL generated with `prisma migrate diff`, drops `notes.rating` and sets `notes.tier` NOT NULL.
- **API code:**
  - `DbNote.tier` becomes `NoteTier`, not nullable (`notes.types.ts`).
  - `mapToNoteEntity` returns `note.tier` without the `?? 'D'` fallback (`notes.utils.ts`).
  - Both `COALESCE`s on tier go from `feed.utils.ts`: the one in the tier factor `CASE` and the one in the tier tie-break.
- **Obsolete comments:**
  - on `rating` and `tier` in `schema.prisma`;
  - on the fallback in `notes.utils.ts`;
  - "A note without a tier counts as D." in `feed.utils.ts`.
- **`openspec/config.yaml`:** the project context says a user "creates, tiers and deletes notes" instead of "rates".
- **Feed spec:** "A note without a tier ranks as D" is removed.

**Decisions**

1. **Order on prod:** the owner first backfills `tier` from `rating` by hand, then deploys the new API, then runs `db:migrate:prod`. The old API's Prisma client selects `rating` explicitly, so the column may only be dropped once the new API is live. The new API never reads `rating`, and inserts rely on the column's default until it is dropped.
   - _Rejected:_ migrating before the deploy, which breaks the old API while it still runs.
2. **One migration** for both the drop and NOT NULL. Its SQL comes from `prisma migrate diff`, because `migrate dev --create-only` refuses to run without an interactive terminal (tasks 1.3).
   - _Rejected:_ two migrations or two PRs. The deploy-then-migrate order already keeps the old API safe.
3. **Statement order in `migration.sql`:** the generated SQL is edited by hand so `ALTER COLUMN "tier" SET NOT NULL` runs before `DROP COLUMN "rating"`. If the backfill was forgotten, the migration fails while `rating` still exists and the backfill can still be run.
4. **No `UPDATE … SET tier = 'D' WHERE tier IS NULL` in the migration.** A forgotten backfill must fail loudly, not turn every old note into a silent D.
5. **The owner's backfill SQL stays out of `apps/api/sql/backfills/`.** It is a one-off that the owner runs on their own databases.
6. **A feed delta, not `skip_specs`:** the brief assumed no spec mentioned NULL tiers. The feed spec does, so the change removes that requirement and doesn't set `skip_specs`. No `design.md`: the decisions above cover the approach.

**Out of scope**

- The backfill itself: the SQL and running it on prod and on local databases. The owner does it by hand, outside the repo (ask: "I'll do it manually on prod and locally").
- `@later/types`: `NoteEntity.tier` and `NoteTierEntity.tier` are already `NoteTier`, not nullable, so the shared types need no change.
- `apps/web`: it never sees a NULL tier or a `rating`.
- The `rating` examples in `docs/sdd-workflow.md` and CONTEXT.md's _Avoid: rating_. They are illustrations and glossary guidance, not references to the column.
- Any change to the feed ranking, tier factors or the tier route.

## Capabilities

### New Capabilities

<!-- none -->

### Modified Capabilities

- `feed`: removes "A note without a tier ranks as D". Every note has a stored tier once `tier` is NOT NULL.

## Impact

- **prisma/schema.prisma:** `Note.rating` is removed, `Note.tier` becomes required, and there is one new migration under `apps/api/prisma/migrations/`.
- **apps/api:** `notes/notes.types.ts`, `notes/notes.utils.ts` and `feed/feed.utils.ts`. `buildFeedOrderSql` is raw SQL (`Prisma.sql`) that names `notes.tier`, and tsc doesn't check it. No raw SQL names `notes.rating`.
- **@later/types:** no change.
- **apps/web:** no change.
- **Prod:** an owner-only backfill, a deploy and `db:migrate:prod`, in that order, after the merge.
- **Docs:** `openspec/config.yaml` (context wording) and the feed spec (one requirement removed).
