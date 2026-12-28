# Proposal

## Why

Issue #202. `@hookform/resolvers` 7 was left out of the dependency update in #195 because it is a major version. Its breaking changes are in resolvers we don't use, so the upgrade is cheap now, and staying on 5 only means missing fixes.

No observable behavior changes, so it sets `skip_specs: true` and has a proposal and tasks only.

## What Changes

- **`@hookform/resolvers` in `apps/web`:** 5.9.2 → 7.0.35. Its only use is `zodResolver` on the login page, which needs no edit.

### What the majors break

- [6.0.0](https://github.com/react-hook-form/resolvers/releases/tag/v6.0.0): the Effect resolver needs Effect 4.
- [7.0.0](https://github.com/react-hook-form/resolvers/releases/tag/v7.0.0): the TypeBox resolver needs `typebox` 1.x.

We use neither. The Zod resolver changed a little between the two versions: it reports errors in the keys of a record, it no longer empties Zod's own list of issues, and its Zod 4 type overloads come first. Our schema is two plain strings, so none of this reaches it. `zod` 4 and `react-hook-form` 7.94 are in the accepted ranges.

### Peer warnings

When `pnpm install` has to update the lockfile, it prints one peer warning for this package, before and after the upgrade, but about a different peer:

- **Before:** `ajv-formats@^2.1.1: found 3.0.1`. It goes away, because 7 accepts `ajv-formats` 3.
- **After:** `effect@^4.0.0: found 3.20.0`. `effect` is an optional peer that only the Effect resolver imports. pnpm fills it with the copy that `@prisma/config` brings for the API. It doesn't matter for us, and forcing Effect 4 would mean a dependency nobody uses.

### Out of scope

- The vulnerable `effect` 3.20.0 (#198). It stays in the lockfile through `@prisma/config` and as this package's optional peer.
- The other upgrades left out of #195, which have their own issues and branches.

## Capabilities

### New Capabilities

<!-- none: dependencies only (skip_specs) -->

### Modified Capabilities

<!-- none: dependencies only (skip_specs) -->

## Impact

- **apps/web:** `package.json`. Nothing under `src/` changes.
- **apps/api, @later/types:** no change.
- **prisma/schema.prisma:** no change and no migration.
- **Root:** `pnpm-lock.yaml`, only the `@hookform/resolvers` entries.
- **Prod:** nothing to run by hand.
