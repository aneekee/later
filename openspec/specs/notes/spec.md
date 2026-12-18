# notes Specification

## Purpose

Lets a user keep short notes and grade each one with a tier, which decides how soon the feed brings the note back.

## Requirements

### Requirement: A note has a tier

Every note SHALL have exactly one tier from the fixed, ordered set S, A, B, C, D, where S is the highest and D the lowest. The API SHALL return the tier as `tier` on every note it returns, and SHALL NOT return a numeric `rating`.

#### Scenario: Feed items carry their tier

- **WHEN** a signed-in user calls `GET /api/v1/notes?ids=` with the ids of their notes
- **THEN** every returned item has a `tier` field whose value is one of `"S"`, `"A"`, `"B"`, `"C"`, `"D"`
- **AND** no item has a `rating` field

#### Scenario: A note without a stored tier is returned as D

- **WHEN** a note was created before tiers existed and hasn't been assigned one yet
- **THEN** the API returns it with `tier: "D"`

### Requirement: New notes start at tier D

Creating a note SHALL give it tier D. The create request SHALL accept only the note content and an optional `projectId`, and SHALL NOT accept a tier.

#### Scenario: Created note is D

- **WHEN** a signed-in user calls `POST /api/v1/notes` with `{ "content": "Book a dentist check-up" }`
- **THEN** the response status is 201
- **AND** `data.tier` is `"D"`

#### Scenario: A tier in the create request is rejected

- **WHEN** a signed-in user calls `POST /api/v1/notes` with `{ "content": "x", "tier": "S" }`
- **THEN** the response status is 400
- **AND** the response message contains `"property tier should not exist"`
- **AND** no note is created

### Requirement: The owner can set a note's tier

`PUT /api/v1/notes/:noteId/tier` with `{ "tier": <tier> }` SHALL set that note's tier to any value of the set, up or down, and SHALL respond 200 with message `"Note tier update successful"` and `data: { id, tier }` holding the stored values.

#### Scenario: Setting a tier

- **WHEN** the owner of note `n1` calls `PUT /api/v1/notes/n1/tier` with `{ "tier": "A" }`
- **THEN** the response status is 200
- **AND** the body is `{ "message": "Note tier update successful", "data": { "id": "n1", "tier": "A" } }`
- **AND** the next time the feed returns `n1`, its `tier` is `"A"`

#### Scenario: Lowering a tier

- **WHEN** the owner of note `n1` with tier S calls `PUT /api/v1/notes/n1/tier` with `{ "tier": "D" }`
- **THEN** the response status is 200 and `data.tier` is `"D"`

### Requirement: Setting a tier validates the request

The tier endpoint SHALL reject with 400 a request whose `tier` is missing or isn't one of S, A, B, C, D, and one that carries any other field, leaving the note unchanged.

#### Scenario: Unknown tier value

- **WHEN** the owner calls `PUT /api/v1/notes/n1/tier` with `{ "tier": "E" }`
- **THEN** the response status is 400
- **AND** the response message contains `"tier must be one of the following values: S, A, B, C, D"`

#### Scenario: Missing tier

- **WHEN** the owner calls `PUT /api/v1/notes/n1/tier` with `{}`
- **THEN** the response status is 400
- **AND** the response message contains `"tier must be one of the following values: S, A, B, C, D"`

#### Scenario: Old numeric field

- **WHEN** the owner calls `PUT /api/v1/notes/n1/tier` with `{ "tier": "A", "rating": 5 }`
- **THEN** the response status is 400
- **AND** the response message contains `"property rating should not exist"`

### Requirement: Only the owner can set a note's tier

Setting a tier SHALL require a signed-in user who owns the note. A note that doesn't exist and a note of another user SHALL get the same 403 response.

#### Scenario: Another user's note

- **WHEN** a signed-in user calls `PUT /api/v1/notes/n2/tier` with `{ "tier": "S" }` for a note owned by someone else
- **THEN** the response status is 403
- **AND** the response message is `"You don't have access to this note"`
- **AND** the note's tier is unchanged

#### Scenario: Missing note

- **WHEN** a signed-in user calls `PUT /api/v1/notes/does-not-exist/tier` with `{ "tier": "S" }`
- **THEN** the response status is 403
- **AND** the response message is `"You don't have access to this note"`

#### Scenario: Not signed in

- **WHEN** a request without a valid `access_token` cookie calls `PUT /api/v1/notes/n1/tier`
- **THEN** the response status is 401

### Requirement: The numeric rating endpoint no longer exists

The API SHALL NOT expose `PUT /api/v1/notes/:noteId/rating`.

#### Scenario: Old route

- **WHEN** a signed-in user calls `PUT /api/v1/notes/n1/rating` with `{ "rating": 5 }`
- **THEN** the response status is 404

### Requirement: Load notes by id

`GET /api/v1/notes?ids=<id>,<id>,…` SHALL respond 200 with message `"Get notes successful"` and `data.items`: the signed-in user's notes with those ids, in the requested order, each at most once. It SHALL NOT change any note.

#### Scenario: Order is kept

- **WHEN** the owner of `n1`, `n2` and `n3` calls `GET /api/v1/notes?ids=n3,n1,n2`
- **THEN** `data.items` holds `n3`, `n1`, `n2` in that order

#### Scenario: Request is repeated

- **WHEN** the owner sends the same request twice
- **THEN** both responses hold the same notes and no note's last-seen time changes

#### Scenario: Repeated id

- **WHEN** the owner calls `GET /api/v1/notes?ids=n1,n1`
- **THEN** `data.items` holds `n1` once

#### Scenario: Not signed in

- **WHEN** a request without a valid `access_token` cookie calls `GET /api/v1/notes?ids=n1`
- **THEN** the response status is 401

### Requirement: Loading notes skips ids the user can't access

Loading notes by id SHALL skip ids that don't exist or belong to another user.

#### Scenario: Missing and foreign ids

- **WHEN** a user who owns `n1` requests `n1`, a deleted note's id and another user's note id
- **THEN** the response status is 200 and `data.items` holds only `n1`

#### Scenario: No accessible ids

- **WHEN** a user requests only another user's note id
- **THEN** the response status is 200 and `data.items` is empty

### Requirement: Loading notes limits the ids

Loading notes by id SHALL accept 1 to 50 ids per request and reject any other number with 400. It SHALL also reject an id that holds a null character with 400.

#### Scenario: Limit reached

- **WHEN** a user requests 50 ids
- **THEN** the response status is 200

#### Scenario: Too many ids

- **WHEN** a user requests 51 ids
- **THEN** the response status is 400
- **AND** the response message contains `"ids must contain no more than 50 elements"`

#### Scenario: No ids

- **WHEN** a user calls `GET /api/v1/notes?ids=` or `GET /api/v1/notes`
- **THEN** the response status is 400
- **AND** the response message contains `"ids must contain at least 1 elements"`

#### Scenario: Null character

- **WHEN** a user calls `GET /api/v1/notes?ids=n1,%00`
- **THEN** the response status is 400
- **AND** the response message contains `"ids must not contain null characters"`

### Requirement: The owner can edit a note's text

`PATCH /api/v1/notes/:noteId` with `{ "content": <text> }` SHALL replace that note's text with the given text, as sent, and SHALL respond 200 with message `"Note update successful"` and `data`: the whole note, `{ id, content, createdAt, tier, projects }`, holding the stored values.

#### Scenario: Editing a note

- **WHEN** the owner of note `n1` calls `PATCH /api/v1/notes/n1` with `{ "content": "Book a dentist check-up for March" }`
- **THEN** the response status is 200
- **AND** the message is `"Note update successful"`
- **AND** `data.id` is `"n1"` and `data.content` is `"Book a dentist check-up for March"`
- **AND** `data` also holds the note's `createdAt`, `tier` and `projects`

#### Scenario: Line breaks are kept

- **WHEN** the owner calls `PATCH /api/v1/notes/n1` with `{ "content": "Line one\nLine two" }`
- **THEN** `data.content` is `"Line one\nLine two"`

#### Scenario: The new text is loaded next time

- **WHEN** the owner edits `n1` and then calls `GET /api/v1/notes?ids=n1`
- **THEN** the returned item's `content` is the new text

### Requirement: Editing changes only the text

Editing a note SHALL NOT change its tier, its last-seen time, its created time, its projects or its id, so it SHALL NOT change where the rotation ranks the note.

#### Scenario: Tier and times are kept

- **WHEN** the owner edits note `n1`, which has tier A and was last seen 3 days ago
- **THEN** `data.tier` is `"A"` and `data.createdAt` is the same as before the edit
- **AND** `n1`'s last-seen time is the same as before the edit

#### Scenario: The rotation doesn't move

- **WHEN** the owner requests the order, edits a note, and requests the order again with nothing else happening in between
- **THEN** both responses list the same ids in the same order

#### Scenario: Projects are kept

- **WHEN** the owner edits a note that is in two projects
- **THEN** `data.projects` holds the same two projects in the same order as before the edit

### Requirement: Editing validates the text

Editing SHALL follow the rules for creating a note: the text SHALL be 1 to 1000 characters long and not blank. A request that breaks a rule, or that carries any field other than `content`, SHALL get 400 and leave the note unchanged.

#### Scenario: Limit reached

- **WHEN** the owner sends a text of exactly 1000 characters
- **THEN** the response status is 200

#### Scenario: Too long

- **WHEN** the owner sends a text of 1001 characters
- **THEN** the response status is 400
- **AND** the response message contains `"content must be shorter than or equal to 1000 characters"`
- **AND** the note's text is unchanged

#### Scenario: Blank text

- **WHEN** the owner sends `{ "content": "   " }`
- **THEN** the response status is 400
- **AND** the response message contains `"content must not be blank"`
- **AND** the note's text is unchanged

#### Scenario: Empty text

- **WHEN** the owner sends `{ "content": "" }`
- **THEN** the response status is 400
- **AND** the response message contains `"content should not be empty"`

#### Scenario: Missing text

- **WHEN** the owner sends `{}`
- **THEN** the response status is 400
- **AND** the response message contains `"content must be a string"`

#### Scenario: Another field

- **WHEN** the owner sends `{ "content": "x", "tier": "S" }`
- **THEN** the response status is 400
- **AND** the response message contains `"property tier should not exist"`
- **AND** neither the note's text nor its tier changes

#### Scenario: A project in the edit request

- **WHEN** the owner of note `n1` and project `p1` sends `{ "content": "x", "projectId": "p1" }`
- **THEN** the response status is 400
- **AND** the response message contains `"property projectId should not exist"`
- **AND** neither the note's text nor its projects change

### Requirement: Only the owner can edit a note

Editing SHALL require a signed-in user who owns the note. A note that doesn't exist and a note of another user SHALL get the same 403 response.

#### Scenario: Another user's note

- **WHEN** a signed-in user calls `PATCH /api/v1/notes/n2` with `{ "content": "x" }` for a note owned by someone else
- **THEN** the response status is 403
- **AND** the response message is `"You don't have access to this note"`
- **AND** the note's text is unchanged

#### Scenario: Missing note

- **WHEN** a signed-in user calls `PATCH /api/v1/notes/does-not-exist` with `{ "content": "x" }`
- **THEN** the response status is 403
- **AND** the response message is `"You don't have access to this note"`

#### Scenario: Not signed in

- **WHEN** a request without a valid `access_token` cookie calls `PATCH /api/v1/notes/n1`
- **THEN** the response status is 401

### Requirement: A note carries its projects

Every note the API returns SHALL have `projects`: the projects it is in, each as `{ id, name }`, in the order the note was added to them. A note in no project SHALL have an empty list.

#### Scenario: Loading notes by id

- **WHEN** note `n1` was added to "Web performance" and later to "Home lab", `n2` is in no project, and the owner calls `GET /api/v1/notes?ids=n1,n2`
- **THEN** `n1` has `projects` with "Web performance" and "Home lab", in that order, each with its `id` and `name`
- **AND** `n2` has `projects: []`

#### Scenario: Other routes

- **WHEN** the API returns a note after creating it, after editing it or in a project's notes
- **THEN** the note has `projects` too

#### Scenario: Renamed project

- **WHEN** a project is renamed and one of its notes is loaded again
- **THEN** the note's `projects` hold the new name

#### Scenario: Deleted project

- **WHEN** a project is deleted without its notes and one of them is loaded again
- **THEN** the note's `projects` no longer hold it

### Requirement: The owner can put a note in a project

`PUT /api/v1/notes/:noteId/projects/:projectId` SHALL put the note in the project and respond 200 with message `"Add note to project successful"`. A note SHALL be able to be in any number of projects. When the note is already in the project, the response SHALL be the same and nothing SHALL change.

#### Scenario: Adding to a second project

- **WHEN** the owner of note `n1`, which is in project `p1`, calls `PUT /api/v1/notes/n1/projects/p2`
- **THEN** the response status is 200 and the message is `"Add note to project successful"`
- **AND** `n1` is in both projects, with `p2` last in its `projects`

#### Scenario: Already in the project

- **WHEN** the owner sends the same request twice
- **THEN** both responses have status 200, the note is in the project once, and the order of its `projects` doesn't change

### Requirement: The owner can take a note out of a project

`DELETE /api/v1/notes/:noteId/projects/:projectId` SHALL take the note out of the project and respond 200 with message `"Remove note from project successful"`. The note itself and its other projects SHALL stay. When the note isn't in the project, the response SHALL be the same and nothing SHALL change.

#### Scenario: Removing

- **WHEN** the owner of note `n1`, which is in `p1` and `p2`, calls `DELETE /api/v1/notes/n1/projects/p1`
- **THEN** the response status is 200 and the message is `"Remove note from project successful"`
- **AND** `n1` still exists and is only in `p2`

#### Scenario: Not in the project

- **WHEN** the owner sends the same request twice
- **THEN** both responses have status 200

### Requirement: Projects don't affect the rotation

Putting a note in a project or taking it out SHALL NOT change its text, its tier, its created time or its last-seen time, so it SHALL NOT change where the rotation ranks the note.

#### Scenario: The rotation doesn't move

- **WHEN** the owner requests the order, puts a note in a project, takes another one out, and requests the order again with nothing else happening in between
- **THEN** both responses list the same ids in the same order

### Requirement: Only the owner can change a note's projects

Putting a note in a project and taking it out SHALL require a signed-in user who owns both. A missing note and another user's note SHALL get 403 `"You don't have access to this note"`. A missing project and another user's project SHALL get 403 `"You don't have access to this project"`. Nothing SHALL change.

#### Scenario: Another user's or missing note

- **WHEN** a signed-in user calls either route with their own project and a note that doesn't exist or is owned by someone else
- **THEN** the response status is 403 and the message is `"You don't have access to this note"`

#### Scenario: Another user's or missing project

- **WHEN** a signed-in user calls either route with their own note and a project that doesn't exist or is owned by someone else
- **THEN** the response status is 403 and the message is `"You don't have access to this project"`
- **AND** the note's projects are unchanged

#### Scenario: Not signed in

- **WHEN** a request without a valid `access_token` cookie calls either route
- **THEN** the response status is 401

### Requirement: A note can be created in a project

`POST /api/v1/notes` SHALL accept an optional `projectId`. With it, the new note SHALL be in that project from the start. Like any new note, it SHALL have tier D and join the end of the rotation.

#### Scenario: With a project

- **WHEN** the owner of project `p1` calls `POST /api/v1/notes` with `{ "content": "Read about suspense", "projectId": "p1" }`
- **THEN** the response status is 201, `data.tier` is `"D"` and `data.projects` holds only `p1`
- **AND** the next feed order lists the note

#### Scenario: Without a project

- **WHEN** a user calls `POST /api/v1/notes` with only `content`
- **THEN** the response status is 201 and `data.projects` is empty

### Requirement: Creating a note checks its project

When `projectId` names a project that doesn't exist or belongs to another user, creating the note SHALL get 403 with message `"You don't have access to this project"`. A `projectId` that isn't text or holds a null character SHALL get 400. No note SHALL be created in either case.

#### Scenario: Another user's or missing project

- **WHEN** a signed-in user creates a note with the id of a project that doesn't exist or is owned by someone else
- **THEN** the response status is 403 and the message is `"You don't have access to this project"`
- **AND** no note is created

#### Scenario: Invalid project id

- **WHEN** a user creates a note with `{ "content": "x", "projectId": 5 }`
- **THEN** the response status is 400 and the message contains `"projectId must be a string"`
- **AND** no note is created

#### Scenario: Null character

- **WHEN** a user creates a note with a `projectId` that holds a null character
- **THEN** the response status is 400 and the message contains `"projectId must not contain null characters"`

### Requirement: A deleted note leaves its projects

Deleting a note SHALL take it out of all its projects. The projects SHALL stay.

#### Scenario: Deleting a note in two projects

- **WHEN** the owner deletes a note that is in two projects
- **THEN** the response status is 200, both projects still exist, and the `noteCount` of each is lower by 1
