# Proposal

## Why

Issue #205. The dependency update in #195 left out `@fontsource-variable/geist` 6, because 6.0.0 only came out on 2026-12-25. The package brings the app's only font, Geist, and version 6 changes how the font files are built.

No behavior that the specs describe changes, so it sets `skip_specs: true` and has a proposal and tasks only.

## What Changes

- **`@fontsource-variable/geist` in `apps/web`** goes from 5.3.1 to 6.0.1.
- **`apps/web/src/index.css` stays as it is.** The import path `@fontsource-variable/geist` and the family name `'Geist Variable'` are the same in 6.

### Decisions

- **D1. Upgrade now instead of waiting for a few patch versions.** The issue allows waiting, and the owner asked for the upgrade now.
- **D2. Compare the text by measuring it, not only by eye.** Version 6 builds the font files from source, so glyphs or spacing may differ slightly. The old and new production builds are compared by text positions and widths, by glyph metrics and pixel by pixel.

### Out of scope

- Any other dependency. #201, #202 and #203 have their own changes.
- Changing the font, its weights or the `--font-sans` fallback.

## Capabilities

### New Capabilities

<!-- none: a dependency only (skip_specs) -->

### Modified Capabilities

<!-- none: a dependency only (skip_specs) -->

## Impact

- **apps/web:** `package.json`. Nothing under `src/` changes.
- **apps/api, @later/types:** no change.
- **prisma/schema.prisma:** no change and no migration.
- **Root:** `pnpm-lock.yaml`.
- **Prod:** nothing to run by hand.
