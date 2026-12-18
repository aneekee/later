# feed Specification

## Purpose

Serves a user's own notes as one ranked list per visit, stalest first adjusted by each note's tier, and lets the user re-tier a note straight from its feed card.

## Requirements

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

### Requirement: The feed card shows a tier slider

Each feed card SHALL show, in its footer, a stepped slider with one stop per tier: D, C, B, A, S from left to right, each labeled. The note's current tier SHALL be marked by the thumb and a bold label. The track SHALL fill from D up to the thumb in the current tier's color: D purple, C blue, B green, A yellow, S orange. The upvote and downvote buttons and the numeric rating SHALL NOT be shown.

#### Scenario: Card for a B note

- **WHEN** the feed shows a note with tier B
- **THEN** its card footer shows a slider with stops labeled D C B A S, left to right
- **AND** the thumb sits on the B stop, the B label is bold and the filled track is green
- **AND** no upvote, downvote or rating number is shown

#### Scenario: Card for an S note

- **WHEN** the feed shows a note with tier S
- **THEN** the thumb sits on the rightmost stop, the whole track is filled orange and has a soft glow

#### Scenario: Card for a new note

- **WHEN** the feed shows a note the user just created
- **THEN** the thumb sits on the leftmost stop, D

### Requirement: The tier can be changed from the card by pointer and keyboard

The slider SHALL snap only to tier stops. Clicking or tapping a stop, or dragging the thumb, SHALL move the note to that tier. When the thumb has keyboard focus, the arrow keys SHALL move it one tier and Home/End to D/S. The card SHALL show the new tier at once.

#### Scenario: Tap a stop

- **WHEN** the user taps the A stop on a D note's card
- **THEN** the thumb jumps to A and the filled track turns yellow immediately

#### Scenario: Keyboard

- **WHEN** the slider thumb has focus on a C note and the user presses Right Arrow
- **THEN** the thumb moves to B
- **AND** pressing End moves it to S, and pressing Home moves it to D

#### Scenario: Assistive technology

- **WHEN** a screen reader focuses the slider on an A note
- **THEN** it announces a slider whose current value is "A"

### Requirement: Tier changes are saved once, after a pause

The web app SHALL save a tier change optimistically with one `PUT /api/v1/notes/:noteId/tier` carrying the latest tier, sent 600 ms after the last change. A change by dragging SHALL count only when the thumb is released: holding the thumb on a stop SHALL NOT save it. Changes within that pause SHALL be merged into that one request, requests for a note SHALL NOT overlap, and no request SHALL be sent when the latest tier equals the last saved one.

#### Scenario: Quick consecutive changes

- **WHEN** the user moves a D note to C, then B, then A within 600 ms
- **THEN** exactly one request is sent, 600 ms after the last change, with `{ "tier": "A" }`

#### Scenario: Holding the thumb mid-drag

- **WHEN** the user drags a D note's thumb to B and holds it there for more than 600 ms before releasing it on A
- **THEN** no request is sent while the thumb is held
- **AND** exactly one request is sent, 600 ms after the release, with `{ "tier": "A" }`

#### Scenario: Back to the saved tier

- **WHEN** the user moves a B note to A and back to B within 600 ms
- **THEN** no request is sent

#### Scenario: Leaving the page with a pending change

- **WHEN** the user changes a tier and the card unmounts before 600 ms have passed
- **THEN** the pending change is still sent

### Requirement: A failed tier save reverts

When the tier request fails, the card SHALL go back to the last saved tier and show an error toast with the server's message, or `"Error of setting a note tier"` when there is none.

#### Scenario: Server rejects the change

- **WHEN** the user moves a C note to S and the request fails with 403 `"You don't have access to this note"`
- **THEN** the thumb returns to C
- **AND** an error toast shows `"You don't have access to this note"`

#### Scenario: Network failure

- **WHEN** the user moves a C note to S and the request fails without a server message
- **THEN** the thumb returns to C
- **AND** an error toast shows `"Error of setting a note tier"`

### Requirement: Deleting a note drops its pending tier change

Confirming a note's deletion SHALL cancel its pending tier change and ignore the result of an in-flight one.

#### Scenario: Delete right after a change

- **WHEN** the user moves a note to S and confirms its deletion within 600 ms
- **THEN** no tier request is sent for that note
- **AND** no tier error toast is shown

### Requirement: A tier change never refetches the feed

Saving a tier SHALL NOT refetch or invalidate the feed. The card SHALL keep showing the saved tier for the rest of the visit.

#### Scenario: Note shown again

- **WHEN** the user sets tier A on a note and it is saved while the next notes are loading
- **THEN** the card still shows tier A after they arrive
- **AND** no order or note request was made because of the tier change

### Requirement: The feed header shows a scroll counter

The Feed page SHALL show the counter as `<scrolled>/<total>`, with no spaces and no other words, at the right end of the "Feed" title row in the sticky header, on every screen width. Showing the counter SHALL NOT change the header's height. The count text SHALL change without animation and SHALL NOT be announced by a live region.

#### Scenario: Phone

- **WHEN** the feed is open on a 375 px wide screen, with 12 notes scrolled out of 300
- **THEN** the "Feed" title row shows `12/300` at its right end
- **AND** the note input below it is where it was before this change

#### Scenario: Desktop

- **WHEN** the feed is open on a 1280 px wide screen, with 12 notes scrolled out of 300
- **THEN** the title row of the feed column shows `12/300` at its right end

#### Scenario: Screen reader

- **WHEN** a screen reader reaches the counter showing `12/300`
- **THEN** it reads the text `12/300`
- **AND** scrolling more cards into view announces nothing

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

The scrolled count SHALL be the number of loaded notes times the share of the cards' total height that lies above the bottom of the feed's scroll area, rounded to the nearest whole number. A note deleted during the visit SHALL still count as loaded, so it keeps its place in the count. It SHALL be computed in real time as the user scrolls in either direction, and when cards are added, removed or change height. Loaded cards below the scroll area SHALL NOT count.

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

### Requirement: The counter shows only while notes are loaded

The counter, its bar included, SHALL be hidden while the first feed page loads, when the first page fails, and when the user has no notes. Otherwise it SHALL be shown, including while a next page loads, after a next page fails, and at the end of the feed.

#### Scenario: Loading

- **WHEN** the Feed page opens and the first page hasn't loaded yet
- **THEN** the title row shows "Feed" and no counter or bar

#### Scenario: First page fails

- **WHEN** the first feed page fails and the feed shows its error
- **THEN** no counter shows

#### Scenario: No notes

- **WHEN** a user with no notes opens the Feed page and sees the empty state
- **THEN** no counter shows

#### Scenario: Next page fails

- **WHEN** the counter shows `20/300` and the next page fails
- **THEN** the counter still shows `20/300`

### Requirement: The counter never requests the feed

Counting scrolled notes, creating a note, changing a note's tier and editing a note SHALL NOT by themselves request the order or notes. Deleting a note and changing its projects SHALL NOT request the order, and SHALL request again only the part of the list that the note loaded with, up to 10 notes.

#### Scenario: Creating a note in a short feed

- **WHEN** a user with 8 notes, at the end of the feed with `8/8`, creates a note
- **THEN** the counter still shows `8/8`
- **AND** no order or note request is made because of the create

#### Scenario: Editing a note

- **WHEN** the counter shows `12/300` and the user saves a new text for a note
- **THEN** the counter's total is still 300
- **AND** no order or note request is made because of the edit

#### Scenario: Changing a note's projects

- **WHEN** the counter shows `12/300` and the user ticks a project on a note, or creates one from its card
- **THEN** the counter still shows `12/300`
- **AND** no order request is made because of the change, and one note request for each saved change at most

#### Scenario: Deleting a note

- **WHEN** 100 notes are loaded and the user deletes one of them
- **THEN** one request deletes the note and one request loads the rest of its 10 again

#### Scenario: Scrolling

- **WHEN** the user scrolls cards that are already loaded into view
- **THEN** the counter changes and no request is made for it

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

#### Scenario: Note edited during a visit

- **WHEN** the user saves a new text for a note
- **THEN** its card shows the new text and keeps its place in the current visit
- **AND** the edit doesn't change where the next list ranks the note

#### Scenario: Note created during a visit

- **WHEN** the user creates a note while the feed is open
- **THEN** the note doesn't show in the current visit, and shows in the next list

#### Scenario: First note in an empty feed

- **WHEN** a user with no notes creates one on the Feed page
- **THEN** the empty state stays until the page is reloaded or opened again

#### Scenario: Project ticked during a visit

- **WHEN** the user ticks or unticks a project on a note's card
- **THEN** the card shows the change once it's saved and keeps its place in the current visit
- **AND** the change doesn't affect where the next list ranks the note

### Requirement: Notes load 10 at a time while the end is visible

The Feed page SHALL load the next 10 listed notes, or as many as remain, whenever the end of the loaded cards is on screen. It SHALL send one such request at a time, load each part of the list once, and stop at the end of the list. The only exception is a deleted note or a saved project change, which loads that note's part again.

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

The Feed page SHALL send one mark request for each part of the list, with its ids, after its notes arrive for the first time. Loading a part again after a deleted note or a project change SHALL send none. If marking fails, it SHALL show no error and SHALL NOT send those marks again, apart from the one repeat after a session refresh that every request gets.

#### Scenario: Page arrives

- **WHEN** 10 notes arrive
- **THEN** one `POST /api/v1/feed/notes/seen` is sent with those 10 ids

#### Scenario: Part loaded again

- **WHEN** the user deletes a loaded note, and the rest of its 10 notes load again
- **THEN** no mark request is sent

#### Scenario: Page response is lost

- **WHEN** a note request fails
- **THEN** no mark request is sent for its notes

#### Scenario: Marking fails

- **WHEN** a mark request fails with 500
- **THEN** no error shows, scrolling still loads notes, and that mark request isn't sent again

### Requirement: The end of the feed offers to start over

After the last listed note, the feed SHALL show "That's all for now" and a "Start over" button. Pressing it SHALL request a new order at once, show the loading state, and then show the new list from the top.

#### Scenario: Start over

- **WHEN** the user reaches the end and presses "Start over"
- **THEN** a new order is requested without waiting for pending mark requests
- **AND** the new list shows from its first note

#### Scenario: Short feed

- **WHEN** a user with 3 notes opens the feed
- **THEN** the button shows below the third card

#### Scenario: Every note deleted

- **WHEN** a user with 3 notes deletes all of them on the Feed page
- **THEN** "That's all for now" and "Start over" show, and pressing it shows the empty state

#### Scenario: Empty feed

- **WHEN** a user with no notes opens the feed
- **THEN** no "Start over" button shows

#### Scenario: Starting over fails

- **WHEN** the new order fails to load
- **THEN** the feed shows its error with a retry button

### Requirement: The counter's total is the size of the list

The counter's total SHALL be the number of ids in the visit's order. Creating or deleting a note SHALL NOT change it. The next visit's order SHALL give the new total.

#### Scenario: Creating a note

- **WHEN** the counter shows `12/300` and the user creates a note
- **THEN** the counter still shows `12/300`

#### Scenario: Deleting a note scrolled out of view

- **WHEN** the counter shows `12/300` over cards of equal height, a note's card is completely above the visible part of the feed, and that note is deleted, with the cards on screen staying where they are
- **THEN** the counter still shows `12/300`

#### Scenario: Deleting a note on screen

- **WHEN** the counter shows `12/300` over cards of equal height, more cards are loaded below the scroll area, and the user deletes a note whose card is on screen, so the cards below it move up into its place
- **THEN** the total is still 300 and the scrolled count changes by at most 1

#### Scenario: Deleting a note that never counted

- **WHEN** the counter shows `12/300` over cards of equal height and the user deletes a loaded note whose card is below the bottom of the scroll area
- **THEN** the total is still 300 and the scrolled count changes by at most 1

#### Scenario: The next visit's total

- **WHEN** the counter shows `12/300`, the user deletes a note and opens the feed again
- **THEN** the counter's total is 299

#### Scenario: Deleting a note at the end

- **WHEN** a user with 25 notes is at the end of the feed with `25/25` and deletes a note
- **THEN** the counter still shows `25/25` with a full bar

#### Scenario: Every note scrolled

- **WHEN** a user with 300 notes scrolls to the end
- **THEN** the counter shows `300/300` with a full bar

### Requirement: The feed card has an edit button

Each feed card SHALL show, in its footer before the project picker and delete buttons, a pencil button labeled "Edit note", on every screen width. It SHALL be the only way to open the card's editor: clicking, double-clicking or tapping the text SHALL NOT open it.

#### Scenario: Phone

- **WHEN** the feed is open on a 375 px wide screen
- **THEN** every card's footer shows the pencil, "Projects" and delete buttons, in that order

#### Scenario: Desktop

- **WHEN** the feed is open on a 1280 px wide screen
- **THEN** every card's footer shows the pencil, "Projects" and delete buttons, in that order

#### Scenario: Double-clicking the text

- **WHEN** the user double-clicks a word in a card's text
- **THEN** the word is selected and no editor opens

#### Scenario: A link in the text

- **WHEN** the user clicks a link in a card's text
- **THEN** the link opens in a new tab and no editor opens

#### Scenario: Assistive technology

- **WHEN** a screen reader reaches the pencil button
- **THEN** it announces a button named "Edit note"

### Requirement: The editor replaces the card's text

Pressing the pencil SHALL replace the card's text with an editor: a textarea labeled "Note text" holding the saved text, a `<length>/1000` counter, and Cancel and Save buttons. The textarea SHALL take focus with the cursor at the end, grow with its text, and accept at most 1000 characters. The rest of the card SHALL stay as it is.

#### Scenario: Opening the editor

- **WHEN** the user presses the pencil on a card whose text is 177 characters long
- **THEN** the text is replaced by a textarea holding that text, focused, with the cursor after its last character
- **AND** below it the counter shows `177/1000`, next to Cancel and Save
- **AND** the date, the tier slider and the footer buttons still show

#### Scenario: Typing

- **WHEN** the user types 3 characters into an editor whose counter shows `177/1000`
- **THEN** the counter shows `180/1000`

#### Scenario: Limit reached

- **WHEN** the editor holds 1000 characters and the user types another one
- **THEN** the character isn't added and the counter shows `1000/1000`

#### Scenario: A long text

- **WHEN** the user adds lines to the draft
- **THEN** the textarea grows to show every line, and the card grows with it

### Requirement: Only Save and Cancel close the editor

An open editor SHALL stay open, with its draft, until the user saves or cancels it. Several cards SHALL be able to be in edit mode at once, each with its own draft. A draft SHALL last only while its card is shown: leaving the Feed page or pressing "Start over" SHALL drop it.

#### Scenario: Clicking elsewhere

- **WHEN** a card is in edit mode and the user clicks outside it, scrolls, or creates a note
- **THEN** the editor stays open with the draft

#### Scenario: Two editors

- **WHEN** the user opens the editor on two cards and types in both
- **THEN** both stay open, each with its own draft

#### Scenario: Starting over

- **WHEN** a card is in edit mode and the user presses "Start over"
- **THEN** the draft is dropped, and when the note shows in the new list, its card shows the saved text with no editor

### Requirement: Cancel discards the draft

Pressing Cancel, pressing Esc in the textarea, or pressing the pencil again SHALL close the editor without asking, send no request, and show the saved text. Focus SHALL return to the pencil.

#### Scenario: Cancel button

- **WHEN** the user changes the text in the editor and presses Cancel
- **THEN** the editor closes, the card shows the saved text, and no request is sent
- **AND** no confirmation is asked

#### Scenario: Esc

- **WHEN** the user changes the text and presses Esc in the textarea
- **THEN** the editor closes, the card shows the saved text, and no request is sent

#### Scenario: Pencil again

- **WHEN** the editor is open and the user presses the pencil
- **THEN** the editor closes as with Cancel

#### Scenario: Focus after closing

- **WHEN** the user closes the editor with Cancel or Esc
- **THEN** the pencil button of that card has keyboard focus

### Requirement: Saving waits for the server

Pressing Save, or Enter in the textarea, SHALL send one `PATCH /api/v1/notes/:noteId` with the draft as typed. Shift+Enter SHALL add a line break. While the request runs, the textarea SHALL be read-only, Save SHALL show a spinner, and Save, Cancel and Esc SHALL do nothing. When it succeeds, the editor SHALL close and the card SHALL show the saved text.

#### Scenario: Save button

- **WHEN** the user changes the text to `"Call the bank about the mortgage"` and presses Save
- **THEN** one `PATCH /api/v1/notes/<id>` is sent with `{ "content": "Call the bank about the mortgage" }`
- **AND** once it responds 200, the editor closes and the card shows `"Call the bank about the mortgage"`

#### Scenario: Enter

- **WHEN** the user changes the text and presses Enter in the textarea
- **THEN** the draft is saved as with Save, and no line break is added

#### Scenario: Shift+Enter

- **WHEN** the user presses Shift+Enter in the textarea
- **THEN** a line break is added and nothing is sent

#### Scenario: While saving

- **WHEN** a save is running
- **THEN** typing doesn't change the draft and Save shows a spinner
- **AND** pressing Save, Enter, Cancel or Esc sends nothing more and keeps the editor open

#### Scenario: Links in the saved text

- **WHEN** the user saves a text that holds `https://example.com`
- **THEN** the card shows that address as a link

### Requirement: The end of a save keeps the user's focus and scroll

When a save succeeds, focus SHALL return to the card's pencil if it is still in the editor, and SHALL stay where it is if the user moved it to another field during the save. The end of a save, successful or not, SHALL NOT scroll the page.

#### Scenario: Focus after saving

- **WHEN** the user presses Enter in the textarea and the save succeeds
- **THEN** the pencil button of that card has keyboard focus

#### Scenario: Typing elsewhere during a save

- **WHEN** the user saves an edit, and before it responds opens another card's editor and types in it
- **THEN** once the save succeeds, the first editor closes and the focus stays in the other card's textarea
- **AND** the page doesn't scroll

#### Scenario: Scrolling away during a save

- **WHEN** the user presses Save and scrolls the card out of view before the save responds
- **THEN** once it succeeds, the page stays where the user scrolled it

### Requirement: The editor rejects a blank draft

Save SHALL be disabled, and Enter SHALL send nothing, while the draft is empty or holds only spaces and line breaks.

#### Scenario: Blank draft

- **WHEN** the user clears the textarea, or leaves only spaces in it
- **THEN** Save is disabled
- **AND** pressing Enter sends no request and keeps the editor open

### Requirement: Saving an unchanged text sends nothing

When the draft is exactly the saved text, Save and Enter SHALL close the editor and send no request.

#### Scenario: Nothing changed

- **WHEN** the user opens the editor and presses Save without changing the text
- **THEN** the editor closes and no request is sent

#### Scenario: Changed and changed back

- **WHEN** the user adds a word, deletes it again, and presses Enter
- **THEN** the editor closes and no request is sent

### Requirement: A failed save keeps the draft

When the save request fails, the editor SHALL stay open with the draft, the textarea SHALL become editable again, and an error toast SHALL show the server's message, or `"Note update failed"` when there is none.

#### Scenario: Server rejects the save

- **WHEN** the user saves an edit and the request fails with 403 `"You don't have access to this note"`
- **THEN** the editor stays open with the draft
- **AND** an error toast shows `"You don't have access to this note"`

#### Scenario: Network failure

- **WHEN** the user saves an edit and the request fails without a server message
- **THEN** the editor stays open with the draft
- **AND** an error toast shows `"Note update failed"`

#### Scenario: Saving again

- **WHEN** a save has failed and the user presses Save again
- **THEN** one new request is sent with the draft

### Requirement: The tier and delete work during an edit

While a card is in edit mode or saving, its tier slider and delete button SHALL work as they do outside edit mode, and SHALL NOT close the editor or change its draft.

#### Scenario: Changing the tier while editing

- **WHEN** a card is in edit mode and the user moves its tier from D to A
- **THEN** the tier is saved as any other tier change
- **AND** the editor stays open with the draft

#### Scenario: Changing the tier while saving

- **WHEN** the user moves a note's tier to A and saves an edit of its text before the tier is saved
- **THEN** both requests are sent
- **AND** once both succeed, the card shows tier A and the new text

#### Scenario: Deleting a card in edit mode

- **WHEN** a card is in edit mode and the user deletes the note
- **THEN** the delete dialog shows as usual, and confirming it removes the card

### Requirement: Deleting a note silences its in-flight save

Confirming a note's deletion SHALL ignore the result of a save of its text that is still running.

#### Scenario: Delete while saving

- **WHEN** the user saves an edit and confirms the note's deletion before the save responds, and the save then fails
- **THEN** no edit error toast is shown

### Requirement: A saved edit stays on its card

The card SHALL keep showing the saved text for the rest of the visit. Saving a text SHALL NOT change the card's tier.

#### Scenario: Note shown again

- **WHEN** the user saves a new text on a note and it is saved while the next notes are loading
- **THEN** the card still shows the new text after they arrive
- **AND** no order or note request was made because of the edit

### Requirement: Feed chips are plain labels

On the Feed page, a card's project chips SHALL NOT be links or buttons, so that a tap on one doesn't end the visit. Only the "+N" button that shows more chips on a phone SHALL react.

#### Scenario: Tapping a chip

- **WHEN** the user clicks or taps a project chip on a feed card
- **THEN** nothing happens, and the Feed page stays open with its visit

#### Scenario: Assistive technology

- **WHEN** a screen reader reaches a chip on a feed card
- **THEN** it reads the project's name as text, not as a link or a button

### Requirement: Notes in projects stay in the feed

The feed SHALL list notes that are in projects like any other note, whatever number of projects they are in.

#### Scenario: Note in a project

- **WHEN** a user puts one of their 25 notes in a project and requests the order
- **THEN** `data.ids` still holds all 25 ids

### Requirement: The feed's note input never adds a project

A note created from the Feed page's input SHALL be in no project.

#### Scenario: Creating a note in the feed

- **WHEN** a user with projects creates a note on the Feed page
- **THEN** the request carries no `projectId`, and the note is in no project

### Requirement: A saved project change shows on the note's card

After a project change of a note is saved, the Feed page SHALL request again only the part of the list that the note loaded with, up to 10 notes, whatever number of notes is loaded. The note's card SHALL then show its current chips. The request SHALL NOT change the order, any card's tier or text, or any note's last-seen time.

#### Scenario: Ticking in a long feed

- **WHEN** 100 notes are loaded and the user ticks a project on the 35th note
- **THEN** one request puts the note in the project and one request loads notes 31 to 40 again
- **AND** that card shows the project's chip, every card keeps its place, and no mark request is sent

#### Scenario: Together with a tier change and an edit

- **WHEN** the user changes a note's tier, saves an edit of its text and ticks a project before the first of them is saved
- **THEN** once all three are saved, the card shows the new tier, the new text and the chip
