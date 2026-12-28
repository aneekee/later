# Proposal

## Why

Issue #203. Three small dev dependencies of the API were left out of the dependency update in #195, because each had a new major version. Two are cheap to upgrade, and the third, `ts-loader`, isn't used at all.

No observable behavior changes, so it sets `skip_specs: true` and has a proposal and tasks only.

## What Changes

Dev dependencies of `apps/api`:

- **`globals`:** 16.5.0 → 17.15.1. `eslint.config.mjs` uses its `node` and `jest` sets.
- **`@types/supertest`:** 6.0.3 → 7.2.1, which matches the `supertest` 7 we already run. Only `test/app.e2e-spec.ts` uses it.
- **`ts-loader`:** removed.

### Decisions

- **D1. Remove `ts-loader` instead of upgrading it.** It's a webpack loader, and the API builds with `tsc`: `nest-cli.json` sets no `builder` or `webpack` option, there is no webpack config, and nothing in the repo names the package outside `package.json` and the lockfile. For `@nestjs/cli` it's an optional peer.
  - _Rejected: upgrading to 10._ It needs TypeScript 7.1.2 or later, and `@nestjs/cli` 12.1.0 accepts only `ts-loader` 9.

### What the majors change

- [`globals` 17](https://github.com/sindresorhus/globals/releases/tag/v17.0.0) moves `audioWorklet` out of `browser`, which the API doesn't use. Between the two versions `jest` stays the same, and `node` loses `AsyncDisposableStack`, `DisposableStack` and `SuppressedError` and gains `QuotaExceededError` and `Temporal`. The API uses none of them.
- `@types/supertest` 7 adds types for `supertest.cookies` and makes two `expect` overloads generic. The calls in our e2e test fit both versions.

### What stays in the lockfile

`ts-loader` 9.6.2 is still in `pnpm-lock.yaml` and gets installed, now only as an optional peer of `@nestjs/cli`. pnpm keeps an optional peer that the lockfile already resolves, as it does for `webpack`. Most of the lockfile diff is those entries becoming `optional: true`.

### Out of scope

- Clearing the Nest CLI's optional webpack peers out of the lockfile. That means resolving the CLI again, which could move unrelated packages.

- ESLint 10 (#201) and `@fontsource-variable/geist` (#205), which have their own issues and branches.
- `globals` in `apps/web`, which is already on 17.

## Capabilities

### New Capabilities

<!-- none: dependencies only (skip_specs) -->

### Modified Capabilities

<!-- none: dependencies only (skip_specs) -->

## Impact

- **apps/api:** `package.json`. Nothing under `src/` or `test/` changes.
- **apps/web, @later/types:** no change.
- **prisma/schema.prisma:** no change and no migration.
- **Root:** `pnpm-lock.yaml`, only these three packages, and `optional: true` on what `ts-loader` brought in.
- **Prod:** nothing to run by hand.
