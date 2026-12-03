On the current develop the feed algorithm is a bit fragile -- on each page it updates the seen field and requests another page depending on the same seen field; there is also a rating param for sorting items in the feed
It complicates logic and causes bugs like https://github.com/aneekee/later/issues/180

I want to:

- keep rating affect the feed items order;
- keep seen field affecting the feed items order;
- feed logic should be more clear and less fragile;

---

I want you to do now:

- investigate how the current feed logic is implemented
  - apps/web/src/features/feed/
  - apps/api/src/feed/
- investigate how feed works in existing apps: twitter, youtube, facebook, and so on from the technical point of view
  I know that it's recommended to use kind of CQRS for feeds: on each new post it fanouts to subscribers;
  There are no subscribers, but maybe it'll makes things cleaner if:
  - I keep storing notes in the notes table, just like now; I'll use this table for write operations;
  - there will be a predefined feed in a separate table or something like this, and the GET /feed will read from it

- prepare for me final recommendations: does it even make sense to change the logic and how much better and complex would be the CQRS like solution?

---

# Analysis

# Feed rework: analysis and recommendation

Research notes for `ask.md` (2026-11-23). Code read at `main` (`1c805ef`), plus issue [#180](https://github.com/aneekee/later/issues/180) and the closed [PR #182](https://github.com/aneekee/later/pull/182) (branch `180-bug-fix-feed-request-storm-at-the-bottom-of-the-feed`). "Rating" in the ask is the **Tier** today (#151).

## TL;DR

- **Yes, change it.** The fragility is structural. The feed pages through `seen_at`, and every page request writes that same field. Each fix so far added client-side repair code: dedupe, rounds, served vs rendered counts, visit totals, `since`/`left`. The last one (PR #182) still got two new race findings in review.
- **Use the read-model half of CQRS, not the fan-out half.** When a feed visit starts, rank the notes once and store that order as a snapshot for the visit. Pages are then read from the snapshot by position. Serving a page still marks its notes seen, but that only shapes the _next_ visit's order.
- **The ranking stays the same.** The snapshot is built with today's `ORDER BY`: never-seen first, then staleness × tier factor. ADR 0001 stays as it is.
- **A persistent feed table kept up to date on every write isn't worth it here.** Each user is the only reader of their notes, so there's nothing to fan out. The order depends on the clock, so a stored order goes stale. And every write path would have to keep the table in sync.
- **Cost:** about one change the size of PR #182. It adds two tables and roughly 150 lines to the API, and the web side gets smaller.

## 1. How the feed works today

API, `GET /api/v1/feed?pageSize=10`, one transaction (`apps/api/src/feed/feed.service.ts`):

1. Raw SQL ranks all of the user's notes and takes the top `pageSize` (`feed.utils.ts:43-51`): never-seen first, then `(now() - seen_at) × factor` (S 16, A 8, B 4, C 2, D 1). Ties go by tier, then `created_at`, then `id`.
2. It loads those notes.
3. It sets `seen_at` to a single `new Date()` on all of them (`feed.service.ts:42-45`).
4. It counts all of the user's notes as `total`.

There's no cursor. The next request finds the "next" notes only because step 3 pushed the served ones to the back.

Web (`apps/web/src/features/feed`):

- `getNextPageParam` reports a next page whenever `total > items.length` (`feed.api.ts:31-35`). With more than 10 notes the feed never ends: it wraps and serves notes again.
- `dedupeKeepLast` shows a note served twice only at its latest position. The counter estimates Scrolled from the scroll position plus `served - rendered`, and derives the Round from that (`useFeedScrollCounter.ts`, `feed.utils.ts`).
- Every request changes server state, so the feed must never be refetched or invalidated (`feed.api.ts:9-14`, CLAUDE.md, the feed spec). Tier changes and deletes patch the cache instead (`features/notes/api/notes.api.ts`).
- A new note is stored as already seen (`notes.service.ts:31-46`), so it joins the end of the rotation. The web only bumps the counter's total.

## 2. Why it's fragile

**Root cause: the feed pages by side effect.** Neither the request nor the response says where the feed is. Its position lives in `seen_at`, which every page request writes and the next one reads. The order is also recomputed from scratch for each page. Everything below follows from this.

1. **The client can't tell where the feed ends.** The page param is a dummy counter, so "is there more?" is guessed from totals.
   - Guessing "always" gives the endless feed that #180's request storm needs.
   - Guessing from counts of `total`, `left` and notes fetched (PR #182) lets a delete between two pages stop the visit early (Copilot's second finding on PR #182).
2. **The order moves between two pages.**
   - The rank depends on `now()`. With the ×16 factor, an S note served 10 s ago counts as 160 s stale and outranks a D note last seen 70 s ago, so page 2 repeats page 1 (Copilot's first finding on PR #182).
   - All notes on a page share one `seen_at`. The tie is broken the same way every time, so the same notes end every round (#180, cause 2).
   - A tier change, a create, a delete or another tab between two pages changes what "next" means.
3. **A request can't be repeated.** A retry, a lost response or a refetch changes the data. If a response is lost after the commit, 10 notes are marked seen and never shown. That's why "never refetch the feed" is written into CLAUDE.md, two API slices and the spec.
4. **Two tabs or devices share one cursor.** Pages served in one tab are taken out of the other's rotation. Two requests at once can even serve the same 10 notes, because nothing locks the rows (READ COMMITTED).
5. **The web has to repair the stream**, with `dedupeKeepLast`, `served - rendered`, rounds and the created-note total. #180 is a bug in that repair layer: after the first wrap, a new page only reorders cards above the bottom of the list. The spinner pushes the sentinel out of view and back in, so the next page is requested again and again.

History: #148 (endless feed, dedupe) → #149 (taller cards make the storm show) → #165 and #179 (counter, rounds) → #180 → PR #182 (`since`, `servedAt`, `left`, visit total) → two more races found in review → closed.

## 3. How production feeds handle this

"Feed architecture" covers two separate problems.

**Gathering the candidates (where fan-out and CQRS come in)**

- **Twitter's chronological home timeline** is the textbook fan-out on write. Each new tweet's ID is pushed into every follower's timeline, a Redis list capped at 800 IDs, so reading a timeline is a single list read. Very large accounts are reportedly merged in at read time, because pushing to millions of lists costs too much.
- **Why that read model exists:** reads far outnumber writes, and without it every read would merge the tweets of hundreds of followed accounts.
- **It has costs.** Pinterest pre-generated most feeds before login in 2015 and stored them in HBase. A 2018 post calls the storage cost huge, and they moved away from it.

**Ranking and paging (the part Later actually has)**

- **Facebook** ranks a per-person inventory of over a thousand candidate posts each time you open the app, within the time the app takes to open.
- **Twitter's "For You"** (Home Mixer) builds every response per request: candidate sources → about 6000 features → ML ranking → filters → mixing.
  - Requests are typed: initial, get older, get newer.
  - When paging down ("get older"), a _previously served_ filter drops tweets already served.
  - A separate _previously seen_ filter uses impression data (bloom filters) and seen IDs sent by the client.
- **Pinterest's smart feed** (2014–15) built each chunk of the feed from per-user pools when the user refreshed. Pins taken into a chunk were removed from the pools, so a later chunk couldn't return them. The materialized feed was kept as a frozen view of what the user last saw.
- **YouTube** ranks per request in two stages: candidate generation, then ranking. Past impressions are a ranking feature, so a video that was shown but not watched is demoted on the next page load.
- **Instagram's "You're all caught up"** (2018) is a ranked feed with an explicit end: the marker shows once you've seen the new posts from the last 48 hours.
- **APIs page with server-issued cursors**, not offsets or client-side arithmetic. Slack moved from offsets to cursors: each response carries `next_cursor`, which is empty at the end.

The shared pattern:

1. **Rank once per feed open or refresh**, from what's stored, including what was already seen.
2. **Page through that ranked result** with a server cursor. Paging never re-ranks and never serves an item twice.
3. **Record seen separately.** It shapes the next ranking, never the pages of the current one.

How this maps to Later:

- **One author, one reader.** There's nothing to fan out and nothing to merge, so a write-side projection saves no read work.
- **Small data per user.** Users have hundreds to a few thousand notes, so ranking all of them when the feed opens is one sort.
- **A clock-based rank.** A stored order is only correct at the moment it's computed, which is exactly what a snapshot taken at open is.
- **So Later needs points 1–3 and not fan-out on write.**

## 4. Options

### A. Keep the algorithm, fix the symptom on the web

Re-arm the sentinel only after a real scroll, and keep the spinner out of the layout (the fix directions in #180).

- **Fixes:** the storm.
- **Leaves:** points 2–5 above. Another bug of the same family is only a matter of time.
- **Cost:** hours.

### B. A visit cursor on the same table (PR #182's direction, driven by the server)

The first page fixes when the visit started. Later pages send that back, and the API skips notes served since then and returns `nextCursor`, which is null at the end.

- **Fixes:** the storm (a visit ends), repeats within a visit, and the client-side arithmetic.
- **Leaves:** paging still goes through `seen_at`, the coupling `ask.md` calls out.
  - A lost response skips its notes for the rest of the visit.
  - A refetch reshuffles the list.
  - Two tabs split the notes between them.
- **Cost:** small, with no schema change.

### C. A snapshot per visit (recommended)

Rank once when a visit starts, store the order and serve pages by position. See section 5.

- **Fixes:** points 1–5 above.
- **Cost:** medium, about PR #182's size. It adds two tables, and no write path has to keep them in sync.

### D. A persistent feed table kept up to date on every write (the CQRS projection)

A per-user feed table. Creating a note inserts it at the end, a tier change moves it, a delete removes it and serving moves it to the back. `GET` reads the next page from the table.

- **The table doesn't fix paging.** If `GET` takes the next 10 rows and moves them to the back, that's today's coupling again. To page safely it still needs a cursor over a frozen order, which means building C on top.
- **The stored order goes stale.** The rank depends on `now()`, so the table needs either periodic rebuilds (there's no scheduler) or a rank that doesn't depend on time. That rank would replace the model in ADR 0001.
- **Every write path has to update it**, the way `checkNoteAccess` must be called today. It also needs a backfill for existing users and a way to rebuild it when it drifts.
- **Cost:** two to three times C, plus that upkeep in every future feature that writes notes.

### Comparison

|                           | A. Web-only fix         | B. Visit cursor          | **C. Visit snapshot**  | D. Persistent feed table                    |
| ------------------------- | ----------------------- | ------------------------ | ---------------------- | ------------------------------------------- |
| Storm (#180)              | Fixed                   | Fixed                    | Fixed                  | Needs C's paging on top                     |
| A note twice in one visit | Still happens           | Fixed                    | Fixed                  | Needs C's paging on top                     |
| Lost response, retry      | Skips 10 notes          | Skips them for the visit | Returns the same page  | Needs C's paging on top                     |
| Refetch, invalidation     | Reshuffles the list     | Reshuffles the list      | Safe                   | Needs C's paging on top                     |
| Two tabs                  | Take each other's notes | Split the notes          | Independent            | Needs C's paging on top                     |
| Decides "there's more"    | Web, from totals        | API                      | API                    | API                                         |
| Ranking (ADR 0001)        | Unchanged               | Unchanged                | Unchanged              | Needs a rank that ignores time, or rebuilds |
| Schema                    | No change               | No change                | Two new tables         | New table and a backfill                    |
| Synced on note writes     | Nothing                 | Nothing                  | Nothing (FK cascade)   | Create, tier, delete, seen                  |
| Size                      | Hours                   | Small                    | Medium (about PR #182) | Large, plus upkeep                          |

## 5. Recommended design (sketch for the proposal)

### Data model

Two tables. Nothing existing changes, and nothing needs a backfill.

```prisma
model FeedVisit {
  id        String   @id @default(uuid())
  userId    String   @map("user_id")
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(3)

  user  User            @relation(fields: [userId], references: [id], onDelete: Cascade)
  notes FeedVisitNote[]

  @@index([userId, createdAt])
  @@map("feed_visits")
}

model FeedVisitNote {
  visitId  String @map("visit_id")
  position Int
  noteId   String @map("note_id")

  visit FeedVisit @relation(fields: [visitId], references: [id], onDelete: Cascade)
  note  Note      @relation(fields: [noteId], references: [id], onDelete: Cascade)

  @@id([visitId, position])
  @@index([noteId])
  @@map("feed_visit_notes")
}
```

### Flow

```
open the Feed ──► POST /api/v1/feed/visits
                  rank every note once, with today's buildFeedWhereSql + buildFeedOrderSql:
                    INSERT INTO feed_visit_notes (visit_id, position, note_id)
                    SELECT $visit, row_number() OVER (ORDER BY …), n.id FROM notes n WHERE n.user_id = $user
                  ◄── { visitId, total }

scroll ─────────► GET /api/v1/feed/visits/:visitId/notes?after=10&pageSize=10
                  positions 11–20, joined to the live notes → mark them seen
                  ◄── { items, nextAfter: 20 | null, total }
```

- Only the snapshot insert uses raw SQL. The page is a plain Prisma `findMany` on `position > after`, with `take: pageSize + 1` to know whether there's more.
- Each request checks that the visit belongs to the signed-in user.

### Behavior

- **Order:** each note shows once per visit, in the order it had when the visit started.
- **End:** the visit ends when the snapshot runs out (`nextAfter: null`, "That's all for now"). Starting over creates a new visit, ranked from the new `seen_at`, so the notes just seen go to the back. That's the next round.
- **Repeats:** a retry, a refetch or a React StrictMode double request returns the same notes. The "never refetch the feed" rule can go.
- **Two tabs:** each tab has its own visit. Their seen marks only affect later visits.
- **Delete during a visit:** the cascade drops the note from the snapshot, later pages skip it, and `total` goes down.
- **Tier change during a visit:** the card shows the new tier at once, because pages join the live note. The note's position changes from the next visit on.
- **Create during a visit:** the note isn't in this visit. It's created as seen, so it sits at the end of the rotation anyway.
- **Old visits:** deleted when the user starts a new one, for example those older than a day.
- **Within-visit repeats:** today an S note can come back within one long session. After this change it comes back in the next visit instead. PR #182 had already accepted this.

### What it removes on the web

- `dedupeKeepLast`, `toFeedRound` and the Round pill;
- the `served - rendered` count and the created-note total;
- the `getNextPageParam` arithmetic, which becomes `lastPage.data?.nextAfter ?? undefined`;
- the "never refetch the feed" rule.

The counter keeps measuring the scroll position. Its total becomes the size of the visit.

### What PR #182's branch can still give

Its counter and spec work (no rounds, the visit total, "That's all for now" at the end) and its `CONTEXT.md` updates still fit. Only its `since`/`servedAt`/`left` paging is replaced.

### Rough size

- `prisma/schema.prisma` and one migration that only adds tables;
- API: about 150 lines in `feed/` (start a visit, read a page, DTOs), plus unit tests. `buildFeedOrderSql` is reused as it is.
- `@later/types`: the visit response and `nextAfter` on the page;
- web: a mutation when the feed mounts and an infinite query keyed by the visit, with fewer lines than today in total. The `notesApi` cache patches need the visit id.
- docs: a feed spec delta; `CONTEXT.md` (add **Visit**, retire **Round**); ADR 0002, "Rank once per visit". It's hard to reverse and the result of a real trade-off.

## 6. Decisions to grill

1. **End of a visit:** stop at "That's all for now" with a "Start over" button (lean), or roll into a new visit automatically (the feed is endless again, and the dedupe comes back).
2. **Endpoint shape:**
   - `POST` to start a visit, then `GET` for pages (lean). Pages become safe to refetch, at the cost of one extra request when the feed opens.
   - Or one `GET` whose first page starts the visit. That saves the request, but a refetch still starts a new visit, so a softer "don't refetch" rule stays.
   - Or the client creates the visit id. That's one request and safe to repeat, but it's a less common pattern.
3. **When a note becomes seen:**
   - When its page is served (lean). That's today's meaning.
   - Or when it's scrolled past, from impressions. That's the most accurate, but it merges **Seen** and **Scrolled**, which `CONTEXT.md` keeps apart. It would be a later change, and the snapshot makes it easy.
4. **Visit lifetime:** how long a visit stays readable, and what a page request for an expired visit shows.
5. **Counter total:** the size of the visit (lean: it drops on delete and ignores creates), or the number of notes the user owns.
6. **Tier change during a visit:** applies from the next visit (lean), or re-ranks the rest of the current one.
7. **Issue and branch:** close #180 with this change, since each page now adds new cards and the visit ends, or open a new issue that supersedes it.

## 7. Next steps

1. Pick the issue and branch (`<issue#>-<type>-<slug>`), then run `openspec new change <branch>`.
2. Move `ask.md` and this `analysis.md` into `openspec/changes/<branch>/`. The OpenSpec config treats both as inputs.
3. Grill section 6, then run `/opsx:propose <branch>`, reusing the parts of PR #182 listed above.

## Sources

Twitter's timeline and Pinterest's smart feed are summarized from search excerpts and write-ups; Medium blocked automated reading of the Pinterest posts. The Home Mixer filters were read from the source files.

- Twitter timelines at scale: [High Scalability](https://highscalability.com/the-architecture-twitter-uses-to-deal-with-150m-active-users/), [Redis at Twitter case study](https://blogs.vmware.com/tanzu/case-study-staple-yourself-to-a-tweet-to-understand-30-billion-redis-updates-per-day/)
- Twitter "For You": [recommendation algorithm post (2023)](https://blog.twitter.com/engineering/en_us/topics/open-source/2023/twitter-recommendation-algorithm), [twitter/the-algorithm](https://github.com/twitter/the-algorithm) (`home-mixer/.../filter/PreviouslyServedTweetsFilter.scala`, `PreviouslySeenTweetsFilter.scala`, `model/HomeFeatures.scala`)
- Facebook: [News Feed ranking (2021)](https://engineering.fb.com/2021/01/26/ml-applications/news-feed-ranking/), [Meta transparency: Feed ranking](https://transparency.meta.com/features/ranking-and-content/)
- Pinterest: [Building a smarter home feed](https://medium.com/pinterest-engineering/building-a-smarter-home-feed-ad1918fdfbe3), [Pinnability](https://medium.com/pinterest-engineering/pinnability-machine-learning-in-the-home-feed-64be2074bf60), [Building a dynamic and responsive Pinterest](https://medium.com/pinterest-engineering/building-a-dynamic-and-responsive-pinterest-7d410e99f0a9)
- YouTube: [Deep Neural Networks for YouTube Recommendations (2016)](https://research.google/pubs/deep-neural-networks-for-youtube-recommendations/)
- Instagram: [TechCrunch, "You're all caught up" (2018)](https://techcrunch.com/2018/05/21/scroll-responsibly/)
- Pagination: [Evolving API Pagination at Slack](https://slack.engineering/evolving-api-pagination-at-slack/)
- CQRS: [Martin Fowler, CQRS](https://martinfowler.com/bliki/CQRS.html). He warns that for most systems it adds risky complexity.
