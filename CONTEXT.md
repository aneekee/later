# Later

A feed-like notes app: a user saves notes and works through the stalest ones in a feed.

## Language

**User**:
A person with an account who owns notes.
_Avoid_: account, member

**Note**:
A short text a user saves to come back to later. Text is the only kind today.
_Avoid_: message, item, post

**Feed**:
A user's own notes in rotation order, ranked once per visit, with an end. Filters can narrow it to the matching notes, still in rotation order.
_Avoid_: inbox, timeline, chat

**Seen**:
A note is seen once it arrives in the unfiltered feed and is marked as seen; a filtered feed or a project page marks nothing. A new note is created already seen, so it joins the end of the rotation.
_Avoid_: read, viewed, resolved

**Rotation**:
The order in which the feed ranks notes at the start of a visit: never-seen notes first, then the ones unseen for the longest, adjusted by tier.

**Scrolled**:
An estimate of how many notes the user has scrolled past in the current visit to the feed, read from the scroll position over the loaded notes, as opposed to Seen, which is marked once they arrive. It lasts only for that visit and isn't stored.
_Avoid_: seen, viewed, read

**Visit**:
One pass through one ranked list of the user's notes. It starts when the Feed page opens, the user starts over or a filter changes, and ends at the next of these or when they leave the page.
_Avoid_: session, round

**Project**:
A named group of a user's notes, gathered for one topic of deep work. A note can be in several projects or in none.
_Avoid_: folder, tag, plate, collection, chat

**Tier**:
One of a fixed, ordered set of grades on a note: S, A, B, C, D, with S the highest. New notes are D; a higher tier brings the note back sooner in the rotation.
_Avoid_: rating, score, votes

**Dashboard**:
The page with a user's note totals.
_Avoid_: home, stats page

## Retired terms

Don't use these in code, specs or UI text.

- Removed in #157: Message, Chat, Inbox and Resolution no longer exist.
- Removed in #183: Round (a repeated pass through the notes within one visit). A visit shows each note once.
- Removed in #151: Rating (the numeric 0 to 10000 grade), Upvote and Downvote. A note has a Tier instead.
