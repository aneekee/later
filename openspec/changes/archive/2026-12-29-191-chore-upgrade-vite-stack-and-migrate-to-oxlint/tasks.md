# Tasks

No specs change. Each group is one commit. Run them in order, because all three change `pnpm-lock.yaml`.

## 1. Vite 8.4.6

- [x] 1.1 Move `vite` to `^8.4.6` in `apps/web/package.json` and update `pnpm-lock.yaml` with changes from this upgrade only; verify that `pnpm --filter web list vite` shows 8.4.6
- [x] 1.2 Start the web app with `pnpm --filter web run dev`; verify in the browser that the sign-in page loads with no console errors, and that an edit to a component shows up without a full reload (revert the edit)
- [x] 1.3 Gate: `pnpm --filter api exec prisma generate`, `pnpm build` and `pnpm lint` pass

## 2. API: oxlint

- [x] 2.1 Outside the repo, save the ESLint baseline of both apps: the resolved config (`eslint --print-config` for `apps/api/src/main.ts`, and for `apps/web/src/App.tsx`, `src/shared/components/ui/sidebar.tsx` and one `*.api.ts` file) and the findings as JSON. Expected: 60 files and no findings in the API, 89 files and 14 warnings in the web app
- [x] 2.2 Add `oxlint` `^1.100.0` and `oxlint-tsgolint` `^7.1.2000` to `apps/api/package.json` and install; verify that `oxlint --version` runs in `apps/api`
- [x] 2.3 Generate `apps/api/.oxlintrc.json` with `@oxlint/migrate` 1.100.0, using `--type-aware`, `--with-nursery`, `--js-plugins=false` and `--details`. Then edit it by hand: only the rules that ESLint has on (D2), no `options.typeAware` (D4), and `no-unnecessary-condition` as an error (D6). Verify with `oxlint --print-config` against the 2.1 baseline: the only rules missing are the two API rules in D3 and `prettier/prettier`, and severities and options match
  - Note: three rules get their options written out, because oxlint's defaults are looser or stricter than ESLint's: `no-unused-vars` (oxlint lets names starting with `_` through), `no-irregular-whitespace` (skips templates, regexes and JSX text) and `no-constant-binary-expression` (also checks relational comparisons).
- [x] 2.4 Set `lint` in `apps/api/package.json` to `oxlint --type-aware src test && prettier --check "src/**/*.ts" "test/**/*.ts"`; verify that it checks the same 60 files as ESLint did
  - Note: both `lint` scripts also pass `--report-unused-disable-directives-severity=warn`, added at the owner's request. ESLint warned about unused disable comments by default, and oxlint doesn't.
- [x] 2.5 Replace the `eslint-disable` comment in `apps/api/src/auth/auth.types.ts` with its `oxlint-disable` form; verify that lint passes with it and fails without it
- [x] 2.6 Fix in the code whatever oxlint reports and ESLint didn't, and list it under this task (D7); verify that `pnpm --filter api lint` reports nothing, and run `pnpm --filter api test` if any source file changed
  - Nothing new: oxlint reported no findings, so no code changed.
- [x] 2.7 Add deliberate errors to a service in `apps/api/src`, one at a time: a promise that isn't awaited, an `any` passed as a typed argument, an unused variable and a badly formatted line; verify that `pnpm --filter api lint` fails on each, then revert them
- [x] 2.8 Delete `apps/api/eslint.config.mjs`, and remove `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-config-prettier`, `eslint-plugin-prettier` and `globals` from `apps/api/package.json`; verify that no `eslint` is left in `apps/api` outside `node_modules`
- [x] 2.9 `CLAUDE.md`: under Commands, say that lint is oxlint with type-aware rules, that the API's `lint` also checks formatting and `pnpm --filter api format` fixes it, and that rules are listed by name in each app's `.oxlintrc.json`
- [x] 2.10 Gate: `pnpm --filter api exec prisma generate`, `pnpm build` and `pnpm lint` pass

## 3. Web: oxlint

- [x] 3.1 Add `oxlint` and `oxlint-tsgolint` to `apps/web/package.json`, in the same versions as the API, and install
- [x] 3.2 Generate `apps/web/.oxlintrc.json` as in 2.3 and edit it by hand: the `react` plugin, `react/only-export-components` with the options of the `vite` preset that ESLint resolves to, `dist` ignored, and the five override blocks of `eslint.config.js`. Verify with `oxlint --print-config` and the 2.1 baseline: the only rules missing are the four in D3, and the severities, options and overrides match
  - Note: in oxlint, an override that sets only a severity resets the rule's options to oxlint's defaults, which hid the five `restrict-template-expressions` warnings. The overrides therefore repeat the options.
- [x] 3.3 Set `lint` in `apps/web/package.json` to `oxlint --type-aware .`; verify that it checks the same 89 files, `vite.config.ts` included
  - Note: 88 files once 3.7 deletes `eslint.config.js`, which was the 89th.
- [x] 3.4 Replace the `eslint-disable` comments in `apps/web/src/features/notes/hooks/useBatchedTier.ts` and `useNoteEditor.ts` with their `oxlint-disable` form; verify that lint passes with them and fails without them
- [x] 3.5 Compare the findings with the 2.1 baseline. The 14 known warnings may differ in number or line, so list the differences under this task. Fix every new error in the code (D7); verify that `pnpm --filter web lint` exits with 0
  - No differences: the same 14 warnings, in the same files, on the same lines. The only new error was in `eslint.config.js` itself, which 3.7 deletes, so no code changed.
- [x] 3.6 Add deliberate errors to `apps/web/src/App.tsx`, one at a time: a promise that isn't awaited, a hook called in a condition, a missing `useEffect` dependency and an exported constant object next to a component; verify that oxlint reports each as ESLint does, then revert them
- [x] 3.7 Delete `apps/web/eslint.config.js`, and remove `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh` and `globals` from `apps/web/package.json`; verify that `pnpm-lock.yaml` has no `eslint` package that only this repo's own config needed
- [x] 3.8 `apps/web/README.md`: remove the "Expanding the ESLint configuration" section and the mention of ESLint in the intro, both left over from the Vite template
- [x] 3.9 Check that the API image still builds with the new binaries: `docker build -f apps/api/Dockerfile.prod .` from the repo root
- [x] 3.10 Gate: `pnpm install --frozen-lockfile`, `pnpm --filter api exec prisma generate`, `pnpm build` and `pnpm lint` pass from a clean `node_modules`, so nothing depended on a package that ESLint brought in

## Workflow follow-up

- In the editor, replace the ESLint extension with the Oxc one (`oxc.oxc-vscode`) and turn its type-aware linting on.
- Squash-merge the PR as `191-chore-upgrade-vite-stack-and-migrate-to-oxlint`. There are no prod migrations or scripts to run.
