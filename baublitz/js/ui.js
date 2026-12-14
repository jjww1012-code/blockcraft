/* BAUBLITZ – Oberfläche: Lobby, HUD, Steuerung (PC + Touch), Kamera, Online-Gruppe */
'use strict';
(() => {
const T = THREE, $ = id => document.getElementById(id), I = BB.input, esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const SET = Object.assign({ sens: 1, q: I.touch ? 1 : 2, diff: 0, aa: I.touch ? 2 : 1, ads: 1, scope: 1, mode: 'solo', skin: 0, style: 0, tsens: 1 }, store.get('bb_set', {}));
const STATS = Object.assign({ games: 0, wins: 0, kills: 0, xp: 0 }, store.get('bb_stats', {}));
const saveSet = () => store.set('bb_set', SET), saveStats = () => store.set('bb_stats', STATS);
const lvl = () => 1 + Math.floor(STATS.xp / 1000);

/* ---------- Renderer ---------- */
const cv = $('cv');
const R = new T.WebGLRenderer({ canvas: cv, antialias: !I.touch, alpha: true, powerPreference: 'high-performance' });
R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = .92;
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = true;
const pr = () => Math.min(devicePixelRatio || 1, [0, .8, 1.25, 2][SET.q] || 1.25);
const fit = () => { R.setPixelRatio(pr()); R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
const cam = new T.PerspectiveCamera(70, 1, .1, 2000);
addEventListener('resize', fit);

const App = BB.App = { cam, R, match: null, frozen: false, mode: 'lobby' };
/* ---------- Lobby-Szene ---------- */
const LS = new T.Scene();
{ // Hintergrund: eigener Verlauf mit Leuchten hinter der Bühne
  const bg = new T.Mesh(new T.SphereGeometry(80, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false,
    uniforms: { a: { value: new T.Color('#1b3f8f') }, b: { value: new T.Color('#3d8ae6') }, c: { value: new T.Color('#ffb66b') }, d: { value: new T.Color('#ff7aa8') } },
    vertexShader: 'varying vec3 vp;void main(){vp=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 a,b,c,d;varying vec3 vp;void main(){float h=vp.y;vec3 col=mix(b,a,smoothstep(.0,.7,h));col=mix(col,mix(c,d,.35),pow(1.-clamp(abs(h+.05)*2.2,0.,1.),3.)*.9);
      float g=pow(max(dot(vp,normalize(vec3(0.,.15,-1.))),0.),6.);col+=vec3(1.,.85,.6)*g*.55;gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` }));
  LS.add(bg);
}
LS.add(new T.HemisphereLight(0xcfe2ff, 0x6a4a3a, .5));
const ld = new T.DirectionalLight(0xfff0d8, 2.0); ld.position.set(3, 7, 6); ld.castShadow = true; ld.shadow.mapSize.set(1024, 1024);
Object.assign(ld.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 }); ld.shadow.bias = -.0005; ld.shadow.radius = 4; LS.add(ld);
const rim = new T.DirectionalLight(0x7fd8ff, 2.2); rim.position.set(-4, 4, -6); LS.add(rim);
const rim2 = new T.DirectionalLight(0xffa0d0, 1.2); rim2.position.set(5, 2, -5); LS.add(rim2);
try { const pm = new T.PMREMGenerator(R), es = new T.Scene(); es.background = new T.Color(0x3a5378); LS.environment = pm.fromScene(es).texture; pm.dispose(); } catch (e) { }
const plat = new T.Group(); LS.add(plat);
{ // Bühne: schwebende Felsinsel mit Steinplatte, Leuchtring und Gras
  const P = BB.M.part, G = BB.M.geo, parts = [], metal = [];
  parts.push(P(new T.CylinderGeometry(3.3, 3.5, .38, 48), '#6f6a63', [0, -.19, 0]));
  parts.push(P(new T.CylinderGeometry(3.55, 3.7, .2, 48), '#ffcf3f', [0, -.44, 0]));
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; parts.push(P(G.rbox(1.1, .06, .5, .02), i % 2 ? '#56524c' : '#8a847a', [Math.cos(a) * 2.6, .005, Math.sin(a) * 2.6], [0, -a, 0])); }
  parts.push(P(new T.CylinderGeometry(3.4, 2.2, 1.4, 14), '#6a8f5a', [0, -1.2, 0]));
  parts.push(P(new T.CylinderGeometry(2.3, .8, 2.6, 12), '#7a6048', [0, -3.1, 0]));
  parts.push(P(new T.ConeGeometry(.8, 1.8, 10), '#6a5040', [0, -5.2, 0], [Math.PI, 0, 0]));
  const r = BB.rng(5); for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = 3.35 + r() * .25; parts.push(P(new T.ConeGeometry(.08, .35 + r() * .25, 4), r() < .5 ? '#5fae4a' : '#7cc35a', [Math.cos(a) * d, -.4 - r() * .3, Math.sin(a) * d], [r() * .4, 0, (r() - .5) * .6])); }
  for (let i = 0; i < 10; i++) { const a = r() * 6.28; parts.push(P(new T.DodecahedronGeometry(.3 + r() * .3), '#8a8f96', [Math.cos(a) * 2.6, -1.4 - r() * 1.5, Math.sin(a) * 2.2])); }
  const st = new T.Mesh(BB.M.merge(parts), BB.M.vcMat); st.receiveShadow = true; st.castShadow = true; plat.add(st);
  const ring = new T.Mesh(new T.TorusGeometry(3.42, .05, 8, 96), new T.MeshBasicMaterial({ color: 0x8ff3ff, toneMapped: false })); ring.rotation.x = Math.PI / 2; ring.position.y = .02; plat.add(ring);
  const glow = new T.Mesh(new T.RingGeometry(3.2, 4.6, 96), new T.MeshBasicMaterial({ color: 0x5fd8ff, transparent: true, opacity: .25, blending: T.AdditiveBlending, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = -.42; plat.add(glow);
}
// Lichtkegel von oben
const beams = [];
for (const [x, z, c] of [[-1.6, -1, 0x9fe8ff], [1.8, -1.2, 0xffc8f0]]) { const bm = new T.Mesh(new T.CylinderGeometry(.4, 2.2, 12, 24, 1, true), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .045, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); bm.position.set(x, 6, z - 1.5); bm.rotation.z = x * -.06; LS.add(bm); beams.push(bm); }
// Funkelnde Partikel
const sparkN = 140, spG = new T.BufferGeometry(), spP = new Float32Array(sparkN * 3); const sr = BB.rng(8);
for (let i = 0; i < sparkN; i++) { spP[i * 3] = (sr() - .5) * 22; spP[i * 3 + 1] = sr() * 10 - 2; spP[i * 3 + 2] = (sr() - .5) * 14 - 4; }
spG.setAttribute('position', new T.BufferAttribute(spP, 3));
const sparks = new T.Points(spG, new T.PointsMaterial({ color: 0xfff2c0, size: .07, transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false })); LS.add(sparks);
// Schwebende Baublöcke und ferne Inseln
const deco = [];
for (let i = 0; i < 9; i++) { const m = new T.Mesh(BB.M.geo.rbox(.7, .7, .7, .06), BB.M.MAT[['wood', 'stone', 'metal'][i % 3]]); const a = Math.PI * (1.08 + i / 9 * .84); m.position.set(Math.cos(a) * (8 + (i % 3) * 3), 1 + (i % 4), Math.sin(a) * (5 + (i % 3) * 2) - 11); m.castShadow = true; deco.push(m); LS.add(m); }
{ const P = BB.M.part, r = BB.rng(12), isl = [];
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 14 + (r() - .5) * 5, y = -4 + r() * 7, z = -42 - r() * 14, s = 1.2 + r() * 1.6;
    isl.push(P(new T.CylinderGeometry(2 * s, 1.2 * s, .8 * s, 10), '#6fae5a', [x, y, z]), P(new T.ConeGeometry(1.2 * s, 2.6 * s, 9), '#8a7058', [x, y - 1.7 * s, z], [Math.PI, 0, 0]));
    for (let k = 0; k < 3; k++) isl.push(P(new T.ConeGeometry(.5 * s, 1.4 * s, 7), '#3f8f5a', [x + (k - 1) * .9 * s, y + 1 * s, z + (r() - .5) * s])); }
  const im = new T.Mesh(BB.M.merge(isl), new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, fog: true })); LS.add(im); LS.fog = new T.Fog(0xc99fc0, 50, 120); }
let lobbyChars = [];
function lobbyModels(list) {
  for (const c of lobbyChars) plat.remove(c.root);
  lobbyChars = list.map((p, i) => { const C = BB.M.makeChar(p.skin, p.style); const off = [0, -1.6, 1.6, -3.1, 3.1][i] || 0; C.root.position.set(off, 0, i ? -.8 : 0); C.root.rotation.y = i ? -off * .12 : 0; plat.add(C.root); C.name = p.name; BB.M.setWeapon(C, 'pick', 0); return C; });
}
let lobbyRot = 0, lobbyDrag = null, danceT = 0;
cv.addEventListener('pointerdown', e => { if (App.mode === 'lobby') lobbyDrag = e.clientX; });
addEventListener('pointermove', e => { if (lobbyDrag != null && App.mode === 'lobby') { lobbyRot += (e.clientX - lobbyDrag) * .01; lobbyDrag = e.clientX; } });
addEventListener('pointerup', () => lobbyDrag = null);

/* ---------- Lobby-UI ---------- */
let tab = 'play', party = null, partyInfo = {};
const myInfo = () => ({ name: Profile.name || 'Spieler', skin: SET.skin, style: SET.style, ready: !!partyInfo.ready });
function renderStats() { $('lStats').innerHTML = `⭐ Level ${lvl()} · 🏆 ${STATS.wins} · 💥 ${STATS.kills}`; }
function renderMode() { const m = BB.MODES[SET.mode]; $('modeChip').textContent = m.e + ' ' + m.n + (party ? ' · Online' : ''); }
function renderParty() {
  const list = party ? party.peers.map(p => ({ name: p.name, skin: p.skin | 0, style: p.style | 0, ready: p.ready, host: p.host, id: p.id })) : [Object.assign(myInfo(), { host: true })];
  // eigene Figur zuerst
  list.sort((a, b) => (b.id === (party && party.id)) - (a.id === (party && party.id)));
  lobbyModels(list.slice(0, 5));
  $('lParty').innerHTML = list.slice(0, 5).map(p => `<div>${p.host ? '👑 ' : ''}${esc(p.name)}${party && !p.host ? (p.ready ? ' ✅' : ' ⏳') : ''}</div>`).join('');
  const btn = $('playBtn');
  if (party && !party.isHost) { btn.textContent = partyInfo.ready ? 'BEREIT ✓' : 'BEREIT?'; } else btn.textContent = 'SPIELEN';
}
/* Empfindlichkeit: Umsehen (Maus/Touch), beim Zielen und mit Zielfernrohr */
const SENS = [['sens', '🖱️ Maus umsehen', .1, 4], ['tsens', '👆 Touch umsehen', .1, 4], ['ads', '🎯 Beim Zielen', .2, 2.5], ['scope', '🔭 Zielfernrohr', .2, 2.5]];
function sensUI() { return '<h3>Empfindlichkeit</h3>' + SENS.filter(([k]) => I.touch ? k !== 'sens' : k !== 'tsens').map(([k, n, a, b]) => `<div class="sens"><span>${n}</span><input type="range" data-sens="${k}" min="${a}" max="${b}" step=".05" value="${SET[k]}"><b id="sv_${k}">${(+SET[k]).toFixed(2)}</b></div>`).join('') + '<div class="row"><button data-sreset="1">↺ Zurücksetzen</button></div>'; }
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.sens; if (!k) return; SET[k] = +e.target.value; saveSet(); document.querySelectorAll('#sv_' + k).forEach(x => x.textContent = SET[k].toFixed(2)); });
document.addEventListener('click', e => { if (!e.target.closest('[data-sreset]')) return; for (const [k] of SENS) SET[k] = 1; saveSet(); document.querySelectorAll('[data-sens]').forEach(x => { x.value = 1; }); document.querySelectorAll('[id^="sv_"]').forEach(x => x.textContent = '1.00'); });
const PANELS = {
  play: () => `<h3>Spielmodus</h3>${Object.entries(BB.MODES).map(([k, m]) => `<button class="mcard ${SET.mode === k ? 'on' : ''}" data-m="${k}"><i>${m.e}</i><div><b>${m.n}</b><span>${m.d}</span></div></button>`).join('')}
    <h3>Bot-Stärke</h3><div class="row" id="diffs">${BB.DIFF.map((d, i) => `<button data-d="${i}" class="${SET.diff === i ? 'on' : ''}">${d.n}</button>`).join('')}</div>`,
  skin: () => `<h3>Wähle deine Figur</h3><div class="skins">${BB.SKINS.map((s, i) => `<div class="scard ${SET.skin === i ? 'on' : ''}" data-s="${i}"><div class="av" style="background:${s.styles[SET.skin === i ? SET.style : 0].a}">${['🤖', '🌿', '🛡️'][i]}</div><b>${s.n}</b><div class="dots">${s.styles.map((st, j) => `<button data-s="${i}" data-st="${j}" class="${SET.skin === i && SET.style === j ? 'on' : ''}" style="background:${st.a}" title="${st.n}"></button>`).join('')}</div></div>`).join('')}</div>
    <div class="mut">${esc(BB.SKINS[SET.skin].d)} Stil: <b>${esc(BB.SKINS[SET.skin].styles[SET.style].n)}</b></div>
    <div class="row"><button id="danceB">💃 Tanzen</button></div>
    <h3>Dein Name</h3><input id="nameIn" maxlength="14" value="${esc(Profile.name || '')}" placeholder="Name">`,
  online: () => party ? `<h3>Dein Raum</h3><div class="code">${party.code}</div><div class="mut">Freunde tippen diesen Code bei „Beitreten“ ein. Freie Plätze werden mit Bots aufgefüllt (außer im Freien Spiel).</div>
    <div class="plist">${party.peers.map(p => `<div><span>${p.host ? '👑 ' : ''}${esc(p.name)}</span><span>${p.host ? 'Host' : p.ready ? '✅ bereit' : '⏳'}</span></div>`).join('')}</div>
    ${party.isHost ? '<div class="mut">Du bist der Host: Wähle unter „Spielen“ den Modus und drück SPIELEN.</div>' : '<div class="mut">Drück BEREIT. Der Host startet das Spiel.</div>'}
    <button id="leaveB">🚪 Raum verlassen</button>`
    : `<h3>Mit Freunden spielen</h3><div class="mut">Erstelle einen Raum und gib deinen Freunden den Code. Bis zu 8 echte Spieler, der Rest wird mit Bots gefüllt.</div>
    <button class="pri" id="createB">➕ Raum erstellen</button><h3>Beitreten</h3><div class="row"><input id="codeIn" maxlength="4" placeholder="CODE" style="text-transform:uppercase;letter-spacing:6px;text-align:center"><button class="pri" id="joinB" style="flex:.6">Los</button></div><div class="mut" id="onErr"></div>`,
  set: () => `${sensUI()}
    <h3>Zielhilfe</h3><div class="row" id="aas">${['Aus', 'Normal', 'Stark'].map((n, i) => `<button data-aa="${i}" class="${SET.aa === i ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div class="mut">Die Zielhilfe bremst dein Fadenkreuz auf Gegnern und zieht es beim Zielen sanft auf sie.</div>
    <h3>Grafik</h3><div class="row" id="qs">${['', 'Schnell', 'Normal', 'Schön'].map((n, i) => i ? `<button data-q="${i}" class="${SET.q === i ? 'on' : ''}">${n}</button>` : '').join('')}</div>
    <h3>Ton</h3><div class="row"><button id="muteB">${K.muted ? '🔇 Aus' : '🔊 An'}</button></div>
    <div class="mut">Statistik: ${STATS.games} Spiele · ${STATS.wins} Siege · ${STATS.kills} Ausschaltungen</div>`,
  help: () => `<h3>PC</h3><div class="mut"><b>WASD</b> laufen · <b>Maus</b> umsehen · <b>Linksklick</b> schießen/bauen · <b>Rechtsklick</b> zielen<br><b>Leertaste</b> springen · <b>Shift</b> sprinten · <b>C</b> ducken · <b>E</b> öffnen/aufheben · <b>R</b> nachladen<br><b>1</b> Spitzhacke · <b>2–6</b> Fächer · <b>Mausrad</b> wechseln<br><b>Q</b> Bau-Modus · im Bau-Modus <b>1–4</b> oder <b>F1–F4</b> Teile · <b>T</b> Material · <b>G</b> Wand bearbeiten (Tür/Fenster)<br><b>M</b> Karte · <b>V</b> tanzen · <b>Esc</b> Pause</div>
    <h3>iPad / Handy</h3><div class="mut">Links ziehen: laufen · rechts ziehen: umsehen · Knöpfe rechts: schießen, springen, ducken, zielen · 🔨 Bau-Modus mit Wand/Boden/Rampe/Dach · Tippe unten auf die Fächer.</div>
    <h3>Tipps</h3><div class="mut">Hacke Bäume, Felsen und Autos für Holz, Stein und Metall. Bauen kostet 10 Material. Holz baut am schnellsten, Metall hält am meisten aus. Bleib in der Zone!</div>`,
};
function renderPanel() {
  document.querySelectorAll('#lTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  $('lPanel').innerHTML = PANELS[tab](); renderMode(); renderStats();
}
$('lTabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.t; BB.snd('click'); renderPanel(); };
$('lPanel').addEventListener('click', e => {
  const t = e.target.closest('[data-m],[data-d],[data-s],[data-q],[data-aa],button');
  if (!t) return;
  if (t.dataset.m) { if (party && !party.isHost) return K.toast('Nur der Host wählt den Modus.'); SET.mode = t.dataset.m; saveSet(); BB.snd('click'); renderPanel(); if (party && party.isHost) party.send({ L: 'mode', m: SET.mode }); return; }
  if (t.dataset.d) { SET.diff = +t.dataset.d; saveSet(); BB.snd('click'); renderPanel(); return; }
  if (t.dataset.aa) { SET.aa = +t.dataset.aa; saveSet(); BB.snd('click'); renderPanel(); return; }
  if (t.dataset.q) { SET.q = +t.dataset.q; saveSet(); fit(); BB.snd('click'); renderPanel(); return; }
  if (t.dataset.s != null) { SET.skin = +t.dataset.s; SET.style = t.dataset.st != null ? +t.dataset.st : (SET.skin === +t.dataset.s ? SET.style : 0); if (SET.style > 2) SET.style = 0; saveSet(); BB.snd('click'); renderPanel(); syncParty(); renderParty(); return; }
  if (t.id === 'danceB') { danceT = 6; BB.snd('ready'); }
  if (t.id === 'createB') createRoom();
  if (t.id === 'joinB') joinRoom();
  if (t.id === 'leaveB') leaveRoom();
  if (t.id === 'muteB') { K.muted = !K.muted; store.set('k_mute', K.muted); renderPanel(); }
});
$('lPanel').addEventListener('input', e => {
  if (e.target.id === 'nameIn') { Profile.name = e.target.value.trim().slice(0, 14) || 'Spieler'; syncParty(); renderParty(); }
});
/* ---------- Online-Gruppe ---------- */
function syncParty() { if (party) party.setInfo(myInfo()); }
async function createRoom() {
  try { $('onErr') && ($('onErr').textContent = 'Verbinde …'); party = await Room.create('baublitz', myInfo(), 8); hookParty(); BB.snd('ready'); renderPanel(); renderParty(); }
  catch (e) { party = null; $('onErr') && ($('onErr').textContent = 'Online geht gerade nicht: ' + (e.message || e.type || e)); }
}
async function joinRoom() {
  const code = ($('codeIn').value || '').trim().toUpperCase(); if (code.length < 4) { $('onErr').textContent = 'Der Code hat 4 Buchstaben.'; return; }
  try { $('onErr').textContent = 'Verbinde …'; party = await Room.join('baublitz', code, myInfo()); hookParty(); BB.snd('ready'); renderPanel(); renderParty(); }
  catch (e) { party = null; $('onErr').textContent = String(e.message || e); }
}
function leaveRoom() { try { party.leave(); } catch (e) { } party = null; partyInfo.ready = false; renderPanel(); renderParty(); }
function hookParty() {
  party.on('peers', () => { renderParty(); if (tab === 'online') renderPanel(); });
  party.on('msg', (m, from) => {
    if (m.L === 'mode') { SET.mode = m.m; renderMode(); if (tab === 'play') renderPanel(); }
    else if (m.L === 'start') { if (App.match) return; startMatch(m.cfg); }
    else if (m.y && App.match) App.match.onNet(m, from);
  });
  party.on('leave', id => { if (App.match && App.match.host) { const a = App.match.actors.get(id); if (a && a.alive) App.match.eliminate(a, null, 'leave'); } renderParty(); });
  party.on('close', () => { party = null; if (App.match) { App.toast('Verbindung zum Host verloren.'); } renderPanel(); renderParty(); });
}
/* ---------- Spiel starten ---------- */
$('playBtn').onclick = () => {
  K.ac(); BB.snd('click');
  if (party && !party.isHost) { partyInfo.ready = !partyInfo.ready; syncParty(); renderParty(); return; }
  const mode = BB.MODES[SET.mode];
  const humans = party ? party.peers.map(p => ({ id: p.id, name: p.name, skin: p.skin | 0, style: p.style | 0 })) : [{ id: 'me', name: Profile.name || 'Spieler', skin: SET.skin, style: SET.style }];
  const roster = [];
  const ts = mode.team;
  humans.forEach((h, i) => roster.push(Object.assign(h, { team: mode.arena ? (ts === 2 ? (i < 2 ? 0 : 1) : i) : Math.floor(i / ts) })));
  const fill = mode.free ? 0 : Math.max(mode.fill, roster.length);
  const names = (window.K && K.BOTS) ? [...K.BOTS] : ['Robo', 'Kiki', 'Blitz', 'Nova'];
  const extra = ['Sprotte', 'Flitzer', 'Knopf', 'Wirbel', 'Krümel', 'Funky', 'Pfeffer', 'Socke', 'Kiesel', 'Rakete', 'Hummel', 'Brezel'];
  const pool = names.concat(extra).sort(() => Math.random() - .5);
  let teamCount = mode.arena ? 2 : Math.ceil(fill / ts);
  for (let i = roster.length; i < fill; i++) {
    let team;
    if (mode.arena) { const c0 = roster.filter(r => r.team === 0).length, c1 = roster.filter(r => r.team === 1).length; team = ts === 1 ? (c0 <= c1 ? (c0 ? 1 : 0) : 1) : (c0 < 2 ? 0 : 1); if (ts === 1) team = roster.some(r => r.team === 0) ? (roster.some(r => r.team === 1) ? 2 + i : 1) : 0; }
    else team = Math.floor(i / ts);
    roster.push({ id: 'bot' + i, name: pool[i % pool.length], bot: true, team, skin: (Math.random() * 3) | 0, style: (Math.random() * 3) | 0 });
  }
  const cfg = { mode: SET.mode, seed: (Math.random() * 1e9) | 0, roster, diff: SET.diff };
  if (party) { party.locked = true; party.send({ L: 'start', cfg }); }
  startMatch(cfg);
};
function startMatch(cfg) {
  if (App.match) endMatch();
  const myId = party ? party.id : 'me';
  BB.snd('horn');
  App.match = new BB.Match(App, Object.assign({}, cfg, { room: party, myId }));
  App.mode = 'match'; App.frozen = false; App.spec = null; App.building = false; App.piece = 'wall'; App.mat = 'wood'; App.aiming = false; App.camDist = 3.4; App.lookYaw = 0; App.lookPitch = 0;
  const me = App.match.me; App.lookYaw = me.yaw;
  $('lobby').classList.add('hide'); $('hud').classList.remove('hide'); $('endM').classList.add('hide');
  $('score').classList.toggle('hide', !App.match.mode.arena);
  if (I.touch) { $('tc').classList.remove('hide'); requestAnimationFrame(() => BB.placeTop && BB.placeTop()); } else I.lock(cv);
  $('feed').innerHTML = '';
  buildHotbar(); buildBuildBar(); renderMats();
  if (App.match.mode.br) App.big('🐋 Der Wolkenwal fliegt los!<small>' + (I.touch ? 'Tippe auf „Abspringen“' : 'Drück die Leertaste zum Abspringen') + '</small>', 4);
}
function endMatch() {
  const m = App.match; if (!m) return;
  App.match = null; App.mode = 'lobby'; I.unlock();
  $('lobby').classList.remove('hide'); $('hud').classList.add('hide'); $('tc').classList.add('hide'); $('pauseM').classList.add('hide'); $('endM').classList.add('hide');
  if (party) { party.locked = false; partyInfo.ready = false; syncParty(); }
  m.scene.traverse(o => { if (o.geometry && !o.geometry._keep) { /* Geometrien teilen sich Cache */ } });
  renderPanel(); renderParty();
}
App.endMatch = endMatch;
/* ---------- HUD-Hilfen ---------- */
let bigT = 0; App.big = (html, secs = 2.5) => { const b = $('big'); b.innerHTML = html; b.classList.toggle('on', !!html); bigT = secs; };
let t2 = 0; App.toast = (s, ms = 2200) => { const t = $('toast2'); t.textContent = s; t.style.opacity = 1; clearTimeout(t2); t2 = setTimeout(() => t.style.opacity = 0, ms); };
App.feed = html => { const f = $('feed'); const d = document.createElement('div'); d.innerHTML = html; f.prepend(d); while (f.children.length > 5) f.lastChild.remove(); setTimeout(() => d.remove(), 7000); };
let hmT = 0; const dmgs = [];
App.hitMarker = (t, dmg, head, sh) => {
  const h = $('hm'); h.className = head ? 'h' : ''; h.style.opacity = 1; hmT = .18;
  const d = document.createElement('div'); d.textContent = dmg; d.className = head ? 'h' : sh ? 's' : ''; $('dmgs').appendChild(d);
  dmgs.push({ el: d, p: new T.Vector3(t.pos.x + (Math.random() - .5) * .6, t.pos.y + 2 + Math.random() * .4, t.pos.z), t: .9 });
};
let hurtT = 0; App.hurt = by => { hurtT = .5; };
let shakeA = 0; App.shake = a => shakeA = Math.max(shakeA, a);
App.matPop = (m, n) => { const el = document.querySelector('#mats [data-m="' + m + '"]'); if (el) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } };
App.elimMsg = t => { App.big('💥 ' + esc(t.name) + ' ausgeschaltet!', 1.6); };
App.roundStart = (n, sc) => { App.spec = null; App.big('Runde ' + n + '<small>Ausrüstung bereit · 500 Material</small>', 2.2); App.frozen = true; setTimeout(() => App.frozen = false, 1500); BB.snd('ready'); buildHotbar(); };
App.died = (killer, w) => {
  const m = App.match;
  const txt = w === 'zone' ? 'Die Zone hat dich erwischt.' : w === 'fall' ? 'Zu tief gefallen!' : killer && killer !== m.me ? esc(killer.name) + ' hat dich ausgeschaltet.' : 'Ausgeschaltet.';
  App.big('Ausgeschaltet<small>' + txt + '</small>', 3);
  BB.snd('lose');
  App.spec = killer && killer !== m.me && killer.alive ? killer : null;
  if (!m.mode.arena && !m.mode.free) {
    const team = [...m.actors.values()].filter(a => a.team === m.me.team && a.alive);
    if (!team.length) setTimeout(() => { if (App.match === m && m.phase !== 'end') showEnd(false, m); }, 2500);
  }
  if (m.mode.free) setTimeout(() => { if (App.match === m) respawnFree(m); }, 2500);
};
function respawnFree(m) { const me = m.me; me.alive = true; me.hp = 100; me.sh = 0; me.obj.visible = true; me.pos.set((Math.random() - .5) * 300, 140, (Math.random() - .5) * 300); me.state = 'sky'; me.vel.set(0, -10, 0); App.spec = null; App.big('Zurück in die Luft!', 1.5); }
App.matchOver = (won, m) => { setTimeout(() => { if (App.match === m) showEnd(won, m); }, won ? 1200 : 400); if (won) BB.snd('win'); };
function showEnd(won, m) {
  const me = m.me; let place = won ? 1 : (me.place || m.aliveTeams().length + 1);
  if (m.mode.arena) place = won ? 1 : 2;
  const xp = me.kills * 60 + (won ? 400 : 0) + Math.max(0, 20 - place) * 10 + Math.round(me.dmgDone / 10);
  if (!m.counted) { m.counted = true; STATS.games++; if (won) STATS.wins++; STATS.kills += me.kills; STATS.xp += xp; saveStats(); }
  I.unlock();
  const score = m.mode.arena ? `<div class="mut">Runden ${Object.entries(m.score).map(([t, s]) => (+t === me.team ? '<b>Du ' + s + '</b>' : s)).join(' : ')}</div>` : '';
  $('endBox').innerHTML = `<h2>${won ? '🏆 Sieg!' : m.mode.arena ? '💥 Verloren' : '#' + place}</h2><div class="mut">${won ? 'Du hast die Insel erobert!' : m.mode.arena ? 'Nächstes Mal klappt es!' : 'Gut gekämpft!'}</div>${score}
    <div class="stat"><div><b>${me.kills}</b>Ausgeschaltet</div><div><b>${Math.round(me.dmgDone)}</b>Schaden</div><div><b>+${xp}</b>XP</div></div>
    <button class="pri" id="eLobby">🏠 Zur Lobby</button>${m.room ? '' : '<button id="eAgain">🔁 Nochmal</button>'}${!won && !m.mode.arena && m.phase !== 'end' ? '<button id="eSpec">👀 Weiter zuschauen</button>' : ''}`;
  $('endM').classList.remove('hide');
  $('eLobby').onclick = () => { BB.snd('click'); endMatch(); };
  if ($('eAgain')) $('eAgain').onclick = () => { BB.snd('click'); endMatch(); $('playBtn').click(); };
  if ($('eSpec')) $('eSpec').onclick = () => { $('endM').classList.add('hide'); };
}
/* ---------- Fächer & Bauleiste ---------- */
function slotIcon(s) { if (!s) return ''; if (s.k === 'w') return BB.WEAP[s.w].e; return BB.HEALS[s.h].e; }
function buildHotbar() {
  const m = App.match; if (!m) return; const me = m.me, inv = me.inv;
  const html = [`<div class="slot ${inv.sel === 0 && !App.building ? 'sel' : ''}" data-i="0"><em>1</em>⛏️</div>`];
  inv.slots.forEach((s, i) => {
    const bg = s ? (s.k === 'w' ? BB.RAR[s.r].c : '#7fd8ff') : null;
    html.push(`<div class="slot ${inv.sel === i + 1 && !App.building ? 'sel' : ''}" data-i="${i + 1}" style="${bg ? `background:linear-gradient(180deg,${bg}cc,${bg}55)` : ''}"><em>${i + 2}</em>${slotIcon(s)}${s && s.k === 'h' ? `<small>${s.n}</small>` : s && s.k === 'w' ? `<small>${s.clip}</small>` : ''}</div>`);
  });
  const h = html.join(''); if (h !== buildHotbar.last) { $('hot').innerHTML = h; buildHotbar.last = h; }
}
$('hot').addEventListener('pointerdown', e => { const s = e.target.closest('.slot'); if (!s || !App.match) return; e.stopPropagation(); selectSlot(+s.dataset.i); });
function selectSlot(i) { const me = App.match.me; if (i > 0 && !me.inv.slots[i - 1]) return; App.building = false; me.building = false; me.inv.sel = i; me.useT = 0; me.reloadT = 0; me.firstShot = true; me.cool = Math.max(me.cool, .15); BB.snd('click'); buildHotbar(); buildBuildBar(); }
function buildBuildBar() {
  const b = $('buildBar'); b.classList.toggle('hide', !App.building);
  if (!App.building) return;
  b.innerHTML = Object.entries(BB.PIECES).map(([k, p], i) => `<button data-p="${k}" class="${App.piece === k ? 'on' : ''}">${p.e}<small>${p.n}${I.touch ? '' : ' (' + (i + 1) + ')'}</small></button>`).join('') + `<button data-mat="1">${BB.M.matIcon[App.mat]}<small>${BB.MATS[App.mat].n}${I.touch ? '' : ' (T)'}</small></button>` + `<button data-edit="1">✂️<small>Tür/Fenster${I.touch ? '' : ' (G)'}</small></button>`;
}
$('buildBar').addEventListener('pointerdown', e => {
  const b = e.target.closest('button'); if (!b || !App.match) return; e.stopPropagation();
  if (b.dataset.p) { App.piece = b.dataset.p; BB.snd('click'); buildBuildBar(); if (I.touch) placeNow(); }
  if (b.dataset.mat) cycleMat();
  if (b.dataset.edit) doEdit();
});
function cycleMat() { const L = ['wood', 'stone', 'metal']; App.mat = L[(L.indexOf(App.mat) + 1) % 3]; BB.snd('click'); buildBuildBar(); renderMats(); }
function setBuild(on, piece) {
  const me = App.match.me; App.building = on; me.building = on; if (piece) App.piece = piece; me.useT = 0; me.reloadT = 0;
  buildHotbar(); buildBuildBar(); BB.snd('click');
}
function renderMats() {
  const m = App.match; if (!m) return; const M2 = m.me.inv.mats;
  const h = ['wood', 'stone', 'metal'].map(k => `<div data-m="${k}" class="${App.mat === k ? 'sel' : ''}">${BB.M.matIcon[k]} ${M2[k]}</div>`).join('');
  if (h !== renderMats.last) { $('mats').innerHTML = h; renderMats.last = h; }
}
/* ---------- Touch-Steuerung ---------- */
const TC = { stick: { id: null, x: 0, y: 0, sx: 0, sy: 0 }, look: { id: null, x: 0, y: 0 }, fire: false, aim: false, jump: false, crouch: false, dx: 0, dy: 0 };
const tbtn = (id, txt, css, on, off) => { const b = document.createElement('button'); b.className = 'tb'; b.id = id; b.innerHTML = txt; b._css = css; Object.assign(b.style, css); $('tc').appendChild(b); b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('on'); on && on(e); }, { passive: false }); b.addEventListener('touchend', e => { e.preventDefault(); b.classList.remove('on'); off && off(e); }, { passive: false }); b.addEventListener('touchcancel', () => { b.classList.remove('on'); off && off(); }); return b; };
if (I.touch) {
  const R0 = 'max(16px,env(safe-area-inset-right))';
  tbtn('tFire', '🔫', { right: 'calc(' + R0 + ' + 18px)', bottom: '170px', width: '86px', height: '86px', fontSize: '34px' }, () => { TC.fire = true; TC.fireDown = true; }, () => TC.fire = false);
  tbtn('tFire2', '🔫', { left: 'max(16px,env(safe-area-inset-left))', top: '42%', width: '62px', height: '62px' }, () => { TC.fire = true; TC.fireDown = true; }, () => TC.fire = false);
  tbtn('tJump', '⤒', { right: 'calc(' + R0 + ' + 6px)', bottom: '270px', width: '66px', height: '66px' }, () => TC.jump = true, () => TC.jump = false);
  tbtn('tCrouch', '⬇', { right: 'calc(' + R0 + ' + 116px)', bottom: '120px', width: '54px', height: '54px' }, () => TC.crouch = !TC.crouch);
  tbtn('tAim', '🎯', { right: 'calc(' + R0 + ' + 116px)', bottom: '190px', width: '54px', height: '54px' }, () => TC.aim = !TC.aim);
  tbtn('tReload', '🔄', { right: 'calc(' + R0 + ' + 86px)', bottom: '268px', width: '50px', height: '50px' }, () => { if (App.match) App.match.reload(App.match.me); });
  tbtn('tBuild', '🔨', { right: 'calc(' + R0 + ' + 112px)', bottom: '50px', width: '58px', height: '58px' }, () => { if (App.match) setBuild(!App.building); });
  tbtn('tAct', '✋', { right: 'calc(' + R0 + ' + 180px)', bottom: '190px', width: '58px', height: '58px', display: 'none' }, () => { TC.act = true; });
  tbtn('tDrop', '🪂 Abspringen', { left: '50%', top: '60%', transform: 'translateX(-50%)', width: '180px', height: '60px', borderRadius: '30px', fontSize: '18px', display: 'none' }, () => { TC.jump = true; setTimeout(() => TC.jump = false, 200); });
  tbtn('tMap', '🗺️', { right: 'calc(' + R0 + ' + 160px)', top: 'max(12px,env(safe-area-inset-top))', width: '46px', height: '46px' }, () => toggleMap());
  tbtn('tPause', '⏸', { right: 'calc(' + R0 + ' + 210px)', top: 'max(12px,env(safe-area-inset-top))', width: '46px', height: '46px' }, () => pause(true));
  const layoutTouch = () => { const sc = BB.clamp(innerHeight / 760, .58, 1); document.querySelectorAll('#tc .tb').forEach(b => { for (const k in b._css) { const v = b._css[k]; b.style[k] = typeof v === 'string' && k !== 'display' ? v.replace(/(\d+(?:\.\d+)?)px/g, (m, n) => Math.round(n * sc) + 'px') : v; } }); placeTop(); };
  const placeTop = () => { const r = $('mm').getBoundingClientRect(); if (!r.width) return; const mp = $('tMap'), pz = $('tPause'); if (!mp) return; const w = mp.offsetWidth || 46; mp.style.right = Math.round(innerWidth - r.left + 8) + 'px'; pz.style.right = Math.round(innerWidth - r.left + 16 + w) + 'px'; mp.style.top = pz.style.top = Math.round(r.top) + 'px'; };
  BB.placeTop = placeTop;
  layoutTouch(); addEventListener('resize', layoutTouch);
  const sb = $('stickB'), sk = $('stickK');
  cv.addEventListener('touchstart', e => {
    if (App.mode !== 'match') return; e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.clientX < innerWidth * .42 && TC.stick.id == null) { TC.stick = { id: t.identifier, sx: t.clientX, sy: t.clientY, x: 0, y: 0 }; sb.style.display = 'block'; sb.style.left = (t.clientX - 60) + 'px'; sb.style.top = (t.clientY - 60) + 'px'; sk.style.left = '33px'; sk.style.top = '33px'; }
      else if (TC.look.id == null) TC.look = { id: t.identifier, x: t.clientX, y: t.clientY };
    }
  }, { passive: false });
  cv.addEventListener('touchmove', e => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === TC.stick.id) { let dx = t.clientX - TC.stick.sx, dy = t.clientY - TC.stick.sy; const L = Math.hypot(dx, dy), mx = 50; if (L > mx) { dx *= mx / L; dy *= mx / L; } TC.stick.x = dx / mx; TC.stick.y = dy / mx; sk.style.left = (33 + dx) + 'px'; sk.style.top = (33 + dy) + 'px'; }
      else if (t.identifier === TC.look.id) { TC.dx += t.clientX - TC.look.x; TC.dy += t.clientY - TC.look.y; TC.look.x = t.clientX; TC.look.y = t.clientY; }
    }
  }, { passive: false });
  const tend = e => { for (const t of e.changedTouches) { if (t.identifier === TC.stick.id) { TC.stick = { id: null, x: 0, y: 0 }; sb.style.display = 'none'; } if (t.identifier === TC.look.id) TC.look = { id: null }; } };
  cv.addEventListener('touchend', tend); cv.addEventListener('touchcancel', tend);
  // Umsehen auch beim Halten der Feuer-Taste (zweiter Finger zieht über den Knopf)
  for (const id of ['tFire', 'tFire2']) { const b = $(id); let lx = 0, ly = 0; b.addEventListener('touchstart', e => { const t = e.changedTouches[0]; lx = t.clientX; ly = t.clientY; }); b.addEventListener('touchmove', e => { e.preventDefault(); const t = e.changedTouches[0]; TC.dx += t.clientX - lx; TC.dy += t.clientY - ly; lx = t.clientX; ly = t.clientY; }, { passive: false }); }
}
/* ---------- PC: Klick sperrt Maus ---------- */
cv.addEventListener('click', () => { if (App.mode === 'match' && !I.touch && !I.locked && $('endM').classList.contains('hide')) { I.lock(cv); pause(false); } });
I.onLock = on => { if (App.mode === 'match' && !on && $('endM').classList.contains('hide') && !I.touch) pause(true); };
function pause(on) {
  $('pauseM').classList.toggle('hide', !on);
  $('pHelp').innerHTML = I.touch ? '' : 'Klicke ins Spiel, um weiterzumachen.';
  $('pSens').innerHTML = sensUI();
}
App.pause = pause;
$('pRes').onclick = () => { pause(false); if (!I.touch) I.lock(cv); };
$('pQuit').onclick = () => { if (App.match) { const m = App.match; if (m.me.alive && !m.mode.free && m.room) m.eliminate(m.me, null, 'leave'); } endMatch(); };
function toggleMap() { const bm = $('bigMap'); bm.classList.toggle('hide'); if (!bm.classList.contains('hide')) drawMap(bm.querySelector('canvas'), true); }
$('bigMap').addEventListener('pointerdown', () => $('bigMap').classList.add('hide'));
/* ---------- Karte ---------- */
function drawMap(c, full) {
  const m = App.match; if (!m) return; const W = m.world, x = c.getContext('2d'), S = c.width, me = App.spec || m.me;
  x.clearRect(0, 0, S, S);
  if (!W.mapImg) { x.fillStyle = '#5fbf7a'; x.fillRect(0, 0, S, S); x.strokeStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i <= 16; i++) { x.beginPath(); x.moveTo(i / 16 * S, 0); x.lineTo(i / 16 * S, S); x.moveTo(0, i / 16 * S); x.lineTo(S, i / 16 * S); x.stroke(); } }
  const worldW = W.N * BB.G;
  let sc, ox, oz; // Weltpunkt -> Pixel
  if (full) { sc = S / worldW; ox = W.x0; oz = W.x0; }
  else { const zoom = W.kind === 'arena' ? 1.4 : 2.2; sc = S / worldW * zoom; ox = me.pos.x - S / 2 / sc; oz = me.pos.z - S / 2 / sc; }
  const P = (wx, wz) => [(wx - ox) * sc, (wz - oz) * sc];
  if (W.mapImg) { const [a, b] = P(W.x0, W.x0); x.imageSmoothingEnabled = true; x.drawImage(W.mapImg, a, b, worldW * sc, worldW * sc); }
  if (full) { x.font = '800 ' + Math.round(S / 40) + 'px system-ui'; x.textAlign = 'center'; for (const p of W.pois) { const [a, b] = P(p.x, p.z); x.fillStyle = 'rgba(0,0,0,.55)'; x.fillText(p.n, a + 1, b + 1); x.fillStyle = '#fff'; x.fillText(p.n, a, b); } }
  if (m.zone) {
    const Z = m.zone; const [a, b] = P(Z.cur.x, Z.cur.z);
    x.save(); x.fillStyle = 'rgba(120,70,220,.35)'; x.beginPath(); x.rect(0, 0, S, S); x.arc(a, b, Z.cur.r * sc, 0, 7, true); x.fill(); x.restore();
    x.strokeStyle = '#bfe9ff'; x.lineWidth = 3; x.beginPath(); x.arc(a, b, Z.cur.r * sc, 0, 7); x.stroke();
    const [c2, d2] = P(Z.next.x, Z.next.z); x.setLineDash([8, 6]); x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(c2, d2, Z.next.r * sc, 0, 7); x.stroke(); x.setLineDash([]);
  }
  if (m.bus) { const [a, b] = P(m.bus.a.x, m.bus.a.z), [c3, d3] = P(m.bus.b.x, m.bus.b.z); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 3; x.setLineDash([10, 8]); x.beginPath(); x.moveTo(a, b); x.lineTo(c3, d3); x.stroke(); x.setLineDash([]); const [e2, f2] = P(m.ship.position.x, m.ship.position.z); x.font = (full ? 30 : 22) + 'px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🐋', e2, f2); }
  for (const a of m.actors.values()) { if (!a.alive || a === me || a.team !== m.me.team || a.state === 'bus') continue; const [u, v] = P(a.pos.x, a.pos.z); x.fillStyle = '#ffcf3f'; x.beginPath(); x.arc(u, v, full ? 8 : 6, 0, 7); x.fill(); }
  if (me.state !== 'bus') { const [u, v] = P(me.pos.x, me.pos.z); x.save(); x.translate(u, v); x.rotate(-me.yaw + Math.PI); x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineWidth = 2; x.beginPath(); const s = full ? 14 : 11; x.moveTo(0, -s); x.lineTo(s * .7, s * .8); x.lineTo(0, s * .4); x.lineTo(-s * .7, s * .8); x.closePath(); x.fill(); x.stroke(); x.restore(); }
}
/* ---------- Eingabe pro Bild ---------- */
/* Zielhilfe: Fadenkreuz wird auf Gegnern langsamer, wird beim Zielen/Bewegen sanft zum Gegner gezogen und springt beim Anvisieren auf ihn */
const AA = { slow: 1, tgt: null, vis: false, chk: 0, prevAim: false };
function aimAssist(dt, inp) {
  const m = App.match, me = m.me, str = SET.aa || 0; AA.slow = 1;
  const held = me.held, armed = held && held.k === 'w' && held.w !== 'pick';
  const fire = I.touch ? TC.fire : I.mouse.l;
  if (!str || !me.alive || me.state !== 'ground' || App.building || !armed || m.mode.free) { AA.tgt = null; AA.prevAim = inp.aim; return; }
  const W = BB.WEAP[held.w], range = W.scope ? 260 : W.pellets ? 45 : 130;
  const o = cam.position; let best = null, bestA = 9, by = 0, bp = 0;
  const cone = (inp.aim ? .2 : .11) * (str === 2 ? 1.5 : 1);
  for (const a of m.actors.values()) {
    if (a === me || !a.alive || a.team === me.team || a.state === 'bus' || a.state === 'dead') continue;
    const tx = a.pos.x - o.x, ty = a.pos.y + (a.crouch ? .85 : 1.15) - o.y, tz = a.pos.z - o.z, hd = Math.hypot(tx, tz), d = Math.hypot(hd, ty);
    if (d > range || d < 1) continue;
    const yw = Math.atan2(tx, tz), pt = Math.atan2(ty, hd), ang = Math.hypot(BB.angDiff(me.yaw, yw), pt - me.pitch);
    const lim = cone + Math.min(.25, .9 / d);
    if (ang < lim && ang < bestA) { best = a; bestA = ang; by = yw; bp = pt; }
  }
  if (best !== AA.tgt) { AA.tgt = best; AA.chk = 0; }
  if (!best) { AA.prevAim = inp.aim; return; }
  AA.chk -= dt;
  if (AA.chk <= 0) { AA.chk = .12; const tp = new T.Vector3(best.pos.x, best.pos.y + 1.15, best.pos.z), dd = tp.clone().sub(o), L = dd.length(); dd.divideScalar(L); const h = m.ray(o.clone(), dd, L, me, { noActors: true }); AA.vis = !h.kind || h.t > L - .5; }
  if (!AA.vis) { AA.prevAim = inp.aim; return; }
  AA.slow = str === 2 ? .45 : .62;
  const snap = inp.aim && !AA.prevAim && bestA < (str === 2 ? .35 : .22);
  const moving = inp.fwd || inp.side || best.spd > 1;
  let k = 0;
  if (snap) k = str === 2 ? .9 : .7;
  else if (inp.aim || fire || moving) k = Math.min(1, dt * (inp.aim ? 7 : 3.5) * (str === 2 ? 1.5 : 1) * (I.touch ? 1.4 : 1));
  if (k) { me.yaw += BB.angDiff(me.yaw, by) * k; me.pitch += (bp - me.pitch) * k; }
  AA.prevAim = inp.aim;
}
function gatherInput(dt) {
  const m = App.match, me = m.me, K2 = I.keys;
  const inp = { fwd: 0, side: 0, jump: false, crouch: false, sprint: false, aim: false };
  if (I.touch) {
    inp.fwd = -TC.stick.y; inp.side = TC.stick.x; inp.sprint = Math.hypot(TC.stick.x, TC.stick.y) > .95;
    inp.jump = TC.jump; inp.crouch = TC.crouch; inp.aim = TC.aim;
    const s = .0042 * SET.tsens * (inp.aim ? .55 * SET.ads : 1) * AA.slow;
    me.yaw -= TC.dx * s; me.pitch -= TC.dy * s; TC.dx = TC.dy = 0;
  } else if (I.locked) {
    inp.fwd = (K2.KeyW || K2.ArrowUp ? 1 : 0) - (K2.KeyS || K2.ArrowDown ? 1 : 0);
    inp.side = (K2.KeyD || K2.ArrowRight ? 1 : 0) - (K2.KeyA || K2.ArrowLeft ? 1 : 0);
    inp.jump = !!K2.Space; inp.crouch = !!(K2.KeyC || K2.ControlLeft); inp.sprint = !!(K2.ShiftLeft || K2.ShiftRight); inp.aim = I.mouse.r;
    const s = .0021 * SET.sens * (inp.aim ? (me.held && me.held.w === 'sniper' ? .3 * SET.scope : .6 * SET.ads) : 1) * AA.slow;
    me.yaw -= I.mouse.dx * s; me.pitch -= I.mouse.dy * s;
  }
  I.mouse.dx = I.mouse.dy = 0;
  me.pitch = BB.clamp(me.pitch, -1.45, 1.45);
  if (App.building) inp.aim = false;
  aimAssist(dt, inp);
  if (me.state === 'sky' && inp.jump && me.pos.y - m.world.h(me.pos.x, me.pos.z) < 110) inp.glide = true;
  return inp;
}
let placeT = 0;
function placeNow() { const m = App.match; if (!m) return; const me = m.me; if (!me.alive || me.state !== 'ground') return; const p = m.tryBuild(me, App.piece, App.mat); if (!p && me.inv.mats[App.mat] < BB.BUILD_COST && !m.mode.free) App.toast('Nicht genug ' + BB.MATS[App.mat].n + '! Hacke ' + (App.mat === 'wood' ? 'Bäume' : App.mat === 'stone' ? 'Felsen' : 'Autos') + '.', 1500); renderMats(); }
function doEdit() {
  const m = App.match; if (!m) return; const me = m.me; const aim = m.aimRay(me, cam); aim.camOff = App.camDist;
  const p = m.editTarget(me, aim); if (!p) { App.toast('Schau auf eine eigene Wand (nah dran).', 1300); return; }
  m.editWall(p, (p.v + 1) % 3); App.toast(['Wand geschlossen', 'Tür eingebaut', 'Fenster eingebaut'][p.v], 1000);
}
function handleActions(dt, inp) {
  const m = App.match, me = m.me, P = I.pressed;
  if (!me.alive || m.phase === 'end') return;
  if (me.state === 'bus') { if (P('Space') || (I.touch && TC.jump)) { m.dropActor(me); m.send({ y: 'drop', a: me.id }); TC.jump = false; } return; }
  if (P('KeyM')) toggleMap();
  if (me.state !== 'ground') return;
  // Fächer
  for (let i = 1; i <= 6; i++) if (P('Digit' + i)) { if (App.building) { const k = Object.keys(BB.PIECES)[i - 1]; if (k) { App.piece = k; BB.snd('click'); buildBuildBar(); } } else selectSlot(i - 1); }
  const fk = ['F1', 'F2', 'F3', 'F4'].findIndex(k => P(k)); if (fk >= 0) { setBuild(true, Object.keys(BB.PIECES)[fk]); }
  if (I.mouse.wheel) { const d = I.mouse.wheel > 0 ? 1 : -1; I.mouse.wheel = 0; if (App.building) { const L = Object.keys(BB.PIECES); App.piece = L[(L.indexOf(App.piece) + d + 4) % 4]; buildBuildBar(); } else { let s = me.inv.sel; for (let n = 0; n < 6; n++) { s = (s + d + 6) % 6; if (s === 0 || me.inv.slots[s - 1]) break; } selectSlot(s); } }
  if (P('KeyQ') || P('KeyB')) setBuild(!App.building);
  if (P('KeyT')) cycleMat();
  if (P('KeyG')) { if (App.building) doEdit(); else doEdit(); }
  if (P('KeyR')) m.reload(me);
  if (P('KeyV')) { me.dance = !me.dance; }
  if (inp.fwd || inp.side || inp.jump) me.dance = false;
  // Aktion E
  const act = App.actTarget;
  if ((P('KeyE') || TC.act) && act) { TC.act = false; if (act.kind === 'chest') m.openChest(act.o, me); else if (act.kind === 'ammo') m.openAmmo(act.o, me); else m.tryPickup(me, act.o); buildHotbar(); }
  TC.act = false;
  // Schießen / Bauen / Heilen
  const fireHeld = I.touch ? TC.fire : I.mouse.l, fireDown = I.touch ? TC.fireDown : I.mouse.lDown; TC.fireDown = false; I.mouse.lDown = false;
  if (App.building) { placeT -= dt; if (fireHeld && placeT <= 0) { placeNow(); placeT = .11; } if (!fireHeld) placeT = 0; return; }
  const held = me.held;
  if (held && held.k === 'h') { if (fireDown) m.useHeal(me); return; }
  const W = held && held.k === 'w' ? BB.WEAP[held.w] : null;
  if (W && (fireDown || (fireHeld && (W.auto || W.melee)))) { const aim = m.aimRay(me, cam); aim.camOff = App.camDist; m.fire(me, aim, inp); }
}
function findAction(m) {
  const me = m.me; if (!me.alive || me.state !== 'ground') return null;
  let best = null, bd = 2.6;
  for (const c of m.world.chests) if (!c.open) { const d = Math.hypot(c.x - me.pos.x, c.z - me.pos.z); if (d < bd && Math.abs(c.y - me.pos.y) < 2.2) { bd = d; best = { kind: 'chest', o: c, t: 'Truhe öffnen' }; } }
  for (const c of m.world.ammo) if (!c.open) { const d = Math.hypot(c.x - me.pos.x, c.z - me.pos.z); if (d < bd && Math.abs(c.y - me.pos.y) < 2.2) { bd = d; best = { kind: 'ammo', o: c, t: 'Munitionskiste öffnen' }; } }
  if (!best) { bd = 2.2; for (const it of m.items.values()) { if (it.k !== 'w' && it.k !== 'h') continue; const d = Math.hypot(it.x - me.pos.x, it.z - me.pos.z); if (d < bd && Math.abs(it.y - me.pos.y) < 2) { bd = d; best = { kind: 'item', o: it, t: it.k === 'w' ? `${BB.WEAP[it.w].e} ${BB.WEAP[it.w].n} <span style="color:${BB.RAR[it.r].c}">(${BB.RAR[it.r].n})</span>` : `${BB.HEALS[it.h].e} ${BB.HEALS[it.h].n} ×${it.n}` }; } } }
  return best;
}
/* ---------- Kamera ---------- */
const camPos = new T.Vector3(), camLook = new T.Vector3();
function updateCamera(dt) {
  const m = App.match; let a = m.me;
  if (!a.alive) { if (App.spec && !App.spec.alive) App.spec = null; if (!App.spec) { const team = [...m.actors.values()].find(x => x.alive && x.team === a.team); const any = [...m.actors.values()].find(x => x.alive && x.state !== 'bus'); App.spec = team || any || null; } if (App.spec) a = App.spec; }
  const yaw = a === m.me ? a.yaw : (App.specYaw = (App.specYaw || 0) + dt * .25, a.yaw + Math.PI * .15), pitch = a === m.me ? a.pitch : -.25;
  let fov = 70;
  if (a.state === 'bus' && m.ship) {
    const d = 46, cp = Math.cos(BB.clamp(pitch, -1.2, .3));
    camLook.copy(m.ship.position); camPos.set(camLook.x - Math.sin(yaw) * d * cp, camLook.y - Math.sin(BB.clamp(pitch, -1.2, .3)) * d + 6, camLook.z - Math.cos(yaw) * d * cp);
    cam.position.lerp(camPos, Math.min(1, dt * 8)); cam.lookAt(camLook);
  } else {
    const aim = App.aiming && a === m.me && a.state === 'ground';
    const scoped = aim && a.held && a.held.w === 'sniper';
    let dist = a.state === 'sky' ? 8 : a.state === 'glide' ? 6.5 : aim ? 2.1 : 3.9;
    const shoulder = a.state === 'ground' ? (aim ? .72 : .95) : 0;
    const pivot = new T.Vector3(a.pos.x, a.pos.y + (a.crouch ? 1.4 : 1.78), a.pos.z);
    const cp = Math.cos(pitch), fx = Math.sin(yaw) * cp, fy = Math.sin(pitch), fz = Math.cos(yaw) * cp;
    const rx = -Math.cos(yaw), rz = Math.sin(yaw);
    pivot.x += rx * shoulder; pivot.z += rz * shoulder;
    if (scoped) { dist = 0; fov = 20; }
    else if (aim) fov = 52;
    // Kamera-Kollision
    if (dist > 0) {
      const back = new T.Vector3(-fx, -fy, -fz);
      const hb = m.build.ray(pivot, back, dist + .3); const ht = m.world.rayTerrain(pivot, back, dist + .3);
      let lim = dist; if (hb) lim = Math.min(lim, hb.t - .3); if (ht) lim = Math.min(lim, ht.t - .3);
      dist = Math.max(.4, lim);
    }
    App.camDist = dist;
    camPos.set(pivot.x - fx * dist, pivot.y - fy * dist, pivot.z - fz * dist);
    if (a.state !== 'ground') cam.position.lerp(camPos, Math.min(1, dt * 10)); else cam.position.copy(camPos);
    camLook.set(camPos.x + fx * 10, camPos.y + fy * 10, camPos.z + fz * 10); cam.lookAt(camLook);
    a.obj.visible = !(scoped && a === m.me) && a.alive && a.state !== 'bus';
    $('scope').classList.toggle('hide', !scoped);
  }
  if (shakeA > 0) { cam.position.x += (Math.random() - .5) * shakeA; cam.position.y += (Math.random() - .5) * shakeA; shakeA = Math.max(0, shakeA - dt * 2); }
  if (Math.abs(cam.fov - fov) > .1) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 14); cam.updateProjectionMatrix(); }
}
/* ---------- HUD aktualisieren ---------- */
let hudT = 0;
function updateHUD(dt) {
  const m = App.match, me = m.me;
  bigT -= dt; if (bigT <= 0 && $('big').classList.contains('on')) $('big').classList.remove('on');
  hmT -= dt; if (hmT <= 0) $('hm').style.opacity = 0;
  hurtT -= dt; $('vign').style.opacity = hurtT > 0 ? hurtT * 2 : (me.alive && me.hp < 30 ? .35 : 0);
  $('zoneV').style.opacity = me.alive && m.zone && !m.inZone(me) && me.state !== 'bus' ? 1 : 0;
  // Schadenszahlen
  for (let i = dmgs.length - 1; i >= 0; i--) { const d = dmgs[i]; d.t -= dt; d.p.y += dt * 1.2; const v = d.p.clone().project(cam); if (d.t <= 0 || v.z > 1) { d.el.remove(); dmgs.splice(i, 1); continue; } d.el.style.left = ((v.x + 1) / 2 * innerWidth) + 'px'; d.el.style.top = ((1 - v.y) / 2 * innerHeight) + 'px'; d.el.style.opacity = Math.min(1, d.t * 3); }
  // Fadenkreuz
  const held = me.held, W = held && held.k === 'w' ? BB.WEAP[held.w] : null;
  const sp = W && !W.melee ? (W.spread * (App.aiming ? .55 : 1) * (me.spd > 1.5 ? 1.5 : 1) + me.bloom) : 0;
  const gap = App.building ? 0 : 6 + sp * 420;
  const xh = $('xh'), xk = App.building ? 'b' : W && W.pellets ? 's' + Math.round(gap) : 'n' + Math.round(gap);
  if (xh.dataset.k !== xk) { xh.dataset.k = xk; xh.innerHTML = App.building || !W || W.melee ? '<i class="d"></i>' : W.pellets ? `<i style="width:${gap * 2}px;height:${gap * 2}px;left:${-gap}px;top:${-gap}px;border-radius:50%;background:none;border:2px solid #fff"></i><i class="d"></i>` : `<i class="d"></i><i style="width:2px;height:8px;left:-1px;top:${-gap - 8}px"></i><i style="width:2px;height:8px;left:-1px;top:${gap}px"></i><i style="width:8px;height:2px;top:-1px;left:${-gap - 8}px"></i><i style="width:8px;height:2px;top:-1px;left:${gap}px"></i>`; }
  xh.style.display = me.alive && me.state === 'ground' ? '' : 'none';
  hudT -= dt; if (hudT > 0) return; hudT = .1;
  const shown = me.alive ? me : (App.spec || me);
  $('shB').querySelector('i').style.width = shown.sh + '%'; $('shB').querySelector('span').textContent = '🛡️ ' + Math.ceil(shown.sh);
  $('hpB').querySelector('i').style.width = shown.hp + '%'; $('hpB').querySelector('span').textContent = '❤️ ' + Math.ceil(shown.hp);
  if (m.zone) $('zInfo').textContent = '🌀 ' + (m.zone.info || ''); else $('zInfo').textContent = m.mode.free ? '🧭 Freies Spiel' : '⚔️ Arena';
  $('alive').textContent = `👤 ${m.aliveCount()}  ·  💥 ${me.kills}`;
  if (m.mode.arena) { const sc = m.score || {}; const mine = sc[me.team] || 0; const other = Object.entries(sc).filter(([t]) => +t !== me.team).reduce((s, [, v]) => Math.max(s, v), 0); $('score').textContent = `Runde ${m.round} · Du ${mine} : ${other} · Ziel ${m.mode.win}`; }
  // Munition
  if (W && !W.melee) $('ammo').innerHTML = me.reloadT > 0 ? '🔄 Lädt …' : `${held.clip} <small>/ ${me.inv.ammo[W.ammo] || 0}</small>`;
  else if (held && held.k === 'h') $('ammo').innerHTML = `${BB.HEALS[held.h].e} ${BB.HEALS[held.h].n} <small>${I.touch ? '🔫 tippen' : 'Klick'} = benutzen</small>`;
  else $('ammo').innerHTML = App.building ? `<small>${BB.PIECES[App.piece].n} aus ${BB.MATS[App.mat].n} · 10 Material</small>` : '';
  $('useBar').classList.toggle('hide', !(me.useT > 0)); if (me.useT > 0) $('useBar').firstChild.style.width = (100 - me.useT / me.useMax * 100) + '%';
  buildHotbar(); renderMats();
  // Aktion
  const act = App.actTarget = findAction(m);
  const pr2 = $('prompt'); pr2.classList.toggle('hide', !act); if (act) pr2.innerHTML = (I.touch ? '' : '<kbd>E</kbd>') + act.t;
  if (I.touch) { $('tAct').style.display = $('tAct')._css.display = act ? '' : 'none'; $('tDrop').style.display = $('tDrop')._css.display = me.state === 'bus' ? '' : 'none'; }
  // Zuschauen
  const sp2 = $('spec'); const specOn = !me.alive && App.spec; sp2.classList.toggle('hide', !(!me.alive && m.phase !== 'end'));
  if (!me.alive) sp2.innerHTML = `<span class="pill">👀 ${specOn ? esc(App.spec.name) : '—'}</span>${m.mode.arena ? '' : '<button class="pri" id="specLeave">🏠 Lobby</button>'}`;
  const sl = $('specLeave'); if (sl) sl.onclick = () => endMatch();
  drawMap($('mm'), false);
}
/* ---------- Bau-Vorschau ---------- */
function updatePreview() {
  const m = App.match, me = m.me, B = m.build;
  for (const k in B.preview) B.preview[k].visible = false;
  if (!App.building || !me.alive || me.state !== 'ground') return;
  const s = m.buildSpec(me, App.piece); s.mat = App.mat;
  const ok = B.check(s) && (m.mode.free || me.inv.mats[App.mat] >= BB.BUILD_COST);
  const p = B.shape(s);
  const pv = B.preview[p.geo]; pv.visible = true; pv.material = ok ? BB.M.ghost : BB.M.ghostBad;
  pv.position.set(p.cx, p.cy, p.cz); pv.rotation.set(0, p.rot, 0); pv.scale.set(1.01, 1.01, 1.01);
}
/* ---------- Hauptschleife ---------- */
let last = performance.now(), fpsA = 0, fpsN = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (App.mode === 'lobby') {
    lobbyRot += dt * .15; plat.rotation.y = lobbyRot; danceT -= dt;
    lobbyChars.forEach((C, i) => BB.M.animChar(C, { spd: 0, ground: true, mode: danceT > 0 || i ? (i % 2 ? 'dance' : 'idle') : 'idle', t: now / 1000 + i, pitch: 0 }, dt));
    if (danceT > 0 && lobbyChars[0]) BB.M.animChar(lobbyChars[0], { mode: 'dance', t: now / 1000 }, dt);
    deco.forEach((d, i) => { d.rotation.x += dt * .3; d.rotation.y += dt * .4; d.position.y = 1.5 + (i % 4) * 1.2 + Math.sin(now / 900 + i) * .3; });
    sparks.rotation.y = now / 30000; spP.forEach((v, k) => { if (k % 3 === 1) { spP[k] += dt * .25; if (spP[k] > 8) spP[k] = -2; } }); spG.attributes.position.needsUpdate = true;
    beams.forEach((bm, i) => bm.material.opacity = .04 + Math.sin(now / 1300 + i * 2) * .015);
    const narrow = innerWidth < 760;
    cam.fov = 45; cam.updateProjectionMatrix();
    cam.position.set(narrow ? 0 : -1.9, narrow ? 2.4 : 1.75, narrow ? 9.5 : 6.4); cam.lookAt(narrow ? 0 : -1.9, narrow ? .7 : 1.15, 0);
    plat.position.set(narrow ? 0 : 0, narrow ? -.2 : 0, 0);
    R.setClearColor(0x1b3f8f, 1); R.render(LS, cam);
    return;
  }
  const m = App.match; if (!m) return;
  App.aiming = false;
  const inp = gatherInput(dt);
  App.aiming = inp.aim && m.me.held && m.me.held.k === 'w' && !BB.WEAP[m.me.held.w].melee;
  handleActions(dt, inp);
  m.update(dt, App.frozen ? { fwd: 0, side: 0 } : inp);
  updateCamera(dt); updatePreview(); updateHUD(dt);
  R.setClearColor(0x9ad7ff, 1); R.render(m.scene, cam);
}
/* ---------- Start ---------- */
fit(); renderPanel(); renderParty(); requestAnimationFrame(frame);
window.addEventListener('beforeunload', () => { try { party && party.peer && party.peer.destroy(); } catch (e) { } });
App.SET = SET; App.STATS = STATS; App.startMatch = startMatch; App.TC = TC;
})();
