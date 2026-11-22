# Roadmap and known issues

What is wrong, what is missing, and what would be fun. Nothing here is promised.

- [Known issues](#known-issues)
- [Balance](#balance)
- [Not verified](#not-verified)
- [Done in 0.12](#done-in-012)
- [Next](#next)
- [Later](#later)
- [Probably never](#probably-never)

## Known issues

These are real, current and worth knowing before you file them.

| Issue                                                        | Detail                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **The cultures are closer, not equal**                       | Four-way games run from 21% to 31% where 25% would be fair, and duels are rougher. See [Balance](#balance).                                                                                                                                                                                                         |
| **Hot-seat players 2 to 4 cannot choose a culture**          | Player 1 picks; the rest are dealt theirs from what is left.                                                                                                                                                                                                                                                        |
| **In hot-seat you only watch the rivals who move after you** | What they do after another player's turn reaches you as dispatches, not as something you see.                                                                                                                                                                                                                       |
| **A board code fixes the map, not the war**                  | The rivals' decisions are not seeded, so the same code plays out differently each time. That is intended for sharing boards; it does mean a game cannot be replayed move for move.                                                                                                                                  |
| **Recruit and Warlord are tuned by feel**                    | Commander is the setting the balance table measures. The other two change the rivals' income by 1 and, for Warlord, lift their fog. Nobody has measured how much harder or easier that makes a game for a person. On Warlord the Tidewrights' extra sight is worth less, because the rivals already see everything. |
| **One save slot**                                            | There is one saved game. Abandoning it from the menu asks twice; starting a new game from the title screen while a save exists replaces it without asking.                                                                                                                                                          |
| **Rivals think one move ahead**                              | They retreat, focus fire and hold cities now, but they do not bait, do not coordinate between units beyond firing order, and do not gang up on the leader.                                                                                                                                                          |
| **Stale CSS**                                                | `styles.css` still carries some rules from earlier layouts that nothing uses. Harmless, but it makes the file longer than the interface it describes.                                                                                                                                                               |
| **Pinned to three.js r147**                                  | The last release with script-tag builds of the post-processing add-ons. Moving on means adopting a bundler. See [RENDERING.md](RENDERING.md#why-r147).                                                                                                                                                              |

## Balance

`npm run balance -- 1000` plays a thousand games with the AI in every seat, rivals set to
Commander. The tables as of version 0.12.0:

| Culture         | Four-way (fair: 25%) | Three-way (fair: 33%) | Duel (fair: 50%) |
| --------------- | :------------------: | :-------------------: | :--------------: |
| Helion Concord  |        21.8%         |         32.4%         |      39.4%       |
| Verdant Lattice |        30.8%         |         33.8%         |      53.9%       |
| Null Choir      |        26.7%         |         35.9%         |      49.3%       |
| Tidewrights     |        20.7%         |         31.3%         |      57.5%       |

For comparison, version 0.11.0 in four-way games: Helion 25.1%, Verdant 51.8%, Null Choir
10.7%, Tidewrights 12.4%. Verdant won more than the other three put together.

What changed in 0.12 to get here, each one tested alone and in combination:

| Culture     | Was                                       | Is                                                 |
| ----------- | ----------------------------------------- | -------------------------------------------------- |
| Helion      | Capital yields +2 flux                    | Capital yields +1 flux                             |
| Verdant     | Every unit mends 2 HP each turn, anywhere | Units inside Verdant borders mend 2 HP each turn   |
| Null Choir  | Units cost 1 less, never below 2          | Units cost 1 less, never below 1                   |
| Tidewrights | Cross liquid from turn one                | Cross liquid from turn one, and see 1 tile farther |

Nerfing Verdant alone did not work: with Regrowth weakened and nothing else changed, Helion
took over at 43%. The four had to move together.

What these numbers do and do not show:

- They measure the cultures **as the AI plays them**. A person who uses Skimmers to grab
  outposts early, or parks an army in a lagoon, plays a different game.
- Three-way games, the default, are now within three points of fair. That is inside the
  noise of a thousand games.
- **Duels are the weak spot.** Helion loses three duels in five and the Tidewrights win
  nearly that many. Seeing farther is worth more when there is only one enemy to find, and
  an extra flux a turn is worth less when there is nobody else to distract them.
- Four-way games still lean Verdant. Fighting at home is a bigger advantage on a crowded
  board, where everyone ends up fighting at somebody's home.

Ideas for the remaining gaps, cheapest first:

1. Scale Dividend with the size of the game: +1 normally, +2 in a duel.
2. Tideborn's extra sight only from liquid or from the coast, so it is strong where it is
   thematic and ordinary elsewhere.
3. Regrowth 2 at home becomes Regrowth 1 at home for a unit that attacked this turn.

A fix should come with a test that pins the new rule and all three tables here.

## Not verified

Things that have been built but not properly measured or tested. Treat claims about them
with suspicion until someone checks.

- **What the sound sounds like.** Every effect was written as numbers and checked as
  numbers: the automated test renders each one and confirms it is neither silent nor
  clipping. No person has listened to them yet. They may be lovely. They may be a fax
  machine. If one is grating, it is a one-line change in `SOUNDS`, and both kinds of sound
  have a switch in the menu.
- **Frame rate on real hardware.** Development and automated checks ran in a software
  renderer. The adaptive quality system exists because phones are expected to struggle, but
  nobody has profiled a real one.
- **Touch gestures.** Pinch, two-finger twist and drag are implemented and have not been
  exercised by an automated test or on a wide range of devices.
- **Safari and Firefox.** The automated checks run in Chromium only. Web Audio and WebGL
  both have per-browser quirks.
- **Screen readers.** The keyboard cursor announces the tile under it through a live
  region. Nobody has tried it with VoiceOver, NVDA or JAWS.
- **Hot-seat with real people.** The turn order, the hand-off screen and the per-player fog
  are tested by machine. Whether passing a laptop around is fun is not.
- **Color contrast.** Tuned by eye, not audited.
- **Long sessions.** Per-game GPU resources are disposed when a game ends; nobody has
  watched memory across twenty games in one tab, or across sixty hot-seat hand-offs, each of
  which rebuilds the board.

## Done in 0.12

Kept here for one release so that links to the old roadmap still make sense.

- [x] Fix the Verdant balance problem.
- [x] A keyboard cursor.
- [x] Rivals respect fog of war, and a difficulty setting.
- [x] Rivals retreat wounded units.
- [x] Sound, synthesized, with no asset files.
- [x] Seeded maps, as shareable board codes.
- [x] Hot-seat multiplayer.
- [x] More hardware: the Medic.
- [x] Publish to GitHub Pages.
- [x] Run the browser smoke test against the new features (still not in CI).

## Next

Small, clearly useful, and unblocked.

- [ ] Have a person listen to the sound and retune whatever is unpleasant.
- [ ] Even out duels (see [Balance](#balance)).
- [ ] Let every hot-seat player choose a culture.
- [ ] Run the browser smoke test in CI.
- [ ] Prune unused CSS, with a coverage report to prove what is unused.
- [ ] A volume slider instead of two switches.
- [ ] Replay the rivals' unseen moves at the start of a hot-seat player's turn.

## Later

Bigger, and each one changes the character of the game a little.

- [ ] **Music.** The ambience is a drone per sky. A slow generative score, still with no
      audio files, would be a different project and a good one.
- [ ] **Multiple save slots**, and a way to export a save as a file.
- [ ] **Fully seeded games.** Seed the rivals too, so a code plus a list of moves is a
      replay, and a bug report can be a code.
- [ ] **A replay.** `G` is small and serializable; record it each turn and play the war
      back at the end.
- [ ] **A text interface** over the same rules: "what can this unit reach", "where are my
      cities", read as lists. The step from "the cursor is spoken" to "the game is playable
      by ear".
- [ ] **Smarter rivals.** Plan two moves ahead, escort Arc Cannons, gang up on the leader.
- [ ] **Move to current three.js.** Means ES modules and a bundler that can still emit one
      inline script. Worth it if WebGPU or newer post-processing becomes interesting.
- [ ] **More hardware.** A transport. Something that flies.

## Probably never

- **Online multiplayer.** There is no server, and that is a feature.
- **Accounts, telemetry, ads.** The game does not know who you are and would like to keep
  it that way.
- **A fifth resource.** There is one currency. One is the right number of currencies.
