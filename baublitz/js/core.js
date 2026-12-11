/* BAUBLITZ – Kern: Konstanten, Zufall, Rauschen, Sound, Eingabe */
'use strict';
const BB = window.BB = {};
/* Farben werden als sRGB angegeben und für die lineare Lichtberechnung umgerechnet */
(() => { const C = THREE.Color.prototype, sh = C.setHex, ss = C.setStyle; let d = 0;
  C.setHex = function (h) { sh.call(this, h); if (!d) this.convertSRGBToLinear(); return this; };
  C.setStyle = function (s) { d++; try { ss.call(this, s); } finally { d--; } if (!d) this.convertSRGBToLinear(); return this; };
  C.setSRGB = function (r, g, b) { this.setRGB(r, g, b); return this.convertSRGBToLinear(); };
})();
BB.G = 4;          // Rastergröße (Breite einer Bau-Zelle)
BB.H = 4;          // Höhe einer Etage
BB.PI = Math.PI;
BB.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
BB.lerp = (a, b, t) => a + (b - a) * t;
BB.smooth = t => t * t * (3 - 2 * t);
BB.angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
BB.rng = s => { let a = s | 0; return function () { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
BB.hash = (...v) => { let h = 2166136261; for (const x of v) { const s = String(x); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= 124; } return h >>> 0; };

/* ---------- Wertrauschen ---------- */
BB.makeNoise = seed => {
  const P = new Uint8Array(512), r = BB.rng(seed);
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
  const V = new Float32Array(256); for (let i = 0; i < 256; i++) V[i] = r() * 2 - 1;
  const n2 = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = BB.smooth(xf), v = BB.smooth(yf);
    const a = V[P[(P[xi & 255] + yi) & 255]], b = V[P[(P[(xi + 1) & 255] + yi) & 255]];
    const c = V[P[(P[xi & 255] + yi + 1) & 255]], d = V[P[(P[(xi + 1) & 255] + yi + 1) & 255]];
    return BB.lerp(BB.lerp(a, b, u), BB.lerp(c, d, u), v);
  };
  n2.fbm = (x, y, o = 4) => { let s = 0, a = 1, f = 1, n = 0; for (let i = 0; i < o; i++) { s += n2(x * f, y * f) * a; n += a; a *= .5; f *= 2.03; } return s / n; };
  return n2;
};

/* ---------- Sound (eigene Synth-Klänge) ---------- */
BB.vol = 1;
BB.snd = (k, dist = 0) => {
  if (!window.K || !K.ac()) return;
  const v = BB.vol * Math.max(0, 1 - dist / 140);
  if (v <= .02) return;
  const T = K.tone, N = K.noise;
  switch (k) {
    case 'pistol': N(.09, .22 * v, 2600); T(520, .06, .05 * v, 'square', 0, 160); break;
    case 'smg': N(.06, .16 * v, 3200); T(700, .04, .035 * v, 'square', 0, 250); break;
    case 'ar': N(.11, .24 * v, 2000); T(260, .08, .06 * v, 'sawtooth', 0, 90); break;
    case 'shotgun': N(.32, .42 * v, 1300); T(120, .25, .14 * v, 'sawtooth', 0, 40); break;
    case 'sniper': N(.5, .45 * v, 1700); T(900, .18, .07 * v, 'square', 0, 90); break;
    case 'rocket': N(.4, .25 * v, 600); T(200, .4, .08 * v, 'sawtooth', 0, 500); break;
    case 'boom': N(.9, .55 * v, 500); T(70, .7, .25 * v, 'sawtooth', 0, 25); break;
    case 'empty': T(1400, .03, .03 * v, 'square'); break;
    case 'reload': T(500, .05, .05 * v, 'square'); T(800, .05, .05 * v, 'square', .25); break;
    case 'pick': N(.07, .16 * v, 1800); T(330, .06, .07 * v, 'triangle', 0, 200); break;
    case 'wood': N(.08, .2 * v, 900); T(180, .08, .1 * v, 'triangle', 0, 120); break;
    case 'stone': N(.09, .22 * v, 2500); T(420, .05, .06 * v, 'square', 0, 300); break;
    case 'metal': T(880, .18, .06 * v, 'square', 0, 760); T(1320, .14, .04 * v, 'triangle'); break;
    case 'build': T(260, .06, .08 * v, 'square', 0, 520); N(.05, .1 * v, 1500); break;
    case 'break': N(.25, .3 * v, 800); T(140, .2, .1 * v, 'sawtooth', 0, 60); break;
    case 'hit': T(1700, .04, .07 * v, 'square'); break;
    case 'head': T(2100, .05, .08 * v, 'square'); T(2800, .06, .06 * v, 'square', .04); break;
    case 'shield': T(1200, .06, .05 * v, 'sine', 0, 1600); break;
    case 'hurt': T(220, .12, .12 * v, 'sawtooth', 0, 110); break;
    case 'elim': [523, 784, 1046].forEach((f, i) => T(f, .14, .08 * v, 'square', i * .07)); break;
    case 'chest': [659, 784, 988, 1318].forEach((f, i) => T(f, .2, .06 * v, 'triangle', i * .06)); break;
    case 'pickup': T(700, .06, .06 * v, 'triangle', 0, 1100); break;
    case 'heal': [440, 554, 659].forEach((f, i) => T(f, .2, .05 * v, 'sine', i * .1)); break;
    case 'jump': T(260, .08, .03 * v, 'triangle', 0, 420); break;
    case 'land': N(.08, .12 * v, 600); break;
    case 'step': N(.03, .03 * v, 700); break;
    case 'glide': N(.6, .08 * v, 500); break;
    case 'zone': T(180, .9, .09 * v, 'sine', 0, 120); T(240, .9, .06 * v, 'sine', .2, 160); break;
    case 'win': [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => T(f, .32, .09 * v, 'triangle', i * .11)); break;
    case 'lose': [392, 330, 262].forEach((f, i) => T(f, .35, .09 * v, 'sawtooth', i * .18)); break;
    case 'click': T(660, .05, .05 * v); break;
    case 'ready': T(880, .08, .06 * v, 'square'); T(1175, .12, .06 * v, 'square', .08); break;
    case 'horn': T(196, .5, .1 * v, 'sawtooth'); T(247, .5, .08 * v, 'sawtooth'); break;
  }
};

/* ---------- Eingabe ---------- */
BB.input = (() => {
  const I = { keys: {}, down: {}, mouse: { dx: 0, dy: 0, l: false, r: false, lDown: false, wheel: 0 }, locked: false, touch: matchMedia('(pointer:coarse)').matches || ('ontouchstart' in window && navigator.maxTouchPoints > 0) };
  I.pressed = k => { const v = I.down[k]; I.down[k] = false; return !!v; };
  addEventListener('keydown', e => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    const k = e.code;
    if (!I.keys[k]) I.down[k] = true;
    I.keys[k] = true;
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'F1', 'F2', 'F3', 'F4'].includes(k)) e.preventDefault();
  });
  addEventListener('keyup', e => { I.keys[e.code] = false; });
  addEventListener('blur', () => { I.keys = {}; I.mouse.l = I.mouse.r = false; });
  addEventListener('mousemove', e => { if (I.locked) { I.mouse.dx += e.movementX; I.mouse.dy += e.movementY; } });
  addEventListener('mousedown', e => { if (!I.locked) return; if (e.button === 0) { I.mouse.l = true; I.mouse.lDown = true; } if (e.button === 2) I.mouse.r = true; });
  addEventListener('mouseup', e => { if (e.button === 0) I.mouse.l = false; if (e.button === 2) I.mouse.r = false; });
  addEventListener('wheel', e => { if (I.locked) I.mouse.wheel += Math.sign(e.deltaY); }, { passive: true });
  addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('pointerlockchange', () => { I.locked = document.pointerLockElement != null; if (I.onLock) I.onLock(I.locked); });
  I.lock = el => { if (I.touch) return; try { const p = el.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (e) { } };
  I.unlock = () => { try { document.exitPointerLock(); } catch (e) { } };
  return I;
})();
