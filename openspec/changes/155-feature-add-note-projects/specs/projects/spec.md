# Spec Delta

## Purpose

Lets a user gather notes into projects, named groups for one topic of deep work, and read and work through each project's notes on a page of its own.

## ADDED Requirements

### Requirement: A user can create a project

`POST /api/v1/projects` with `{ "name": <text> }` SHALL create a project for the signed-in user, with the name trimmed, and SHALL respond 201 with message `"Create project successful"` and `data`: `{ id, name, createdAt, noteCount }`.

#### Scenario: Creating a project

- **WHEN** a signed-in user calls `POST /api/v1/projects` with `{ "name": "  React best practices " }`
- **THEN** the response status is 201 and the message is `"Create project successful"`
- **AND** `data.name` is `"React best practices"` and `data.noteCount` is 0

### Requirement: Project names are validated

A project's name SHALL be 1 to 100 characters long after trimming. Creating or renaming a project SHALL reject with 400 any other name, a name that holds a null character, and any field other than `name`, and change nothing.

#### Scenario: Limit reached

- **WHEN** a user creates a project whose name is exactly 100 characters long
- **THEN** the response status is 201

#### Scenario: Too long

- **WHEN** a user creates a project, or renames one, with a name of 101 characters
- **THEN** the response status is 400
- **AND** the response message contains `"name must be shorter than or equal to 100 characters"`

#### Scenario: Blank name

- **WHEN** a user creates a project, or renames one, with the name `""` or `"   "`
- **THEN** the response status is 400
- **AND** the response message contains `"name should not be empty"`

#### Scenario: Missing name

- **WHEN** a user creates a project, or renames one, with `{}`
- **THEN** the response status is 400
- **AND** the response message contains `"name must be a string"`

#### Scenario: Null character

- **WHEN** a user creates a project, or renames one, with a name that holds a null character
- **THEN** the response status is 400
- **AND** the response message contains `"name must not contain null characters"`

#### Scenario: Another field

- **WHEN** a user creates a project with `{ "name": "Home lab", "color": "red" }`
- **THEN** the response status is 400
- **AND** the response message contains `"property color should not exist"`
- **AND** no project is created

### Requirement: Project names are unique per user

A user SHALL NOT have two projects whose names differ only in case. Creating or renaming a project to a name that another of the user's projects has SHALL get 409 with message `"You already have a project with this name"` and change nothing.

#### Scenario: Same name in another case

- **WHEN** a user who has the project "React" creates one with the name `"rEACT"`
- **THEN** the response status is 409 and the message is `"You already have a project with this name"`
- **AND** the user still has one such project

#### Scenario: Polish and Cyrillic names

- **WHEN** a user who has the projects "Łódź" and "Книги" creates one with the name `"ŁÓDŹ"` or `"КНИГИ"`
- **THEN** the response status is 409

#### Scenario: Renaming to a taken name

- **WHEN** a user who has the projects "React" and "Home lab" renames "Home lab" to `"react"`
- **THEN** the response status is 409 and "Home lab" keeps its name

#### Scenario: Another user's project

- **WHEN** a user creates a project with a name that only another user's project has
- **THEN** the response status is 201

#### Scenario: Two requests at once

- **WHEN** a user sends two requests at the same time that create "Rust" and "rust"
- **THEN** one gets 201 and the other gets 409

### Requirement: A user can list their projects

`GET /api/v1/projects` SHALL respond 200 with message `"Get projects successful"` and `data.items`: all of the signed-in user's projects, newest first, each with its `id`, `name`, `createdAt` and `noteCount`, the number of notes in it.

#### Scenario: Listing projects

- **WHEN** a user who created "Home lab" with 12 notes and later "Web performance" with 7 notes calls `GET /api/v1/projects`
- **THEN** `data.items` holds "Web performance" with `noteCount` 7, then "Home lab" with `noteCount` 12
- **AND** it holds no other user's project

#### Scenario: A note in two projects

- **WHEN** a note is in two projects
- **THEN** it counts in the `noteCount` of both

#### Scenario: No projects

- **WHEN** a user without projects calls `GET /api/v1/projects`
- **THEN** the response status is 200 and `data.items` is empty

### Requirement: The owner can rename a project

`PATCH /api/v1/projects/:projectId` with `{ "name": <text> }` SHALL replace the project's name with the trimmed name and SHALL respond 200 with message `"Project update successful"` and `data`: the project, as in the list. It SHALL NOT change its notes or its created time.

#### Scenario: Renaming a project

- **WHEN** the owner of project `p1` calls `PATCH /api/v1/projects/p1` with `{ "name": " React patterns " }`
- **THEN** the response status is 200 and the message is `"Project update successful"`
- **AND** `data.name` is `"React patterns"`, and `data.createdAt` and `data.noteCount` are the same as before

#### Scenario: Changing only the case

- **WHEN** the owner renames the project "react" to `"React"`
- **THEN** the response status is 200 and `data.name` is `"React"`

### Requirement: A project's notes load in a stable order

`GET /api/v1/projects/:projectId/notes` SHALL respond 200 with message `"Get project notes successful"`, `data.project`: the project, as in the list, and `data.items`: all of its notes in one response, ordered by tier from S to D, and within a tier oldest first. It SHALL NOT change any note.

#### Scenario: Order

- **WHEN** a project holds a D note from March, an S note from May, an S note from April and an A note from January
- **THEN** `data.items` holds the S note from April, the S note from May, the A note and the D note, in that order

#### Scenario: A large project

- **WHEN** the owner of a project with 200 notes requests its notes
- **THEN** `data.items` holds all 200

#### Scenario: Request is repeated

- **WHEN** the owner sends the same request twice
- **THEN** both responses hold the same notes in the same order, and no note's last-seen time changes

#### Scenario: Empty project

- **WHEN** the owner requests the notes of a project that has none
- **THEN** the response status is 200, `data.project.noteCount` is 0 and `data.items` is empty

### Requirement: The owner can delete a project

`DELETE /api/v1/projects/:projectId` SHALL delete the project and respond 200 with message `"Delete project successful"`. Without `noteIds` in the body it SHALL delete no note, and the project's notes SHALL only stop being in it.

#### Scenario: Deleting only the project

- **WHEN** the owner of a project with 9 notes calls `DELETE /api/v1/projects/p1` without a body or with `{ "noteIds": [] }`
- **THEN** the response status is 200 and the message is `"Delete project successful"`
- **AND** the project no longer exists and all 9 notes still do
- **AND** the notes' tiers and last-seen times are the same as before

### Requirement: Deleting a project can delete its notes

With `{ "noteIds": [...] }`, deleting a project SHALL also delete the listed notes that are in this project and in no other at that moment. Every other note SHALL stay, whether it is listed or not. The project and the notes SHALL be deleted together or not at all.

#### Scenario: Some notes are in another project

- **WHEN** a project holds 9 notes, 2 of them are also in another project, and the owner deletes it with the ids of all 9
- **THEN** the project and 7 notes are deleted
- **AND** the other 2 notes stay, in their other project

#### Scenario: A note changed since the page loaded

- **WHEN** a note is added to a second project in another tab after the project page loaded, and the owner then deletes the first project with that note's id in the list
- **THEN** that note stays

#### Scenario: A note that isn't listed

- **WHEN** a note is put in the project after the list of ids was made, and the owner deletes the project with that list
- **THEN** that note stays, in no project

#### Scenario: Notes outside the project

- **WHEN** the owner deletes a project with the ids of notes that aren't in it: their own ones, another user's or made-up ones
- **THEN** the response status is 200, the project is deleted and those notes stay

### Requirement: The notes to delete are validated

`noteIds` SHALL be a list of texts without null characters, and deleting a project SHALL accept no other body field. Anything else SHALL get 400 and delete nothing.

#### Scenario: Not a list

- **WHEN** the owner calls `DELETE /api/v1/projects/p1` with `{ "noteIds": "n1" }`
- **THEN** the response status is 400
- **AND** the response message contains `"noteIds must be an array"`
- **AND** the project still exists

#### Scenario: Unknown field

- **WHEN** the owner calls `DELETE /api/v1/projects/p1` with `{ "deleteNotes": true }`
- **THEN** the response status is 400 and the message contains `"property deleteNotes should not exist"`

### Requirement: Only the owner can use a project

Renaming a project, deleting it and loading its notes SHALL require a signed-in user who owns it. A project that doesn't exist and another user's project SHALL get the same response: 403 with message `"You don't have access to this project"`.

#### Scenario: Another user's project

- **WHEN** a signed-in user renames, deletes or loads the notes of a project owned by someone else
- **THEN** the response status is 403 and the message is `"You don't have access to this project"`
- **AND** the project and its notes are unchanged

#### Scenario: Missing project

- **WHEN** a signed-in user renames, deletes or loads the notes of a project that doesn't exist
- **THEN** the response status is 403 and the message is `"You don't have access to this project"`

#### Scenario: Not signed in

- **WHEN** a request without a valid `access_token` cookie calls any route under `/api/v1/projects`
- **THEN** the response status is 401

### Requirement: The sidebar links to the Projects page

The sidebar SHALL show a "Projects" link to `/projects`, with a layers icon, between Feed and Dashboard. It SHALL be marked as active on the Projects page and on every project page.

#### Scenario: Opening the Projects page

- **WHEN** the user clicks "Projects" in the sidebar
- **THEN** the Projects page opens and the link is marked as active

#### Scenario: On a project page

- **WHEN** the user opens `/projects/<id>`
- **THEN** the "Projects" link is marked as active

### Requirement: The Projects page lists the projects

The Projects page SHALL show each project's name and note count, newest first, and each row SHALL link to `/projects/<id>`. It SHALL load the list each time it opens. A name too long for its row SHALL be cut with an ellipsis.

#### Scenario: Rows

- **WHEN** a user with the projects "Web performance" (7 notes) and "Rust ownership" (1 note, older) opens the Projects page
- **THEN** it shows "Web performance" with "7 notes", then "Rust ownership" with "1 note"
- **AND** clicking a row opens that project's page

#### Scenario: Count after a change elsewhere

- **WHEN** the user ticks a project on a feed card and then opens the Projects page
- **THEN** that project's count includes the note

#### Scenario: No projects

- **WHEN** a user without projects opens the Projects page
- **THEN** it shows the create field and "No projects yet"

#### Scenario: Loading fails

- **WHEN** the list fails to load
- **THEN** the page shows an error with a "Try again" button, and pressing it requests the list again

### Requirement: Projects are created on the Projects page

The Projects page SHALL have a field labeled "New project name", at most 100 characters, and a Create button at the top. Create or Enter SHALL send the name. Create SHALL be disabled while the name is blank or a request runs. On success the project SHALL show at the top of the list and the field SHALL clear.

#### Scenario: Creating a project

- **WHEN** the user types "Home lab" and presses Enter or Create
- **THEN** "Home lab" shows at the top of the list with "0 notes", and the field is empty
- **AND** the Projects page stays open

#### Scenario: Blank name

- **WHEN** the field is empty or holds only spaces
- **THEN** Create is disabled and Enter sends nothing

#### Scenario: Name already taken

- **WHEN** the user who has "React" creates "react"
- **THEN** an error toast shows `"You already have a project with this name"`
- **AND** the field keeps the text

#### Scenario: Network failure

- **WHEN** creating a project fails without a server message
- **THEN** an error toast shows `"Project create failed"` and the field keeps the text

### Requirement: The project page shows all of the project's notes

`/projects/<id>` SHALL show the project's name, the number of notes in it, a note input, and a card for every one of its notes, in the order the API returns them. All the cards SHALL load at once, with no paging, each time the page opens.

#### Scenario: Opening a project

- **WHEN** the user opens the page of "React best practices", which has 9 notes
- **THEN** the header shows "React best practices" and "9 notes", with a link back to the Projects page
- **AND** 9 cards show, by tier from S to D and within a tier oldest first

#### Scenario: A large project on a phone

- **WHEN** the user opens a project with 200 notes on a 375 px wide screen
- **THEN** all 200 cards are in the page after one notes request, and the page scrolls and its cards respond

#### Scenario: Opening it again

- **WHEN** the user leaves the page and opens it again
- **THEN** the notes are requested again and show in the API's order

#### Scenario: Empty project

- **WHEN** the user opens a project without notes
- **THEN** the page shows its header, "0 notes", the note input and "No notes in this project yet"

### Requirement: The project page marks nothing as seen

Opening a project page, scrolling it and working on its cards SHALL NOT change any note's last-seen time.

#### Scenario: Reading a project

- **WHEN** the user opens a project page and scrolls to its end
- **THEN** no request marks notes as seen, and the next feed ranks those notes as if the page had not been opened

### Requirement: Project page cards work like feed cards

A card on a project page SHALL have the feed card's tier slider, text editor, project picker and delete button, and they SHALL behave as in the feed. Leaving the page SHALL drop open drafts.

#### Scenario: Working on a card

- **WHEN** the user changes a card's tier, edits its text or deletes its note on a project page
- **THEN** the change is saved and shown as it would be on the note's feed card

#### Scenario: Deleting a note

- **WHEN** the user confirms a note's deletion on a project page
- **THEN** its card leaves the list and the header's count drops by 1

### Requirement: Cards keep their place until the page loads again

Changing a note on a project page SHALL NOT move its card or request the project's notes again. The new order SHALL show the next time the page loads.

#### Scenario: Tier changed

- **WHEN** the user moves the last card from D to S
- **THEN** the card stays last and shows tier S
- **AND** after the page is loaded again, the note shows among the S notes

### Requirement: A note can be added on the project page

The project page's note input SHALL work as the feed's, with the placeholder "Add a note to this project…", and SHALL create the note in the project. The note's card SHALL show at the top of the list, marked "Just added", until the page loads again.

#### Scenario: Adding a note

- **WHEN** the user types a note in the input on the page of "React best practices" and presses Enter
- **THEN** one request creates the note with that project
- **AND** its card shows first, with tier D and the label "Just added", and the header's count grows by 1

#### Scenario: Several notes

- **WHEN** the user adds two notes one after the other
- **THEN** the later one shows first, and both are marked "Just added"

#### Scenario: After loading again

- **WHEN** the user leaves the page and opens it again
- **THEN** the added notes show in the page's usual order, without the label

#### Scenario: Creating fails

- **WHEN** creating the note fails
- **THEN** the input keeps the text, an error toast shows the server's message, or `"Note create failed"` when there is none, and no card is added

### Requirement: A page opened right after a change shows it

The Projects page, a project's page, the Feed page and the picker's list SHALL wait for the changes that are still being saved before they request their data, so they show the result of those changes.

#### Scenario: Ticked, then opened

- **WHEN** the user ticks "Web performance" on a card of another project's page, and opens the page of "Web performance" before the change is saved
- **THEN** that page shows the note

#### Scenario: Tier changed, then opened

- **WHEN** the user changes a note's tier on a project page and at once opens the page of another project that holds the note
- **THEN** that page shows the new tier

#### Scenario: Counts

- **WHEN** the user unticks a project on a card and opens the Projects page before the change is saved
- **THEN** that project's count no longer includes the note

### Requirement: A card taken out of the page's project stays, dimmed

When the user unticks the page's own project on a card, the card SHALL keep its place, dimmed, with the line "Removed from this project" and an Undo button. It SHALL be gone the next time the page loads. The header's count SHALL NOT include it.

#### Scenario: Unticking the page's project

- **WHEN** the user unticks "React best practices" in a card's picker on that project's page
- **THEN** the card stays in its place, dimmed, with "Removed from this project" and "Undo"
- **AND** the header's count drops by 1

#### Scenario: Undo

- **WHEN** the user presses Undo
- **THEN** the note is put back in the project, the card looks as before and the count grows by 1

#### Scenario: Removing fails

- **WHEN** the request that takes the note out of the project fails
- **THEN** the card is no longer dimmed and an error toast shows

#### Scenario: After loading again

- **WHEN** the user unticks the page's project on a card, leaves the page and opens it again
- **THEN** the note isn't in the list

#### Scenario: Card actions

- **WHEN** a card is dimmed
- **THEN** its tier slider, editor, picker and delete button still work

### Requirement: A project is renamed in its page's header

The header's Rename button SHALL replace the name with a field that holds it, focused, at most 100 characters, with Save and Cancel buttons. Enter or Save SHALL send the name and wait for the server; Esc or Cancel SHALL close the field and send nothing. While the request runs, the field SHALL be read-only.

#### Scenario: Renaming

- **WHEN** the user presses Rename, types "React patterns" and presses Enter
- **THEN** one request is sent, and once it succeeds the field closes and the header shows "React patterns"

#### Scenario: Cancel

- **WHEN** the user changes the name and presses Esc or Cancel
- **THEN** the field closes, the header shows the old name and no request is sent

#### Scenario: Blank name

- **WHEN** the field is empty or holds only spaces
- **THEN** Save is disabled and Enter sends nothing

#### Scenario: Unchanged name

- **WHEN** the user saves the name without changing it
- **THEN** the field closes and no request is sent

#### Scenario: Name already taken

- **WHEN** the user saves a name that another of their projects has
- **THEN** the field stays open with the text and an error toast shows `"You already have a project with this name"`

#### Scenario: Network failure

- **WHEN** the rename fails without a server message
- **THEN** the field stays open with the text and an error toast shows `"Project rename failed"`

### Requirement: Deleting a project asks about its notes

The header's Delete button SHALL open a dialog that names the project and says the deletion can't be undone. When N of its notes are in no other project, it SHALL show a checkbox, on by default: "Also delete its N notes that aren't in another project". When N is 0, it SHALL show no checkbox. When M of its notes are also in another project, a line SHALL say that those M notes stay.

#### Scenario: Notes of both kinds

- **WHEN** the user presses Delete on a project with 9 notes, 2 of them also in another project
- **THEN** the dialog shows the checked checkbox "Also delete its 7 notes that aren't in another project"
- **AND** the line "Its 2 notes that are also in another project stay."

#### Scenario: One note

- **WHEN** 1 note is in this project only and 1 is also in another
- **THEN** the dialog says "Also delete its 1 note that isn't in another project" and "Its 1 note that is also in another project stays."

#### Scenario: No note would be deleted

- **WHEN** the project has no notes, or all of them are also in another project
- **THEN** the dialog has no checkbox, and confirming deletes only the project

#### Scenario: All notes are only in this project

- **WHEN** no note of the project is in another project
- **THEN** the dialog has the checkbox and no line about notes that stay

#### Scenario: After changes on the page

- **WHEN** the user ticks a second project on one of the 7 notes, or unticks this project on it, and then opens the dialog
- **THEN** the checkbox says 6 notes

### Requirement: Confirming deletes the project and leaves its page

Confirming SHALL delete the project, with its notes only when the checkbox shows and is on, and then open the Projects page. The dialog SHALL NOT close while the request runs. When it fails, the dialog SHALL stay open and an error toast SHALL show the server's message, or `"Project delete failed"` when there is none.

#### Scenario: With its notes

- **WHEN** the user confirms with the checkbox on
- **THEN** the request holds the ids of the notes the checkbox counted, those notes and the project are deleted, and the Projects page opens without the project

#### Scenario: A note added from another device

- **WHEN** a note is put in the project from another device after the page loaded, and the user confirms with the checkbox on
- **THEN** that note stays

#### Scenario: A note that is still being taken out

- **WHEN** the user unticks the page's project on a card, and confirms the deletion with the checkbox on before that change is saved
- **THEN** the checkbox didn't count the note, and the note stays

#### Scenario: Keeping the notes

- **WHEN** the user turns the checkbox off and confirms
- **THEN** only the project is deleted, and its notes still come back in the feed

#### Scenario: Cancel

- **WHEN** the user presses Cancel
- **THEN** the dialog closes and nothing is deleted

#### Scenario: Back button

- **WHEN** the user presses the browser's Back button on the Projects page after the deletion
- **THEN** the deleted project's page doesn't open

#### Scenario: Deleting fails

- **WHEN** the request fails without a server message
- **THEN** the dialog stays open, the project still exists and an error toast shows `"Project delete failed"`

### Requirement: A missing project shows a message

When the API answers 403 for the project, its page SHALL show "Project not found" and a link to the Projects page, and nothing else of the project page. Any other failure SHALL show an error with a "Try again" button that requests the notes again.

#### Scenario: Deleted or foreign project

- **WHEN** the user opens the page of a deleted project or of another user's project
- **THEN** the page shows "Project not found" and a link to the Projects page

#### Scenario: Loading fails

- **WHEN** the notes fail to load with a network error
- **THEN** the page shows an error with "Try again", and pressing it requests the notes again

### Requirement: A card shows its note's projects as chips

Every note card SHALL show one chip per project between its text and its footer, in the order the projects were added to the note. A card whose note has no chip to show SHALL have no chip row. A name too long for its chip SHALL be cut with an ellipsis, and its full name SHALL stay available as the chip's title.

#### Scenario: Order

- **WHEN** a note was added to "Web performance", then to "Home lab"
- **THEN** its card shows the chips "Web performance", "Home lab", in that order

#### Scenario: Newly ticked project

- **WHEN** the user ticks "React best practices" on that card
- **THEN** its chip shows last

#### Scenario: No projects

- **WHEN** a note is in no project
- **THEN** its card has no chip row

#### Scenario: Long name

- **WHEN** a project's name is 100 characters long
- **THEN** its chip stays on one line, ends with an ellipsis and doesn't make the card wider

### Requirement: A phone shows two chips and the rest on demand

On screens narrower than 768 px, a card SHALL show its first two chips and a "+N" button for the other N. Pressing it SHALL show all the chips in place. On wider screens, every chip SHALL show, wrapping to more lines as needed.

#### Scenario: Phone

- **WHEN** a card with 5 chips shows on a 375 px wide screen
- **THEN** it shows the first two chips and "+3"
- **AND** pressing "+3" shows all 5 chips on that card, and no other card changes

#### Scenario: Two chips on a phone

- **WHEN** a card with 2 chips shows on a 375 px wide screen
- **THEN** both show and there is no "+N" button

#### Scenario: Desktop

- **WHEN** a card with 5 chips shows on a 1280 px wide screen
- **THEN** all 5 show, with no "+N" button

### Requirement: Project page chips link to the other projects

On a project page, a card SHALL NOT show a chip for the page's own project, and "+N" SHALL NOT count it. The chips for other projects SHALL link to `/projects/<id>`.

#### Scenario: Note in two projects

- **WHEN** a note in "React best practices" and "Web performance" shows on the page of "React best practices"
- **THEN** its card shows only the chip "Web performance", and clicking it opens that project's page

#### Scenario: Note only in this project

- **WHEN** a note is only in the page's own project
- **THEN** its card has no chip row

### Requirement: The card's project picker

Each card's footer SHALL have a button labeled "Projects", with a layers icon, between the edit and delete buttons. It SHALL open a sheet with the search field at the top and the list right under it. On screens at least 768 px wide the sheet SHALL open at the right side of the window. On narrower ones it SHALL open from the bottom, nearly as tall as the screen.

#### Scenario: Desktop

- **WHEN** the user presses "Projects" on a card on a 1280 px wide screen
- **THEN** a sheet with a search field and the list of projects opens at the right side of the window, and the search field has focus

#### Scenario: Ticking the first project

- **WHEN** the user ticks a project on a note that is in none, and the card gets its chip row
- **THEN** the rows of the picker don't move

#### Scenario: A note is created while the picker is open

- **WHEN** the user sends a note from the page's input and opens a card's picker before the note is created
- **THEN** the picker stays open with its search text when the creation ends

#### Scenario: Phone

- **WHEN** the user taps "Projects" on a card on a 375 px wide screen
- **THEN** a sheet opens with the search field above the list
- **AND** the search field has no focus and the keyboard stays closed until the user taps the field

#### Scenario: Keyboard open on a phone

- **WHEN** the user taps the search field in the sheet
- **THEN** the search field and the first projects in the list stay visible above the keyboard

#### Scenario: Assistive technology

- **WHEN** a screen reader reaches a project in the list
- **THEN** it announces a checkbox with the project's name and whether it is checked

#### Scenario: During an edit

- **WHEN** a card's text editor is open and the user ticks a project
- **THEN** the project is saved and the editor stays open with its draft

### Requirement: The picker lists ticked projects first

The picker SHALL list all of the user's projects: the ones ticked when it opened first, then the others, each group newest first. It SHALL request the list each time it opens, and SHALL NOT move a project while it is open.

#### Scenario: Order when opening

- **WHEN** the user has, from newest to oldest, the projects A, B, C and D, and opens the picker of a note that is in B and D
- **THEN** it lists B, D, A, C, with B and D ticked

#### Scenario: Ticking while open

- **WHEN** the user ticks C in that picker
- **THEN** C shows as ticked and the order stays B, D, A, C
- **AND** the next time the picker opens, it lists B, C, D, A

#### Scenario: List fails to load

- **WHEN** the list of projects fails to load
- **THEN** the picker shows an error with a "Try again" button

### Requirement: The picker's search narrows the list

Typing in the picker's search field SHALL show only the projects whose name contains the typed text, trimmed and regardless of case. Closing the picker SHALL clear the field.

#### Scenario: Searching

- **WHEN** the user has "React best practices", "Home lab" and "Web performance" and types "REACT"
- **THEN** only "React best practices" shows

#### Scenario: Opening it again

- **WHEN** the user types in the field, closes the picker and opens it again
- **THEN** the field is empty and every project shows

### Requirement: Ticking a project saves at once

Ticking or unticking a project in the picker SHALL show on the card and in the picker immediately, and SHALL send the change right away. The picker SHALL stay open. While a change of a project is being saved, another click on that project SHALL do nothing. The other projects SHALL stay clickable.

#### Scenario: Ticking

- **WHEN** the user ticks "Home lab" on a card
- **THEN** the checkbox and the chip show at once, one request puts the note in the project, and the picker stays open

#### Scenario: Unticking

- **WHEN** the user unticks "Home lab"
- **THEN** its chip goes at once and one request takes the note out of the project

#### Scenario: Several projects

- **WHEN** the user ticks three projects one after the other
- **THEN** all three are saved, without waiting for each other

#### Scenario: Quick change of mind

- **WHEN** the user ticks a project and clicks it again before the request has responded
- **THEN** the project stays ticked and no second request is sent
- **AND** once the request has responded, a click unticks it

### Requirement: A failed project change reverts

When putting a note in a project or taking it out fails, that project's checkbox and chip SHALL go back to the last saved state (a chip that comes back MAY show last), and an error toast SHALL show the server's message, or `"Couldn't change the note's projects"` when there is none. Other projects' changes SHALL stay.

#### Scenario: Project deleted in another tab

- **WHEN** the user ticks a project that was deleted in another tab
- **THEN** the checkbox and the chip go away, and an error toast shows `"You don't have access to this project"`

#### Scenario: Network failure

- **WHEN** the user ticks two projects and only the second request fails, without a server message
- **THEN** the first project stays ticked, the second is unticked
- **AND** an error toast shows `"Couldn't change the note's projects"`

### Requirement: The picker offers to create a new project

When the trimmed search text is 1 to 100 characters long and no project of the user has that name, regardless of case, the picker SHALL show "Create '<text>'" below the list. Choosing it SHALL create the project and tick it for the note. Enter in the search field SHALL choose it only when no project matches the text.

#### Scenario: Creating and ticking

- **WHEN** the user types "Rust ownership", which no project has, and presses "Create 'Rust ownership'"
- **THEN** the project is created and the note is put in it
- **AND** the picker stays open with "Rust ownership" ticked, the Create option gone, and its chip on the card

#### Scenario: Exact name in another case

- **WHEN** the user has "React" and types "rEACT"
- **THEN** the picker shows "React" and no Create option

#### Scenario: Part of a name

- **WHEN** the user has "React best practices" and types "react"
- **THEN** the picker shows "React best practices" and "Create 'react'"
- **AND** pressing Enter in the field creates nothing

#### Scenario: Enter

- **WHEN** no project matches the typed text and the user presses Enter in the field
- **THEN** the project is created and ticked

#### Scenario: List not loaded

- **WHEN** the list of projects is still loading or failed to load
- **THEN** the picker shows no Create option

### Requirement: A failed creation in the picker

When creating the project fails, nothing SHALL be ticked, the search text SHALL stay, and an error toast SHALL show the server's message, or `"Project create failed"` when there is none. When the project is created but adding the note fails, the project SHALL stay, unticked, and the toast of a failed project change SHALL show.

#### Scenario: Name taken in another tab

- **WHEN** the user creates a project whose name was taken in another tab after the picker opened
- **THEN** an error toast shows `"You already have a project with this name"` and the search text stays

#### Scenario: Adding the note fails

- **WHEN** the project is created and the request that puts the note in it fails
- **THEN** the picker lists the new project unticked, the card has no chip for it, and an error toast shows
