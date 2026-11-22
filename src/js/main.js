'use strict';
/*
 * Startup. Wires the buttons and overlays to the functions defined in the files above, then
 * calls start(). This is the only file that runs anything at load time besides declarations,
 * which is why it is loaded last.
 */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (b && !b.disabled) act(b.dataset.act, b.dataset.v);
});
$('#cultures').addEventListener('click', e => {
  const b = e.target.closest('.cult');
  if (b) {
    pick.culture = b.dataset.k;
    renderSetup();
  }
});
for (const [id, key, num] of [
  ['#optSize', 'size', 1],
  ['#optRivals', 'rivals', 1],
  ['#optLayout', 'layout', 0],
  ['#optAtmo', 'atmo', 0],
  ['#optDiff', 'diff', 0],
  ['#optHumans', 'humans', 1]
])
  $(id).addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    pick[key] = num ? +b.dataset.v : b.dataset.v;
    // a code names a size, a terrain and a number of rivals; change one and it is a new board
    if (['size', 'rivals', 'layout'].includes(key) && /-/.test($('#optSeed').value)) {
      $('#optSeed').value = pick.seed;
    }
    syncSetup();
    sfx('tick');
  });
/* A full code ("11B2-K7Q2ZD") sets the board options too; a bare seed only sets the dice. */
$('#optSeed').addEventListener('input', e => {
  const c = parseCode(e.target.value);
  pick.seed = c ? c.seed : '';
  if (c && c.size) Object.assign(pick, { size: c.size, layout: c.layout, rivals: c.rivals });
  syncSetup();
});
const open = id => {
    $(id).hidden = false;
  },
  shut = id => {
    $(id).hidden = true;
  },
  anyOpen = () => ['#techOv', '#helpOv', '#menuOv', '#endOv', '#passOv'].some(i => !$(i).hidden);
$('#startBtn').onclick = () => {
  let done = false;
  try {
    done = !!localStorage.getItem('shardfall-coached');
  } catch (e) {}
  audioOn(); // a click is the user gesture browsers want before they allow sound
  newGame(pick.culture, pick.size, pick.rivals);
  // the coach teaches one person; around a shared device it would just be in the way
  G.coach = done || pick.humans > 1 ? -1 : 0;
  // the next game is a new board unless a code is typed again
  pick.seed = '';
  $('#optSeed').value = '';
  enter();
  save();
};
$('#resumeBtn').onclick = () => {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.tiles) {
      audioOn();
      G = s;
      enter();
      return;
    }
  } catch (e) {}
  $('#resumeBtn').hidden = true;
};
$('#passGo').onclick = passDone;
$('#copyCode').onclick = async e => {
  const code = boardCode();
  try {
    await navigator.clipboard.writeText(code);
    e.target.textContent = 'Copied';
  } catch (x) {
    // no clipboard access (some embedded pages): select it so one keystroke copies it
    getSelection().selectAllChildren($('#menuCode'));
    e.target.textContent = 'Selected';
  }
};
$('#endBtn').onclick = endTurn;
$('#nextBtn').onclick = nextUnit;
$('#techBtn').onclick = () => {
  if (G && !busy && !G.over) {
    renderTech();
    open('#techOv');
  }
};
$('#techClose').onclick = () => shut('#techOv');
const showHelp = () => {
  $('#helpBody').innerHTML = helpHTML();
  open('#helpOv');
};
$('#helpBtn').onclick = showHelp;
$('#setupHelp').onclick = showHelp;
$('#helpClose').onclick = () => shut('#helpOv');
$('#menuBtn').onclick = () => {
  renderMenu();
  open('#menuOv');
};
$('#menuClose').onclick = () => shut('#menuOv');
$('#menuHelp').onclick = () => {
  shut('#menuOv');
  showHelp();
};
$('#infoBtn').onclick = () => $('#dock').classList.toggle('open');
$('#dockClose').onclick = () => $('#dock').classList.remove('open');
for (const id of ['#techOv', '#helpOv', '#menuOv'])
  $(id).addEventListener('click', e => {
    if (e.target === e.currentTarget) e.currentTarget.hidden = true;
  });
$('#setQuality').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  SET.quality = b.dataset.v;
  saveSet();
  renderMenu();
  applySet();
});
for (const id of ['#setFx', '#setSound'])
  $(id).addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const k = b.dataset.k;
    SET[k] = !SET[k];
    if (k === 'tips' && SET.tips && G && G.coach < 0 && !hotSeat()) {
      G.coach = 0;
      G.coachEnd = 0;
    }
    saveSet();
    renderMenu();
    applySet();
    applySound();
    ui();
  });
$('#coachSkip').onclick = () => {
  SET.tips = false;
  saveSet();
  ui();
};
$('#endView').onclick = () => {
  shut('#endOv');
  ui();
};
$('#endNew').onclick = toSetup;
let quitArm = 0;
$('#quitBtn').onclick = e => {
  if (Date.now() - quitArm < 4000) {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch (x) {}
    e.target.textContent = 'Abandon and start over';
    shut('#menuOv');
    toSetup();
  } else {
    quitArm = Date.now();
    e.target.textContent = 'Press again to abandon this game';
    setTimeout(() => {
      e.target.textContent = 'Abandon and start over';
    }, 4000);
  }
};
/*
 * Keyboard. W A S D pan the camera; the arrow keys move a tile cursor, Enter taps the tile it
 * is on, and the number keys press the buttons of the action bar in order. Between them the
 * whole game can be played without a pointer. Tab is left alone so focus can still travel.
 */
const KEYS = new Set(),
  PAN = { w: [0, 1], s: [0, -1], a: [-1, 0], d: [1, 0] },
  STEP = { arrowup: [0, 1], arrowdown: [0, -1], arrowleft: [-1, 0], arrowright: [1, 0] };
document.addEventListener('keydown', e => {
  if (!G || gameEl.hidden || e.target.closest('input,textarea') || e.ctrlKey || e.metaKey) return;
  const k = e.key.toLowerCase();
  if (k === 'escape') {
    if (anyOpen()) {
      // the hand-off and end screens are decisions, not panels: Escape does not dismiss them
      ['#techOv', '#helpOv', '#menuOv'].forEach(shut);
    } else if (sel) setSel(null);
    else dropCursor();
    return;
  }
  if (anyOpen()) return;
  if (e.target.closest('button') && (k === ' ' || k === 'enter')) return;
  if (STEP[k]) {
    e.preventDefault();
    moveCursor(STEP[k][0], STEP[k][1]);
  } else if (PAN[k]) {
    KEYS.add(k);
    e.preventDefault();
  } else if (k === 'enter') {
    // with the cursor out, Enter is a tap; otherwise it keeps its old job of ending the turn
    if (kcur) {
      tapTile(kcur[0], kcur[1]);
      hoverKey = '';
      speakTile(kcur[0], kcur[1]);
    } else endTurn();
  } else if (k === 'e') endTurn();
  else if (k === ' ' || k === 'n') {
    e.preventDefault();
    nextUnit();
    const u = kcur && sel && sel.kind === 'unit' && G.units.find(u => u.id === sel.id);
    if (u) {
      kcur = [u.x, u.y];
      speakTile(u.x, u.y);
    }
  } else if (k >= '1' && k <= '9') {
    const b = $('#ctx').querySelectorAll('[data-act]')[+k - 1];
    if (b && !b.disabled) b.click();
  } else if (k === 'q') rotVel = -1.7;
  else if (k === 'r') rotVel = 1.7;
  else if (k === 't') $('#techBtn').click();
  else if (k === 'f') fitView();
  else if (k === 'h' || k === '?') showHelp();
  else if (k === 'z') act('undo');
  else if (k === 'm') $('#menuBtn').click();
});
document.addEventListener('keyup', e => {
  KEYS.delete(e.key.toLowerCase());
});
window.addEventListener('blur', () => KEYS.clear());
// Browsers keep audio locked until the first click or key press; any of them will do.
for (const ev of ['pointerdown', 'keydown'])
  document.addEventListener(ev, audioOn, { passive: true });
// a hidden tab should not hum to itself
document.addEventListener('visibilitychange', () => {
  if (!AU) return;
  (document.hidden ? AU.ctx.suspend() : AU.ctx.resume()).catch(() => {});
});
function start(d) {
  renderSetup();
  if (d && d.G && d.G.tiles) {
    G = d.G;
    enter();
  }
  requestAnimationFrame(frame);
}
window.claude?.hot?.snapshot?.(() => ({ G: busy ? null : G }));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
