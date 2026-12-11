/* BAUBLITZ – Modelle: Texturen, Figuren, Waffen, Luftschiff, Gleiter, Kisten. Alles selbst gebaut. */
'use strict';
(() => {
const T = THREE, M = BB.M = {};
const C = c => new T.Color(c);

/* ---------- Geometrie zusammenfügen (mit Vertex-Farben) ---------- */
const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _s = new T.Vector3(), _p = new T.Vector3();
M.part = (geo, color, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) => ({ geo, color, pos, rot, scl });
M.merge = (parts, withUV = false) => {
  let n = 0; const gs = [];
  for (const p of parts) {
    let g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    _e.set(p.rot[0], p.rot[1], p.rot[2]); _q.setFromEuler(_e); _p.set(p.pos[0], p.pos[1], p.pos[2]); _s.set(p.scl[0], p.scl[1], p.scl[2]);
    _m.compose(_p, _q, _s); g.applyMatrix4(_m);
    gs.push([g, C(p.color)]); n += g.attributes.position.count;
  }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = withUV ? new Float32Array(n * 2) : null;
  let o = 0;
  for (const [g, c] of gs) {
    const P = g.attributes.position.array, N = g.attributes.normal.array, cnt = g.attributes.position.count;
    pos.set(P, o * 3); nor.set(N, o * 3);
    for (let i = 0; i < cnt; i++) { col[(o + i) * 3] = c.r; col[(o + i) * 3 + 1] = c.g; col[(o + i) * 3 + 2] = c.b; }
    if (uv && g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
    o += cnt; g.dispose();
  }
  const G = new T.BufferGeometry();
  G.setAttribute('position', new T.BufferAttribute(pos, 3));
  G.setAttribute('normal', new T.BufferAttribute(nor, 3));
  G.setAttribute('color', new T.BufferAttribute(col, 3));
  if (uv) G.setAttribute('uv', new T.BufferAttribute(uv, 2));
  G.computeBoundingSphere();
  return G;
};
M.vcMat = new T.MeshLambertMaterial({ vertexColors: true });
M.vcMatFlat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
const box = (w, h, d) => new T.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, s = 10) => new T.CylinderGeometry(rt, rb, h, s);
const sph = (r, w = 12, h = 9) => new T.SphereGeometry(r, w, h);
const cone = (r, h, s = 10) => new T.ConeGeometry(r, h, s);
M.geo = { box, cyl, sph, cone };

/* ---------- Canvas-Texturen für Baumaterial ---------- */
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; };
M.tex = {};
M.tex.wood = canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#c98f55'; x.fillRect(0, 0, w, h);
  const r = BB.rng(7);
  for (let i = 0; i < 4; i++) {
    const y = i * 64; x.fillStyle = ['#c48a50', '#d09a60', '#bf8449', '#cc9459'][i]; x.fillRect(0, y + 2, w, 60);
    for (let k = 0; k < 14; k++) { x.strokeStyle = `rgba(110,60,25,${.12 + r() * .15})`; x.lineWidth = 1 + r() * 2; x.beginPath(); const yy = y + 6 + r() * 52; x.moveTo(0, yy); x.bezierCurveTo(w * .3, yy + r() * 6 - 3, w * .6, yy + r() * 6 - 3, w, yy + r() * 4 - 2); x.stroke(); }
    x.fillStyle = '#7a4a22'; x.fillRect(0, y, w, 3);
    for (const xx of [14, w - 18]) { x.fillStyle = '#5b5b62'; x.beginPath(); x.arc(xx, y + 18, 4, 0, 7); x.arc(xx, y + 46, 4, 0, 7); x.fill(); }
  }
  x.strokeStyle = '#6b3e1b'; x.lineWidth = 10; x.strokeRect(0, 0, w, h);
});
M.tex.stone = canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#6f7480'; x.fillRect(0, 0, w, h);
  const r = BB.rng(11);
  for (let row = 0; row < 8; row++) for (let col = -1; col < 4; col++) {
    const bw = 64, bh = 32, ox = (row % 2) * 32;
    const v = 120 + r() * 40 | 0; x.fillStyle = `rgb(${v},${v + 4},${v + 14})`;
    x.fillRect(col * bw + ox + 3, row * bh + 3, bw - 6, bh - 6);
    x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(col * bw + ox + 3, row * bh + 3, bw - 6, 4);
  }
  x.strokeStyle = '#3e434d'; x.lineWidth = 8; x.strokeRect(0, 0, w, h);
});
M.tex.metal = canvasTex(256, 256, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#aab4c3'); g.addColorStop(.5, '#d4dbe6'); g.addColorStop(1, '#98a3b4');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.strokeStyle = '#6d7787'; x.lineWidth = 4; x.strokeRect(8, 8, w / 2 - 12, h / 2 - 12); x.strokeRect(w / 2 + 4, 8, w / 2 - 12, h / 2 - 12); x.strokeRect(8, h / 2 + 4, w - 16, h / 2 - 12);
  x.fillStyle = '#5d6676';
  for (const [a, b] of [[20, 20], [w / 2 - 16, 20], [w / 2 + 16, 20], [w - 20, 20], [20, h / 2 + 16], [w - 20, h / 2 + 16], [20, h - 20], [w - 20, h - 20]]) { x.beginPath(); x.arc(a, b, 5, 0, 7); x.fill(); }
  x.strokeStyle = '#4b5361'; x.lineWidth = 10; x.strokeRect(0, 0, w, h);
});
M.tex.grid = canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#8fbf8a'; x.fillRect(0, 0, w, h); x.fillStyle = '#86b682'; x.fillRect(0, 0, w / 2, h / 2); x.fillRect(w / 2, h / 2, w / 2, h / 2);
  const r = BB.rng(3); for (let i = 0; i < 600; i++) { x.fillStyle = `rgba(${r() < .5 ? '60,110,60' : '200,230,180'},.18)`; x.fillRect(r() * w, r() * h, 2, 5); }
  x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = 2; x.strokeRect(0, 0, w, h);
});
M.tex.grid.wrapS = M.tex.grid.wrapT = T.RepeatWrapping;
M.MAT = {
  wood: new T.MeshLambertMaterial({ map: M.tex.wood }),
  stone: new T.MeshLambertMaterial({ map: M.tex.stone }),
  metal: new T.MeshLambertMaterial({ map: M.tex.metal }),
};
M.ghost = new T.MeshBasicMaterial({ color: 0x5ad8ff, transparent: true, opacity: .38, depthWrite: false });
M.ghostBad = new T.MeshBasicMaterial({ color: 0xff5a6a, transparent: true, opacity: .38, depthWrite: false });
M.ghostEdit = new T.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .45, depthWrite: false });

/* ---------- Seltenheiten ---------- */
BB.RAR = [
  { n: 'Gewöhnlich', c: '#b9c0cc', m: 1 },
  { n: 'Ungewöhnlich', c: '#4cd964', m: 1.05 },
  { n: 'Selten', c: '#3fa9ff', m: 1.1 },
  { n: 'Episch', c: '#c46bff', m: 1.17 },
  { n: 'Legendär', c: '#ffb830', m: 1.25 },
];

/* ---------- Gesichts-Texturen ---------- */
const faceTex = (kind, glow) => canvasTex(128, 128, (x, w, h) => {
  if (kind === 'screen') {
    x.fillStyle = '#071a22'; x.fillRect(0, 0, w, h);
    x.fillStyle = glow; x.shadowColor = glow; x.shadowBlur = 14;
    x.beginPath(); x.ellipse(40, 58, 13, 18, 0, 0, 7); x.ellipse(88, 58, 13, 18, 0, 0, 7); x.fill();
    x.lineWidth = 6; x.strokeStyle = glow; x.beginPath(); x.arc(64, 82, 16, .2, Math.PI - .2); x.stroke();
    x.shadowBlur = 0; x.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < h; i += 6) x.fillRect(0, i, w, 2);
  } else if (kind === 'visor') {
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, glow); g.addColorStop(1, '#0a1630');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(14, 30, 40, 10); x.fillRect(14, 46, 22, 6);
  }
});

/* ---------- Figuren ---------- */
BB.SKINS = [
  { id: 'pixel', n: 'Pixel', d: 'Ein freundlicher Baubot mit Bildschirm-Gesicht.',
    styles: [
      { n: 'Orange', a: '#ff8a3d', b: '#f4f1ea', c: '#3a3f4a', g: '#4ff3ff' },
      { n: 'Minze', a: '#38d6a0', b: '#eef7f3', c: '#2d3a40', g: '#ffe34f' },
      { n: 'Nacht', a: '#5b4bd8', b: '#d9d6ff', c: '#1f2030', g: '#ff5ad2' }] },
  { id: 'moos', n: 'Moos', d: 'Waldläuferin mit Kapuze und Blätter-Umhang.',
    styles: [
      { n: 'Wald', a: '#3e8f4e', b: '#8a5a33', c: '#f0c39a', g: '#a6e36b' },
      { n: 'Herbst', a: '#c8622c', b: '#5e3b22', c: '#e7b48c', g: '#ffd25a' },
      { n: 'Frost', a: '#5aa6c8', b: '#e9f2f6', c: '#f5d2b8', g: '#c4f1ff' }] },
  { id: 'kobalt', n: 'Kobalt', d: 'Ritter aus der Zukunft mit Leuchtvisier.',
    styles: [
      { n: 'Kobalt', a: '#2f6fe0', b: '#ffc845', c: '#1c2338', g: '#5ff0ff' },
      { n: 'Rubin', a: '#d63a4a', b: '#f4f4f4', c: '#2a1a22', g: '#ffb35a' },
      { n: 'Jade', a: '#169a7a', b: '#ffd98a', c: '#14262a', g: '#a8ff7a' }] },
];
const skinCache = {};
function skinGeos(si, st) {
  const key = si + '_' + st; if (skinCache[key]) return skinCache[key];
  const S = BB.SKINS[si].styles[st], id = BB.SKINS[si].id, P = M.part;
  const G = { torso: [], head: [], uarm: [], farm: [], farmR: [], thigh: [], shin: [], hips: [], back: [] , headX: []};
  if (id === 'pixel') {
    G.hips.push(P(box(.42, .18, .28), S.c, [0, 0, 0]));
    G.torso.push(P(box(.5, .56, .32), S.a, [0, .3, 0]), P(box(.36, .32, .06), S.b, [0, .34, .17]), P(box(.54, .1, .34), S.c, [0, .05, 0]), P(box(.18, .24, .16), S.c, [0, .3, -.22]));
    G.head.push(P(box(.44, .38, .38), S.b, [0, .2, 0]), P(box(.46, .06, .4), S.a, [0, .4, 0]), P(cyl(.015, .015, .26, 5), S.c, [.12, .52, 0]), P(box(.06, .14, .14), S.c, [.24, .2, 0]), P(box(.06, .14, .14), S.c, [-.24, .2, 0]));
    G.uarm.push(P(sph(.11, 8, 6), S.a, [0, 0, 0]), P(cyl(.06, .055, .3, 7), S.c, [0, -.15, 0]));
    G.farm.push(P(cyl(.07, .065, .26, 8), S.a, [0, -.13, 0]), P(box(.12, .1, .13), S.b, [0, -.3, 0]));
    G.thigh.push(P(box(.18, .44, .2), S.a, [0, -.22, 0]));
    G.shin.push(P(cyl(.06, .06, .34, 7), S.c, [0, -.2, 0]), P(box(.2, .14, .3), S.b, [0, -.43, .04]));
  } else if (id === 'moos') {
    G.hips.push(P(box(.4, .2, .26), S.b, [0, 0, 0]), P(box(.42, .06, .28), '#3a2716', [0, .08, 0]));
    G.torso.push(P(box(.44, .54, .28), S.a, [0, .3, 0]), P(box(.12, .5, .3), S.b, [.12, .32, 0], [0, 0, .5]), P(sph(.14, 8, 6), S.g, [.27, .52, 0], [0, 0, 0], [1, .55, 1]), P(sph(.14, 8, 6), S.g, [-.27, .52, 0], [0, 0, 0], [1, .55, 1]), P(cyl(.18, .24, .12, 10), S.a, [0, .6, 0]));
    G.head.push(P(sph(.19, 12, 10), S.c, [0, .19, .02]), P(sph(.035, 6, 5), '#222', [.07, .22, .19]), P(sph(.035, 6, 5), '#222', [-.07, .22, .19]), P(sph(.24, 12, 10, 0), S.a, [0, .24, -.05], [0, 0, 0], [1, 1.05, 1.05]), P(cone(.16, .3, 8), S.a, [0, .5, -.16], [-.9, 0, 0]));
    G.uarm.push(P(cyl(.075, .065, .32, 8), S.a, [0, -.15, 0]));
    G.farm.push(P(cyl(.065, .06, .26, 8), S.c, [0, -.12, 0]), P(cyl(.08, .08, .1, 8), S.b, [0, -.04, 0]), P(sph(.07, 7, 6), S.c, [0, -.29, 0]));
    G.thigh.push(P(cyl(.1, .085, .44, 8), '#4a3a2a', [0, -.22, 0]));
    G.shin.push(P(cyl(.085, .1, .3, 8), S.b, [0, -.2, 0]), P(box(.18, .12, .28), S.b, [0, -.43, .04]));
    G.back.push(P(box(.55, .9, .04), S.a, [0, -.36, 0], [.1, 0, 0]), P(box(.22, .22, .05), S.g, [.15, -.7, .01], [.1, 0, .7]), P(box(.22, .22, .05), S.g, [-.15, -.75, .01], [.1, 0, .7]));
  } else {
    G.hips.push(P(box(.42, .2, .28), S.c, [0, 0, 0]), P(box(.46, .07, .3), S.b, [0, .08, 0]));
    G.torso.push(P(box(.5, .56, .32), S.a, [0, .3, 0]), P(box(.3, .26, .05), S.b, [0, .38, .17]), P(sph(.16, 10, 8), S.a, [.3, .5, 0], [0, 0, 0], [1, .8, 1]), P(sph(.16, 10, 8), S.a, [-.3, .5, 0], [0, 0, 0], [1, .8, 1]), P(box(.08, .08, .34), S.b, [.3, .62, 0]), P(box(.08, .08, .34), S.b, [-.3, .62, 0]));
    G.head.push(P(sph(.22, 14, 10), S.a, [0, .2, 0]), P(box(.06, .16, .4), S.b, [0, .44, -.02]), P(box(.06, .1, .24), S.b, [0, .52, -.04]), P(cyl(.23, .23, .05, 14), S.c, [0, .06, 0]));
    G.uarm.push(P(cyl(.07, .06, .3, 8), S.c, [0, -.15, 0]));
    G.farm.push(P(cyl(.085, .075, .26, 8), S.a, [0, -.13, 0]), P(box(.13, .05, .14), S.b, [0, -.02, 0]), P(box(.12, .11, .13), S.c, [0, -.3, 0]));
    G.thigh.push(P(box(.19, .44, .2), S.c, [0, -.22, 0]), P(box(.2, .16, .22), S.a, [0, -.12, .01]));
    G.shin.push(P(box(.17, .34, .19), S.a, [0, -.2, 0]), P(box(.2, .14, .3), S.c, [0, -.43, .04]), P(box(.19, .05, .2), S.b, [0, -.04, 0]));
    G.back.push(P(box(.5, .92, .03), S.c, [0, -.4, 0], [.12, 0, 0]), P(box(.5, .06, .04), S.b, [0, .02, 0]));
  }
  const out = {};
  for (const k in G) out[k] = G[k].length ? M.merge(G[k]) : null;
  out.S = S; out.id = id;
  return (skinCache[key] = out);
}
const glowMats = {};
const glowMat = c => glowMats[c] || (glowMats[c] = new T.MeshBasicMaterial({ color: c }));
const faceMats = {};
M.makeChar = (si = 0, st = 0) => {
  const g = skinGeos(si, st), S = g.S;
  const root = new T.Group();
  const mk = (geo, parent, x = 0, y = 0, z = 0) => { const o = new T.Group(); o.position.set(x, y, z); parent.add(o); if (geo) { const m = new T.Mesh(geo, M.vcMat); o.add(m); } return o; };
  const hips = mk(g.hips, root, 0, .95, 0);
  const torso = mk(g.torso, hips, 0, .06, 0);
  const head = mk(g.head, torso, 0, .62, 0);
  const shL = mk(g.uarm, torso, .3, .5, 0), shR = mk(g.uarm, torso, -.3, .5, 0);
  const elL = mk(g.farm, shL, 0, -.3, 0), elR = mk(g.farm, shR, 0, -.3, 0);
  const hand = new T.Group(); hand.position.set(0, -.3, .02); elR.add(hand);
  const thL = mk(g.thigh, hips, .12, -.04, 0), thR = mk(g.thigh, hips, -.12, -.04, 0);
  const knL = mk(g.shin, thL, 0, -.44, 0), knR = mk(g.shin, thR, 0, -.44, 0);
  let back = null; if (g.back) { back = mk(g.back, torso, 0, .6, -.18); }
  // leuchtende Details
  if (g.id === 'pixel') {
    const fk = 'p' + st; const fm = faceMats[fk] || (faceMats[fk] = new T.MeshBasicMaterial({ map: faceTex('screen', S.g) }));
    const f = new T.Mesh(new T.PlaneGeometry(.36, .3), fm); f.position.set(0, .2, .192); head.add(f);
    const b = new T.Mesh(sph(.045, 8, 6), glowMat(S.g)); b.position.set(.12, .66, 0); head.add(b);
    const core = new T.Mesh(new T.CircleGeometry(.07, 12), glowMat(S.g)); core.position.set(0, .34, .202); torso.add(core);
  } else if (g.id === 'kobalt') {
    const fk = 'k' + st; const fm = faceMats[fk] || (faceMats[fk] = new T.MeshBasicMaterial({ map: faceTex('visor', S.g) }));
    const v = new T.Mesh(new T.CylinderGeometry(.224, .224, .12, 16, 1, true, -1.1, 2.2), fm); v.position.set(0, .2, 0); head.add(v);
    const core = new T.Mesh(new T.CircleGeometry(.05, 10), glowMat(S.g)); core.position.set(0, .38, .198); torso.add(core);
  } else {
    const gem = new T.Mesh(new T.OctahedronGeometry(.045), glowMat(S.g)); gem.position.set(0, .6, .14); torso.add(gem);
  }
  const C = { root, hips, torso, head, shL, shR, elL, elR, hand, thL, thR, knL, knR, back, phase: 0, si, st, weapon: null, wType: null, swing: 0, recoil: 0, glider: null };
  root.traverse(o => { if (o.isMesh) { o.castShadow = false; } });
  return C;
};

/* Animation: s = {spd, ground, crouch, mode:'ground'|'sky'|'glide'|'bus'|'dance'|'idle', pitch, aim, build, t} */
M.animChar = (C, s, dt) => {
  const L = (o, k, v, r = 12) => { o.rotation[k] += (v - o.rotation[k]) * Math.min(1, r * dt); };
  const spd = s.spd || 0, mode = s.mode || 'ground';
  C.phase += dt * (spd > .3 ? 2.2 + spd * 1.05 : 0);
  const ph = C.phase, sw = Math.min(1, spd / 6);
  let hipY = .95, crouch = s.crouch ? 1 : 0;
  C.recoil = Math.max(0, C.recoil - dt * 6); C.swing = Math.max(0, C.swing - dt * 3.2);
  const armed = C.wType && C.wType !== 'pick';
  if (mode === 'sky') {
    L(C.hips, 'x', 1.25, 6); L(C.torso, 'x', 0); L(C.head, 'x', -.9);
    L(C.shL, 'z', 2.2, 6); L(C.shR, 'z', -2.2, 6); L(C.shL, 'x', 0); L(C.shR, 'x', 0); L(C.elL, 'x', 0); L(C.elR, 'x', 0);
    L(C.thL, 'z', .35); L(C.thR, 'z', -.35); L(C.thL, 'x', .2 + Math.sin(s.t * 9) * .08); L(C.thR, 'x', .2 - Math.sin(s.t * 9) * .08); L(C.knL, 'x', .5); L(C.knR, 'x', .5);
    hipY = 1;
  } else if (mode === 'glide') {
    L(C.hips, 'x', .25, 6); L(C.torso, 'x', 0); L(C.head, 'x', -.2);
    L(C.shL, 'z', .35); L(C.shR, 'z', -.35); L(C.shL, 'x', -2.9, 6); L(C.shR, 'x', -2.9, 6); L(C.elL, 'x', -.2); L(C.elR, 'x', -.2);
    L(C.thL, 'z', 0); L(C.thR, 'z', 0); L(C.thL, 'x', -.3 + Math.sin(s.t * 3) * .2); L(C.thR, 'x', -.3 - Math.sin(s.t * 3) * .2); L(C.knL, 'x', .6); L(C.knR, 'x', .6);
  } else if (mode === 'dance') {
    const t = s.t * 4.2;
    L(C.hips, 'x', 0); L(C.hips, 'z', Math.sin(t) * .12, 20); C.hips.rotation.y = Math.sin(t * .5) * .4;
    L(C.torso, 'x', 0); L(C.head, 'x', Math.sin(t * 2) * .15, 20);
    L(C.shL, 'x', -1.4 - Math.sin(t) * 1.2, 20); L(C.shR, 'x', -1.4 + Math.sin(t) * 1.2, 20);
    L(C.shL, 'z', .5 + Math.sin(t * 2) * .3, 20); L(C.shR, 'z', -.5 - Math.sin(t * 2) * .3, 20);
    L(C.elL, 'x', -1.2, 20); L(C.elR, 'x', -1.2, 20);
    L(C.thL, 'x', Math.max(0, Math.sin(t)) * -.8, 20); L(C.thR, 'x', Math.max(0, -Math.sin(t)) * -.8, 20);
    L(C.knL, 'x', Math.max(0, Math.sin(t)) * 1.3, 20); L(C.knR, 'x', Math.max(0, -Math.sin(t)) * 1.3, 20);
    L(C.thL, 'z', 0); L(C.thR, 'z', 0);
    hipY = .95 - Math.abs(Math.sin(t)) * .06;
  } else {
    C.hips.rotation.y = 0; L(C.hips, 'z', 0);
    const air = !s.ground && mode !== 'bus';
    const legA = air ? 0 : Math.sin(ph) * .85 * sw;
    L(C.hips, 'x', crouch ? .35 : (spd > 6.5 ? .18 : sw * .08));
    L(C.thL, 'z', 0); L(C.thR, 'z', 0);
    if (air) { L(C.thL, 'x', -.7); L(C.thR, 'x', .15); L(C.knL, 'x', 1.1); L(C.knR, 'x', .4); }
    else if (crouch) { L(C.thL, 'x', -1.1 + legA * .5, 18); L(C.thR, 'x', -.4 - legA * .5, 18); L(C.knL, 'x', 1.5, 18); L(C.knR, 'x', 1.4, 18); }
    else { L(C.thL, 'x', -legA, 20); L(C.thR, 'x', legA, 20); L(C.knL, 'x', Math.max(0, Math.sin(ph + 1.6)) * 1.1 * sw + .05, 20); L(C.knR, 'x', Math.max(0, Math.sin(ph + 1.6 + Math.PI)) * 1.1 * sw + .05, 20); }
    hipY = crouch ? .62 : .95 - (air ? 0 : Math.abs(Math.cos(ph)) * .05 * sw);
    const pit = BB.clamp(s.pitch || 0, -1.2, 1.2);
    L(C.torso, 'x', crouch ? .15 : 0); L(C.head, 'x', -pit * .4);
    if (s.build) {
      L(C.shR, 'x', -1.2 - pit * .7, 18); L(C.shR, 'z', 0); L(C.elR, 'x', -.5, 18);
      L(C.shL, 'x', -.9 - pit * .5, 18); L(C.shL, 'z', .2); L(C.elL, 'x', -.8, 18);
    } else if (armed) {
      const r = C.recoil * .25;
      L(C.shR, 'x', -1.5 - pit * .85 - r, 22); L(C.shR, 'z', .1, 22); L(C.elR, 'x', -.15, 22);
      L(C.shL, 'x', -1.35 - pit * .85 - r, 22); L(C.shL, 'z', -.55, 22); L(C.elL, 'x', -.55, 22);
      C.torso.rotation.y = .35;
    } else {
      C.torso.rotation.y = 0;
      const sw2 = C.swing > 0 ? Math.sin((1 - C.swing) * Math.PI) : 0;
      L(C.shR, 'x', -.5 - sw2 * 2.2 + legA * .3 - pit * .3, 25); L(C.shR, 'z', 0); L(C.elR, 'x', -.9 + sw2 * .7, 25);
      L(C.shL, 'x', legA * .7, 20); L(C.shL, 'z', .08); L(C.elL, 'x', -.3 - sw * .4, 20);
    }
  }
  if (mode !== 'ground' && mode !== 'idle') C.torso.rotation.y = 0;
  C.hips.position.y += (hipY - C.hips.position.y) * Math.min(1, dt * 14);
  if (C.back) C.back.rotation.x = .1 + sw * .5 + (mode === 'sky' ? .9 : 0) + Math.sin(s.t * 6) * .04 * sw;
};
M.setWeapon = (C, type, rar) => {
  if (C.wType === type && C.wRar === rar) return;
  if (C.weapon) C.hand.remove(C.weapon);
  C.weapon = type ? M.weaponMesh(type, rar) : null; C.wType = type; C.wRar = rar;
  if (C.weapon) { C.weapon.rotation.x = Math.PI / 2; if (type === 'pick') { C.weapon.rotation.x = Math.PI / 2 + .3; } C.hand.add(C.weapon); }
};

/* ---------- Waffen ---------- */
BB.WEAP = {
  pick: { n: 'Spitzhacke', e: '⛏️', dmg: 22, bdmg: 55, rate: 2.2, melee: true },
  pistol: { n: 'Funkenpistole', e: '🔫', ammo: 'leicht', dmg: 25, rate: 6, mag: 16, rel: 1.3, spread: .012, auto: false, hs: 1.8, range: 90, snd: 'pistol' },
  smg: { n: 'Summer-MP', e: '🐝', ammo: 'leicht', dmg: 17, rate: 11, mag: 30, rel: 2.0, spread: .03, auto: true, hs: 1.6, range: 60, snd: 'smg' },
  ar: { n: 'Blitzgewehr', e: '⚡', ammo: 'mittel', dmg: 31, rate: 5.5, mag: 30, rel: 2.2, spread: .018, auto: true, hs: 1.8, range: 140, snd: 'ar', first: true },
  shotgun: { n: 'Donnerbüchse', e: '💥', ammo: 'schrot', dmg: 11, pellets: 9, rate: 1, mag: 5, rel: .55, perShell: true, spread: .085, auto: false, hs: 1.9, range: 30, snd: 'shotgun' },
  sniper: { n: 'Adlerauge', e: '🎯', ammo: 'schwer', dmg: 110, rate: .4, mag: 1, rel: 2.4, spread: .09, scope: true, auto: false, hs: 2.4, range: 400, snd: 'sniper' },
  rocket: { n: 'Kawumm-Werfer', e: '🚀', ammo: 'rakete', dmg: 85, splash: 4.5, bdmg: 500, rate: .55, mag: 1, rel: 2.8, spread: .01, auto: false, hs: 1, range: 200, snd: 'rocket', proj: 55 },
};
BB.AMMO = { leicht: { n: 'Leichte Munition', c: '#7ad3ff', max: 999 }, mittel: { n: 'Mittlere Munition', c: '#8ef07a', max: 999 }, schwer: { n: 'Schwere Munition', c: '#ff9a5a', max: 99 }, schrot: { n: 'Schrot', c: '#ffde5a', max: 99 }, rakete: { n: 'Raketen', c: '#ff6a6a', max: 12 } };
BB.HEALS = {
  pflaster: { n: 'Pflaster', e: '🩹', hp: 15, cap: 75, t: 2.5, stack: 15, give: 5 },
  medikit: { n: 'Medi-Koffer', e: '🧰', hp: 100, cap: 100, t: 6, stack: 3, give: 1 },
  schildklein: { n: 'Mini-Schild', e: '🧪', sh: 25, cap: 50, t: 1.8, stack: 6, give: 3 },
  schild: { n: 'Schildtrank', e: '🛡️', sh: 50, cap: 100, t: 4.5, stack: 3, give: 1 },
};
const wCache = {};
M.weaponGeo = (type, rar = 0) => {
  const key = type + rar; if (wCache[key]) return wCache[key];
  const P = M.part, R = BB.RAR[rar].c, D = '#2b2f3a', DD = '#1c1f27', W = '#8a5a33', L = '#c9ced8';
  let p = [];
  switch (type) {
    case 'pick': p = [P(cyl(.035, .04, .95, 7), W, [0, 0, .25], [Math.PI / 2, 0, 0]), P(box(.08, .08, .14), D, [0, 0, -.2]), P(box(.06, .1, .5), L, [0, .05, .72], [0, 0, 0]), P(cone(.06, .3, 4), L, [0, .32, .72], [0, 0, 0]), P(cone(.05, .22, 4), L, [0, -.22, .72], [Math.PI, 0, 0]), P(sph(.06, 8, 6), '#5ff0ff', [0, .05, .72])]; break;
    case 'pistol': p = [P(box(.07, .16, .1), D, [0, -.04, 0], [-.25, 0, 0]), P(box(.08, .09, .34), L, [0, .07, .1]), P(box(.085, .03, .3), R, [0, .12, .09]), P(cyl(.025, .025, .12, 8), DD, [0, .07, .32], [Math.PI / 2, 0, 0])]; break;
    case 'smg': p = [P(box(.07, .15, .09), D, [0, -.05, 0], [-.2, 0, 0]), P(box(.1, .12, .46), D, [0, .06, .12]), P(box(.06, .22, .07), DD, [0, -.08, .2]), P(box(.104, .04, .4), R, [0, .1, .12]), P(cyl(.028, .028, .14, 8), DD, [0, .06, .42], [Math.PI / 2, 0, 0]), P(box(.06, .12, .06), D, [0, -.02, .32]), P(box(.05, .06, .2), D, [0, .04, -.2])]; break;
    case 'ar': p = [P(box(.07, .16, .09), D, [0, -.05, 0], [-.2, 0, 0]), P(box(.1, .13, .62), D, [0, .06, .18]), P(box(.07, .24, .1), DD, [0, -.1, .22], [.25, 0, 0]), P(box(.104, .045, .5), R, [0, .1, .16]), P(cyl(.025, .025, .3, 8), DD, [0, .06, .62], [Math.PI / 2, 0, 0]), P(box(.08, .14, .3), D, [0, .02, -.26]), P(box(.04, .06, .14), DD, [0, .16, .14]), P(box(.06, .05, .04), R, [0, .2, .2])]; break;
    case 'shotgun': p = [P(box(.07, .17, .1), W, [0, -.06, 0], [-.3, 0, 0]), P(box(.1, .12, .5), D, [0, .06, .2]), P(cyl(.045, .045, .5, 10), DD, [0, .1, .56], [Math.PI / 2, 0, 0]), P(cyl(.04, .04, .45, 10), D, [0, .02, .54], [Math.PI / 2, 0, 0]), P(box(.1, .1, .2), W, [0, .02, .45]), P(box(.104, .04, .3), R, [0, .14, .15]), P(box(.08, .13, .32), W, [0, .02, -.22])]; break;
    case 'sniper': p = [P(box(.07, .16, .09), D, [0, -.05, 0], [-.2, 0, 0]), P(box(.1, .12, .7), D, [0, .06, .22]), P(cyl(.024, .024, .7, 8), DD, [0, .07, .9], [Math.PI / 2, 0, 0]), P(cyl(.05, .05, .36, 10), DD, [0, .2, .2], [Math.PI / 2, 0, 0]), P(cyl(.06, .05, .04, 10), R, [0, .2, .4], [Math.PI / 2, 0, 0]), P(box(.104, .04, .5), R, [0, .1, .2]), P(box(.08, .15, .36), W, [0, 0, -.28]), P(box(.02, .2, .02), DD, [.04, -.06, .8], [.3, 0, 0]), P(box(.02, .2, .02), DD, [-.04, -.06, .8], [.3, 0, 0])]; break;
    case 'rocket': p = [P(cyl(.11, .11, 1.1, 12), '#4a5d3a', [0, .12, .25], [Math.PI / 2, 0, 0]), P(cyl(.13, .11, .16, 12), R, [0, .12, .84], [Math.PI / 2, 0, 0]), P(cyl(.12, .13, .12, 12), DD, [0, .12, -.32], [Math.PI / 2, 0, 0]), P(box(.07, .17, .08), D, [0, -.04, 0], [-.2, 0, 0]), P(box(.07, .15, .08), D, [0, -.04, .3]), P(box(.06, .08, .2), DD, [-.12, .2, .1]), P(cone(.08, .16, 8), '#ff6a4a', [0, .12, .96], [Math.PI / 2, 0, 0])]; break;
    case 'pflaster': p = [P(cyl(.1, .1, .1, 12), '#f3e9da', [0, 0, 0], [0, 0, Math.PI / 2]), P(box(.12, .05, .05), '#e55', [0, .1, 0])]; break;
    case 'medikit': p = [P(box(.4, .26, .16), '#f4f4f4', [0, 0, 0]), P(box(.06, .16, .17), '#e33', [0, 0, 0]), P(box(.16, .06, .17), '#e33', [0, 0, 0]), P(box(.14, .05, .05), '#555', [0, .16, 0])]; break;
    case 'schildklein': p = [P(sph(.1, 10, 8), '#5ac8ff', [0, 0, 0]), P(cyl(.035, .035, .1, 8), '#cfeaff', [0, .13, 0]), P(cyl(.045, .045, .04, 8), '#a06a3a', [0, .19, 0])]; break;
    case 'schild': p = [P(cyl(.09, .11, .3, 10), '#3a8bff', [0, 0, 0]), P(cyl(.04, .05, .1, 8), '#cfeaff', [0, .2, 0]), P(cyl(.05, .05, .04, 8), '#a06a3a', [0, .26, 0]), P(box(.19, .08, .02), '#fff', [0, 0, .1])]; break;
  }
  return (wCache[key] = M.merge(p));
};
M.weaponMesh = (type, rar = 0) => { const g = new T.Group(); g.add(new T.Mesh(M.weaponGeo(type, rar), M.vcMat)); return g; };

/* ---------- Luftschiff „Wolkenwal" ---------- */
M.makeAirship = () => {
  const g = new T.Group(), P = M.part;
  const body = M.merge([
    P(sph(1, 24, 16), '#7fb7e6', [0, 0, 0], [0, 0, 0], [5, 4.2, 14]),
    P(sph(1, 24, 16), '#eef6ff', [0, -1.3, .5], [0, 0, 0], [4.3, 3, 12.5]),
    P(box(.4, 5, 3.4), '#5b93c9', [0, 3.2, -11.8], [.5, 0, 0]),
    P(box(7, .4, 3), '#5b93c9', [0, .2, -13.2], [.2, 0, 0]),
    P(box(1.6, .3, 3), '#5b93c9', [5, -.4, 1], [0, 0, -.5]), P(box(1.6, .3, 3), '#5b93c9', [-5, -.4, 1], [0, 0, .5]),
    P(box(3, 2.2, 7), '#ffcf5a', [0, -4.8, 1]), P(box(3.2, .3, 7.2), '#e9a83a', [0, -3.7, 1]),
    P(box(3.05, .7, .9), '#264a6b', [0, -4.6, 3.4]), P(box(3.05, .7, .9), '#264a6b', [0, -4.6, 1.8]), P(box(3.05, .7, .9), '#264a6b', [0, -4.6, .2]), P(box(3.05, .7, .9), '#264a6b', [0, -4.6, -1.4]),
    P(sph(.55, 10, 8), '#fff', [2.6, 1.1, 10.2]), P(sph(.55, 10, 8), '#fff', [-2.6, 1.1, 10.2]),
    P(sph(.3, 8, 6), '#1d2533', [2.85, 1.15, 10.5]), P(sph(.3, 8, 6), '#1d2533', [-2.85, 1.15, 10.5]),
    P(cyl(.12, .12, 3, 6), '#555', [2, -3.3, 1], [0, 0, .5]), P(cyl(.12, .12, 3, 6), '#555', [-2, -3.3, 1], [0, 0, -.5]),
    P(cyl(.5, .5, 1.2, 10), '#e95f5f', [3.8, -3.6, -1.5], [Math.PI / 2, 0, 0]), P(cyl(.5, .5, 1.2, 10), '#e95f5f', [-3.8, -3.6, -1.5], [Math.PI / 2, 0, 0]),
  ]);
  g.add(new T.Mesh(body, M.vcMat));
  const props = [];
  for (const sx of [3.8, -3.8]) { const pr = new T.Mesh(M.merge([P(box(.25, 3, .1), '#444', [0, 0, 0]), P(box(3, .25, .1), '#444', [0, 0, 0])]), M.vcMat); pr.position.set(sx, -3.6, -2.2); g.add(pr); props.push(pr); }
  g.userData.props = props;
  return g;
};
/* ---------- Gleitschirm ---------- */
M.makeGlider = (col = '#ff8a3d', col2 = '#ffffff') => {
  const P = M.part, parts = [];
  for (let i = -3; i <= 3; i++) { const a = i * .2; parts.push(P(box(.62, .08, 1.1), i % 2 ? col : col2, [Math.sin(a) * 2.1, Math.cos(a) * 2.1 - 2.1 + 2.6, 0], [0, 0, -a])); }
  for (const sx of [-1, 1]) { parts.push(P(cyl(.01, .01, 2.6, 3), '#333', [sx * .8, 1.3, 0], [0, 0, sx * .5])); }
  const m = new T.Mesh(M.merge(parts), M.vcMat); const g = new T.Group(); g.add(m); m.position.y = .9; return g;
};
/* ---------- Schatztruhe & Munitionskiste ---------- */
M.chestGeo = M.merge([
  M.part(box(1, .55, .62), '#8a5a33', [0, .28, 0]), M.part(box(1.04, .08, .66), '#ffc845', [0, .55, 0]),
  M.part(cyl(.31, .31, 1, 12, 1), '#9a6a3d', [0, .58, 0], [0, 0, Math.PI / 2], [1, 1, 1]),
  M.part(box(1.06, .1, .1), '#ffc845', [0, .3, .3]), M.part(box(.18, .22, .06), '#ffc845', [0, .52, .33]), M.part(box(.08, .1, .04), '#2a1d10', [0, .5, .37]),
  M.part(box(.08, .6, .66), '#ffc845', [.42, .3, 0]), M.part(box(.08, .6, .66), '#ffc845', [-.42, .3, 0]),
]);
M.chestOpenGeo = M.merge([
  M.part(box(1, .55, .62), '#6a4426', [0, .28, 0]), M.part(box(1.04, .08, .66), '#c79a35', [0, .55, 0]),
  M.part(box(1, .5, .08), '#6a4426', [0, .78, -.35], [-.4, 0, 0]),
]);
M.chestGlow = new T.MeshBasicMaterial({ color: 0x7ff3ff, transparent: true, opacity: .5, depthWrite: false, blending: T.AdditiveBlending });
M.ammoGeo = M.merge([M.part(box(.7, .36, .44), '#4d6a3a', [0, .18, 0]), M.part(box(.72, .06, .46), '#c9d36a', [0, .3, 0]), M.part(box(.2, .1, .02), '#ddd', [0, .2, .225])]);
M.beamGeo = new T.CylinderGeometry(.18, .32, 3.2, 10, 1, true); M.beamGeo.translate(0, 1.6, 0);
M.beamMats = BB.RAR.map(r => new T.MeshBasicMaterial({ color: r.c, transparent: true, opacity: .28, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }));
M.matIcon = { wood: '🪵', stone: '🧱', metal: '🔩' };
M.matGeo = { wood: M.merge([M.part(box(.6, .14, .18), '#c98f55', [0, .1, -.1]), M.part(box(.6, .14, .18), '#b67a40', [0, .1, .1]), M.part(box(.6, .14, .18), '#d09a60', [0, .24, 0])]),
  stone: M.merge([M.part(box(.36, .2, .24), '#8a909c', [-.12, .1, 0]), M.part(box(.36, .2, .24), '#9da3ae', [.2, .1, .05]), M.part(box(.36, .2, .24), '#7b818c', [0, .3, 0])]),
  metal: M.merge([M.part(box(.5, .08, .3), '#c6cfdb', [0, .06, 0]), M.part(box(.5, .08, .3), '#aab4c3', [0, .16, 0]), M.part(cyl(.06, .06, .1, 6), '#6d7787', [.1, .24, 0])]) };
})();
