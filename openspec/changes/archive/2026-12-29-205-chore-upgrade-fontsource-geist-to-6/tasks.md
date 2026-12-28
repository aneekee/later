# Tasks

No specs change. The group is one commit.

## 1. Geist 6

- [x] 1.1 On 5.3.1, record the build, lint and `tsc` results, and take screenshots, text widths and glyph metrics from the production build, to compare with
- [x] 1.2 In `apps/web/package.json`, move `@fontsource-variable/geist` to `^6.0.1` and update `pnpm-lock.yaml`; verify that the lockfile diff holds only this package
- [x] 1.3 Gate: `pnpm --filter api exec prisma generate`, `pnpm build` and `pnpm lint` pass (web lint has the same 14 warnings as before), and so does `tsc -b --force` in `apps/web`
- [x] 1.4 Serve the production build and open it in the browser: the WOFF2 requests succeed, and `document.fonts` shows `Geist Variable` as loaded
- [x] 1.5 Compare the login, feed and projects pages with 1.1 at the same viewport sizes (D2), with notes in Latin, Cyrillic and Vietnamese, and write every difference into the proposal. The login page has no changed pixels; the feed and projects pages differ only in the text listed there

## Workflow follow-up

- Squash-merge the PR as `205-chore-upgrade-fontsource-geist-to-6`. There are no prod migrations or scripts to run.
