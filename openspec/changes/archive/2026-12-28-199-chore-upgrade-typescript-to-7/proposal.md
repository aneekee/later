# Proposal

## Why

Issue #199. The workspaces were on three TypeScript versions: 5.9.2 in the root, 5.9.3 in `apps/api` and `apps/web`, and 6.0.3 in `packages/types`. The goal is TypeScript 7, and the issue plans it in two steps: 6.0.x now, and 7 once the tools that use the old compiler API support it. On 2026-12-28 they don't:

- `ts-jest` 29.4.16, the latest, accepts `<7`.
- No Nest CLI release builds with TypeScript 7. The pull request for it (nestjs/nest-cli 3820) is an open draft.
- `typescript-eslint` 8.78.0 supports 7.1 only through an experimental backend, and still needs TypeScript 6 installed next to it.

So this change does step 1 and leaves the configs ready for step 2. No observable behavior changes, so it sets `skip_specs: true` and has a proposal and tasks only.

## What Changes

- **TypeScript:** all four workspaces declare `~6.0.3`.
- **`apps/web/tsconfig.json`:** `baseUrl` is removed. It's deprecated in 6 and an error in 7. `paths` was already relative.
- **`apps/api/tsconfig.json`:** gets `"types": ["node", "jest"]`, because `types` now defaults to `[]`, and `"rootDir": "./"`.

### Decisions

- **D1. Every workspace moves to 6.0.x, none to 7 yet.**
  - _Rejected for now: 7 next to 6 (`@typescript/native`) for `tsc` in web and `@later/types`._ The API would stay on 6, and the repo would have two compilers. It remains an option for step 2.
- **D2. The range is `~6.0.3`, not `^6.0.3`.** `typescript-eslint` accepts `<6.1.0`.
- **D3. `rootDir` is set explicitly in the API.** The issue expected the new default to be harmless, and for `nest build` it is. But `ts-jest` compiles file by file, and without `rootDir` every suite fails with TS5011. `./` keeps the `dist/src/main` layout that `start:prod` and the Docker image use.

### Out of scope

- TypeScript 7 itself (step 2 of #199), which waits for `ts-jest` and the Nest CLI.
- The Nest CLI 11 installs its own TypeScript 5.9.3 as a dependency. `nest build` uses the project's 6.0.3, so it isn't overridden. NestJS 12 (#200) replaces it.
- `test:debug` in `apps/api`, which already failed before this change: it runs pnpm's shell wrapper `node_modules/.bin/jest` with Node. `ts-node` itself works with 6.0.3.
- The unmet `ajv-formats` peer of `@hookform/resolvers`, which was there before (#202).
- Application code. Nothing under `apps/api/src` or `apps/web/src` changes.

## Capabilities

### New Capabilities

<!-- none: tooling only (skip_specs) -->

### Modified Capabilities

<!-- none: tooling only (skip_specs) -->

## Impact

- **apps/api:** `package.json` and `tsconfig.json`. The compiled output is byte-identical to the 5.9.3 build.
- **apps/web:** `package.json` and `tsconfig.json`.
- **@later/types:** `package.json`. The types don't change.
- **prisma/schema.prisma:** no change and no migration.
- **Root:** `package.json` and `pnpm-lock.yaml`.
- **Prod:** nothing to run by hand.
