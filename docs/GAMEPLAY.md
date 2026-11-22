# How Shardfall plays

The complete rules, with every number. If this page and the game ever disagree, the game is
right and this page has a bug: each rule here is pinned by a test in
[`test/rules.test.mjs`](../test/rules.test.mjs), and the code lives in
[`src/js/rules.js`](../src/js/rules.js).

- [The short version](#the-short-version)
- [Winning](#winning)
- [The board](#the-board)
- [A turn](#a-turn)
- [Units](#units)
- [Moving](#moving)
- [Fighting](#fighting)
- [Cities](#cities)
- [Flux](#flux)
- [Research](#research)
- [The four cultures](#the-four-cultures)
- [The rivals](#the-rivals)
- [Playing with other people](#playing-with-other-people)
- [Controls](#controls)
- [Things the game does not tell you](#things-the-game-does-not-tell-you)

## The short version

You have 30 turns. Walk into the dark, sit on outposts until they are yours, spend flux on
soldiers and science, and either take every rival city or have the highest score when the
clock runs out.

## Winning

There are two ways for a game to end.

**Conquest.** The moment you own every rival's last city, you win. The moment you lose your
own last city, you lose, and the win goes to the surviving rival with the highest score.

**The clock.** When turn 30 ends, the living side with the highest score wins.

| Worth                   | Points |
| ----------------------- | ------ |
| Each city you hold      | 100    |
| Each level of each city | 40     |
| Each technology         | 30     |
| Each living unit        | 10     |
| Each kill               | 15     |
| Each tile you explored  | 2      |

So a fresh level-1 city is worth 140, and growing it to level 3 makes it 220.

A side with no cities scores zero and is out of the game; its army vanishes with it.

Exploring matters more than it looks. A fully explored 11×11 board is 242 points, which is
more than an extra city.

## The board

The board is a square grid: 9×9 (Skirmish), 11×11 (Standard) or 13×13 (Sprawl). Distance is
measured in king moves, so diagonals cost the same as straights. A unit "2 tiles away" might
be two steps east, or two steps diagonally.

Every tile is one of four terrains. Each culture has its own names and look for them, but
they work the same everywhere.

| Terrain    | Moving in                                                 | Defending on it | Notes                          |
| ---------- | --------------------------------------------------------- | --------------- | ------------------------------ |
| **Flats**  | Free                                                      | ×1              | May hold an algae bed          |
| **Grove**  | Ends your move                                            | ×1.25           | Can be harvested once          |
| **Ridge**  | Needs _Grav Rigs_; ends your move                         | ×1.5            | Sight +1. May hold an ore seam |
| **Liquid** | Needs _Hover Drives_ (or be a Tidewright); ends your move | ×1              |                                |

"Ends your move" only matters to Skimmers, the one unit that moves 2. Everyone else moves 1
and was stopping anyway.

### Terrain presets

| Preset      | What you get                                                        |
| ----------- | ------------------------------------------------------------------- |
| Balanced    | A bit of everything                                                 |
| Archipelago | Much more liquid. Tidewrights smile. Everyone else researches boats |
| Highlands   | Much more ridge. Slow, defensible, rich in ore                      |
| Wildwood    | About twice the groves. Cover everywhere                            |

### What every side is promised

However the dice fall, map generation guarantees that each capital:

- sits one tile in from a corner,
- has exactly **one ore ridge**, at least **two algae beds** and at least **one grove**
  among its eight neighbors, and no liquid,
- has a walkable road to the middle of the board for a plain Trooper with no research.

Neutral **outposts** are scattered across the rest (about one per 15 tiles), never closer
than 3 tiles to another city.

### Fog of war

You see what you have explored, permanently. Units reveal the tiles within 1 of them when
they arrive anywhere, 2 if they are standing on a ridge, +1 more with _Recon Satellites_,
and +1 more again if they are Tidewrights. Cities reveal their borders plus one tile.
Capturing a city reveals the land around it.

Explored tiles stay lit after your units leave, and you can see enemy units on any tile you
have explored. You cannot shoot at a tile you have never seen.

The rivals live under the same fog you do, unless you asked for
[Warlords](#how-hard-they-play).

## A turn

1. You collect flux from your cities, and all your units are readied.
2. You act, in any order: move and attack with units, capture, train, harvest, research.
3. You press **End turn**. Units that did nothing heal.
4. Each rival takes a full turn the same way.
5. The turn counter goes up.

Each unit may **move once and attack once** per turn, in that order: attacking ends the
unit's turn, so move first.

## Units

| Unit           | Cost | Attack | Defense | HP  | Move | Range | Unlocked by    |
| -------------- | :--: | :----: | :-----: | :-: | :--: | :---: | -------------- |
| **Trooper**    |  2   |   2    |    2    | 10  |  1   |   1   | From the start |
| **Skimmer**    |  3   |   2    |    1    | 10  |  2   |   1   | Thrusters      |
| **Railgunner** |  3   |   2    |    1    |  8  |  1   |   2   | Ballistics     |
| **Bulwark**    |  3   |   1    |    4    | 14  |  1   |   1   | Shielding      |
| **Medic**      |  4   |   1    |    1    |  8  |  1   |   1   | Nanomedics     |
| **Mech**       |  6   |   4    |    3    | 16  |  1   |   1   | Mechworks      |
| **Arc Cannon** |  7   |   4    |    0    |  8  |  1   |   3   | Siege Optics   |

Roughly: Troopers hold ground, Skimmers find things, Railgunners and Arc Cannons hurt people
who cannot hurt them back, Bulwarks refuse to die, Medics keep everyone else alive, and
Mechs are the answer to most questions that start with "how do I take that city".

**The Medic** is the one unit with a rule of its own. When you end your turn, every friendly
unit standing next to a Medic mends **3 HP**, whether or not it fought. A Medic does not mend
itself (two Medics will mend each other), and being next to two Medics is no better than
being next to one. It can fight, in the sense that a stapler can.

### Supply

Your army is capped. You can field

> **1 + (level + 1) for each city you own**

units. One level-1 capital supports 3. Grow it to level 2 and it supports 4. A second city
adds at least 2 more. If you lose a city your existing units stay, but you cannot train
replacements until you are back under the cap.

## Moving

Select a unit and its reachable tiles glow. A unit can step to any of the eight tiles around
it, if the terrain allows and nothing is standing there. Skimmers get two steps, as long as
the first one lands on flats.

A move can be **undone** (`Z`, or the Undo button) if it revealed nothing new. If it lifted
any fog, it is final. This means undo can never be used to peek.

## Fighting

Select a unit and anything it can hit glows red. Hover or tap a target to see the
**forecast**: the damage you will deal and the damage you will take, before you commit.

### The damage formula

```
damage = attack × (0.5 + 0.5 × attacker's health fraction) × 6 ÷ (1 + defense × cover)
```

rounded to the nearest whole number, and never less than 1.

- **Health matters.** A unit at full health hits at 100%. At half health, 75%. Nearly dead,
  just over 50%.
- **Cover** is ×1.5 on a ridge or inside your own city, ×1.25 in a grove, ×1 otherwise.
  Standing in a city only helps the side that owns it.
- **Counter-attacks** happen if the defender survives and the attacker is within the
  defender's range. They use the same formula at ×0.75, and they use the defender's health
  _after_ your hit landed.

Some worked examples, attacker at full health:

| Attacker   | Defender                  | Working             | Damage |
| ---------- | ------------------------- | ------------------- | :----: |
| Trooper    | Trooper in the open       | 2 × 6 ÷ (1 + 2)     |   4    |
| Trooper    | Trooper in a grove        | 12 ÷ (1 + 2 × 1.25) |   3    |
| Trooper    | Trooper on a ridge        | 12 ÷ (1 + 2 × 1.5)  |   3    |
| Mech       | Trooper in their own city | 24 ÷ (1 + 2 × 1.5)  |   6    |
| Arc Cannon | Bulwark on a ridge        | 24 ÷ (1 + 4 × 1.5)  |   3    |
| Trooper    | Arc Cannon anywhere       | 12 ÷ (1 + 0)        |   12   |

That last row is why Arc Cannons need bodyguards.

### After the shooting

- If a **melee** unit (range 1) kills its target, it steps into the vacated tile, provided
  it could legally walk there.
- Ranged units stay where they are.
- A range-2 or range-3 unit attacking from outside its target's range takes no
  counter-attack at all.

### Healing

A unit that **neither moved nor attacked** this turn heals when you end the turn:

- **2 HP** in the field,
- **4 HP** inside your own borders,
- doubled by _Nanomedics_.

On top of that, and whether or not the unit rested:

- **+3 HP** for standing next to a friendly **Medic**,
- **+2 HP** for a Verdant unit inside Verdant borders.

So a rested Verdant Mech at home, next to a Medic, with Nanomedics researched, gets
8 + 3 + 2 = 13 HP back in one turn. This is as annoying to fight as it sounds.

## Cities

### Capturing

To take a city (a neutral outpost or a rival's), a unit must **begin its turn standing on
it**. Walk on this turn; capture next turn. Capturing uses the unit's whole turn. You cannot
capture with a unit that has already moved or attacked.

Nothing stops a rival from shooting your unit off the tile in between. That is the game.

### Growing

Cities have a **level** and a **population**. A city at level _L_ needs _L + 1_ population
to reach the next level. Each new level:

- raises the city's income by 1 flux per turn,
- raises your supply cap by 1,
- pays a one-off 2 flux,
- and at **level 3**, pushes the city's borders out from the 3×3 around it to 5×5.

Borders never take tiles another city already claimed.

### Harvesting

Population comes from harvesting resources **inside that city's borders**.

| Resource  | Found on         | Needs           | Costs  | Gives         |
| --------- | ---------------- | --------------- | :----: | ------------- |
| Algae bed | Flats            | Hydroponics     | 2 flux | +1 population |
| Grove     | Any grove tile   | Grove Synthesis | 3 flux | +1 population |
| Ore seam  | Some ridge tiles | Excavation      | 4 flux | +2 population |

Each resource can be harvested once. A harvested grove stays a grove (and keeps its cover
bonus); it just cannot be harvested again.

### Training

![A capital selected, showing its level, growth, income and the units it can train](media/play-city.jpg)

Select one of your cities to train a unit there. You need the unit's tech, the flux, room
under your supply cap, and an empty city tile. New units appear in the city and **cannot act
until your next turn**.

## Flux

Flux is the only currency. You start with 5.

Each turn every city pays its **level**, and a capital pays **+1** on top. (A Helion capital
pays +1 more.) So one level-1 capital is 2 flux a turn; add a level-2 outpost and it is 4.

Flux buys units, research and harvests. There is no upkeep and no interest: flux in the bank
does nothing for you, and it is not worth points.

## Research

![The research screen: four branches of three technologies](media/play-research.jpg)

Twelve technologies in four branches of three. You must research a branch in order.

| Branch        | Tier 1                              | Tier 2                                   | Tier 3                                                         |
| ------------- | ----------------------------------- | ---------------------------------------- | -------------------------------------------------------------- |
| **Growth**    | **Hydroponics**: harvest algae beds | **Grove Synthesis**: harvest groves      | **Nanomedics**: train Medics; resting units heal twice as fast |
| **Mobility**  | **Thrusters**: train Skimmers       | **Hover Drives**: all units cross liquid | **Recon Satellites**: units see 1 tile farther                 |
| **Firepower** | **Ballistics**: train Railgunners   | **Shielding**: train Bulwarks            | **Siege Optics**: train Arc Cannons                            |
| **Industry**  | **Excavation**: harvest ore seams   | **Grav Rigs**: all units climb ridges    | **Mechworks**: train Mechs                                     |

A technology costs

> **tier × (3 + the number of cities you own)**

flux. With one city, tier 1 costs 4, tier 2 costs 8, tier 3 costs 12. With four cities they
cost 7, 14 and 21. Expanding makes science dearer, so there is a real choice between
researching early while it is cheap and grabbing land first.

## The four cultures

![The setup screen: choose a culture, a board, a terrain and a sky](media/setup.jpg)

Every culture starts with one technology and has one permanent trait. They also each own a
quarter of the map: see [WORLD.md](WORLD.md) for who these people are and why their
mushrooms glow.

| Culture             | Trait           | What it does                                                       | Starts with |
| ------------------- | --------------- | ------------------------------------------------------------------ | ----------- |
| **Helion Concord**  | **Dividend**    | Your capital yields +1 flux every turn                             | Excavation  |
| **Verdant Lattice** | **Regrowth**    | Units inside your borders mend 2 HP each turn, even after fighting | Hydroponics |
| **Null Choir**      | **Fabricators** | Units cost 1 flux less (never below 1)                             | Ballistics  |
| **Tidewrights**     | **Tideborn**    | Your units cross liquid from turn one and see 1 tile farther       | Thrusters   |

Some honest advice:

- **Helion** is the simplest to play well. Half as much income again from turn one, and
  Excavation means the ore ridge next to your capital is an immediate level-up.
- **Verdant** is the hardest to dislodge. Fight on your own ground whenever you can: inside
  your borders every trade heals back, outside them you are as mortal as anyone.
- **Null Choir** fields the cheapest army in the game. Troopers cost 1, and Railgunners are
  available from the first turn for 2. Fill your supply early and keep it full.
- **Tidewrights** see farther and walk on water, so they find the outposts first. On
  Archipelago they also reach places nobody else can follow for a dozen turns.

These traits were retuned in 0.12 after simulations showed the old ones were badly lopsided.
The numbers, and what is still uneven, are in [ROADMAP.md](ROADMAP.md#balance).

## The rivals

Rivals follow the same rules you do: same prices, same supply cap, same combat maths. How
much else they get depends on what you asked for on the title screen.

### How hard they play

| Setting       | Fog of war            | Income          | Tactics                        |
| ------------- | --------------------- | --------------- | ------------------------------ |
| **Recruit**   | Bound by it, like you | 1 less per turn | March forward. Never fall back |
| **Commander** | Bound by it, like you | Same as yours   | Everything in the list below   |
| **Warlord**   | See the whole board   | 1 more per turn | Everything in the list below   |

Commander is the default and the fair fight: nothing the rivals know or earn is anything you
do not. Warlord is honest about how it gets harder: they can see you, and they are a little
richer.

"Bound by fog" means what it means for you. A rival knows about a city, or one of your
units, only if it is on a tile that rival has explored. Until then it sends units to look.

### What a rival unit does

On Commander and Warlord a rival moves its ranged units first, so that whatever charges in
afterwards hits something already hurt. Then each unit, in turn:

1. **Captures** the city it is standing on, if it can.
2. If it is **parked on a city it does not own**, waiting to capture it next turn, it stays.
   It will shoot from there, but it will not take a melee kill, because a melee kill steps
   into the dead unit's tile and off the city.
3. Otherwise takes the **best attack** on offer. It loves a kill (worth triple), prefers
   whoever is closest to dying and anything with range, and will not attack at all if the
   counter-attack would kill it or hurt more than the attack does.
4. Otherwise **holds** if it is garrisoning its own city and can see enemies within 2 tiles.
5. If it is **badly hurt** (45% health or less) and had no attack worth making, it gets out
   of the way: it rests where it is if nothing can reach it, and otherwise backs off to the
   safest tile it can reach, preferring its own territory, where resting heals double.
6. A **Medic** walks to the friend who most needs it and stays beside them.
7. Otherwise it **walks** toward the nearest city it knows of and does not own (preferring
   neutral ones), or toward an intruder near its own cities, or into unexplored ground.
8. Then **attacks again** if the move brought something into range.

Recruits skip steps 2, 5 and 6, and move their units in the order they were built.

After its units, a rival trains what it can afford (favoring its most expensive fighter, and
never more than one Medic per three fighters), researches the next technology on its wish
list, harvests whatever it can pay for with 1 flux to spare, and trains again. The wish list
is shuffled when the game starts, but always broad before deep: every tier-1 technology,
then the tier 2s, then the tier 3s. That is why no two rivals field quite the same army, and
why none of them rushes Mechs.

The rivals are competent, not clever. They do not plan more than one move ahead, do not
bait, and do not gang up on whoever is winning. Beat them with focus fire, with patience,
and by killing the wounded before they can walk home.

## Playing with other people

### The same board

Every board has a **code**, like `11B2-K7Q2ZD`. It is in the menu while you play and on the
results screen afterwards. Type a code into **Board code** on the title screen and you get
that board again: the same land, the same outposts, the same starting corner and, if you
pick the same culture, the same rivals in the same seats.

The code reads as _size, terrain, rivals, dash, seed_: an 11×11 board, **B**alanced terrain
(**A**rchipelago, **H**ighlands, **W**ildwood), 2 rivals, and the dice `K7Q2ZD`. You can
also type any word you like as a seed and choose the rest yourself; "BANANA" is a perfectly
good board.

What a code fixes is the map. The rivals' decisions are not seeded, so two people on the
same board will have different wars. And the land does not depend on which culture you play,
so you and a friend can race the same map as different peoples and compare scores.

### The same device

![The hand-off screen: the board is covered until the next player says they are ready](media/hotseat.jpg)

Set **Players on this device** to 2, 3 or 4 for a hot-seat game. The players take the first
seats, any remaining sides are rivals, and each player takes a turn and then passes the
device on.

- When you end your turn, the game runs any rivals that come next, then **covers the board**
  and asks for the next player by number. Nothing is shown until they say they are ready, so
  nobody sees anybody else's map.
- Each player has their own fog of war, flux, research and dispatches. The hand-off screen
  lists what happened to you since your last turn.
- Player 1 chooses a culture. The other players are dealt theirs from the rest (it is on the
  hand-off screen and in the standings).
- The turn counter goes up once everyone has moved. Thirty turns is still thirty turns each.
- A player who loses their last city is out; the game carries on for the rest. It ends when
  one side is left, when no player is left, or when the clock runs out, and the winner is
  whoever the rules say it is, even if that is a rival.
- The tutorial coach stays out of shared games.

One wrinkle worth knowing: you only watch the rivals that move straight after you. What they
did after someone else's turn reaches you as dispatches.

## Controls

|                                   | Mouse                         | Touch            | Keyboard                           |
| --------------------------------- | ----------------------------- | ---------------- | ---------------------------------- |
| Select, move, attack              | Click                         | Tap              | Arrows move a cursor, `Enter` taps |
| Press an action-bar button        | Click                         | Tap              | `1` to `9`, left to right          |
| Pan                               | Drag                          | Drag             | `W` `A` `S` `D`                    |
| Orbit and tilt                    | Right-drag, or `Shift` + drag | Two-finger twist | `Q` `R` to spin                    |
| Zoom                              | Scroll                        | Pinch            |                                    |
| Zoom in on a spot                 | Double-click                  |                  |                                    |
| Jump the camera                   | Click the minimap             | Tap the minimap  |                                    |
| Fit the board on screen           | **Fit** button                | **Fit** button   | `F`                                |
| Next unit that can still act      | **Next unit**                 | **Next unit**    | `Space` or `N`                     |
| End turn                          | **End turn**                  | **End turn**     | `E`                                |
| Undo a move that revealed nothing | **Undo**                      | **Undo**         | `Z`                                |
| Research                          | **Research**                  | Research icon    | `T`                                |
| Menu                              | **☰**                        | **☰**           | `M`                                |
| Help                              | **?**                         | **?**            | `H` or `?`                         |
| Deselect, close a panel           |                               |                  | `Esc`                              |

**Playing from the keyboard.** The first arrow key puts a cursor on the board; after that
each press moves it one tile. The board is usually seen corner-on, so the arrows follow the
board's own rows and columns: up and down run along one edge, left and right along the
other. `Enter` does whatever a tap on that tile would do. The number keys press the buttons
of the action bar in order (so with a city selected, `1` trains the first unit on offer),
and small numbers appear on those buttons while the cursor is out. `Esc` deselects, and
pressed again puts the cursor away; so does moving the mouse. While the cursor is put away,
`Enter` ends the turn, as it always did.

The tile under the cursor is also announced to screen readers: its position, what stands on
it, the terrain, and the forecast if it is something you can attack.

The game saves itself to your browser after every turn. Close the tab; **Resume** will be
waiting on the title screen.

The **menu** has a quality switch (Auto, High, Low), toggles for weather, focus blur (depth
of field), soft shadows (ambient occlusion) and the coach tips, and two for **sound**:
effects and ambience. Every sound is synthesized on the spot; there are no audio files. Auto
quality steps down by itself if your machine is struggling. If your operating system is set
to reduce motion, the game drops its camera glides, pulsing and screen effects.

## Things the game does not tell you

- **The End turn button lights up** when none of your units has anything left to do.
- **A dot on the Research button** means you can afford something.
- **Capitals are not special to capture.** They fall exactly like outposts. Leave someone
  home.
- **Rivals can be eliminated early.** Take a rival's only city on turn 8 and their whole
  army disappears.
- **The first sign of an enemy is usually their border.** Territory outlines are visible on
  any explored tile.
- **A wounded rival will run.** On Commander and Warlord, a unit at 45% health or less
  walks home to heal. Finish it this turn or see it again at full health.
- **Recruit is not a tutorial.** It is the same game with slightly poorer, slightly braver
  rivals. If you are learning, it is the right place to start.
- **The cultures are closer than they were, not equal.** In simulated four-way games the win
  rates now run from about 21% to 31%, where 25% would be perfect.
  [ROADMAP.md](ROADMAP.md#balance) has the table; `npm run balance` prints the current one.
