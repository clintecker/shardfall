// Hot-seat: more than one human on one device. The turn loop has to hand the controls from
// one player to the next, run the rivals in between, keep each player's fog and dispatches to
// themselves, and know when a shared game is over.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from './helpers/sandbox.mjs';

const game = (opts, seed = 1) => {
  const g = createGame({ seed });
  g.start(opts);
  return g;
};

test('the first seats are the humans, and there are never more humans than sides', () => {
  const seats = opts => Array.from(game(opts).G.factions, f => f.human);
  assert.deepEqual(seats({ rivals: 3, humans: 2 }), [true, true, false, false]);
  assert.deepEqual(
    seats({ rivals: 1, humans: 4 }),
    [true, true],
    'asking for four players on a two-sided board gets you two'
  );
  assert.deepEqual(seats({ rivals: 2 }), [true, false, false], 'solo is the default');
});

test('a solo game behaves as it always did: rivals move, then it is your turn again', async () => {
  const g = game({ rivals: 2 });
  await g.call('endTurn');
  assert.equal(g.G.me, 0);
  assert.equal(g.G.turn, 2);
});

test('ending your turn passes the controls to the next human without advancing the turn', async () => {
  const g = game({ rivals: 2, humans: 2 });
  const p2flux = g.G.factions[1].flux;
  await g.call('endTurn');
  assert.equal(g.G.me, 1, 'player 2 is up');
  assert.equal(g.G.turn, 1, 'still turn 1: not everyone has moved');
  assert.equal(g.G.factions[1].flux, p2flux + g.call('income', 1), 'player 2 was paid');
  assert.ok(g.G.units.filter(u => u.owner === 1).every(u => !u.moved && !u.attacked));

  await g.call('endTurn');
  assert.equal(g.G.me, 0, 'the rival moved, and play came back to player 1');
  assert.equal(g.G.turn, 2);
});

test('the turn counter goes up once per round, however many humans are playing', async () => {
  for (const humans of [1, 2, 3, 4]) {
    const g = game({ rivals: 3, humans }, 9);
    for (let k = 0; k < humans * 3; k++) await g.call('endTurn');
    assert.equal(g.G.turn, 4, `${humans} humans: three rounds played`);
    assert.equal(g.G.me, 0);
  }
});

test('input acts for whoever is at the controls', async () => {
  const g = game({ rivals: 1, humans: 2 });
  await g.call('endTurn');
  const mine = g.G.units.find(u => u.owner === 1),
    theirs = g.G.units.find(u => u.owner === 0);
  g.call('clickTile', theirs.x, theirs.y);
  assert.equal(g.run('moves'), null, "player 2 cannot give orders to player 1's unit");
  g.call('clickTile', mine.x, mine.y);
  assert.ok(g.run('moves.size') > 0);
  const [x, y] = g.run('[...moves.values()][0]');
  g.call('clickTile', x, y);
  assert.deepEqual([mine.x, mine.y], [x, y]);
});

test('each player gets their own dispatches, written from their own point of view', () => {
  const g = createGame();
  g.arena();
  g.G.factions[1].human = true;
  const a = g.unit(0, 'mech', 4, 4);
  const d = g.unit(1, 'trooper', 5, 4, { hp: 1 });
  g.call('attack', a, d);
  assert.match(g.G.factions[0].log[0], /^Your Mech destroyed a Verdant Lattice Trooper/);
  assert.match(g.G.factions[1].log[0], /^Your Trooper was destroyed by the Helion Concord/);
  assert.equal(g.G.factions[2].log.length, 0, 'rivals keep no log');
  assert.equal(g.G.factions[1].news, 1, 'unread until they have had their turn');

  g.call('capture', g.unit(0, 'trooper', 7, 7)); // player 2's capital: their last city
  assert.equal(g.G.factions[0].log[1], 'You captured Capital 1.');
  assert.equal(g.G.factions[1].log[1], 'The Helion Concord took Capital 1 from you.');
  assert.equal(g.G.factions[1].log[0], 'Your last city has fallen.');
  assert.equal(g.G.factions[0].log[0], 'The Verdant Lattice has fallen.');
});

test('a shared game goes on while any human is alive, and skips the fallen', async () => {
  const g = createGame({ seed: 4 });
  g.arena();
  g.G.factions[1].human = true;
  g.call('capture', g.unit(1, 'trooper', 1, 1)); // player 2 takes player 1's only city
  assert.equal(g.G.factions[0].alive, false);
  assert.equal(g.G.over, false, 'player 2 is still playing');

  g.G.me = 1;
  await g.call('endTurn');
  assert.equal(g.G.me, 1, 'play skips the eliminated player and returns to player 2');
  assert.equal(g.G.turn, 2);
});

test('the game ends when the last human falls, and the best rival takes it', () => {
  const g = createGame();
  g.arena();
  g.G.factions[1].human = true;
  g.call('capture', g.unit(2, 'trooper', 1, 1));
  assert.equal(g.G.over, false);
  g.call('capture', g.unit(2, 'trooper', 7, 7));
  assert.equal(g.G.over, true);
  assert.equal(g.G.winner, 2, 'the Null Choir holds three cities');
});

test('a full four-player hot-seat game runs to the end with every seat played', async () => {
  const g = game({ rivals: 3, humans: 4, size: 9 }, 21);
  let guard = 0;
  const seats = new Set();
  while (!g.G.over) {
    assert.ok(++guard <= 4 * 31, 'the game must end');
    seats.add(g.G.me);
    await g.call('aiTurn', g.G.me); // each "human" is played by the AI for the test
    if (!g.G.over) await g.call('endTurn');
  }
  assert.equal(seats.size, 4);
  assert.ok(g.G.factions[g.G.winner].alive);
});

test('difficulty changes the rivals’ income, never a human’s', () => {
  for (const [diff, extra] of [
    ['easy', -1],
    ['normal', 0],
    ['hard', 1]
  ]) {
    const g = createGame();
    g.arena();
    g.G.diff = diff;
    g.G.factions[1].human = true;
    g.call('startTurn', 0);
    g.call('startTurn', 1);
    g.call('startTurn', 2);
    assert.equal(g.G.factions[0].flux, 53, `${diff}: you`);
    assert.equal(g.G.factions[1].flux, 52, `${diff}: the other human`);
    assert.equal(g.G.factions[2].flux, 52 + extra, `${diff}: a rival`);
  }
});

test('saves from before hot-seat existed are patched forward on load', () => {
  const g = game({ rivals: 2 });
  const old = JSON.parse(JSON.stringify(g.G));
  // the shape a 0.11 save had: one shared log, no seats, no difficulty, no seed
  old.log = ['Old news.'];
  delete old.me;
  delete old.diff;
  delete old.seed;
  old.factions.forEach(f => {
    delete f.human;
    delete f.log;
    delete f.news;
  });
  old.tiles.forEach(t => delete t.b);
  g.ctx.__old = old;
  const fixed = g.run('migrate(__old)');
  assert.equal(fixed.me, 0);
  assert.equal(fixed.diff, 'normal');
  assert.equal(fixed.seed, '');
  assert.deepEqual(
    Array.from(fixed.factions, f => f.human),
    [true, false, false]
  );
  assert.deepEqual([...fixed.factions[0].log], ['Old news.']);
  assert.equal(fixed.log, undefined);
  assert.ok(
    fixed.tiles.every(t => t.b >= 0 && t.b < 3),
    'homelands were assigned'
  );
  assert.equal(g.run('boardCode(__old)'), '', 'a board with no recorded seed has no code');
});
