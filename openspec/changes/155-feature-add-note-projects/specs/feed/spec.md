# Spec Delta

## ADDED Requirements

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

## RENAMED Requirements

- FROM: `### Requirement: A saved edit is written into the loaded feed`
- TO: `### Requirement: A saved edit stays on its card`

## MODIFIED Requirements

### Requirement: A tier change never refetches the feed

Saving a tier SHALL NOT refetch or invalidate the feed. The card SHALL keep showing the saved tier for the rest of the visit.

#### Scenario: Note shown again

- **WHEN** the user sets tier A on a note and it is saved while the next notes are loading
- **THEN** the card still shows tier A after they arrive
- **AND** no order or note request was made because of the tier change

### Requirement: A saved edit stays on its card

The card SHALL keep showing the saved text for the rest of the visit. Saving a text SHALL NOT change the card's tier.

#### Scenario: Note shown again

- **WHEN** the user saves a new text on a note and it is saved while the next notes are loading
- **THEN** the card still shows the new text after they arrive
- **AND** no order or note request was made because of the edit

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

### Requirement: The scrolled count follows the scroll position

The scrolled count SHALL be the number of loaded notes times the share of the cards' total height that lies above the bottom of the feed's scroll area, rounded to the nearest whole number. A note deleted during the visit SHALL still count as loaded, so it keeps its place in the count. With cards of equal height, a card counts once its upper half is above that bottom. It SHALL be computed in real time as the user scrolls in either direction, and when cards are added, removed or change height. Loaded cards below the scroll area SHALL NOT count.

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
