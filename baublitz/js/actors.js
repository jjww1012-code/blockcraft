/* BAUBLITZ – Spielfiguren: Bewegung, Physik, Inventar */
'use strict';
(() => {
const T = THREE, M = BB.M;
const RAD = .42, HEIGHT = 1.8, CROUCH_H = 1.25, STEP = .65;
BB.ACT = { RAD, HEIGHT };

class Actor {
  constructor(o) {
    Object.assign(this, { id: o.id, name: o.name || 'Spieler', bot: !!o.bot, team: o.team || 0, skin: o.skin | 0, style: o.style | 0, local: !!o.local });
    this.pos = new T.Vector3(); this.vel = new T.Vector3(); this.yaw = 0; this.pitch = 0;
    this.hp = 100; this.sh = 0; this.alive = true; this.state = 'ground'; this.grounded = false; this.crouch = false; this.sprint = false;
    this.inv = { slots: [null, null, null, null, null], sel: 0, ammo: { leicht: 0, mittel: 0, schwer: 0, schrot: 0, rakete: 0 }, mats: { wood: 0, stone: 0, metal: 0 } };
    this.cool = 0; this.reloadT = 0; this.useT = 0; this.useItem = null; this.bloom = 0; this.kills = 0; this.dmgDone = 0; this.fallStart = 0; this.firstShot = true;
    this.t = 0; this.stepT = 0; this.spd = 0; this.lastHit = -99; this.dropN = 0; this.lastPos = new T.Vector3();
    this.target = new T.Vector3(); this.netYaw = 0; this.netPitch = 0; this.netT = 0;
    // Modell
    this.C = M.makeChar(this.skin, this.style);
    this.obj = this.C.root;
    const sh = new T.Mesh(Actor.shadowGeo, Actor.shadowMat); sh.rotation.x = -Math.PI / 2; sh.renderOrder = 1; this.shadow = sh;
    const S = BB.SKINS[this.skin].styles[this.style];
    this.glider = M.makeGlider(S.a, S.b); this.glider.visible = false; this.obj.add(this.glider);
    this.tag = Actor.nameTag(this.name, this.team);
    this.tag.position.y = 2.35; this.obj.add(this.tag);
  }
  get weapon() { const s = this.inv.sel ? this.inv.slots[this.inv.sel - 1] : null; return s && s.k === 'w' ? s : null; }
  get held() { return this.inv.sel ? this.inv.slots[this.inv.sel - 1] : { k: 'w', w: 'pick', r: 0 }; }
  headY() { return this.pos.y + (this.crouch && this.state === 'ground' ? 1.18 : 1.66); }
  height() { return this.crouch ? CROUCH_H : HEIGHT; }
  /* ---------- Physik ---------- */
  move(dt, inp, W, B) {
    const p = this.pos, v = this.vel;
    this.t += dt;
    if (this.state === 'bus') return;
    const fwd = inp.fwd || 0, side = inp.side || 0;
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    let dx = sy * fwd - cy * side, dz = cy * fwd + sy * side;
    const dl = Math.hypot(dx, dz); if (dl > 1) { dx /= dl; dz /= dl; }
    const groundAt = (x, z, feet) => Math.max(W.h(x, z), B.ground(x, z, RAD, feet, STEP), W.propGround(x, z, RAD, feet, STEP));
    if (this.state === 'sky') {
      const tv = -28 - Math.max(0, -this.pitch) * 14;
      v.y += (tv - v.y) * Math.min(1, dt * 1.5);
      const hs = 13 + Math.max(0, -this.pitch) * 6;
      v.x += (dx * hs - v.x) * Math.min(1, dt * 2.5); v.z += (dz * hs - v.z) * Math.min(1, dt * 2.5);
      p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt;
      const g = groundAt(p.x, p.z, p.y);
      if (p.y - g < 32 || inp.glide) { this.state = 'glide'; this.glider.visible = true; v.y = -6; BB.snd('glide'); }
      this.clampWorld(W);
      return;
    }
    if (this.state === 'glide') {
      v.y += (-5.5 - v.y) * Math.min(1, dt * 3);
      const fs = 11; v.x += ((dx || sy * .25) * fs - v.x) * Math.min(1, dt * 2); v.z += ((dz || cy * .25) * fs - v.z) * Math.min(1, dt * 2);
      const nx = p.x + v.x * dt, nz = p.z + v.z * dt;
      if (!B.blocked(nx, p.z, RAD, p.y, STEP, HEIGHT) && !W.propBlocked(nx, p.z, RAD, p.y, STEP, HEIGHT)) p.x = nx;
      if (!B.blocked(p.x, nz, RAD, p.y, STEP, HEIGHT) && !W.propBlocked(p.x, nz, RAD, p.y, STEP, HEIGHT)) p.z = nz;
      p.y += v.y * dt;
      const g = groundAt(p.x, p.z, p.y);
      if (p.y <= g) { p.y = g; this.state = 'ground'; this.glider.visible = false; v.set(0, 0, 0); this.grounded = true; this.fallStart = p.y; BB.snd('land'); }
      this.clampWorld(W);
      return;
    }
    // Boden
    const wantCrouch = !!inp.crouch && this.grounded;
    if (!wantCrouch && this.crouch && B.ceiling(p.x, p.z, RAD, p.y + HEIGHT) < p.y + HEIGHT - .05) { /* bleibt geduckt */ } else this.crouch = wantCrouch;
    this.sprint = !!inp.sprint && fwd > .3 && !this.crouch && !inp.aim;
    let speed = this.crouch ? 3.1 : this.sprint ? 8.4 : 6.2;
    if (inp.aim) speed = Math.min(speed, 4.2);
    if (this.useT > 0) speed = Math.min(speed, 2.6);
    const acc = this.grounded ? 14 : 3.2;
    v.x += (dx * speed - v.x) * Math.min(1, dt * acc); v.z += (dz * speed - v.z) * Math.min(1, dt * acc);
    if (inp.jump && this.grounded && !this.crouch) { v.y = 8.6; this.grounded = false; this.jumped = true; BB.snd('jump', this.local ? 0 : 30); }
    v.y -= 25 * dt; if (v.y < -55) v.y = -55;
    const h = this.height();
    // waagerecht (achsenweise)
    const tryMove = (nx, nz) => {
      if (B.blocked(nx, nz, RAD, p.y, STEP, h) || W.propBlocked(nx, nz, RAD, p.y, STEP, h)) return false;
      if (W.h(nx, nz) > p.y + 1.1) return false; // zu steiler Hang
      p.x = nx; p.z = nz; return true;
    };
    const mx = v.x * dt, mz = v.z * dt;
    const steps = Math.max(1, Math.ceil(Math.hypot(mx, mz) / .3));
    for (let i = 0; i < steps; i++) { if (!tryMove(p.x + mx / steps, p.z)) v.x *= .2; if (!tryMove(p.x, p.z + mz / steps)) v.z *= .2; }
    // senkrecht
    const ny = p.y + v.y * dt;
    if (v.y > 0) {
      const c = Math.min(B.ceiling(p.x, p.z, RAD, p.y + h), 1e9);
      if (ny + h > c) { p.y = Math.max(p.y, c - h); v.y = 0; } else p.y = ny;
    } else p.y = ny;
    const g = groundAt(p.x, p.z, p.y + Math.max(0, -v.y * dt));
    const wasG = this.grounded;
    if (p.y <= g + .02 && v.y <= 0) {
      if (!wasG) { const vy = -v.y; if (vy > 19 && this.onFall) this.onFall(Math.round((vy - 19) * 5)); if (this.local && vy > 6) BB.snd('land'); }
      p.y = g; v.y = 0; this.grounded = true; this.fallStart = g; this.jumped = false;
    } else if (wasG && v.y <= 0 && p.y - g < .5 && !this.jumped) { p.y = g; v.y = 0; this.grounded = true; this.fallStart = g; }
    else { if (wasG) this.fallStart = p.y; this.grounded = false; if (p.y > this.fallStart) this.fallStart = p.y; }
    if (p.y < W.water - 1.2 && W.kind !== 'arena') { p.y = W.water - 1.2; v.y = Math.max(v.y, 0); this.grounded = true; }
    if (W.kind === 'arena' && p.y < -30) { if (this.onFall) this.onFall(999); }
    this.clampWorld(W);
    this.spd = Math.hypot(v.x, v.z);
    if (this.grounded && this.spd > 2 && this.local) { this.stepT -= dt * this.spd; if (this.stepT < 0) { this.stepT = 2.4; BB.snd('step'); } }
  }
  clampWorld(W) { const L = W.lim; this.pos.x = BB.clamp(this.pos.x, -L, L); this.pos.z = BB.clamp(this.pos.z, -L, L); }
  /* ---------- Darstellung ---------- */
  sync(dt, aiming) {
    const C = this.C;
    this.obj.position.copy(this.pos);
    this.obj.rotation.y = this.yaw;
    const w = this.held;
    if (this.state === 'ground' && !this.building) M.setWeapon(C, w ? (w.k === 'w' ? w.w : w.h) : null, w ? (w.r | 0) : 0);
    else M.setWeapon(C, null, 0);
    const mode = this.state === 'bus' ? 'bus' : this.state === 'sky' ? 'sky' : this.state === 'glide' ? 'glide' : (this.dance ? 'dance' : 'ground');
    { const gi = this.glider.userData.inner; if (gi) { this.gT = this.glider.visible ? Math.min(1, (this.gT || 0) + dt * 2.2) : 0; const e = 1 - Math.pow(1 - this.gT, 3); gi.scale.set(.25 + .75 * e, .15 + .85 * e, .6 + .4 * e); gi.rotation.z = BB.lerp(gi.rotation.z, BB.clamp(-(this.turnRate || 0) * .25, -.35, .35), Math.min(1, dt * 4)); } }
    M.animChar(C, { spd: this.state === 'ground' ? this.spd : 0, ground: this.grounded, crouch: this.crouch, mode, pitch: this.pitch, build: this.building, t: this.t }, dt);
    this.shadow.visible = this.state === 'ground' || this.state === 'glide';
    if (this.shadow.visible && this._W) { const g = Math.max(this._W.h(this.pos.x, this.pos.z), this._B ? this._B.ground(this.pos.x, this.pos.z, .1, this.pos.y + .1, .2) : -1e9); this.shadow.position.set(this.pos.x, g + .06, this.pos.z); const k = BB.clamp(1 - (this.pos.y - g) / 12, .2, 1); this.shadow.scale.setScalar(k); }
  }
  static nameTag(name, team) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
    x.font = '800 30px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const w = Math.min(250, x.measureText(name).width + 28);
    x.fillStyle = 'rgba(10,14,30,.6)'; x.beginPath(); if (x.roundRect) x.roundRect(128 - w / 2, 10, w, 44, 16); else x.rect(128 - w / 2, 10, w, 44); x.fill();
    x.fillStyle = '#fff'; x.fillText(name, 128, 33);
    const sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false, transparent: true }));
    sp.scale.set(1.6, .4, 1); sp.renderOrder = 10; return sp;
  }
}
Actor.shadowGeo = new T.CircleGeometry(.55, 16);
Actor.shadowMat = new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .28, depthWrite: false });
BB.Actor = Actor;
})();
