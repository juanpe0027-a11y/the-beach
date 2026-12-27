'use strict';
// =====================================================================================
//  LOS KAYAKS (los pinta PIR, en velero.js): SE COGEN LOS QUE VAN REMANDO, NADANDO, Y LOS QUE ESPERAN EN LA ARENA, A PIE
//  El de la arena no tiene dueño (k.solo): te sientas, se desliza hasta el agua (S.bota) y, si te vas lejos, vuelve a su sitio.
//  Su dueño cae al agua. Cuando te alejas se lleva la moto de agua que hayas dejado flotando y la guarda en su sitio (recoge.js);
//  si no hay ninguna, nada hasta tierra. Al dejar el kayak se queda flotando, y si te vas lejos vuelve a su vuelta con su dueño.
//  k.o = kayak fuera de su vuelta: { x, z, a, f (pedalea la pala), on (va alguien), mio, de (de otro de la sala) }
// =====================================================================================
const KAY = (() => {
  const S = { k: null, on: false, v: 0, rem: 0, N: null }, r2 = v => Math.round(v * 100) / 100, A = new T.Quaternion().setFromAxisAngle(UP, -Math.PI / 2), P0 = V3();
  const live = P => !!(P && P.st && P.st.p && performance.now() - P.seen < 4500), idx = () => PIR.L.indexOf(S.k);
  const cerca = () => { let b = null, bd = 3.1; for (const k of PIR.L) { if (k.o && k.o.on || !k.g.visible) continue; const d = Math.hypot(k.x - R.x, k.z - R.z); if (d < bd) { bd = d; b = k; } } return b; };
  const di = (txt, s = 2.8) => { const N = S.N; if (N) psSay(N, txt, s); };

  // ---- su dueño, en el agua
  function tira(k) {
    if (!k.h) return; const h = k.h, inn = new T.Group(), b = new T.Group(); b.rotation.y = Math.PI / 2; inn.add(b); b.add(h.root); h.root.position.set(0, 0, 0); h.root.visible = true; scene.add(inn); k.h = null;
    const c = Math.cos(k.a), s = Math.sin(k.a), l = (R.x - k.x) * c - (R.z - k.z) * s > 0 ? -1 : 1;
    S.N = { k: 'bot', h, inn, de: k, x: k.x + c * 1.3 * l, z: k.z - s * 1.3 * l, a: Math.PI / 2 - k.a, sp: 0, th: 0.4, gait: 0, cr: 0, pu: 0, sk: 0, go: 0, pro: 0, sl: 0, nc: 0, lt: 0, t: 0, st: 'agua', pose: () => { } }; sfxSplash(0.5); di('¡Eh, mi kayak!');
  }
  function vuelve() {   // a su kayak
    const N = S.N; if (!N) return; scene.remove(N.inn); if (N.label) scene.remove(N.label); N.de.g.add(N.h.root); N.h.root.position.set(0, 0, -0.1); N.de.h = N.h; S.N = null;
  }
  const suMoto = N => CARS.filter(c => c.K.ski && c.used && !c.who && !c.npc && !c.onT && !(CAR === c && (inCar() || WK.ph === 'pass')) && groundH(c.x, c.z) < -0.7 && !(c.agua && PLAT.en(c.x, c.z)) && Math.hypot(c.x - N.x, c.z - N.z) < 60).sort((a, b) => Math.hypot(a.x - N.x, a.z - N.z) - Math.hypot(b.x - N.x, b.z - N.z))[0];
  function persona(dt, t) {
    const N = S.N; if (!N) return; N.t += dt; N.lt -= dt; const cam = Math.hypot(N.x - camera.position.x, N.z - camera.position.z), yo = Math.hypot(N.x - R.x, N.z - R.z);
    if (N.st === 'moto') { const q = RCG.L.find(q => q.f === N); if (q || N.oc && RCG.SEVA.includes(N)) return; if (N.mo && !N.mo.onT && groundH(N.mo.x, N.mo.z) < -0.7 && !(N.mo.agua && PLAT.en(N.mo.x, N.mo.z)) && cam < 170) { N.x = N.mo.x + 1.5; N.z = N.mo.z + 1; N.st = 'agua'; } else N.st = 'fin'; }
    if (N.st === 'fin') { N.inn.visible = false; if (N.label) N.label.visible = false; if (!S.k || S.k !== N.de) vuelve(); return; }
    if (N.st === 'agua') {
      if (yo > 12 && N.t > 3) { const c = suMoto(N); if (c) { if (N.mo !== c) { N.mo = c; di('¡Pues yo cojo tu moto!'); } if (svBracea(N, [c.x, c.z], dt, 3, 2.6) < 1.7) { N.ride = null; if (RCG.lleva(c, N)) { N.st = 'moto'; sfxSplash(0.2); return; } N.st = 'nada'; } } else N.st = 'nada'; }
      else { N.ride = nadaFig; N.sp = 0; psTurn(N, Math.atan2(R.z - N.z, R.x - N.x), dt); }
    } else if (N.st === 'nada') {
      if (!N.p) { N.p = nearestSpot(N.x, N.z, canWalk, 220, 2) || [N.x, shoreZ(N.x) + 6]; di('Me vuelvo nadando…'); } if (suMoto(N) && yo > 12 && !N.sin) { N.sin = 1; N.st = 'agua'; N.p = null; return; }
      if (svBracea(N, N.p, dt, 1.6, 2.2) < 0.6) { N.st = 'pie'; N.t = 0; }
    } else { N.ride = null; N.sp = 0; if (N.t > 12 && cam > 45) N.st = 'fin'; }
    if (cam > 230) { N.st = 'fin'; return; }
    N.inn.visible = true; if (N.ride) N.ride(N, dt, t); else { N.inn.rotation.set(0, 0, 0); psPose(N, dt, t); } if (N.label) { N.label.visible = N.lt > 0; const s = clamp(cam / 9, 0.75, 2.4); N.label.position.set(N.x, Math.max(0, groundH(N.x, N.z)) + (N.ride ? 1.2 : 2.1), N.z); N.label.scale.set(3.6 * s, 0.45 * s, 1); }
  }

  // ---- subir, remar y bajar
  function coge(k) {
    if (S.k && S.k !== k) suelta(); const nuevo = !k.o; S.bota = null; if (nuevo) { if (S.N) vuelve(); tira(k); k.o = { x: k.x, z: k.z, a: k.a, f: 0, mio: true }; }
    if (!libre(k.o.x, k.o.z)) alAgua(k);
    k.o.on = true; k.o.mio = true; delete k.o.de; k.o.n = Math.max(Date.now(), (k.o.n || 0) + 1); S.k = k; S.on = true; S.v = 0; S.rem = 0;
    R.h = Math.PI / 2 - k.a; Object.assign(R, { x: k.o.x, z: k.o.z, v: 0 }); Object.assign(WK, { sf: [R.x, R.y, R.z], sp: 0, press: true, pe: true, camT: 9, cy: R.h, cp: 0.24, mix: 1 }); setPh('kayak'); sfxSplash(0.35); say('EN EL KAYAK<small>círculo izquierdo: adelante remas, atrás frenas y a los lados giras</small>', 'clean', 3);
  }
  function alAgua(k) {   // de la arena al mar, deslizándose
    const o = k.o, p = nearestSpot(o.x, o.z, (x, z) => libre(x, z) && [0, 1, 2, 3].every(i => libre(x + 2 * Math.cos(i * 1.57), z + 2 * Math.sin(i * 1.57))), 90, 1);
    if (p) S.bota = { a: [o.x, o.z], b: p, t: 0, T: clamp(Math.hypot(p[0] - o.x, p[1] - o.z) / 4.5, 1.2, 5) };
  }
  function resbala(dt) {
    const o = S.k.o, B = S.bota, u = (B.t += dt / B.T) >= 1 ? 1 : B.t, e = u * u * (3 - 2 * u), h = Math.atan2(B.b[1] - B.a[1], B.b[0] - B.a[0]);
    o.x = lerp(B.a[0], B.b[0], e);
    o.z = lerp(B.a[1], B.b[1], e);
    R.h += angDiff(R.h, h) * clamp(dt * 4, 0, 1);
    WK.cy += angDiff(WK.cy, R.h) * clamp(dt * 3, 0, 1);
    if (groundH(o.x, o.z) < 0.05 && !B.s) {
      B.s = 1;
      sfxSplash(0.5);
    }
    if (u < 1) return;
    S.bota = null;
    S.v = 1.6;
  }
  function suelta() { const k = S.k; S.k = null; S.on = false; if (k) { k.o = null; k.ox = k.oz = 0; } }   // vuelve a su vuelta
  function baja() {
    const o = S.k.o; o.on = false; S.on = false; S.v = 0; WK.sp = 0; let p = null; for (let r = 1; r < 3.2 && !p; r += 0.4) for (let i = 0; i < 16; i++) { const x = o.x + Math.cos(i / 16 * TAU) * r, z = o.z + Math.sin(i / 16 * TAU) * r, m = marAt(x, z); if (canWalk(x, z) && (m ? m === 2 || m === 3 : groundH(x, z) > -0.6)) { p = [x, z]; break; } }
    if (p) { [R.x, R.z] = p; R.y = groundH(...p); WK.press = WK.pe = true; WK.look = null; setPh('free'); say('A PIE<small>el kayak se queda ahí</small>', 'info', 1.8); }
    else if (!NAD.entra(o.x + Math.cos(o.a) * 1.3, o.z - Math.sin(o.a) * 1.3, R.h, 'AL AGUA<small>el kayak se queda flotando · acércate y vuelve a subirte</small>', 0.4)) { WK.look = null; [R.x, R.z] = nearestSpot(o.x, o.z, canWalk, 1500) || [BASE.x, BASE.z + 7]; R.y = groundH(R.x, R.z); setPh('free'); }
  }
  const libre = (x, z) => { const m = marAt(x, z); if (m ? m !== 1 : groundH(x, z) > -0.22) return false; const s = solidAt(x, z, 'moto'); return !s || s === 'playa'; };
  function step(dt) {
    WK.t += dt; const o = S.k && S.k.o; if (!o) { S.on = false; NAD.entra(R.x, R.z, R.h); return; } const k = IN.kb, ix = clamp(IN.L.x + (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), -1, 1), iy = clamp(IN.L.y + (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), -1, 1), cx = IN.R.x + (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0), pr = IN.btn.jump || k.ShiftLeft || k.ShiftRight;
    if (S.bota) resbala(dt);
    Object.assign(R, { turn: 0, yr: 0, kiteIn: 0, surge: 0, foil: 0, yaw: Math.PI / 2 }); R.power = lerp(R.power, 0.35, clamp(dt * 2, 0, 1)); RIDER.vel.set(0, 0, 0); RIDER.edge = 0; RIDER.state = 'walk';
    const want = iy > 0.1 ? iy * (pr ? 4.2 : 3) : iy < -0.1 ? iy * 1.3 : 0, act = Math.max(Math.abs(iy), Math.abs(ix) * 0.7); S.v += clamp(want - S.v, -(want ? 1.6 : 0.5) * dt, 1.3 * dt); R.h += ix * (0.55 + 0.35 * (1 - Math.min(1, Math.abs(S.v) / 3))) * dt * (S.v < -0.2 ? -1 : 1); o.r = S.rem = lerp(S.rem, act > 0.1 ? 1 : 0, clamp(dt * 4, 0, 1)); if (act > 0.1) o.f = (o.f + (iy < -0.1 ? -1 : 1) * (pr ? 4.6 : 3.2) * dt + TAU * 100) % (TAU * 100);
    const c = Math.cos(R.h), s = Math.sin(R.h), nx = o.x + c * S.v * dt, nz = o.z + s * S.v * dt, g = S.v < 0 ? -1 : 1, dentro = libre(o.x, o.z); if (S.bota) S.v = 0; else if (!dentro || [1.9, 0.8].every(q => libre(nx + c * q * g, nz + s * q * g))) { o.x = nx; o.z = nz; } else { if (Math.abs(S.v) > 1.2) sfxThump(90, 0.2, 0.15); S.v *= -0.25; }
    o.a = Math.PI / 2 - R.h; R.x = o.x; R.z = o.z; R.y = Math.max(surfaceH(o.x, o.z, GAME.t), S.k.solo ? groundH(o.x, o.z) + 0.1 : -9); R.v = Math.abs(S.v); RIDER.pos.set(R.x, 0, R.z);
    WK.cy += cx * 2.4 * dt; WK.cp = clamp(WK.cp - IN.R.y * 1.4 * dt, 0.02, 1.1); WK.camT = Math.abs(cx) + Math.abs(IN.R.y) > 0.05 ? 0 : WK.camT + dt; if (WK.camT > 1.2) WK.cy += angDiff(WK.cy, R.h) * clamp(dt * 1.6, 0, 1);
    const b = !!(IN.btn.exit || k.Enter), hit = b && !WK.pe && WK.t > 0.5 && !S.bota; WK.pe = b; if (hit) baja();
  }
  function sienta(k, pos, q) { pos.set(0, 0, -0.1).applyQuaternion(k.g.quaternion).add(k.g.position); q.copy(k.g.quaternion).multiply(A); }
  function place(t) {
    const dt = clamp(t - wkLast, 0, 0.05), k = S.k; wkLast = t; if (!k || !k.o) return; PIR.pon(k, k.o.x, k.o.z, k.o.a, k.o.f, S.rem, t); sienta(k, riderRoot.position, riderRoot.quaternion); const e = ease(WK.t / 0.7); if (e < 1) riderRoot.position.lerp(P0.set(...WK.sf), 1 - e);
    inner.position.y = -0.9; trick.rotation.set(0, 0, 0); body.rotation.y = Math.PI / 2; bodyLie(body, 0); riderRoot.updateMatrixWorld(true); PIR.postura(k, J); J.gF = J.gB = 1; placeGear(dt); if (HUMAN) poseHuman(HUMAN, J);
  }

  // ---- cada fotograma, antes de mover los kayaks
  function tick(dt, t) {
    const L = PIR.L, de = new Map(); for (const id in NET.peers) { const P = NET.peers[id], q = live(P) && P.st.kj; if (q && L[q[0]] && (!de.has(q[0]) || q[6] > de.get(q[0])[1][6])) de.set(q[0], [id, q]); }
    L.forEach((k, i) => { const D = de.get(i); if (D) { const [id, q] = D; if (k.o && k.o.mio) { if ((k.o.n || 0) >= q[6]) return; const iba = S.on; S.k = null; S.on = false; k.o = null; if (iba && WK.ph === 'kayak') { NAD.entra(R.x, R.z, R.h, SH.nom(id).toUpperCase() + ' SE HA ADELANTADO'); } }
      const o = k.o || (k.o = { x: q[1], z: q[2], a: q[3], f: q[5] }), e = Math.hypot(o.x - q[1], o.z - q[2]) > 12 ? 1 : clamp(dt * 7, 0, 1); o.de = id; o.n = q[6]; o.on = !!q[4]; o.x = lerp(o.x, q[1], e); o.z = lerp(o.z, q[2], e); o.a += angDiff(o.a, q[3]) * e; o.f += clamp(angDiff(o.f, q[5]), -9 * dt, 9 * dt); } else if (k.o && k.o.de) k.o = null; });
    if (S.on && WK.ph !== 'kayak') { S.on = false; if (S.k && S.k.o) S.k.o.on = false; }   // te has ido con el mapa
    if (S.k && !S.on && Math.hypot(S.k.o.x - R.x, S.k.o.z - R.z) > 110) suelta(); persona(dt, t);
  }
  function coloca() { for (const id in NET.peers) { const P = NET.peers[id], q = P.st && P.st.kj, V = P.vis, k = q && q[4] && PIR.L[q[0]]; if (!k || !V || !k.o || k.o.de !== id) continue; sienta(k, V.inn.position, V.inn.quaternion); P.pos.copy(V.inn.position); V.inn.updateMatrixWorld(true); V.label.position.set(k.x, k.g.position.y + 1.8, k.z); } }
  const net = () => { const k = S.k, o = k && k.o; return o && o.mio ? [idx(), r2(o.x), r2(o.z), r2(o.a % TAU), o.on ? 1 : 0, r2(o.f % TAU), o.n] : null; };
  return { S, cerca, coge, step, place, tick, coloca, net, suelta };
})();
window.__KAY = KAY;
ACT.kayak = {   // su ficha (actividades.js)
  paso: KAY.step, pon: KAY.place, cam: 6, camAgua: true, mando: 'REMAR', bajar: 'BAJAR', accion: 'DEPRISA', musica: 'sup',
  marcador() { kmh(R.v); puntos(); marca('EN EL KAYAK'); },
};
