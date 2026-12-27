'use strict';
// =====================================================================================
//  LOS VEHÍCULOS SON DE TODOS: en la sala hay un solo jeep, un quad, una moto… Quien lo conduce manda dónde está y los
//  demás mueven el suyo con él. Lo que uno deja, otro lo coge donde esté; y si alguien conduce, otro se sube detrás o al lado.
//  c.who = quién de la sala lo lleva ahora · c.n = cuántas veces ha cambiado de manos (manda siempre el número más alto)
//  Lo que se manda: st.j (el que usas; [13] n, [14] lo llevo yo, [15] en su remolque), st.cs (los aparcados), st.pa (voy de pasajero)
// =====================================================================================
const SH = (() => {
  const live = P => !!(P && P.st && P.st.p && performance.now() - P.seen < 4500), nom = id => { const P = NET.peers[id]; return esc((P && P.st && P.st.n) || 'el otro'); };
  const X = V3(), SP = { p: V3(), q: new T.Quaternion() }, r2 = v => Math.round(v * 100) / 100;
  const mio = c => CAR === c && (inCar() || WK.ph === 'steal' || PL.on && PL.moto && PL.s === 'moor'), rumbo = j => { X.set(1, 0, 0).applyQuaternion(SP.q.set(j[3], j[4], j[5], j[6]).normalize()); return Math.atan2(X.z, X.x); };
  const van = (id, i) => Object.values(NET.peers).filter(P => live(P) && P.st.pa && P.st.pa[0] === id && P.st.pa[1] === i).map(P => P.st.pa[2] || 0), lleno = (id, i) => van(id, i).length >= (CARS[i].K.pl ?? 1);   // en los coches caben varios
  function a_pie(p) { [R.x, R.z] = p; R.y = groundH(...p); R.v = 0; Object.assign(WK, { sp: 0, look: null, press: true, camT: 9, pa: null, cr: 0, pu: 0, mix: 1 }); setPh('free'); }
  const bajada = c => { const C = CAR; CAR = c; const d = c.K.door, l = [[d[0], 1], [d[0], -1], [-c.K.l - 0.8, 0], [c.K.l + 0.8, 0]].map(([a, s]) => carPt(a, s * (d[1] + 0.05))).find(q => canWalk(...q)); CAR = C; return l || nearestSpot(c.x, c.z, canWalk, 1500) || [BASE.x, BASE.z + 7]; };

  // ---- cada fotograma, antes que nada: quién lleva cada uno y dónde están los aparcados
  function tick(dt) {
    CARS.forEach((c, i) => {
      if (c.apa && !c.pk) return;   // un hueco vacío (aparcados.js)
      let D = null, j = null; for (const id in NET.peers) { const P = NET.peers[id], q = live(P) && P.st.j; if (!q || q[11] !== i || !q[14]) continue; if (!D || q[13] > j[13] || q[13] === j[13] && id < D) { D = id; j = q; } }
      if (D && mio(c)) { if (j[13] > (c.n || 0) || j[13] === (c.n || 0) && D < NET.id) pierde(c, i, D, j); else D = null; }   // los dos a la vez: se lo queda uno y el otro sube con él
      if (D) {
        c.who = D; c.used = false; c.n = j[13]; c.tgt = null; if (c.tra && c.onT) TR.coge(c); c.fol = j[10] > 0.5 && !!NET.peers[D].vis; if (c.K.ski) { c.onT = !!j[15]; c.fold = lerp(c.fold, j[12], clamp(dt * 6, 0, 1)); }
        if (!c.fol) hacia(c, j[0], j[2], rumbo(j), clamp(dt * 7, 0, 1)); c.v = j[8]; c.st = j[7]; c.vh = c.h; return;
      }
      if (c.who) { const s = c.who; c.who = null; c.fol = false; c.v = 0; c.gas = 0; c.vh = c.h; c.lean = c.pit = 0; if (c.K.ski && !c.onT && !live(NET.peers[s]) && groundH(c.x, c.z) < -1.2 && !(WK.ph === 'pass' && CAR === c)) motoHome([c]); }
      if (mio(c) || c.pol || c.npc || WK.ph === 'pass' && CAR === c) { c.tgt = null; return; }
      let b = null; for (const id in NET.peers) { const P = NET.peers[id]; if (!live(P)) continue; const q = P.st.j, L = P.st.cs ? P.st.cs.filter(e => e[0] === i) : []; if (q && q[11] === i && !q[14]) L.push([i, q[13], 1, q[0], q[2], rumbo(q), q[15]]); for (const e of L) if (!b || e[1] > b[1] || e[1] === b[1] && e[2] > b[2]) b = e; }
      if (b && (b[1] > (c.n || 0) || b[1] === c.n && b[2] && !c.used)) { if (b[1] > (c.n || 0)) c.used = false; c.n = b[1]; c.tgt = b; if (c.K.ski) { c.onT = !!b[6]; if (c.onT) c.fold = 1; } else if (c.tra) { c.onT = !!b[6]; if (c.onT) c.tgt = null; } }
      if (c.tgt && hacia(c, c.tgt[3], c.tgt[4], c.tgt[5], clamp(dt * 6, 0, 1))) c.tgt = null;
    });
    if (LOAD.on && WK.gear && CAR.K !== JEEP.K) { WK.gear.x = WK.gear.bx = JEEP.x; WK.gear.z = WK.gear.bz = JEEP.z; }   // tu material va en la baca, lo lleve quien lo lleve
  }
  function hacia(c, x, z, h, k) { const d = Math.hypot(x - c.x, z - c.z); if (d > 12) k = 1; c.x = lerp(c.x, x, k); c.z = lerp(c.z, z, k); c.h += angDiff(c.h, h) * k; c.vh = c.h; return d < 0.02 && Math.abs(angDiff(c.h, h)) < 0.01; }
  function pierde(c, i, D, j) {
    c.used = false; c.seat = 0; c.v = 0; if (WK.ph === 'geton' || WK.ph === 'steal') { setPh('free'); WK.press = true; } else if (j[10] > 0.5 && c.m.sled && !tumbado(D) && sledHost(D)) { beginSled(D); return; } else if (j[10] > 0.5 && !lleno(D, i)) { empieza({ id: D, i }); return; } else a_pie(bajada(c)); say(nom(D).toUpperCase() + ' SE HA ADELANTADO<small>acércate y súbete con él</small>', 'info', 2.4);
  }
  // el de otro, pegado a quien lo conduce (lo llama updatePeers con el cuerpo ya en su sitio)
  function sigue(P, V, dt) {
    const j = P.st.j, c = j && CARS[j[11]]; V.jeep = null; if (!c || c.who !== P.id) return; V.jeep = c.m; if (!c.fol) return;
    c.q.copy(V.inn.quaternion); X.set(...c.K.seat).applyQuaternion(c.q); c.x = P.pos.x - X.x; c.y = P.pos.y - X.y; c.z = P.pos.z - X.z; X.set(1, 0, 0).applyQuaternion(c.q); c.h = c.vh = Math.atan2(X.z, X.x); c.ly = c.y; c.spin += j[8] * dt / c.K.r; c.bag = j[9] && !P.st.no ? P.st.m : '';
  }
  function pinta(c) { const m = c.m; m.g.position.set(c.x, c.y, c.z); m.g.quaternion.copy(c.q); dressJeep(m, c.st, c.spin, c.bag || (LOAD.on ? GAME.mode : '')); m.g.updateMatrixWorld(true); if (m.sled) dressSled(m, c.fold); }

  // ---- de pasajero
  function cerca() {
    for (let i = 0; i < CARS.length; i++) { const c = CARS[i], P = c.who && NET.peers[c.who], j = P && live(P) && P.st.j; if (!j || j[10] < 0.95 || Math.abs(j[8]) > 1.6 || Math.hypot(R.x - c.x, R.z - c.z) > (c.K.ski ? 4.5 : c.K.l + 1.6) || lleno(c.who, i) || c.m.sled && !tumbado(c.who)) continue; return { id: c.who, i }; } return null;
  }
  const tumbado = id => Object.values(NET.peers).some(P => live(P) && P.st.sl === id);   // en las de rescate, el de detrás va siempre tumbado en la camilla
  const letrero = o => (CARS[o.i].K.ski && !CARS[o.i].K.zod ? 'MONTAR CON ' : 'SUBIR CON ') + String((NET.peers[o.id].st || {}).n || 'el otro').toUpperCase().slice(0, 10);
  function empieza(o) { const c = CAR = CARS[o.i], oc = van(o.id, o.i); o.k = [0, 1, 2].find(k => !oc.includes(k)) || 0; WK.pa = o; WK.sf = [R.x, R.y, R.z]; WK.press = true; WK.camT = 9; WK.near = WK.car = false; WK.item = WK.ns = WK.ps = null; WK.sp = WK.cr = 0; if (c.K.cap && WK.gear && !LOAD.on && Math.hypot(WK.gear.x - c.x, WK.gear.z - c.z) < 12) loadGear(); setPh('pass'); sfxThump(70, 0.3, 0.2); say('VAS CON ' + nom(o.id).toUpperCase() + '<small>si se baja, lo llevas tú</small>', 'clean', 2.6); }
  // ibas en la camilla y se ha ido quien conducía: subes tú a la moto
  function hereda(i) { const c = CARS[i]; if (!c || !c.K.ski || c.who || c.onT || c.npc || groundH(c.x, c.z) > -0.3) return false; CAR = c; WK.sled = null; coge(); return true; }
  function suelta(txt) { const c = CAR, p = bajada(c); a_pie(p); if (LOAD.on && c.K.cap) unloadGear(); say(txt || 'A PIE', 'info', 1.6); }
  function coge() {   // el que conducía se ha bajado: pasas a su sitio
    const c = CAR; c.n = (c.n || 0) + 1; Object.assign(c, { used: true, seat: 1, v: 0, vh: c.h, off: false, hb: 0, gas: 0, fol: false, tgt: null, p0: bajada(c), lean: 0 }); if (c.K.ski) { MOTO = c; c.vy = 0; PL.keep = false; } if (c.pol) polToma(c); WK.pa = null; WK.press = true; setPh('drive'); say('AHORA LO LLEVAS TÚ<small>derecha: pulsa para acelerar</small>', 'clean', 2.6);
  }
  function paso(dt) {
    WK.t += dt; WK.near = WK.car = false; WK.item = null; Object.assign(R, { turn: 0, yr: 0, kiteIn: 0, foil: 0, yaw: Math.PI / 2 }); RIDER.state = 'walk'; RIDER.edge = 0; RIDER.vel.set(0, 0, 0); const c = CAR, k = IN.kb, P = NET.peers[WK.pa.id];
    if (!c.who) { WK.lost = (WK.lost || 0) + dt; if (P && P.st && P.st.pc && P.st.pc[2].some(q => q[3] === 5)) suelta('OS HAN PILLADO<small>la policía se queda el ' + c.K.n.toLowerCase() + '</small>'); else if (WK.lost > 0.25) coge(); return; }
    WK.lost = 0; WK.pa.id = c.who; R.v = Math.abs(c.v); R.x = c.x; R.z = c.z; R.y = c.y; R.h = c.h;
    const cx = IN.R.x + (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0); WK.cy += cx * 2.4 * dt; WK.cp = clamp(lerp(WK.cp, 0.22, dt * 0.6) - IN.R.y * 1.4 * dt, -0.02, 1.1); WK.camT = Math.abs(cx) > 0.05 ? 0 : WK.camT + dt; if (WK.camT > 1.2) WK.cy += angDiff(WK.cy, c.h) * clamp(dt * Math.min(1, WK.camT - 1.2) * 2, 0, 1);
    const act = IN.btn.jump || IN.btn.exit || k.Enter; if (act && !WK.press && WK.t > 0.8) { if (c.K.ski ? groundH(c.x, c.z) < -1.6 && !pantalanJunto(c) : Math.abs(c.v) > 4) say(c.K.ski ? 'AQUÍ CUBRE<small>espera a estar cerca de la arena</small>' : 'VAIS MUY RÁPIDO<small>espera a que frene</small>', 'info', 2); else { suelta(); return; } } WK.press = act; RIDER.pos.set(R.x, 0, R.z);
  }
  function asiento(c, k = 0) { const s = c.K.seat; SP.p.set(...(c.K.plazas ? c.K.plazas[k] || c.K.plazas[0] : k && c.K.pl ? [s[0] - 0.7, s[1] + 0.04, k === 1 ? s[2] : -s[2]] : c.K.bike ? [s[0] - (c.K.pie ? 0.26 : 0.34), s[1] + (c.K.pie ? 0 : 0.05), 0] : c.K.ski ? [s[0] - 0.46, s[1] + 0.05, 0] : c.K.quad ? [s[0] - 0.4, s[1] + 0.06, 0] : [s[0], s[1], -s[2]])).applyQuaternion(c.m.g.quaternion).add(c.m.g.position); SP.q.copy(c.m.g.quaternion); return SP; }
  function postura(i, t) {
    const c = CARS[i], C = CAR;
    if (!c) return;
    if (c.K.quad && c.K.quad.va) {
      c.K.quad.va(0, t);
      return;
    }
    CAR = c; poseSeat(0, t, c.K.quad); CAR = C; const b = 0.01 * Math.sin(t * 7);
    if (c.K.quad) { for (const [A, E, S, s] of [[J.aF, J.eF, J.sF, 1], [J.aB, J.eB, J.sB, -1]]) { A.set(s * 0.17, (c.K.bike ? J.ch.y - 0.22 : 1.13) + b, 0.3); E.lerpVectors(S, A, 0.5); E.x += s * 0.14; E.y -= 0.05; } J.gF = J.gB = 0.8; }   // agarrado a quien conduce
    else { J.aF.set(0.16, 0.66 + b, 0.34); J.aB.set(-0.16, 0.66 + b, 0.34); J.eF.set(0.3, 0.8, 0.08); J.eB.set(-0.3, 0.8, 0.08); J.gF = J.gB = 0.3; }
  }
  function coloca(t) {   // cuando los vehículos ya se han movido
    for (const id in NET.peers) { const P = NET.peers[id], V = P.vis, a = P.st && P.st.pa; if (!V || !a || !CARS[a[1]]) continue; const s = asiento(CARS[a[1]], a[2]); P.pos.copy(s.p); P.q.copy(s.q); V.inn.position.copy(s.p); V.inn.quaternion.copy(s.q); V.inn.updateMatrixWorld(true); V.label.position.set(s.p.x, s.p.y + 2.3, s.p.z); }
    KAY.coloca(); if (WK.ph === 'pass') yo(t);
  }
  function yo(t) {
    const s = asiento(CAR, WK.pa && WK.pa.k), k = ease(WK.t / 0.8); if (k < 1) s.p.lerp(X.set(...WK.sf), 1 - k); riderRoot.position.copy(s.p); riderRoot.quaternion.copy(s.q); inner.position.y = -0.9; trick.rotation.set(0, 0, 0); body.rotation.y = Math.PI / 2; riderRoot.updateMatrixWorld(true);
    postura(CARS.indexOf(CAR), t); placeGear(0.016); if (HUMAN) poseHuman(HUMAN, J);
  }
  // ---- lo que se manda
  let ns = 0;
  const j = () => [CAR.n || 0, mio(CAR) && WK.ph !== 'steal' ? 1 : 0, CAR.onT ? 1 : 0];
  function manda(st) { if (WK.ph === 'pass' && WK.pa) st.pa = [WK.pa.id, WK.pa.i, WK.pa.k || 0]; { const g = window.__RCG && RCG.net(); if (g) st.rg = g; if (ns++ % 6 && !g) return; } const L = CARS.map((c, i) => c.n && !c.pol && !c.who && !c.npc && !mio(c) && (!c.apa || c.pk && c.used) ? [i, c.n, c.used ? 1 : 0, r2(c.x), r2(c.z), Math.round(c.h * 1000) / 1000, c.onT ? 1 : 0] : null).filter(Boolean); if (L.length) st.cs = L; }
  const solo = (x, z, d) => !Object.values(NET.peers).some(P => live(P) && Math.hypot(P.st.x - x, P.st.z - z) < d);
  return { tick, sigue, pinta, cerca, letrero, empieza, paso, hereda, coloca, yo, postura, j, manda, live, nom, solo };
})();
window.__SH = SH;
ACT.pass = {   // la ficha de ir de pasajero (actividades.js): cámara y altura, las de conducir
  paso: SH.paso, pon(t) { wkLast = t; SH.yo(t); }, cam: () => ACT.drive.cam(), ojos: () => ACT.drive.ojos(), camAgua: () => CAR.K.ski,
  mando: '', bajar: 'BAJAR', pasajero: true, musica: () => CAR.K.ski ? 'moto' : CAR.pol ? 'poli' : 'coche',
  marcador() { kmh(R.v); marca('DE PASAJERO · ' + CAR.K.n); },
};
