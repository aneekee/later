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

Creating a note SHALL give it tier D. The create request SHALL accept only the note content and SHALL NOT accept a tier.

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

`PATCH /api/v1/notes/:noteId` with `{ "content": <text> }` SHALL replace that note's text with the given text, as sent, and SHALL respond 200 with message `"Note update successful"` and `data`: the whole note, `{ id, content, createdAt, tier }`, holding the stored values.

#### Scenario: Editing a note

- **WHEN** the owner of note `n1` calls `PATCH /api/v1/notes/n1` with `{ "content": "Book a dentist check-up for March" }`
- **THEN** the response status is 200
- **AND** the message is `"Note update successful"`
- **AND** `data.id` is `"n1"` and `data.content` is `"Book a dentist check-up for March"`
- **AND** `data` also holds the note's `createdAt` and `tier`

#### Scenario: Line breaks are kept

- **WHEN** the owner calls `PATCH /api/v1/notes/n1` with `{ "content": "Line one\nLine two" }`
- **THEN** `data.content` is `"Line one\nLine two"`

#### Scenario: The new text is loaded next time

- **WHEN** the owner edits `n1` and then calls `GET /api/v1/notes?ids=n1`
- **THEN** the returned item's `content` is the new text

### Requirement: Editing changes only the text

Editing a note SHALL NOT change its tier, its last-seen time, its created time or its id, so it SHALL NOT change where the rotation ranks the note.

#### Scenario: Tier and times are kept

- **WHEN** the owner edits note `n1`, which has tier A and was last seen 3 days ago
- **THEN** `data.tier` is `"A"` and `data.createdAt` is the same as before the edit
- **AND** `n1`'s last-seen time is the same as before the edit

#### Scenario: The rotation doesn't move

- **WHEN** the owner requests the order, edits a note, and requests the order again with nothing else happening in between
- **THEN** both responses list the same ids in the same order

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
