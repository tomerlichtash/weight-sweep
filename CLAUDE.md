# weight-sweep

A framework-agnostic npm package: sweeps a variable font's weight through text without moving the line. TypeScript, no runtime dependencies, ESM only.

## Git

- Never commit on `main` (`.githooks/pre-commit` refuses). Feature branches `feat/…`, `fix/…`, `chore/…`, PRs squash-merged.
- Conventional Commits, enforced by `.githooks/commit-msg` and on the PR title in CI.
- Releases: release-please; merge the open `chore(main): release …` PR. That publishes to npm too, from `release-please.yml`: npm trusts that file name.
- A push to `main` deploys `site/` to GitHub Pages (`pages.yml`).

## Structure

- `src/core/` — works without a framework. `sweep.ts`: `sweep()`, its options, state, pointer and touch, the shared clock, following changes of text. `motion.ts`: waves and lens shapes, pure functions. `text.ts`: splitting and restoring the DOM, loading fonts, pinning widths. `css.ts`: the styles, added on first use. No colours: those are the user's.
- `src/element/`, `src/react/`, `src/vue/`, `src/svelte/` — one thin way in each, one file named after its export. Angular's is a directive to copy, in `examples/angular/src/weight-sweep.ts`: publishing one needs Angular's own build. Astro has none: `.astro` files use the tag.
- `src/helpers.ts` — what those share: `follow`, a sweep whose options may change.
- `style.css` — an empty leftover for old imports.
- `examples/` — the same page in every framework, in the browser and from a server. `examples.e2e.ts` is one spec for all of them; a new framework is a new target in `examples/playwright.config.ts`, not a new test.
- `site/` — the page for GitHub Pages, `pnpm site`. React, Tailwind and shadcn; its own theme is in `src/style.css`. The code under the examples is made in `snippets.js`, for every framework, and coloured as the page is built. The documentation at `/docs` is written in `docs/docs.md`; `docs.js` turns it into HTML at build time and fails on a broken anchor. Light and dark are `data-theme` on `<html>`, set by a script in the head that `vite.config.js` adds. `src/components/ui/` comes from the shadcn CLI: change it as little as possible. A link styled as a button needs `cn(buttonVariants(…))`.
- `site/llms.js` makes `llms.txt` and the documentation as Markdown; `site/og.mjs` (`pnpm site:og`) draws the picture of a shared link. `site/index.html` has the text for readers that run no scripts: keep it in step with the page.
- `bench/rivals/` — other libraries next to ours, `pnpm bench:rivals`. React Bits and Fancy are fetched at a pinned commit and never committed: React Bits' licence forbids it.
- `bench/`, `examples/`, `site/` — not published to npm.

## Rules

- No runtime dependencies. Framework code only in that framework's folder.
- The React, Vue and Svelte pieces call `sweep()` from the framework's own mount hook, never through `<weight-sweep>`: the tag splits its text before a framework takes over a page from a server, and that is a hydration mismatch in all of them. Not in `.astro` files, which nothing hydrates.
- `destroy` puts back the very text nodes it found: a framework still holds them.
- Nothing touches the DOM at import: the package must load on a server.
- Performance is the point. After a change to the clock, the writes or the pinning, run `pnpm bench` alone and update the README's table if it moved. For `pnpm bench:rivals`: the README, `site/docs/docs.md` and `site/src/components/Benchmark.tsx`.

## Verifying

- `pnpm check`, then `pnpm test:e2e` and `pnpm test:examples`, one after the other: they share `test-results/`. Layout and touch are only true in the browser tests; happy-dom has no layout.
