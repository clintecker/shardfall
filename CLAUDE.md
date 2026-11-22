# Shardfall: notes for Claude

A single-page, turn-based strategy game. Plain JavaScript, no framework, no bundler, three.js
r147 from a CDN. Read `docs/ARCHITECTURE.md` before changing structure and `docs/RENDERING.md`
before touching anything in `src/js/gfx/`.

## Commands

- `npm run verify` — format check, static checks, tests, build. Run before every commit.
- `npm test` — rules, map generation and whole-game simulations (Node only, ~3 s).
- `npm run format` — Prettier. Run after editing; CI checks formatting.
- `npm run dev` — serve the source at http://localhost:5173.
- `npm run balance -- 1000` — AI-only win rates per culture. Run after any rules change.
  Add `rivals=1` or `rivals=2` for duels and three-way games, `diff=easy|hard` for the other
  rival settings.
- `npm run test:e2e` / `npm run screenshots` — need Playwright and take minutes in software GL.

## Rules of the codebase

- **Classic scripts, one global scope.** No `import`/`export` in `src/`. A new file needs a
  `<script>` tag in `index.html` in the right order; `npm run check` enforces it.
- **The logic layer is headless.** `data.js`, `world.js`, `rules.js`, `ai.js`, `input.js` must
  not touch the DOM or three.js. To make the screen react, push onto `fx` or call `mark()`.
- **Only `main.js` executes at load time.** Everything else declares.
- **Nobody is "player 0".** The side at the controls is `me()` (`G.me`); it changes every turn
  in hot-seat. Never write `G.factions[0]` or `owner === 0` outside `newGame()`.
- **Sound goes through `cue()`.** Rules queue `cue(name, who, x, y)`; only the presentation
  layer calls `sfx()`. New effects go in `SOUNDS` in `src/js/audio.js`.
- **A changed trait or unit means three balance tables.** `npm run balance -- 1000`, then again
  with `rivals=2` and `rivals=1`; update the table in `docs/ROADMAP.md`.
- **Every WebGL color goes through `lin()`** (r147 legacy color mode).
- **Rules, docs and tests move together.** A changed number changes `src/js/rules.js` or
  `data.js`, `test/rules.test.mjs` and `docs/GAMEPLAY.md` in the same commit.
- **Do not bump three.js.** It is pinned to 0.147.0 in `index.html` and `package.json` on
  purpose.
- Add a line to `CHANGELOG.md` under Unreleased for anything a player would notice.

## The published artifact

The game is also published as a Claude artifact:
https://claude.ai/artifact/Uv186B8dtPj42P5njqfAgL

To update it: `npm run verify`, then publish `dist/shardfall.artifact.html` with the Artifact
tool, passing that URL so the existing artifact is updated in place. Never hand-edit the
built file. The artifact host only allows scripts from a few CDNs (`npm run check` enforces
the list) and a 16 MB page.

The game is also deployed to GitHub Pages (https://clintecker.github.io/shardfall/) by
`.github/workflows/pages.yml` on every push to `main`.

## Verifying visual and audio work

There are no rendering unit tests. After a visual change, run `npm run test:e2e`, take
screenshots at desktop and phone width (`test/e2e/browser.mjs` has the launch flags that
make WebGL work headlessly), and look at them. CSS animations finish before a slow software
renderer can capture them: pause them with an injected style when screenshotting a transient
element. Sound cannot be heard in a headless browser: `soundCheck(name)` renders an
effect offline and returns its peak and RMS, and the smoke test asserts those for every effect.
Say plainly that sound was verified as a signal, not by ear.
