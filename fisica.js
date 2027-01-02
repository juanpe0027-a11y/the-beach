'use strict';
// =====================================================================================
//  LA FÍSICA de navegar: acelerar, ceñir, planear, saltar, caer y salir a la arena.
// =====================================================================================
function getUp() {
  const F = WIND.F, phi = Math.atan2(F.z, F.x);
  R.state = 'ride'; R.fallT = 0; R.yr = 0; R.turn = 0; R.gybe = 0; R.gyT = 0; R.v = 2; R.vy = 0; R.charge = 0; R.air = null;
  if (R.twa < 70 || R.twa > 150) R.h = phi + R.s * 100 * DEG;   // sale al través del lado donde está
  trick.rotation.set(0, 0, 0);
}
function fall(why) {
  R.state = 'fallen'; R.fallT = 0; R.v = 0; R.vy = 0; R.charge = 0; R.air = null; R.foil = 0; R.foilOn = false;
  SALTO.corta(); say(why, 'fall', 2.2); sfxSplash(1.2);
}
function maneuver(twa) {
  const gybe = twa > 90;
  if (gybe) say('TRASLUCHADA', 'info', 1.3);
  else if (R.v < 3.2 && GAME.mode !== 'kite') say('VIRADA<small>sin velocidad: casi te quedas</small>', 'info', 1.6);
  else say('VIRADA', 'info', 1.3);
  if (GAME.running) R.score += gybe ? 20 : 40;
}
function updateRider(dt, S) {
  if (R.state === 'walk') { updateWalk(dt, S); return; }
  const M = MODES[GAME.mode], D = WIND.D, F = WIND.F;
  const H = tmp.H.set(Math.cos(R.h), 0, Math.sin(R.h));
  R.twa = Math.acos(clamp(H.dot(F), -1, 1)) / DEG;
  const cr = H.x * D.z - H.z * D.x;
  if (Math.abs(cr) > 0.06) { const ns = Math.sign(cr); if (ns !== R.s) { R.s = ns; if (R.state !== 'fallen' && R.state !== 'air' && GAME.mode !== 'sup' && !R.toShore && !(R.leave > 0)) maneuver(R.twa); stickWords(); } }
  // la barra de la cometa tarda más en notarse que el ala, que va en las manos
  R.power = lerp(R.power, clamp(0.6 + 0.4 * S.L.y, 0.15, 1), clamp(dt * (GAME.mode === 'kite' ? 2.2 : 3.5), 0, 1));
  R.kiteIn = GAME.mode === 'kite' && R.state !== 'fallen' ? S.L.x : 0;
  // tirón: tirar de la barra hacia abajo de golpe da un empujón de velocidad, como bombear la cometa o el ala de verdad
  const py = S.L.y || 0; R.tugCd = Math.max(0, (R.tugCd || 0) - dt);
  if (py < 0.25) R.lowT = GAME.t;
  if (py > 0.55 && GAME.t - (R.lowT ?? -9) < 0.3 && R.tugCd === 0 && R.state === 'ride') {
    R.tugCd = 0.45; R.lowT = -9; R.surge = 1;
    R.v += (GAME.mode === 'kite' ? 0.9 : 0.8) * (1 - 0.5 * smooth(6, 14, R.v)); sfxThump(80, 0.2, 0.15);
  }
  R.surge = Math.max(0, (R.surge || 0) - dt * 2.2);
  const surf = Math.max(surfaceH(R.x, R.z, GAME.t), groundH(R.x, R.z) + 0.03);   // sobre la arena también se puede caer

  if (GAME.mode === 'sup') { R.state = 'ride'; updateSup(dt, S, surf, H); if (R.state === 'walk') return; }
  else if (R.state === 'fallen') {
    R.fallT += dt; R.y = surf;
    // en el agua la cometa (o el ala) te arrastra un poco a sotavento
    R.x += D.x * 0.5 * dt; R.z += D.z * 0.5 * dt;
    if (R.fallT > 2.6) getUp();
  } else if (R.state === 'ride') {
    // giro con inercia: la velocidad de giro sube y baja poco a poco; curva suave para el dedo
    const kite = GAME.mode === 'kite';
    const phi = Math.atan2(F.z, F.x);
    // con la cometa manda ella: si pasa al otro lado de la ventana, trasluchada y sales hacia ese lado
    const led = !!(R.toShore || R.leave > 0);   // a la playa o saliendo de ella: va solo
    const man = RUMBO.manda(); RUMBO.barra(dt, S.L.x);   // rumbo.js: el jugador lleva la tabla por un lado y la cometa por otro
    if (kite && !man && !led && !R.gybe && !((R.surf || 0) > 0.5) && Math.abs(KITE.kx) > 0.15 && Math.sign(KITE.kx) !== sideOfS(R.s)) R.gybe = -R.s;
    // con el wing, la barra mantenida hacia el otro lado de la pantalla hace la trasluchada
    if (!kite && !man && !led && !((R.surf || 0) > 0.5)) { const rdir = H.dot(WIND.E0) >= 0 ? 1 : -1; R.gyT = Math.abs(S.L.x) > 0.5 && Math.sign(S.L.x) !== rdir ? (R.gyT || 0) + dt : 0; if (R.gyT > 0.35 && !R.gybe) R.gybe = -R.s; }
    if (S.want && S.want !== R.s && !R.gybe) R.gybe = S.want;   // el piloto del menú
    // ceñir: el mando derecho fija el rumbo respecto al viento (abajo ceñir más, arriba ceñir menos; suelto, al través)
    const C0 = clamp(S.C || 0, -1, 1), twaT = 100 + (C0 < 0 ? 76 : 45) * C0;   // ceñir a tope: a 24° del viento
    let st;
    if (man) { R.gybe = 0; st = RUMBO.guia(); }
    else if (R.gybe) {   // trasluchada: primero hacia popa, luego al rumbo de la otra amura
      const hd = Math.atan2(D.z, D.x);
      if (R.s !== R.gybe) st = Math.sign(angDiff(R.h, hd)) || 1;
      else { const e = angDiff(R.h, phi + R.s * twaT * DEG); st = clamp(e * 2, -1, 1); if (Math.abs(e) < 0.12) R.gybe = 0; }
    } else st = clamp(angDiff(R.h, phi + R.s * twaT * DEG) * 1.6, -1, 1);
    if (!R.gybe && (R.surf || 0) > 0.5) {   // surfeando: CEÑIR − (arriba) sube por la pared hacia la cresta, CEÑIR + (abajo) baja hacia la playa
      if (!R.surfDir) R.surfDir = waveSide(H) || 1;
      if (Math.abs(S.SX || 0) > 0.3) {   // SURF ◀ / SURF ▶: hacia ese lado de la pantalla
        const cr = tmp.d.setFromMatrixColumn(camera.matrixWorld, 0);
        R.surfDir = waveSide(cr) * Math.sign(S.SX) || R.surfDir;
      }
      const sx = R.surfDir, C = clamp(S.C || 0, -1, 1);
      // al cambiar de lado, el giro baja por la cara de la ola (como un bottom turn), nunca por encima de la cresta
      const goal = SPOT.rot + (Math.cos(R.h - SPOT.rot) * sx < 0.3 ? Math.atan2(0.9, sx * 0.45) : Math.atan2(-C * 0.32, sx));
      st = clamp(angDiff(R.h, goal) * 2.6, -1, 1);
    }
    if (led) { if (R.leave > 0) { R.leave = Math.max(0, R.leave - dt); if (!R.leave) CAM.h = R.h; } R.gybe = 0; R.surf = 0; st = clamp(angDiff(R.h, R.toShore ? R.toShore.a : WK.leaveH) * 2.6, -1, 1); }
    const inp = st;
    const maxRate = kite ? 0.52 + 0.07 * Math.min(R.v, 10) : 0.6 + (R.foilOn ? 0.07 : 0.04) * Math.min(R.v, 10);
    R.turn = lerp(R.turn, inp, clamp(dt * 5, 0, 1));
    R.yr += (R.turn * maxRate * (man ? RUMBO.giro() : R.gybe ? 1.6 : 1) * ((R.surf || 0) > 0.5 ? 1.7 : 1) - R.yr) * clamp(dt * (kite ? 3.4 : 2.8), 0, 1);
    R.h += R.yr * dt;
    R.v -= Math.abs(R.yr) * R.v * (kite ? 0.1 : 0.06) * dt;     // trazar curvas cuesta velocidad
    // velocidad objetivo: viento × polar × potencia (con poco viento la cometa o el ala no tira)
    const pf = (0.55 + 0.45 * R.power) * (0.45 + 0.55 * smooth(7, 17, WIND.knNow));
    let vt = WIND.ms * (RUMBO.on ? polarTabla : polar)(R.twa) * pf * M.k;
    if (M.foil && !R.foilOn) vt *= 0.6;                         // sin volar, el casco frena
    // la cometa tira más metida en la zona de potencia; si la pasas al otro lado, frena
    if (man) vt *= RUMBO.tira();
    else if (kite) vt *= Math.abs(KITE.kx) > 0.15 && Math.sign(KITE.kx) !== sideOfS(R.s) ? 0.5 : 0.75 + 0.45 * (1 - KITE.e) + 0.45 * KITE.vk / 1.5;   // la cometa corriendo por el centro tira más; aparcada en el borde, menos
    vt = Math.min(vt, 22);
    // inercia: acelera más despacio que frena; volando en el foil se planea y frena poco
    const acc = 0.6, dec = kite ? 0.9 : R.foilOn ? 0.45 : 1.1;
    R.v += (vt - R.v) * (vt > R.v ? acc : dec) * dt;
    if (led) R.v = lerp(R.v, R.toShore ? 8 : 6, clamp(dt * 1.5, 0, 1));
    if (R.twa < (man ? 26 : 12) && !led && !((R.surf || 0) > 0.5)) { R.v = Math.max(0, R.v - 1.4 * dt); if (R.v < 1.5 && !man) R.h += R.s * 0.7 * dt; }   // proa al viento: te para y te hace caer
    if (M.foil) {
      if (!R.foilOn && R.v > M.takeoff + 0.3) { R.foilOn = true; say('¡VOLANDO!', 'clean', 1.2); }
      if (R.foilOn && R.v < M.takeoff - 0.9) { R.foilOn = false; say('AL AGUA', 'info', 1); sfxSplash(0.4); }
    }
    // surfear las olas: en su cara la ola te lleva hacia la playa (y te sujeta ahí, para que sea fácil);
    // tú vas de lado a lado con la dirección. Si giras hacia mar adentro, te sales por detrás de la ola
    const wu = waveUnder(R.x, R.z), can = !!wu && !led && waveTo(H) > ((R.surf || 0) > 0.5 ? -0.5 : -0.2) && (GAME.mode === 'kite' || R.foilOn || R.v > 4);   // te coge salvo que vayas mar adentro: entonces la pasas y, si vas rápido, la saltas
    R.surf = lerp(R.surf || 0, can ? 1 : 0, clamp(dt * (can ? 2.5 : 3), 0, 1));
    if (wu && R.surf > 0.02) {
      const aT = clamp(0.7 + 1.6 * waveTo(H), 0.15, 1.6);                                  // apuntando al mar subes hacia la cresta; a la playa, bajas
      waveRide({ dt, w: wu.w }, aT);                                                // la ola te lleva y te mantiene en su cara
      R.v = lerp(R.v, Math.max(R.v, 9.5), clamp(dt * 1.2 * R.surf, 0, 1));          // la bajada te da velocidad
    }
    R.wave = R.surf;
    if (R.surf > 0.5 && !R.surfOn) { R.surfOn = true; R.surfDir = waveSide(H) || 1; say('¡OLA COGIDA!<small>círculo derecho: ◀ SURF ▶ de lado a lado</small>', 'clean', 1.6); }
    if (R.surf > 0.4) R.waveT = (R.waveT || 0) + dt;
    else if (R.surf < 0.2 && R.surfOn) {
      R.surfOn = false; R.surfDir = 0; const wt = R.waveT || 0; R.waveT = 0;
      if (wt > 1 && GAME.running) { const pts = Math.round(wt * 120); R.score += pts; if (pts > (REC.bestTrickPts || 0)) { REC.bestTrickPts = pts; REC.bestTrick = 'Ola ' + wt.toFixed(0) + ' s'; } say('SURFEANDO LA OLA<small>' + wt.toFixed(1) + ' S · +' + pts + '</small>', 'clean', 1.6); }
    }
    R.foil = lerp(R.foil, R.foilOn ? 1 + 0.45 * R.wave : 0, clamp(dt * 1.6, 0, 1));
    // cargar el salto (o el pump) con el centro del círculo derecho
    if (S.R.hold) R.charge = Math.min(1, R.charge + dt * 1.4);
    SALTO.carga(dt, !!S.R.hold); IMPULSO.espuma();
    if (S.R.rel) {
      const c = R.charge, salta = (vy, lift) => {
        const q = SALTO.on ? SALTO.salida(vy, lift) : { vy, lift }; startAir(q.vy, q.lift);
        R.air.verde = !!q.verde; if (q.verde) say('¡JUSTO!', 'clean', 0.8); else if (GAME.mode === 'wing') say('¡SALTO!', 'clean', 0.8);
      };
      if (GAME.mode === 'kite') {
        if (R.v > 3) salta(2 + c * (1.8 + 0.42 * WIND.ms) + 0.12 * R.v, 0.55);
        else say('MÁS VELOCIDAD PARA SALTAR', 'info', 1.2);
      } else if (R.foilOn || R.v > 5) {   // wing: volando o planeando rápido, salto de verdad; el ala tira hacia arriba en el aire
        salta(2.4 + c * (2 + 0.3 * WIND.ms) + 0.14 * R.v, 0.45);
      }
      else {   // pump: los seguidos (menos de 1 s) empujan más; cuanto más rápido, menos aporta
        const chain = GAME.t - (R.pumpT || -9) < 1 ? 1.35 : 1; R.pumpT = GAME.t;
        R.v += (0.5 + 1.0 * c) * chain * (1 - smooth(2, 6, R.v) * 0.5); say('PUMP', 'info', 0.7); sfxThump(90, 0.25, 0.2);
      }
    } else if (!S.R.hold) R.charge = Math.max(0, R.charge - dt * 3);
    const drift = (1 - smooth(1, 5, R.v)) * 0.7;
    R.x += (H.x * R.v + D.x * drift) * dt; R.z += (H.z * R.v + D.z * drift) * dt;
    R.y = surf + FOIL_H * R.foil;
    {   // contra la ola y con velocidad: la cresta te lanza al aire
      const sw = swellH(R.x, R.z) * smooth(0.1, 1.3, -groundH(R.x, R.z)), up = clamp((sw - (R.lsw ?? sw)) / Math.max(dt, 1e-3), -20, 20); R.lsw = sw; R.upk = Math.max(up, (R.upk || 0) - 22 * dt);
      if (!led && R.surf < 0.3 && R.v > 4.5 && R.upk > 1.6 && up < R.upk * 0.45) { startAir(clamp(R.upk * 0.75 + 0.16 * R.v + 0.6, 2.5, 8), kite ? 0.42 : 0.3); R.upk = 0; sfxBurst(0.35, 3000, 500, 0.2); for (let i = 0; i < 26; i++) emit(R.x, surf + 0.1, R.z, (Math.random() - 0.5) * 4, 1.5 + Math.random() * 3, (Math.random() - 0.5) * 4, 0.32, 0.8); say('¡SALTAS LA OLA!', 'clean', 1); }
    }
  } else if (R.state === 'air') {
    R.lsw = undefined; R.upk = 0;
    const A = R.air; A.t += dt;
    const lift = A.lift * Math.exp(-A.t / 1.8);
    R.vy -= 9.8 * (1 - lift) * dt; R.y += R.vy * dt; A.maxY = Math.max(A.maxY, R.y - surf);
    R.v *= 1 - 0.05 * dt;
    const dw = GAME.mode === 'kite' ? WIND.ms * 0.22 : 0;
    R.x += (H.x * R.v + D.x * dw) * dt; R.z += (H.z * R.v + D.z * dw) * dt;
    // giros: mientras se empuja el círculo gira; al soltar acaba la vuelta que lleva
    const turnTo = (o, input, step, speed) => {
      if (Math.abs(input) > 0.45) o.v = Math.sign(input) * speed;
      if (!o.v) return;
      const nx = o.a + o.v * dt;
      if (Math.abs(input) <= 0.45) { const tg = (o.v > 0 ? Math.ceil(o.a / step - 1e-3) : Math.floor(o.a / step + 1e-3)) * step; if ((o.v > 0 && nx >= tg) || (o.v < 0 && nx <= tg)) { o.a = tg; o.v = 0; return; } }
      o.a = nx;
    };
    if (TRUCO.on && GAME.running) TRUCO.vuela(A, dt, S.L.x, surf, S.L.y);
    else {
      turnTo(A.roll, S.R.y, TAU, 5.2);
      turnTo(A.spin, -S.R.x, GAME.mode === 'kite' ? Math.PI : TAU, 6.5);
    }
    if (GAME.mode === 'kite' && !A.tr) {
      A.grab = lerp(A.grab, S.L.on ? 1 : 0, clamp(dt * 6, 0, 1)); if (A.grab > 0.7) A.grabT += dt;
      if (S.R.circle && !A.loop) { A.loop = true; KITE.loop = 1; R.vy += 2.5; R.v += 3; A.lift += 0.25; say('KITELOOP', 'clean', 1); }
    }
    if (SALTO.on) SALTO.vuela(S.L.y, surf);
    const ra = RAL.giro(A);
      if (GAME.mode === 'kite') TRUCO.coloca(A, ra); else trick.rotation.set(-R.s * (A.roll.a + (ra ? ra.r : 0) - 1.05 * (A.tum || 0) - (A.tx || 0)), A.spin.a + (ra ? ra.g : 0), A.tz || 0, 'YXZ');
    if (R.y <= surf && R.vy < 0) land(surf);
  }
  // choques con la costa y los obstáculos
  const hit = R.state !== 'fallen' && solidAt(R.x, R.z, GAME.mode);
  WK.grace = groundH(R.x, R.z) < -0.9 ? 0 : Math.max(0, WK.grace - dt);
  if (hit === 'playa') {
    if (GAME.running && WK.grace === 0) { if (R.state === 'air') land(surf); if (R.state !== 'fallen') { beginBeach(); return; } }
    else if (!GAME.running || H.x * Math.cos(inland(R.x, R.z)) + H.z * Math.sin(inland(R.x, R.z)) > 0) { const a = inland(R.x, R.z); R.x -= Math.cos(a) * 1.5 * dt; R.z -= Math.sin(a) * 1.5 * dt; if (R.state === 'air') land(surf); }
  } else if (hit && GAME.mode === 'sup' && rodeaPilar(R.x, R.z)) {
    [R.x, R.z] = rodeaPilar(R.x, R.z);
    R.v *= Math.exp(-0.8 * dt);
  } else if (hit && GAME.mode === 'sup') { const s = Math.sign(R.v) || 1; R.x -= H.x * 0.5 * s; R.z -= H.z * 0.5 * s; R.v *= -0.3; }
  else if (hit) {
    R.x -= H.x * 8; R.z -= H.z * 8; R.h += Math.PI;
    fall('¡CONTRA ' + hit.toUpperCase() + '!');
  }
  // el cuerpo mira a sotavento: gira media vuelta al cambiar de amura (pasando por mirar hacia delante)
  const yawT = GAME.mode === 'sup' ? surfB() && R.surf > 0.3 || foilE() ? 0 : Math.PI / 2 : R.s > 0 ? 0 : Math.PI;
  R.yaw += clamp(yawT - R.yaw, -dt * 6, dt * 6);
  // la estela y las salpicaduras leen esto
  RIDER.pos.set(R.x, 0, R.z); RIDER.vel.set(H.x * R.v, 0, H.z * R.v); RIDER.edge = R.foilOn ? 0 : R.turn * 0.4; RIDER.state = R.state === 'air' ? 'air' : R.state;
  if (R.state === 'ride' && R.v > 3 && !R.foilOn && GAME.mode !== 'sup' && Math.random() < dt * (16 + R.v * 3.5)) {
    const sx = -H.z * R.s * -0.25, sz = H.x * R.s * -0.25;   // del canto de barlovento
    emit(R.x - H.x * 0.6 + sx, surf + 0.05, R.z - H.z * 0.6 + sz, -D.x * 1 + (Math.random() - 0.5), 1 + Math.random() * 1.5, -D.z * 1 + (Math.random() - 0.5), 0.3, 0.9);   // espuma blanca abundante, como en el vídeo
  }
  if (R.state === 'ride' && R.v > 4 && !R.foilOn && GAME.mode !== 'sup') {   // el abanico que abre el canto: más alto cuanto más deprisa y más se aprieta
    const f = clamp((R.v - 4) / 9, 0.15, 1), g = clamp(Math.abs(R.turn), 0, 1), n = dt * (IS_MOBILE ? 60 : 100) * (0.5 + f);
    for (let i = Math.floor(n + Math.random()); i > 0; i--) {
      const u = Math.random(), a = 0.2 - u * 0.9, k = (1.2 + 2.6 * Math.random()) * (0.5 + 0.6 * f + 0.5 * g);   // sale a sotavento de la tabla, hacia fuera y hacia atrás
      ESTELA.pon(R.x + H.x * a + D.x * 0.2, surf + 0.08, R.z + H.z * a + D.z * 0.2, H.x * R.v * 0.35 + D.x * k, (0.7 + 1.9 * Math.random()) * (0.6 + 0.7 * f + 0.5 * g),
        H.z * R.v * 0.35 + D.z * k, 0.26 + 0.5 * f * Math.random(), 0.5 + 0.4 * f, 7, 0.7);
    }
  }
  R.top = Math.max(R.top || 0, R.v);
}
function startAir(vy, lift) {
  R.state = 'air'; R.vy = vy; R.foilOn = R.foil > 0.5;
  R.air = { t: 0, lift, v0: R.v, maxY: 0, roll: { a: 0, v: 0 }, spin: { a: 0, v: 0 }, grab: 0, grabT: 0, loop: false, x0: R.x, z0: R.z, ca: R.charge }; R.charge = 0;
  sfxThump(120, 0.3, 0.15);
}
function land(surf) {
  const A = R.air, tr = A.tr ? TRUCO.cuenta(A, Math.max(A.maxY, 0)) : null;
  const rollN = Math.round(A.roll.a / TAU), rr = Math.abs(A.roll.a - rollN * TAU);
  const step = GAME.mode === 'kite' ? Math.PI : TAU, spinN = Math.round(A.spin.a / step), sr = Math.abs(A.spin.a - spinN * step);
  const como = SALTO.on ? SALTO.aterriza(A, tr ? tr.peor : Math.max(rr, sr)) : '';
  const ok = SALTO.on ? como !== 'caida' : rr < 0.6 && sr < 0.6 && A.roll.v === 0 && A.spin.v === 0;
  trick.rotation.set(0, 0, 0);
  R.y = surf; R.vy = 0; R.air = null;
  if (!ok) { fall('¡CAÍDA!<small>' + (tr && tr.por || 'acaba los giros antes de tocar el agua') + '</small>'); return; }
  R.state = 'ride'; RAL.cae(A); const cambia = GAME.mode === 'kite' && RUMBO.cae(A);   // sale hacia donde apunta la cometa
  const parts = tr ? tr.N : [], H = Math.max(A.maxY, 0);
  if (rollN && !tr) parts.push((Math.abs(rollN) > 1 ? ['', '', 'Doble ', 'Triple '][Math.min(Math.abs(rollN), 3)] : '') + (rollN > 0 ? 'Back Roll' : 'Front Roll'));
  if (spinN && !tr) parts.push(Math.abs(spinN) * (step === Math.PI ? 180 : 360) + '');
  if (A.loop && !tr) parts.push('Kiteloop');
  if (A.grabT > 0.3 && !tr) parts.push('Grab');
  let pts = Math.round(H * 40 + Math.abs(rollN) * 300 + Math.abs(spinN) * (step === Math.PI ? 150 : 300) + (A.loop ? 400 : 0) + (A.grabT > 0.3 ? 150 + A.grabT * 100 : 0));
  if (tr) pts = tr.pts;
  if (cambia) { parts.push('Cambio de lado'); pts += 200; }
  let fin = '';
  if (SALTO.on) {
    const q = SALTO.puntos(pts, parts.join(' + '), como, H); pts = q.pts;
    if (como === 'perfecto') { R.v = Math.max(R.v, A.v0); R.surge = 1; } else if (como === 'feo') R.v *= 0.55;
    const cae = GAME.mode === 'kite' && tr && como !== 'feo' ? CIRC.toca(A) : '';   // con la barra tirada o empujada
    fin = (cae ? ' · ' + cae : '') + (q.mult > 1 ? ' · x' + q.mult : '') + (q.rep < 1 ? ' · REPETIDO' : '') + (como === 'perfecto' ? '<br>ATERRIZAJE PERFECTO' : como === 'feo' ? '<br>ATERRIZAJE FEO' : '');
  }
  SALTO.ultimo = { alto: H, pts, como, tiempo: A.t, N: parts, verde: !!A.verde };
  if (GAME.running) R.score += pts;
  if (GAME.running && pts > (REC.bestTrickPts || 0)) { REC.bestTrickPts = pts; REC.bestTrick = parts.length ? parts.join(' + ') : 'Salto'; }
  const largo = Math.hypot(R.x - A.x0, R.z - A.z0), nota = clamp(3.5 + pts / 420 + (como === 'perfecto' ? 1.5 : como === 'feo' ? -2 : 0), 1, 10);
  const datos = GAME.mode === 'kite' && H > 1.5 ? `${H.toFixed(1)} M · ${A.t.toFixed(1)} S · ${largo.toFixed(0)} M DE LARGO<br>NOTA ${nota.toFixed(1).replace('.', ',')}` : H.toFixed(1) + ' M';
  say((parts.length ? parts.join(' + ') : (GAME.mode === 'kite' ? 'Salto' : 'Saltito')) + `<small>${datos} · +${pts}${fin}</small>`, como === 'feo' ? 'info' : 'clean', 1.8);
  sfxSplash(0.3 + H * 0.08);
  if (GAME.mode !== 'kite' && R.foilOn) R.foil = 1;
}
