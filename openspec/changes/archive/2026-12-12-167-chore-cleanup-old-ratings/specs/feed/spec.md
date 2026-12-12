# Spec Delta

## REMOVED Requirements

### Requirement: A note without a tier ranks as D

**Reason**: `notes.tier` becomes NOT NULL in #167, so a note without a stored tier can no longer exist. Every note has one of S, A, B, C, D and gets that tier's factor in the rotation.

**Migration**: None for users or the web client. Before the migration runs, the owner backfills `tier` by hand on every database that still holds notes from before #151. The migration then sets `tier` NOT NULL and fails if any note still has no tier.
