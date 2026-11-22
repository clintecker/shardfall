'use strict';
/*
 * The rivals, and the turn loop that runs them.
 *
 * Each rival unit, in order: capture if it can, else take the best attack on offer, else walk
 * toward the nearest city it knows of and does not own (or an intruder near home, or
 * unexplored ground), then attack again if something came into range. After its units, a
 * rival trains, researches the next tech on its shuffled wish list, harvests what it can
 * afford, and trains again.
 *
 * How well they do it depends on the difficulty (DIFF in data.js). On every setting they pay
 * the player's prices. On Recruit and Commander they are also bound by fog of war: they know
 * only the cities and units on tiles they have explored (sees() in rules.js). On Commander
 * and Warlord they play `smart`: ranged units fire first, wounded units fall back to heal,
 * nobody abandons a city they are about to capture, and Medics follow the wounded.
 *
 * endTurn() is the only async function in the logic layer; it pauses briefly between rival
 * actions the player can see. It also runs hot-seat games: it plays every rival up to the
 * next human, then hands the controls over by setting G.me.
 */
function distMap(f, sx, sy) {
  const d = new Array(G.N * G.N).fill(99),
    q = [[sx, sy]];
  d[idx(sx, sy)] = 0;
  while (q.length) {
    const [x, y] = q.shift(),
      c = d[idx(x, y)];
    for (const [dx, dy] of DIRS) {
      const nx = x + dx,
        ny = y + dy;
      if (!inb(nx, ny)) continue;
      const k = idx(nx, ny);
      if (d[k] < 99 || !canEnter(f, G.tiles[k])) continue;
      d[k] = c + 1;
      q.push([nx, ny]);
    }
  }
  return d;
}
/* a short pause after anything the player at the controls can see, so the turn can be followed */
async function beat(x, y) {
  if (G.factions[me()].explored[idx(x, y)] && !reduce) await sleep(130);
}
/* How much the enemies u knows about could do to it next turn if it stood on (x, y). */
function danger(u, x, y) {
  const ghost = Object.assign({}, u, { x, y });
  let s = 0;
  for (const e of G.units)
    if (
      e.owner !== u.owner &&
      sees(u.owner, e.x, e.y) &&
      cheb(e.x, e.y, x, y) <= UT[e.type].rng + UT[e.type].mov
    )
      s += dmgCalc(e, ghost, false);
  return s;
}
/*
 * Picks and makes the best attack, if any is worth making. `hold` means the unit is standing
 * on a city it intends to capture: a melee kill would step it off the tile, so those are out.
 */
function aiAttack(u, hold) {
  const smart = diffOf().smart;
  let best = null,
    bs = 0;
  for (const t of targets(u)) {
    const d = dmgCalc(u, t, false),
      k = d >= t.hp;
    if (hold && k && UT[u.type].rng === 1) continue;
    const back = !k && cheb(u.x, u.y, t.x, t.y) <= UT[t.type].rng,
      r = back ? dmgCalc(smart ? Object.assign({}, t, { hp: t.hp - d }) : t, u, true) : 0;
    let s = d * (k ? 3 : 1) - r + (r >= u.hp ? -20 : 0) + 0.1;
    // smart rivals pile onto whoever is closest to dying, and go for the guns first
    if (smart && s > 0) s += (2 * Math.min(d, t.hp)) / t.hp + (UT[t.type].rng > 1 ? 1 : 0);
    if (s > bs) {
      bs = s;
      best = t;
    }
  }
  if (best) {
    attack(u, best);
    return true;
  }
  return false;
}
/*
 * A badly hurt unit gets out of the way. It rests where it is if nothing can reach it,
 * otherwise it steps to the safest tile in reach, preferring home ground (resting there
 * heals double). Returns true if the unit's turn is spoken for.
 */
function aiRetreat(u) {
  if (u.hp > UT[u.type].hp * 0.45) return false;
  if (targets(u).some(t => dmgCalc(u, t, false) >= t.hp)) return false; // a kill is always worth it
  if (!danger(u, u.x, u.y)) return true; // out of reach: stay put and mend
  const foes = G.units.filter(e => e.owner !== u.owner && sees(u.owner, e.x, e.y)),
    // lower is safer: expected damage, less a little for every tile of distance from the
    // nearest enemy (so it backs off even when it cannot get clean away) and for home ground
    risk = (x, y, k) =>
      danger(u, x, y) -
      0.6 * Math.min(4, ...foes.map(e => cheb(e.x, e.y, x, y))) -
      (tileFaction(G.tiles[k]) === u.owner ? 2 : 0);
  let best = null,
    bs = risk(u.x, u.y, idx(u.x, u.y));
  for (const [k, [x, y]] of reachable(u)) {
    const s = risk(x, y, k);
    if (s < bs) {
      bs = s;
      best = [x, y];
    }
  }
  if (!best) return false; // cornered: fight
  moveUnit(u, best[0], best[1]);
  return true;
}
/* Medics do not lead the charge. They walk to the friend who needs them most and stay close. */
function aiMedic(u) {
  const dm = distMap(G.factions[u.owner], u.x, u.y);
  let friend = null,
    best = 1e9;
  for (const o of G.units) {
    if (o.owner !== u.owner || o.type === 'medic') continue;
    const hurt = UT[o.type].hp - o.hp,
      w = dm[idx(o.x, o.y)] - (hurt > 0 ? 3 + hurt / 4 : 0);
    if (dm[idx(o.x, o.y)] < 99 && w < best) {
      best = w;
      friend = o;
    }
  }
  if (!friend) return false;
  if (cheb(friend.x, friend.y, u.x, u.y) === 1 && !danger(u, u.x, u.y)) return true;
  let to = null,
    bs = cheb(friend.x, friend.y, u.x, u.y) * 10 + danger(u, u.x, u.y);
  for (const [, [x, y]] of reachable(u)) {
    const s = Math.max(1, cheb(friend.x, friend.y, x, y)) * 10 + danger(u, x, y);
    if (s < bs) {
      bs = s;
      to = [x, y];
    }
  }
  if (to) moveUnit(u, to[0], to[1]);
  return true;
}
async function aiUnit(u) {
  const f = G.factions[u.owner],
    smart = diffOf().smart;
  if (canCapture(u)) {
    capture(u);
    await beat(u.x, u.y);
    return;
  }
  const here = cityAt(u.x, u.y),
    hold = smart && !!here && here.owner !== u.owner; // parked on a city to take it next turn
  if (aiAttack(u, hold)) {
    await beat(u.x, u.y);
    return;
  }
  if (hold) return;
  if (
    here &&
    here.owner === u.owner &&
    G.units.some(
      e => e.owner !== u.owner && sees(u.owner, e.x, e.y) && cheb(e.x, e.y, u.x, u.y) <= 2
    )
  )
    return;
  if (smart && (aiRetreat(u) || (u.type === 'medic' && aiMedic(u)))) {
    await beat(u.x, u.y);
    return;
  }
  const dm = distMap(f, u.x, u.y);
  let goal = null,
    best = 1e9;
  for (const c of G.cities) {
    if (c.owner === u.owner || !sees(u.owner, c.x, c.y)) continue;
    const d = dm[idx(c.x, c.y)];
    if (d >= 99) continue;
    const o = unitAt(c.x, c.y),
      w =
        d + (c.owner < 0 ? 0 : 1.5) + (o && o.owner === u.owner && o !== u ? 7 : 0) + Math.random();
    if (w < best) {
      best = w;
      goal = [c.x, c.y];
    }
  }
  for (const e of G.units) {
    if (e.owner === u.owner || !sees(u.owner, e.x, e.y)) continue;
    if (!G.cities.some(c => c.owner === u.owner && cheb(c.x, c.y, e.x, e.y) <= 3)) continue;
    for (const [dx, dy] of DIRS) {
      const x = e.x + dx,
        y = e.y + dy;
      if (inb(x, y) && dm[idx(x, y)] - 2 < best) {
        best = dm[idx(x, y)] - 2;
        goal = [x, y];
      }
    }
  }
  if (!goal) {
    // nothing known worth walking to: go and look. The jitter keeps scouts from bunching up.
    for (let k = 0; k < dm.length; k++) {
      if (f.explored[k] || dm[k] >= 99) continue;
      const w = dm[k] + Math.random() * 1.5;
      if (w < best) {
        best = w;
        goal = [k % G.N, (k / G.N) | 0];
      }
    }
  }
  if (!goal) return;
  const gm = distMap(f, goal[0], goal[1]);
  let bt = null,
    bsc = gm[idx(u.x, u.y)] * 10;
  for (const [k, [x, y]] of reachable(u)) {
    const s =
      gm[k] * 10 -
      (targets(u, x, y).length ? 4 : 0) -
      (G.tiles[k].t !== PLAIN ? 1 : 0) +
      Math.random();
    if (s < bsc) {
      bsc = s;
      bt = [x, y];
    }
  }
  if (bt) {
    moveUnit(u, bt[0], bt[1]);
    await beat(u.x, u.y);
  }
  const now = cityAt(u.x, u.y);
  if (aiAttack(u, smart && !!now && now.owner !== u.owner)) await beat(u.x, u.y);
}
function aiTrain(i, cap) {
  const f = G.factions[i];
  for (const c of G.cities) {
    if (c.owner !== i || unitAt(c.x, c.y)) continue;
    const army = G.units.filter(u => u.owner === i);
    if (army.length >= cap) return;
    const medics = army.filter(u => u.type === 'medic').length;
    const opts = Object.keys(UT).filter(
      t =>
        (!UT[t].tech || f.techs[UT[t].tech]) &&
        unitCost(i, t) <= f.flux &&
        // one Medic per three fighters is plenty; an army of them wins nothing
        (t !== 'medic' || army.length - medics >= 3 * (medics + 1))
    );
    if (!opts.length) return;
    const fighters = opts.filter(t => t !== 'medic').sort((a, b) => UT[b].cost - UT[a].cost);
    train(
      i,
      c,
      fighters.length && Math.random() < 0.55
        ? fighters[0]
        : opts[(Math.random() * opts.length) | 0]
    );
  }
}
async function aiTurn(i) {
  const f = G.factions[i],
    army = G.units.filter(u => u.owner === i);
  // smart rivals shoot before they charge, so the charge lands on something already hurt
  if (diffOf().smart) army.sort((a, b) => UT[b.type].rng - UT[a.type].rng);
  for (const u of army) {
    if (G.over || !f.alive) return;
    if (G.units.includes(u)) await aiUnit(u);
  }
  if (G.over) return;
  aiTrain(i, nCities(i) + 1);
  const next = f.pref.find(k => !f.techs[k] && (!TECHS[k].req || f.techs[TECHS[k].req]));
  if (next) research(i, next);
  for (let y = 0; y < G.N; y++)
    for (let x = 0; x < G.N; x++) {
      const h = harvestInfo(i, x, y);
      if (h && f.techs[h.tech] && f.flux >= h.cost + 1) harvest(i, x, y);
    }
  aiTrain(i, nCities(i) * 2 + 2);
}
/*
 * Ends the turn of whoever is at the controls, then keeps the game moving until a human has
 * to decide something: every rival in seat order takes its turn, the turn counter goes up
 * each time play passes seat 0, and the loop stops at the next living human. In a solo game
 * that is the same player again. In hot-seat it is someone else, and G.me changes: the
 * presentation layer notices on its next ui() and asks for the device to be passed.
 */
async function endTurn() {
  if (busy || !G || G.over) return;
  busy = true;
  UNDO = null;
  setSel(null);
  const was = me(),
    n = G.factions.length,
    upNext = G.factions[(was + 1) % n];
  finishTurn(was);
  cue('endturn', was);
  if (!upNext.human || !upNext.alive)
    showBanner('Rivals moving', 'Turn ' + G.turn + ' of ' + G.maxTurns, '#9fc6e6');
  for (let i = (was + 1) % n; !G.over; i = (i + 1) % n) {
    if (i === 0 && ++G.turn > G.maxTurns) {
      G.over = true;
      G.winner = leader();
      showEnd(true);
      break;
    }
    const f = G.factions[i];
    if (!f.alive) continue;
    startTurn(i);
    if (f.human) {
      G.me = i;
      if (i === was) showBanner('Your move', 'Turn ' + G.turn + ' of ' + G.maxTurns);
      cue('yourmove', i);
      break;
    }
    await aiTurn(i);
    if (f.alive && !G.over) finishTurn(i);
    ui();
  }
  busy = false;
  save();
  ui();
}
