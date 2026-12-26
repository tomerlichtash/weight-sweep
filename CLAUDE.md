# weight-sweep

A framework-agnostic npm package: sweeps a variable font's weight through text without moving the line. TypeScript, no runtime dependencies, ESM only.

## Git

- Never commit on `main` (`.githooks/pre-commit` refuses). Feature branches `feat/…`, `fix/…`, `chore/…`, PRs squash-merged.
- Conventional Commits, enforced by `.githooks/commit-msg` and on the PR title in CI.
- Releases: release-please; merge the open `chore(main): release …` PR.

## Structure

- `src/index.ts` — `sweep()`: options, state, pointer and touch, the shared clock.
- `src/motion.ts` — waves and lens shapes, pure functions.
- `src/text.ts` — splitting and restoring the DOM, loading fonts, pinning widths.
- `style.css` — shipped as is. No colours: those are the user's.
- `demo/`, `bench/` — not published.

## Rules

- No runtime dependencies and no framework code. The README's recipes are tested in `test/frameworks.test.ts`.
- `destroy` puts back the very text nodes it found: a framework still holds them.
- Nothing touches the DOM at import: the package must load on a server.
- Performance is the point. After a change to the clock, the writes or the pinning, run `pnpm bench` alone and update the README's table if it moved.

## Verifying

- `pnpm check`, then `pnpm test:e2e`. Layout and touch are only true in the browser tests; happy-dom has no layout.
