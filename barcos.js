'use strict';
// =====================================================================================
//  LOS BARCOS CON SU GENTE, NADAR Y PASAR DE UNO A OTRO
//  · BOTB: la ruta de la barca de wake y de la de pesca cuando no las lleva nadie. Va con la hora, así que todos las ven en el mismo sitio
//  · NAD: nadar (WK.ph === 'nado'): te bajas de la moto o de un barco en el agua, nadas y te vuelves a subir donde quieras
//  · ABO: desde dónde se puede subir a un barco: a pie, nadando, con la moto, navegando o desde otro barco
// =====================================================================================
const BOTB = (() => {
  // una ruta hecha de tramos: { p: puntos, d: 1 avante / -1 atrás, v: marcha, a: lo que acelera } y paradas { stop: segundos, k: nombre }
  function ruta(legs) {
    const Q = [], M = {}; let T0 = 0, last = null;
    for (const L of legs) {
      if (L.stop) { M[L.k] = [T0, T0 + L.stop]; T0 += L.stop; Q.push([T0, last[1], last[2], last[3], 0]); last = Q[Q.length - 1]; continue; }
      const P = L.p, A = [], d = L.d || 1, f = (u, v) => Math.sqrt(Math.hypot(u[0] - v[0], u[1] - v[1])) || 1e-3;
      for (let i = 0; i < P.length - 1; i++) {   // un punto por metro, en una curva que pasa por todos
        const b = P[i], c = P[i + 1], a = P[i - 1] || [2 * b[0] - c[0], 2 * b[1] - c[1]], e = P[i + 2] || [2 * c[0] - b[0], 2 * c[1] - b[1]], t0 = 0, t1 = f(a, b), t2 = t1 + f(b, c), t3 = t2 + f(c, e), n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]));
        for (let k = 0; k < n; k++) { const t = t1 + (t2 - t1) * k / n, l = (p, q, x, y) => [(p[0] * (y - t) + q[0] * (t - x)) / (y - x), (p[1] * (y - t) + q[1] * (t - x)) / (y - x)], A1 = l(a, b, t0, t1), A2 = l(b, c, t1, t2), A3 = l(c, e, t2, t3); A.push(l(l(A1, A2, t0, t2), l(A2, A3, t1, t3), t1, t2)); }
      }
      A.push(P[P.length - 1]); const D = A.map((p, i) => i ? Math.hypot(p[0] - A[i - 1][0], p[1] - A[i - 1][1]) : 0), V = A.map(p => typeof L.v === 'function' ? L.v(p[0], p[1]) : L.v), ac = L.a || 0.5; V[0] = V[A.length - 1] = 0.15;
      for (let i = 1; i < A.length; i++) V[i] = Math.min(V[i], Math.sqrt(V[i - 1] ** 2 + 2 * ac * D[i])); for (let i = A.length - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * ac * D[i + 1]));
      const hd = i => { const a = A[Math.max(0, i - 2)], b = A[Math.min(A.length - 1, i + 2)]; return Math.atan2(b[0] - a[0], b[1] - a[1]) + (d < 0 ? Math.PI : 0); };
      if (last) { const g = angDiff(last[3], hd(0)), n = Math.ceil(Math.abs(g) / 0.1), h0 = last[3]; if (n > 1) for (let i = 1; i <= n; i++) { T0 += 0.1 / 0.3; const u = i / n; Q.push([T0, last[1], last[2], h0 + g * u * u * (3 - 2 * u), 0]); } }   // gira sobre sí misma, despacio
      if (L.k) M[L.k] = [T0, T0]; A.forEach((p, i) => { if (i) T0 += D[i] / ((V[i] + V[i - 1]) / 2); Q.push([T0, p[0], p[1], hd(i), V[i] * d]); }); if (L.k) M[L.k][1] = T0; last = Q[Q.length - 1];
    }
    return { Q, M, TT: T0 };
  }
  function at(R_, t, o) { const Q = R_.Q; t = clamp(t, 0, R_.TT); let a = 0, b = Q.length - 1; while (b - a > 1) { const m = (a + b) >> 1; Q[m][0] <= t ? a = m : b = m; } const p = Q[a], q = Q[b], u = clamp((t - p[0]) / Math.max(1e-3, q[0] - p[0]), 0, 1); o.x = lerp(p[1], q[1], u); o.z = lerp(p[2], q[2], u); o.h = p[3] + angDiff(p[3], q[3]) * u; o.v = lerp(p[4], q[4], u); return o; }
  const O1 = {};
  // dónde toca estar: per, cada cuánto sale; off, en qué momento. tt: segundos desde que suelta amarras
  function lugar(R_, tt, o) { o.tt = tt; o.moor = tt <= 0 || tt >= R_.TT; at(R_, o.moor ? 0 : tt, o); if (o.moor) { o.v = o.steer = 0; return o; } at(R_, tt + 0.9, O1); o.steer = clamp(angDiff(o.h, O1.h) * 1.5, -1, 1); return o; }
  const ahora = (R_, div, off, o) => { if (!window.__KET) return lugar(R_, 0, o); const per = KET.PER / div; return lugar(R_, (Date.now() / 1000 % KET.PER + off) % per, o); };
  const pto = (B, d, l = 0) => [B.x + Math.sin(B.h) * d + Math.cos(B.h) * l, B.z + Math.cos(B.h) * d - Math.sin(B.h) * l], puerto = (x, z) => marAt(x, z) > 0 || x < -375 && x > -650 && z > -262;
  const FUERA = [[-585.5, -186], [-584.5, -196], [-575, -203], [-556, -207], [-500, -210], [-440, -213], [-375, -215]], DENTRO = [[-360, -221], [-440, -218], [-500, -215], [-552, -211], [-578, -205], [-588.5, -194], [-588, -182]];
  const nom = n => { const L = ['nico', 'leo', 'kai', ...Object.keys(RIDERS)].filter((k, i, A) => RIDERS[k] && k !== RIDER_NAME && A.indexOf(k) === i); return L.length ? L[n % L.length] : 'kai'; };   // un personaje que no sea el tuyo
  return { ruta, at, lugar, ahora, pto, puerto, FUERA, DENTRO, nom };
})();

// =====================================================================================
//  CRUCE: los barcos que van solos se apartan al cruzarse, para que no pase uno por dentro de otro. Cada uno sale de dónde toca estar por la hora, así
//  que todos los jugadores ven lo mismo. Si a uno lo lleva alguien (suelto), no se mueve él: se aparta el que va solo
//  pon(quién, media manga, medio largo, o => su sitio por la hora, () => su sitio de verdad si no va por la hora) · aplica(quién, o): lo corre a un lado
// =====================================================================================
const CRUCE = (() => {
  const L = [], ID = {};
  let t0 = -1;
  function pon(id, r, l, base, suelto) { L.push(ID[id] = { id, r, l, base, suelto, o: {}, q: 0, a: 0, va: 0 }); }
  function cabe(b, a) {   // a: metros hacia babor. ¿Queda agua a ese lado?
    const m = a + Math.sign(a) * (b.r + 0.5), x = b.o.x + Math.cos(b.o.h) * m, z = b.o.z - Math.sin(b.o.h) * m, k = marAt(x, z);
    return k ? k === 1 : groundH(x, z) < -0.8;
  }
  function par(a, b, mismo) {   // cuánto se aparta cada uno de esta pareja
    const dx = b.o.x - a.o.x, dz = b.o.z - a.o.z, d = Math.hypot(dx, dz), sa = Math.sin(a.o.h), ca = Math.cos(a.o.h), sb = Math.sin(b.o.h), cb = Math.cos(b.o.h);
    const cierra = Math.hypot(sa * a.o.v - sb * b.o.v, ca * a.o.v - cb * b.o.v), cerca = a.l + b.l + 2.5, f = 1 - smooth(cerca, cerca + 6 + cierra * 3.5, d);
    if (f <= 0) return;
    let la = dx * ca - dz * sa, lb = -dx * cb + dz * sb;
    if (Math.abs(la) < 0.3 && Math.abs(lb) < 0.3 && sa * sb + ca * cb > 0) [la, lb] = [0.3, -0.3];   // en fila: uno a cada lado
    const falta = v => Math.max(0, a.r + b.r + 1.1 - Math.abs(v)) * f, ma = la >= 0 ? -1 : 1, mb = lb >= 0 ? -1 : 1;
    let ka = a.fijo ? 0 : b.fijo ? 1 : 0.5, kb = b.fijo ? 0 : a.fijo ? 1 : 0.5;
    if (ka && !cabe(a, ma * falta(la) * ka)) { kb = kb ? 1 : 0; ka = 0; }
    if (kb && !cabe(b, mb * falta(lb) * kb)) { ka = ka ? 1 : 0; kb = 0; }
    a.q += ma * falta(la) * ka; b.q += mb * falta(lb) * kb;
  }
  function cuenta() {
    if (GAME.t === t0) return;
    const dt = clamp(GAME.t - t0, 0, 0.5); t0 = GAME.t;
    for (const b of L) { const s = b.suelto && b.suelto(); b.fijo = !!s; b.q = 0; if (s) Object.assign(b.o, { x: s.x, z: s.z, h: s.h, v: s.v || 0, moor: s.moor }); else b.base(b.o); }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j]; if (a.o.moor || b.o.moor || a.fijo && b.fijo || a.id[0] === 'B' && b.id[0] === 'B') continue;   // las dos de buceo ya salen y vuelven por turno
      par(a, b);
    }
    for (const b of L) { const v = b.a; b.a = b.o.moor || b.fijo ? 0 : lerp(b.a, clamp(b.q, -4, 4), amort(dt, 1.6)); b.va = dt > 0 ? lerp(b.va, (b.a - v) / dt, amort(dt, 4)) : 0; }
  }
  function aplica(id, o) {
    cuenta(); const b = ID[id]; if (o.moor || !b || Math.abs(b.a) < 0.005) return o;
    o.x += Math.cos(o.h) * b.a; o.z -= Math.sin(o.h) * b.a; if (o.v > 0.4) o.h += clamp(Math.atan2(b.va, Math.max(1.5, o.v)), -0.35, 0.35); return o;
  }
  return { pon, aplica, cuenta, L, ID };
})();

// =====================================================================================
//  CANCELAR: mientras vas andando a subirte a algo, el botón pone CANCELAR (o mueves el círculo izquierdo)
// =====================================================================================
const ANU = () => R.state === 'walk' && (WK.ph === 'geton' || WK.ph === 'go' || WK.ph === 'push' && WK.t > 0.5);
function fija(c) { WK.dst = c ? { c, x: c.x, z: c.z } : null; WK.ml = false; }
function anula() {   // true si se ha cancelado
  if (!ANU()) return false; const k = IN.kb, b = !!(IN.btn.exit || k.Enter), hit = b && !WK.pe && WK.t > 0.25, m = Math.hypot(IN.L.x, IN.L.y) + (k.KeyW || k.KeyS || k.KeyA || k.KeyD || k.ArrowUp || k.ArrowDown || k.ArrowLeft || k.ArrowRight ? 1 : 0); WK.pe = b; if (m < 0.25) WK.ml = true;
  const D = WK.ph === 'geton' ? WK.dst : null; let txt = hit || WK.ml && m > 0.6 && WK.ph !== 'push' ? 'CANCELADO' : '';
  if (D) { if (CAR !== D.c) CAR = D.c; if (D.c.K.ski) MOTO = D.c; if (D.c.who || Math.hypot(D.c.x - D.x, D.c.z - D.z) > 1.6 || Math.hypot(R.x - D.c.x, R.z - D.c.z) > D.c.K.l + 4.5) txt = 'SE HA IDO<small>acércate y vuelve a intentarlo</small>'; }
  if (txt && WK.ph === 'go' && SALIDA.hay()) { SALIDA.cancela(); return true; }   // a por el material: lo deja como estaba
  if (!txt) return false; Object.assign(WK, { dst: null, press: true, pe: true, pu: 0, sp: 0, cr: 0, arr: false, camT: 9, stuck: 0 }); PL.keep = false; setPh('free'); say(txt, 'info', 1.4); return true;
}

// =====================================================================================
//  NADAR
// =====================================================================================
const NAD = (() => {
  const on = () => WK.ph === 'nado' && R.state === 'walk', S = { th: 0.5, moto: null, pie: null, lab: '', bra: 0, clava: false };
  const azarN = r => (Math.random() * 2 - 1) * r, pis = (x, z) => COMPLEJO.piscina(x, z), nivel = (x, z) => pis(x, z) ? COMPLEJO.NIV : surfaceH(x, z, GAME.t);
  function agua(x, z) { if (pis(x, z)) return true; const m = marAt(x, z); if (m ? m !== 1 : groundC(x, z) !== G_.SEA || groundH(x, z) > -0.3) return false; const s = solidAt(x, z, 'moto'); return !s || s === 'playa'; }
  function entra(x, z, h, txt, chof = 0.7) {   // al agua, en el sitio con agua más cercano
    let p = agua(x, z) ? [x, z] : null; for (let r = 0.8; r < 9 && !p; r += 0.8) for (let k = 0; k < 16 && !p; k++) { const u = x + Math.cos(k / 16 * TAU) * r, v = z + Math.sin(k / 16 * TAU) * r; if (agua(u, v)) p = [u, v]; } if (!p) return false;
    Object.assign(R, { state: 'walk', x: p[0], z: p[1], v: 0, h, air: null, vy: 0, yaw: Math.PI / 2 }); S.clava = false; R.y = nivel(p[0], p[1]) - 1.3; Object.assign(WK, { mix: 1, sp: 0, cr: 0, carry: 0, right: 0, pu: 0, near: false, car: false, item: null, ns: null, ps: null, col: null, press: true, pe: true, camT: 9, look: chof ? null : WK.look, cp: 0.24, stuck: 0 }); if (chof) WK.cy = h; body.visible = true; S.th = 0.5; S.moto = S.pie = null; S.lab = ''; setPh('nado');
    if (chof) {   // salta de cabeza desde donde estaba
      R.y = nivel(p[0], p[1]) + 0.45;
      clava(h, { f: 1, th: 0.6, vy: 2.5, sp: 2.1, hondo: pis(...p) ? 0.75 : 1.4 });
    }
    if (txt !== '') say(txt || 'AL AGUA<small>círculo izquierdo para nadar · acércate a la moto o a un barco y súbete</small>', 'info', 2.8); return true;
  }
  function clava(h, o) {   // de cabeza al agua, desde donde está; o son los datos del salto (nado.js)
    S.moto = S.pie = null;
    S.lab = '';
    S.clava = true;
    Object.assign(WK, { mix: 1, sp: 0, cr: 0, near: false, car: false, item: null, ns: null, ps: null, col: null, press: true, pe: true, camT: 9 });
    setPh('nado');
    NADO.salta(h, nivel, { cabe: agua, ...o });
  }
  function vuela(dt) {
    WK.t += dt;
    WK.pe = true;
    Object.assign(R, { turn: 0, yr: 0, v: 0 });
    RIDER.pos.set(R.x, 0, R.z);
    RIDER.vel.set(0, 0, 0);
    RIDER.state = 'walk';
    WK.cy += angDiff(WK.cy, R.h) * clamp(dt * 1.6, 0, 1);
    WK.cp = lerp(WK.cp, 0.3, clamp(dt * 2, 0, 1));
    const q = NADO.paso(dt);
    S.th = NADO.C.th;
    if (q === 'fin') {
      S.clava = false;
      S.bra = NADO.C.br || 0;
      WK.sp = 1.3;
    }
  }
  function step(dt) {
    if (S.clava) return vuela(dt);
    WK.t += dt; const k = IN.kb, ix = clamp(IN.L.x + (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), -1, 1), iy = clamp(IN.L.y + (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), -1, 1), m = Math.min(1, Math.hypot(ix, iy)), cx = IN.R.x + (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0), cy = IN.R.y;
    Object.assign(R, { turn: 0, yr: 0, kiteIn: 0, surge: 0, foil: 0, v: 0 }); R.power = lerp(R.power, 0.35, clamp(dt * 2, 0, 1)); RIDER.pos.set(R.x, 0, R.z); RIDER.vel.set(0, 0, 0); RIDER.edge = 0; RIDER.state = 'walk';
    WK.cy += cx * 2.4 * dt; WK.cp = clamp(WK.cp - cy * 1.4 * dt, 0.02, 1.1); WK.camT = Math.abs(cx) + Math.abs(cy) > 0.05 ? 0 : WK.camT + dt;
    let want = 0, dir = R.h; if (m > 0.12) { dir = WK.cy + Math.atan2(ix, iy); want = (k.ShiftLeft || k.ShiftRight || IN.btn.jump ? 2.9 : 1.9) * m; if (WK.camT > 1.2) WK.cy += angDiff(WK.cy, dir) * clamp(dt * 0.9, 0, 1) * (Math.abs(angDiff(WK.cy, dir)) < 2.2 ? smooth(0.22, 0.6, Math.abs(ix)) : 0); }
    R.h += clamp(angDiff(R.h, dir), -3.4 * dt, 3.4 * dt); WK.sp = lerp(WK.sp, want, clamp(dt * 2.4, 0, 1)); if (WK.sp < 0.03) WK.sp = 0;
    if (WK.sp) { const d = WK.sp * dt, a0 = m > 0.12 ? dir : R.h, dentro = agua(R.x, R.z); let ok = false; for (const q of [0, 0.5, -0.5, 1, -1, 1.45, -1.45]) { const a = R.h + angDiff(R.h, a0) * 0.5 + q, x = R.x + Math.cos(a) * d, z = R.z + Math.sin(a) * d; if (agua(x, z) && (!pis(x, z) || COMPLEJO.cabe(x, z, R.h)) || !dentro || !pis(R.x, R.z) && !marAt(x, z) && groundH(x, z) > -0.8 && groundH(x, z) < 1 && canWalk(x, z)) { R.x = x; R.z = z; ok = true; break; } } if (!ok) WK.sp *= Math.exp(-10 * dt); }
    S.bra += dt * (0.3 + 0.22 * WK.sp); const sy = nivel(R.x, R.z), mv = smooth(0.25, 1.1, WK.sp); S.th = lerp(S.th, lerp(0.32, 1.45, mv), clamp(dt * 3.5, 0, 1)); R.y = lerp(R.y, sy - lerp(1.42, 1, smooth(0.32, 1.5, S.th)) + 0.03 * Math.sin(GAME.t * 2.2) * (1 - mv), clamp(dt * 8, 0, 1));
    if (Math.random() < dt * 16 * mv) { const s = Math.random() < 0.5 ? 1 : -1; emit(R.x + Math.cos(R.h) * 0.5 - Math.sin(R.h) * 0.35 * s, sy + 0.1, R.z + Math.sin(R.h) * 0.5 + Math.cos(R.h) * 0.35 * s, Math.cos(R.h) * 0.4, 0.8 + Math.random(), Math.sin(R.h) * 0.4, 0.16, 0.5); } if (Math.random() < dt * 22 * mv) emit(R.x - Math.cos(R.h) * 0.95 + azarN(0.15), sy + 0.06, R.z - Math.sin(R.h) * 0.95 + azarN(0.15), -Math.cos(R.h) * 0.5, 0.7 + Math.random() * 0.8, -Math.sin(R.h) * 0.5, 0.13, 0.4);   // los pies
    if (Math.random() < dt * 2.4 * mv) sfxBurst(0.2, 1600, 400, 0.05);
    if (!pis(R.x, R.z) && !marAt(R.x, R.z) && groundH(R.x, R.z) > -0.55 && groundH(R.x, R.z) < 1 && canWalk(R.x, R.z)) { R.y = groundH(R.x, R.z); WK.pe = WK.press = true; setPh('free'); return; }   // hace pie: anda
    // a qué se puede subir: una moto que flote cerca o un pantalán
    S.moto = CARS.filter(c => c.K.ski && !c.who && !c.npc && !c.onT && (groundH(c.x, c.z) < -0.7 || PLAT.en(c.x, c.z)) && Math.hypot(c.x - R.x, c.z - R.z) < 3.4).sort((a, b) => Math.hypot(a.x - R.x, a.z - R.z) - Math.hypot(b.x - R.x, b.z - R.z))[0] || null; S.pie = null;
    const en = pis(R.x, R.z); if (!S.moto && (en || marAt(R.x, R.z))) for (let r = 0.6; r < 2.6 && !S.pie; r += 0.4) for (let i = 0; i < 16; i++) { const x = R.x + Math.cos(i / 16 * TAU) * r, z = R.z + Math.sin(i / 16 * TAU) * r, q = marAt(x, z); if ((en ? !pis(x, z) : q === 2 || q === 3) && canWalk(x, z)) { S.pie = [x, z]; break; } }
    S.orilla = !S.moto && !S.pie && !en && window.__BRI ? BRINCO.orilla() : null;   // el canto de un muelle o una piedra
    S.kay = S.moto ? null : KAY.cerca(); S.ns = S.moto || S.kay ? null : nearSled(); S.ps = S.moto || S.kay || S.ns ? null : SH.cerca();
    S.lab = S.kay ? 'COGER EL KAYAK' : S.ns ? 'SUBIR A LA CAMILLA' : S.ps ? SH.letrero(S.ps) : S.moto ? S.moto.K.rampa ? 'COGER LA BARCA' : S.moto.K.zod ? 'COGER LA ZODIAC' : S.moto.K.nm ? 'COGER ' + S.moto.K.nm : 'SUBIR A LA MOTO' : S.pie ? 'SALIR DEL AGUA' : S.orilla ? S.orilla.q : window.__APN && APN.tabla() ? 'VOLVER A LA TABLA' : '';
    const b = !!(IN.btn.exit || k.Enter), hit = b && !WK.pe && WK.t > 0.3; WK.pe = b; if (!hit) return;
    if (S.kay) KAY.coge(S.kay); else if (S.ns) beginSled(S.ns); else if (S.ps) SH.empieza(S.ps); else if (S.moto) { const c = S.moto; CAR = MOTO = c; c.n = (c.n || 0) + 1; c.tgt = null; c.used = true; c.p0 = [R.x, R.z]; c.seat = 0; c.v = c.st = c.gas = 0; c.vh = c.h; PL.keep = true; WK.press = true; setPh('sit'); sfxSplash(0.3); }
    else if (S.pie) { [R.x, R.z] = S.pie; R.y = groundH(...S.pie); WK.sp = 0; WK.press = true; setPh('free'); sfxSplash(0.25); say('FUERA DEL AGUA', 'info', 1.2); } else if (S.orilla) { sfxSplash(0.25); BRINCO.trepa(S.orilla); } else if (window.__APN) APN.vuelve();
  }
  function place(t) {
    const dt = clamp(t - wkLast, 0, 0.05); wkLast = t; const up = 0.95, lift = S.clava ? 0 : 0.045 * Math.sin(S.th), k = smooth(0.4, 1.4, S.th); pqt.y.setFromAxisAngle(UP, -R.h).multiply(pqt.z.setFromAxisAngle(pqt.Z, -S.th)); riderRoot.position.set(R.x, R.y + up + lift, R.z).sub(pqt.v.set(0, up, 0).applyQuaternion(pqt.y)); riderRoot.quaternion.copy(pqt.y);
    inner.position.y = -0.9; trick.rotation.set(0, 0, 0); body.rotation.y = Math.PI / 2; bodyLie(body, 0); riderRoot.updateMatrixWorld(true);
    if (S.clava) { NADO.pose(HUMAN, t); placeGear(dt); if (HUMAN) poseHuman(HUMAN, J); return; }
    poseWalk(STILL, HUMAN, 'kite', t); for (const [A, E, S_, s, o] of [[J.aF, J.eF, J.sF, 1, 0], [J.aB, J.eB, J.sB, -1, 1.3]]) { const w = t * 2.6 + o; A.set(s * (0.52 + 0.12 * Math.sin(w)), 1.2 + 0.06 * Math.cos(w), 0.3 + 0.12 * Math.cos(w)); E.lerpVectors(S_, A, 0.5); E.y -= 0.07; } J.fF.z += 0.13 * Math.sin(t * 3.4); J.fB.z -= 0.13 * Math.sin(t * 3.4); J.gF = J.gB = 0.2;   // quieto: a flote, moviendo los brazos
    saveJ(); poseSwim(HUMAN, t, S.bra); mixJ(k * (1 - (WK.sl > 0 ? 1 : 0))); if (WK.sl > 0) { const u = WK.sl, q = u < 0.36 ? ease(u / 0.36) : 1 - ease((u - 0.36) / 0.64), F = WK.pz, A = F ? J.aF : J.aB, E = F ? J.eF : J.eB, s = F ? 1 : -1; A.lerp(pqt.v.set(s * 0.05, 1.5, 0.66), q); E.lerp(pqt.v.set(s * 0.18, 1.42, 0.34), q); } placeGear(dt); if (HUMAN) poseHuman(HUMAN, J);
  }
  return { on, S, agua, entra, clava, step, place };
})();

// =====================================================================================
//  DE UN SITIO A OTRO
// =====================================================================================
const ABO = {
  de(yo) {   // desde dónde te subirías ahora: 'pie', 'nado', 'moto', 'tabla', 'tw' (la barca de wake), 'pes' (la de pesca), 'ket' (el velero), 'buc' (la de buceo) o null
    if (!GAME.running || GAME.paused || BIG.on || PL.on) return null; const T_ = window.__TW, P = window.__PES, K = window.__KET;
    if (T_ && T_.on.v) return yo !== 'tw' && (T_.on.mode === 'pilot' || T_.on.mode === 'pass') ? 'tw' : null; if (P && P.on.v) return yo !== 'pes' && !P.on.fish ? 'pes' : null; if (K && K.on.v) return yo !== 'ket' ? 'ket' : null;
    if (window.__BUC && BUC.on.v) return yo !== 'buc' && BUC.on.m === 1 ? 'buc' : null; if (R.state === 'ride') return R.toShore ? null : 'tabla'; if (R.state !== 'walk') return null; return WK.ph === 'free' ? 'pie' : WK.ph === 'nado' ? 'nado' : onMoto() && CAR.K.ski ? 'moto' : null;
  },
  pos(d) { const q = d === 'tw' ? __TW.TRK : d === 'pes' ? __PES.S : d === 'ket' ? KET.S : d === 'buc' ? BUC.B[BUC.on.b] : R; return [q.x, q.z]; },
  deja(d) {   // deja lo que llevabas; la moto se queda flotando y la tabla, en la arena
    if (d === 'moto') { const c = MOTO; c.n = (c.n || 0) + 1; Object.assign(c, { used: true, seat: 0, v: 0, gas: 0, st: 0, lean: 0, pit: 0, tgt: null, off: false }); }
    else if (d === 'tabla') landAt(KET.DOCK[0], KET.DOCK[1]); else if (d === 'tw') __TW.leave(); else if (d === 'pes') __PES.leave(); else if (d === 'ket') KET.leave(); else if (d === 'buc') BUC.leave(); R.state = 'walk';
    return d === 'moto' ? ' · la moto se queda flotando' : d === 'tabla' ? ' · tu material te espera en la arena' : '';
  },
};
ACT.nado = {   // su ficha (actividades.js)
  paso: NAD.step, pon: NAD.place, ojos: () => Math.max(0.75, R.y + 1.9), camAgua: true, mando: 'NADAR', bajar: () => NAD.S.lab, accion: 'DEPRISA', musica: 'sup',
  marcador() { $('spd').innerHTML = 'NADANDO'; puntos(); marca(NAD.S.moto ? 'JUNTO A LA MOTO' : 'EN EL AGUA'); },
};
