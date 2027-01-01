# Spec Delta

## ADDED Requirements

### Requirement: The order can be filtered

`GET /api/v1/feed/notes/order` SHALL accept the optional query params `q`, `tier` and `project`. It SHALL list only the signed-in user's notes that match all the given ones, in the same relative order as without filters. It SHALL reject any other query field with 400.

#### Scenario: Several filters

- **WHEN** a user has 20 notes that contain "react", 14 of them in no project, and calls `GET /api/v1/feed/notes/order?q=react&project=none`
- **THEN** the response status is 200 and `data.ids` holds those 14 ids

#### Scenario: Order of the matches

- **WHEN** the order without filters lists the notes X, Y and Z, in that order, and only X and Z match the filters
- **THEN** the filtered order lists X before Z

#### Scenario: Nothing matches

- **WHEN** none of the user's notes match the filters
- **THEN** the response status is 200 and `data.ids` is empty

#### Scenario: Another user's notes

- **WHEN** another user has notes that match the filters
- **THEN** `data.ids` holds none of them

#### Scenario: Unknown field

- **WHEN** a user calls `GET /api/v1/feed/notes/order?sort=asc`
- **THEN** the response status is 400 and the message contains `"property sort should not exist"`

### Requirement: The keyword matches every word

With `q`, the order SHALL list the notes whose text contains every word of it, the words being separated by spaces or line breaks. A word SHALL match in any place of the text, also inside a longer word, whatever the order of the words and regardless of case. Accents SHALL count, and `%`, `_` and `\` SHALL stand for themselves.

#### Scenario: Any order

- **WHEN** a user has the notes "React hooks: cache the visit" and "React compiler" and requests the order with `q=cache react`
- **THEN** `data.ids` holds only the first note

#### Scenario: Inside a longer word

- **WHEN** a note's text is "Preact signals"
- **THEN** `q=react` lists it

#### Scenario: Case

- **WHEN** one note's text holds "Łódź" and another's holds "Книги"
- **THEN** `q=ŁÓDŹ` lists the first and `q=книги` lists the second

#### Scenario: Accents

- **WHEN** a note's text holds "café" and not "cafe"
- **THEN** `q=café` lists it and `q=cafe` doesn't

#### Scenario: Special characters

- **WHEN** a user has the notes "Save 50% on hosting" and "Save 500 zł", and requests the order with `q=50%`, encoded in the URL as `q=50%25`
- **THEN** `data.ids` holds only the first note
- **AND** `_` and `\` in a keyword match only those characters

#### Scenario: Only the text

- **WHEN** a note is in the project "React best practices" and its own text doesn't contain "react"
- **THEN** `q=react` doesn't list it

### Requirement: The keyword is validated

`q` SHALL be trimmed, and SHALL be at most 100 characters long after that. A longer one, and one that holds a null character, SHALL get 400. A blank `q` SHALL filter nothing.

#### Scenario: Limit reached

- **WHEN** a user requests the order with a `q` of exactly 100 characters
- **THEN** the response status is 200

#### Scenario: Too long

- **WHEN** a user requests the order with a `q` of 101 characters
- **THEN** the response status is 400
- **AND** the message contains `"q must be shorter than or equal to 100 characters"`

#### Scenario: Null character

- **WHEN** a user calls `GET /api/v1/feed/notes/order?q=%00`
- **THEN** the response status is 400 and the message contains `"q must not contain null characters"`

#### Scenario: Blank keyword

- **WHEN** a user requests the order with `q=` or with a `q` of spaces only
- **THEN** the response status is 200 and `data.ids` holds all of the user's notes

### Requirement: The tier filter takes one or more tiers

`tier` SHALL hold one or more of S, A, B, C and D, separated by commas, and the order SHALL list the notes that have any of these tiers. An empty `tier` and an unknown tier SHALL get 400.

#### Scenario: One tier

- **WHEN** a user requests the order with `tier=S`
- **THEN** `data.ids` holds the user's S notes only

#### Scenario: Several tiers

- **WHEN** a user requests the order with `tier=S,A`
- **THEN** `data.ids` holds all of the user's S and A notes and no others

#### Scenario: Unknown tier

- **WHEN** a user requests the order with `tier=X`, `tier=S,X` or `tier=s`
- **THEN** the response status is 400
- **AND** the message contains `"each value in tier must be one of the following values: S, A, B, C, D"`

#### Scenario: Empty value

- **WHEN** a user requests the order with `tier=`
- **THEN** the response status is 400 and the message contains `"tier must contain at least 1 elements"`

### Requirement: The project filter takes one project or none

With `project=none`, the order SHALL list the notes that are in no project. With `project=<id>`, it SHALL list the notes that are in that project, whatever other projects they are in. An empty `project`, and one that holds a null character, SHALL get 400.

#### Scenario: Notes in no project

- **WHEN** 11 of a user's 25 notes are in at least one project and the user requests the order with `project=none`
- **THEN** `data.ids` holds the other 14 ids

#### Scenario: One project

- **WHEN** the owner of project `p1`, which has 9 notes, 2 of them also in another project, requests the order with `project=p1`
- **THEN** `data.ids` holds all 9 ids, each once

#### Scenario: Empty project

- **WHEN** the owner requests the order for a project without notes
- **THEN** the response status is 200 and `data.ids` is empty

#### Scenario: Invalid value

- **WHEN** a user requests the order with `project=`
- **THEN** the response status is 400 and the message contains `"project should not be empty"`
- **AND** with `project=%00` the message contains `"project must not contain null characters"`

### Requirement: The project filter checks access

An order filtered by a project that doesn't exist and one filtered by another user's project SHALL get the same response: 403 with message `"You don't have access to this project"`.

#### Scenario: Another user's or missing project

- **WHEN** a signed-in user requests the order with the id of a project that doesn't exist or is owned by someone else
- **THEN** the response status is 403 and the message is `"You don't have access to this project"`

### Requirement: The feed's filters live in its URL

The Feed page SHALL read its filters from the page's URL and write every change back to it: `q`, `tier` (separated by commas) and `project` (`none` or a project's id). They SHALL be combined with AND. A filter that is off SHALL have no param, and a blank `q` SHALL count as off.

#### Scenario: Setting filters

- **WHEN** the user searches for "react" and picks "No project" on `/feed`
- **THEN** the page's URL is `/feed?q=react&project=none`
- **AND** the order is requested with `q=react` and `project=none`

#### Scenario: Opening a filtered URL

- **WHEN** the user opens `/feed?q=react&tier=S,A`, from a bookmark or by reloading the page
- **THEN** the feed shows only the matching notes
- **AND** the search field holds "react", and S and A show as pressed

#### Scenario: Coming back from another page

- **WHEN** the user opens the Dashboard from `/feed?q=react` and presses the browser's Back button
- **THEN** the feed opens with "react" still on

#### Scenario: The sidebar's link

- **WHEN** the user clicks "Feed" in the sidebar while the feed is filtered
- **THEN** the unfiltered feed opens at `/feed`, and every control shows that its filter is off

#### Scenario: Blank keyword in the URL

- **WHEN** the user opens `/feed?q=`
- **THEN** the unfiltered feed shows

### Requirement: An invalid filter in the URL shows an error

When the page's URL holds an unknown tier, a keyword longer than 100 characters, or an empty `tier` or `project`, the feed SHALL show its error with "Clear filters", no "Try again" and no notes. It SHALL NOT ignore the invalid part.

#### Scenario: Unknown tier

- **WHEN** the user opens `/feed?q=react&tier=X`
- **THEN** the feed shows its error with "Clear filters" and no "Try again", and no note that matches "react"

#### Scenario: Too long keyword or empty value

- **WHEN** the user opens `/feed` with a `q` of 101 characters, `/feed?tier=` or `/feed?project=`
- **THEN** the feed shows its error with "Clear filters", no "Try again" and no notes

#### Scenario: Clearing

- **WHEN** the user presses "Clear filters" there
- **THEN** the URL is `/feed` and the unfiltered feed shows

### Requirement: A filter change starts a new visit

When a filter changes, the Feed page SHALL request an order with the new filters, go to the top, and show the loading state until the new list arrives. The text in the note input SHALL stay. A change that leaves the filters the same SHALL do nothing.

#### Scenario: Changing a filter

- **WHEN** the user has scrolled to `40/300` and presses the tier button S, and 14 notes are S
- **THEN** one order is requested with `tier=S`, and the feed shows the loading state at the top and then the first S notes
- **AND** the counter counts out of 14

#### Scenario: Back to earlier filters

- **WHEN** the user turns S on, off and on again
- **THEN** the order is requested after each change

#### Scenario: Text in the note input

- **WHEN** the user has typed "Call the bank" in the note input, without sending it, and changes a filter
- **THEN** the note input still holds "Call the bank"

#### Scenario: Nothing changed

- **WHEN** the keyword "react" is on, and the user adds a space at its end or presses Enter in the search field
- **THEN** no order is requested, and the cards and the scroll position stay

### Requirement: The latest filters win

When the filters change while an order is loading, the feed SHALL show only the list for the latest filters, whichever response arrives last.

#### Scenario: Quick changes

- **WHEN** the user presses S and then A, and the order for `tier=S` arrives after the order for `tier=S,A`
- **THEN** the feed shows the S and A notes

### Requirement: A filtered visit marks nothing as seen

While any filter is on, the Feed page SHALL send no mark request, whatever the filter matches. The unfiltered feed SHALL mark its notes as usual, also when the user only passes through it between two searches.

#### Scenario: Scrolling filtered notes

- **WHEN** the user scrolls through all 14 notes of `/feed?q=react&project=none`
- **THEN** no mark request is sent, and the next unfiltered feed ranks those notes as if they had not been shown

#### Scenario: All five tiers

- **WHEN** the user turns on all five tiers, so that every note matches
- **THEN** no mark request is sent

#### Scenario: Filters cleared

- **WHEN** the user clears the filters and the first 10 notes of the unfiltered feed arrive
- **THEN** one mark request is sent with those 10 ids

#### Scenario: Between two searches

- **WHEN** the user empties the search field, the unfiltered feed's first notes arrive, and the user then types another keyword
- **THEN** those first notes are marked as seen, and the notes of the second search aren't

### Requirement: Filter changes add no browser history

A filter change SHALL replace the page's current history entry.

#### Scenario: Back after filtering

- **WHEN** the user opens the feed from the Projects page, changes filters five times and presses the browser's Back button
- **THEN** the Projects page opens

### Requirement: A filter column shows where it fits

When the page's area, without the sidebar, is at least 900 px wide, the Feed page SHALL show the filters in a 300 px wide column to the right of the 600 px wide feed, and no filter button. The column SHALL stay in view while the feed scrolls. Switching between the column and the button SHALL NOT start a new visit.

#### Scenario: Desktop

- **WHEN** the feed is open on a 1280 px wide screen with the sidebar open
- **THEN** the filter column shows to the right of the feed, and the title row has no filter button

#### Scenario: Scrolling

- **WHEN** the user scrolls the feed down
- **THEN** the column stays where it is on the screen

#### Scenario: A low window

- **WHEN** the column is taller than the window
- **THEN** the user can scroll the column to its last control

#### Scenario: Collapsing the sidebar

- **WHEN** the feed is open on an 1100 px wide screen with the 256 px wide sidebar open, and the user collapses the sidebar
- **THEN** the filter button gives way to the column
- **AND** the cards, the open text editors and the filters stay, and no order is requested

### Requirement: Elsewhere a button opens the filters in a sheet

Where the column doesn't fit, the "Feed" title row SHALL have a button labeled "Search and filters", with a sliders icon, at its right end. It SHALL open the filters in a sheet: at the right side of the window on screens at least 768 px wide, and on narrower ones from the bottom, nearly as tall as the screen.

#### Scenario: Tablet

- **WHEN** the user presses the button on an 800 px wide screen
- **THEN** the sheet opens at the right side of the window, and its search field has focus

#### Scenario: Phone

- **WHEN** the user taps the button on a 375 px wide screen
- **THEN** the sheet opens from the bottom
- **AND** the search field has no focus and the keyboard stays closed until the user taps the field

#### Scenario: Changing a filter in the sheet

- **WHEN** the user changes a filter in the sheet
- **THEN** it applies to the feed behind the sheet as it would from the column, and the sheet stays open

### Requirement: The filter button shows how many filters are on

The filter button SHALL have a badge with the number of filters that are on. The keyword, the tiers and the project SHALL each count as one, whatever number of tiers is picked. With no filter on, there SHALL be no badge.

#### Scenario: Three filters

- **WHEN** a keyword, the tiers S and A, and "No project" are on
- **THEN** the badge shows 3

#### Scenario: No filters

- **WHEN** no filter is on
- **THEN** the button shows without a badge

#### Scenario: Screen reader

- **WHEN** a screen reader reaches the button with three filters on
- **THEN** it announces a button named "Search and filters, 3 on"

### Requirement: The column and the sheet hold the same controls

The column and the sheet SHALL both show, from top to bottom, the search field, the tier buttons and the project control, and under them the line "Filtered views don't mark notes as seen", whether a filter is on or not. Neither SHALL show a title, and both SHALL be named "Search and filters" for screen readers.

#### Scenario: Column

- **WHEN** the feed is open without filters on a 1280 px wide screen
- **THEN** the column shows the three controls and the line, and no "Search and filters" title

#### Scenario: Screen reader

- **WHEN** a screen reader reaches the column or opens the sheet
- **THEN** it announces "Search and filters"

### Requirement: The search field applies after a pause

The search field, labeled "Search notes", SHALL accept at most 100 characters. Its keyword SHALL apply 400 ms after the last change, or at once on Enter. The field SHALL keep its focus and the typed text while the feed loads. It SHALL have no button that clears it.

#### Scenario: Typing

- **WHEN** the user types "react" with less than 400 ms between the letters
- **THEN** one order is requested, 400 ms after the last letter, with `q=react`

#### Scenario: Enter

- **WHEN** the user types "react" and presses Enter within 400 ms
- **THEN** the order is requested at once, and not again when the 400 ms have passed

#### Scenario: Typing on

- **WHEN** the order for "react" loads and the user goes on typing " hooks"
- **THEN** the focus never leaves the field, no typed letter is lost, and the order for "react hooks" is requested after the next pause

#### Scenario: Emptying the field

- **WHEN** the user deletes the whole keyword and it was the only filter
- **THEN** 400 ms later the unfiltered feed loads

#### Scenario: Another filter within the pause

- **WHEN** the user types "react" and presses the tier button S within 400 ms
- **THEN** once the pause is over, both "react" and S are on

#### Scenario: Limit reached

- **WHEN** the field holds 100 characters and the user types another one
- **THEN** the character isn't added

### Requirement: Tier buttons turn tiers on and off

The tier control SHALL be five buttons, S, A, B, C and D from left to right. Pressing one SHALL turn that tier on or off at once and leave the others as they are. With none on, the tier SHALL NOT filter.

#### Scenario: Two tiers

- **WHEN** the user presses S and then A
- **THEN** both show as pressed, and the feed lists the S and A notes

#### Scenario: Turning the last tier off

- **WHEN** only S is on and the user presses it
- **THEN** no tier button shows as pressed, and the feed lists notes of every tier

#### Scenario: Assistive technology

- **WHEN** a screen reader reaches the S button while S is on
- **THEN** it announces a button for tier S that is pressed

### Requirement: The project control expands in place

The project control SHALL show the current choice. Pressing it SHALL expand, in place, a search field and a list about 6 rows tall with its own scroll: "Any project", "No project", then all of the user's projects, newest first. Picking a row SHALL apply it at once and close the list. A name too long for its row SHALL be cut with an ellipsis.

#### Scenario: Picking a project

- **WHEN** the user presses "Any project" and picks "Home lab" in the list
- **THEN** the list closes, the control shows "Home lab", and the feed lists the notes in that project

#### Scenario: Turning the filter off

- **WHEN** the user picks "Any project" in the list
- **THEN** the project no longer filters, and the URL has no `project`

#### Scenario: Many projects

- **WHEN** a user with 40 projects opens the list
- **THEN** it is about 6 rows tall and scrolls by itself, and the line "Filtered views don't mark notes as seen" still shows below it

#### Scenario: Closing without a choice

- **WHEN** the user opens the list and presses the control again
- **THEN** the list closes, the choice stays, and no order is requested

#### Scenario: No projects

- **WHEN** a user without projects opens the list
- **THEN** it holds only "Any project" and "No project"

### Requirement: The project list can be searched

Typing in the project list's search field SHALL show only the projects whose name contains the typed text, trimmed and regardless of case. "Any project" and "No project" SHALL stay at the top. Closing the list SHALL clear the field.

#### Scenario: Searching

- **WHEN** the user has "React best practices", "Home lab" and "Web performance" and types "REACT"
- **THEN** the list shows "Any project", "No project" and "React best practices"

#### Scenario: Opening it again

- **WHEN** the user types in the field, closes the list and opens it again
- **THEN** the field is empty and every project shows

### Requirement: The project list loads each time it opens

Opening the project list SHALL request the user's projects. When that fails, the list SHALL show an error with a "Try again" button that requests them again, and the current filters SHALL stay on.

#### Scenario: A new project

- **WHEN** the user creates "Rust ownership" from a card's project picker and then opens the project list
- **THEN** "Rust ownership" shows first among the projects

#### Scenario: Loading fails

- **WHEN** the projects fail to load
- **THEN** the list shows an error with "Try again", and the feed keeps its cards

### Requirement: The project control names a missing project

When the feed is filtered by a project that isn't one of the user's, the project control SHALL show "Project not found" as the current choice.

#### Scenario: Deleted project

- **WHEN** the user opens `/feed?project=<id>` with the id of a deleted project
- **THEN** the control shows "Project not found", and the user can open the list and pick another project

### Requirement: Clear filters turns every filter off

While a filter is on, the column and the sheet SHALL show a "Clear filters" button. Pressing it, there or in the feed, SHALL at once turn off every filter, empty the controls, drop a keyword that is still waiting to apply, and open the unfiltered feed. With no filter on, the column and the sheet SHALL NOT show it.

#### Scenario: Clearing

- **WHEN** a keyword, two tiers and a project are on and the user presses "Clear filters"
- **THEN** one order is requested, without filters, and the URL is `/feed`
- **AND** the search field is empty, no tier is pressed, the project control shows "Any project", and the button is gone

#### Scenario: Keyword still waiting

- **WHEN** S is on, and the user types "react" and presses "Clear filters" within 400 ms
- **THEN** the search field is empty, and "react" is never applied

#### Scenario: In the sheet

- **WHEN** the user presses "Clear filters" in the sheet
- **THEN** the sheet stays open

### Requirement: The column shows the number of matches

While a filter is on and its order has loaded, the column SHALL show the number of notes in the visit's order: "14 notes match", "1 note matches" or "0 notes match". It SHALL show no number without filters, while the order loads, or when it fails.

#### Scenario: Matches

- **WHEN** 14 notes match the filters
- **THEN** the column shows "14 notes match", and the counter's total is 14

#### Scenario: No filters

- **WHEN** no filter is on
- **THEN** the column shows no number of matches

#### Scenario: Deleting a match

- **WHEN** the column shows "14 notes match" and the user deletes one of these notes
- **THEN** it still shows "14 notes match" until the next visit

### Requirement: The sheet's Show button only closes it

The sheet SHALL have a button that shows the number of notes in the visit's order: "Show 4 notes", "Show 1 note" or "Show 0 notes". While the order loads, and when it fails, it SHALL say "Show notes". Pressing it SHALL only close the sheet. Closing the sheet in any way SHALL keep the filters.

#### Scenario: Showing the matches

- **WHEN** 4 notes match and the user presses "Show 4 notes"
- **THEN** the sheet closes, the feed shows those notes, and no order is requested

#### Scenario: No filters

- **WHEN** a user with 300 notes opens the sheet with no filter on
- **THEN** the button says "Show 300 notes"

#### Scenario: Closing during the pause

- **WHEN** the user types "react" and closes the sheet within 400 ms
- **THEN** "react" still applies

### Requirement: Nothing matches

When a filter is on and its order is empty, the feed SHALL show "No notes match" and a "Clear filters" button, and no "Start over" button.

#### Scenario: No match

- **WHEN** the user searches for "kubernetes" and no note contains it
- **THEN** the feed shows "No notes match" and "Clear filters", and not "No notes yet"
- **AND** pressing "Clear filters" shows the unfiltered feed

#### Scenario: A user without notes

- **WHEN** a user with no notes opens `/feed?tier=S`
- **THEN** the feed shows "No notes match" and "Clear filters"

### Requirement: A missing project shows a message in the feed

When the API answers 403 for the order's project, the feed SHALL show "Project not found" and a "Clear filters" button in place of the notes, and no retry button. The note input and the filter controls SHALL stay.

#### Scenario: Deleted or foreign project

- **WHEN** the user opens `/feed?project=<id>` with the id of a deleted project or of another user's project
- **THEN** the feed shows "Project not found" and "Clear filters", and no counter

#### Scenario: Clearing

- **WHEN** the user presses "Clear filters" there
- **THEN** the unfiltered feed shows

## MODIFIED Requirements

### Requirement: The feed header shows a scroll counter

The Feed page SHALL show the counter as `<scrolled>/<total>`, with no spaces and no other words, at the right end of the "Feed" title row in the sticky header, on every screen width. Where the row has the filter button, the counter SHALL come right before it. Showing the counter or the button SHALL NOT change the header's height. The count text SHALL change without animation and SHALL NOT be announced by a live region.

#### Scenario: Phone

- **WHEN** the feed is open on a 375 px wide screen, with 12 notes scrolled out of 300
- **THEN** the "Feed" title row shows `12/300` and then the filter button at its right end
- **AND** the note input below it is where it is without a counter or a button

#### Scenario: Desktop

- **WHEN** the feed is open on a 1280 px wide screen, with 12 notes scrolled out of 300
- **THEN** the title row of the feed column shows `12/300` at its right end

#### Scenario: Screen reader

- **WHEN** a screen reader reaches the counter showing `12/300`
- **THEN** it reads the text `12/300`
- **AND** scrolling more cards into view announces nothing

### Requirement: The counter starts over when the feed restarts

The counter SHALL keep its numbers only for the current visit. Starting over, changing a filter, reloading, or leaving the Feed page and coming back SHALL start it again from the notes of a new list.

#### Scenario: Reload

- **WHEN** the counter shows `40/300` and the user reloads the page
- **THEN** once the first notes load, the scrolled count follows the scroll position over their cards

#### Scenario: Visiting the dashboard

- **WHEN** the counter shows `40/300`, the user opens the Dashboard and then goes back to the Feed
- **THEN** a new order is requested, and once its first notes load, the counter counts from their cards at the top

#### Scenario: Starting over

- **WHEN** the counter shows `300/300`, the user has created 1 note in the visit, and presses "Start over"
- **THEN** once the first notes of the new list load, the counter counts from their cards out of 301

#### Scenario: Changing a filter

- **WHEN** the counter shows `40/300` and the user turns on a filter that 14 notes match
- **THEN** once the first of them load, the counter counts from their cards at the top, out of 14

### Requirement: The counter shows only while notes are loaded

The counter, its bar included, SHALL be hidden while the first feed page loads, when the order or the first page fails, when the user has no notes, and when no note matches the filters. Otherwise it SHALL be shown, including while a next page loads, after a next page fails, and at the end of the feed.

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

#### Scenario: No note matches

- **WHEN** a filter is on and the feed shows "No notes match"
- **THEN** no counter shows

### Requirement: The feed order is a list of ids

`GET /api/v1/feed/notes/order` SHALL respond 200 with message `"Get feed order successful"` and `data.ids`: the ids of the signed-in user's notes, in rotation order. Without filters, it SHALL list all of them. It SHALL NOT change any note.

#### Scenario: All own notes are listed

- **WHEN** a user who owns 25 notes requests the order without filters, and another user owns 50 notes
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

### Requirement: A visit keeps one order

The Feed page SHALL request the order once when it opens and keep it until the user starts over, changes a filter or leaves the page. It SHALL show each listed note at most once, in that order.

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
- **THEN** the note doesn't show in the current visit, and shows in the next list whose filters it matches

#### Scenario: First note in an empty feed

- **WHEN** a user with no notes creates one on the Feed page
- **THEN** the empty state stays until the next visit, for example after the page is reloaded or opened again

#### Scenario: Project ticked during a visit

- **WHEN** the user ticks or unticks a project on a note's card
- **THEN** the card shows the change once it's saved and keeps its place in the current visit
- **AND** the change doesn't affect where the next list ranks the note

#### Scenario: A note stops matching

- **WHEN** the feed is filtered by "No project" and the user ticks a project on a card, or it is filtered by tier S and the user moves a card to A
- **THEN** the card shows the change and keeps its place in the current visit
- **AND** the note isn't in the next list with the same filters

### Requirement: A failed load waits for the user

When the order or notes fail to load, the Feed page SHALL show an error with a retry button and SHALL NOT retry until it is pressed. When the order fails while a filter is on, a "Clear filters" button SHALL show next to the retry button. There are two exceptions without a retry button: an invalid filter in the URL, whose error has only "Clear filters", and a missing project, which has its own message.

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

#### Scenario: Filtered order fails

- **WHEN** a filter is on and the order request fails with a network error
- **THEN** the feed shows its error with "Try again" and "Clear filters"
- **AND** pressing "Try again" requests the order again with the same filters, and pressing "Clear filters" loads the unfiltered feed

### Requirement: Loaded notes are marked after they arrive

In a visit without filters, the Feed page SHALL send one mark request for each part of the list, with its ids, after its notes arrive for the first time. Loading a part again after a deleted note or a project change SHALL send none. If marking fails, it SHALL show no error and SHALL NOT send those marks again, apart from the one repeat after a session refresh that every request gets.

#### Scenario: Page arrives

- **WHEN** 10 notes arrive and no filter is on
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

After the last listed note, the feed SHALL show "That's all for now" and a "Start over" button. Pressing it SHALL request a new order with the same filters at once, show the loading state, and then show the new list from the top.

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

#### Scenario: Starting over with filters

- **WHEN** the user reaches the end of `/feed?tier=S` and presses "Start over"
- **THEN** a new order is requested with `tier=S`, and the URL and the controls stay the same

#### Scenario: Every match deleted

- **WHEN** a filter is on and the user deletes every matching note
- **THEN** "That's all for now" and "Start over" show, and pressing it shows "No notes match"

### Requirement: Only Save and Cancel close the editor

An open editor SHALL stay open, with its draft, until the user saves or cancels it. Several cards SHALL be able to be in edit mode at once, each with its own draft. A draft SHALL last only while its card is shown: leaving the Feed page, pressing "Start over" or changing a filter SHALL drop it without asking.

#### Scenario: Clicking elsewhere

- **WHEN** a card is in edit mode and the user clicks outside it, scrolls, or creates a note
- **THEN** the editor stays open with the draft

#### Scenario: Two editors

- **WHEN** the user opens the editor on two cards and types in both
- **THEN** both stay open, each with its own draft

#### Scenario: Starting over

- **WHEN** a card is in edit mode and the user presses "Start over"
- **THEN** the draft is dropped, and when the note shows in the new list, its card shows the saved text with no editor

#### Scenario: Changing a filter

- **WHEN** a card is in edit mode and the user changes a filter
- **THEN** the draft is dropped with no confirmation, and if the note is in the new list, its card shows the saved text with no editor

### Requirement: Notes in projects stay in the feed

The feed SHALL list notes that are in projects like any other note, whatever number of projects they are in. Only a project filter SHALL leave notes out because of their projects.

#### Scenario: Note in a project

- **WHEN** a user puts one of their 25 notes in a project and requests the order without filters
- **THEN** `data.ids` still holds all 25 ids

### Requirement: The feed's note input never adds a project

A note created from the Feed page's input SHALL be in no project, also when the feed is filtered by one.

#### Scenario: Creating a note in the feed

- **WHEN** a user with projects creates a note on the Feed page
- **THEN** the request carries no `projectId`, and the note is in no project

#### Scenario: Creating a note in a feed filtered by a project

- **WHEN** the feed is filtered by "Home lab" and the user creates a note
- **THEN** the request carries no `projectId`, the note is in no project, and it doesn't show in the current visit
