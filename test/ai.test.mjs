// The rivals' judgment: what they are allowed to know, and what they do with it. Each test
// stages one small situation and checks one decision.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from './helpers/sandbox.mjs';

const VERDANT = 1; // a rival seat in the arena (seat 0 is the human)

function arena({ diff = 'normal', seed = 1, n = 11 } = {}) {
  const g = createGame({ seed });
  g.arena(n);
  g.G.diff = diff;
  return g;
}
const dark = (g, i, x, y) => (g.G.factions[i].explored[g.call('idx', x, y)] = 0);

test('fog of war binds the rivals on Recruit and Commander, not on Warlord', () => {
  for (const [diff, blind] of [
    ['easy', true],
    ['normal', true],
    ['hard', false]
  ]) {
    const g = arena({ diff });
    const gun = g.unit(VERDANT, 'cannon', 5, 5);
    g.unit(0, 'trooper', 8, 5);
    dark(g, VERDANT, 8, 5);
    assert.equal(g.call('targets', gun).length, blind ? 0 : 1, diff);
    assert.equal(g.call('sees', VERDANT, 8, 5), !blind, diff);
  }
});

test('a human is always bound by fog, whatever the difficulty', () => {
  const g = arena({ diff: 'hard' });
  dark(g, 0, 8, 5);
  assert.equal(g.call('sees', 0, 8, 5), false);
});

test('a fair rival walks toward a city it has seen, and goes exploring when it has seen none', async () => {
  const g = arena();
  const f = g.G.factions[VERDANT];
  g.call('placeCity', 5, 5, -1, false, 'Lure');
  const u = g.unit(VERDANT, 'trooper', 8, 8);
  // it knows only its own corner
  f.explored.fill(0);
  g.call('revealAround', VERDANT, 9, 9, 2);
  const before = f.explored.reduce((a, b) => a + b, 0);
  await g.call('aiUnit', u);
  assert.ok(
    f.explored.reduce((a, b) => a + b, 0) > before,
    'it stepped into the dark and saw more'
  );

  // now it has seen the outpost: it heads straight for it
  f.explored[g.call('idx', 5, 5)] = 1;
  u.moved = u.attacked = false;
  const d0 = Math.max(Math.abs(u.x - 5), Math.abs(u.y - 5));
  await g.call('aiUnit', u);
  assert.ok(Math.max(Math.abs(u.x - 5), Math.abs(u.y - 5)) < d0);
});

test('a badly wounded rival backs away from danger instead of trading blows', async () => {
  const g = arena();
  const hurt = g.unit(VERDANT, 'trooper', 5, 5, { hp: 3 });
  const foe = g.unit(0, 'mech', 6, 5);
  await g.call('aiUnit', hurt);
  assert.equal(foe.hp, 16, 'it did not attack');
  assert.ok(
    Math.max(Math.abs(hurt.x - foe.x), Math.abs(hurt.y - foe.y)) >= 2,
    'it stepped out of reach'
  );
});

test('on Recruit the same unit presses on regardless', async () => {
  const g = arena({ diff: 'easy' });
  g.call('placeCity', 8, 5, -1, false, 'Lure'); // something worth walking to, past the enemy
  const hurt = g.unit(VERDANT, 'trooper', 5, 5, { hp: 3 });
  const foe = g.unit(0, 'mech', 6, 5);
  await g.call('aiUnit', hurt);
  assert.equal(
    Math.max(Math.abs(hurt.x - foe.x), Math.abs(hurt.y - foe.y)),
    1,
    'still in its face'
  );
  assert.equal(hurt.x, 6, 'and one step nearer the outpost');
});

test('a wounded rival with nothing near it rests where it is', async () => {
  const g = arena();
  const hurt = g.unit(VERDANT, 'trooper', 5, 5, { hp: 3 });
  await g.call('aiUnit', hurt);
  assert.deepEqual([hurt.x, hurt.y, hurt.moved], [5, 5, false]);
  g.call('finishTurn', VERDANT);
  assert.equal(hurt.hp, 5, 'rested in the field: 2');
});

test('a wounded rival still takes a kill when one is on offer', async () => {
  const g = arena();
  const hurt = g.unit(VERDANT, 'mech', 5, 5, { hp: 5 });
  const prey = g.unit(0, 'trooper', 6, 5, { hp: 2 });
  g.unit(0, 'mech', 7, 7);
  await g.call('aiUnit', hurt);
  assert.ok(!g.G.units.includes(prey));
});

test('a rival parked on a city does not leave it for a melee kill', async () => {
  const g = arena();
  g.call('placeCity', 5, 5, -1, false, 'Prize');
  const u = g.unit(VERDANT, 'mech', 5, 5, { moved: true }); // arrived this turn: cannot capture yet
  const bait = g.unit(0, 'trooper', 6, 5, { hp: 1 });
  await g.call('aiUnit', u);
  assert.deepEqual([u.x, u.y], [5, 5], 'it stayed on the prize');
  assert.ok(g.G.units.includes(bait), 'the kill would have stepped it off the city');
  g.call('startTurn', VERDANT);
  await g.call('aiUnit', u);
  assert.equal(g.call('cityAt', 5, 5).owner, VERDANT, 'and captured it the next turn');
});

test('smart rivals fire their ranged units first', async () => {
  const g = arena();
  // created melee first: creation order would send the Trooper in before the Railgunner fires
  const melee = g.unit(VERDANT, 'trooper', 6, 5);
  const gun = g.unit(VERDANT, 'railgunner', 7, 5);
  const foe = g.unit(0, 'bulwark', 5, 5, { hp: 5 });
  g.G.factions[VERDANT].flux = 0; // nothing to buy: this test is about the shooting
  const order = [];
  g.ctx.__order = order;
  g.run(
    `{ const real = attack; attack = (a, d) => { __order.push(a.type); return real(a, d); }; }`
  );
  await g.call('aiTurn', VERDANT);
  assert.deepEqual(order.slice(0, 2), ['railgunner', 'trooper']);
  assert.ok(foe.hp < 5);
  assert.ok(melee.hp <= 10 && gun.hp === 8, 'the gun was out of reach of any reply');
});

test('rivals field at most one Medic for every three fighters', () => {
  const g = arena({ seed: 3 });
  const f = g.G.factions[VERDANT];
  f.techs.nanomed = 1;
  f.flux = 500;
  for (const [x, y] of [
    [3, 3],
    [3, 6],
    [6, 3]
  ]) {
    g.call('placeCity', x, y, VERDANT, false, `Depot ${x}${y}`);
    g.call('cityAt', x, y).level = 6; // plenty of supply
  }
  for (let round = 0; round < 12; round++) {
    g.call('aiTrain', VERDANT, 99);
    // walk the new units off the cities so the next round can train again
    let slot = 0;
    for (const u of g.G.units.filter(u => u.owner === VERDANT)) {
      u.x = slot % 11;
      u.y = 10 - ((slot / 11) | 0);
      slot++;
    }
  }
  const army = g.G.units.filter(u => u.owner === VERDANT),
    medics = army.filter(u => u.type === 'medic').length;
  assert.ok(army.length >= 12, `trained ${army.length}`);
  assert.ok(medics >= 1, 'it does train them');
  assert.ok(
    medics * 3 <= army.length - medics + 3,
    `${medics} medics for ${army.length - medics} fighters`
  );
});

test('a rival Medic walks to a wounded friend rather than toward the enemy', async () => {
  const g = arena();
  g.G.factions[VERDANT].techs.nanomed = 1;
  const medic = g.unit(VERDANT, 'medic', 8, 8);
  const friend = g.unit(VERDANT, 'trooper', 5, 8, { hp: 2 });
  g.unit(0, 'trooper', 1, 3);
  const d0 = Math.abs(medic.x - friend.x);
  await g.call('aiUnit', medic);
  assert.ok(Math.abs(medic.x - friend.x) < d0, 'it closed the distance to its patient');
});
