#!/usr/bin/env node
// End-to-end smoke test in a real (headless) browser with real WebGL.
//
//   npm run build && npm run test:e2e
//
// It checks what the unit tests cannot: that every script loads in order, three.js boots, the
// first frame is drawn, a turn can be played through the real input path, and nothing logs an
// error along the way. It runs once against the source page and once against the built file.
import { firstFrame, launch } from './browser.mjs';
import { writeBuild } from '../../scripts/build.mjs';

await writeBuild();
const { page, url, errors, close } = await launch();
let failed = false;
const ok = (cond, label) => {
  console.log(`${cond ? '✓' : '✗'} ${label}`);
  if (!cond) failed = true;
};

try {
  for (const [name, target] of [
    ['source page', url],
    ['built page', url + 'dist/index.html']
  ]) {
    console.log(`\n${name}  ${target}`);
    await page.goto(target);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForSelector('#cultures button');
    ok((await page.locator('#cultures button').count()) === 4, 'setup screen lists four cultures');

    // a full board code sets size, terrain and rivals in one go
    await page.fill('#optSeed', '9b3-smoke');
    const fromCode = await page.evaluate(() => [pick.size, pick.layout, pick.rivals, pick.seed]);
    ok(
      fromCode.join() === '9,balanced,3,SMOKE' &&
        (await page.getAttribute('#optSize button[data-v="9"]', 'aria-pressed')) === 'true',
      'typing a board code sets the board options'
    );
    await page.click('#optAtmo button[data-v="aurora"]');
    await page.click('#startBtn');
    await firstFrame(page);
    ok(true, 'WebGL scene drew its first frame');
    ok(
      (await page.evaluate(() => boardCode())) === '9B3-SMOKE',
      'the game reports the same code back'
    );

    const world = await page.evaluate(() => ({
      n: G.N,
      factions: G.factions.length,
      atmo: G.atmo,
      units: G.units.length,
      webgl2: GL.renderer.capabilities.isWebGL2,
      depth: GL.depth
    }));
    ok(
      world.n === 9 && world.factions === 4 && world.atmo === 'aurora',
      'setup choices reached the game'
    );
    ok(world.units === 4, 'every side starts with one unit');

    // Play one turn through the same functions the pointer handlers call.
    const moved = await page.evaluate(() => {
      const u = G.units.find(u => u.owner === 0);
      clickTile(u.x, u.y);
      const [x, y] = [...moves.values()][0];
      clickTile(x, y);
      return u.moved && u.x === x && u.y === y;
    });
    ok(moved, 'selecting a unit and clicking a highlighted tile moves it');

    // The keyboard alone: arrows put a cursor on the board, Enter taps the tile under it.
    await page.keyboard.press('Escape');
    await page.keyboard.press('ArrowUp');
    const cursor = await page.evaluate(() => ({ at: kcur, said: $('#sr').textContent }));
    await page.keyboard.press('Enter');
    const tapped = await page.evaluate(() => !!sel && !!kcur);
    ok(
      Array.isArray(cursor.at) && /^Column \d+, row \d+\. \S/.test(cursor.said) && tapped,
      'arrow keys move a tile cursor that is read aloud, and Enter selects with it'
    );
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    ok((await page.evaluate(() => kcur)) === null, 'Escape puts the cursor away');

    // Sound: nobody can listen to a headless browser, so render every effect offline and
    // check that it is a real signal, neither silent nor clipping.
    const audio = await page.evaluate(async () => {
      const out = { ctx: !!AU, sky: AU && AU.sky, bad: [] };
      for (const name of Object.keys(SOUNDS)) {
        const { peak, rms } = await soundCheck(name);
        if (!(peak > 0.03 && peak < 0.95 && rms > 0.001))
          out.bad.push(`${name} peak ${peak.toFixed(3)}`);
      }
      out.count = Object.keys(SOUNDS).length;
      return out;
    });
    ok(
      audio.ctx && audio.sky === 'aurora',
      'audio starts on the first click, with the ambience for the sky'
    );
    ok(
      audio.bad.length === 0,
      `all ${audio.count} sound effects render a signal${audio.bad.length ? ': ' + audio.bad : ''}`
    );

    // The seventh unit: its model builds and its portrait is not blank.
    const medic = await page.evaluate(() => {
      const c = portrait('medic', 'verdant', true);
      if (!c) return 0;
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let lit = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 40) lit++;
      return lit / (d.length / 4);
    });
    ok(
      medic > 0.03,
      `the Medic model renders (${(medic * 100).toFixed(0)}% of its portrait is drawn)`
    );

    // Announcements must stay out of the middle of the board: a compact plate under the top bar.
    const plate = await page.evaluate(() => {
      showBanner('Your move', 'Turn 1 of 30');
      const b = document.querySelector('#banner').getBoundingClientRect();
      const s = document.querySelector('#stage').getBoundingClientRect();
      return {
        top: (b.top - s.top) / s.height,
        bottom: (b.bottom - s.top) / s.height,
        wide: b.width / s.width
      };
    });
    ok(
      plate.top >= 0 && plate.bottom < 0.2 && plate.wide < 0.7,
      'announcements sit under the top bar, clear of the board'
    );

    await page.keyboard.press('Enter');
    await page.waitForFunction(() => G.turn === 2 && !busy, null, { timeout: 60_000 });
    ok(true, 'End turn runs the rivals and comes back on turn 2');

    for (const [btn, ov, closeBtn] of [
      ['#techBtn', '#techOv', '#techClose'],
      ['#helpBtn', '#helpOv', '#helpClose'],
      ['#menuBtn', '#menuOv', '#menuClose']
    ]) {
      await page.click(btn);
      const open = await page.locator(ov).isVisible();
      await page.click(closeBtn);
      ok(open && !(await page.locator(ov).isVisible()), `${ov} opens and closes`);
    }

    await page.reload();
    await page.waitForSelector('#resumeBtn');
    ok(
      await page.locator('#resumeBtn').isVisible(),
      'the game was saved and can be resumed after a reload'
    );

    // Hot-seat: two people, one device. The board must be covered whenever it changes hands.
    await page.click('#optRivals button[data-v="1"]');
    await page.click('#optHumans button[data-v="2"]');
    await page.click('#startBtn');
    await page.waitForSelector('#passOv:not([hidden])');
    const first = await page.textContent('#passTitle');
    await page.click('#passGo');
    await firstFrame(page);
    await page.keyboard.press('e');
    await page.waitForSelector('#passOv:not([hidden])');
    const second = await page.textContent('#passTitle');
    const seat = await page.evaluate(() => ({ me: G.me, viewer, turn: G.turn }));
    ok(
      first === 'Player 1' &&
        second === 'Player 2' &&
        seat.me === 1 &&
        seat.viewer === 1 &&
        seat.turn === 1,
      'hot-seat: ending a turn covers the board and hands it to the next player'
    );
    await page.click('#passGo');
    ok(!(await page.locator('#passOv').isVisible()), 'and that player uncovers it when ready');
  }
  ok(
    errors.length === 0,
    `no console errors${errors.length ? ':\n  ' + [...new Set(errors)].join('\n  ') : ''}`
  );
} catch (e) {
  failed = true;
  console.error(`✗ ${e.message}`);
  if (errors.length) console.error('  console:\n  ' + [...new Set(errors)].join('\n  '));
} finally {
  await close();
}
process.exit(failed ? 1 : 0);
