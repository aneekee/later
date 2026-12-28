# Proposal

## Why

Issue #201. ESLint 10 was left out of the dependency update in #195, because it is a major version. ESLint 9 is now the `maintenance` release line, so staying on it means missing fixes and new rules.

ESLint only runs at development time and in CI. No observable behavior changes, so it sets `skip_specs: true` and has a proposal and tasks only.

## What Changes

- **`eslint` 9.39.5 → 10.17.0 and `@eslint/js` 9.39.5 → 10.0.1** in `apps/api` and `apps/web`.
- **`@eslint/eslintrc` is removed from `apps/api`.** It converts old-format configs, and nothing in the repo imports it.

### Decisions

- **D1. Upgrade now, although the move to oxlint (#191) is still open.** The upgrade is small, and it doesn't make that move harder.
- **D2. No rule is turned off or relaxed for the upgrade.** ESLint 10 adds `no-unassigned-vars`, `no-useless-assignment` and `preserve-caught-error` to `js.configs.recommended`, and it counts JSX elements as references. If any of this reports something, the code is fixed. In the end it reports nothing.
- **D3. The plugins stay at their installed versions.** `typescript-eslint` 8.77.0, `eslint-plugin-react-hooks` 7.1.1, `eslint-plugin-react-refresh` 0.5.8, `eslint-plugin-prettier` 5.5.7 and `eslint-config-prettier` 10.2.0 all accept ESLint 10.

### Out of scope

- Moving to oxlint (#191).
- The other upgrades of #206: `@hookform/resolvers` (#202), `globals`, `@types/supertest` and `ts-loader` (#203), and `@fontsource-variable/geist` (#205).
- The 14 warnings that web lint already reports.
- Replacing the deprecated `tseslint.config()` helper in `apps/api/eslint.config.mjs` with `defineConfig()`. It still works.

## Capabilities

### New Capabilities

<!-- none: dependencies only (skip_specs) -->

### Modified Capabilities

<!-- none: dependencies only (skip_specs) -->

## Impact

- **apps/api, apps/web:** `package.json`. The ESLint configs and the source files don't change.
- **@later/types:** no change. It has no lint script.
- **prisma/schema.prisma:** no change and no migration.
- **Root:** `pnpm-lock.yaml`.
- **Prod:** nothing to run by hand.
