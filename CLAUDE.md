# weight-sweep

A framework-agnostic npm package: sweeps a variable font's weight through text without moving the line. TypeScript, no runtime dependencies, ESM only.

## Git

- Never commit on `main` (`.githooks/pre-commit` refuses). Feature branches `feat/…`, `fix/…`, `chore/…`, PRs squash-merged.
- Conventional Commits, enforced by `.githooks/commit-msg` and on the PR title in CI.
- Releases: release-please; merge the open `chore(main): release …` PR.

## Structure

- `src/core/` — works without a framework. `sweep.ts`: `sweep()`, its options, state, pointer and touch, the shared clock, following changes of text. `motion.ts`: waves and lens shapes, pure functions. `text.ts`: splitting and restoring the DOM, loading fonts, pinning widths. `css.ts`: the styles, added on first use. No colours: those are the user's.
- `src/element/`, `src/react/`, `src/vue/`, `src/svelte/` — one thin way in each, one file named after its export.
- `src/helpers.ts` — what those share: `follow`, a sweep whose options may change.
- `style.css` — an empty leftover for old imports.
- `bench/` — not published to npm.

## Rules

- No runtime dependencies. Framework code only in that framework's folder.
- The React, Vue and Svelte pieces call `sweep()` from the framework's own mount hook, never through `<weight-sweep>`: the tag splits its text before a framework takes over a page from a server, and that is a hydration mismatch in all of them.
- `destroy` puts back the very text nodes it found: a framework still holds them.
- Nothing touches the DOM at import: the package must load on a server.
- Performance is the point. After a change to the clock, the writes or the pinning, run `pnpm bench` alone and update the README's table if it moved.

## Verifying

- `pnpm check`, then `pnpm test:e2e`. Layout and touch are only true in the browser tests; happy-dom has no layout.
