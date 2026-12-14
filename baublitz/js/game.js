/* BAUBLITZ – Spielablauf: Modi, Beute, Kampf, Zone, Bots, Netzwerk */
'use strict';
(() => {
const T = THREE, G = BB.G, H = BB.H, M = BB.M;
BB.MODES = {
  solo: { n: 'Inselschlacht Solo', e: '🏝️', d: 'Spring aus dem Wolkenwal, sammle Beute, baue – wer zuletzt steht, gewinnt.', br: true, team: 1, fill: 20 },
  duo: { n: 'Inselschlacht Duo', e: '👯', d: 'Wie Solo, aber zu zweit im Team.', br: true, team: 2, fill: 20 },
  '1v1': { n: '1 gegen 1 Bauschlacht', e: '⚔️', d: 'Arena mit voller Ausrüstung und 500 Material. Wer zuerst 3 Runden gewinnt.', arena: true, team: 1, fill: 2, win: 3 },
  '2v2': { n: '2 gegen 2 Bauschlacht', e: '🤝', d: 'Zwei Teams, eine Arena. Wer zuerst 3 Runden gewinnt.', arena: true, team: 2, fill: 4, win: 3 },
  frei: { n: 'Freies Spiel', e: '🧭', d: 'Die ganze Insel nur für dich (und deine Freunde). Keine Bots, keine Zone.', br: true, team: 1, fill: 0, free: true },
};
BB.DIFF = [{ n: 'Leicht', aim: .15, react: 1.2, build: .15, acc: .45, pdmg: .4, burst: .45 }, { n: 'Mittel', aim: .09, react: .75, build: .35, acc: .65, pdmg: .65, burst: .7 }, { n: 'Schwer', aim: .045, react: .35, build: .7, acc: .9, pdmg: 1, burst: 1 }];
const WEAP_W = [['ar', 26], ['shotgun', 22], ['smg', 18], ['pistol', 14], ['sniper', 8], ['rocket', 4]];
const HEAL_W = [['pflaster', 30], ['schildklein', 30], ['schild', 14], ['medikit', 12]];
const AMMO_N = { leicht: 36, mittel: 30, schwer: 6, schrot: 8, rakete: 2 };
const wpick = (r, list) => { let s = 0; for (const [, w] of list) s += w; let x = r() * s; for (const [k, w] of list) { x -= w; if (x <= 0) return k; } return list[0][0]; };
const rarPick = (r, ws) => { let s = 0; for (const w of ws) s += w; let x = r() * s; for (let i = 0; i < ws.length; i++) { x -= ws[i]; if (x <= 0) return i; } return 0; };

class Match {
  constructor(app, cfg) {
    this.app = app; this.cfg = cfg; this.mode = BB.MODES[cfg.mode]; this.modeId = cfg.mode;
    this.room = cfg.room || null; this.host = !this.room || this.room.isHost; this.myId = cfg.myId;
    this.diff = BB.DIFF[cfg.diff == null ? 1 : cfg.diff];
    this.scene = new T.Scene(); this.t = 0; this.phase = 'bus'; this.feed = []; this.fx = []; this.tracers = []; this.rockets = []; this.items = new Map(); this.itemN = 0; this.placeN = 0;
    this.setupScene();
    this.build = new BB.Build(this.scene, null);
    this.world = new BB.World(this.scene, { seed: cfg.seed, kind: this.mode.arena ? 'arena' : 'island', build: this.build });
    this.build.world = this.world;
    if (!this.mode.arena) { this.world.finishProps(); this.world.finishChests(); }
    this.build.onBreak = p => this.pieceBroke(p);
    this.actors = new Map();
    for (const r of cfg.roster) {
      const a = new BB.Actor({ id: r.id, name: r.name, bot: r.bot, team: r.team, skin: r.skin, style: r.style, local: r.id === this.myId || (r.bot && this.host) });
      a._W = this.world; a._B = this.build; a.onFall = d => this.local(a) && this.damage(a, d, null, 'fall');
      this.actors.set(a.id, a); this.scene.add(a.obj, a.shadow);
      if (a.bot) a.ai = { mode: 'drop', think: Math.random() * .3, strafe: 1, stuckT: 0, react: 0, seenT: -9, goal: new T.Vector3(), lastPos: new T.Vector3(), jumpAt: 0 };
    }
    this.me = this.actors.get(this.myId);
    this.teams = [...new Set(cfg.roster.map(r => r.team))];
    this.mats = { cur: 'wood' };
    this.zoneSetup();
    if (this.mode.arena) this.startRound(1); else { this.spawnLoot(); this.busSetup(); }
    if (this.mode.free) for (const a of this.actors.values()) { a.inv.mats = { wood: 300, stone: 300, metal: 300 }; }
  }
  local(a) { return a && a.local; }
  /* ---------- Szene ---------- */
  setupScene() {
    const S = this.scene, sky = 0xbfe3ff, hq = this.app.SET.q >= 2;
    S.background = new T.Color(sky); S.fog = new T.FogExp2(new T.Color(0xc6e4f7), this.mode.arena ? .003 : .0011);
    this.sunDir = new T.Vector3(.45, .62, .32).normalize();
    const sk = new T.Mesh(new T.SphereGeometry(1400, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new T.Color(0x3d8bf0) }, mid: { value: new T.Color(0x9fd2ff) }, hor: { value: new T.Color(0xe9f4ff) }, gnd: { value: new T.Color(0xcfe6f2) }, sun: { value: this.sunDir } },
      vertexShader: 'varying vec3 vp;void main(){vp=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 top,mid,hor,gnd,sun;varying vec3 vp;
        void main(){vec3 d=normalize(vp);float h=d.y;
          vec3 col=h>0.?mix(mid,top,pow(clamp(h,0.,1.),.7)):gnd;
          col=mix(col,hor,pow(1.-abs(h),12.)*.9);
          float sd=max(dot(d,sun),0.);
          col+=vec3(1.,.86,.62)*pow(sd,8.)*.35+vec3(1.,.9,.7)*pow(sd,64.)*.6;
          col+=vec3(1.,.97,.9)*smoothstep(.9985,.9993,sd)*6.;
          gl_FragColor=vec4(col,1.);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }` }));
    S.add(sk); this.sky = sk;
    try { const pm = new T.PMREMGenerator(this.app.R), es = new T.Scene(); es.add(sk.clone()); this.envRT = pm.fromScene(es, 0, 1, 3000); S.environment = this.envRT.texture; pm.dispose(); } catch (e) { }
    const hemi = new T.HemisphereLight(0xcfe8ff, 0x6f8a52, .45); S.add(hemi);
    const sun = new T.DirectionalLight(0xfff0d6, 2.4); sun.position.copy(this.sunDir).multiplyScalar(150);
    sun.castShadow = true; const sz = hq ? 2048 : 1024; sun.shadow.mapSize.set(sz, sz);
    const sc = sun.shadow.camera; sc.left = -60; sc.right = 60; sc.top = 60; sc.bottom = -60; sc.near = 10; sc.far = 400;
    sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; sun.shadow.radius = 3;
    S.add(sun); S.add(sun.target); this.sun = sun;
    // Wolken: weiche, zusammengesetzte Kugelhaufen
    const cparts = []; const cr = BB.rng(91);
    for (let i = 0; i < 14; i++) { const a = cr() * 6.28, d = cr() * 14, rr = 6 + cr() * 7; cparts.push(M.part(new T.IcosahedronGeometry(rr, 2), '#ffffff', [Math.cos(a) * d * 1.6, cr() * 4 + (rr > 9 ? 2 : 0), Math.sin(a) * d * .8], [0, 0, 0], [1, .72, 1])); }
    const cg = M.merge(cparts);
    const cm = new T.InstancedMesh(cg, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: 0x8fa3b8, emissiveIntensity: .55, fog: false }), 22);
    const r = BB.rng(this.cfg.seed + 3), m4 = new T.Matrix4();
    for (let i = 0; i < 22; i++) { cm.setColorAt(i, new T.Color(1, 1, 1)); const a = r() * 6.28, d = 180 + r() * 700; m4.compose(new T.Vector3(Math.cos(a) * d, 170 + r() * 90, Math.sin(a) * d), new T.Quaternion().setFromEuler(new T.Euler(0, r() * 6, 0)), new T.Vector3(1 + r() * 1.2, .7 + r() * .5, 1 + r())); cm.setMatrixAt(i, m4); }
    S.add(cm); this.clouds = cm;
    // Zone
    const zg = new T.CylinderGeometry(1, 1, 1, 64, 1, true); zg.translate(0, .5, 0);
    this.zoneMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, uniforms: { t: { value: 0 } },
      vertexShader: 'varying vec2 vu;varying float vy;varying vec3 wp;void main(){vu=uv;vec4 w=modelMatrix*vec4(position,1.);vy=w.y;wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: 'uniform float t;varying vec2 vu;varying float vy;varying vec3 wp;void main(){float fd=1.-smoothstep(140.,460.,distance(wp,cameraPosition));float s=sin(vu.x*400.+vy*.15-t*2.)*.5+.5;float l=smoothstep(.0,.5,sin(vy*.08+t*1.3+vu.x*60.)*.5+.5);vec3 c=mix(vec3(.38,.95,1.),vec3(.75,.55,1.),l);gl_FragColor=vec4(c,(.14+s*.08)*fd);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' });
    this.zoneMesh = new T.Mesh(zg, this.zoneMat); this.zoneMesh.visible = false; this.zoneMesh.renderOrder = 3; S.add(this.zoneMesh);
    // Partikel
    this.partGeo = new T.BoxGeometry(.16, .16, .16);
    this.partMesh = new T.InstancedMesh(this.partGeo, new T.MeshBasicMaterial(), 400); for (let i = 0; i < 400; i++) this.partMesh.setColorAt(i, new T.Color(1, 1, 1)); this.partMesh.count = 0; this.partMesh.frustumCulled = false; S.add(this.partMesh); this.parts = [];
    this.tracerMat = new T.LineBasicMaterial({ color: 0xfff6b0, transparent: true, opacity: .8 });
    this.flash = new T.PointLight(0xffd27a, 0, 8); S.add(this.flash);
  }
  /* ---------- Luftschiff ---------- */
  busSetup() {
    const r = BB.rng(this.cfg.seed + 11), a = r() * Math.PI * 2, off = (r() - .5) * 120;
    const dx = Math.cos(a), dz = Math.sin(a), px = -dz * off, pz = dx * off;
    this.bus = { a: new T.Vector3(px - dx * 380, 130, pz - dz * 380), b: new T.Vector3(px + dx * 380, 130, pz + dz * 380), dur: 34, t: 0, dropOpen: 2.5 };
    this.ship = M.makeAirship(); this.ship.position.copy(this.bus.a); this.ship.rotation.y = Math.atan2(dx, dz); this.scene.add(this.ship);
    for (const ac of this.actors.values()) {
      ac.state = 'bus'; ac.obj.visible = false; ac.pos.copy(this.bus.a);
      if (ac.bot) { const tp = this.world.pois[(r() * this.world.pois.length) | 0]; const along = BB.clamp(((tp.x - this.bus.a.x) * dx + (tp.z - this.bus.a.z) * dz) / 760, .05, .9); ac.ai.jumpAt = this.bus.dropOpen + along * this.bus.dur + (r() - .5) * 3; ac.ai.goal.set(tp.x + (r() - .5) * tp.r * 1.6, 0, tp.z + (r() - .5) * tp.r * 1.6); }
    }
    this.phase = 'bus';
  }
  dropActor(a) {
    if (a.state !== 'bus') return;
    a.state = 'sky'; a.obj.visible = true; a.pos.copy(this.ship.position); a.pos.y -= 6; a.vel.set(0, -10, 0); a.yaw = this.ship.rotation.y; a.fallStart = a.pos.y;
    if (a === this.me) { BB.snd('whoosh'); this.app.big('', 0); }
  }
  /* ---------- Zone ---------- */
  zoneSetup() {
    this.zone = null; if (!this.mode.br || this.mode.free) return;
    const r = BB.rng(this.cfg.seed + 21); const P = [[70, 40, 190, 1], [50, 35, 120, 2], [40, 30, 70, 4], [30, 25, 36, 7], [25, 20, 14, 9], [20, 25, 0, 12]];
    let c = { x: 0, z: 0, r: 345 }; const ph = []; let t = 36;
    for (const [wait, shrink, rr, dmg] of P) { const a = r() * 6.28, d = r() * (c.r - rr) * .8; const n = { x: c.x + Math.cos(a) * d, z: c.z + Math.sin(a) * d, r: rr }; ph.push({ from: c, to: n, t0: t + wait, t1: t + wait + shrink, dmg }); t += wait + shrink; c = n; }
    this.zone = { ph, cur: { x: 0, z: 0, r: 345 }, dmg: 1, next: ph[0].to, idx: 0, msg: '' };
    this.zoneMesh.visible = true;
  }
  zoneUpdate() {
    const Z = this.zone; if (!Z) return;
    const t = this.t; let cur = Z.ph[0].from, dmg = 1, next = Z.ph[0].to, info = '', idx = 0;
    for (let i = 0; i < Z.ph.length; i++) {
      const p = Z.ph[i];
      if (t < p.t0) { cur = p.from; next = p.to; dmg = i ? Z.ph[i - 1].dmg : 1; info = 'Zone schrumpft in ' + fmt(p.t0 - t); idx = i; break; }
      if (t < p.t1) { const k = (t - p.t0) / (p.t1 - p.t0); cur = { x: BB.lerp(p.from.x, p.to.x, k), z: BB.lerp(p.from.z, p.to.z, k), r: BB.lerp(p.from.r, p.to.r, k) }; next = p.to; dmg = p.dmg; info = 'Zone schrumpft! ' + fmt(p.t1 - t); idx = i; break; }
      cur = p.to; next = p.to; dmg = p.dmg; info = 'Letzte Zone'; idx = i;
    }
    if (idx !== Z.idx || (t >= Z.ph[idx].t0 && !Z['s' + idx])) { if (t >= Z.ph[idx].t0 && !Z['s' + idx]) { Z['s' + idx] = 1; BB.snd('zone'); this.app.toast('⚠️ Die Zone schrumpft!'); } Z.idx = idx; }
    Z.cur = cur; Z.next = next; Z.dmg = dmg; Z.info = info;
    this.zoneMesh.position.set(cur.x, -20, cur.z); this.zoneMesh.scale.set(Math.max(.1, cur.r), 300, Math.max(.1, cur.r));
  }
  inZone(a) { const Z = this.zone; if (!Z) return true; return Math.hypot(a.pos.x - Z.cur.x, a.pos.z - Z.cur.z) <= Z.cur.r; }
  /* ---------- Beute ---------- */
  rollWeapon(r, rw) { const w = wpick(r, WEAP_W); let rr = rarPick(r, rw); if (w === 'rocket') rr = Math.max(3, rr); return { k: 'w', w, r: rr, clip: BB.WEAP[w].mag }; }
  rollHeal(r) { const h = wpick(r, HEAL_W); return { k: 'h', h, n: BB.HEALS[h].give }; }
  spawnLoot() {
    const W = this.world;
    W.floorLoot.forEach(([x, y, z], i) => {
      const r = BB.rng(BB.hash(this.cfg.seed, 'f', i));
      if (r() < .6) { const w = this.rollWeapon(r, [35, 35, 20, 8, 2]); this.addItem(Object.assign(w, { id: 'f' + i }), x, y, z); this.addItem({ id: 'f' + i + 'a', k: 'a', a: BB.WEAP[w.w].ammo, n: AMMO_N[BB.WEAP[w.w].ammo] }, x + .8, y, z); }
      else if (r() < .6) this.addItem(Object.assign(this.rollHeal(r), { id: 'f' + i }), x, y, z);
      else { const a = ['leicht', 'mittel', 'schrot', 'schwer'][(r() * 4) | 0]; this.addItem({ id: 'f' + i, k: 'a', a, n: AMMO_N[a] }, x, y, z); }
    });
  }
  addItem(it, x, y, z, toss) {
    if (this.items.has(it.id)) return;
    it.x = x; it.y = y; it.z = z; it.vy = toss ? 5 : 0; it.vx = toss ? toss[0] : 0; it.vz = toss ? toss[1] : 0; it.settled = !toss; it.obj = null; it.t = Math.random() * 6;
    this.items.set(it.id, it);
  }
  itemObj(it) {
    const g = new T.Group();
    let m;
    if (it.k === 'w') { m = M.weaponMesh(it.w, it.r); m.scale.setScalar(1.25); m.rotation.y = Math.PI / 2; }
    else if (it.k === 'h') { m = M.weaponMesh(it.h, 0); m.scale.setScalar(1.6); }
    else if (it.k === 'a') { m = new T.Mesh(M.ammoGeo, M.vcMatFlat); m.scale.setScalar(.6); }
    else { m = new T.Mesh(M.matGeo[it.m], M.vcMatFlat); }
    m.position.y = .45; g.add(m); g.userData.m = m;
    const rar = it.k === 'w' ? it.r : it.k === 'h' ? (it.h === 'medikit' || it.h === 'schild' ? 2 : 1) : 0;
    if (it.k !== 'm') { const b = new T.Mesh(M.beamGeo, M.beamMats[rar]); b.scale.set(.6, it.k === 'a' ? .35 : .8, .6); g.add(b); }
    g.position.set(it.x, it.y, it.z); this.scene.add(g); return g;
  }
  removeItem(id) { const it = this.items.get(id); if (!it) return; if (it.obj) this.scene.remove(it.obj); this.items.delete(id); }
  itemsUpdate(dt) {
    const cp = this.app.cam.position;
    for (const it of this.items.values()) {
      if (!it.settled) {
        it.vy -= 20 * dt; it.x += it.vx * dt; it.z += it.vz * dt; it.y += it.vy * dt;
        const g = Math.max(this.world.h(it.x, it.z), this.build.ground(it.x, it.z, .2, it.y + .5, .6));
        if (it.y <= g) { it.y = g + .05; it.settled = true; }
      }
      const d = Math.abs(it.x - cp.x) + Math.abs(it.z - cp.z);
      if (d < 110) {
        if (!it.obj) it.obj = this.itemObj(it);
        it.t += dt; it.obj.position.set(it.x, it.y, it.z); it.obj.userData.m.rotation.y += dt * 1.2; it.obj.userData.m.position.y = .45 + Math.sin(it.t * 2) * .08;
      } else if (it.obj) { this.scene.remove(it.obj); it.obj = null; }
    }
  }
  chestLoot(c) {
    const r = BB.rng(BB.hash(this.cfg.seed, 'c', c.id)); const out = [];
    const w = this.rollWeapon(r, [0, 30, 40, 22, 8]); out.push(w); out.push({ k: 'a', a: BB.WEAP[w.w].ammo, n: AMMO_N[BB.WEAP[w.w].ammo] });
    if (r() < .75) out.push(this.rollHeal(r)); else { const w2 = this.rollWeapon(r, [10, 40, 35, 12, 3]); out.push(w2); }
    out.push({ k: 'm', m: 'wood', n: 30 });
    return out;
  }
  ammoLoot(c) { const r = BB.rng(BB.hash(this.cfg.seed, 'a', c.id)); const out = []; for (let i = 0; i < 2; i++) { const a = ['leicht', 'mittel', 'schrot', 'schwer'][(r() * 4) | 0]; out.push({ k: 'a', a, n: AMMO_N[a] }); } if (r() < .3) out.push({ k: 'a', a: 'rakete', n: 2 }); return out; }
  openChest(c, by, net) {
    if (!this.world.openChest(c)) return;
    BB.snd('chest', this.distTo(c));
    this.chestLoot(c).forEach((it, n) => { const a = n * 1.3 + c.rot; it.id = 'c' + c.id + '_' + n; this.addItem(it, c.x, c.y + .6, c.z, [Math.cos(a) * 2.2, Math.sin(a) * 2.2]); });
    if (!net) this.send({ y: 'co', c: c.id });
  }
  openAmmo(c, by, net) {
    if (!this.world.openAmmo(c)) return; BB.snd('pickup', this.distTo(c));
    this.ammoLoot(c).forEach((it, n) => { const a = n * 2 + c.rot; it.id = 'a' + c.id + '_' + n; this.addItem(it, c.x, c.y + .5, c.z, [Math.cos(a) * 1.5, Math.sin(a) * 1.5]); });
    if (!net) this.send({ y: 'ao', c: c.id });
  }
  distTo(o) { const p = this.app.cam.position; return Math.hypot(o.x - p.x, o.z - p.z); }
  dropItem(a, it, spread = 1) {
    it = Object.assign({}, it); delete it.obj; it.id = a.id + '#' + (a.dropN++) + '_' + Math.floor(this.t * 100);
    const ang = Math.random() * 6.28; const toss = [Math.cos(ang) * 2 * spread, Math.sin(ang) * 2 * spread];
    this.addItem(it, a.pos.x, a.pos.y + .8, a.pos.z, toss);
    this.send({ y: 'it', it: { id: it.id, k: it.k, w: it.w, r: it.r, clip: it.clip, h: it.h, n: it.n, a: it.a, m: it.m }, p: [a.pos.x, a.pos.y + .8, a.pos.z], s: toss });
  }
  /* Aufheben: gibt true zurück wenn genommen */
  give(a, it) {
    const inv = a.inv;
    if (it.k === 'a') { inv.ammo[it.a] = Math.min(BB.AMMO[it.a].max, (inv.ammo[it.a] || 0) + it.n); return true; }
    if (it.k === 'm') { inv.mats[it.m] = Math.min(999, inv.mats[it.m] + it.n); return true; }
    if (it.k === 'h') {
      const H0 = BB.HEALS[it.h];
      for (const s of inv.slots) if (s && s.k === 'h' && s.h === it.h && s.n < H0.stack) { const add = Math.min(it.n, H0.stack - s.n); s.n += add; it.n -= add; if (it.n <= 0) return true; }
    }
    const free = inv.slots.indexOf(null);
    if (free >= 0) { inv.slots[free] = { k: it.k, w: it.w, r: it.r, clip: it.clip, h: it.h, n: it.n }; if (a === this.me && inv.sel === 0 && it.k === 'w') inv.sel = free + 1; return true; }
    // tauschen
    let si = inv.sel ? inv.sel - 1 : 0;
    const old = inv.slots[si]; inv.slots[si] = { k: it.k, w: it.w, r: it.r, clip: it.clip, h: it.h, n: it.n }; inv.sel = si + 1;
    if (old) this.dropItem(a, old, .6);
    return true;
  }
  tryPickup(a, it) {
    if (!this.items.has(it.id)) return false;
    this.give(a, it); this.removeItem(it.id); this.send({ y: 'ip', i: it.id });
    if (a === this.me) { BB.snd('pickup'); if (it.k === 'w') this.app.toast(BB.WEAP[it.w].e + ' ' + BB.WEAP[it.w].n + ' (' + BB.RAR[it.r].n + ')', 1400); }
    return true;
  }
  /* ---------- Treffer-Test ---------- */
  ray(o, d, max, shooter, opt = {}) {
    let best = { t: max, kind: null };
    const bp = this.build.ray(o, d, best.t); if (bp && bp.t < best.t) best = { t: bp.t, kind: 'piece', piece: bp.piece };
    if (!opt.noProps) { const pp = this.world.rayProps(o, d, best.t); if (pp && pp.t < best.t) best = { t: pp.t, kind: 'prop', prop: pp.prop }; }
    const tr = this.world.rayTerrain(o, d, best.t); if (tr && tr.t < best.t) best = { t: tr.t, kind: 'terrain' };
    if (!opt.noActors) for (const a of this.actors.values()) {
      if (!a.alive || a === shooter || a.state === 'bus' || (shooter && a.team === shooter.team)) continue;
      const hy = a.headY(), feet = a.pos.y;
      // Kopf
      const ox = o.x - a.pos.x, oy = o.y - hy, oz = o.z - a.pos.z, b = ox * d.x + oy * d.y + oz * d.z, c = ox * ox + oy * oy + oz * oz - .3 * .3, disc = b * b - c;
      if (disc >= 0) { const t = -b - Math.sqrt(disc); if (t > 0 && t < best.t) best = { t, kind: 'actor', actor: a, head: true }; }
      // Körper (Zylinder)
      const A = d.x * d.x + d.z * d.z, B2 = 2 * (ox * d.x + oz * d.z), C2 = ox * ox + oz * oz - .44 * .44;
      if (A > 1e-8) { const D = B2 * B2 - 4 * A * C2; if (D >= 0) { const t = (-B2 - Math.sqrt(D)) / (2 * A); const y = o.y + d.y * t; if (t > 0 && t < best.t && y >= feet && y <= hy - .22) best = { t, kind: 'actor', actor: a, head: false }; } }
    }
    best.p = new T.Vector3().copy(o).addScaledVector(d, best.t);
    return best;
  }
  /* ---------- Schießen ---------- */
  aimRay(a, cam) {
    // für den Spieler: Kamera-Strahl; für Bots: vom Kopf
    if (cam) { const d = new T.Vector3(); cam.getWorldDirection(d); const o = cam.position.clone(); const head = new T.Vector3(a.pos.x, a.headY(), a.pos.z); const t0 = Math.max(0, head.clone().sub(o).dot(d)); o.addScaledVector(d, t0 - .2); return { o, d }; }
    const cp = Math.cos(a.pitch); return { o: new T.Vector3(a.pos.x, a.headY(), a.pos.z), d: new T.Vector3(Math.sin(a.yaw) * cp, Math.sin(a.pitch), Math.cos(a.yaw) * cp) };
  }
  fire(a, aim, inp) {
    const held = a.held; if (!held || held.k !== 'w' || a.useT > 0) return false;
    const W = BB.WEAP[held.w];
    if (a.cool > 0) return false;
    if (W.melee) return this.swing(a, aim);
    if (a.reloadT > 0) { if (W.perShell && held.clip > 0) a.reloadT = 0; else return false; }
    if (held.clip <= 0) { this.reload(a); if (a === this.me) BB.snd('empty'); return false; }
    a.cool = 1 / W.rate; held.clip--;
    const RM = BB.RAR[held.r].m;
    const moving = a.spd > 1.5, air = !a.grounded;
    let sp = W.spread * (inp.aim ? (W.scope ? .02 : .55) : 1) * (moving ? 1.5 : 1) * (a.crouch ? .75 : 1) * (air ? 1.8 : 1) + a.bloom;
    if (W.first && a.firstShot && !moving) sp *= .1;
    a.bloom = Math.min(.08, a.bloom + (W.auto ? .006 : .012)); a.firstShot = false; a.lastShot = this.t;
    a.C.recoil = 1;
    const muzzle = new T.Vector3(a.pos.x, a.headY() - .25, a.pos.z);
    if (W.proj) { this.launchRocket(a, aim.o.clone(), this.spreadDir(aim.d, sp), held.r); BB.snd(W.snd, this.distTo(a.pos)); this.send({ y: 'rk', a: a.id, o: aim.o.toArray().map(v => +v.toFixed(2)), d: aim.d.toArray().map(v => +v.toFixed(3)), r: held.r }); return true; }
    const n = W.pellets || 1; let hitAny = null, ends = [];
    const agg = new Map();
    for (let i = 0; i < n; i++) {
      const d = this.spreadDir(aim.d, sp);
      const h = this.ray(aim.o, d, W.range, a);
      ends.push(h.p);
      if (h.kind === 'actor') {
        let dmg = W.dmg * RM; if (held.w === 'shotgun') dmg *= 1 - BB.clamp((h.t - 6) / 26, 0, .7); if (h.head) dmg *= W.hs;
        const e = agg.get(h.actor) || { d: 0, hs: false }; e.d += dmg; e.hs = e.hs || h.head; agg.set(h.actor, e); hitAny = h;
      } else if (h.kind === 'piece') { this.hitPiece(a, h.piece, W.dmg * RM * (held.w === 'shotgun' ? 1.2 : 1), false); this.spark(h.p, BB.MATS[h.piece.mat].c, 3); }
      else if (h.kind === 'prop') { this.hitProp(a, h.prop, W.dmg * RM * .5, false); this.spark(h.p, '#c9b28a', 3); }
      else if (h.kind === 'terrain') this.spark(h.p, '#9b8a6a', 2);
    }
    for (const [t, e] of agg) this.hitActor(a, t, Math.round(e.d), e.hs, held.w);
    this.shotFx(a, muzzle, ends, W.snd);
    this.send({ y: 'sh', a: a.id, e: ends.slice(0, 3).map(p => [+p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1)]), w: held.w });
    if (held.clip <= 0 && this.ammoOf(a, held) > 0) setTimeout(() => this.reload(a), 250);
    return true;
  }
  spreadDir(d, sp) {
    if (sp <= 0) return d.clone();
    const u = new T.Vector3(0, 1, 0).cross(d).normalize(), v = d.clone().cross(u).normalize();
    const r = Math.sqrt(Math.random()) * sp, a = Math.random() * 6.28;
    return d.clone().addScaledVector(u, Math.cos(a) * r).addScaledVector(v, Math.sin(a) * r).normalize();
  }
  ammoOf(a, w) { return a.inv.ammo[BB.WEAP[w.w].ammo] || 0; }
  reload(a) {
    const w = a.weapon; if (!w || w.w === 'pick' || a.reloadT > 0) return;
    const W = BB.WEAP[w.w]; if (w.clip >= W.mag || this.ammoOf(a, w) <= 0) return;
    a.reloadT = W.rel; a.reloading = w; if (a === this.me) BB.snd('reload');
  }
  reloadTick(a, dt) {
    if (a.reloadT <= 0) return; a.reloadT -= dt;
    const w = a.reloading; if (!w || a.weapon !== w) { a.reloadT = 0; return; }
    if (a.reloadT <= 0) {
      const W = BB.WEAP[w.w], am = W.ammo;
      if (W.perShell) { if (a.inv.ammo[am] > 0 && w.clip < W.mag) { w.clip++; a.inv.ammo[am]--; if (w.clip < W.mag && a.inv.ammo[am] > 0) a.reloadT = W.rel; } }
      else { const need = W.mag - w.clip, take = Math.min(need, a.inv.ammo[am]); w.clip += take; a.inv.ammo[am] -= take; }
    }
  }
  swing(a, aim) {
    const W = BB.WEAP.pick; a.cool = 1 / W.rate; a.C.swing = 1;
    const h = this.ray(aim.o, aim.d, 3.2 + (aim.cam ? aim.camOff : 0), a);
    if (a === this.me) BB.snd('pick');
    this.send({ y: 'sw', a: a.id });
    if (h.kind === 'actor') this.hitActor(a, h.actor, W.dmg, false, 'pick');
    else if (h.kind === 'piece') { this.hitPiece(a, h.piece, W.bdmg, true); this.spark(h.p, BB.MATS[h.piece.mat].c, 6); }
    else if (h.kind === 'prop') { this.hitProp(a, h.prop, W.bdmg, true); this.spark(h.p, h.prop.mat === 'metal' ? '#c6cfdb' : h.prop.mat === 'stone' ? '#9aa1ad' : '#b98a55', 6); }
    return true;
  }
  hitPiece(a, p, dmg, harvest, net) {
    if (harvest && p.world && a) { const n = p.mat === 'wood' ? 7 : p.mat === 'stone' ? 6 : 5; a.inv.mats[p.mat] = Math.min(999, a.inv.mats[p.mat] + n); if (a === this.me) this.app.matPop(p.mat, n); }
    if (a === this.me || !net) { BB.snd(p.mat, this.distTo({ x: p.cx, z: p.cz })); }
    if (!net) this.send({ y: 'pd', k: p.key, d: Math.round(dmg) });
    this.build.damage(p, dmg);
  }
  hitProp(a, p, dmg, harvest, net) {
    if (!p.alive) return;
    const PT = BB.PROPS[p.type];
    if (harvest && PT.mat && a) { const n = p.type === 'baum' || p.type === 'tanne' ? 7 : 6; a.inv.mats[PT.mat] = Math.min(999, a.inv.mats[PT.mat] + n); if (a === this.me) this.app.matPop(PT.mat, n); }
    if (PT.mat) BB.snd(PT.mat, this.distTo(p));
    if (!net) this.send({ y: 'pp', i: p.id, d: Math.round(dmg) });
    if (PT.hp > 9999) return;
    if (this.world.hitProp(p, harvest ? dmg : dmg * .4)) { for (let i = 0; i < 8; i++) this.spark(new T.Vector3(p.x, p.y + 1.5, p.z), PT.mat === 'stone' ? '#9aa1ad' : PT.mat === 'metal' ? '#c6cfdb' : '#3f9b4a', 2); if (harvest && a) { a.inv.mats[PT.mat] = Math.min(999, a.inv.mats[PT.mat] + 12); if (a === this.me) this.app.matPop(PT.mat, 12); } }
  }
  pieceBroke(p) {
    BB.snd('break', this.distTo({ x: p.cx, z: p.cz }));
    for (let i = 0; i < 7; i++) this.spark(new T.Vector3(p.cx + (Math.random() - .5) * 3, p.cy + Math.random() * 3, p.cz + (Math.random() - .5) * 3), BB.MATS[p.mat].c, 1, 5);
  }
  hitActor(a, t, dmg, head, w) {
    if (a === this.me) { this.app.hitMarker(t, dmg, head, t.sh > 0); BB.snd(head ? 'head' : t.sh > 0 ? 'shield' : 'hit'); }
    a.dmgDone += dmg;
    if (t.local) this.damage(t, dmg, a, w, head);
    else this.send({ y: 'hit', t: t.id, d: dmg, by: a.id, w, h: head ? 1 : 0 });
  }
  damage(t, dmg, by, w, head) {
    if (!t.alive || this.phase === 'end' || (this.roundOver)) return;
    if (w !== 'zone' && w !== 'fall') { t.lastHit = this.t; t.lastBy = by ? by.id : null; if (t.bot) t.ai.attacker = by; }
    let d = dmg;
    if (by && by.bot && !t.bot && w !== 'zone' && w !== 'fall') d *= this.diff.pdmg || 1;
    if (w !== 'zone' && w !== 'fall' && t.sh > 0) { const s = Math.min(t.sh, d); t.sh -= s; d -= s; }
    t.hp -= d;
    if (t === this.me) { this.app.hurt(by); BB.snd('hurt'); }
    if (t.hp <= 0) { t.hp = 0; this.eliminate(t, by, w); }
  }
  eliminate(t, by, w, net) {
    if (!t.alive) return;
    t.alive = false; t.obj.visible = false; t.shadow.visible = false; t.useT = 0; t.reloadT = 0;
    this.placeN++;
    t.place = this.aliveTeams().length + (this.aliveTeams().includes(t.team) ? 0 : 1);
    const killer = by && this.actors.get(by.id || by);
    if (killer && killer !== t) killer.kills++;
    if (killer && killer !== t && killer.alive && !this.mode.arena) { let h = 50; const hp = Math.min(h, 100 - killer.hp); killer.hp += hp; h -= hp; killer.sh = Math.min(100, killer.sh + h); if (killer === this.me) this.app.toast('💚 +50 Leben/Schild für die Ausschaltung!', 1500); }
    this.addFeed(killer, t, w);
    for (let i = 0; i < 14; i++) this.spark(new T.Vector3(t.pos.x, t.pos.y + 1, t.pos.z), BB.SKINS[t.skin].styles[t.style].a, 1, 6);
    if (killer === this.me && t !== this.me) { BB.snd('elim'); this.app.elimMsg(t); }
    if (!net) {
      // Ausrüstung fallen lassen
      if (!this.mode.arena) {
        for (const s of t.inv.slots) if (s) this.dropItem(t, s, 1.4);
        for (const k in t.inv.ammo) if (t.inv.ammo[k] > 0) this.dropItem(t, { k: 'a', a: k, n: t.inv.ammo[k] }, 1.6);
        for (const k in t.inv.mats) if (t.inv.mats[k] > 0) this.dropItem(t, { k: 'm', m: k, n: Math.min(999, t.inv.mats[k]) }, 1.6);
      }
      this.send({ y: 'el', t: t.id, by: killer ? killer.id : null, w });
    }
    if (t === this.me) this.app.died(killer, w);
    this.checkEnd();
  }
  addFeed(k, t, w) {
    const icon = w === 'zone' ? '🌀' : w === 'fall' ? '💨' : w && BB.WEAP[w] ? BB.WEAP[w].e : '💥';
    this.app.feed(k && k !== t ? `<b>${esc(k.name)}</b> ${icon} ${esc(t.name)}` : `${esc(t.name)} ${icon}`);
  }
  aliveTeams() { const s = new Set(); for (const a of this.actors.values()) if (a.alive) s.add(a.team); return [...s]; }
  aliveCount() { let n = 0; for (const a of this.actors.values()) if (a.alive) n++; return n; }
  checkEnd() {
    if (this.mode.free || this.phase === 'end') return;
    const al = this.aliveTeams();
    if (this.mode.arena) {
      if (al.length <= 1 && !this.roundOver) {
        this.roundOver = true; const w = al[0];
        if (w != null) this.score[w] = (this.score[w] || 0) + 1;
        const myT = this.me.team;
        this.app.big(w === myT ? '🏅 Runde gewonnen!' : '💥 Runde verloren', 2.6);
        if (this.score[w] >= this.mode.win) setTimeout(() => this.finish(w), 2600);
        else if (this.host) setTimeout(() => { if (this.phase !== 'end') { this.startRound(this.round + 1); this.send({ y: 'rd', n: this.round }); } }, 3200);
      }
      return;
    }
    if (al.length <= 1) this.finish(al[0]);
  }
  finish(winTeam) {
    if (this.phase === 'end') return; this.phase = 'end';
    const won = winTeam === this.me.team;
    this.app.matchOver(won, this);
  }
  /* ---------- Raketen ---------- */
  launchRocket(a, o, d, rar) {
    const m = new T.Mesh(M.weaponGeo('rocket', rar), M.vcMat); m.scale.setScalar(.45);
    m.position.copy(o).addScaledVector(d, 1.2); m.lookAt(m.position.clone().add(d)); this.scene.add(m);
    this.rockets.push({ a, m, d: d.clone(), t: 0, rar });
  }
  rocketsUpdate(dt) {
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i], step = BB.WEAP.rocket.proj * dt; r.t += dt;
      const h = this.ray(r.m.position, r.d, step, r.a);
      if (h.kind || r.t > 4) { this.explode(r.a, h.kind ? h.p : r.m.position, r.rar); this.scene.remove(r.m); this.rockets.splice(i, 1); continue; }
      r.m.position.addScaledVector(r.d, step);
      if (Math.random() < .7) this.spark(r.m.position.clone(), '#ffb35a', 1, 1);
    }
  }
  explode(a, p, rar) {
    const W = BB.WEAP.rocket, R = W.splash, RM = BB.RAR[rar].m;
    BB.snd('boom', this.distTo(p));
    for (let i = 0; i < 24; i++) this.spark(p.clone(), i % 2 ? '#ffb35a' : '#ff5a3a', 1, 9);
    this.flash.position.copy(p); this.flash.intensity = 6; this.flash.distance = 20;
    if (this.me && this.me.alive) { const d = this.me.pos.distanceTo(p); if (d < 25) this.app.shake(.6 * (1 - d / 25)); }
    if (a && (a.local)) {
      for (const t of this.actors.values()) { if (!t.alive || t.state === 'bus' || (t.team === a.team && t !== a)) continue; const d = Math.hypot(t.pos.x - p.x, t.pos.y + .9 - p.y, t.pos.z - p.z); if (d < R) { const dmg = Math.round(W.dmg * RM * (1 - d / R * .6)); if (t === a) this.damage(a, Math.round(dmg * .4), a, 'rocket'); else this.hitActor(a, t, dmg, false, 'rocket'); } }
      const hit = []; this.build.near(p.x - R, p.z - R, p.x + R, p.z + R, q => { const b = q.aabb; const cx = BB.clamp(p.x, b.x0, b.x1), cy = BB.clamp(p.y, b.y0, b.y1), cz = BB.clamp(p.z, b.z0, b.z1); if (Math.hypot(cx - p.x, cy - p.y, cz - p.z) < R) hit.push(q); });
      for (const q of hit) this.hitPiece(a, q, W.bdmg, false);
    }
  }
  /* ---------- Effekte ---------- */
  spark(p, col, n = 3, sp = 3) {
    for (let i = 0; i < n; i++) { if (this.parts.length >= 400) this.parts.shift(); this.parts.push({ p: p.clone(), v: new T.Vector3((Math.random() - .5) * sp, Math.random() * sp, (Math.random() - .5) * sp), l: .5 + Math.random() * .4, c: new T.Color(col) }); }
  }
  shotFx(a, from, ends, snd) {
    BB.snd(snd, a === this.me ? 0 : this.distTo(a.pos));
    for (const e of ends.slice(0, 4)) {
      const g = new T.BufferGeometry().setFromPoints([from, e]); const l = new T.Line(g, this.tracerMat); this.scene.add(l); this.tracers.push({ l, t: .06 });
    }
    a.C.recoil = 1;
    this.flash.position.copy(from); this.flash.intensity = 2.5; this.flash.distance = 8;
  }
  fxUpdate(dt) {
    for (let i = this.tracers.length - 1; i >= 0; i--) { const t = this.tracers[i]; t.t -= dt; if (t.t <= 0) { this.scene.remove(t.l); t.l.geometry.dispose(); this.tracers.splice(i, 1); } }
    this.flash.intensity = Math.max(0, this.flash.intensity - dt * 30);
    const m4 = new T.Matrix4(), PM = this.partMesh; let n = 0;
    for (let i = this.parts.length - 1; i >= 0; i--) { const q = this.parts[i]; q.l -= dt; if (q.l <= 0) { this.parts.splice(i, 1); continue; } q.v.y -= 12 * dt; q.p.addScaledVector(q.v, dt); }
    for (const q of this.parts) { const s = Math.min(1, q.l * 2.5); m4.makeScale(s, s, s).setPosition(q.p); PM.setMatrixAt(n, m4); PM.setColorAt(n, q.c); n++; }
    PM.count = n; PM.instanceMatrix.needsUpdate = true; if (PM.instanceColor) PM.instanceColor.needsUpdate = true;
  }
  /* ---------- Bauen ---------- */
  standingRamp(a) {
    let r = null; this.build.near(a.pos.x - .1, a.pos.z - .1, a.pos.x + .1, a.pos.z + .1, p => { if (p.t !== 'ramp') return; const s = this.build.surf(p, a.pos.x, a.pos.z); if (s != null && Math.abs(s - a.pos.y) < .45) r = p; });
    return r;
  }
  buildSpec(a, type) {
    const p = a.pos, fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), pit = a.pitch;
    const pi = Math.floor(p.x / G), pj = Math.floor(p.z / G);
    const xdom = Math.abs(fx) > Math.abs(fz);
    const dir = xdom ? (fx > 0 ? 0 : 2) : (fz > 0 ? 1 : 3);
    const ramp = this.standingRamp(a);
    let yEdge = p.y;
    if (ramp) { if (ramp.d === dir) yEdge = ramp.cy + H; else if ((ramp.d + 2) % 4 === dir) yEdge = ramp.cy; }
    let k = Math.floor((yEdge + 1.2) / H);
    const fi = Math.floor((p.x + fx * G * .9) / G), fj = Math.floor((p.z + fz * G * .9) / G);
    if (type === 'wall') {
      const kk = Math.floor(((ramp && ramp.d === dir ? ramp.cy + H : p.y) + 1.2) / H) + (pit > .55 ? 1 : 0);
      return xdom ? { t: 'wall', o: 'z', i: fx > 0 ? pi + 1 : pi, j: pj, k: kk } : { t: 'wall', o: 'x', i: pi, j: fz > 0 ? pj + 1 : pj, k: kk };
    }
    if (type === 'floor') {
      if (pit < -.95) return { t: 'floor', i: pi, j: pj, k: Math.floor((p.y + .5) / H) };
      if (pit > .55) return { t: 'floor', i: pi, j: pj, k: k + 1 };
      return { t: 'floor', i: fi, j: fj, k };
    }
    if (type === 'ramp') {
      if (pit < -.95) return { t: 'ramp', i: pi, j: pj, k: Math.floor((p.y + .5) / H), d: dir };
      return { t: 'ramp', i: fi, j: fj, k: k + (pit > .7 ? 1 : 0), d: dir };
    }
    if (pit > .3) return { t: 'cone', i: pi, j: pj, k: k + 1 };
    return { t: 'cone', i: fi, j: fj, k };
  }
  tryBuild(a, type, mat) {
    if (a.inv.mats[mat] < BB.BUILD_COST && !this.mode.free) return null;
    const s = this.buildSpec(a, type); s.mat = mat; s.owner = a.id; s.team = a.team;
    if (!this.build.check(s)) return null;
    const p = this.build.place(s); if (!p) return null;
    if (!this.mode.free) a.inv.mats[mat] -= BB.BUILD_COST;
    BB.snd('build', this.distTo(p.cx != null ? { x: p.cx, z: p.cz } : a.pos));
    this.send({ y: 'pb', s: { t: s.t, o: s.o, i: s.i, j: s.j, k: s.k, d: s.d, mat, owner: a.id, team: a.team } });
    return p;
  }
  editTarget(a, aim) {
    const h = this.ray(aim.o, aim.d, 7 + (aim.camOff || 0), a, { noActors: true, noProps: true });
    if (h.kind === 'piece' && h.piece.t === 'wall' && (h.piece.team === a.team || h.piece.owner === a.id)) return h.piece;
    return null;
  }
  editWall(p, v) { this.build.setVariant(p, v); BB.snd('build'); this.send({ y: 'pe', k: p.key, v }); }
  /* ---------- Heilen ---------- */
  useHeal(a) {
    const s = a.held; if (!s || s.k !== 'h' || a.useT > 0) return;
    const HL = BB.HEALS[s.h];
    if (HL.hp && a.hp >= HL.cap) { if (a === this.me) this.app.toast('Du bist schon gesund genug!', 1200); return; }
    if (HL.sh && a.sh >= HL.cap) { if (a === this.me) this.app.toast('Dein Schild ist schon voll genug!', 1200); return; }
    a.useT = HL.t; a.useMax = HL.t; a.useItem = s;
  }
  useTick(a, dt) {
    if (a.useT <= 0) return;
    if (a.held !== a.useItem) { a.useT = 0; return; }
    a.useT -= dt;
    if (a.useT <= 0) {
      const s = a.useItem, HL = BB.HEALS[s.h];
      if (HL.hp && a.hp < HL.cap) a.hp = Math.min(HL.cap, a.hp + HL.hp);
      if (HL.sh && a.sh < HL.cap) a.sh = Math.min(HL.cap, a.sh + HL.sh);
      a.hp = Math.min(100, a.hp); a.sh = Math.min(100, a.sh);
      s.n--; if (s.n <= 0) { const i = a.inv.slots.indexOf(s); if (i >= 0) a.inv.slots[i] = null; if (a === this.me) a.inv.sel = 0; }
      if (a === this.me || a.bot) BB.snd('heal', this.distTo(a.pos));
      a.useItem = null;
    }
  }
  /* ---------- Runden (Arena) ---------- */
  startRound(n) {
    this.round = n; this.roundOver = false; this.phase = 'play'; this.score = this.score || {};
    this.build.clear(true);
    for (const t of this.tracers) this.scene.remove(t.l); this.tracers = [];
    const sp = this.world.spawnsArena; const teams = this.teams;
    let idx = {};
    for (const a of this.actors.values()) {
      const ti = teams.indexOf(a.team) % 2; idx[ti] = (idx[ti] || 0) + 1;
      const [x, z] = sp[ti]; a.pos.set(x, 0, z + (idx[ti] - 1) * 8 - (this.mode.team > 1 ? 4 : 0)); a.vel.set(0, 0, 0);
      a.yaw = ti ? -Math.PI / 2 : Math.PI / 2; a.pitch = 0; a.state = 'ground'; a.alive = true; a.obj.visible = true; a.hp = 100; a.sh = 100; a.useT = 0; a.reloadT = 0; a.cool = 0;
      a.inv.slots = [{ k: 'w', w: 'ar', r: 3, clip: 30 }, { k: 'w', w: 'shotgun', r: 3, clip: 5 }, { k: 'w', w: 'smg', r: 2, clip: 30 }, { k: 'w', w: 'sniper', r: 3, clip: 1 }, { k: 'h', h: 'schild', n: 2 }];
      a.inv.ammo = { leicht: 300, mittel: 300, schwer: 30, schrot: 60, rakete: 0 }; a.inv.mats = { wood: 500, stone: 500, metal: 500 }; a.inv.sel = 1;
      if (a.bot) { a.ai.mode = 'fight'; a.ai.react = .8; }
    }
    if (this.me) this.app.roundStart(n, this.score);
  }
  /* ---------- Bots ---------- */
  enemiesOf(a) { const out = []; for (const t of this.actors.values()) if (t.alive && t.team !== a.team && t.state !== 'bus') out.push(t); return out; }
  los(a, t) { const o = new T.Vector3(a.pos.x, a.headY(), a.pos.z), e = new T.Vector3(t.pos.x, t.pos.y + 1.2, t.pos.z), d = e.clone().sub(o), L = d.length(); d.divideScalar(L); const h = this.ray(o, d, L, a, { noActors: true }); return !h.kind; }
  botUpdate(b, dt) {
    const A = b.ai, D = this.diff;
    const inp = { fwd: 0, side: 0, jump: false, crouch: false, sprint: false, aim: false };
    if (b.state === 'bus') { if (this.bus && this.bus.t >= A.jumpAt) this.dropActor(b); return inp; }
    if (b.state === 'sky' || b.state === 'glide') {
      const dx = A.goal.x - b.pos.x, dz = A.goal.z - b.pos.z, d = Math.hypot(dx, dz);
      b.yaw = Math.atan2(dx, dz); inp.fwd = d > 4 ? 1 : 0; b.pitch = d > 60 ? -.8 : 0; return inp;
    }
    A.think -= dt; A.react -= dt;
    if (A.think <= 0) {
      A.think = .25 + Math.random() * .1;
      // Gegner suchen
      let best = null, bd = 1e9;
      const range = b.inv.slots.some(s => s && s.k === 'w' && s.w === 'sniper') ? 130 : 75;
      for (const t of this.enemiesOf(b)) { const d = b.pos.distanceTo(t.pos); if (d < range && d < bd) { bd = d; best = t; } }
      if (A.attacker && A.attacker.alive && b.pos.distanceTo(A.attacker.pos) < 110) { best = A.attacker; bd = b.pos.distanceTo(best.pos); }
      if (best && (this.mode.arena || this.los(b, best) || bd < 8)) { if (A.tgt !== best) A.react = D.react; A.tgt = best; A.seenT = this.t; A.tgtD = bd; }
      else if (A.tgt && this.t - A.seenT > 3) A.tgt = null;
      // Ziel
      const Z = this.zone, hasGun = b.inv.slots.some(s => s && s.k === 'w');
      if (Z && !this.inZone(b)) A.mode = 'zone';
      else if (Z && Math.hypot(b.pos.x - Z.next.x, b.pos.z - Z.next.z) > Z.next.r * .85 && this.t > Z.ph[Z.idx].t0 - 25) A.mode = 'zone';
      else if (A.tgt && hasGun) A.mode = 'fight';
      else A.mode = 'loot';
      if (A.mode === 'zone') A.goal.set(Z.next.x, 0, Z.next.z);
      if (A.mode === 'loot') this.botLootGoal(b);
      // heilen
      if (!A.tgt && b.hp + b.sh < 70) { const hi = b.inv.slots.findIndex(s => s && s.k === 'h' && ((BB.HEALS[s.h].hp && b.hp < BB.HEALS[s.h].cap) || (BB.HEALS[s.h].sh && b.sh < BB.HEALS[s.h].cap))); if (hi >= 0 && b.useT <= 0) { b.inv.sel = hi + 1; this.useHeal(b); } }
    }
    if (b.useT > 0) return inp;
    // Gegner bekämpfen
    const t = A.tgt;
    if (t && t.alive && (A.mode === 'fight' || A.mode === 'zone')) {
      const d = b.pos.distanceTo(t.pos);
      // Waffe wählen
      const pref = d < 9 ? ['shotgun', 'smg', 'ar', 'pistol'] : d < 45 ? ['ar', 'smg', 'pistol', 'shotgun', 'rocket'] : ['sniper', 'ar', 'rocket', 'pistol', 'smg'];
      let wi = -1; for (const w of pref) { wi = b.inv.slots.findIndex(s => s && s.k === 'w' && s.w === w && (s.clip > 0 || (b.inv.ammo[BB.WEAP[w].ammo] || 0) > 0)); if (wi >= 0) break; }
      if (wi >= 0 && b.inv.sel !== wi + 1 && b.cool <= 0) { b.inv.sel = wi + 1; b.cool = .25; b.firstShot = true; }
      const tx = t.pos.x - b.pos.x, tz = t.pos.z - b.pos.z, ty = (t.pos.y + 1.15) - b.headY();
      const wantYaw = Math.atan2(tx, tz), wantPitch = Math.atan2(ty, Math.hypot(tx, tz));
      const turn = 5.5 * dt; b.yaw += BB.clamp(BB.angDiff(b.yaw, wantYaw), -turn, turn); b.pitch += BB.clamp(wantPitch - b.pitch, -turn, turn);
      // bewegen
      A.strT = (A.strT || 0) - dt; if (A.strT <= 0) { A.strT = .6 + Math.random() * 1.2; A.strafe = Math.random() < .5 ? -1 : 1; }
      inp.side = A.strafe; inp.fwd = d > 22 ? 1 : d < 6 ? -.6 : .2;
      if (Math.random() < dt * .5) inp.jump = true;
      // bauen wenn beschossen
      if (this.t - b.lastHit < .5 && Math.random() < D.build * dt * 6 && !A.built) {
        const mat = b.inv.mats.wood >= 10 ? 'wood' : b.inv.mats.stone >= 10 ? 'stone' : b.inv.mats.metal >= 10 ? 'metal' : null;
        if (mat) { const ok = this.tryBuild(b, ty > 2.5 && Math.random() < .6 ? 'ramp' : 'wall', mat); if (ok) { A.built = .8; } }
      }
      if (A.built) { A.built -= dt; if (A.built <= 0) A.built = 0; }
      // schießen
      const err = Math.abs(BB.angDiff(b.yaw, wantYaw)) + Math.abs(wantPitch - b.pitch);
      A.losT = (A.losT || 0) - dt;
      if (A.losT <= 0) { A.losT = .2; const o = new T.Vector3(b.pos.x, b.headY(), b.pos.z), e = new T.Vector3(t.pos.x, t.pos.y + 1.2, t.pos.z), dd = e.clone().sub(o), L = dd.length(); dd.divideScalar(L); const h = this.ray(o, dd, L, b, { noActors: true }); A.view = !h.kind ? 'clear' : (h.kind === 'piece' && h.t < 35 ? 'wall' : 'blocked'); }
      if (A.view === 'blocked' && d < 60) { inp.fwd = 1; inp.side = A.strafe * .5; }
      if (A.react <= 0 && err < .12 && A.view !== 'blocked') {
        const held = b.held;
        if (held && held.k === 'w' && held.w !== 'pick') {
          if (held.clip <= 0) this.reload(b);
          else {
            const ae = D.aim * (1 + d / 60) * (t.spd > 3 ? 1.4 : 1);
            const yaw = b.yaw + (Math.random() - .5) * 2 * ae, pit = b.pitch + (Math.random() - .5) * 2 * ae;
            const cp = Math.cos(pit), aim = { o: new T.Vector3(b.pos.x, b.headY(), b.pos.z), d: new T.Vector3(Math.sin(yaw) * cp, Math.sin(pit), Math.cos(yaw) * cp) };
            A.burstT = (A.burstT || 0) - dt; if (A.burstT < -.9) A.burstT = .9 * D.burst;
            if (A.burstT > 0 && (BB.WEAP[held.w].auto || Math.random() < dt * 8 * D.burst)) this.fire(b, aim, { aim: d > 20 });
          }
        } else if (d < 3) this.fire(b, this.aimRay(b), {});
      }
      if (b.held && b.held.k === 'w' && b.held.clip === 0 && b.reloadT <= 0) this.reload(b);
      this.botNav(b, dt, inp, true);
      return inp;
    }
    // Wandern / Beute / Zone
    this.botNav(b, dt, inp, false);
    return inp;
  }
  botLootGoal(b) {
    const A = b.ai, hasGun = b.inv.slots.some(s => s && s.k === 'w'), full = !b.inv.slots.includes(null);
    let best = null, bd = 1e9;
    if (!full || !hasGun) {
      for (const c of this.world.chests) if (!c.open) { const d = Math.abs(c.x - b.pos.x) + Math.abs(c.z - b.pos.z); if (d < bd && d < 90) { bd = d; best = c; } }
      for (const it of this.items.values()) if (it.k === 'w' || it.k === 'h') { const d = Math.abs(it.x - b.pos.x) + Math.abs(it.z - b.pos.z); if (d < bd && d < 60) { bd = d; best = it; } }
    }
    if (!best && b.inv.mats.wood < 80 && !this.mode.arena) {
      this.world.nearProps(b.pos.x, b.pos.z, p => { if ((p.type === 'baum' || p.type === 'tanne') && p.alive) { const d = Math.abs(p.x - b.pos.x) + Math.abs(p.z - b.pos.z); if (d < bd) { bd = d; best = p; } } });
      if (best) { A.harvest = best; }
    } else A.harvest = null;
    if (best) { A.goal.set(best.x, best.y || 0, best.z); A.lootT = best; }
    else { A.lootT = null; if (b.pos.distanceTo(A.goal) < 6 || !A.roamSet) { A.roamSet = true; const Z = this.zone; const c = Z ? Z.next : { x: 0, z: 0, r: 200 }; const a = Math.random() * 6.28, d = Math.random() * c.r * .7; A.goal.set(c.x + Math.cos(a) * d, 0, c.z + Math.sin(a) * d); } }
  }
  botNav(b, dt, inp, fighting) {
    const A = b.ai;
    const dx = A.goal.x - b.pos.x, dz = A.goal.z - b.pos.z, d = Math.hypot(dx, dz);
    if (!fighting) {
      const want = Math.atan2(dx, dz); b.yaw += BB.clamp(BB.angDiff(b.yaw, want), -6 * dt, 6 * dt); b.pitch *= .9;
      inp.fwd = d > 1.4 ? 1 : 0; inp.sprint = d > 20;
      if (b.inv.sel === 0 || (b.held && b.held.k === 'h')) { const wi = b.inv.slots.findIndex(s => s && s.k === 'w'); if (wi >= 0) b.inv.sel = wi + 1; }
    }
    // Beute nehmen
    const L = A.lootT;
    if (L && d < 2.3) {
      if (L.open === false && this.world.chests[L.id] === L) this.openChest(L, b);
      else if (L.k && this.items.has(L.id)) this.tryPickup(b, L);
      else if (A.harvest === L && L.alive) { b.inv.sel = 0; const aim = { o: new T.Vector3(b.pos.x, b.pos.y + 1.2, b.pos.z), d: new T.Vector3(L.x - b.pos.x, 0, L.z - b.pos.z).normalize() }; b.yaw = Math.atan2(aim.d.x, aim.d.z); if (b.cool <= 0) this.swing(b, aim); inp.fwd = 0; }
      if (A.harvest !== L || !L.alive) { A.lootT = null; A.think = 0; }
    }
    // Munition/Material in der Nähe automatisch
    // stecken geblieben?
    A.stuckT += dt;
    if (A.stuckT > .8) {
      const moved = A.lastPos.distanceTo(b.pos); A.lastPos.copy(b.pos); A.stuckT = 0;
      if (inp.fwd > 0 && moved < .6) {
        A.stuck = (A.stuck || 0) + 1; inp.jump = true;
        if (A.stuck > 1) { // durchhacken
          b.inv.sel = 0; const cp = Math.cos(0); const aim = { o: new T.Vector3(b.pos.x, b.pos.y + 1.2, b.pos.z), d: new T.Vector3(Math.sin(b.yaw) * cp, 0, Math.cos(b.yaw) * cp) };
          const h = this.ray(aim.o, aim.d, 3, b, { noActors: true });
          if (h.kind === 'piece' || h.kind === 'prop') { if (b.cool <= 0) this.swing(b, aim); A.stuck = 2; }
          else if (A.stuck > 3) { A.goal.x += (Math.random() - .5) * 30; A.goal.z += (Math.random() - .5) * 30; A.stuck = 0; }
        }
      } else A.stuck = 0;
    }
  }
  /* Automatisch Munition & Material aufsammeln */
  autoPickup(a) {
    for (const it of this.items.values()) {
      if (it.k !== 'a' && it.k !== 'm' && !(a.bot && (it.k === 'w' || it.k === 'h') && a.inv.slots.includes(null))) continue;
      if (!it.settled) continue;
      if (Math.abs(it.x - a.pos.x) < 1.5 && Math.abs(it.z - a.pos.z) < 1.5 && Math.abs(it.y - a.pos.y) < 2) this.tryPickup(a, it);
    }
  }
  /* ---------- Netzwerk ---------- */
  send(m) { if (this.room && this.room.open !== false) { try { this.room.send(m); } catch (e) { } } }
  onNet(m, from) {
    const A = this.actors;
    switch (m.y) {
      case 'st': for (const s of m.s) { const a = A.get(s.i); if (!a || a.local) continue; this.applyState(a, s); } break;
      case 'hit': { const t = A.get(m.t); if (t && t.local) this.damage(t, m.d, A.get(m.by), m.w, m.h); break; }
      case 'el': { const t = A.get(m.t); if (t && !t.local) { t.hp = 0; this.eliminate(t, m.by ? A.get(m.by) : null, m.w, true); } break; }
      case 'pd': { const p = this.build.pieces.get(m.k); if (p) this.hitPiece(null, p, m.d, false, true); break; }
      case 'pp': { const p = this.world.props[m.i]; if (p) this.hitProp(null, p, m.d, false, true); break; }
      case 'pb': { const p = this.build.place(m.s); if (p) BB.snd('build', this.distTo({ x: p.cx, z: p.cz })); break; }
      case 'pe': { const p = this.build.pieces.get(m.k); if (p) this.build.setVariant(p, m.v); break; }
      case 'co': { const c = this.world.chests[m.c]; if (c) this.openChest(c, null, true); break; }
      case 'ao': { const c = this.world.ammo[m.c]; if (c) this.openAmmo(c, null, true); break; }
      case 'ip': this.removeItem(m.i); break;
      case 'it': this.addItem(m.it, m.p[0], m.p[1], m.p[2], m.s); break;
      case 'sh': { const a = A.get(m.a); if (a && !a.local) this.shotFx(a, new T.Vector3(a.pos.x, a.headY() - .25, a.pos.z), m.e.map(e => new T.Vector3(e[0], e[1], e[2])), BB.WEAP[m.w].snd); break; }
      case 'sw': { const a = A.get(m.a); if (a && !a.local) a.C.swing = 1; break; }
      case 'rk': { const a = A.get(m.a); if (a && !a.local) this.launchRocket(a, new T.Vector3(...m.o), new T.Vector3(...m.d), m.r); break; }
      case 'rd': if (!this.host) this.startRound(m.n); break;
      case 'drop': { const a = A.get(m.a); if (a && !a.local) this.dropActor(a); break; }
    }
  }
  applyState(a, s) {
    a.target.set(s.p[0], s.p[1], s.p[2]); a.netYaw = s.r; a.netPitch = s.q; a.hp = s.h; a.sh = s.s; a.crouch = !!s.c; a.netSpd = s.v;
    const st = ['ground', 'sky', 'glide', 'bus'][s.m]; if (a.state === 'bus' && st !== 'bus') { a.obj.visible = true; a.pos.copy(a.target); }
    a.state = st; a.glider.visible = st === 'glide'; a.grounded = !!s.g;
    if (s.w) { const [k, w, r] = s.w; a.netHeld = { k, w: k === 'w' ? w : undefined, h: k === 'h' ? w : undefined, r }; } else a.netHeld = null;
    a.building = !!s.b; a.dance = !!s.d;
    if (!a.netInit) { a.netInit = true; a.pos.copy(a.target); }
  }
  packState(a) {
    const h = a.held; const st = { ground: 0, sky: 1, glide: 2, bus: 3 }[a.state];
    return { i: a.id, p: [+a.pos.x.toFixed(2), +a.pos.y.toFixed(2), +a.pos.z.toFixed(2)], r: +a.yaw.toFixed(3), q: +a.pitch.toFixed(2), h: Math.round(a.hp), s: Math.round(a.sh), c: a.crouch ? 1 : 0, v: +a.spd.toFixed(1), m: st, g: a.grounded ? 1 : 0, w: h ? [h.k, h.k === 'w' ? h.w : h.h, h.r | 0] : 0, b: a.building ? 1 : 0, d: a.dance ? 1 : 0 };
  }
  netTick(dt) {
    if (!this.room) return;
    this.netAcc = (this.netAcc || 0) + dt; if (this.netAcc < 1 / 15) return; this.netAcc = 0;
    const s = []; for (const a of this.actors.values()) if (a.local && a.alive) s.push(this.packState(a));
    if (s.length) this.send({ y: 'st', s });
  }
  remoteUpdate(a, dt) {
    const k = Math.min(1, dt * 12);
    if (a.state === 'bus') return;
    a.pos.lerp(a.target, k); if (a.pos.distanceTo(a.target) > 12) a.pos.copy(a.target);
    a.yaw += BB.angDiff(a.yaw, a.netYaw) * k; a.pitch += (a.netPitch - a.pitch) * k;
    a.spd = a.netSpd || 0; a.t += dt;
    // gehaltene Waffe für Darstellung
    if (a.netHeld) { a.inv.slots[0] = a.netHeld; a.inv.sel = 1; } else a.inv.sel = 0;
  }
  /* ---------- Hauptschleife ---------- */
  update(dt, inp) {
    this.t += dt;
    if (this.bus && this.phase === 'bus') {
      const B = this.bus; B.t += dt; const k = BB.clamp(B.t / B.dur, 0, 1.2);
      this.ship.position.lerpVectors(B.a, B.b, k); this.ship.userData.props.forEach(p => p.rotation.z += dt * 18);
      this.ship.position.y = 130 + Math.sin(B.t * .8) * .6;
      for (const a of this.actors.values()) if (a.state === 'bus') { a.pos.copy(this.ship.position); if (B.t > B.dur + B.dropOpen) { this.dropActor(a); if (a.local) this.send({ y: 'drop', a: a.id }); } }
      if (![...this.actors.values()].some(a => a.state === 'bus')) { this.phase = 'play'; }
      if (B.t > B.dur + 10) { this.scene.remove(this.ship); this.bus = null; }
    } else if (this.bus) { const B = this.bus; B.t += dt; this.ship.position.lerpVectors(B.a, B.b, Math.min(1.4, B.t / B.dur)); this.ship.userData.props.forEach(p => p.rotation.z += dt * 18); if (B.t > B.dur + 14) { this.scene.remove(this.ship); this.bus = null; } }
    this.zoneUpdate();
    const zoneTick = Math.floor(this.t) !== Math.floor(this.t - dt);
    for (const a of this.actors.values()) {
      if (!a.alive) continue;
      if (a.local) {
        let ai = a === this.me ? inp : (this.phase === 'end' ? {} : this.botUpdate(a, dt));
        a.cool = Math.max(0, a.cool - dt); a.bloom = Math.max(0, a.bloom - dt * (a.held && a.held.w === 'shotgun' ? .1 : .06)); if (this.t - (a.lastShot || 0) > .35) a.firstShot = true;
        this.reloadTick(a, dt); this.useTick(a, dt);
        if (a !== this.me || !this.app.frozen) a.move(dt, ai, this.world, this.build);
        if (a.state === 'ground') this.autoPickup(a);
        if (zoneTick && this.zone && a.state !== 'bus' && !this.inZone(a) && this.phase !== 'end') this.damage(a, this.zone.dmg, null, 'zone');
      } else this.remoteUpdate(a, dt);
      a.sync(dt);
      if (a.tag) a.tag.visible = a !== this.me && (a.team === this.me.team || a.pos.distanceTo(this.me.pos) < 30);
    }
    this.build.update(dt); this.world.update(dt, this.t);
    this.itemsUpdate(dt); this.rocketsUpdate(dt); this.fxUpdate(dt);
    this.zoneMat.uniforms.t.value = this.t;
    if (this.sun) { const f = this.app.cam.position, st = 2; const fx = Math.round(f.x / st) * st, fz = Math.round(f.z / st) * st, fy = Math.max(0, Math.round(f.y / st) * st - 6); this.sun.target.position.set(fx, fy, fz); this.sun.position.set(fx + this.sunDir.x * 150, fy + this.sunDir.y * 150, fz + this.sunDir.z * 150); this.sun.target.updateMatrixWorld(); }
    if (this.clouds) this.clouds.rotation.y += dt * .004;
    this.netTick(dt);
  }
}
const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
BB.fmt = fmt; BB.esc = esc;
BB.Match = Match;
})();
