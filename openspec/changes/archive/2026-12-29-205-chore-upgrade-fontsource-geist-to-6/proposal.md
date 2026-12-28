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
- **D3. Accept the new look of symbols.** The owner accepted the differences listed below.
  - _Rejected: staying on 5.3.1._ The symbols now match the text around them, and no line wraps differently on the compared pages.

### What looks different

Everything here is in the text of notes and project names. The app's own labels, English text and the Cyrillic of Russian, Ukrainian and Belarusian look the same, and so do all 604 characters that both versions draw.

- **Symbols:** Geist now draws 124 more characters that used to come from the system font: arrows, `≤ ≥ ≠ ∞ √`, fractions, circled digits, a few Greek letters and shapes. Arrows and filled circles change the most.
- **Vietnamese** text is about 0.5% narrower, and some Polish text is about 0.03 px wider, because the characters are split between the font files differently, which changes the kerning.
- **The hyphens U+2010 and U+2011 (non-breaking)** now come from the system font and are slightly shorter. Version 6 leaves them out of its `unicode-range`; 5.3.1 drew them as Geist's plain hyphen. A few special-width spaces change slightly for the same reason.

The comparison ran only in headless Chromium on macOS. Characters that come from the system font look different on other systems.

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
