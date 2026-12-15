# Spec Delta

## ADDED Requirements

### Requirement: The feed card has an edit button

Each feed card SHALL show, in its footer next to the delete button, a pencil button labeled "Edit note", on every screen width. It SHALL be the only way to open the card's editor: clicking, double-clicking or tapping the text SHALL NOT open it.

#### Scenario: Phone

- **WHEN** the feed is open on a 375 px wide screen
- **THEN** every card's footer shows the pencil button next to the delete button

#### Scenario: Desktop

- **WHEN** the feed is open on a 1280 px wide screen
- **THEN** every card's footer shows the pencil button next to the delete button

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

### Requirement: A saved edit is written into the loaded feed

The saved text SHALL be written into the already loaded feed, so a card that renders the note again in the same visit shows the saved text. Writing it SHALL NOT change the card's tier.

#### Scenario: Note shown again

- **WHEN** the user saves a new text on a note and its card renders again in the same visit
- **THEN** that card shows the new text
- **AND** no order or note request was made because of the edit

## MODIFIED Requirements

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

### Requirement: The counter never requests the feed

Counting scrolled notes, creating a note, editing a note and deleting a note SHALL NOT by themselves request, refetch or invalidate the feed. Notes SHALL be requested only because the end of the cards is on screen or the user pressed a retry button.

#### Scenario: Creating a note in a short feed

- **WHEN** a user with 8 notes, at the end of the feed with `8/8`, creates a note
- **THEN** the counter still shows `8/8`
- **AND** no order or note request is made because of the create

#### Scenario: Editing a note

- **WHEN** the counter shows `12/300` and the user saves a new text for a note
- **THEN** the counter's total is still 300
- **AND** no order or note request is made because of the edit

#### Scenario: Scrolling

- **WHEN** the user scrolls cards that are already loaded into view
- **THEN** the counter changes and no request is made for it
