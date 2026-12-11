/* BAUBLITZ – Welt: Insel „Funkelinsel", Arena, Orte, Pflanzen, Truhen, Kollision, Raycast */
'use strict';
(() => {
const T = THREE, G = BB.G, H = BB.H, M = BB.M, P = M.part;
const { box, cyl, sph, cone } = M.geo;

/* ---------- Requisiten-Typen (instanziert) ---------- */
const PROPS = {
  baum: { mat: 'wood', hp: 220, geo: () => M.merge([P(cyl(.28, .38, 3.2, 7), '#7a5232', [0, 1.6, 0]), P(new T.IcosahedronGeometry(2.1, 0), '#4caf50', [0, 4.4, 0]), P(new T.IcosahedronGeometry(1.5, 0), '#5cc35f', [.9, 5.4, .4]), P(new T.IcosahedronGeometry(1.4, 0), '#43a047', [-1, 4.8, -.6])]), col: [['cyl', 0, 0, .45, 0, 3.4]] },
  tanne: { mat: 'wood', hp: 220, geo: () => M.merge([P(cyl(.22, .32, 2, 6), '#6b4528', [0, 1, 0]), P(cone(2.1, 3, 7), '#2f8a5a', [0, 3, 0]), P(cone(1.6, 2.6, 7), '#36a067', [0, 4.6, 0]), P(cone(1.05, 2.2, 7), '#3fb574', [0, 6.1, 0])]), col: [['cyl', 0, 0, .4, 0, 3]] },
  fels: { mat: 'stone', hp: 300, geo: () => M.merge([P(new T.IcosahedronGeometry(1.4, 0), '#8f96a3', [0, .7, 0], [0, 0, 0], [1.2, .85, 1]), P(new T.IcosahedronGeometry(.8, 0), '#a2a9b5', [.9, .5, .5])]), col: [['cyl', 0, 0, 1.45, 0, 1.8]], flat: true },
  busch: { geo: () => M.merge([P(new T.IcosahedronGeometry(.95, 0), '#3d9b4a', [0, .7, 0]), P(new T.IcosahedronGeometry(.7, 0), '#49b257', [.6, .55, .3]), P(new T.IcosahedronGeometry(.65, 0), '#348a40', [-.6, .5, -.2])]), col: [] },
  auto: { mat: 'metal', hp: 350, tintable: true, geo: () => M.merge([P(box(2, .8, 4.2), '#ffffff', [0, .75, 0]), P(box(1.8, .7, 2.2), '#ffffff', [0, 1.5, -.2]), P(box(1.82, .5, .05), '#2b3a4a', [0, 1.55, .92]), P(box(1.82, .5, .05), '#2b3a4a', [0, 1.55, -1.32]), P(box(.05, .45, 1.9), '#2b3a4a', [.91, 1.55, -.2]), P(box(.05, .45, 1.9), '#2b3a4a', [-.91, 1.55, -.2]), ...[[1, 1.35], [-1, 1.35], [1, -1.35], [-1, -1.35]].map(([x, z]) => P(cyl(.4, .4, .3, 10), '#222', [x * .95, .4, z], [0, 0, Math.PI / 2])), P(box(.4, .2, .05), '#ffe9a0', [.6, .85, 2.11]), P(box(.4, .2, .05), '#ffe9a0', [-.6, .85, 2.11])]), col: [['box', -1, -2.1, 1, 2.1, 0, 1.2], ['box', -.9, -1.3, .9, .9, 0, 1.85]], flat: true },
  container: { mat: 'metal', hp: 600, tintable: true, geo: () => M.merge([P(box(2.6, 2.6, 6), '#ffffff', [0, 1.3, 0]), ...[-2.2, -1.1, 0, 1.1, 2.2].map(z => P(box(2.7, 2.4, .12), '#dddddd', [0, 1.3, z])), P(box(2.62, .1, 6.02), '#999', [0, 2.62, 0])]), col: [['box', -1.3, -3, 1.3, 3, 0, 2.65]], flat: true },
  heu: { mat: 'wood', hp: 150, geo: () => M.merge([P(cyl(.9, .9, 1.5, 12), '#e9c75a', [0, .9, 0], [0, 0, Math.PI / 2]), P(cyl(.92, .92, .1, 12), '#c9a43f', [.4, .9, 0], [0, 0, Math.PI / 2]), P(cyl(.92, .92, .1, 12), '#c9a43f', [-.4, .9, 0], [0, 0, Math.PI / 2])]), col: [['box', -.75, -.9, .75, .9, 0, 1.8]], flat: true },
  pilz: { mat: 'wood', hp: 400, geo: () => M.merge([P(cyl(.7, 1, 5, 10), '#f3ead8', [0, 2.5, 0]), P(sph(3.4, 14, 8), '#e2574c', [0, 5.2, 0], [0, 0, 0], [1, .45, 1]), ...[[1.6, .8], [-1.2, 1.9], [.3, -2.2], [-2, -.7], [2.2, -1.4]].map(([x, z]) => P(sph(.45, 8, 6), '#fff6ea', [x, 6.4 - (x * x + z * z) * .09, z], [0, 0, 0], [1, .5, 1]))]), col: [['cyl', 0, 0, .9, 0, 5], ['cyl', 0, 0, 3.2, 5, 6.5]] },
  kristall: { mat: 'stone', hp: 350, geo: () => M.merge([P(new T.OctahedronGeometry(1, 0), '#7ff3ff', [0, 1.6, 0], [0, 0, 0], [.7, 1.8, .7]), P(new T.OctahedronGeometry(.8, 0), '#b48cff', [.9, 1, .3], [0, 0, .4], [.6, 1.4, .6]), P(new T.OctahedronGeometry(.7, 0), '#5fd4ff', [-.8, .9, -.2], [0, 0, -.5], [.6, 1.3, .6])]), col: [['cyl', 0, 0, 1.2, 0, 3]], glow: true },
  muehle: { hp: 99999, geo: () => M.merge([P(cyl(2.2, 3.2, 12, 10), '#f0e4cc', [0, 6, 0]), P(cone(3, 3.2, 10), '#b5523b', [0, 13.6, 0]), P(box(1.4, 2.4, .3), '#6b4528', [0, 1.2, 3.05]), P(box(.8, .8, .2), '#5ad8ff', [0, 7, 2.65]), P(box(.8, .8, .2), '#5ad8ff', [0, 10, 2.35])]), col: [['cyl', 0, 0, 3, 0, 12]] },
  leucht: { hp: 99999, geo: () => M.merge([P(cyl(1.8, 2.6, 6, 12), '#ffffff', [0, 3, 0]), P(cyl(1.6, 1.8, 6, 12), '#e64646', [0, 9, 0]), P(cyl(1.4, 1.6, 6, 12), '#ffffff', [0, 15, 0]), P(cyl(1.9, 1.9, .4, 12), '#333', [0, 18.2, 0]), P(cyl(1.2, 1.2, 2.2, 10), '#ffe58a', [0, 19.5, 0]), P(cone(1.6, 1.6, 10), '#e64646', [0, 21.4, 0])]), col: [['cyl', 0, 0, 2.5, 0, 18]] },
  silo: { hp: 99999, geo: () => M.merge([P(cyl(2.4, 2.4, 10, 14), '#c9d2dd', [0, 5, 0]), P(sph(2.4, 14, 8), '#aeb8c5', [0, 10, 0], [0, 0, 0], [1, .6, 1]), ...[2, 4, 6, 8].map(y => P(cyl(2.45, 2.45, .15, 14), '#8f99a6', [0, y, 0]))]), col: [['cyl', 0, 0, 2.4, 0, 11]] },
  zelt: { mat: 'wood', hp: 120, tintable: true, geo: () => M.merge([P(cone(2.2, 2.6, 4), '#ffffff', [0, 1.3, 0], [0, Math.PI / 4, 0]), P(box(.9, 1.4, .05), '#333', [0, .7, 1.12])]), col: [['cyl', 0, 0, 1.4, 0, 2]] },
  laterne: { hp: 99999, geo: () => M.merge([P(cyl(.08, .1, 4, 6), '#3a3f4a', [0, 2, 0]), P(box(.4, .5, .4), '#ffe58a', [0, 4.2, 0])]), col: [['cyl', 0, 0, .15, 0, 4]] },
};
BB.PROPS = PROPS;

class World {
  constructor(scene, opt) {
    this.scene = scene; this.seed = opt.seed; this.kind = opt.kind; this.rng = BB.rng(opt.seed);
    this.buildRef = opt.build; this.floorLoot = []; this.worldPieces = [];
    this.props = []; this.pcells = new Map(); this.chests = []; this.ammo = []; this.pois = []; this.spawns = [];
    if (opt.kind === 'arena') this.genArena(); else this.genIsland();
  }
  /* ---------- Gelände ---------- */
  hIdx(i, j) { return this.hm[j * (this.N + 1) + i]; }
  h(x, z) {
    const fx = (x - this.x0) / G, fz = (z - this.x0) / G;
    if (fx < 0 || fz < 0 || fx >= this.N || fz >= this.N) return this.edgeH;
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, N1 = this.N + 1, A = this.hm;
    const h00 = A[j * N1 + i], h10 = A[j * N1 + i + 1], h01 = A[(j + 1) * N1 + i], h11 = A[(j + 1) * N1 + i + 1];
    return u + v < 1 ? h00 + (h10 - h00) * u + (h01 - h00) * v : h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v);
  }
  outside(x, z) { return Math.abs(x) > this.lim || Math.abs(z) > this.lim; }
  buildTerrainMesh(colorFn) {
    const N = this.N, N1 = N + 1, pos = new Float32Array(N1 * N1 * 3), col = new Float32Array(N1 * N1 * 3), uv = new Float32Array(N1 * N1 * 2);
    const c = new T.Color();
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const o = j * N1 + i, x = this.x0 + i * G, z = this.x0 + j * G, y = this.hm[o];
      pos[o * 3] = x; pos[o * 3 + 1] = y; pos[o * 3 + 2] = z; uv[o * 2] = x / 6; uv[o * 2 + 1] = z / 6;
      colorFn(x, y, z, i, j, c); c.convertSRGBToLinear(); col[o * 3] = c.r; col[o * 3 + 1] = c.g; col[o * 3 + 2] = c.b;
    }
    const idx = new Uint32Array(N * N * 6); let k = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * N1 + i, b = a + 1, d = a + N1, e = d + 1; idx[k++] = a; idx[k++] = d; idx[k++] = b; idx[k++] = e; idx[k++] = b; idx[k++] = d; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(idx, 1)); g.computeVertexNormals();
    const m = new T.Mesh(g, M.terrainMat); m.receiveShadow = true; this.scene.add(m); this.terrain = m;
  }
  genArena() {
    this.N = 44; this.x0 = -88; this.lim = 80; this.edgeH = 0; this.water = -50;
    this.hm = new Float32Array((this.N + 1) ** 2);
    const g = new T.PlaneGeometry(176, 176); g.rotateX(-Math.PI / 2);
    const tex = M.tex.grid.clone(); tex.needsUpdate = true; tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(44, 44);
    const m = new T.Mesh(g, new T.MeshLambertMaterial({ map: tex })); this.scene.add(m); this.terrain = m;
    // Rand: schwebende Insel-Kante
    const edge = new T.Mesh(new T.CylinderGeometry(126, 60, 40, 8, 1, true), new T.MeshLambertMaterial({ color: 0x6b5a4a, side: T.DoubleSide })); edge.position.y = -20.05; edge.rotation.y = Math.PI / 8; this.scene.add(edge);
    const lim = new T.Mesh(new T.BoxGeometry(160, 30, 160), new T.MeshBasicMaterial({ color: 0x8fe3ff, transparent: true, opacity: .06, side: T.BackSide, depthWrite: false })); lim.position.y = 15; this.scene.add(lim);
    // Randsteine, Bäume und schwebende Inseln für die Kulisse
    const r = this.rng, deco = [];
    for (let i = -10; i <= 10; i++) for (const [x, z] of [[i * 8, -84], [i * 8, 84], [-84, i * 8], [84, i * 8]]) deco.push(P(box(3.6, 1.2 + (Math.abs(i) % 3) * .4, 3.6), (i % 2 ? '#c9b48f' : '#b59f7a'), [x, .3, z]));
    for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = 100 + r() * 30; deco.push(P(cyl(.3, .4, 3, 6), '#7a5232', [Math.cos(a) * d, 1.5, Math.sin(a) * d]), P(new T.IcosahedronGeometry(2 + r(), 0), ['#4caf50', '#5cc35f', '#43a047'][i % 3], [Math.cos(a) * d, 4.2, Math.sin(a) * d])); }
    this.scene.add(new T.Mesh(M.merge(deco), M.vcMatFlat));
    const fl = [];
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + r(), d = 240 + r() * 160, y = 20 + r() * 60, s = 8 + r() * 14; fl.push(P(cone(s, s * 1.6, 7), '#8a6a4a', [Math.cos(a) * d, y - s * .8, Math.sin(a) * d], [Math.PI, 0, 0]), P(cyl(s, s * .95, 2, 7), '#6fbf5a', [Math.cos(a) * d, y + 1, Math.sin(a) * d]), P(new T.IcosahedronGeometry(s * .3, 0), '#3f9b4a', [Math.cos(a) * d + s * .3, y + s * .4, Math.sin(a) * d])); }
    this.scene.add(new T.Mesh(M.merge(fl), M.vcMatFlat));
    this.spawnsArena = [[-22, 0], [22, 0]];
    this.mapImg = null;
  }
  genIsland() {
    const S = 640, N = this.N = S / G; this.x0 = -S / 2; this.lim = S / 2 - 6; this.edgeH = -10; this.water = 0;
    const r = this.rng, nz = BB.makeNoise(this.seed), nz2 = BB.makeNoise(this.seed + 99);
    const N1 = N + 1, hm = this.hm = new Float32Array(N1 * N1);
    const R = 262;
    const base = (x, z) => {
      const a = Math.atan2(z, x), d = Math.hypot(x, z);
      const coast = R + nz.fbm(Math.cos(a) * 1.6 + 5, Math.sin(a) * 1.6 + 5, 3) * 55;
      const m = BB.clamp((coast - d) / 70, -1, 1);
      let h = 6 + nz.fbm(x / 170, z / 170, 4) * 16 + Math.max(0, nz2.fbm(x / 120 + 3, z / 120, 3)) * 34;
      h = m > 0 ? BB.lerp(1.2, h, BB.smooth(Math.min(1, m * 1.4))) : 1.2 + m * 14;
      return h;
    };
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) hm[j * N1 + i] = base(this.x0 + i * G, this.x0 + j * G);
    // Orte festlegen
    const POI = [
      { id: 'stadt', n: 'Neonstadt', r: 44, a: 0, d: 0 },
      { id: 'burg', n: 'Burg Zinnfels', r: 34, a: .35, d: 150 },
      { id: 'dorf', n: 'Mühlendorf', r: 40, a: 1.4, d: 150 },
      { id: 'hof', n: 'Sonnenhof', r: 36, a: 2.4, d: 160 },
      { id: 'pilz', n: 'Pilzhain', r: 40, a: 3.4, d: 150 },
      { id: 'grube', n: 'Kristallgrube', r: 34, a: 4.4, d: 155 },
      { id: 'huetten', n: 'Tannenhütten', r: 32, a: 5.4, d: 150 },
      { id: 'hafen', n: 'Möwenhafen', r: 40, a: 2.0 + r() * .3, d: 228, coast: true },
      { id: 'leucht', n: 'Leuchtturmklippe', r: 22, a: 5.0 + r() * .3, d: 236, coast: true },
    ];
    const rot = r() * Math.PI * 2;
    for (const p of POI) {
      const a = p.a + rot + (p.d ? (r() - .5) * .25 : 0), d = p.d ? p.d + (r() - .5) * 20 : 0;
      p.x = Math.round(Math.cos(a) * d / G) * G; p.z = Math.round(Math.sin(a) * d / G) * G;
      let h0 = 0, n = 0; for (let dz = -p.r; dz <= p.r; dz += 8) for (let dx = -p.r; dx <= p.r; dx += 8) { h0 += base(p.x + dx, p.z + dz); n++; }
      h0 /= n; p.k = Math.max(1, Math.round(h0 / H)); if (p.id === 'grube') p.k = Math.max(1, p.k - 1); if (p.coast) p.k = 1; if (p.id === 'leucht') p.k = 3;
      p.y = p.k * H;
    }
    // Abflachen
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const x = this.x0 + i * G, z = this.x0 + j * G; let h = hm[j * N1 + i];
      for (const p of POI) {
        const dd = Math.max(Math.abs(x - p.x), Math.abs(z - p.z)) - p.r;
        const ext = p.coast ? 26 : 30;
        if (dd <= 0) h = p.y; else if (dd < ext) { const t = BB.smooth(dd / ext); h = BB.lerp(p.y, h, t); }
      }
      if (h > 0 && h < 1.2) h = 1.2;
      hm[j * N1 + i] = h;
    }
    this.pois = POI;
    // Farben
    const cn = BB.makeNoise(this.seed + 5);
    this.buildTerrainMesh((x, y, z, i, j, c) => {
      const v = cn(x / 18, z / 18) * .07, v2 = cn(x / 60 + 9, z / 60) * .08;
      let inPoi = null; for (const p of POI) if (Math.max(Math.abs(x - p.x), Math.abs(z - p.z)) <= p.r) { inPoi = p; break; }
      if (y < .5) c.setRGB(.78 + v, .7 + v, .52 + v);
      else if (y < 2.2 && !inPoi) c.setRGB(.86 + v, .77 + v, .55 + v);
      else if (inPoi && (inPoi.id === 'stadt' || inPoi.id === 'hafen')) c.setRGB(.44 + v, .45 + v, .48 + v);
      else if (inPoi && inPoi.id === 'grube') c.setRGB(.52 + v, .47 + v, .55 + v);
      else if (inPoi && inPoi.id === 'hof' && ((i + j) % 6 < 3)) c.setRGB(.62 + v, .48 + v, .26 + v);
      else if (y > 30) c.setRGB(.52 + v, .53 + v, .55 + v);
      else c.setRGB(.3 + v + v2 + y * .004, .56 + v + v2 * .6, .2 + v * .5);
    });
    // Wasser
    const wg = new T.PlaneGeometry(9000, 9000, 1, 1); wg.rotateX(-Math.PI / 2);
    const wm = new T.Mesh(wg, new T.MeshStandardMaterial({ color: 0x0b6fa6, roughness: .18, metalness: .05, normalMap: M.tex.waterN, normalScale: new T.Vector2(.22, .22), envMapIntensity: .6, transparent: true, opacity: .9 })); wm.receiveShadow = true; wm.position.y = 0; this.scene.add(wm); this.waterMesh = wm;
    const sea = new T.Mesh(new T.PlaneGeometry(9000, 9000), new T.MeshStandardMaterial({ color: 0x0f5a86, roughness: .9 })); sea.rotation.x = -Math.PI / 2; sea.position.y = -6; this.scene.add(sea);
    this.genPOIs(); this.genNature(); this.renderMap();
  }
  /* ---------- Requisiten ---------- */
  addProp(type, x, z, o = {}) {
    const P0 = PROPS[type]; const y = o.y != null ? o.y : this.h(x, z);
    const p = { id: this.props.length, type, x, y, z, rot: o.rot || 0, s: o.s || 1, hp: P0.hp || 1, max: P0.hp || 1, mat: P0.mat, tint: o.tint, alive: true, col: [] };
    const c = Math.cos(p.rot), sn = Math.sin(p.rot);
    for (const cc of P0.col) {
      if (cc[0] === 'cyl') p.col.push({ c: 'cyl', x: x + cc[1], z: z + cc[2], r: cc[3] * p.s, y0: y + cc[4] * p.s, y1: y + cc[5] * p.s });
      else { // Box (gedreht in 90°-Schritten genähert)
        const q = Math.abs(sn) > .7; const x0 = cc[1] * p.s, z0 = cc[2] * p.s, x1 = cc[3] * p.s, z1 = cc[4] * p.s;
        const bx0 = q ? Math.min(z0, z1) : Math.min(x0, x1), bx1 = q ? Math.max(z0, z1) : Math.max(x0, x1), bz0 = q ? Math.min(x0, x1) : Math.min(z0, z1), bz1 = q ? Math.max(x0, x1) : Math.max(z0, z1);
        p.col.push({ c: 'box', x0: x + bx0, x1: x + bx1, z0: z + bz0, z1: z + bz1, y0: y + cc[5] * p.s, y1: y + cc[6] * p.s });
      }
    }
    this.props.push(p);
    const ci = Math.floor(x / 8), cj = Math.floor(z / 8);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = (ci + a) + ',' + (cj + b); let s = this.pcells.get(k); if (!s) this.pcells.set(k, s = []); s.push(p); }
    return p;
  }
  finishProps() {
    const by = {};
    for (const p of this.props) (by[p.type] = by[p.type] || []).push(p);
    this.pmesh = {};
    const m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), s = new T.Vector3(), col = new T.Color();
    for (const t in by) {
      const P0 = PROPS[t], g = P0.geo(), list = by[t];
      const mat = P0.glow ? new T.MeshBasicMaterial({ vertexColors: true }) : (P0.flat ? M.vcMatFlat : M.vcMat);
      const im = new T.InstancedMesh(g, mat, list.length); if (!P0.glow) { im.castShadow = true; im.receiveShadow = true; }
      list.forEach((p, i) => { p.inst = i; q.setFromAxisAngle(new T.Vector3(0, 1, 0), p.rot); v.set(p.x, p.y, p.z); s.set(p.s, p.s, p.s); m4.compose(v, q, s); im.setMatrixAt(i, m4); im.setColorAt(i, col.set(P0.tintable && p.tint || '#ffffff')); });
      this.scene.add(im); this.pmesh[t] = im;
    }
  }
  hitProp(p, dmg) {
    if (!p.alive) return false; p.hp -= dmg;
    const im = this.pmesh[p.type];
    if (p.hp <= 0) { p.alive = false; const m4 = new T.Matrix4().makeScale(0, 0, 0); im.setMatrixAt(p.inst, m4); im.instanceMatrix.needsUpdate = true; return true; }
    // kleines Wackeln
    p.wob = .25; this.wobbling = this.wobbling || new Set(); this.wobbling.add(p);
    return false;
  }
  update(dt, t) {
    if (this.wobbling) for (const p of this.wobbling) {
      p.wob -= dt; const im = this.pmesh[p.type]; const k = Math.max(0, p.wob) * 4;
      const m4 = new T.Matrix4(), q = new T.Quaternion().setFromEuler(new T.Euler(Math.sin(t * 50) * .05 * k, p.rot, Math.cos(t * 40) * .05 * k)); m4.compose(new T.Vector3(p.x, p.y, p.z), q, new T.Vector3(p.s, p.s, p.s));
      if (p.alive) { im.setMatrixAt(p.inst, m4); im.instanceMatrix.needsUpdate = true; }
      if (p.wob <= 0) this.wobbling.delete(p);
    }
    if (this.chestSpark) { this.chestSpark.rotation.y = t * 2; }
    if (this.waterMesh) this.waterMesh.position.y = Math.sin(t * .7) * .08; M.tex.waterN.offset.set(t * .006, t * .0045);
    if (this.blades) this.blades.rotation.z = t * .8;
    if (this.beam) this.beam.rotation.y = t * 1.2;
  }
  nearProps(x, z, f) { const s = this.pcells.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)); if (s) for (const p of s) if (p.alive && f(p) === false) return; }
  /* ---------- Orte bauen ---------- */
  genPOIs() {
    const r = this.rng;
    for (const p of this.pois) {
      const ci = p.x / G, cj = p.z / G, k = p.k;
      if (p.id === 'stadt') {
        for (const [a, b, w, d, f] of [[-9, -9, 3, 3, 3], [2, -10, 4, 3, 2], [-10, 3, 3, 4, 2], [3, 3, 3, 3, 4], [-3, -3, 2, 2, 1], [6, -3, 2, 2, 2], [-6, 9, 3, 2, 1]]) this.house(ci + a, cj + b, k, w, d, f, f > 2 ? 'metal' : 'stone', ['#e8eef7', '#ffd6a5', '#cde7ff', '#ffc9de', '#d9ffd1'][(r() * 5) | 0]);
        for (let i = 0; i < 9; i++) this.addProp('auto', p.x + (r() - .5) * 70, p.z + (r() - .5) * 70, { rot: ((r() * 4) | 0) * Math.PI / 2, tint: ['#e64646', '#3f8cff', '#ffd23f', '#43c463', '#ffffff', '#ff8a3d'][(r() * 6) | 0] });
        for (let i = 0; i < 10; i++) this.addProp('laterne', p.x + (r() - .5) * 80, p.z + (r() - .5) * 80);
      } else if (p.id === 'dorf') {
        for (const [a, b] of [[-8, -7], [3, -8], [-8, 3], [4, 4], [-2, 7]]) this.house(ci + a, cj + b, k, 2 + (r() * 2 | 0), 2, 1 + (r() * 2 | 0), 'wood', ['#fff3d6', '#ffe1c2', '#e7f5ff', '#f6e6ff'][(r() * 4) | 0]);
        const mu = this.addProp('muehle', p.x - 2, p.z - 1);
        const bl = new T.Group(); for (let i = 0; i < 4; i++) { const b = new T.Mesh(M.merge([P(box(1.2, 8, .2), '#f4ead8', [0, 4.6, 0]), P(box(.2, 8.6, .25), '#6b4528', [0, 4.3, 0])]), M.vcMat); b.rotation.z = i * Math.PI / 2; bl.add(b); }
        bl.position.set(mu.x, mu.y + 9.5, mu.z + 3.4); this.scene.add(bl); this.blades = bl;
        for (let i = 0; i < 6; i++) this.addProp('heu', p.x + (r() - .5) * 60, p.z + (r() - .5) * 60, { rot: r() * 3 });
      } else if (p.id === 'hof') {
        this.house(ci - 6, cj - 4, k, 4, 3, 2, 'wood', '#e05a47', true);
        this.house(ci + 3, cj + 3, k, 2, 2, 1, 'wood', '#fff3d6');
        this.addProp('silo', p.x + 16, p.z - 12);
        for (let i = 0; i < 14; i++) this.addProp('heu', p.x + (r() - .5) * 64, p.z + (r() - .5) * 64, { rot: r() * 3 });
      } else if (p.id === 'burg') this.castle(ci, cj, k);
      else if (p.id === 'pilz') {
        for (let i = 0; i < 16; i++) { const a = r() * 7, d = 6 + r() * 32; this.addProp('pilz', p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, { s: .7 + r() * .7, rot: r() * 6 }); }
        this.house(ci - 2, cj - 2, k, 2, 2, 1, 'wood', '#cfe8c8');
      } else if (p.id === 'grube') {
        for (let i = 0; i < 14; i++) { const a = r() * 7, d = 4 + r() * 28; this.addProp('kristall', p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, { s: .8 + r() * .8, rot: r() * 6 }); }
        for (let i = 0; i < 10; i++) { const a = r() * 7, d = 10 + r() * 26; this.addProp('fels', p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, { s: .8 + r() * .7, rot: r() * 6 }); }
        this.house(ci - 7, cj + 3, k, 2, 2, 1, 'stone', '#c9c3d6'); this.house(ci + 5, cj - 6, k, 2, 3, 1, 'metal', '#ffffff');
      } else if (p.id === 'huetten') {
        for (const [a, b] of [[-6, -5], [3, -6], [-5, 3], [4, 3]]) this.house(ci + a, cj + b, k, 2, 2, 1 + (r() * 2 | 0), 'wood', '#d9b48a');
        for (let i = 0; i < 6; i++) this.addProp('zelt', p.x + (r() - .5) * 50, p.z + (r() - .5) * 50, { rot: r() * 3, tint: ['#ff8a3d', '#3f8cff', '#43c463', '#ffd23f'][(r() * 4) | 0] });
      } else if (p.id === 'hafen') {
        const cols = ['#e64646', '#3f8cff', '#ffb830', '#43c463', '#9b6bff'];
        for (let i = 0; i < 14; i++) { const x = p.x + ((i % 5) - 2) * 9 + (r() - .5) * 2, z = p.z + (Math.floor(i / 5) - 1) * 11; const c = this.addProp('container', x, z, { rot: (r() < .5 ? 0 : Math.PI / 2), tint: cols[(r() * 5) | 0] }); if (r() < .35) this.addProp('container', x, z, { y: c.y + 2.65, rot: c.rot, tint: cols[(r() * 5) | 0] }); }
        this.house(ci - 9, cj - 9, k, 4, 3, 1, 'metal', '#dfe6ee');
        // Steg ins Wasser
        const dx = Math.sign(p.x) || 1, dz = Math.sign(p.z) || 1; const ax = Math.abs(p.x) > Math.abs(p.z);
        for (let s = 0; s < 14; s++) for (let w = 0; w < 2; w++) { const i = ax ? ci + dx * (10 + s) : ci + w, j = ax ? cj + w : cj + dz * (10 + s); this.piece({ t: 'floor', i, j, k: 1, mat: 'wood' }); }
      } else if (p.id === 'leucht') {
        this.addProp('leucht', p.x, p.z);
        const bm = new T.Mesh(new T.ConeGeometry(4, 40, 12, 1, true), new T.MeshBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: .12, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }));
        bm.rotation.z = Math.PI / 2; bm.position.x = 20; const bg = new T.Group(); bg.add(bm); bg.position.set(p.x, p.y + 19.5, p.z); this.scene.add(bg); this.beam = bg;
        this.house(ci + 3, cj + 2, k, 2, 2, 1, 'stone', '#f5f5f5');
      }
      // Truhen draußen
      for (let i = 0; i < 3; i++) this.addChest(p.x + (r() - .5) * p.r * 1.6, p.z + (r() - .5) * p.r * 1.6);
      for (let i = 0; i < 3; i++) this.addAmmo(p.x + (r() - .5) * p.r * 1.6, p.z + (r() - .5) * p.r * 1.6);
    }
  }
  piece(s, tint) { const B = this.buildRef; const p = B.place(Object.assign({ owner: 'world' }, s), { instant: true, world: true, tint }); if (p) this.worldPieces.push(p); return p; }
  house(i0, j0, k0, w, d, floors, mat, tint, barn) {
    const r = this.rng; const doorSide = (r() * 4) | 0;
    let rampCell = floors > 1 ? [i0 + (r() * w | 0), j0 + (r() * d | 0)] : null;
    if (rampCell && w > 1) rampCell[0] = i0 + w - 1; // Rampe an die Seite
    for (let f = 0; f < floors; f++) {
      const k = k0 + f;
      for (let i = i0; i < i0 + w; i++) for (let j = j0; j < j0 + d; j++) {
        if (f > 0 && rampCell && i === rampCell[0] && j === rampCell[1]) continue;
        this.piece({ t: 'floor', i, j, k, mat }, tint);
      }
      for (let i = i0; i < i0 + w; i++) for (const [j, side] of [[j0, 3], [j0 + d, 1]]) {
        const v = f === 0 && side === doorSide && i === i0 + (w >> 1) ? 1 : (r() < .35 ? 2 : 0);
        this.piece({ t: 'wall', o: 'x', i, j, k, mat, v }, tint);
      }
      for (let j = j0; j < j0 + d; j++) for (const [i, side] of [[i0, 2], [i0 + w, 0]]) {
        const v = f === 0 && side === doorSide && j === j0 + (d >> 1) ? 1 : (r() < .35 ? 2 : 0);
        this.piece({ t: 'wall', o: 'z', i, j, k, mat, v }, tint);
      }
      if (rampCell && f < floors - 1) this.piece({ t: 'ramp', i: rampCell[0], j: rampCell[1], k, d: (r() * 4) | 0, mat: 'wood' });
      // Truhe im Stockwerk
      if (r() < .75) { const ci = i0 + (r() * w | 0), cj = j0 + (r() * d | 0); if (!(rampCell && ci === rampCell[0] && cj === rampCell[1])) this.addChest(ci * G + G / 2, cj * G + G / 2, k * H + .15); }
      if (r() < .8) this.floorLoot.push([i0 * G + r() * w * G, (k * H) + .2, j0 * G + r() * d * G]);
    }
    const kt = k0 + floors;
    for (let i = i0; i < i0 + w; i++) for (let j = j0; j < j0 + d; j++) {
      this.piece({ t: 'floor', i, j, k: kt, mat }, tint);
      this.piece({ t: 'cone', i, j, k: kt, mat: barn ? 'wood' : (mat === 'metal' ? 'metal' : 'stone') }, barn ? '#9b3a2e' : ['#c0503e', '#5a6f8f', '#6b8f5a', '#8f6b5a'][(r() * 4) | 0]);
    }
  }
  castle(ci, cj, k) {
    const n = 7, mat = 'stone', tint = '#e6e1d6';
    for (let a = -n; a < n; a++) for (const lvl of [0, 1]) {
      const gate = lvl === 0 && (a === -1 || a === 0);
      this.piece({ t: 'wall', o: 'x', i: ci + a, j: cj - n, k: k + lvl, mat, v: gate ? 1 : (lvl ? 2 : 0) }, tint);
      this.piece({ t: 'wall', o: 'x', i: ci + a, j: cj + n, k: k + lvl, mat, v: lvl ? 2 : 0 }, tint);
      this.piece({ t: 'wall', o: 'z', i: ci - n, j: cj + a, k: k + lvl, mat, v: lvl ? 2 : 0 }, tint);
      this.piece({ t: 'wall', o: 'z', i: ci + n, j: cj + a, k: k + lvl, mat, v: gate ? 1 : (lvl ? 2 : 0) }, tint);
    }
    // Wehrgang
    for (let a = -n; a < n; a++) { this.piece({ t: 'floor', i: ci + a, j: cj - n, k: k + 2, mat }, tint); this.piece({ t: 'floor', i: ci + a, j: cj + n - 1, k: k + 2, mat }, tint); this.piece({ t: 'floor', i: ci - n, j: cj + a, k: k + 2, mat }, tint); this.piece({ t: 'floor', i: ci + n - 1, j: cj + a, k: k + 2, mat }, tint); }
    // Rampen hoch
    this.piece({ t: 'ramp', i: ci - n + 1, j: cj - 2, k, d: 3, mat: 'wood' }); this.piece({ t: 'ramp', i: ci - n + 1, j: cj - 3, k: k + 1, d: 3, mat: 'wood' });
    this.piece({ t: 'ramp', i: ci + n - 2, j: cj + 2, k, d: 1, mat: 'wood' }); this.piece({ t: 'ramp', i: ci + n - 2, j: cj + 3, k: k + 1, d: 1, mat: 'wood' });
    // Türme an den Ecken
    for (const [a, b] of [[-n, -n], [n - 1, -n], [-n, n - 1], [n - 1, n - 1]]) {
      for (let l = 2; l < 4; l++) { this.piece({ t: 'wall', o: 'x', i: ci + a, j: cj + b, k: k + l, mat, v: 2 }, tint); this.piece({ t: 'wall', o: 'x', i: ci + a, j: cj + b + 1, k: k + l, mat, v: 2 }, tint); this.piece({ t: 'wall', o: 'z', i: ci + a, j: cj + b, k: k + l, mat, v: 2 }, tint); this.piece({ t: 'wall', o: 'z', i: ci + a + 1, j: cj + b, k: k + l, mat, v: 2 }, tint); }
      this.piece({ t: 'floor', i: ci + a, j: cj + b, k: k + 4, mat }, tint); this.piece({ t: 'cone', i: ci + a, j: cj + b, k: k + 4, mat: 'stone' }, '#4a5f8f');
      this.piece({ t: 'floor', i: ci + a, j: cj + b, k: k + 3, mat }, tint);
      this.addChest((ci + a) * G + G / 2, (cj + b) * G + G / 2, (k + 3) * H + .15);
    }
    this.house(ci - 2, cj - 2, k, 3, 3, 2, mat, '#efe6d2');
  }
  addChest(x, z, y) {
    if (this.outside(x, z)) return;
    const yy = y != null ? y : this.h(x, z);
    if (yy < .5) return;
    this.chests.push({ id: this.chests.length, x, y: yy, z, open: false, rot: this.rng() * 6 });
  }
  addAmmo(x, z) { const y = this.h(x, z); if (y < .5) return; this.ammo.push({ id: this.ammo.length, x, y, z, open: false, rot: this.rng() * 6 }); }
  genNature() {
    const r = this.rng;
    const inPoi = (x, z, m = 0) => this.pois.some(p => Math.max(Math.abs(x - p.x), Math.abs(z - p.z)) < p.r + m);
    const nz = BB.makeNoise(this.seed + 17);
    for (let n = 0, tries = 0; n < 650 && tries < 6000; tries++) {
      const x = (r() - .5) * 600, z = (r() - .5) * 600, y = this.h(x, z);
      if (y < 2.5 || inPoi(x, z, 4)) continue;
      const f = nz.fbm(x / 90, z / 90, 2); if (f < -.1 && r() < .7) continue;
      this.addProp(y > 18 || r() < .4 ? 'tanne' : 'baum', x, z, { s: .8 + r() * .6, rot: r() * 6 }); n++;
    }
    for (let n = 0, tries = 0; n < 190 && tries < 3000; tries++) { const x = (r() - .5) * 600, z = (r() - .5) * 600, y = this.h(x, z); if (y < 1.5 || inPoi(x, z)) continue; this.addProp('fels', x, z, { s: .6 + r() * 1.1, rot: r() * 6 }); n++; }
    for (let n = 0, tries = 0; n < 220 && tries < 3000; tries++) { const x = (r() - .5) * 600, z = (r() - .5) * 600, y = this.h(x, z); if (y < 2 || inPoi(x, z, -6)) continue; this.addProp('busch', x, z, { s: .7 + r() * .6, rot: r() * 6 }); n++; }
    // Straßenautos
    for (let n = 0, tries = 0; n < 18 && tries < 500; tries++) { const x = (r() - .5) * 500, z = (r() - .5) * 500, y = this.h(x, z); if (y < 3 || inPoi(x, z, 6)) continue; this.addProp('auto', x, z, { rot: r() * 6, tint: ['#e64646', '#3f8cff', '#ffd23f', '#43c463', '#ffffff'][(r() * 5) | 0] }); n++; }
    // verstreute Truhen und Boden-Beute
    for (let n = 0, tries = 0; n < 40 && tries < 900; tries++) { const x = (r() - .5) * 520, z = (r() - .5) * 520; if (this.h(x, z) < 2.5) continue; if (n < 22) this.addChest(x, z); else this.addAmmo(x, z); n++; }
    for (let n = 0, tries = 0; n < 60 && tries < 900; tries++) { const x = (r() - .5) * 520, z = (r() - .5) * 520, y = this.h(x, z); if (y < 2.5) continue; this.floorLoot.push([x, y + .1, z]); n++; }
  }
  finishChests() {
    const nC = Math.max(1, this.chests.length), nA = Math.max(1, this.ammo.length);
    this.chestMesh = new T.InstancedMesh(M.chestGeo, M.vcMat, nC); this.chestOpenMesh = new T.InstancedMesh(M.chestOpenGeo, M.vcMat, nC);
    this.ammoMesh = new T.InstancedMesh(M.ammoGeo, M.vcMatFlat, nA); this.chestMesh.castShadow = this.ammoMesh.castShadow = true;
    this.chestSparkMesh = new T.InstancedMesh(new T.OctahedronGeometry(.16), M.chestGlow, nC);
    const m4 = new T.Matrix4(), q = new T.Quaternion(), Z = new T.Matrix4().makeScale(0, 0, 0);
    this.chestMesh.count = this.chests.length; this.chestOpenMesh.count = this.chests.length; this.chestSparkMesh.count = this.chests.length; this.ammoMesh.count = this.ammo.length;
    this.chests.forEach((c, i) => { q.setFromAxisAngle(new T.Vector3(0, 1, 0), c.rot); m4.compose(new T.Vector3(c.x, c.y, c.z), q, new T.Vector3(1, 1, 1)); this.chestMesh.setMatrixAt(i, m4); this.chestOpenMesh.setMatrixAt(i, Z); m4.compose(new T.Vector3(c.x, c.y + 1.25, c.z), q, new T.Vector3(1, 1.6, 1)); this.chestSparkMesh.setMatrixAt(i, m4); });
    this.ammo.forEach((c, i) => { q.setFromAxisAngle(new T.Vector3(0, 1, 0), c.rot); m4.compose(new T.Vector3(c.x, c.y, c.z), q, new T.Vector3(1, 1, 1)); this.ammoMesh.setMatrixAt(i, m4); });
    const wc = new T.Color(1, 1, 1); for (const im of [this.chestMesh, this.chestOpenMesh, this.ammoMesh, this.chestSparkMesh]) for (let i = 0; i < im.instanceMatrix.count; i++) im.setColorAt(i, wc);
    this.scene.add(this.chestMesh, this.chestOpenMesh, this.ammoMesh, this.chestSparkMesh);
  }
  openChest(c) {
    if (c.open) return false; c.open = true; const Z = new T.Matrix4().makeScale(0, 0, 0), m4 = new T.Matrix4(), q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), c.rot);
    this.chestMesh.setMatrixAt(c.id, Z); this.chestSparkMesh.setMatrixAt(c.id, Z); m4.compose(new T.Vector3(c.x, c.y, c.z), q, new T.Vector3(1, 1, 1)); this.chestOpenMesh.setMatrixAt(c.id, m4);
    this.chestMesh.instanceMatrix.needsUpdate = this.chestOpenMesh.instanceMatrix.needsUpdate = this.chestSparkMesh.instanceMatrix.needsUpdate = true; return true;
  }
  openAmmo(c) { if (c.open) return false; c.open = true; this.ammoMesh.setMatrixAt(c.id, new T.Matrix4().makeScale(0, 0, 0)); this.ammoMesh.instanceMatrix.needsUpdate = true; return true; }
  /* ---------- Karte als Bild ---------- */
  renderMap() {
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), img = x.createImageData(S, S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const wx = this.x0 + (i + .5) / S * this.N * G, wz = this.x0 + (j + .5) / S * this.N * G, h = this.h(wx, wz), o = (j * S + i) * 4;
      let r, g, b;
      if (h < .3) { r = 63; g = 170; b = 210; } else if (h < 2.2) { r = 236; g = 220; b = 160; } else if (h > 30) { r = 160; g = 162; b = 168; } else { const s = h * 2.2; r = 100 + s; g = 180 + s * .3; b = 90; }
      img.data[o] = r; img.data[o + 1] = g; img.data[o + 2] = b; img.data[o + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    x.fillStyle = 'rgba(70,70,80,.55)';
    for (const p of this.worldPieces || []) if (p.t === 'floor') { const [u, v] = this.toMap(p.cx, p.cz, S); x.fillRect(u - 1.6, v - 1.6, 3.2, 3.2); }
    this.mapImg = c;
  }
  toMap(x, z, S) { const W = this.N * G; return [(x - this.x0) / W * S, (z - this.x0) / W * S]; }
  /* ---------- Kollision gegen Requisiten ---------- */
  propGround(x, z, r, feet, step) {
    let best = -1e9;
    this.nearProps(x, z, p => { for (const c of p.col) { if (c.y1 > feet + step || c.y1 <= best) continue; if (c.c === 'cyl' ? Math.hypot(x - c.x, z - c.z) < c.r + r * .5 : BB.cirBox(x, z, r * .8, c)) best = c.y1; } });
    return best;
  }
  propBlocked(x, z, r, feet, step, height) {
    let hit = false;
    this.nearProps(x, z, p => { for (const c of p.col) { if (c.y1 <= feet + step || c.y0 >= feet + height) continue; if (c.c === 'cyl' ? Math.hypot(x - c.x, z - c.z) < c.r + r : BB.cirBox(x, z, r, c)) { hit = true; return false; } } });
    return hit;
  }
  rayProps(o, d, max) {
    let best = null, bt = max; const seen = new Set(); const step = 4;
    for (let t = 0; t <= Math.min(max, bt) + step; t += step) {
      const x = o.x + d.x * t, z = o.z + d.z * t; const s = this.pcells.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)); if (!s) continue;
      for (const p of s) {
        if (!p.alive || seen.has(p)) continue; seen.add(p);
        for (const c of p.col) {
          let tt = null;
          if (c.c === 'box') tt = BB.rayBox(o, d, c);
          else { // senkrechter Zylinder
            const ox = o.x - c.x, oz = o.z - c.z, a = d.x * d.x + d.z * d.z, b = 2 * (ox * d.x + oz * d.z), cc = ox * ox + oz * oz - c.r * c.r;
            if (cc < 0) { const y = o.y; if (y >= c.y0 && y <= c.y1) tt = 0; }
            else if (a > 1e-9) { const disc = b * b - 4 * a * cc; if (disc >= 0) { const t1 = (-b - Math.sqrt(disc)) / (2 * a); if (t1 > 0) { const y = o.y + d.y * t1; if (y >= c.y0 && y <= c.y1) tt = t1; } } }
            if (tt == null && Math.abs(d.y) > 1e-6) { const tc = (c.y1 - o.y) / d.y; if (tc > 0) { const x2 = o.x + d.x * tc - c.x, z2 = o.z + d.z * tc - c.z; if (x2 * x2 + z2 * z2 < c.r * c.r) tt = tc; } }
          }
          if (tt != null && tt < bt) { bt = tt; best = p; }
        }
      }
    }
    return best ? { t: bt, prop: best } : null;
  }
  rayTerrain(o, d, max) {
    let prev = 0, step = 1.5;
    if (o.y < this.h(o.x, o.z)) return { t: 0 };
    for (let t = step; t <= max; t += step) {
      const y = o.y + d.y * t; if (y > 80 && d.y > 0) return null;
      if (y < this.h(o.x + d.x * t, o.z + d.z * t)) { let a = prev, b = t; for (let k = 0; k < 8; k++) { const m = (a + b) / 2; if (o.y + d.y * m < this.h(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; } return { t: a }; }
      prev = t; if (t > 40) step = 3;
    }
    return null;
  }
}
BB.World = World;
})();
