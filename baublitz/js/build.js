/* BAUBLITZ – Bausystem: Wände, Böden, Rampen, Dächer auf dem Raster. Schaden, Einsturz, Raycasts. */
'use strict';
(() => {
const T = THREE, G = BB.G, H = BB.H;
BB.MATS = { wood: { n: 'Holz', hp: 150, grow: 1.8, c: '#c98f55' }, stone: { n: 'Stein', hp: 300, grow: 3.6, c: '#8a909c' }, metal: { n: 'Metall', hp: 500, grow: 5.5, c: '#c6cfdb' } };
BB.PIECES = { wall: { n: 'Wand', e: '🧱' }, floor: { n: 'Boden', e: '⬛' }, ramp: { n: 'Rampe', e: '📐' }, cone: { n: 'Dach', e: '🔺' } };
const COST = 10;
BB.BUILD_COST = COST;

/* Geometrien (Ursprung: Wand unten Mitte, Boden Mitte, Rampe Zellmitte unten, Dach Mitte unten) */
const bx = (w, h, d, x, y, z) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
const mergeUV = gs => {
  let n = 0; const ng = gs.map(g => { const q = g.toNonIndexed(); n += q.attributes.position.count; return q; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
  for (const g of ng) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; }
  const r = new T.BufferGeometry(); r.setAttribute('position', new T.BufferAttribute(pos, 3)); r.setAttribute('normal', new T.BufferAttribute(nor, 3)); r.setAttribute('uv', new T.BufferAttribute(uv, 2)); r.computeBoundingSphere(); return r;
};
const WT = .3;
// lokale Kästen [x0,x1,y0,y1] der Wand-Varianten
const WALLBOX = [
  [[-G / 2, G / 2, 0, H]],
  [[-G / 2, -.8, 0, H], [.8, G / 2, 0, H], [-.8, .8, 2.7, H]],
  [[-G / 2, -.8, 0, H], [.8, G / 2, 0, H], [-.8, .8, 0, 1.3], [-.8, .8, 2.7, H]],
];
const wallGeo = v => mergeUV(WALLBOX[v].map(([x0, x1, y0, y1]) => bx(x1 - x0, y1 - y0, WT, (x0 + x1) / 2, (y0 + y1) / 2, 0)));
const GEO = {
  wall0: wallGeo(0), wall1: wallGeo(1), wall2: wallGeo(2),
  floor: bx(G, WT, G, 0, 0, 0),
  ramp: (() => { const g = new T.BoxGeometry(G * Math.SQRT2, WT, G); g.rotateZ(Math.PI / 4); g.translate(0, H / 2, 0); return g; })(),
  cone: (() => { const g = new T.ConeGeometry(G / Math.SQRT2, 2.2, 4, 1); g.rotateY(Math.PI / 4); g.translate(0, 1.1, 0); return g; })(),
};
BB.PIECE_GEO = GEO;
const CONE_H = 2.2;
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

class Build {
  constructor(scene, world) {
    this.scene = scene; this.world = world; this.pieces = new Map(); this.cells = new Map(); this.growing = new Set(); this.stamp = 1; this.fx = [];
    this.meshes = {};
    const cap = { wall0: 3600, wall1: 900, wall2: 1400, floor: 2600, ramp: 900, cone: 1600 };
    for (const g in GEO) for (const m in BB.MATS) {
      const im = new T.InstancedMesh(GEO[g], M_(m), cap[g]); im.castShadow = im.receiveShadow = true;
      const white = new T.Color(1, 1, 1); for (let i = 0; i < cap[g]; i++) im.setColorAt(i, white);
      im.count = 0; im.frustumCulled = false; im.userData = { free: [], used: 0 };
      im.instanceColor.setUsage(T.DynamicDrawUsage); im.instanceMatrix.setUsage(T.DynamicDrawUsage);
      scene.add(im); this.meshes[g + '_' + m] = im;
    }
    this.preview = {};
    for (const g in GEO) { const p = new T.Mesh(GEO[g], BB.M.ghost); p.visible = false; p.renderOrder = 5; scene.add(p); this.preview[g] = p; }
  }
  /* ----- Schlüssel & Form ----- */
  static key(s) { return s.t === 'wall' ? 'w' + s.o + s.i + ',' + s.j + ',' + s.k : s.t[0] + s.i + ',' + s.j + ',' + s.k; }
  shape(s) {
    const p = Object.assign({}, s); p.v = p.v || 0;
    const x0 = s.i * G, z0 = s.j * G, y0 = s.k * H;
    p.boxes = []; p.tris = null; p.rot = 0;
    if (s.t === 'wall') {
      if (s.o === 'x') { p.cx = x0 + G / 2; p.cz = z0; p.rot = 0; } else { p.cx = x0; p.cz = z0 + G / 2; p.rot = Math.PI / 2; }
      p.cy = y0; p.geo = 'wall' + p.v;
      for (const [a, b, c, d] of WALLBOX[p.v]) {
        if (s.o === 'x') p.boxes.push({ x0: p.cx + a, x1: p.cx + b, y0: y0 + c, y1: y0 + d, z0: p.cz - WT / 2, z1: p.cz + WT / 2 });
        else p.boxes.push({ x0: p.cx - WT / 2, x1: p.cx + WT / 2, y0: y0 + c, y1: y0 + d, z0: p.cz + a, z1: p.cz + b });
      }
      p.aabb = s.o === 'x' ? { x0: x0, x1: x0 + G, y0, y1: y0 + H, z0: z0 - WT / 2, z1: z0 + WT / 2 } : { x0: x0 - WT / 2, x1: x0 + WT / 2, y0, y1: y0 + H, z0, z1: z0 + G };
    } else if (s.t === 'floor') {
      p.cx = x0 + G / 2; p.cz = z0 + G / 2; p.cy = y0; p.geo = 'floor';
      p.boxes.push({ x0, x1: x0 + G, y0: y0 - WT / 2, y1: y0 + WT / 2, z0, z1: z0 + G });
      p.aabb = p.boxes[0];
    } else if (s.t === 'ramp') {
      p.cx = x0 + G / 2; p.cz = z0 + G / 2; p.cy = y0; p.geo = 'ramp'; p.d = s.d | 0; p.rot = -p.d * Math.PI / 2;
      p.aabb = { x0, x1: x0 + G, y0, y1: y0 + H, z0, z1: z0 + G };
      const [dx, dz] = DIRS[p.d], c = [];
      // Ecken: niedrige Kante gegenüber der Richtung
      const corner = (u, v) => { // u: -1..1 entlang Richtung, v: quer
        const px = p.cx + dx * u * G / 2 + (-dz) * v * G / 2, pz = p.cz + dz * u * G / 2 + dx * v * G / 2;
        return new T.Vector3(px, y0 + (u + 1) / 2 * H + .12, pz);
      };
      const a = corner(-1, -1), b = corner(-1, 1), cc = corner(1, 1), d = corner(1, -1);
      p.tris = [[a, b, cc], [a, cc, d]];
    } else {
      p.cx = x0 + G / 2; p.cz = z0 + G / 2; p.cy = y0; p.geo = 'cone';
      p.aabb = { x0, x1: x0 + G, y0, y1: y0 + CONE_H, z0, z1: z0 + G };
      const ap = new T.Vector3(p.cx, y0 + CONE_H, p.cz), k = [[x0, z0], [x0 + G, z0], [x0 + G, z0 + G], [x0, z0 + G]].map(([x, z]) => new T.Vector3(x, y0, z));
      p.tris = [[k[0], k[1], ap], [k[1], k[2], ap], [k[2], k[3], ap], [k[3], k[0], ap]];
    }
    p.key = Build.key(p);
    return p;
  }
  /* Höhe einer Rampe/Dach-Oberfläche an (x,z) oder null */
  surf(p, x, z) {
    if (x < p.aabb.x0 - .01 || x > p.aabb.x1 + .01 || z < p.aabb.z0 - .01 || z > p.aabb.z1 + .01) return null;
    if (p.t === 'ramp') {
      const [dx, dz] = DIRS[p.d]; const u = ((x - p.cx) * dx + (z - p.cz) * dz) / (G / 2);
      return p.cy + BB.clamp((u + 1) / 2, 0, 1) * H + .12;
    }
    if (p.t === 'cone') { const m = Math.max(Math.abs(x - p.cx), Math.abs(z - p.cz)) / (G / 2); return p.cy + CONE_H * (1 - Math.min(1, m)); }
    return null;
  }
  /* ----- Raster-Hash ----- */
  _cellsOf(a, f) { const i0 = Math.floor((a.x0 + .001) / G), i1 = Math.floor((a.x1 - .001) / G), j0 = Math.floor((a.z0 + .001) / G), j1 = Math.floor((a.z1 - .001) / G); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) f(i + ',' + j); }
  _reg(p) { this._cellsOf(p.aabb, k => { let s = this.cells.get(k); if (!s) this.cells.set(k, s = new Set()); s.add(p); }); }
  _unreg(p) { this._cellsOf(p.aabb, k => { const s = this.cells.get(k); if (s) { s.delete(p); if (!s.size) this.cells.delete(k); } }); }
  near(x0, z0, x1, z1, f) {
    const st = ++this.stamp; const i0 = Math.floor(x0 / G), i1 = Math.floor(x1 / G), j0 = Math.floor(z0 / G), j1 = Math.floor(z1 / G);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const s = this.cells.get(i + ',' + j); if (s) for (const p of s) if (p._st !== st) { p._st = st; if (f(p) === false) return; } }
  }
  /* ----- Instanzen ----- */
  _show(p, scale = 1) {
    const im = this.meshes[p.geo + '_' + p.mat];
    if (p.slot == null) { p.slot = im.userData.free.length ? im.userData.free.pop() : im.userData.used++; if (p.slot >= im.instanceMatrix.count) { p.slot = null; return; } im.count = Math.max(im.count, p.slot + 1); }
    this._mat(p, im, scale);
    im.setColorAt(p.slot, p.tint || WHITE); im.instanceColor.needsUpdate = true;
  }
  _mat(p, im, scale) {
    _q.setFromAxisAngle(_Y, p.rot); _v.set(p.cx, p.cy, p.cz); _s.set(scale, scale, scale);
    if (p.t === 'wall' || p.t === 'ramp' || p.t === 'cone') { _s.y = scale; }
    _m.compose(_v, _q, _s); im.setMatrixAt(p.slot, _m); im.instanceMatrix.needsUpdate = true;
  }
  _hide(p) {
    const im = this.meshes[p.geo + '_' + p.mat]; if (p.slot == null) return;
    _m.makeScale(0, 0, 0); im.setMatrixAt(p.slot, _m); im.instanceMatrix.needsUpdate = true; im.userData.free.push(p.slot); p.slot = null;
  }
  /* ----- Platzieren ----- */
  grounded(a) {
    const W = this.world; let m = -1e9;
    for (const [x, z] of [[(a.x0 + a.x1) / 2, (a.z0 + a.z1) / 2], [a.x0 + .1, a.z0 + .1], [a.x1 - .1, a.z1 - .1], [a.x0 + .1, a.z1 - .1], [a.x1 - .1, a.z0 + .1]]) m = Math.max(m, W.h(x, z));
    return a.y0 <= m + .35;
  }
  touching(a, skip) {
    let hit = null; const e = .07;
    this.near(a.x0 - e, a.z0 - e, a.x1 + e, a.z1 + e, q => { if (q === skip) return; const b = q.aabb; if (b.x0 <= a.x1 + e && b.x1 >= a.x0 - e && b.y0 <= a.y1 + e && b.y1 >= a.y0 - e && b.z0 <= a.z1 + e && b.z1 >= a.z0 - e) { hit = q; return false; } });
    return hit;
  }
  neighbors(p) {
    const a = p.aabb, e = .07, out = [];
    this.near(a.x0 - e, a.z0 - e, a.x1 + e, a.z1 + e, q => { if (q === p) return; const b = q.aabb; if (b.x0 <= a.x1 + e && b.x1 >= a.x0 - e && b.y0 <= a.y1 + e && b.y1 >= a.y0 - e && b.z0 <= a.z1 + e && b.z1 >= a.z0 - e) out.push(q); });
    return out;
  }
  check(s) {
    const p = this.shape(s); if (this.pieces.has(p.key)) return null;
    const a = p.aabb, W = this.world;
    // komplett im Boden? (Mitte oben unter Gelände)
    const top = p.t === 'floor' ? a.y1 : (p.t === 'wall' ? a.y1 : a.y0 + (p.t === 'cone' ? CONE_H : H) * .5);
    if (top < W.h(p.cx, p.cz) - .2) return null;
    if (W.outside && W.outside(p.cx, p.cz)) return null;
    if (!(this.grounded(a) || this.touching(a))) return null;
    return p;
  }
  place(s, o = {}) {
    const p = this.shape(s); if (this.pieces.has(p.key)) return null;
    p.mat = s.mat || 'wood'; const MI = BB.MATS[p.mat];
    p.max = o.max || MI.hp; p.owner = s.owner || ''; p.team = s.team; p.world = !!o.world;
    if (o.tint) p.tint = new T.Color(o.tint);
    if (o.instant) { p.hp = p.max; p.grow = 0; } else { p.hp = Math.max(1, p.max * .3); p.grow = MI.grow; p.age = 0; this.growing.add(p); }
    this.pieces.set(p.key, p); this._reg(p); this._show(p, o.instant ? 1 : .25);
    return p;
  }
  setVariant(p, v) {
    if (p.t !== 'wall' || p.v === v) return;
    this._hide(p); this._unreg(p);
    const n = this.shape(Object.assign({}, p, { v }));
    p.v = v; p.boxes = n.boxes; p.geo = n.geo; this._reg(p); this._show(p, 1);
  }
  update(dt) {
    for (const p of this.growing) {
      p.age += dt; const MI = BB.MATS[p.mat];
      p.hp = Math.min(p.max, p.hp + p.max * .7 / MI.grow * dt);
      if (p.age < .22) this._mat(p, this.meshes[p.geo + '_' + p.mat], .25 + p.age / .22 * .75); else if (p._sc !== 1) { p._sc = 1; this._mat(p, this.meshes[p.geo + '_' + p.mat], 1); }
      if (p.age >= MI.grow || p.hp >= p.max) { this.growing.delete(p); this._mat(p, this.meshes[p.geo + '_' + p.mat], 1); }
    }
    for (let i = this.fx.length - 1; i >= 0; i--) { const f = this.fx[i]; f.t -= dt; if (f.t <= 0) { const p = f.p; if (p.slot != null) { const im = this.meshes[p.geo + '_' + p.mat]; im.setColorAt(p.slot, p.tint || WHITE); im.instanceColor.needsUpdate = true; } this.fx.splice(i, 1); } }
  }
  /* ----- Schaden & Einsturz ----- */
  damage(p, dmg) {
    if (!this.pieces.has(p.key)) return false;
    p.hp -= dmg;
    if (p.slot != null) { const im = this.meshes[p.geo + '_' + p.mat]; _c.copy(p.tint || WHITE).lerp(RED, .55); im.setColorAt(p.slot, _c); im.instanceColor.needsUpdate = true; this.fx.push({ p, t: .09 }); }
    if (p.hp <= 0) { this.destroy(p); return true; }
    return false;
  }
  destroy(p, collapse = true) {
    if (!this.pieces.has(p.key)) return;
    const nb = collapse ? this.neighbors(p) : [];
    this.pieces.delete(p.key); this._unreg(p); this._hide(p); this.growing.delete(p);
    if (this.onBreak) this.onBreak(p);
    if (!collapse) return;
    const seen = new Set();
    for (const n of nb) {
      if (seen.has(n) || !this.pieces.has(n.key)) continue;
      const comp = []; const q = [n]; let ok = false; const vis = new Set([n]);
      while (q.length && comp.length < 2500) {
        const c = q.pop(); comp.push(c);
        if (this.grounded(c.aabb)) { ok = true; break; }
        for (const m of this.neighbors(c)) if (!vis.has(m)) { vis.add(m); q.push(m); }
      }
      for (const c of vis) seen.add(c);
      if (!ok && comp.length < 2500) for (const c of vis) this.destroy(c, false);
    }
  }
  clear(onlyPlayer) { for (const p of [...this.pieces.values()]) if (!onlyPlayer || !p.world) this.destroy(p, false); }
  /* ----- Kollision ----- */
  // höchste begehbare Oberfläche unter feet+step im Kreis (x,z,r)
  ground(x, z, r, feet, step, top) {
    let best = -1e9;
    this.near(x - r, z - r, x + r, z + r, p => {
      if (p.t === 'ramp' || p.t === 'cone') {
        const s = this.surf(p, BB.clamp(x, p.aabb.x0, p.aabb.x1), BB.clamp(z, p.aabb.z0, p.aabb.z1));
        if (s != null && Math.abs(x - BB.clamp(x, p.aabb.x0, p.aabb.x1)) < r * .5 && Math.abs(z - BB.clamp(z, p.aabb.z0, p.aabb.z1)) < r * .5 && s <= feet + step && s > best) best = s;
        return;
      }
      for (const b of p.boxes) if (b.y1 <= feet + step && b.y1 > best && cirBox(x, z, r * .85, b)) best = b.y1;
    });
    return best;
  }
  ceiling(x, z, r, head) {
    let best = 1e9;
    this.near(x - r, z - r, x + r, z + r, p => {
      if (p.t === 'ramp' || p.t === 'cone') { const s = this.surf(p, x, z); if (s != null && s - .3 >= head - .6 && s - .3 < best) best = s - .3; return; }
      for (const b of p.boxes) if (b.y0 >= head - .6 && b.y0 < best && cirBox(x, z, r * .8, b)) best = b.y0;
    });
    return best;
  }
  blocked(x, z, r, feet, step, height) {
    let hit = false;
    this.near(x - r, z - r, x + r, z + r, p => {
      if (p.t === 'ramp' || p.t === 'cone') { const s = this.surf(p, x, z); if (s != null && s > feet + step && s - .35 < feet + height) { hit = true; return false; } return; }
      for (const b of p.boxes) if (b.y1 > feet + step && b.y0 < feet + height && cirBox(x, z, r, b)) { hit = true; return false; }
    });
    return hit;
  }
  /* ----- Raycast (DDA über das Raster) ----- */
  ray(o, d, max) {
    let best = null, bt = max;
    const test = p => {
      if (p._rs === this.rs) return; p._rs = this.rs;
      if (p.tris) { for (const [a, b, c] of p.tris) { const t = rayTri(o, d, a, b, c); if (t != null && t < bt) { bt = t; best = p; } } }
      else for (const b of p.boxes) { const t = rayBox(o, d, b); if (t != null && t < bt) { bt = t; best = p; } }
    };
    this.rs = (this.rs || 0) + 1;
    const dx = d.x, dz = d.z; let i = Math.floor(o.x / G), j = Math.floor(o.z / G);
    const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1;
    let tx = Math.abs(dx) < 1e-9 ? 1e9 : ((i + (dx > 0 ? 1 : 0)) * G - o.x) / dx, tz = Math.abs(dz) < 1e-9 ? 1e9 : ((j + (dz > 0 ? 1 : 0)) * G - o.z) / dz;
    const ddx = Math.abs(dx) < 1e-9 ? 1e9 : G / Math.abs(dx), ddz = Math.abs(dz) < 1e-9 ? 1e9 : G / Math.abs(dz);
    let t = 0, n = 0;
    while (t <= bt && n++ < 400) {
      const s = this.cells.get(i + ',' + j); if (s) for (const p of s) test(p);
      if (tx < tz) { t = tx; tx += ddx; i += si; } else { t = tz; tz += ddz; j += sj; }
    }
    return best ? { t: bt, piece: best } : null;
  }
}
const _m = new T.Matrix4(), _q = new T.Quaternion(), _v = new T.Vector3(), _s = new T.Vector3(), _Y = new T.Vector3(0, 1, 0), _c = new T.Color(), WHITE = new T.Color(1, 1, 1), RED = new T.Color(1, .25, .25);
function M_(m) { return BB.M.MAT[m]; }
function cirBox(x, z, r, b) { const cx = BB.clamp(x, b.x0, b.x1), cz = BB.clamp(z, b.z0, b.z1); const dx = x - cx, dz = z - cz; return dx * dx + dz * dz < r * r; }
BB.cirBox = cirBox;
function rayBox(o, d, b) {
  let t0 = 0, t1 = 1e9;
  for (const [oo, dd, a0, a1] of [[o.x, d.x, b.x0, b.x1], [o.y, d.y, b.y0, b.y1], [o.z, d.z, b.z0, b.z1]]) {
    if (Math.abs(dd) < 1e-9) { if (oo < a0 || oo > a1) return null; continue; }
    let ta = (a0 - oo) / dd, tb = (a1 - oo) / dd; if (ta > tb) { const q = ta; ta = tb; tb = q; }
    if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; if (t0 > t1) return null;
  }
  return t0;
}
BB.rayBox = rayBox;
const e1 = new T.Vector3(), e2 = new T.Vector3(), pv = new T.Vector3(), tv = new T.Vector3(), qv = new T.Vector3();
function rayTri(o, d, a, b, c) {
  e1.subVectors(b, a); e2.subVectors(c, a); pv.crossVectors(d, e2); const det = e1.dot(pv);
  if (Math.abs(det) < 1e-8) return null; const inv = 1 / det; tv.subVectors(o, a); const u = tv.dot(pv) * inv; if (u < 0 || u > 1) return null;
  qv.crossVectors(tv, e1); const v = d.dot(qv) * inv; if (v < 0 || u + v > 1) return null; const t = e2.dot(qv) * inv; return t > 0 ? t : null;
}
BB.rayTri = rayTri;
BB.Build = Build;
})();
