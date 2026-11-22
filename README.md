<h1 align="center">S H A R D F A L L</h1>

<p align="center">
  <b>Four future cultures. One broken slab of world. Thirty turns. Zero image files.</b><br>
  A turn-based conquest game for one commander, in one HTML file, in your browser.
</p>

<p align="center">
  <a href="https://github.com/clintecker/shardfall/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/clintecker/shardfall/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-f2b441">
  <img alt="Runtime dependencies: 1" src="https://img.shields.io/badge/runtime_dependencies-1-5fe0a0">
  <img alt="Build step: cat" src="https://img.shields.io/badge/build_step-cat-e85ad0">
  <img alt="Image assets: 0" src="https://img.shields.io/badge/image_assets-0-4fb4ff">
</p>

![A Helion Railgunner choosing between two Tidewright targets. The forecasts over them read 6 and 4 damage, no counter-attack.](docs/media/play-unit.jpg)

Somewhere above a city that has not noticed, four civilizations are fighting over a floating
square of real estate roughly the size of a chessboard and a half.

You are one of them. You have a Trooper, five flux, sixteen tiles you can see and a hundred
you cannot. There are outposts out there in the dark, and three other people who also want
them. One of those people is a hive mind. One of them grows its tanks. One of them is,
frankly, just rich. Up to three of them can be your friends, sitting next to you, waiting
for the laptop.

You have thirty turns. Go.

## Contents

- [Play it](#play-it)
- [Meet the neighbors](#meet-the-neighbors)
- [How to play, in sixty seconds](#how-to-play-in-sixty-seconds)
- [Five skies](#five-skies)
- [What is in the box](#what-is-in-the-box)
- [How it is made](#how-it-is-made)
- [Hacking on it](#hacking-on-it)
- [Documentation](#documentation)
- [Questions nobody asked](#questions-nobody-asked)
- [License](#license)

## Play it

**In your browser, right now:** <https://clintecker.github.io/shardfall/>

**From a clone.** Double-click `index.html`. That is not a figure of speech. There is no
build step between you and the game.

**The proper way.**

```bash
git clone https://github.com/clintecker/shardfall.git
```

```bash
cd shardfall && npm install && npm run dev
```

Then open <http://localhost:5173>.

**The original way.** Shardfall began life as a
[Claude artifact](https://claude.ai/artifact/Uv186B8dtPj42P5njqfAgL) and still ships as one.
That link opens for anyone the artifact has been shared with.

It plays with a mouse, a trackpad, a thumb, or nothing but a keyboard. There is a phone
layout, and it is rather good:

<p align="center">
  <img src="docs/media/phone.jpg" width="300" alt="Shardfall on a phone: a Tidewright capital with its training panel open">
</p>

## Meet the neighbors

![Every unit of every culture](docs/media/roster.jpg)

|                        | Who they are                                                                     | Their one unfair advantage                                                                                                             |
| ---------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 🟡 **Helion Concord**  | Solar-sail merchant priests who tithe every sunrise. Wear halos to work.         | **Dividend.** Their capital pays extra. They would like you to know this is not luck.                                                  |
| 🟢 **Verdant Lattice** | Gene-gardeners who grow their armor instead of forging it.                       | **Regrowth.** On their own ground, everything heals every turn. You will win a fight there, come back, and find it un-won.             |
| 🟣 **Null Choir**      | A machine collective that votes in a single voice. The vote is always unanimous. | **Fabricators.** Units cost less, because the factory is also the workforce. A Trooper costs one flux. One.                            |
| 🔵 **Tidewrights**     | Drift-city navigators raised on drowned worlds.                                  | **Tideborn.** They walk on water and see farther than you. You see a lagoon; they see a shortcut, and what is on the other side of it. |

Each culture owns a quarter of every map, and it looks like theirs: gold mesas, glowing
mushroom forests, a circuit board the size of a country, a coral reef.
[Read the full, mostly accurate field guide.](docs/WORLD.md)

## How to play, in sixty seconds

1. **Tap your Trooper. Tap a glowing tile.** You have explored. Well done.
2. **Find an outpost and park on it.** Next turn, capture it. Cities make flux.
3. **Spend flux.** Tap your capital to train units. Open Research to unlock better ones.
4. **Harvest** the glowing resources inside your borders to grow your cities.
5. **Tap a red tile to attack.** The game shows you the damage both ways before you commit,
   so every bad trade is one you chose.
6. **Take every rival city**, or have the highest score when turn 30 ends.

The game teaches the rest as you go, and saves itself after every turn. Prefer keys? Arrows
move a cursor, `Enter` taps, `E` ends the turn.
[Every rule and every number is written down](docs/GAMEPLAY.md), including the damage
formula and exactly how the rivals think.

## Five skies

Every game happens under one of five skies. A sky changes the light, the weather, the fog,
the reflections in every helmet and the mood of the whole war. It changes nothing about the
rules, and you will have a favorite anyway.

| Neon Storm                                                                          | Crimson Eclipse                                                                 |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| ![Neon Storm: rain and lightning over magenta and cyan](docs/media/skies-storm.jpg) | ![Crimson Eclipse: embers rising under a red sky](docs/media/skies-eclipse.jpg) |
| **Aurora Night**                                                                    | **Cloud Dawn**                                                                  |
| ![Aurora Night: snow falling through teal light](docs/media/skies-aurora.jpg)       | ![Cloud Dawn: pale, clear and bright](docs/media/skies-dawn.jpg)                |

(The fifth is Solar Dusk. It is in the hero shot at the top, being orange.)

## What is in the box

- **A complete little 4X.** Explore, expand, exploit, exterminate, be home for dinner.
  A whole war is thirty turns: one sitting.
- **Four cultures** that play differently and look nothing alike.
- **Seven units**, from the humble Trooper to the Arc Cannon, which hits from three tiles
  away and has a defense of zero (the operator knows), by way of the Medic, who cannot
  fight and does not need to.
- **Twelve technologies** in four branches, and never enough flux for all of them.
- **Rivals at three strengths.** Recruits march at you. Commanders play by exactly your
  rules, fog of war included, and play them well: they focus fire, pull the wounded back,
  and do not wander off a city they are about to take. Warlords cheat, and
  [say so](docs/GAMEPLAY.md#how-hard-they-play).
- **Hot-seat for up to four.** Pass the laptop. The game hides the board in between, so
  nobody sees your map but you.
- **Board codes.** Every map is a short code like `11B2-K7Q2ZD`. Send it to a friend and
  race the same land. "BANANA" is also a valid board.
- **Honest combat.** A forecast on every attack and no dice in the fighting. If you lose a
  unit, it was arithmetic.
- **Sound, made of nothing.** Every shot, capture and thunderclap is synthesized on the
  spot, and each sky has its own hum. There is still not one audio file in the repository.
- **Three board sizes, four terrain presets, five skies.** Sixty kinds of afternoon.
- **A free camera.** Orbit, tilt, zoom, pinch, twist. The board is a real 3D object and it
  is fun to just look at.
- **Everything animates.** Fog lifts tile by tile. Borders flow outward. Cities celebrate.
- **Playable from the keyboard alone**, with the tile under the cursor read out for screen
  readers.
- **Undo**, but only for moves that revealed nothing, so it can never be used to peek.
- **Autosave, a minimap, a tutorial coach, a reduced-motion mode** and a quality setting
  that looks after slow machines by itself.

## How it is made

With an unreasonable set of constraints, cheerfully accepted.

|                                  |                                                                                                                                                                                                   |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Runtime dependencies**         | One: [three.js](https://threejs.org/) r147, from a CDN                                                                                                                                            |
| **Image, model and audio files** | Zero. Textures are painted on canvases at startup. Soldiers are assembled from boxes. Sounds are oscillators.                                                                                     |
| **Framework**                    | None                                                                                                                                                                                              |
| **Bundler**                      | None. The build concatenates files in the order `index.html` lists them.                                                                                                                          |
| **Shipping format**              | One HTML file, about 300 kB, unminified                                                                                                                                                           |
| **Animation system**             | A few lines spliced into three.js's vertex shader. A unit's whole body is one mesh that walks, aims and recoils entirely on the GPU.                                                              |
| **Post-processing**              | HDR bloom, then depth of field, ambient occlusion, lens streaks, filmic tone mapping and a color grade in a single shader pass                                                                    |
| **Sound**                        | 21 effects and five ambient drones, each a few lines of Web Audio. A test renders every one offline to prove it is neither silent nor clipping, because nobody can listen to a headless browser.  |
| **Tests**                        | 85, in four seconds, with no browser: every rule, 108 generated maps, the rivals' judgment one decision at a time, hot-seat turn order, and 40 full games played by the AI and audited every turn |

The whole game is 25 plain JavaScript files sharing one global scope, like it is 2009, and
it is lovely. [The architecture doc explains why that was the right call](docs/ARCHITECTURE.md)
and what keeps it from turning into soup.
[The rendering doc explains how a page with no assets draws all this.](docs/RENDERING.md)

### A brief history of the art direction

Shardfall was built in conversation, one round of feedback at a time. The design reviews
were concise.

> "these graphics suck"
>
> "gotta be able to rotate the board. also improve the graphics"
>
> "100 more realistic and smooth and with defined cybervibes"
>
> "keep thinking of how to elevate the graphics"
>
> "very realistic and vibey"
>
> "the banners that go across the screen like YOUR MOVE are in the way"
>
> "do all of this"

Every one of those was correct. The [changelog](CHANGELOG.md) has the less quotable version.

## Hacking on it

```bash
npm run dev          # serve the source; edit, reload, repeat
```

```bash
npm test             # rules, map generation and whole-game simulations
```

```bash
npm run verify       # format check + static checks + tests + build (what CI runs)
```

```bash
npm run balance      # 200 AI-only games; who is overpowered this week?
```

```bash
npm run build        # dist/index.html and dist/shardfall.artifact.html
```

Every top-level name is a global, so the browser console is a cheat menu:

```js
G.factions[0].flux = 99; // be rich
G.factions[0].explored.fill(1); // lift the fog and watch the whole map rise
applyAtmo('eclipse'); // change the sky mid-game
sfx('cannon'); // annoy the cat
```

Want to add a unit, a technology, a sky, or a fifth culture of very polite crabs?
[DEVELOPMENT.md](docs/DEVELOPMENT.md) has a recipe for each, and
[CONTRIBUTING.md](CONTRIBUTING.md) says what a good pull request looks like.

## Documentation

| Read this                                | If you want to know                                                             |
| ---------------------------------------- | ------------------------------------------------------------------------------- |
| [**GAMEPLAY**](docs/GAMEPLAY.md)         | Every rule, every number, the damage formula, how the rivals think              |
| [**WORLD**](docs/WORLD.md)               | Who these people are and why their mushrooms glow                               |
| [**ARCHITECTURE**](docs/ARCHITECTURE.md) | How the code is organized, the shape of the game state, why there is no bundler |
| [**RENDERING**](docs/RENDERING.md)       | How a page with no assets draws a neon war zone                                 |
| [**DEVELOPMENT**](docs/DEVELOPMENT.md)   | Setup, commands, recipes, shipping, troubleshooting                             |
| [**ROADMAP**](docs/ROADMAP.md)           | Known issues, balance numbers, what is next, what is never                      |
| [**CHANGELOG**](CHANGELOG.md)            | What changed and when                                                           |

## Questions nobody asked

**Is this Polytopia?**
No. It is an original game in the same family: small maps, short wars, one more turn. If
you like that kind of game, you already know where everything is.

**Is it balanced?**
Better than it was, and we have receipts. The Verdant Lattice used to win 52% of simulated
four-way games; after 0.12 the four cultures run from 21% to 31%, and three-way games are
within three points of even. Duels are still lopsided.
[The roadmap has all three tables](docs/ROADMAP.md#balance) and says which culture to avoid
if you are playing your sister.

**What does it sound like?**
Honest answer: every effect was written as numbers and verified as numbers, and nobody has
listened to them yet. They might be great. They might be a fax machine. There are two
switches in the menu, and a [one-line fix](docs/DEVELOPMENT.md#adding-a-sound) for anything
that grates.

**Why three.js r147? That is from 2022.**
It is the last version whose post-processing add-ons could be loaded with a plain
`<script>` tag, and the game has to ship as one file with no bundler. The
[rendering doc](docs/RENDERING.md#why-r147) has the details and the regrets.

**Will it run on my phone?**
It has a phone layout, touch gestures and a quality setting that steps itself down when
frames get slow. It has not been profiled on a wide range of real phones, and we would
rather say so than promise. Try it and
[tell us](https://github.com/clintecker/shardfall/issues).

**Can I play against a friend?**
Yes, on the same device: set **Players on this device** to 2, 3 or 4 and pass it around. Or
on different devices, sort of: share a [board code](docs/GAMEPLAY.md#the-same-board), each
play the same map, and compare scores like civilized people. Online play is
[not coming](docs/ROADMAP.md#probably-never); there is no server, and that is a feature.

**Do the rivals cheat?**
Not on Recruit or Commander. They pay your prices and live under your fog. On Warlord they
can see the whole board and earn one more flux a turn, and the setup screen says so.

**Thirty turns is not enough.**
That is the idea.

## License

[MIT](LICENSE). Take it, change it, grow your own tanks.
