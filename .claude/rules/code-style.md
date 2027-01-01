---
paths:
  - "apps/**/*.{ts,tsx}"
  - "packages/**/*.ts"
---

# Code style

- Don't write comments that explain what the code does; rename or extract instead. Comment only on a constraint the code can't show, in one line.
- One React component per file, and the file is named after it: `FeedFilterForm` lives in `FeedFilterForm.tsx`. Pages are the exception: `FeedPage` of `pages/` lives in `Feed.page.tsx`. shadcn files in `shared/components/ui` are generated, so leave them as they are.
- A component that lays out form controls is named `<What it edits>Form`, e.g. `FeedFilterForm`, not `FeedFilterControls`.
- A helper about one feature's domain lives in that feature's `utils`, even when other features import it: note helpers go to `features/notes/utils/notes.utils.ts`. `shared/utils` is for helpers that belong to no feature.
