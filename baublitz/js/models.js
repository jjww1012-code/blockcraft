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
M.vcMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: 0 });
M.vcMatFlat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, flatShading: true });
M.vcMetal = new T.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .65 });
M.vcGloss = new T.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: 0 });
const box = (w, h, d) => new T.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, s = 10) => new T.CylinderGeometry(rt, rb, h, s);
const sph = (r, w = 12, h = 9) => new T.SphereGeometry(r, w, h);
const cone = (r, h, s = 10) => new T.ConeGeometry(r, h, s);
M.geo = { box, cyl, sph, cone };

/* ---------- Canvas-Texturen für Baumaterial ---------- */
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 8; t.encoding = T.sRGBEncoding; return t; };
M.canvasTex = canvasTex;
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
/* Gelände-Detailtextur: weiches Rauschen mit Grashalm-Strichen */
M.tex.ground = canvasTex(256, 256, (x, w, h) => {
  const id = x.createImageData(w, h), r = BB.rng(77), nz = BB.makeNoise(9);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const fn = (u, v) => nz(u / 22, v / 22) * .5 + nz(u / 7, v / 7) * .3, tu = i / w, tv = j / h; const n = fn(i, j) * (1 - tu) * (1 - tv) + fn(i - w, j) * tu * (1 - tv) + fn(i, j - h) * (1 - tu) * tv + fn(i - w, j - h) * tu * tv + r() * .2;
    const v = 200 + n * 55; const o = (j * w + i) * 4; id.data[o] = id.data[o + 1] = id.data[o + 2] = Math.min(255, v); id.data[o + 3] = 255;
  }
  x.putImageData(id, 0, 0);
  for (let k = 0; k < 900; k++) { const px = r() * w, py = r() * h, l = 3 + r() * 5; x.strokeStyle = r() < .5 ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.12)'; x.lineWidth = 1; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - .5) * 2, py - l); x.stroke(); }
});
M.tex.ground.wrapS = M.tex.ground.wrapT = T.RepeatWrapping;
/* Wasser-Normalmap aus kachelbarem Wellenmuster */
M.tex.waterN = (() => { const w = 256, c = document.createElement('canvas'); c.width = c.height = w; const x = c.getContext('2d'), id = x.createImageData(w, w);
  const hf = (i, j) => { let h = 0; for (let k = 1; k <= 4; k++) { const f = k * 2 * Math.PI / w; h += Math.sin(i * f * (k % 2 ? 2 : 3) + j * f * (k % 3 ? 1 : 2) + k * 1.7) / k + Math.cos(j * f * (k % 2 ? 3 : 1) - i * f * k + k) / k; } return h; };
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const dx = hf(i + 1, j) - hf(i - 1, j), dy = hf(i, j + 1) - hf(i, j - 1); const o = (j * w + i) * 4; const l = Math.hypot(dx * 4, dy * 4, 1); id.data[o] = (-dx * 4 / l * .5 + .5) * 255; id.data[o + 1] = (-dy * 4 / l * .5 + .5) * 255; id.data[o + 2] = (1 / l * .5 + .5) * 255; id.data[o + 3] = 255; }
  x.putImageData(id, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(135, 135); return t; })();
M.terrainMat = new T.MeshStandardMaterial({ vertexColors: true, map: M.tex.ground, roughness: .92, metalness: 0 });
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

/* ---------- Formen-Helfer für weiche, detaillierte Modelle ---------- */
const rbox = (w, h, d, r = .04, s = 4) => {
  r = Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001);
  const g = new T.BoxGeometry(w, h, d, s, s, s), P = g.attributes.position, N = g.attributes.normal, ix = w / 2 - r, iy = h / 2 - r, iz = d / 2 - r, v = new T.Vector3(), c = new T.Vector3();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i); c.set(BB.clamp(v.x, -ix, ix), BB.clamp(v.y, -iy, iy), BB.clamp(v.z, -iz, iz));
    v.sub(c); if (v.lengthSq() < 1e-9) v.fromBufferAttribute(N, i); v.normalize(); N.setXYZ(i, v.x, v.y, v.z); P.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r);
  }
  return g;
};
const capsule = (r1, r2, len, seg = 12) => {
  const pts = [], n = 6;
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI / 2; pts.push(new T.Vector2(Math.cos(a) * r2 + 1e-4, -len / 2 + Math.sin(a) * r2)); }
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; pts.push(new T.Vector2(Math.cos(a) * r1 + 1e-4, len / 2 + Math.sin(a) * r1)); }
  return new T.LatheGeometry(pts, seg);
};
const torusA = (r, t, arc) => new T.TorusGeometry(r, t, 6, 14, arc);
M.geo.rbox = rbox; M.geo.capsule = capsule;

/* ---------- Figuren ---------- */
BB.SKINS = [
  { id: 'pixel', n: 'Pixel', d: 'Ein freundlicher Baubot mit Bildschirm-Gesicht und Raketen-Rucksack.',
    styles: [
      { n: 'Orange', a: '#ff7a2e', b: '#f2efe8', c: '#2e3440', g: '#4ff3ff' },
      { n: 'Minze', a: '#2fcf98', b: '#eef7f3', c: '#26323a', g: '#ffe34f' },
      { n: 'Nacht', a: '#5b4bd8', b: '#d9d6ff', c: '#1b1c2b', g: '#ff5ad2' }] },
  { id: 'moos', n: 'Moos', d: 'Waldläuferin mit Kapuze, Zopf und Blätter-Umhang.',
    styles: [
      { n: 'Wald', a: '#3e8f4e', b: '#7a4e2c', c: '#f0c39a', g: '#a6e36b', h: '#c2562a', e: '#3a9a5a' },
      { n: 'Herbst', a: '#c8622c', b: '#5e3b22', c: '#e7b48c', g: '#ffd25a', h: '#3b2416', e: '#5a3b1e' },
      { n: 'Frost', a: '#5aa6c8', b: '#e9f2f6', c: '#f5d2b8', g: '#c4f1ff', h: '#f2f2f6', e: '#3a6ad0' }] },
  { id: 'kobalt', n: 'Kobalt', d: 'Ritter aus der Zukunft mit Leuchtvisier und Umhang.',
    styles: [
      { n: 'Kobalt', a: '#2f6fe0', b: '#ffc845', c: '#1c2338', g: '#5ff0ff' },
      { n: 'Rubin', a: '#d63a4a', b: '#f4f4f4', c: '#2a1a22', g: '#ffb35a' },
      { n: 'Jade', a: '#169a7a', b: '#ffd98a', c: '#14262a', g: '#a8ff7a' }] },
];
const skinCache = {};
/* Jede Bone-Gruppe hat Teile mit Material: m = matt, g = glänzend, x = Metall */
function skinGeos(si, st) {
  const key = si + '_' + st; if (skinCache[key]) return skinCache[key];
  const S = BB.SKINS[si].styles[st], id = BB.SKINS[si].id;
  const G = {};
  const add = (bone, mat, geo, color, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) => { const k = bone + ':' + mat; (G[k] = G[k] || []).push(M.part(geo, color, pos, rot, scl)); };
  const sym = (bone, mat, geo, color, pos, rot = [0, 0, 0], scl = [1, 1, 1]) => { add(bone, mat, geo, color, pos, rot, scl); add(bone, mat, geo.clone(), color, [-pos[0], pos[1], pos[2]], [rot[0], -rot[1], -rot[2]], scl); };
  // Hände (alle Figuren): Handfläche, Finger, Daumen – am Unterarm-Ende
  const hand = (col, bone) => {
    add(bone, 'm', rbox(.11, .11, .12, .035), col, [0, -.33, .01]);
    add(bone, 'm', rbox(.1, .07, .1, .03), col, [0, -.4, .035], [.5, 0, 0]);
    add(bone, 'm', capsule(.022, .022, .05, 8), col, [.055, -.33, .05], [.8, 0, .4]);
  };
  if (id === 'pixel') {
    // Becken & Gürtel
    add('hips', 'm', rbox(.42, .2, .27, .07), S.c, [0, 0, 0]);
    add('hips', 'x', rbox(.44, .06, .29, .025), '#9aa3ad', [0, .08, 0]);
    add('hips', 'g', rbox(.12, .08, .03, .02), S.a, [0, .02, .145]);
    // Rumpf
    add('torso', 'g', rbox(.52, .5, .32, .11), S.a, [0, .32, 0]);
    add('torso', 'g', rbox(.36, .26, .05, .05), S.b, [0, .36, .15]);
    add('torso', 'm', rbox(.4, .08, .3, .03), S.c, [0, .07, 0]);
    add('torso', 'x', new T.CylinderGeometry(.09, .1, .1, 14), '#b7c0ca', [0, .6, 0]);
    for (let i = 0; i < 3; i++) add('torso', 'm', rbox(.05, .02, .02, .008), S.c, [-.08 + i * .08, .26, .18]);
    // Raketen-Rucksack
    add('torso', 'g', rbox(.34, .36, .16, .06), S.b, [0, .34, -.22]);
    sym('torso', 'x', new T.CylinderGeometry(.06, .075, .2, 14), '#8f99a4', [.12, .2, -.27]);
    sym('torso', 'm', new T.CylinderGeometry(.045, .06, .05, 14, 1, true), '#20242c', [.12, .085, -.27]);
    add('torso', 'm', rbox(.26, .04, .02, .01), S.a, [0, .44, -.305]);
    // Kopf
    add('head', 'g', rbox(.48, .4, .4, .12), S.b, [0, .22, 0]);
    add('head', 'g', rbox(.42, .32, .03, .06), '#0c1a22', [0, .21, .195]);
    add('head', 'g', rbox(.5, .07, .42, .03), S.a, [0, .41, 0]);
    sym('head', 'x', new T.CylinderGeometry(.09, .09, .06, 16), '#aeb7c2', [.26, .22, 0], [0, 0, Math.PI / 2]);
    sym('head', 'g', new T.CylinderGeometry(.06, .06, .07, 16), S.a, [.28, .22, 0], [0, 0, Math.PI / 2]);
    add('head', 'x', new T.CylinderGeometry(.012, .016, .28, 6), '#aeb7c2', [.13, .58, -.02], [0, 0, -.15]);
    add('head', 'x', new T.CylinderGeometry(.08, .08, .02, 16), '#7d8792', [0, .02, 0]);
    // Arme
    for (const b of ['uarmL', 'uarmR']) {
      add(b, 'x', new T.SphereGeometry(.1, 16, 12), '#aab3bd', [0, 0, 0]);
      add(b, 'g', capsule(.07, .065, .18, 12), S.a, [0, -.15, 0]);
      add(b, 'g', rbox(.18, .1, .2, .05), S.a, [0, .05, 0]);
    }
    for (const b of ['farmL', 'farmR']) {
      add(b, 'x', new T.SphereGeometry(.065, 12, 10), '#aab3bd', [0, 0, 0]);
      add(b, 'g', capsule(.075, .07, .14, 12), S.b, [0, -.15, 0]);
      add(b, 'm', new T.TorusGeometry(.073, .018, 6, 16), S.c, [0, -.24, 0], [Math.PI / 2, 0, 0]);
      hand(S.c, b);
    }
    // Beine
    for (const b of ['thighL', 'thighR']) { add(b, 'x', new T.SphereGeometry(.09, 12, 10), '#aab3bd', [0, 0, 0]); add(b, 'g', capsule(.095, .085, .26, 12), S.a, [0, -.22, 0]); }
    for (const b of ['shinL', 'shinR']) {
      add(b, 'x', new T.SphereGeometry(.07, 12, 10), '#aab3bd', [0, 0, 0]);
      add(b, 'g', rbox(.15, .1, .1, .04), S.b, [0, -.02, .07]);
      add(b, 'm', capsule(.07, .065, .2, 12), S.c, [0, -.2, 0]);
      add(b, 'g', rbox(.2, .14, .32, .06), S.b, [0, -.43, .04]);
      add(b, 'm', rbox(.21, .04, .33, .02), S.c, [0, -.49, .04]);
      add(b, 'g', rbox(.18, .04, .05, .02), S.a, [0, -.38, .19]);
    }
  } else if (id === 'moos') {
    add('hips', 'm', rbox(.38, .2, .25, .08), S.b, [0, 0, 0]);
    add('hips', 'm', rbox(.41, .06, .28, .025), '#3a2716', [0, .08, 0]);
    add('hips', 'x', rbox(.07, .07, .03, .01), '#d9b45a', [0, .08, .145]);
    sym('hips', 'm', rbox(.1, .12, .08, .03), '#5a3a20', [.2, -.02, .07]);
    // Tunika mit Kragen
    add('torso', 'm', capsule(.2, .18, .26, 16), S.a, [0, .32, 0], [0, 0, 0], [1.08, 1, .72]);
    add('torso', 'm', rbox(.12, .5, .04, .02), S.b, [.07, .32, .13], [0, 0, .5]);
    add('torso', 'm', new T.CylinderGeometry(.13, .2, .12, 16), S.a, [0, .6, 0]);
    sym('torso', 'm', new T.SphereGeometry(.12, 12, 10), S.g, [.25, .54, 0], [0, 0, 0], [1, .55, 1.05]);
    add('torso', 'x', new T.OctahedronGeometry(.035), '#d9b45a', [0, .56, .15]);
    // Köcher
    add('torso', 'm', new T.CylinderGeometry(.06, .05, .42, 12), '#6b4426', [.12, .38, -.2], [0, 0, -.5]);
    for (let i = 0; i < 3; i++) { add('torso', 'm', new T.CylinderGeometry(.006, .006, .14, 4), '#e8e2d2', [.21 + i * .02, .62, -.2 + (i - 1) * .02], [0, 0, -.5]); add('torso', 'm', new T.ConeGeometry(.025, .06, 4), S.g, [.25 + i * .02, .69, -.2 + (i - 1) * .02], [0, 0, -.5]); }
    // Kopf: Gesicht, Augen, Haare, Kapuze
    add('head', 'm', new T.SphereGeometry(.18, 20, 16), S.c, [0, .2, .02], [0, 0, 0], [1, 1.08, 1]);
    add('head', 'm', new T.SphereGeometry(.03, 8, 6), S.c, [0, .17, .2]);
    sym('head', 'g', new T.SphereGeometry(.042, 12, 10), '#ffffff', [.065, .22, .165], [0, 0, 0], [1, 1.15, .6]);
    sym('head', 'g', new T.SphereGeometry(.026, 10, 8), S.e, [.067, .215, .185], [0, 0, 0], [1, 1.1, .5]);
    sym('head', 'g', new T.SphereGeometry(.013, 8, 6), '#111111', [.068, .213, .195]);
    sym('head', 'm', rbox(.06, .014, .02, .006), S.h, [.07, .285, .17], [0, 0, -.15]);
    add('head', 'm', torusA(.03, .007, Math.PI), '#b0523f', [0, .115, .185], [0, 0, Math.PI]);
    sym('head', 'm', new T.SphereGeometry(.025, 8, 6), '#ff9a8a', [.1, .15, .15], [0, 0, 0], [1, .6, .4]);
    add('head', 'm', new T.SphereGeometry(.19, 18, 14, 0, Math.PI * 2, 0, Math.PI * .55), S.h, [0, .22, 0], [-.25, 0, 0], [1.03, 1.05, 1.06]);
    for (let i = 0; i < 5; i++) add('head', 'm', new T.SphereGeometry(.05 - i * .004, 10, 8), S.h, [0, .1 - i * .075, -.19 - i * .015]);
    add('head', 'm', new T.SphereGeometry(.24, 20, 16, 0, Math.PI * 2, 0, Math.PI * .62), S.a, [0, .22, -.04], [-.35, 0, 0], [1, 1.05, 1.1]);
    add('head', 'm', new T.ConeGeometry(.12, .26, 12), S.a, [0, .46, -.2], [-1.05, 0, 0]);
    add('head', 'm', new T.TorusGeometry(.2, .025, 8, 24, Math.PI * 1.2), S.b, [0, .23, .06], [0, 0, -Math.PI * .1]);
    // Arme
    for (const b of ['uarmL', 'uarmR']) add(b, 'm', capsule(.068, .06, .2, 12), S.a, [0, -.15, 0]);
    for (const b of ['farmL', 'farmR']) {
      add(b, 'm', capsule(.058, .052, .16, 12), S.c, [0, -.13, 0]);
      add(b, 'm', new T.CylinderGeometry(.07, .065, .14, 12), S.b, [0, -.17, 0]);
      add(b, 'm', new T.TorusGeometry(.068, .012, 6, 14), '#3a2716', [0, -.1, 0], [Math.PI / 2, 0, 0]);
      hand(S.c, b);
    }
    for (const b of ['thighL', 'thighR']) add(b, 'm', capsule(.095, .08, .28, 12), '#4a3a2a', [0, -.22, 0]);
    for (const b of ['shinL', 'shinR']) {
      add(b, 'm', capsule(.08, .07, .2, 12), '#4a3a2a', [0, -.15, 0]);
      add(b, 'm', new T.CylinderGeometry(.1, .085, .22, 14), S.b, [0, -.26, 0]);
      add(b, 'm', new T.TorusGeometry(.1, .018, 6, 16), '#3a2716', [0, -.15, 0], [Math.PI / 2, 0, 0]);
      add(b, 'm', rbox(.17, .12, .28, .05), S.b, [0, -.43, .04]);
      add(b, 'm', rbox(.18, .03, .29, .012), '#2a1c10', [0, -.485, .04]);
    }
    // Blätter-Umhang
    const cape = [];
    add('back', 'm', rbox(.5, .86, .03, .012), S.a, [0, -.38, 0]);
    for (let i = 0; i < 9; i++) { const x = ((i % 3) - 1) * .15, y = -.2 - Math.floor(i / 3) * .25; add('back', 'm', new T.SphereGeometry(.09, 8, 6), i % 2 ? S.g : S.a, [x, y, -.03], [0, 0, .7], [1, .55, .2]); }
    for (let i = 0; i < 5; i++) add('back', 'm', new T.ConeGeometry(.06, .16, 4), S.g, [-.2 + i * .1, -.85, 0], [Math.PI, 0, 0], [1, 1, .25]);
  } else {
    add('hips', 'm', rbox(.4, .2, .27, .07), S.c, [0, 0, 0]);
    add('hips', 'x', rbox(.45, .07, .31, .025), S.b, [0, .08, 0]);
    add('hips', 'x', new T.CylinderGeometry(.05, .05, .02, 12), S.g, [0, .08, .16], [Math.PI / 2, 0, 0]);
    sym('hips', 'x', rbox(.16, .2, .05, .02), S.a, [.13, -.1, .13], [-.15, 0, .1]);
    sym('hips', 'x', rbox(.05, .2, .2, .02), S.a, [.22, -.08, 0], [0, 0, .15]);
    // Brustpanzer
    add('torso', 'x', rbox(.5, .5, .32, .1), S.a, [0, .32, 0]);
    add('torso', 'x', rbox(.34, .26, .06, .05), S.c, [0, .38, .14]);
    add('torso', 'x', rbox(.24, .04, .05, .015), S.b, [0, .5, .17]);
    for (let i = 0; i < 3; i++) add('torso', 'x', rbox(.42 - i * .04, .05, .3, .02), i % 2 ? S.c : S.a, [0, .1 + i * .055, .005]);
    sym('torso', 'x', new T.SphereGeometry(.17, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), S.a, [.3, .5, 0], [0, 0, -.3], [1, .9, 1.05]);
    sym('torso', 'x', new T.TorusGeometry(.15, .02, 6, 18, Math.PI), S.b, [.32, .5, 0], [Math.PI / 2, 0, -.3]);
    sym('torso', 'x', rbox(.2, .05, .32, .02), S.b, [.3, .62, 0], [0, 0, -.3]);
    add('torso', 'x', new T.CylinderGeometry(.11, .13, .1, 16), S.c, [0, .61, 0]);
    // Helm
    add('head', 'x', new T.SphereGeometry(.22, 22, 16), S.a, [0, .22, 0], [0, 0, 0], [1, 1.05, 1.08]);
    add('head', 'x', rbox(.05, .14, .42, .02), S.b, [0, .44, -.03]);
    add('head', 'x', rbox(.04, .1, .26, .02), S.b, [0, .53, -.06]);
    sym('head', 'x', rbox(.05, .2, .14, .03), S.c, [.21, .16, .04], [0, -.25, 0]);
    add('head', 'x', rbox(.3, .05, .1, .02), S.c, [0, .06, .17]);
    add('head', 'x', new T.CylinderGeometry(.22, .23, .05, 22), S.c, [0, .05, 0]);
    // Arme
    for (const b of ['uarmL', 'uarmR']) { add(b, 'm', capsule(.065, .058, .2, 12), S.c, [0, -.15, 0]); add(b, 'x', new T.CylinderGeometry(.08, .075, .14, 14), S.a, [0, -.12, 0]); }
    for (const b of ['farmL', 'farmR']) {
      add(b, 'x', new T.SphereGeometry(.07, 12, 10), S.b, [0, 0, 0]);
      add(b, 'x', new T.CylinderGeometry(.085, .07, .22, 14), S.a, [0, -.14, 0]);
      add(b, 'x', new T.TorusGeometry(.085, .016, 6, 16), S.b, [0, -.04, 0], [Math.PI / 2, 0, 0]);
      add(b, 'x', rbox(.03, .14, .05, .01), S.g, [0, -.14, .085]);
      hand(S.c, b);
    }
    for (const b of ['thighL', 'thighR']) { add(b, 'm', capsule(.09, .08, .26, 12), S.c, [0, -.22, 0]); add(b, 'x', rbox(.2, .2, .22, .06), S.a, [0, -.14, .01]); }
    for (const b of ['shinL', 'shinR']) {
      add(b, 'x', new T.SphereGeometry(.08, 12, 10, 0, Math.PI * 2, 0, Math.PI * .6), S.b, [0, 0, .04], [Math.PI / 2, 0, 0]);
      add(b, 'x', rbox(.17, .34, .19, .06), S.a, [0, -.2, 0]);
      add(b, 'x', rbox(.2, .14, .31, .05), S.c, [0, -.43, .04]);
      add(b, 'x', rbox(.18, .05, .08, .02), S.b, [0, -.38, .18]);
    }
    add('back', 'm', rbox(.52, .95, .025, .01), S.c, [0, -.42, 0]);
    add('back', 'm', rbox(.52, .06, .035, .015), S.b, [0, -.89, 0]);
    add('back', 'x', rbox(.5, .06, .04, .015), S.b, [0, .02, 0]);
    add('back', 'g', new T.OctahedronGeometry(.06), S.g, [0, -.35, -.02], [0, 0, 0], [1, 1.4, .3]);
  }
  const out = {};
  for (const k in G) out[k] = M.merge(G[k]);
  out.S = S; out.id = id;
  return (skinCache[key] = out);
}
const glowMats = {};
const glowMat = c => glowMats[c] || (glowMats[c] = new T.MeshBasicMaterial({ color: c, toneMapped: false }));
const faceMats = {};
const MATS = () => ({ m: M.vcMat, g: M.vcGloss, x: M.vcMetal });
M.makeChar = (si = 0, st = 0) => {
  const g = skinGeos(si, st), S = g.S, MT = MATS();
  const root = new T.Group();
  const mk = (bone, parent, x = 0, y = 0, z = 0) => { const o = new T.Group(); o.position.set(x, y, z); parent.add(o); for (const mm of ['m', 'g', 'x']) { const geo = g[bone + ':' + mm]; if (geo) o.add(new T.Mesh(geo, MT[mm])); } return o; };
  const hips = mk('hips', root, 0, .95, 0);
  const torso = mk('torso', hips, 0, .06, 0);
  const head = mk('head', torso, 0, .62, 0);
  const shL = mk('uarmL', torso, .3, .5, 0), shR = mk('uarmR', torso, -.3, .5, 0);
  const elL = mk('farmL', shL, 0, -.3, 0), elR = mk('farmR', shR, 0, -.3, 0);
  const hand = new T.Group(); hand.position.set(0, -.33, .02); elR.add(hand);
  const thL = mk('thighL', hips, .12, -.04, 0), thR = mk('thighR', hips, -.12, -.04, 0);
  const knL = mk('shinL', thL, 0, -.44, 0), knR = mk('shinR', thR, 0, -.44, 0);
  let back = null; if (g['back:m'] || g['back:x'] || g['back:g']) back = mk('back', torso, 0, .6, -.18);
  if (g.id === 'pixel') {
    const fk = 'p' + st; const fm = faceMats[fk] || (faceMats[fk] = new T.MeshBasicMaterial({ map: faceTex('screen', S.g), toneMapped: false }));
    const f = new T.Mesh(new T.PlaneGeometry(.36, .27), fm); f.position.set(0, .21, .213); head.add(f);
    const b = new T.Mesh(new T.SphereGeometry(.04, 12, 10), glowMat(S.g)); b.position.set(.15, .73, -.02); head.add(b);
    const core = new T.Mesh(new T.CircleGeometry(.065, 20), glowMat(S.g)); core.position.set(0, .37, .177); torso.add(core);
    for (const sx of [.12, -.12]) { const fl = new T.Mesh(new T.CircleGeometry(.04, 14), glowMat(S.g)); fl.position.set(sx, .07, -.27); fl.rotation.x = Math.PI / 2; torso.add(fl); }
  } else if (g.id === 'kobalt') {
    const fk = 'k' + st; const fm = faceMats[fk] || (faceMats[fk] = new T.MeshBasicMaterial({ map: faceTex('visor', S.g), toneMapped: false }));
    const v = new T.Mesh(new T.CylinderGeometry(.226, .226, .1, 24, 1, true, -1.05, 2.1), fm); v.position.set(0, .22, 0); v.scale.set(1, 1, 1.08); head.add(v);
    const core = new T.Mesh(new T.CircleGeometry(.05, 16), glowMat(S.g)); core.position.set(0, .39, .172); torso.add(core);
  } else {
    const gem = new T.Mesh(new T.OctahedronGeometry(.035), glowMat(S.g)); gem.position.set(0, .56, .16); torso.add(gem);
  }
  const C = { root, hips, torso, head, shL, shR, elL, elR, hand, thL, thR, knL, knR, back, phase: 0, si, st, weapon: null, wType: null, swing: 0, recoil: 0, glider: null };
  root.traverse(o => { if (o.isMesh && !o.material.isMeshBasicMaterial) { o.castShadow = true; o.receiveShadow = true; } });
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
  let p = []; const box = (w, h, d) => rbox(w, h, d, Math.min(w, h, d) * .25, 2);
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
M.wMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .35 });
M.weaponMesh = (type, rar = 0) => { const g = new T.Group(); const m = new T.Mesh(M.weaponGeo(type, rar), M.wMat); m.castShadow = true; g.add(m); return g; };

/* ---------- Luftschiff „Wolkenwal" (eigener Entwurf) ---------- */
M.makeAirship = () => {
  const g = new T.Group(), P = M.part, Q = [], X = [], Gl = [];
  // Walkörper als Rotationskörper: Kopf vorne (+z), schlanker Schwanz hinten
  const prof = [];
  const RAD = z => { const f = z > 3, zn = Math.min(1, Math.abs(z - 3) / (f ? 11.2 : 18.2)); return f ? 5.3 * Math.pow(Math.max(0, 1 - Math.pow(zn, 2.3)), 1 / 2.3) : 5.3 * Math.pow(Math.max(0, 1 - Math.pow(zn, 1.7)), .85) + .45 * zn; };
  for (let i = 0; i <= 40; i++) { const t = .5 - .5 * Math.cos(Math.PI * i / 40), z = -15 + t * 29.2; prof.push(new T.Vector2(Math.max(.001, i === 40 ? 0 : i === 0 ? 0 : RAD(z)), z)); }
  const bodyG = new T.LatheGeometry(prof, 40); bodyG.rotateX(Math.PI / 2); bodyG.scale(1, .86, 1);
  // Farbverlauf: Rücken blau, Bauch hell mit Rillen
  const pos = bodyG.attributes.position, col = new Float32Array(pos.count * 3), top = new T.Color('#5e9fe0'), mid = new T.Color('#8cc4f2'), bel = new T.Color('#f3f8ff'), groove = new T.Color('#cfe0f2'), c = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), z = pos.getZ(i), ny = y / 4.5;
    if (ny < -.25) { const gr = Math.sin(pos.getX(i) * 3.2) > .75; c.copy(gr ? groove : bel); } else c.copy(mid).lerp(top, BB.clamp((ny + .1) * 1.4, 0, 1));
    if (z < -11) c.lerp(top, .3);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  bodyG.setAttribute('color', new T.BufferAttribute(col, 3));
  const body = new T.Mesh(bodyG, M.vcGloss); body.castShadow = true; g.add(body);
  // Gesicht: Augen, Maul, Wangen – genau auf der Körperoberfläche platziert
  const rad = RAD;
  const surf = (z, a, o = 0) => { const r = rad(z) + o; return [Math.sin(a) * r, Math.cos(a) * r * .86, z]; };
  for (const sx of [1, -1]) {
    const e = surf(10.2, sx * 1.2, -.1), rot = [0, sx * .9, 0];
    Q.push(P(new T.SphereGeometry(.95, 22, 16), '#ffffff', e, rot, [1, 1.1, .55]));
    const e2 = surf(10.45, sx * 1.22, .3); Gl.push(P(new T.SphereGeometry(.55, 18, 14), '#1b2433', e2, rot, [1, 1.1, .5]));
    const e3 = surf(10.7, sx * 1.17, .5); Gl.push(P(new T.SphereGeometry(.17, 10, 8), '#ffffff', e3));
    const br = surf(10.1, sx * 1.02, .15); Q.push(P(rbox(1.2, .22, .3, .1), '#3e6fb0', br, [0, sx * .9, sx * -.25]));
    const ck = surf(10.9, sx * 1.75, -.05); Q.push(P(new T.SphereGeometry(.6, 14, 10), '#ff9fb2', ck, [0, sx * .9, 0], [1, .6, .28]));
    // Brustflossen
    Q.push(P(new T.SphereGeometry(1.6, 16, 10), '#5e9fe0', [sx * 5.0, -1.8, 4], [.3, sx * .3, sx * -.75], [1.9, .22, 1]));
  }
  // Maul als geschwungene Röhre über die Vorderseite
  const mp = []; for (let i = 0; i <= 16; i++) { const a = -1.75 + i / 16 * 3.5, z = 12.9 - Math.abs(a) * 1.7; mp.push(new T.Vector3(...surf(z, Math.PI - a * .55, .02))); }
  Q.push(P(new T.TubeGeometry(new T.CatmullRomCurve3(mp), 40, .13, 6), '#23324d'));
  // Schwanzflosse (waagerecht) + kleine Rückenflosse
  Q.push(P(new T.SphereGeometry(2.4, 18, 10), '#4f8fd6', [2.3, .3, -16.4], [0, -.5, 0], [1.4, .16, .7]));
  Q.push(P(new T.SphereGeometry(2.4, 18, 10), '#4f8fd6', [-2.3, .3, -16.4], [0, .5, 0], [1.4, .16, .7]));
  Q.push(P(new T.ConeGeometry(.9, 2.2, 12), '#4f8fd6', [0, 4.6, -3], [-.5, 0, 0], [.35, 1, 1]));
  // Fontäne aus dem Blasloch (Dekoration)
  Q.push(P(new T.CylinderGeometry(.5, .6, .25, 16), '#4878b0', [0, 4.05, 6.2]));
  // Gondel: Holzhütte mit Dach, Fenstern und Geländer
  const gy = -6.2;
  Q.push(P(rbox(4.6, 2.6, 8.4, .25), '#c98a4b', [0, gy, 1]));
  for (let i = 0; i < 7; i++) Q.push(P(rbox(4.66, .07, 8.46, .03), '#a86d36', [0, gy - 1.1 + i * .36, 1]));
  Q.push(P(rbox(5.2, .4, 9.2, .18), '#d9573e', [0, gy + 1.45, 1]));
  Q.push(P(rbox(5.4, .25, 9.6, .1), '#f2c84b', [0, gy - 1.4, 1]));
  for (let i = 0; i < 4; i++) for (const sx of [1, -1]) { Gl.push(P(rbox(.08, .9, 1.2, .04), '#9fe3ff', [sx * 2.33, gy + .2, -1.9 + i * 1.95])); Q.push(P(rbox(.12, 1.06, 1.36, .05), '#7a4a22', [sx * 2.3, gy + .2, -1.9 + i * 1.95])); }
  Gl.push(P(rbox(2.4, .9, .08, .04), '#9fe3ff', [0, gy + .2, 5.24]));
  // Geländer-Plattform hinten (Absprungrampe)
  Q.push(P(rbox(4.6, .2, 2.6, .08), '#a86d36', [0, gy - 1.3, -4.5]));
  for (let i = 0; i < 6; i++) for (const sx of [1, -1]) X.push(P(new T.CylinderGeometry(.05, .05, .9, 6), '#9aa3ad', [sx * 2.2, gy - .8, -3.4 - i * .44]));
  for (const sx of [1, -1]) X.push(P(new T.CylinderGeometry(.06, .06, 2.6, 6), '#9aa3ad', [sx * 2.2, gy - .35, -4.5], [Math.PI / 2, 0, 0]));
  // Seile zwischen Wal und Gondel
  for (const [sx, sz] of [[1, 4.5], [-1, 4.5], [1, -2.8], [-1, -2.8]]) X.push(P(new T.CylinderGeometry(.06, .06, 3.2, 6), '#5a4a3a', [sx * 1.9, -4, sz], [0, 0, sx * .35]));
  // Motorgondeln
  const props = [];
  for (const sx of [1, -1]) {
    X.push(P(capsule(.65, .55, 2.2, 16), '#e9ecef', [sx * 4.4, gy + .6, -.6], [Math.PI / 2, 0, 0]));
    X.push(P(new T.TorusGeometry(.62, .1, 8, 20), '#d9573e', [sx * 4.4, gy + .6, .3]));
    X.push(P(rbox(2, .2, .6, .08), '#9aa3ad', [sx * 3.3, gy + .6, -.6]));
    X.push(P(new T.ConeGeometry(.3, .6, 12), '#f2c84b', [sx * 4.4, gy + .6, -2.4], [-Math.PI / 2, 0, 0]));
  }
  // Laterne & Wimpel
  Gl.push(P(new T.SphereGeometry(.3, 12, 10), '#ffe08a', [0, gy - 1.6, 5.4]));
  const add = (parts, mat) => { if (!parts.length) return; const m = new T.Mesh(M.merge(parts), mat); m.castShadow = true; g.add(m); };
  add(Q, M.vcMat); add(X, M.vcMetal); add(Gl, M.vcGloss);
  for (const sx of [1, -1]) {
    const pr = new T.Group(); pr.position.set(sx * 4.4, gy + .6, -2.75);
    for (let k = 0; k < 3; k++) { const bl = new T.Mesh(rbox(.28, 1.7, .06, .03), M.vcMat); bl.geometry = M.merge([P(rbox(.3, 1.6, .06, .03), '#3a3f4a', [0, .85, 0], [0, .35, 0])]); bl.rotation.z = k * Math.PI * 2 / 3; pr.add(bl); }
    g.add(pr); props.push(pr);
  }
  g.userData.props = props;
  return g;
};
/* ---------- Gleitschirm (eigener Entwurf): gewölbte Kappe mit Kammern und Leinen ---------- */
M.makeGlider = (col = '#ff8a3d', col2 = '#ffffff') => {
  const NU = 14, NV = 5, span = 3.6, chord = 1.5, arc = 1.15;
  const pos = [], cols = [], idx = [], ca = new T.Color(col), cb = new T.Color(col2), c = new T.Color();
  const pt = (u, v, out) => { // u: -1..1 Spannweite, v: 0..1 Profiltiefe, out: Ober-/Unterseite
    const a = u * arc, R = span / 2 / Math.sin(arc);
    const th = Math.sin(v * Math.PI) * (out ? .14 : .03) * (1 - Math.abs(u) * .4);
    const rr = R + (out ? th : -th);
    return [Math.sin(a) * rr, Math.cos(a) * rr - R + 2.75, (v - .4) * chord * (1 - Math.abs(u) * .25)];
  };
  for (const out of [1, 0]) for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
    const u = i / NU * 2 - 1, v = j / NV; const p = pt(u, v, out); pos.push(...p);
    const cell = Math.floor(i / 2) % 2; c.copy(cell ? ca : cb); if (!out) c.multiplyScalar(.75); if (Math.abs(u) > .85) c.copy(ca).multiplyScalar(out ? .8 : .6);
    cols.push(c.r, c.g, c.b);
  }
  const W = NV + 1, off = (NU + 1) * W;
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * W + j, b = a + W; idx.push(a, a + 1, b, b, a + 1, b + 1); idx.push(off + a, off + b, off + a + 1, off + b, off + b + 1, off + a + 1); }
  // Vorder- und Hinterkante schließen
  for (let i = 0; i < NU; i++) { const a = i * W, b = a + W; idx.push(a, b, off + a, b, off + b, off + a); const e = i * W + NV, f = e + W; idx.push(e, off + e, f, f, off + e, off + f); }
  const cg = new T.BufferGeometry(); cg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); cg.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); cg.setIndex(idx); cg.computeVertexNormals();
  const canopy = new T.Mesh(cg, new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: T.DoubleSide })); canopy.castShadow = true;
  // Leinen von der Kappe zu den Schultern
  const lp = [];
  for (let i = 0; i <= NU; i += 2) for (const v of [.15, .65]) { const u = i / NU * 2 - 1, p = pt(u, v, 0); lp.push(p[0], p[1], p[2], u > 0 ? .28 : -.28, 1.55, -.05); }
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3));
  const lines = new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0x3a3a3a, transparent: true, opacity: .7 }));
  const g = new T.Group(), inner = new T.Group(); inner.add(canopy, lines); g.add(inner); g.userData.inner = inner;
  return g;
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
