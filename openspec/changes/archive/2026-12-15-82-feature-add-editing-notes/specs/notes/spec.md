# Spec Delta

## ADDED Requirements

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
