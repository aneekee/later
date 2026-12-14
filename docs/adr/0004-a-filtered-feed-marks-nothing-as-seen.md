# A filtered feed marks nothing as seen

Search and filters (a keyword, tiers, project membership and a created-date range, combined with AND) narrow the feed's list rather than living on a page of their own (#186). They're kept in the feed's URL as query params. A filtered feed is still a feed: the same rotation over fewer notes, ranked once per visit, so changing a filter starts a new visit. Only the unfiltered feed sends seen marks. Searching isn't triage, so notes scrolled past in a filtered view come back in the main feed when they're due. ADR 0002 already made marking a separate request after notes arrive, so a filtered visit just doesn't send it, and loading the feed still changes nothing.

## Considered Options

- **Marking notes as seen in every view:** rejected. The feed logic would have no new branch, but every search would push the matching notes to the back of the rotation without the user having triaged them.
- **A separate Search page:** rejected. It would leave the feed untouched, but it would be a second list UI with its own rules for order, paging and marks.

## Consequences

- A visit's list now depends on its filters as well as on when it started. Everything ADR 0002 says about a visit holds for a filtered one: within it, the order stays fixed, so a note that no longer matches after a change keeps its place until the next visit.
- Notes scrolled past in a filtered view may come back soon in the main feed. That's accepted: only the main feed changes the rotation.
