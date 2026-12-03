# Spec Delta

## ADDED Requirements

### Requirement: The feed order is a list of ids

`GET /api/v1/feed/notes/order` SHALL respond 200 with message `"Get feed order successful"` and `data.ids`: the ids of all the signed-in user's notes, in rotation order. It SHALL NOT change any note.

#### Scenario: All own notes are listed

- **WHEN** a user who owns 25 notes requests the order, and another user owns 50 notes
- **THEN** `data.ids` holds the first user's 25 ids, each once

#### Scenario: Request is repeated

- **WHEN** a user requests the order twice and nothing else happens in between
- **THEN** no note's last-seen time changes

#### Scenario: No notes

- **WHEN** a user who owns no notes requests the order
- **THEN** `data.ids` is empty

#### Scenario: Not signed in

- **WHEN** a request without a valid `access_token` cookie requests the order
- **THEN** the response status is 401

### Requirement: Notes are marked as seen by their own request

`POST /api/v1/feed/notes/seen` with `{ "ids": [<id>, …] }` SHALL set the last-seen time of the signed-in user's notes with those ids to the current time, and respond 200 with message `"Mark notes as seen successful"`.

#### Scenario: Marking notes

- **WHEN** the owner of `n1` and `n2` sends `{ "ids": ["n1", "n2"] }`
- **THEN** the response status is 200 and both notes' last-seen time is now

#### Scenario: Not signed in

- **WHEN** a request without a valid `access_token` cookie marks notes
- **THEN** the response status is 401 and no note changes

### Requirement: Marking skips ids the user can't access

Marking notes as seen SHALL skip ids that don't exist or belong to another user.

#### Scenario: Missing and foreign ids

- **WHEN** a user who owns `n1` marks `n1`, a deleted note's id and another user's note id
- **THEN** the response status is 200, `n1` is marked and the other user's note is unchanged

### Requirement: Marking limits the ids

Marking notes as seen SHALL accept 1 to 50 ids per request. It SHALL reject any other number, an id that holds a null character, and any other field, with 400 and change no note.

#### Scenario: Limit reached

- **WHEN** a user marks 50 of their notes
- **THEN** the response status is 200

#### Scenario: Too many ids

- **WHEN** a user sends 51 ids
- **THEN** the response status is 400 and the message contains `"ids must contain no more than 50 elements"`

#### Scenario: No ids

- **WHEN** a user sends `{ "ids": [] }` or `{}`
- **THEN** the response status is 400 and the message contains `"ids must contain at least 1 elements"`

#### Scenario: Null character

- **WHEN** a user sends `{ "ids": ["n1", "\u0000"] }`
- **THEN** the response status is 400, the message contains `"ids must not contain null characters"`, and `n1` isn't marked

#### Scenario: Unknown field

- **WHEN** a user sends `{ "ids": ["n1"], "extra": 1 }`
- **THEN** the response status is 400 and the message contains `"property extra should not exist"`

### Requirement: The old feed route no longer exists

The API SHALL NOT expose `GET /api/v1/feed`.

#### Scenario: Old route

- **WHEN** a signed-in user calls `GET /api/v1/feed?pageSize=10`
- **THEN** the response status is 404

### Requirement: A visit keeps one order

The Feed page SHALL request the order once when it opens and keep it until the user starts over or leaves the page. It SHALL show each listed note at most once, in that order.

#### Scenario: Scrolling to the end

- **WHEN** a user with 25 notes scrolls from the top to the end
- **THEN** each of the 25 notes shows once, in the order fetched at the start

#### Scenario: Two tabs

- **WHEN** a user opens the feed in two tabs and scrolls both to the end
- **THEN** each tab shows every note once

#### Scenario: Tier changed during a visit

- **WHEN** the user changes a note's tier
- **THEN** its card shows the new tier and keeps its place until the notes are ranked again

#### Scenario: Note created during a visit

- **WHEN** the user creates a note while the feed is open
- **THEN** the note doesn't show in the current visit, and shows in the next list

#### Scenario: First note in an empty feed

- **WHEN** a user with no notes creates one on the Feed page
- **THEN** the empty state stays until the page is reloaded or opened again

### Requirement: Notes load 10 at a time while the end is visible

The Feed page SHALL load the next 10 listed notes, or as many as remain, whenever the end of the loaded cards is on screen. It SHALL send one such request at a time, load each part of the list once, and stop at the end of the list.

#### Scenario: Request storm

- **WHEN** a user with 11 or 15 notes scrolls to the bottom again and again
- **THEN** exactly two note requests are sent in the visit

#### Scenario: Short feed

- **WHEN** a user with 8 notes scrolls to the bottom
- **THEN** exactly one note request is sent

#### Scenario: Slow network

- **WHEN** the end of the cards stays on screen while a request runs
- **THEN** no second note request is sent until it finishes

#### Scenario: Tall screen

- **WHEN** the first 10 cards don't fill the screen and more notes are listed
- **THEN** the next 10 load without a scroll, until the screen is full or the list ends

#### Scenario: Loaded cards deleted

- **WHEN** deleting cards brings the end of the cards on screen and more notes are listed
- **THEN** the next 10 load without a scroll

### Requirement: A failed load waits for the user

When the order or notes fail to load, the Feed page SHALL show an error with a retry button and SHALL NOT retry until it is pressed.

#### Scenario: Order fails

- **WHEN** the order request fails
- **THEN** the feed shows its error, and pressing retry requests the order again

#### Scenario: First notes fail

- **WHEN** the order loads and the first note request fails
- **THEN** the feed shows its error, and pressing retry requests the same notes again

#### Scenario: Next notes fail

- **WHEN** a later note request fails
- **THEN** the loaded cards stay and "Couldn't load more" shows with "Retry"
- **AND** pressing "Retry" requests the same notes again

### Requirement: Loaded notes are marked after they arrive

The Feed page SHALL send one mark request for the notes of each successful, non-empty load, after they arrive. If marking fails, it SHALL show no error and SHALL NOT send those marks again, apart from the one repeat after a session refresh that every request gets.

#### Scenario: Page arrives

- **WHEN** 10 notes arrive
- **THEN** one `POST /api/v1/feed/notes/seen` is sent with those 10 ids

#### Scenario: Page response is lost

- **WHEN** a note request fails
- **THEN** no mark request is sent for its notes

#### Scenario: Marking fails

- **WHEN** a mark request fails with 500
- **THEN** no error shows, scrolling still loads notes, and that mark request isn't sent again

### Requirement: The end of the feed offers to start over

After the last listed note, a feed with cards SHALL show "That's all for now" and a "Start over" button. Pressing it SHALL request a new order at once, show the loading state, and then show the new list from the top.

#### Scenario: Start over

- **WHEN** the user reaches the end and presses "Start over"
- **THEN** a new order is requested without waiting for pending mark requests
- **AND** the new list shows from its first note

#### Scenario: Short feed

- **WHEN** a user with 3 notes opens the feed
- **THEN** the button shows below the third card

#### Scenario: Empty feed

- **WHEN** a user with no notes opens the feed
- **THEN** no "Start over" button shows

#### Scenario: Starting over fails

- **WHEN** the new order fails to load
- **THEN** the feed shows its error with a retry button

### Requirement: The counter's total is the size of the list

The counter's total SHALL be the number of ids in the visit's order. Creating a note SHALL NOT change it. Deleting a note on the Feed page SHALL lower it by 1. The scrolled count SHALL then follow from the scroll position over the remaining cards.

#### Scenario: Creating a note

- **WHEN** the counter shows `12/300` and the user creates a note
- **THEN** the counter still shows `12/300`

#### Scenario: Deleting a note scrolled out of view

- **WHEN** the counter shows `12/300` over cards of equal height, a note's card is completely above the visible part of the feed, and that note is deleted, with the cards on screen staying where they are
- **THEN** the counter shows `11/299`, and the bar is filled to 11/299 of its length

#### Scenario: Deleting a note on screen

- **WHEN** the counter shows `12/300` over cards of equal height, more cards are loaded below the scroll area, and the user deletes a note whose card is on screen, so the cards below it move up into its place
- **THEN** the counter shows `12/299`

#### Scenario: Deleting a note that never counted

- **WHEN** the counter shows `12/300` over cards of equal height and the user deletes a loaded note whose card is below the bottom of the scroll area
- **THEN** the counter shows `12/299`

#### Scenario: Every note scrolled

- **WHEN** a user with 300 notes scrolls to the end
- **THEN** the counter shows `300/300` with a full bar

## MODIFIED Requirements

### Requirement: The rotation boosts notes by tier

The feed SHALL order notes by never-seen first, then by effective staleness, stalest first. Effective staleness is the time since the note was last seen, multiplied by its tier's factor: S ×16, A ×8, B ×4, C ×2, D ×1. A note that was just marked as seen SHALL have no staleness, whatever its tier, so it goes behind every note seen earlier. Every note SHALL stay in the rotation whatever its tier.

#### Scenario: A higher tier comes back sooner

- **WHEN** note X (tier D) was last seen 3 days ago and note Y (tier C) was last seen 2 days ago
- **THEN** `GET /api/v1/feed/notes/order` lists Y before X, because Y counts as 4 days stale

#### Scenario: Staleness still wins over tier

- **WHEN** note X (tier D) was last seen 20 weeks ago and note Y (tier S) was last seen 1 week ago
- **THEN** the order lists X before Y, because Y counts as 16 weeks stale

#### Scenario: A served note does not come back on the next page

- **WHEN** notes of tier S have just been marked as seen, and note X (tier D) was last seen 1 day ago
- **THEN** the next `GET /api/v1/feed/notes/order` lists X before any of those S notes

#### Scenario: Never-seen notes come first

- **WHEN** note X has never been seen and note Y (tier S) was last seen 1 year ago
- **THEN** the order lists X before Y

#### Scenario: Equal effective staleness

- **WHEN** notes P (tier A) and Q (tier D) have both never been seen
- **THEN** the order lists P before Q
- **AND** notes still tied after tier are ordered by older creation time first

### Requirement: A tier change never refetches the feed

Saving a tier SHALL NOT refetch or invalidate the feed. The saved tier SHALL be written into the already loaded feed, so a card that renders the note again shows the saved tier.

#### Scenario: Note shown again

- **WHEN** the user saves tier A on a note and its card renders again in the same visit
- **THEN** that card shows tier A
- **AND** no order or note request was made because of the tier change

### Requirement: The scroll counter has a progress bar

A progress bar SHALL fill the "Feed" title row's space between the title and the count, and its filled part SHALL be scrolled ÷ total of its length. The bar SHALL be hidden from screen readers.

#### Scenario: Bar on phone

- **WHEN** the feed is open on a 375 px wide screen, with 12 notes scrolled out of 300
- **THEN** a progress bar runs from just after "Feed" to the count, with its first 4% filled

#### Scenario: Bar on desktop

- **WHEN** the feed is open on a 1280 px wide screen, with 12 notes scrolled out of 300
- **THEN** a progress bar runs from just after "Feed" to the count in the feed column's title row, with its first 4% filled

#### Scenario: Bar and screen readers

- **WHEN** a screen reader reaches the counter showing `12/300`
- **THEN** it reads nothing for the bar

### Requirement: The scrolled count follows the scroll position

The scrolled count SHALL be the number of loaded cards times the share of their total height that lies above the bottom of the feed's scroll area, rounded to the nearest whole number. With cards of equal height, a card counts once its upper half is above that bottom. It SHALL be computed in real time as the user scrolls in either direction, and when cards are added, removed or change height. Loaded cards below the scroll area SHALL NOT count.

#### Scenario: First page

- **WHEN** the first page of 10 cards of equal height loads and the bottom of the scroll area is a third of the way down the 4th card
- **THEN** the counter shows `3/<total>`

#### Scenario: Scrolling down

- **WHEN** the counter shows `3/300` over cards of equal height and the user scrolls until the upper half of the 4th card is above the bottom of the scroll area
- **THEN** the counter shows `4/300`

#### Scenario: Scrolling back up

- **WHEN** the counter shows `7/300` over cards of equal height and the user scrolls up by the height of two cards
- **THEN** the counter shows `5/300`

#### Scenario: The next page loads

- **WHEN** the bottom of the scroll area reaches the end of the 10th card, so the counter shows `10/300`, and page 2 loads below it
- **THEN** the counter still shows `10/300`

#### Scenario: Next page loaded but not in view

- **WHEN** the next page of 10 notes has loaded below the scroll area and none of its cards is in view yet
- **THEN** the counter doesn't change

#### Scenario: A tall card

- **WHEN** the loaded cards are 9 one-line notes and one note as tall as the other 9 together, and the user scrolls through the tall card
- **THEN** the counter moves by about 5 while that card passes the bottom of the scroll area, and by about 1 for every two one-line cards

#### Scenario: Cards under the sticky header

- **WHEN** the user has scrolled so that cards are hidden under the sticky header
- **THEN** those cards count, because they are above the bottom of the scroll area

### Requirement: Resizing the note input changes no count

The sticky header growing or shrinking while the cards stay where they are on screen, as the note input gains or loses lines, SHALL NOT by itself change the scrolled count.

#### Scenario: Note input grows and shrinks at N/N

- **WHEN** the counter shows `15/15`, the user types a multi-line note until the header covers a card, and then clears the note without scrolling
- **THEN** the counter still shows `15/15`

#### Scenario: Scrolling after the note input shrinks

- **WHEN** the counter shows `12/300`, the user types a 7-line note and clears it without scrolling, and then scrolls down by the height of one card of equal height
- **THEN** the counter shows `12/300` until the scroll, and `13/300` after it

### Requirement: The counter starts over when the feed restarts

The counter SHALL keep its numbers only for the current visit. Starting over, reloading, or leaving the Feed page and coming back SHALL start it again from the notes of a new list.

#### Scenario: Reload

- **WHEN** the counter shows `40/300` and the user reloads the page
- **THEN** once the first notes load, the scrolled count follows the scroll position over their cards

#### Scenario: Visiting the dashboard

- **WHEN** the counter shows `40/300`, the user opens the Dashboard and then goes back to the Feed
- **THEN** a new order is requested, and once its first notes load, the counter counts from their cards at the top

#### Scenario: Starting over

- **WHEN** the counter shows `300/300`, the user has created 1 note in the visit, and presses "Start over"
- **THEN** once the first notes of the new list load, the counter counts from their cards out of 301

### Requirement: The counter never requests the feed

Counting scrolled notes, creating a note and deleting a note SHALL NOT by themselves request, refetch or invalidate the feed. Notes SHALL be requested only because the end of the cards is on screen or the user pressed a retry button.

#### Scenario: Creating a note in a short feed

- **WHEN** a user with 8 notes, at the end of the feed with `8/8`, creates a note
- **THEN** the counter still shows `8/8`
- **AND** no order or note request is made because of the create

#### Scenario: Scrolling

- **WHEN** the user scrolls cards that are already loaded into view
- **THEN** the counter changes and no request is made for it

## REMOVED Requirements

### Requirement: Each feed page carries the note total

**Reason**: The order lists every note once, so its length is the total.
**Migration**: Count `data.ids` of `GET /api/v1/feed/notes/order`.

### Requirement: The counter's total follows created and deleted notes

**Reason**: The total is now the size of the visit's list, so a created note doesn't count.
**Migration**: See "The counter's total is the size of the list".

### Requirement: The counter starts a new round after every note was scrolled

**Reason**: Each note shows once per visit, so a visit can't have a second round.
**Migration**: The user presses "Start over" at the end of the feed.
