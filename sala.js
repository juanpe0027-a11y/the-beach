'use strict';
// =====================================================================================
//  LA SALA: lo que cada uno manda (netSend), cómo se dibuja a los demás (updatePeers, posePeer), ir con ellos y los récords.
//  Lo que viaja no cambia de forma: conviven versiones distintas. Si tocas algo, pasa pruebas/sala.mjs.
//  ONLINE: una sala para todos los que navegan (mundo libre). Cada uno manda su posición, su postura,
//  su cometa o su ala; los demás se ven con su personaje, su material y su nombre encima.
//  (Firebase: el mismo proyecto que los otros juegos, con su propia sala «kite-wing-tatanka»)
// =====================================================================================
const FIREBASE_CONFIG = { apiKey: 'AIzaSyBYEgJnEQxYbgT97giPRuTaRNd5d9vF8tg', authDomain: 'surf-sagunto.firebaseapp.com', databaseURL: 'https://surf-sagunto-default-rtdb.europe-west1.firebasedatabase.app', projectId: 'surf-sagunto', storageBucket: 'surf-sagunto.firebasestorage.app', messagingSenderId: '669179228796', appId: '1:669179228796:web:1e39377632d94fa1c50ff9' };
// las partidas (partida.js) son otra sala: se entra con ?partida=xxxxxx en la dirección
const SALA_P = (location.search.match(/[?&]partida=([a-z0-9]{6})(?:&|$)/) || [])[1] || '';
const NET = { db: null, me: null, id: 'k' + Math.random().toString(36).slice(2, 10), peers: {}, connected: false, sendT: 0 };
try { $('nick').value = localStorage.getItem('kite-nick') || ''; } catch (e) {}
$el('nick').addEventListener('input', () => { try { localStorage.setItem('kite-nick', $('nick').value.trim()); } catch (e) {} });
const myName = () => ($('nick').value.trim() || 'Rider').slice(0, 16);
function loadScript(src) { return new Promise((res, rej) => { const e = document.createElement('script'); e.src = src; e.onload = res; e.onerror = rej; document.head.appendChild(e); }); }
(async function netStart() {
  const mp = $el('mpMenu');
  try {
    if (!window.firebase) await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
    if (!firebase.database) await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js');
    if (!(firebase.apps && firebase.apps.length)) firebase.initializeApp(FIREBASE_CONFIG); NET.db = firebase.database();
    NET.base = NET.db.ref(SALA_P ? 'salas/kite-wing-p-' + SALA_P : 'salas/kite-wing-tatanka'); NET.me = NET.base.child('players/' + NET.id);
    NET.db.ref('.info/connected').on('value', v => { NET.connected = !!v.val(); if (NET.connected) { NET.hubo = true; NET.me.onDisconnect().remove(); NET.sendT = 0; NTX.S.full = true; } netMenu(); });
    const pl = NET.base.child('players');
    // la hora buena es la de la sala: si el reloj del móvil iba adelantado, se perdían las notas de voz
    NET.db.ref('.info/serverTimeOffset').on('value', v => { MIC.off = +v.val() || 0; }); let oye = false; NET.db.ref('.info/connected').on('value', v => { if (!v.val() || oye) return; oye = true; setTimeout(() => NET.base.child('msgs').orderByChild('at').startAt(Date.now() + MIC.off - 8000).on('child_added', q => onVoice(q.val(), q.key)), 400); setTimeout(voceaVieja, 25000); });
    recLoad();
    pl.on('child_added', v => peerData(v.key, v.val())); pl.on('child_changed', v => peerData(v.key, v.val())); pl.on('child_removed', v => { GUARDIA.sale(v.key); peerGone(v.key); });
    addEventListener('pagehide', () => { NTX.S.full = true; try { NET.me.remove(); } catch (e) {} });
    mp.textContent = 'Conectando a la sala…';
  } catch (e) {   // no ha llegado Firebase: con mala cobertura, se vuelve a pedir
    mp.textContent = 'Sin conexión: juegas solo';
    if (!NET.db && (NET.veces = (NET.veces || 0) + 1) < 6) setTimeout(netStart, 5000);
  }
})();
// Con el navegador en segundo plano el móvil corta la conexión, y Firebase puede tardar mucho en volver a intentarlo. Al volver se le mete prisa
function netDespierta() {   // hubo: solo si ya la había tenido; la primera vez se la deja a su ritmo
  if (NET.connected || !NET.db || !NET.db.goOnline || !NET.hubo || Date.now() - (NET.prisa || 0) < 9000) return;
  NET.prisa = Date.now();
  NET.db.goOffline();
  NET.db.goOnline();
}
const netVuelve = () => { if (!document.hidden) setTimeout(netDespierta, 700); };
document.addEventListener('visibilitychange', netVuelve);
for (const e of ['online', 'pageshow', 'focus']) addEventListener(e, netVuelve);
async function netEspera(ms) {   // true en cuanto haya conexión
  for (const fin = Date.now() + ms; !NET.connected && Date.now() < fin;) {
    netDespierta();
    await new Promise(r => setTimeout(r, 200));
  }
  return NET.connected;
}
function peerData(id, v) {
  if (id === NET.id || !(v = GUARDIA.pasa(id, v))) return;   // todo lo de fuera pasa por la guardia (guardia.js)
  const isNew = !NET.peers[id];
  const P = NET.peers[id] || (NET.peers[id] = { id, vis: null, first: true, pos: V3(), vel: V3(), q: new T.Quaternion(), ko: V3(), kq: new T.Quaternion(), wl: V3(), wq: new T.Quaternion() });
  P.st = v.st; P.ch = v.ch; P.seen = performance.now();
  if (isNew || performance.now() - (NET.menuT || 0) > 1000) { NET.menuT = performance.now(); netMenu(); }
}
// LA SALA: el que lleva más rato navegando es el dueño; su viento y sus olas valen para todos.
// (cada uno manda en sus datos «rc»: viento, fuerza, olas y la hora a la que salió a navegar)
function roomHost() {
  let best = null;
  for (const P of Object.values(NET.peers)) {
    if (!P.st || !P.st.p || !P.st.rc || !P.st.rc.w || performance.now() - P.seen > 8000) continue;
    if (!best || P.st.rc.t < best.st.rc.t) best = P;
  }
  if (best && GAME.running && NET.myStart && NET.myStart < best.st.rc.t) return null;   // el dueño soy yo
  return best;
}
function roomOpen() { return !!roomHost(); }
NET.lastIn = Date.now();
for (const e of ['pointerdown', 'pointermove', 'keydown']) addEventListener(e, () => { NET.lastIn = Date.now(); }, { passive: true });
function roomCfg() {   // el viento y las olas son los mismos para todos: ya no hay nada que elegir
  const H = roomHost(), h = H ? `Ya hay gente en la playa: <b>${esc(H.st.n || 'otro rider')}</b>` : ''; if (roomCfg.h !== h) { $el('roomLine').innerHTML = roomCfg.h = h; $el('roomLine').hidden = !h; }
}
function roomJoinOrCreate() { NET.myStart = Date.now(); }
setInterval(() => { try { roomCfg(); } catch (e) {} }, 1500);
function peerGone(id) { const P = NET.peers[id]; if (!P) return; dropPeerVis(P); delete NET.peers[id]; netMenu(); }
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function netMenu() {
  const ps = Object.values(NET.peers).filter(P => P.st);
  if (NET.connected) $el('mpMenu').textContent = ps.length ? `${ps.length + 1} conectados` : 'Solo tú de momento';
  else if (NET.db) $el('mpMenu').textContent = 'Conectando a la sala…';
}
const nt = { p: V3(), q: new T.Quaternion(), v: V3() };
function netSend(dt) {
  if (!NET.connected || !NET.me) return;
  if (GAME.running) recTick(dt);
  NET.sendT -= dt; if (NET.sendT > 0) return; NET.sendT = 0.12;
  const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
  inner.getWorldPosition(nt.p); inner.getWorldQuaternion(nt.q);
  if (!Number.isFinite(nt.p.x + nt.p.y + nt.p.z + nt.q.x + nt.q.w)) return;   // Firebase no admite un número roto, y su fallo pararía el fotograma: se espera al siguiente
  const now = performance.now(), el = (now - (NET.lt || 0)) / 1000;
  if (NET.lp && el > 0.03 && el < 1) nt.v.subVectors(nt.p, NET.lp).divideScalar(el); else nt.v.set(0, 0, 0);
  NET.lp = (NET.lp || V3()).copy(nt.p); NET.lt = now;
  const st = {
    n: myName(), m: GAME.mode, kb: GEAR.kb, fb: GEAR.fb, sb: GEAR.sb, w: WING.design, no: WK.none ? 1 : 0, pd: r2((R.pad || 0) % (TAU * 100)), pk: r2(R.padK || 0), ps: R.padS || 1, p: GAME.running && !GAME.menu ? 1 : 0, sc: R.score,
    x: r2(nt.p.x), y: r2(nt.p.y), z: r2(nt.p.z), vx: r2(nt.v.x), vy: r2(nt.v.y), vz: r2(nt.v.z), q: [r3(nt.q.x), r3(nt.q.y), r3(nt.q.z), r3(nt.q.w)],
    t: Math.round(Date.now() / 500), rc: Date.now() - NET.lastIn > 90000 ? null : { w: WIND.id, kn: Math.round(WIND.kn), o: WAVES.on ? 1 : 0, t: NET.myStart || Date.now() },   // si lleva minuto y medio sin tocar nada, deja de mandar en la sala
      // cambia siempre: así los demás saben que sigues ahí aunque estés quieto
    yw: r2(R.yaw), sf: r2(R.surf || 0), tk: R.sw ? r2(R.sw.tk) : 0, ai: R.sw && R.sw.air ? 1 + r2(R.sw.air.g) : 0, pw: r2(R.power), v: r2(R.v), c: r2(R.charge), s: R.state === 'air' ? 1 : R.state === 'fallen' ? 2 : R.state === 'walk' ? 3 : 0,
  };
  if (R.state === 'walk') {   // a pie: el paso, lo que lleva en las manos y dónde está la tabla
    const w3 = o => { const p = o.getWorldPosition(V3()), q = o.getWorldQuaternion(new T.Quaternion()); return [r2(p.x), r2(p.y), r2(p.z), r3(q.x), r3(q.y), r3(q.z), r3(q.w)]; };
    if (window.__SH && (CAR.used || inCar()) && !CAR.who) { const q = CAR.q; st.j = [r2(CAR.x), r2(CAR.y), r2(CAR.z), r3(q.x), r3(q.y), r3(q.z), r3(q.w), r2(CAR.st), r2(CAR.v), CAR.load ? 1 : 0, r2(WK.ph === 'drive' || PL.on && PL.moto && PL.s === 'moor' ? 1 : inCar() && WK.ph !== 'geton' ? CAR.seat : 0), CARS.indexOf(CAR), r2(CAR.K.ski ? CAR.fold : 1), ...SH.j()]; }
    if (window.__SH) SH.manda(st);
    { const q = window.__APA && APARCADOS.net(); if (q) st.ca = q; }
    if (window.__TW) { const q = __TW.net(), b = __TW.base(); if (q) st.tw = q; if (b) st.tb = b; }
    if (window.__PES) { const q = PES.net(); if (q) { st.pe = q; if (q[0]) st.hid = 1; } } if (window.__APN) { const q = APN.net(), a = ANCLA.net(); if (q) { st.ap = q; st.hid = 1; } if (a) st.an = a; } if (window.__BUC) { const q = BUC.net(); if (q) { st.bu = q; st.hid = 1; } }
    if (window.__KET) { const q = KET.net(); if (q) { st.vl = q; if (q[0] || q[7]) st.hid = 1; } }
    if (WK.ph === 'sled' && WK.sled) st.sl = WK.sled; { const q = pierNet(), C = NADO.C; if (q) { st.sw = q; if (q[0] === 3 && C.tr && C.f === 1) st.mt = [C.tr.n, r2(C.u)]; } else if (NAD.on()) st.sw = NAD.S.clava ? [3, r2(NAD.S.th)] : [1, 0]; } { const q = KAY.net(); if (q) st.kj = q; } { const q = polNet(); if (q) st.pc = q; } { const q = CTL.net(); if (q) st.ct = q; } { const q = VUELCO.net(); if (q) st.vq = q; } { const q = MOTOX.net(); if (q) st.mx = q; } { const q = window.__FUT && FUT.net(); if (q) Object.assign(st, q); }
    { const q = window.__CRO && CRONO.net(); if (q) st.bg = q; } { const q = window.__MIN && MINI.net(); if (q) st.mr = q; } { const q = window.__DRF && DRIFT.net(); if (q) st.dr = q; }
    if (window.__GRU) GRUAS.net(st);
    if (window.__CAR) CARRES.net(st); if (window.__PUE) PUENTE.net(st);
    if (window.__VAR) VARADERO.net(st); { const q = window.__SKA && SKATE.net(); if (q) { st.sk = q; st.sj = SKATE.net2(); st.sn = SKATE.net3(); } } { const q = window.__PMO && PARA.net(); if (q) st.pm = q; } { const q = window.__REM && REM.net(); if (q) st.rm = q; }
    if (window.__EST) ESTIB.net(st);
    if (VIC.on) st.vi = vicData();
    { const q = window.__TEN && TENIS.net(); if (q) st.te = q; }
    { const q = window.__VOL && VOLEY.net(); if (q) st.vo = q; }
    { const q = window.__SEN && SENTAR.net(); if (q) st.ba = q; }
    { const q = window.__GOL && MINIGOLF.net(); if (q) st.mg = q; }
    if (window.__HOR && HORNO.dentro()) st.ho = 1;
    st.wk = [r2(WK.sp), r2(WK.gait % (2 * TAU)), r2(WK.cr), r2(WK.carry), r2(WK.right), r2(WK.mix), r2(WK.kg), r2(WK.pu || 0), r2(WK.sl || 0), r2(WK.gp || 0), WK.ph === 'arrest' && WK.t > 0.9 ? 1 : 0, WK.pz || 0]; st.vd = VID.vista(); if (VID.V.mano && (WK.ph === 'free' || FUSIL.S.on)) st.ob = VID.V.mano; { const q = TR.net(); if (q) st.tv = q; } st.b = w3(boardGroup); if (GAME.mode !== 'kite') st.g = w3(handObj());
  }
  if (GAME.mode === 'kite') { const k = KITE.pos, q = KITE.g.quaternion; st.k = [r2(k.x), r2(k.y), r2(k.z)]; st.kq = [r3(q.x), r3(q.y), r3(q.z), r3(q.w)]; st.kd = GEAR.kd || ''; }
  if (window.__EQ) Object.assign(st, __EQ.net());
  if (GAME.mode !== 'kite') { const p = handObj().position, q = handObj().quaternion; st.wl = [r3(p.x), r3(p.y), r3(p.z)]; st.wq = [r3(q.x), r3(q.y), r3(q.z), r3(q.w)]; }
  { const k = GAME.mode === 'kite', q = k && TABF.net(), u = k && RAL.net(); if (q) st.tf = q; if (u) st.ra = u; }
  NTX.manda(st, now);
}
// ---- a la sala solo va lo que ha cambiado desde lo último que se mandó. Los demás siguen teniendo la ficha entera (la junta Firebase), así que para ellos no cambia nada.
// Cerca de alguien, al ritmo de siempre; lejos de todos, menos veces: entre mensaje y mensaje cada uno sigue por donde iba. Una acción sale siempre al momento
const NTX = (() => {
  const MOV = new Set('x y z vx vy vz q yw sf tk pd pk pw v c wk b g k kq wl wq j tw bu vl pe kj pc ct fu fj fq bg gr hr cr sk rm ap pm pu tf ra'.split(' ')), TOL = { x: 0.015, y: 0.015, z: 0.015, vx: 0.04, vy: 0.04, vz: 0.04, v: 0.1, pw: 0.03, yw: 0.012, pd: 0.03, wl: 0.012, q: 0.004, kq: 0.004, wq: 0.004 }, OCULTO = ['k', 'kq', 'b', 'g', 'wl', 'wq'];
  const S = { L: null, ch: '', full: true, solo: false, tm: -1e9, tf: -1e9, ts: -1e9, tc: -1e9, cs: null };
  // 0 igual · 1 se ha movido · 2 ha pasado algo
  function dif(a, b, t) {
    if (a == null || b == null) return a == b ? 0 : 2; if (typeof a !== typeof b) return 2;
    if (typeof a === 'number') return Math.abs(a - b) <= t ? 0 : Number.isInteger(a) && Number.isInteger(b) ? 2 : 1;
    if (typeof a !== 'object') return a === b ? 0 : 2; const A = Object.keys(a), n = A.length; if (n !== Object.keys(b).length) return 2;
    let m = 0; for (const k of A) { m = Math.max(m, dif(a[k], b[k], t)); if (m === 2) break; } return m;
  }
  function ritmo(st) { let d = 1e9; for (const id in NET.peers) { const P = NET.peers[id], s = P.st; if (s && s.p && performance.now() - P.seen < 6000) d = Math.min(d, Math.hypot(s.x - st.x, s.z - st.z)); } return d < 250 ? 0 : d < 700 ? 230 : d < 1e9 ? 380 : 900; }
  function manda(st, now) {
    const L = S.L; if (L && st.no && L.no) for (const k of OCULTO) if (st[k] && L[k]) st[k] = L[k];   // sin material no se ve: que no gaste
    if (L && !st.p && !L.p && st.rc && L.rc) st.rc.t = L.rc.t;   // en el menú aún no ha salido: esa hora corre sola y no la mira nadie
    if (st.cs) { if (!S.full && !S.solo && now - S.tc < 3000 && !dif(st.cs, S.cs, 0.006)) delete st.cs; else { S.cs = st.cs; S.tc = now; } }   // los coches aparcados, cuando cambian y cada tres segundos para el que acabe de llegar
    if (S.full || S.solo || !L || S.ch !== RIDER_NAME || now - S.tf > 30000) { S.full = false; S.L = st; S.ch = RIDER_NAME; S.tf = S.tm = S.ts = now; NET.me.set({ ch: RIDER_NAME, st }).catch(() => {}); return; }
    const u = {}; let g = 0, hay = 0; for (const k of new Set([...Object.keys(st), ...Object.keys(L)])) {
      if (k === 't' || k === 'sc') continue; const mov = MOV.has(k); if (mov && !st.p && !L.p) continue; const m = dif(st[k], L[k], TOL[k] ?? 0.006); if (!m) continue; u[k] = st[k] ?? null; hay = 1; g = Math.max(g, mov || k === 'cs' && !st.cs ? Math.min(m, mov ? 2 : 0) : 2);
    }
    const late = now - S.tm > (st.p ? 950 : 1900); if (!late && !(hay && (g === 2 || now - S.tm >= ritmo(st) - 20))) return;
    if (late && !hay) u.t = st.t === L.t ? st.t + 1 : st.t; if (st.sc !== L.sc && now - S.ts > 1000) { u.sc = st.sc; S.ts = now; }
    S.L = { ...L, ...u }; S.tm = now; NET.me.child('st').update(u).catch(() => { S.solo = true; });   // si no dejara, como antes
  }
  return { manda, S, dif, ritmo };
})();
function makeLabel(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  x.font = '700 34px system-ui, sans-serif'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,.6)'; x.strokeText(text, 128, 44); x.fillStyle = '#fff'; x.fillText(text, 128, 44);
  const sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false, transparent: true })); sp.scale.set(2.4, 0.6, 1); sp.renderOrder = 5; return sp;
}
// el ala de otro jugador, con su diseño (la tela, el borde de ataque y el centro)
function makeWingFor(id) {
  const d = WING_DESIGNS[id] || WING_DESIGNS.roja, g = WING.g.clone(true), src = WING.g.children;
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; drawWing(cv.getContext('2d'), 1024, 512, d);
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
  const cm = src[0].material.clone(); cm.map = tex;
  const le = src[1].material.clone(); le.color.setHex(d.le); const mid = src[2].material.clone(); mid.color.setHex(d.mid);
  g.traverse(o => { if (!o.isMesh) return; if (o.material === src[0].material) o.material = cm; else if (o.material === src[1].material) o.material = le; else if (o.material === src[2].material) o.material = mid; });
  g.visible = true; return g;
}
function buildPeer(P) {
  const st = P.st, src = RIDERS[P.ch] || RIDERS.kai || RIDERS.leo; if (!src) return null;
  const h = setupHuman({ scene: T.SkeletonUtils.clone(src.sc) }); if (!h) return null;
  const inn = new T.Group(), bodyG = new T.Group(); inn.add(bodyG); bodyG.add(h.root);
  const board = st.m === 'kite' ? makeKiteBoard(st.kb) : st.m === 'sup' ? makeSup(st.sb) : makeFoilBoard(1.4, 0.6, 0.1, st.fb); board.visible = true; inn.add(board);
  let kite = null, lines = null, wing = null;
  if (st.m === 'kite') {
    kite = COMETAS.viste(KITE.g.clone(true), st.kd); kite.visible = true; scene.add(kite);
    lines = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ transparent: true, opacity: 0.85 })); lines.frustumCulled = false;
      scene.add(lines);
    lines.userData.E = ARNES.equipo(lines); lines.add(lines.userData.barra = new T.Mesh(KITE.bar.geometry, KITE.bar.material)); ARNES.pon(h);
  } else if (!sinRemo(st.sb) || st.m !== 'sup') { wing = st.m === 'sup' ? PADDLE.clone(true) : makeWingFor(st.w); wing.visible = true; bodyG.add(wing); }
  const label = makeLabel(st.n || 'Rider'); scene.add(inn, label);   // al final: si algo falla antes, no se queda una figura suelta
  return { board, inn, bodyG, h, kite, lines, wing, label, key: [P.ch, !!RIDERS[P.ch], st.m, st.kb, st.fb, st.sb, st.w, st.n, st.kd].join('|') };
}
function dropPeerVis(P) { const V = P.vis; if (!V) return; if (window.__TW) __TW.drop(V); V.inn.removeFromParent(); V.label?.removeFromParent(); if (V.kite) scene.remove(V.kite, V.lines); P.vis = null; }
// la postura de otro jugador: la misma que la nuestra, calculada con sus datos (y dejando la nuestra como estaba)
function posePeer(V, st, t) {
  const sv = { yaw: R.yaw, power: R.power, v: R.v, charge: R.charge, state: R.state, air: R.air, surge: R.surge, surf: R.surf, pad: R.pad, padK: R.padK, padS: R.padS, sw: R.sw, pasa: R.pasa }, pp = PADDLE.position.clone(), pq = PADDLE.quaternion.clone(), sm = GAME.mode, sw = WK.mix;
  const wp = WING.g.position.clone(), wq = WING.g.quaternion.clone(), hz = WING.handles.map(o => o.position.z), gsb = GEAR.sb; GEAR.sb = st.sb;
  R.yaw = st.yw; R.surf = st.sf || 0; R.power = st.pw; R.v = st.v; R.charge = st.c; R.state = ['ride', 'air', 'fallen'][st.s] || 'ride';
    R.air = st.s === 1 ? { grab: 0, tf: st.m === 'kite' ? TABF.lee(st.tf) : null, ra: st.m === 'kite' && !st.tf ? RAL.lee(st.ra) : null } : null;
    R.pasa = st.s === 0 && st.m === 'kite' ? RAL.lee(st.ra) : null; R.surge = 0; R.pad = st.pd || 0; R.padK = st.pk || 0;
    R.padS = st.ps || 1; R.sw = st.tk || st.ai ? { tk: st.tk || 0, air: st.ai ? { g: st.ai - 1 } : null } : null; GAME.mode = st.m;
  try { if (st.kj && st.kj[4] && PIR.L[st.kj[0]]) { PIR.postura(PIR.L[st.kj[0]], J); J.gF = J.gB = 1; } else if (st.pa) SH.postura(st.pa[1], t); else if (st.sl) poseSled(st.sl, t); else if (st.sw && st.mt) MORTAL.posa(st.mt[0], clamp(st.mt[1], 0, 1), V.h, t); else if (st.sw && st.sw[0] < 4) posePL(st.sw[0], st.sw[1], V.h, t); else if (st.s === 3 && st.j && st.j[10] > 0.5) poseSeat(st.j[7], t, (CARS[st.j[11]] || JEEP).K.quad, CARS[st.j[11]] || JEEP); else if (st.ba && window.__SEN) SENTAR.posa(V, st, t); else if (st.te && st.wk && window.__TEN) TENIS.posa(V, st, t); else if (st.vo && st.wk && window.__VOL) VOLEY.posa(V, st, t); else if (st.mg && st.wk && window.__GOL) MINIGOLF.posa(V, st, t); else if (st.sk && window.__SKA) SKATE.posa(V, st, t); else if (st.s === 3 && st.wk) { const w = st.wk; J.gF = J.gB = 1; if (w[9] > 0.8 && V.h && !V.h.rx && !V.gq) { V.gq = 1; PEL.impacto(V.h, Math.PI, 0, 0.9); } else if (w[9] < 0.5) V.gq = 0; poseWalk({ sp: w[0], gait: V.gait || 0, cr: w[2], carry: w[3], right: w[4], kg: w[6], pu: w[7] || 0, sl: w[8] || 0, hob: st.ob, pz: w[11], gp: w[9] || 0, hu: w[10] || 0 }, V.h, st.m, t); if (st.sw) posePL(4, st.sw[1], V.h, t); } else computePose(t); poseHuman(V.h, J); }
  finally { GEAR.sb = gsb; WK.mix = sw; Object.assign(R, sv); GAME.mode = sm; PADDLE.position.copy(pp); PADDLE.quaternion.copy(pq); WING.g.position.copy(wp); WING.g.quaternion.copy(wq); WING.handles.forEach((o, i) => o.position.z = hz[i]); }
}
const pt2 = { a: V3(), b: V3(), c: V3(), v: V3(), q: new T.Quaternion() };
function updatePeers(dt, t) {
  for (const id in NET.peers) try { muevePeer(NET.peers[id], dt, t); } catch (e) { GUARDIA.culpa(id, e); }   // si uno falla, los demás siguen
}
function muevePeer(P, dt, t) {
  const st = P.st;
  if (!st || !st.p || performance.now() - P.seen > 6000) { dropPeerVis(P); return; }
  const key = [P.ch, !!RIDERS[P.ch], st.m, st.kb, st.fb, st.sb, st.w, st.n, st.kd].join('|');
  if (P.vis && P.vis.key !== key) dropPeerVis(P);
  if (!P.vis) { P.vis = buildPeer(P); P.first = true; if (!P.vis) return; }
  const V = P.vis, k = P.first ? 1 : clamp(dt * 10, 0, 1);
  // dónde estará ahora: el último mensaje más lo que ha avanzado desde entonces (como mucho medio segundo)
  const age = Math.min(0.5, (performance.now() - P.seen) / 1000);
  pt2.v.set(st.vx || 0, st.vy || 0, st.vz || 0); P.vel.lerp(pt2.v, P.first ? 1 : clamp(dt * 6, 0, 1));
  pt2.a.set(st.x, st.y, st.z).addScaledVector(pt2.v, age);
  if (P.first || P.pos.distanceTo(pt2.a) > 30) P.pos.copy(pt2.a);   // al aparecer o si se ha ido lejos (mar adentro): sin arrastrarlo
  else { P.pos.addScaledVector(P.vel, dt); P.pos.lerp(pt2.a, clamp(dt * 3, 0, 1)); }
  P.q.slerp(pt2.q.set(st.q[0], st.q[1], st.q[2], st.q[3]).normalize(), k);
  P.first = false;
  V.inn.position.copy(P.pos); V.inn.quaternion.copy(P.q); V.bodyG.rotation.y = st.yw; bodyLie(V.bodyG, st.m === 'sup' && st.s !== 3 && isSurf(st.sb) ? surfLie(st.sf) : 0);
  V.inn.updateMatrixWorld(true); V.bodyG.visible = !st.hid;   // al timón del velero se le ve allí
  if (st.s === 3 && st.wk) V.gait = (V.gait || 0) + (st.wk[0] > 0.05 ? gaitRate(st.wk[0]) * dt : 0);
  posePeer(V, st, t); if (st.tf || st.ra) { V.bodyG.updateWorldMatrix(true, false); (P.bar ||= V3()).copy(J.bar); V.bodyG.localToWorld(P.bar); }
  if (window.__TW) __TW.peer(V, st, dt, t);
  if (st.s === 3 && st.b) { setWorld(V.board, pt2.b.fromArray(st.b), pt2.q.set(st.b[3], st.b[4], st.b[5], st.b[6]).normalize());
    } else { V.board.position.set(0, 0, 0); V.board.quaternion.identity();
    if (st.tf && st.s === 1 && st.m === 'kite') TABF.tabla(V.board, V.bodyG, TABF.lee(st.tf));
      else if (st.ra && st.s === 1 && st.m === 'kite') RAL.tabla(V.board, V.bodyG, RAL.lee(st.ra)); }
  if (V.wing && st.s === 3 && st.g) setWorld(V.wing, pt2.b.fromArray(st.g), pt2.q.set(st.g[3], st.g[4], st.g[5], st.g[6]).normalize());
  else if (V.wing && st.wl) { P.wl.lerp(pt2.b.fromArray(st.wl), k); P.wq.slerp(pt2.q.set(st.wq[0], st.wq[1], st.wq[2], st.wq[3]).normalize(), k); V.wing.position.copy(P.wl); V.wing.quaternion.copy(P.wq); }
  // el jeep de los demás, cuando lo usan
  if (window.__SH) SH.sigue(P, V, dt);   // mueve el vehículo de todos con él
  { const ld = !!(st.no || st.s === 3 && st.j && st.j[9]); if (V.kite) { V.kite.visible = !ld; } if (V.wing) V.wing.visible = !ld; V.ld = ld; V.board.visible = !st.no; }
  if (V.kite && st.k) {
    pt2.b.fromArray(st.k).sub(pt2.c.set(st.x, st.y, st.z));
    if (P.ko.lengthSq() === 0) P.ko.copy(pt2.b); else P.ko.lerp(pt2.b, clamp(dt * 5, 0, 1));
    P.kq.slerp(pt2.q.set(st.kq[0], st.kq[1], st.kq[2], st.kq[3]).normalize(), clamp(dt * 6, 0, 1));
    const down = st.s === 3 && st.wk && st.wk[6] > 0.95; V.lines.visible = !down && !V.ld; if (V.h.arnes) V.h.arnes.g.visible = V.lines.visible;
    V.kite.position.copy(P.pos).add(P.ko); if (down) V.kite.position.fromArray(st.k); V.kite.quaternion.copy(P.kq); V.kite.updateMatrixWorld(true);
    const hand = pt2.c; if (V.h.knuckL) { V.h.knuckL.getWorldPosition(hand); hand.add(V.h.knuckR.getWorldPosition(pt2.b)).multiplyScalar(0.5); } else hand.copy(P.pos).y += 1.2;
    if (V.lines.visible) {   // su barra, su arnés y sus cuerdas, como las tuyas
      const ba = V.lines.userData.barra, una = (st.tf || st.ra) && P.bar, eje = pt2.b; if (una) hand.copy(P.bar);
        RAL.cruza(eje.subVectors(V.kite.position, hand), eje); let g = null;
        if (V.h.knuckL && !una) eje.subVectors(V.h.knuckR.getWorldPosition(eje), V.h.knuckL.getWorldPosition(P.kn ||= V3())).normalize();
      if (V.h.arnes && !st.ra && st.s !== 3 && st.s !== 2) g = ARNES.gancho(V.h, P.ga ||= V3());
      ba.position.copy(hand); ARNES.giraBarra(ba, eje, P.kz = (P.kz || V3()).subVectors(V.kite.position, hand));
      ARNES.tiende(V.lines.userData.E, g, hand, eje, V.kite, 0.6, GAME.t, { cerca: camera.position.distanceToSquared(hand) < 3600 });
    }
  }
  V.label.position.set(P.pos.x, P.pos.y + 2.6, P.pos.z);
}

// ---- IR CON LOS DEMÁS: el mundo es grande; el panel de amigos (o la J) te pone junto a alguien de la sala
function crewList() { return Object.values(NET.peers).filter(P => P.st && P.st.p && performance.now() - P.seen < 6000); }
function crewNear() { const l = crewList(); return l.length ? Math.min(...l.map(P => Math.hypot(P.st.x - R.x, P.st.z - R.z))) : 0; }
function toCrew(quiet) {
  if (PARTIDA.quieto()) return;
  const l = crewList();
  if (!l.length) { if (!quiet) say('NO HAY NADIE MÁS<small>pasa el enlace y entrad a la vez</small>', 'info', 2); return; }
  NET.crewI = ((NET.crewI || 0) + 1) % l.length;
  if (window.__HOR && (l[NET.crewI].st.ho || HORNO.S.on)) {   // está en el Alto Horno, o lo estás tú
    if (l[NET.crewI].st.ho) {
      if (HORNO.S.on) return;
      HORNO.entra();
      if (HORNO.S.on) return;
      HORNO.llega();   // solo se entra a pie: a la puerta, y dentro
      HORNO.entra();
      return;
    }
    HORNO.deja(true);   // está fuera: primero se sale, y luego se va con él
  }
  { const Q = l[NET.crewI].st; if (Q.s === 3) { if (WK.ph === 'free') { R.x = Q.x + 1.5; R.z = Q.z + 1.5; for (let k = 0; k < 20 && !canWalk(R.x, R.z); k++) { R.x = Q.x + Math.cos(k) * (1.5 + k * 0.4); R.z = Q.z + Math.sin(k) * (1.5 + k * 0.4); } WK.look = null; } else if (R.state !== 'walk') toBeach(Q.x); say('CON ' + esc(Q.n || 'RIDER').toUpperCase(), 'info', 1.6); return; } }
  walkOff(); const P = l[NET.crewI], F = WIND.F, phi = Math.atan2(F.z, F.x);
  R.x = P.st.x + WIND.D.x * -25 + WIND.E0.x * 12; R.z = P.st.z + WIND.D.z * -25 + WIND.E0.z * 12;
  for (let k = 0; k < 12 && (solidAt(R.x, R.z, GAME.mode) || groundH(R.x, R.z) > -1.2); k++) { R.x = P.st.x; R.z = P.st.z - 25 - k * 15; }
  R.y = 0; R.vy = 0; R.air = null; R.state = 'ride'; R.v = Math.max(R.v, 5); R.charge = 0; R.gybe = 0;
  R.h = phi + R.s * 100 * DEG; R.yr = 0; R.turn = 0; trick.rotation.set(0, 0, 0);
  trail.pts.length = 0; CAM.off = CAM.lookOff = null; CAM.h = R.h; snapKite(); KITE.prev = null;
  say('CON ' + esc(P.st.n || 'RIDER').toUpperCase() + '<small>navegáis juntos</small>', 'info', 1.8);
}
$el('bCrew').onclick = () => toCrew(false);
addEventListener('keydown', e => { if (e.code === 'KeyJ' && GAME.running) toCrew(false); });

// ---- RÉCORDS: se guardan en la sala «kite-wing-records» (uno por móvil, sin cuenta) y salen en el menú
const REC = { dev: (() => { try { let d = localStorage.getItem('kite-dev'); if (!d) { d = 'd' + Math.random().toString(36).slice(2, 12); localStorage.setItem('kite-dev', d); } return d; } catch (e) { return 'd' + Math.random().toString(36).slice(2, 12); } })(),
  data: null, desde: 0, saveT: 10, lastScore: 0, bestTrick: '', bestTrickPts: 0 };
// los tuyos se guardan también en tu móvil, y valen esos: en la sala puede escribir cualquiera
function recLimpio(d) {
  if (!d || typeof d !== 'object') return null;
  const n = v => Math.max(0, Math.round(GUARDIA.numero(v, 1e9))), t = (v, m) => typeof v === 'string' ? GUARDIA.texto(v, m) : '';
  return { nm: t(d.nm, 16), best: n(d.best), total: n(d.total), ses: n(d.ses), bt: t(d.bt, 60), btp: n(d.btp), r: t(d.r, 20) };
}
function recMio(d) {
  try {
    if (d) localStorage.setItem('kite-rec', JSON.stringify(d)); else return recLimpio(JSON.parse(localStorage.getItem('kite-rec')));
  } catch (e) { return null; }
}
function recBorra() {   // la partida de ahora empieza a contar de nuevo
  REC.data = null; REC.lastScore = R.score; REC.bestTrick = ''; REC.bestTrickPts = 0; REC.counted = false; REC.desde = R.score;
  try { localStorage.removeItem('kite-rec'); } catch (e) {}
  if (NET.db) NET.db.ref('salas/kite-wing-records/players/' + REC.dev).remove().catch(() => {});
  recShow();
}
function recLoad() {
  const ref = NET.db.ref('salas/kite-wing-records/players'), mio = REC.data = recMio();
  ref.child(REC.dev).once('value', v => { if (!mio) REC.data = recLimpio(v.val() && v.val().st) || REC.data; recShow(); });
  ref.on('value', v => { REC.all = v.val() || {}; recShow(); });
}
function recSave() {
  if (!NET.db || !GAME.running) return;
  const d = REC.data || { best: 0, total: 0, bt: '', btp: 0, ses: 0 };
  if (R.score < REC.desde) REC.desde = 0;
  const add = Math.max(0, R.score - REC.lastScore); REC.lastScore = R.score;
  const n = { nm: myName(), best: Math.max(d.best || 0, R.score - REC.desde), total: (d.total || 0) + add, ses: d.ses || 0,
    bt: REC.bestTrickPts > (d.btp || 0) ? REC.bestTrick : (d.bt || ''), btp: Math.max(d.btp || 0, REC.bestTrickPts), r: RIDER_NAME, m: GAME.mode, at: Date.now() };
  if (!REC.counted) { REC.counted = true; n.ses = (d.ses || 0) + 1; }
  REC.data = n; recMio(n);
  NET.db.ref('salas/kite-wing-records/players/' + REC.dev).set({ ch: n.nm.slice(0, 19), st: n }).catch(() => {});
}
function recTick(dt) { REC.saveT -= dt; if (REC.saveT <= 0) { REC.saveT = 10; recSave(); } }
addEventListener('pagehide', () => { try { recSave(); } catch (e) {} });
document.addEventListener('visibilitychange', () => { if (document.hidden) try { recSave(); } catch (e) {} });
$el('toStats').onclick = () => { showPanel('pStats'); recShow(); };
$el('recBorra').onclick = e => {   // hay que tocarlo dos veces
  const b = e.currentTarget; if (b.dataset.si) { delete b.dataset.si; b.textContent = 'Borrados'; recBorra(); return; }
  b.dataset.si = 1; b.textContent = 'Toca otra vez para borrarlos'; setTimeout(() => { delete b.dataset.si; b.textContent = 'Borrar mis récords'; }, 4000);
};
$el('statsOk').onclick = () => showPanel('pMain');
function recShow() {
  const d = REC.data, fmt = v => (v || 0).toLocaleString('es-ES');
  $('recMine').innerHTML = d ? `<b>Mejor sesión</b><span>${fmt(d.best)} puntos</span><b>Puntos en total</b><span>${fmt(d.total)}</span>
    <b>Mejor truco</b><span>${d.bt ? esc(d.bt) + ' · ' + fmt(d.btp) : '—'}</span><b>Sesiones</b><span>${fmt(d.ses)}</span>`
    : '<b>Aún nada</b><span>Sal a navegar: tus récords se guardan solos</span>';
  const list = Object.entries(REC.all || {}).map(([k, v]) => ({ me: k === REC.dev, ...recLimpio(v && v.st) })).filter(v => v.best > 0).sort((a, b) => b.best - a.best).slice(0, 10);
  $('recAll').innerHTML = list.length ? list.map((v, i) => `<span><b>${i + 1}. ${esc(RNAMES[v.r] ? v.nm || 'Rider' : /^(juan ?p|david)/i.test(v.nm || '') ? 'Rider' : v.nm || 'Rider')}${v.me ? ' (tú)' : ''}</b>${v.bt ? '<br><small>' + esc(v.bt) + '</small>' : ''}</span><span class="pts">${fmt(v.best)}</span>`).join('') : '<b>Vacío</b><span>Nadie ha puntuado todavía</span>';
}
