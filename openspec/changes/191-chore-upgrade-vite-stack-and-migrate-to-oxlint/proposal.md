# Proposal

## Why

Issue #191. Both apps lint with ESLint and `typescript-eslint`, while the tools around them have moved to oxlint. The TypeScript starters in the installed `@nestjs/schematics` 12.1.0 lint with `oxlint --type-aware`, in the CommonJS template as well as the ESM one. Oxlint's type-aware mode is stable and runs on its own TypeScript 7 compiler. `typescript-eslint` supports 7 only through an experimental backend, so it's one of the tools that hold back step 2 of #199. The Nest CLI and `ts-jest` are the others, and this change doesn't affect them.

Speed isn't a reason: lint takes about 3 s in the API and 4 s in the web app.

Linting runs only at development time and in CI. No observable behavior changes, so this change sets `skip_specs: true` and has a proposal and tasks only.

## What Changes

- **Vite stack:** `vite` 8.4.5 → 8.4.6. It's the only package of the stack that is behind: `@vitejs/plugin-react` 6.4.0, `@tailwindcss/vite` 4.3.5 and `tailwindcss` 4.3.5 are the latest versions.
- **`oxlint` 1.100 and `oxlint-tsgolint` 7.1 replace ESLint** in `apps/api` and `apps/web`. Each app gets an `.oxlintrc.json` in place of its `eslint.config.*`.
- **The same rules stay on**, with the same severities, options and per-file overrides, apart from the four in D3.
- **The API's `lint` script also runs `prettier --check`.** Today `eslint-plugin-prettier` does this inside ESLint. CI keeps calling `turbo run lint`, so `ci.yaml` doesn't change.
- **Removed:** `eslint`, `@eslint/js`, `typescript-eslint` and `globals` from both apps, `eslint-config-prettier` and `eslint-plugin-prettier` from the API, and `eslint-plugin-react-hooks` and `eslint-plugin-react-refresh` from the web app.
- **The three `eslint-disable` comments** become `oxlint-disable`.

### Decisions

- **D1. Both apps move, in one PR with a commit per app.**
  - _Rejected: only the web app._ The repo would keep two linters, two sets of rule names and all of the `typescript-eslint` dependencies.
  - _Rejected: a separate PR for the Vite upgrade._ Only a patch version is left of it, and it has its own commit.
- **D2. The current rules are carried over; neither the starter config nor oxlint's categories replace them.** Both apps use `strictTypeChecked`. Oxlint has no such preset, so each config lists its rules by name and turns the default `correctness` category off. The list is long, but it shows exactly what is on.
  - _Rejected: Nest's starter config._ It sets only two rules and turns `no-explicit-any` off.
  - _Rejected: turning whole categories on._ They don't match the presets, so findings unrelated to the move would come with it. New rules can be added later, on purpose.
  - _The cost:_ a rule that `typescript-eslint` adds to its preset later no longer arrives by itself.
- **D3. Four rules are dropped, because oxlint's rule list doesn't have them.**
  - `no-octal` (both apps): the TypeScript compiler already rejects old-style octal literals.
  - `@typescript-eslint/no-unused-destructure-type-properties` (both apps): nothing replaces it. It reports nothing today.
  - `react-hooks/config` and `react-hooks/gating` (web): they check the React Compiler's configuration, and the compiler isn't used here.
- **D4. Type-aware linting is turned on with `--type-aware` in the `lint` scripts, not with `options.typeAware` in the configs.** That option is allowed only in a root config. The per-app configs would count as nested, and fail, whenever oxlint runs from the repo root.
- **D5. The backend is `oxlint-tsgolint`,** the one that Nest's starters install. _Rejected: `tsrs`,_ the newer Rust backend. Switching later means changing one dependency.
- **D6. `no-unnecessary-condition` stays on as an error, although oxlint still marks it "nursery".** Both apps rely on it, and two of the three disable comments are for it. If it reports a false positive, that line gets a disable comment with the reason. The rule isn't turned off.
- **D7. If oxlint finds something ESLint didn't, the code is fixed.** No rule is relaxed to make the move pass. A fix that would change behavior stops the work, and the owner decides.
- **D8. Prettier stays the formatter.** `oxlint --fix` doesn't format, so formatting the API is `pnpm --filter api format`, which exists already.

### Out of scope

- TypeScript 7 in the workspaces (step 2 of #199). Builds stay on 6.0.3, so for now lint and build use different compilers.
- Vite+ (`vite-plus`), Vitest and Oxfmt.
- Checking the web app's formatting. Its lint doesn't do that today, and 14 files, all of them shadcn-style code in `shared/`, would fail.
- The 14 warnings that web lint already reports. They stay warnings.
- New rules, such as oxlint's `unicorn`, `import` or `jsx-a11y` plugins.
- The other web packages with a newer version (`@reduxjs/toolkit`, `radix-ui`, `react-redux`, `lucide-react`, `@hookform/resolvers`, `@types/node`).
- The root `pnpm.overrides`, even if removing ESLint leaves some of them unused.

## Capabilities

### New Capabilities

<!-- none: tooling only (skip_specs) -->

### Modified Capabilities

<!-- none: tooling only (skip_specs) -->

## Impact

- **apps/api:** `package.json`, `.oxlintrc.json` (new), `eslint.config.mjs` (deleted) and the comment in `src/auth/auth.types.ts`.
- **apps/web:** `package.json`, `.oxlintrc.json` (new), `eslint.config.js` (deleted), `README.md`, and the comments in `src/features/notes/hooks/useBatchedTier.ts` and `useNoteEditor.ts`.
- **Application code:** no other change is expected, but D7 may need small fixes. Oxlint hasn't been run on this code yet.
- **@later/types:** no change. It has no lint script.
- **prisma/schema.prisma:** no change and no migration.
- **Root:** `pnpm-lock.yaml` and `CLAUDE.md`.
- **Prod:** nothing to run by hand. The API image's build stage installs dev dependencies, so it will install oxlint's binaries for Alpine.
- **Editors:** the ESLint extension stops reporting. The Oxc extension replaces it.
