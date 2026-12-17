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

### Requirement: A saved project change is written into the loaded feed

A saved project change SHALL be written into the already loaded feed, so a card that renders the note again in the same visit shows its current chips. Writing it SHALL NOT change the note's text or tier.

#### Scenario: Note shown again

- **WHEN** the user ticks a project on a note and its card renders again in the same visit
- **THEN** that card shows the project's chip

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
- **THEN** the card shows the change and keeps its place in the current visit
- **AND** the change doesn't affect where the next list ranks the note

### Requirement: The counter never requests the feed

Counting scrolled notes, creating a note, editing a note, changing a note's projects and deleting a note SHALL NOT by themselves request, refetch or invalidate the feed. Notes SHALL be requested only because the end of the cards is on screen or the user pressed a retry button.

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
- **THEN** the counter's total is still 300
- **AND** no order or note request is made because of the change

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
