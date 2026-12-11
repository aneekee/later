# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: A note has a tier

Every note SHALL have exactly one tier from the fixed, ordered set S, A, B, C, D, where S is the highest and D the lowest. The API SHALL return the tier as `tier` on every note it returns, and SHALL NOT return a numeric `rating`.

#### Scenario: Feed items carry their tier

- **WHEN** a signed-in user calls `GET /api/v1/notes?ids=` with the ids of their notes
- **THEN** every returned item has a `tier` field whose value is one of `"S"`, `"A"`, `"B"`, `"C"`, `"D"`
- **AND** no item has a `rating` field

#### Scenario: A note without a stored tier is returned as D

- **WHEN** a note was created before tiers existed and hasn't been assigned one yet
- **THEN** the API returns it with `tier: "D"`
