'use strict';
/*
 * Sound. There are no audio files: every effect is a few oscillators and a burst of filtered
 * noise, built on the spot with the Web Audio API, and the ambience under each sky is a slow
 * drone made the same way.
 *
 *  - audioOn() creates the audio context. Browsers only allow that after a click or a key
 *    press, so it is called from the Start and Resume buttons and from the first input.
 *  - sfx(name) plays one effect from SOUNDS. It is safe to call anywhere, any time: with no
 *    context, with sound switched off, or with an unknown name, it does nothing.
 *  - setAmbience(sky) cross-fades to the drone for a sky, or to silence.
 *
 * The rules never call this file. They push `cue` records onto the fx queue (see cue() in
 * data.js) and the renderer decides which of them the player at the controls should hear.
 *
 * Every voice takes the context and the output node as arguments, so the same code can be
 * rendered silently into an OfflineAudioContext. soundCheck() does that, and the browser test
 * uses it to prove each effect makes a signal that is neither silent nor clipping.
 */
let AU = null;

function audioOn() {
  if (AU) {
    if (AU.ctx.state === 'suspended') AU.ctx.resume().catch(() => {});
    return true;
  }
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return false;
    const ctx = new C(),
      master = ctx.createGain(),
      limit = ctx.createDynamicsCompressor(),
      fxBus = ctx.createGain(),
      ambBus = ctx.createGain();
    master.gain.value = 0.85;
    // a gentle limiter: a volley of shots in one frame must not clip
    limit.threshold.value = -14;
    limit.ratio.value = 6;
    fxBus.connect(master);
    ambBus.connect(master);
    master.connect(limit);
    limit.connect(ctx.destination);
    AU = { ctx, master, fxBus, ambBus, drone: null, sky: null, last: {} };
    applySound();
    if (G && !gameEl.hidden) setAmbience(G.atmo);
    return true;
  } catch (e) {
    AU = null;
    return false;
  }
}
/* The two switches in the menu. */
function applySound() {
  if (!AU) return;
  const t = AU.ctx.currentTime;
  AU.fxBus.gain.setTargetAtTime(SET.sfx ? 1 : 0, t, 0.03);
  AU.ambBus.gain.setTargetAtTime(SET.amb ? 1 : 0, t, 0.4);
}

/* ---------- the two bricks every sound is built from ---------- */

/* One oscillator with a pitch glide and a pluck envelope. */
function tone(ctx, out, t, { f, f2, type = 'sine', dur = 0.15, g = 0.2, a = 0.006, det = 0 }) {
  const o = ctx.createOscillator(),
    v = ctx.createGain();
  o.type = type;
  o.detune.value = det;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  v.gain.setValueAtTime(0.0001, t);
  v.gain.exponentialRampToValueAtTime(g, t + a);
  v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(v);
  v.connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
/* White noise, made once per context and reused. */
const NOISE = new WeakMap();
function noiseBuffer(ctx) {
  let b = NOISE.get(ctx);
  if (!b) {
    b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = b.getChannelData(0),
      r = rng(4242);
    for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
    NOISE.set(ctx, b);
  }
  return b;
}
/* A burst of noise through a sweeping filter: whooshes, thuds, explosions, rain. */
function hiss(
  ctx,
  out,
  t,
  { f = 1200, f2, q = 1, type = 'bandpass', dur = 0.2, g = 0.2, a = 0.005 }
) {
  const s = ctx.createBufferSource(),
    fl = ctx.createBiquadFilter(),
    v = ctx.createGain();
  s.buffer = noiseBuffer(ctx);
  s.loop = true;
  fl.type = type;
  fl.Q.value = q;
  fl.frequency.setValueAtTime(f, t);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  v.gain.setValueAtTime(0.0001, t);
  v.gain.exponentialRampToValueAtTime(g, t + a);
  v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl);
  fl.connect(v);
  v.connect(out);
  s.start(t, (t * 0.37) % 1.5);
  s.stop(t + dur + 0.03);
}
/* A run of notes, `gap` seconds apart. */
function notes(ctx, out, t, freqs, gap, o) {
  freqs.forEach((f, i) => tone(ctx, out, t + i * gap, Object.assign({ f }, o)));
}

/* ---------- the effects ---------- */

const SOUNDS = {
  /* interface */
  tick: (c, o, t) => tone(c, o, t, { f: 1250, dur: 0.045, g: 0.07, type: 'triangle' }),
  select: (c, o, t) => notes(c, o, t, [660, 990], 0.055, { dur: 0.09, g: 0.13, type: 'triangle' }),
  deny: (c, o, t) => notes(c, o, t, [150, 118], 0.07, { dur: 0.1, g: 0.12, type: 'square' }),
  undo: (c, o, t) => tone(c, o, t, { f: 880, f2: 440, dur: 0.14, g: 0.12, type: 'triangle' }),

  /* a turn */
  move: (c, o, t) => {
    hiss(c, o, t, { f: 500, f2: 1700, q: 1.4, dur: 0.17, g: 0.11 });
    tone(c, o, t, { f: 190, f2: 120, dur: 0.14, g: 0.12 });
  },
  train: (c, o, t) => {
    notes(c, o, t, [196, 196, 294], 0.08, { dur: 0.07, g: 0.13, type: 'square' });
    hiss(c, o, t + 0.24, { f: 2600, q: 3, dur: 0.12, g: 0.1 });
  },
  harvest: (c, o, t) => notes(c, o, t, [1320, 1760, 2640], 0.05, { dur: 0.22, g: 0.09 }),
  level: (c, o, t) => {
    notes(c, o, t, [523, 659, 784, 1047], 0.07, { dur: 0.26, g: 0.12, type: 'triangle' });
    hiss(c, o, t + 0.2, { f: 5000, f2: 9000, q: 6, dur: 0.4, g: 0.04 });
  },
  research: (c, o, t) => {
    notes(c, o, t, [392, 587, 784, 1175, 1568], 0.06, { dur: 0.3, g: 0.1 });
    notes(c, o, t, [196, 294], 0.18, { dur: 0.42, g: 0.07, type: 'triangle' });
  },
  endturn: (c, o, t) => notes(c, o, t, [330, 247], 0.11, { dur: 0.2, g: 0.11, type: 'triangle' }),
  yourmove: (c, o, t) => notes(c, o, t, [784, 1047], 0.1, { dur: 0.3, g: 0.13, type: 'triangle' }),

  /* a fight: three weights of gun, then what they do */
  shot: (c, o, t) => {
    tone(c, o, t, { f: 950, f2: 210, dur: 0.11, g: 0.14, type: 'square' });
    hiss(c, o, t, { f: 3200, f2: 900, q: 0.8, dur: 0.09, g: 0.13 });
  },
  rail: (c, o, t) => {
    tone(c, o, t, { f: 2100, f2: 260, dur: 0.2, g: 0.13, type: 'sawtooth' });
    tone(c, o, t, { f: 2130, f2: 250, dur: 0.2, g: 0.07, type: 'sawtooth', det: 14 });
    hiss(c, o, t, { f: 6000, f2: 1500, q: 2, dur: 0.14, g: 0.09 });
  },
  cannon: (c, o, t) => {
    tone(c, o, t, { f: 160, f2: 38, dur: 0.5, g: 0.34 });
    hiss(c, o, t, { type: 'lowpass', f: 2400, f2: 160, dur: 0.42, g: 0.24 });
    tone(c, o, t, { f: 1400, f2: 300, dur: 0.1, g: 0.08, type: 'sawtooth' });
  },
  kill: (c, o, t) => {
    hiss(c, o, t, { type: 'lowpass', f: 2800, f2: 110, dur: 0.6, g: 0.3 });
    tone(c, o, t, { f: 120, f2: 34, dur: 0.48, g: 0.3 });
    notes(c, o, t + 0.03, [900, 620, 410], 0.05, { dur: 0.08, g: 0.06, type: 'square' });
  },

  /* cities changing hands */
  capture: (c, o, t) => {
    notes(c, o, t, [523, 659, 784, 1047], 0.09, { dur: 0.34, g: 0.14, type: 'triangle' });
    tone(c, o, t + 0.27, { f: 1568, dur: 0.5, g: 0.06 });
  },
  rivalcap: (c, o, t) => notes(c, o, t, [392, 370], 0.12, { dur: 0.22, g: 0.07, type: 'triangle' }),
  lost: (c, o, t) => {
    notes(c, o, t, [440, 349, 262], 0.13, { dur: 0.36, g: 0.13, type: 'sawtooth' });
    tone(c, o, t, { f: 82, f2: 55, dur: 0.6, g: 0.2 });
  },

  /* the end */
  win: (c, o, t) => {
    notes(c, o, t, [523, 659, 784, 1047, 1319, 1568], 0.12, {
      dur: 0.5,
      g: 0.13,
      type: 'triangle'
    });
    notes(c, o, t + 0.72, [1047, 1319, 1568], 0, { dur: 1.3, g: 0.09 });
    tone(c, o, t + 0.72, { f: 131, dur: 1.3, g: 0.16 });
  },
  lose: (c, o, t) => {
    notes(c, o, t, [392, 349, 294, 233], 0.2, { dur: 0.5, g: 0.12, type: 'sawtooth' });
    tone(c, o, t + 0.6, { f: 73, f2: 49, dur: 1.2, g: 0.2 });
  },

  /* weather */
  thunder: (c, o, t) => {
    hiss(c, o, t, { type: 'lowpass', f: 900, f2: 60, dur: 1.5, g: 0.2, a: 0.04 });
    tone(c, o, t, { f: 70, f2: 30, dur: 1.2, g: 0.14, a: 0.05 });
  }
};
/* Rival actions the player can hear when they happen on ground the player can see. */
const PUBLIC_CUES = { shot: 1, rail: 1, cannon: 1, kill: 1, capture: 1, rivalcap: 1, lost: 1 };

function sfx(name) {
  if (!AU || !SET.sfx || !SOUNDS[name]) return;
  const now = AU.ctx.currentTime;
  // the same effect twice within a blink is one effect, louder; let it through once
  if (now - (AU.last[name] ?? -1) < 0.06) return;
  AU.last[name] = now;
  try {
    SOUNDS[name](AU.ctx, AU.fxBus, now + 0.004);
  } catch (e) {}
}
/* Called by the renderer for each `cue` the rules queued. `seen`: it happened on visible ground. */
function playCue(f, seen) {
  if (f.who === me() || (seen && PUBLIC_CUES[f.name])) sfx(f.name);
}

/* ---------- ambience ---------- */

/* One drone per sky: a root note, how bright it is, and how much weather is in it. */
const DRONES = {
  storm: { root: 55, cut: 380, wave: 'sawtooth', air: 0.05, airF: 2600, sway: 0.09 },
  dusk: { root: 65.4, cut: 520, wave: 'triangle', air: 0.022, airF: 700, sway: 0.05 },
  aurora: { root: 49, cut: 900, wave: 'sine', air: 0.014, airF: 5200, sway: 0.03 },
  eclipse: { root: 43.65, cut: 300, wave: 'sawtooth', air: 0.02, airF: 420, sway: 0.07 },
  dawn: { root: 73.4, cut: 1100, wave: 'triangle', air: 0.01, airF: 1500, sway: 0.04 }
};
function setAmbience(sky) {
  if (!AU || AU.sky === sky) return;
  const { ctx } = AU,
    t = ctx.currentTime;
  if (AU.drone) {
    const old = AU.drone;
    old.out.gain.setTargetAtTime(0, t, 0.5);
    setTimeout(() => old.stop(), 2500);
    AU.drone = null;
  }
  AU.sky = sky;
  const d = DRONES[sky];
  if (!d) return;
  try {
    const out = ctx.createGain(),
      lp = ctx.createBiquadFilter(),
      lfo = ctx.createOscillator(),
      depth = ctx.createGain(),
      air = ctx.createBufferSource(),
      airF = ctx.createBiquadFilter(),
      airG = ctx.createGain(),
      nodes = [lfo, air];
    out.gain.value = 0;
    out.gain.setTargetAtTime(1, t, 1.5);
    lp.type = 'lowpass';
    lp.frequency.value = d.cut;
    lp.Q.value = 0.7;
    // root, a fifth above, an octave above slightly sharp: a chord that slowly beats
    for (const [mul, det, g] of [
      [1, 0, 0.05],
      [1.5, -4, 0.022],
      [2, 7, 0.018]
    ]) {
      const o = ctx.createOscillator(),
        v = ctx.createGain();
      o.type = d.wave;
      o.frequency.value = d.root * mul;
      o.detune.value = det;
      v.gain.value = g;
      o.connect(v);
      v.connect(lp);
      o.start(t);
      nodes.push(o);
    }
    lfo.frequency.value = d.sway;
    depth.gain.value = d.cut * 0.45;
    lfo.connect(depth);
    depth.connect(lp.frequency);
    lfo.start(t);
    // the weather: rain hiss, wind, falling ash, depending on the filter
    air.buffer = noiseBuffer(ctx);
    air.loop = true;
    airF.type = 'bandpass';
    airF.frequency.value = d.airF;
    airF.Q.value = 0.6;
    airG.gain.value = d.air;
    air.connect(airF);
    airF.connect(airG);
    air.start(t);
    lp.connect(out);
    airG.connect(out);
    out.connect(AU.ambBus);
    AU.drone = {
      out,
      stop() {
        for (const n of nodes)
          try {
            n.stop();
          } catch (e) {}
        out.disconnect();
      }
    };
  } catch (e) {
    AU.drone = null;
  }
}

/*
 * Renders one effect offline and measures it. Used by the browser test: nobody can listen to a
 * headless browser, but a peak between "audible" and "clipping" is at least a real signal.
 */
async function soundCheck(name) {
  const C = window.OfflineAudioContext || window.webkitOfflineAudioContext,
    ctx = new C(1, 44100 * 2.5, 44100);
  SOUNDS[name](ctx, ctx.destination, 0.01);
  const d = (await ctx.startRendering()).getChannelData(0);
  let peak = 0,
    sum = 0;
  for (let i = 0; i < d.length; i++) {
    peak = Math.max(peak, Math.abs(d[i]));
    sum += d[i] * d[i];
  }
  return { peak, rms: Math.sqrt(sum / d.length) };
}
