'use strict';
// =====================================================================================
//  SURFEAR UNA OLA, al estilo de los juegos de surf de recreativa. Coger la ola está en pico.js y base.js; dibujarla, en olas.js
// =====================================================================================
//  - Círculo: hacia dónde va la tabla por la pared. Bajar y subir (bombear) llena el TURBO: más velocidad y saltos más altos.
//  - Botón en la pared: un toque, giro de 360 derrapando; mantenerlo carga las piernas y al soltar se salta, desde cualquier sitio.
//    En el aire es el agarre (los giros son los de trucos.js). Subir deprisa hasta el labio también te saca volando.
//  - Tubo: solo se entra si se quiere, frenando (círculo atrás) para que la rotura te alcance. Dentro, la cámara va detrás: arriba acelera, abajo
//    frena, los lados suben y bajan por la pared y el botón te saca disparado. Cuanto más dentro, más puntos.
//  - Si la ola te cierra no te caes: vas con la espuma y corriendo vuelves a la pared. Solo hay revolcón al caer mal de un truco.
//  - Encadenar trucos sube el multiplicador hasta x5; se pierde si pasan unos segundos sin hacer nada. Repetir el mismo truco da la mitad.
//  Con el pádel es la misma ola sin saltos: el botón clava el remo para girar cerrado.
//  R.sw es la ola que se surfea. q.e: metros que faltan para la rotura · q.d: metros por delante de la cresta (0 = labio) · q.th: rumbo sobre la
//  pared (0 = hacia la pared limpia, 90° = al labio, −90° = abajo, 180° = hacia la espuma) · q.V: velocidad · q.tb: turbo, de 0 a 1
const SURFEO = {
  LIBRE: 12,        // metros de pared limpia por delante de la rotura con los que se empieza siempre
  FONDO: -24.5,     // a esta profundidad el tubo se cierra
  COMBO: 6,         // segundos sin trucos hasta perder el multiplicador
  TOQUE: 0.18,      // menos que esto es un toque; más, cargar el salto
  CARGA: 0.65,      // segundos para cargarlo del todo
  G: 8.2,
};
const surfEnd = () => { R.sw = null; R.hop = 0; R.spin = R.flip = 0; R.noW = 1.3; R.tiltR = R.tiltP = 0; R.otra = 10; };
function surfWipe(why) {
  surfEnd(); R.wipe = 1.4; R.surf = 0; R.surfOn = false; R.waveT = 0; R.v = 0.5;
  say('¡REVOLCÓN!<small>' + why + '</small>', 'fall', 2); sfxSplash(1.4);
  const r = n => (Math.random() - 0.5) * n;
  for (let i = 0; i < 40; i++) emit(R.x + r(2), R.y + 0.2, R.z + r(2), r(5), 1 + Math.random() * 3, r(5), 0.4, 0.9);
}
// un truco hecho: puntos, multiplicador y turbo. spray: cuánta agua levanta · up: cuánto sube el multiplicador
function surfTrick(q, n, pts, spray = 0, up = 0.2) {
  if (q.cd > 0) return;
  const clase = n.replace(/[\d°]+/g, '').trim(), otra = clase === q.clase; q.clase = clase;
  q.cd = 0.3; q.n++; q.last = n; pts = Math.round(pts * q.mult * (otra ? 0.5 : 1)); q.pts += pts; if (GAME.running) R.score += pts;
  if (pts > (REC.bestTrickPts || 0)) { REC.bestTrickPts = pts; REC.bestTrick = n; }
  const nota = q.mult > 1.05 ? ' · x' + q.mult.toFixed(1).replace('.', ',') : '';
  say(n + '<small>+' + pts + nota + (otra ? ' · cambia de truco' : '') + '</small>', 'clean', 1.4);
  q.mult = Math.min(5, q.mult + (otra ? up * 0.3 : up)); q.ct = SURFEO.COMBO; surfTurbo(q, 0.12);
  if (!spray) return;
  sfxBurst(0.4, 3200, 600, 0.22); const P = SPOT, lado = () => q.D * (Math.random() * 5 - 1), atras = () => 1 + Math.random() * 4;
  for (let i = 0; i < 34 * spray; i++) {
    const a = atras(), l = lado(); emit(R.x, R.y + 0.15, R.z, -P.dx * a + P.lx * l, 1.5 + Math.random() * 3.2, -P.dz * a + P.lz * l, 0.32, 0.8);
  }
}
function surfTurbo(q, n) {
  const antes = q.tb; q.tb = clamp(q.tb + n, 0, 1);
  if (q.tb >= 1 && antes < 1 && !q.lleno) { q.lleno = true; sfxThump(420, 0.14, 0.12); if (q.cd <= 0) say('¡TURBO LLENO!<small>ahora saltas mucho más alto</small>', 'info', 1.2); }
  if (q.tb < 0.7) q.lleno = false;
}
function surfStart(wu) {
  const P = SPOT, pad = !surfB(); if (pad) R.padS = -P.sd;
  R.sw = { pad, pala: false, at: wu.w.at, D: P.sd, L: R.x * P.lx + R.z * P.lz - P.l0, d: Math.max(0.1, R.x * P.dx + R.z * P.dz - wu.w.s),
    V: 7, th: -0.5, om: 0, vl: 6, vd: 0, tt: 0, cd: 0.8, n: 0, pts: 0, fl: 0, mult: 1, ct: 0, hold: 0, low: 0, re: 0, rb: 0, sw: 0, sw0: 0, key: '', clase: '',
    back: 0, snap: 0, jp: true, foam: false, t: 0, tk: 0, last: '', tb: 0.25, carga: 0, giro: 0, disp: 0, arr: 3, fv: 0 };
  R.surfOn = true; R.waveT = 0; R.surf = 1; R.otra = 0;
  if (R.pv === undefined) R.pv = 0;   // la altura de giro del cuerpo: se dibuja antes de la primera vuelta de surfRide
  say('¡OLA COGIDA!<small>' + (pad ? 'círculo: hacia dónde ir · REMO: girar cerrado' : 'baja y sube para el turbo · mantén SALTO y suelta') + '</small>', 'clean', 2);
}
// despegar de la ola. vy: lo que se sube por segundo
function surfVuela(q, y, vy) {
  q.air = { y, vy, y0: y, t: 0, g: 0, gt: 0, max: 0 }; q.carga = 0; q.giro = 0; q.snap = 0;
  sfxThump(120, 0.3, 0.15); sfxBurst(0.3, 3000, 500, 0.16);
  const r = n => (Math.random() - 0.5) * n; for (let i = 0; i < 22; i++) emit(R.x + r(1), y + 0.1, R.z + r(1), r(3), 1 + Math.random() * 2.5, r(3), 0.3, 0.7);
  if (!surfRide.said) { surfRide.said = true; say('MANTÉN EL CÍRCULO PARA GIRAR<small>suéltalo en lo verde · el botón es el agarre</small>', 'info', 2.4); }
}
// en el aire, con los trucos de trucos.js: se gira manteniendo el círculo y se suelta para plantarse; el botón es el agarre
function surfAire(q, dt, ix, iy, jump, { y, e, wall }) {
  const a = q.air, G = SURFEO.G;
  if (!a.tr) Object.assign(a, { tr: true, flip_: TRUCO.eje(), spin_: TRUCO.eje(), libre: false, gesto: null, bl: false, T: 0 });
  const g = TRUCO.gesto(a, ix, iy), cg = a.g > 0.7, V = TRUCO.VEL.surf;
  const b1 = TRUCO.gira(a.flip_, g.r, dt, TAU, V, cg), b2 = TRUCO.gira(a.spin_, g.s, dt, Math.PI, V, cg);
  if (b1 && a.flip_.limpio || b2 && a.spin_.limpio) TRUCO.brilla();
  if (!jump) a.bl = true; const grab = jump && a.bl;   // el botón que ya venía apretado de la ola no cuenta
  a.g = lerp(a.g, grab ? 1 : 0, clamp(dt * 12, 0, 1)); if (cg) a.gt += dt;
  a.t += dt; a.vy -= G * dt; a.y += a.vy * dt; a.max = Math.max(a.max, a.y - a.y0);
  const left = Math.max(0, (a.vy + Math.sqrt(Math.max(0, a.vy * a.vy + 2 * G * (a.y - y)))) / G); a.T = Math.max(a.T, left, 0.01); a.queda = left / a.T;
  if (a.vy >= 0 || a.y > y) { R.spin = a.spin_.a; R.flip = a.flip_.a; return; }
  const f = TRUCO.torcido(a.flip_, TAU), s = TRUCO.torcido(a.spin_, Math.PI), w = f.e > s.e ? f : s; q.air = null; R.spin = R.flip = 0;
  if (w.e > 1.3) { surfWipe(w.pasado ? 'te has pasado de vuelta: suelta antes' : 'te faltaba vuelta: aguanta un poco más o salta más alto'); return; }
  const feo = w.e > 0.5 || cg, nf = Math.abs(f.n), n = Math.floor(Math.abs(s.n) / 2), sw = Math.abs(s.n) % 2 === 1, gr = a.gt > 0.2, N = [];
  if (gr) N.push(a.gt > 0.8 ? 'INDY LARGO' : 'INDY');
  if (s.n) N.push(Math.abs(s.n) * 180 + (sw ? ' SWITCH' : ''));
  if (nf) N.push((nf > 1 ? 'DOBLE ' : '') + (f.n > 0 ? 'BACKFLIP' : 'FRONTFLIP'));
  if (!N.length) N.push('AÉREO');
  if (sw) q.sw = q.sw0 = 1.3;
  sfxSplash(0.35); q.th = -0.5; q.om = 0; q.d = Math.max(q.d, 0.35 * wall); q.V = feo ? clamp(q.V * 0.6, 5, 9) : clamp(q.V, 8, 13); q.cd = 0;
  const key = N.join(' + '); if (feo) q.mult = 1;
  const limpias = a.flip_.limpias + a.spin_.limpias;
  let pts = (120 + a.max * 80 + n * 450 + (sw ? 350 : 0) + nf * 800 + (gr ? 150 + a.gt * 300 : 0) + limpias * 100) * (1 + 0.3 * (N.length - 1));
  pts *= (key !== q.key ? 1.2 : 1) * (feo ? 0.5 : 1); q.key = key; if (e < 9) pts += 100;   // variar y combinar da más; caer junto al tubo, también
  surfTrick(q, key + (feo ? ' (FEO)' : ''), pts, 0, feo ? 0 : 0.2 + 0.15 * n + 0.25 * nf + (gr ? 0.1 : 0));
  if (!feo && limpias) surfTurbo(q, 0.15);
}
function surfFin(q) {
  surfEnd(); if (q.t < 6) return;
  const nota = q.pts > 15000 ? '¡OLA DE LEYENDA!' : q.pts > 7000 ? '¡OLAZA!' : q.pts > 2500 ? 'BUENA OLA' : 'FIN DE LA OLA';
  say(nota + '<small>' + q.n + ' trucos · ' + q.pts.toLocaleString('es-ES') + ' puntos · pulsa OTRA OLA</small>', 'clean', 3.4);
}

// ---- un paso del surf: mandos, rumbo, velocidad, sitio en la ola, trucos y cómo se apoya la tabla
function surfRide(dt, ix, iy, jump) {
  const q = R.sw, P = SPOT, w = WAVES.list.find(v => v.at === q.at);
  if (!w || !q.air && (w.amp < 0.55 || groundH(R.x, R.z) > -0.55)) { surfFin(q); return; }
  const A = w.amp, al = q.D * q.L, e = al - w.pp, S = swShape(A, w.pp, P.w, al), wall = S.wf * (1 + 0.3 * smooth(6, 20, e));
  q.t += dt; q.cd = Math.max(0, q.cd - dt); q.snap = Math.max(0, q.snap - dt); q.sw = Math.max(0, q.sw - dt); q.tb = Math.max(0, q.tb - dt * 0.02);
  R.waveT += dt; R.surf = 1; R.padK = lerp(R.padK || 0, 0, clamp(dt * 6, 0, 1)); R.power = clamp(q.tb, 0.03, 1);   // la barra de la pantalla es el turbo
  if (q.ct > 0 && !q.air && q.tk < 0.4 && (q.ct -= dt) <= 0) q.mult = 1;
  if (q.sw0 && !q.sw && !q.air) { q.cd = 0; surfTrick(q, 'REVERT', 250, 0, 0.1); } q.sw0 = q.sw;

  // --- dónde estás: arrancando, en la espuma, en el tubo o en la pared
  if (q.arr > 0) { q.arr = e > SURFEO.LIBRE ? 0 : Math.max(0, q.arr - dt); if (!q.arr) q.foam = false; else q.foam = e < 3; }   // siempre se empieza en la pared limpia
  else if (!q.foam && !q.air && (e < SURFEO.FONDO || e < 1 && q.disp <= 0 && q.tk < 0.05 && q.t > 4 && Math.cos(q.th) > 0 && A <= 1.25)) {
    q.foam = true; q.mult = 1; q.tt = 0; q.inT = false; sfxSplash(0.8); say('¡TE HA CERRADO!<small>corre hacia la pared limpia</small>', 'info', 1.6);
  }
  const suelto = !q.fl && !q.re && !q.rb && !q.foam;   // sin ningún giro de los que se hacen solos
  const tk = q.arr > 0 || !suelto || A <= 1.25 || Math.cos(q.th) < -0.2 ? 0 : (1 - smooth(1.2, 4.2, e)) * smooth(-25, -21, e);
  q.tk = lerp(q.tk, q.air ? 0 : tk, clamp(dt * 5, 0, 1));
  const inn = tk > 0.4 && !q.air;
  // --- los mandos. En el tubo la cámara mira a la salida: arriba es seguir adelante y los lados, subir o bajar por la pared
  const dentro = inn && !!CAM.tubo, u = dentro ? iy : ix * q.D, v = dentro ? -ix * q.D : iy, hand = Math.hypot(ix, iy) > 0.25, dn = v < -0.45;
  const press = jump && !q.jp && !q.pad, suelta = !jump && q.jp && !q.pad; q.pala = q.pad && jump; q.jp = jump;
  if (press) q.hold = 0.001; else if (jump && q.hold) q.hold += dt;
  q.carga = lerp(q.carga, !q.air && jump && q.hold > SURFEO.TOQUE ? clamp((q.hold - SURFEO.TOQUE) / (SURFEO.CARGA - SURFEO.TOQUE), 0, 1) : 0, clamp(dt * 14, 0, 1));
  let salta = 0;
  if (suelta && q.hold && !q.air && q.arr <= 0) {
    const n = clamp((q.hold - SURFEO.TOQUE) / (SURFEO.CARGA - SURFEO.TOQUE), 0, 1);
    if (inn) { q.disp = 1.4; surfTurbo(q, 0.2); sfxBurst(0.5, 2600, 400, 0.25); }   // sale disparado del tubo
    else if ((suelto || q.fl > 0) && !q.foam) { if (q.hold < SURFEO.TOQUE) { if (!q.giro) q.giro = 0.01; } else salta = 3.6 + 2.6 * n; }
  }
  if (!jump) q.hold = 0;
  // subiendo cerca del labio y tirando abajo: lejos del tubo, floater; junto a él, re-entry (abajo y atrás) o snap (abajo)
  const s0 = Math.sin(q.th);
  if (!q.air && suelto && !inn && !q.disp && q.snap <= 0 && q.d < 0.55 * wall && s0 > 0.2 && dn && q.V > 2.6) {
    if (e > 7 && u > 0.85) { q.fl = 0.9; q.fr = false; } else if (u < -0.35) q.re = q.r0 = Math.max(0.3, q.th);
    else { q.snap = 0.4; q.r0 = q.th; ESURF.abanico(q, 1.5); }
  }

  // --- hacia dónde gira
  let tt = 0, stall = false;
  if (q.foam || q.arr > 0 || q.disp > 0) tt = 0;
  else if (inn) stall = u < -0.3;
  else if (q.fl > 0) tt = 0; else if (q.snap > 0) tt = -1.05;
  else if (!hand) tt = clamp((q.d / wall - 0.78) * 1.6, -0.5, 0.5);   // con el mando suelto, recta por media pared
  else if (u < -0.35 && v < 0.5) {   // atrás: cerca de la rotura frena para el tubo; lejos, vuelve hacia ella
    if (e < 13 && Math.abs(v) < 0.4 && !(q.th < -1.2 || q.th > 1.9)) { tt = 0.12; stall = true; } else tt = -2.75;
  } else tt = clamp(Math.atan2(v, Math.max(0.28, u)), -1.15, 1.3);
  if (q.th < -1.9 && u > -0.3) tt = 0.25;   // sueltas: el cutback se cierra y sigues la ola
  if (q.re && !q.air) {   // re-entry: la tabla pivota por encima del labio hacia el tubo y baja
    q.re += 10 * dt; q.th = q.re > Math.PI ? q.re - TAU : q.re; q.om = 0;
    if (q.re > 3.95) {
      const g = Math.round((q.re - q.r0) * 57.3 / 5) * 5; q.re = 0; q.th = -0.75; q.V = Math.max(q.V, 9); q.back = 0; q.cd = 0;
      surfTrick(q, 'RE-ENTRY ' + g + '°', 80 + g * 2.2 + q.V * 7, 2, 0.25);
    }
  } else if (q.rb && !q.air) {   // el rebote: sube por la espuma, gira arriba y vuelve a bajar hacia la pared limpia
    q.rb -= 6.4 * dt; q.om = -6.4; q.th = q.rb < -Math.PI ? q.rb + TAU : q.rb; q.L += q.D * Math.max(0, 8 - e) * 3 * dt;
    if (q.rb < -6.75) { q.rb = 0; q.th = -0.47; q.om = -1; q.V = Math.max(q.V, 10); }
  } else if (!q.air) {   // el canto: responde al momento; arriba gira más cerrado que abajo
    const lim = (q.snap > 0 ? 9 : lerp(6.4, 4.6, smooth(0.25, 0.95, q.d / wall))) * (0.7 + 0.04 * q.V) * (q.pad ? q.pala ? 1 : 0.55 : 1);
    q.om = lerp(q.om, clamp((tt - q.th) * (q.snap > 0 || q.pala ? 8 : 6.5), -lim, lim), clamp(dt * 14, 0, 1)); q.th += q.om * dt;
  }

  // --- la velocidad: bajar la da, subir la gasta poco, y el turbo sube el tope
  const s = Math.sin(q.th), c0 = Math.cos(q.th), tb = q.tb, libre = 1 - smooth(24, 38, e);   // muy lejos de la rotura la ola ya no empuja
  let vT = lerp(5.4, 8.6 + 2.6 * tb, libre) * (q.d > 1.35 * wall ? 0.9 : 1) * (u > 0.5 ? 1.14 : 1);
  if (q.foam) vT = u > 0.3 ? SURF_VP * 2.6 : SURF_VP + 2;
  else if (inn) vT = stall ? 3.4 : u > 0.3 ? 11 : SURF_VP + clamp((-1.2 - e) * 0.8, -1.8, 1);
  else if (stall) vT = 1.2;
  else if (!hand) vT = SURF_VP + clamp((10 - e) * 0.45, -2.2, 2.6);   // sin tocar nada, te mantienes delante de la rotura
  if (q.pad) vT *= q.pala ? 0.8 : 0.92;
  if (!q.air) {
    const cae = inn || q.foam || q.arr > 0 ? 0 : -s * (s > 0 ? 1.8 : 9) * dt;
    q.V = clamp(q.V + (vT - q.V) * clamp(dt * (stall ? 6 : 1.5), 0, 1) + cae, 1.2, 12 + 3 * tb);
    if (q.re || q.rb) q.V = Math.max(q.V, 5); if (q.fl) q.V = SURF_VP + 2.4; if (q.giro) q.V = Math.max(q.V, 7);
    // bombear: cada vez que se baja de verdad y se vuelve a subir, turbo
    if (s < -0.4 && q.d > 0.5 * wall) q.bajo = Math.min(1, (q.bajo || 0) + dt * 3);
    if (q.bajo > 0.3 && s > 0.35 && !inn) { surfTurbo(q, 0.16 + 0.1 * q.bajo); q.V = Math.min(q.V + 1.6, 12 + 3 * q.tb); q.bajo = 0; ESURF.abanico(q, 0.9); }
  }
  q.vl = q.re || q.rb ? SURF_VP + 2 : q.V * c0;
  if (q.vl > SURF_VP) q.vl -= (q.vl - SURF_VP) * 0.9 * smooth(13, 27, e);   // lejos de la rotura se corre pared arriba y abajo, pero sin escaparse de la ola
  if (stall && !inn && !q.air) q.vl = Math.min(q.vl, lerp(-3, 1.2, smooth(6, 11, e)));   // ya casi dentro, el labio te tapa: que dure poco
  if (q.arr > 0) q.vl = SURF_VP + clamp((SURFEO.LIBRE + 2 - e) * 1.6, 3, 18);
  if (q.disp > 0) { q.disp = Math.max(0, q.disp - dt); q.vl = SURF_VP + 13; q.V = 12; if (e > 8 && !q.air) { q.disp = 0; if (suelto) salta = 6; } }
  q.L += q.D * q.vl * dt;
  if (q.foam && q.arr <= 0 && e > 5) { q.foam = false; q.V = 9; say('¡YA ESTÁS EN LA PARED!', 'info', 1.2); }   // corriendo se adelanta a la rotura

  // --- arriba y abajo por la pared
  const d0 = q.d;
  if (q.air) q.d += (0.42 * wall - q.d) * clamp(dt * 1.6, 0, 1);
  else if (inn) { ESURF.bombea(q, A, v, dt); q.sal = 0.5; }
  else if (q.foam || q.arr > 0) { q.d += (S.wf * 0.8 - q.d) * clamp(dt * 3, 0, 1); q.sal = 0; }
  else if (q.sal > 0) { q.sal -= dt; q.d += (0.8 * wall - q.d) * clamp(dt * 8, 0, 1); q.th = lerp(q.th, 0, clamp(dt * 6, 0, 1)); q.om = 0; }   // al salir del tubo
  else if (q.re) q.d = Math.min(q.d, 0.3 * wall);
  else if (q.rb) q.d = clamp(q.d - q.V * s * 0.6 * (wall / 3) * dt, 0.16 * wall, wall);
  else q.d -= q.V * s * 0.85 * (wall / 3) * dt;
  q.d = clamp(q.d, inn || d0 < 0.04 ? -0.5 * A : 0.04, 1.7 * wall); q.vd = lerp(q.vd, (q.d - d0) / Math.max(dt, 1e-3), clamp(dt * 8, 0, 1));
  const free = q.foam ? 0 : q.fl > 0 || q.re || q.rb ? 1 : 1 - smooth(0.05, 0.75, q.tk), pw = q.d / (1.7 * wall), [da, ya] = wallAt(A, S, P.w, pw);
  const rim = 1 - smooth(0.04, 0.32, pw), pd = q.fl > 0 ? 0.15 * A : lerp(q.d, da + 0.42 * A * rim + 0.45, free);   // en lo alto, por fuera del labio
  q.ro = lerp(q.ro || 0, q.rb ? 1 : 0, clamp(dt * 6, 0, 1));   // en el rebote va por fuera del labio: que se te vea
  const sW = w.s + pd + q.ro * 0.6 * A; R.x = P.dx * sW + P.lx * (P.l0 + q.L); R.z = P.dz * sW + P.lz * (P.l0 + q.L);
  const y0 = surfaceH(R.x, R.z, GAME.t), ch = chopH(R.x, R.z, GAME.t), dk = smooth(0.1, 1.3, -groundH(R.x, R.z)), Y = d => wallY(A, S, P.w, d) * dk + ch;
  const y = Math.max(y0, lerp(Y(q.d), (q.fl > 0 ? 1.08 * A * S.k : ya + 0.3 * rim) * dk + ch, free));
  q.A = A; q.e = lerp(q.e === undefined ? e : q.e, e, clamp(dt * 4, 0, 1));

  // --- el tubo: suma mientras aguantas, más cuanto más dentro
  if (tk > 0.55 && !q.air) {
    q.tt += dt; q.tp = (q.tp || 0) + dt * (350 + 30 * clamp(-e, 0, 22)); surfTurbo(q, dt * 0.12);
    if (q.tt > 0.3 && !q.inT) { q.inT = true; say('¡EN EL TUBO!<small>' + 'arriba: salir · abajo: más adentro' + '</small>', 'clean', 2); }
  } else if (q.inT && tk < 0.3 && !q.air) {
    const seg = q.tt, p = q.tp; q.inT = false; q.tt = q.tp = 0; q.cd = 0; if (e > 0) surfTrick(q, seg > 3 ? '¡TUBAZO!' : '¡TUBO!', 200 + p, 0, seg > 3 ? 0.6 : 0.3);
  }

  // --- los giros
  if (q.fl > 0 && !q.air) {   // floater: la tabla se queda cruzada encima del labio; abajo otra vez, soltando el círculo o al segundo, baja; con el botón, salta
    q.fl -= dt; q.d = 0.06 * wall; if (!dn) q.fr = true;
    if (Math.random() < dt * 50) emit(R.x, y + 0.1, R.z, (Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3, 0.3, 0.8);
    if (q.fl <= 0 || q.fl < 0.65 && (q.fr && dn || !hand || salta)) {
      const T = 0.9 - Math.max(0, q.fl); q.fl = 0; q.th = -0.6; q.cd = 0; q.d = 0.2 * wall; surfTrick(q, 'FLOATER', 250 + T * 400, 1.2, 0.25);
    }
  }
  if (q.giro && !q.air) {   // el toque: una vuelta entera derrapando, sin perder el rumbo
    q.giro += dt / 0.55; if (Math.random() < dt * 50) ESURF.abanico(q, 0.15);
    if (q.giro >= 1) { q.giro = 0; q.cd = 0; surfTrick(q, '360 DERRAPANDO', 150 + q.V * 20, 0.8, 0.15); }
  }
  if (s < 0.15 || q.d > q.low * wall) q.low = q.d / wall;   // desde dónde empezaste a subir: cuanto más abajo, más alto saltas
  if (!q.air && !inn && !q.fl && !q.re && !q.rb && !q.foam && q.arr <= 0) {
    if (q.snap > 0) q.sp = true;
    else if (q.sp) { q.sp = false; const g = Math.round((q.r0 - q.th) * 57.3 / 5) * 5; if (g > 55) surfTrick(q, 'SNAP ' + g + '°', 120 + g * 2.4 + q.V * 9, 1.4, 0.2); }
    if (q.d < 0.12 * wall && s > 0.1 && q.snap <= 0) {   // al labio con velocidad: sales volando
      if (s > 0.35 && q.V > 3 && A > 1.25 && !q.pad) salta = Math.max(salta, 2.4 + q.V * s * 0.22 + clamp(q.low / 1.45, 0, 1) * 2.4 + 1.6 * q.carga);
      else q.th = Math.min(q.th, 0.1);
    }
    if (q.d > 1.6 * wall && s < 0) q.th = Math.cos(q.th) < 0 ? -Math.PI + 0.05 : Math.max(q.th, -0.12);
    if (Math.cos(q.th) < -0.3) {
      q.back += dt;
      if (e < 2.2) {   // llegas a la espuma de punta: rebote
        const cb = q.back > 0.3; q.rb = q.th > 0 ? q.th - TAU : Math.min(q.th, -0.1); q.back = 0; q.V = Math.max(q.V * 0.9, 9); ESURF.abanico(q, 2); q.cd = 0; sfxSplash(0.6);
        surfTrick(q, cb ? 'CUTBACK + REBOTE' : 'REBOTE EN LA ESPUMA', (cb ? 450 : 250) + q.V * 25, 2, 0.35);
      }
    } else if (Math.cos(q.th) > 0.3) { if (q.back > 0.2) surfTrick(q, 'CUTBACK', 200 + q.V * 25, 1, 0.25); q.back = 0; }
    if (Math.abs(q.om) * q.V > 18 && Math.random() < dt * 40) for (let i = 0; i < 4; i++) {   // el abanico de agua del canto
      const f = Math.random(), k = q.om * (0.6 + f) * 0.7, l = q.D * c0 * q.V * 0.3;
      emit(R.x, y + 0.1, R.z, P.dx * k + P.lx * l, 1.2 + 2.4 * f, P.dz * k + P.lz * l, 0.26, 0.7);
    }
  }
  if (salta && !q.air && !q.pad) surfVuela(q, y, clamp(salta + 2 * q.tb + (q.d < 0.4 * wall ? 0.8 : 0), 3.6, 9.4));
  if (q.air) { surfAire(q, dt, ix, iy, jump, { y, e, wall }); if (!R.sw) return; }
  // en switch va con las quillas delante y al final vuelve de punta
  if (!q.air) { R.flip = 0; R.spin = q.giro ? TAU * smooth(0, 1, q.giro) : q.sw > 0 ? Math.PI * smooth(0, 0.35, q.sw) : 0; }

  // --- hacia dónde apunta la tabla y cómo se apoya en la pared
  R.pv = lerp(R.pv || 0, q.air ? 0.9 : 0, clamp(dt * 9, 0, 1)); R.y = q.air ? q.air.y : y; R.hop = R.y - y0; R.v = Math.hypot(q.vl, P.c + q.vd);
  q.fv = lerp(q.fv, clamp((q.vl - 7) * 1.5, 0, 13), clamp(dt * 3, 0, 1));   // cuanto más deprisa, más abre la cámara
  const sV = q.fl > 0 ? -0.96 : s, cV = q.fl > 0 ? 0.27 : c0, la = q.D * cV * 5, sh = q.foam ? 3 : lerp(1.1 - sV * 5.4, 0.3, tk);
  const h = Math.atan2(la * P.lz + sh * P.dz, la * P.lx + sh * P.dx), dh = angDiff(R.h, h) * clamp(dt * (q.re ? 22 : 15), 0, 1);
  R.h += dh; R.yr = lerp(R.yr || 0, clamp(dh / Math.max(dt, 1e-3), -3, 3), clamp(dt * 8, 0, 1)); R.turn = R.yr;
  const hd = d => Math.max(swellH(R.x + P.dx * (d - q.d), R.z + P.dz * (d - q.d)), wallY(A, S, P.w, d));
  const [d1, y1] = wallAt(A, S, P.w, pw - 0.09), [d2, y2] = wallAt(A, S, P.w, pw + 0.09);
  const gd = lerp(clamp((hd(q.d + 0.35) - hd(q.d - 0.35)) / 0.7, -1.1, 1.1), -Math.min(1.1, (y1 - y2) / Math.max(0.05, d2 - d1)), free);
  const gx = gd * P.dx, gz = gd * P.dz, c = Math.cos(R.h), sn = Math.sin(R.h), k = clamp(dt * 7, 0, 1), on = q.air ? 0.15 : 1;
  R.tiltP = lerp(R.tiltP || 0, Math.atan(gx * c + gz * sn) * on + (q.air ? clamp(q.air.vy * 0.07, -0.35, 0.5) : 0), k);
  R.tiltR = lerp(R.tiltR || 0, -Math.atan(-gx * sn + gz * c) * on * 0.8, k);
  ESURF.sigue(q, dt, y, inn, wall);
  if (!q.air && Math.random() < dt * 12) {
    const r = () => Math.random() - 0.5;
    emit(R.x - c * 0.8, y + 0.06, R.z - sn * 0.8, -P.dx * 1.2 + r(), 0.8 + Math.random() * 1.4 * (1 + Math.abs(R.yr)), -P.dz * 1.2 + r(), 0.22, 0.6);
  }
}
// EL CUERPO Y EL AGUA: cuánto te tumbas, el bombeo dentro del tubo, la estela y los abanicos
const ESURF = {
  bombea(q, A, iy, dt) {   // en el tubo la tabla sube y baja por la pared; con el círculo arriba o abajo lo llevas tú
    q.pf = (q.pf || 0) + dt * 2.7; const f = (34 + 25 * Math.sin(q.pf) * (1 - 0.7 * Math.abs(iy)) + 30 * iy) * DEG, d = A * (0.1 - 0.55 * Math.sin(clamp(f, 0.05, 1.1)));
    const v = (d - q.d) * Math.min(1, dt * 3.4); q.d += v; q.V = clamp(q.V + Math.max(0, v) * 0.35, 1.2, 9.5);   // al bajar, empuja
    q.th = lerp(q.th, clamp(-v / Math.max(dt, 1e-3) * 0.42, -0.55, 0.55), clamp(dt * 8, 0, 1));
  },
  abanico(q, k) {   // el chorro que sale despedido del canto en un giro fuerte
    const P = SPOT, n = Math.round((IS_MOBILE ? 13 : 22) * k), c = Math.cos(R.h), s = Math.sin(R.h);
    for (let i = 0; i < n; i++) {
      const f = Math.random(), b = 0.3 + 0.7 * f;
      ESTELA.pon(R.x - c * 0.7, R.y + 0.1, R.z - s * 0.7, P.dx * (P.c * 0.7 - 2.2 * f) + P.lx * q.D * (1.2 + 3 * Math.random()), (2.2 + 3.6 * b) * (0.6 + 0.3 * k),
        P.dz * (P.c * 0.7 - 2.2 * f) + P.lz * q.D * (1.2 + 3 * Math.random()), 0.34 + 0.4 * f, 0.7 + 0.5 * f, 8, 0.75);
    }
  },
  sigue(q, dt, y, inn, wall) {
    const P = SPOT, yr = R.yr || 0; q.ln = lerp(q.ln || 0, q.air ? 0 : clamp(yr * (0.1 + 0.045 * q.V), -1, 1) * (inn ? 0.45 : 1) * (q.pad ? 0.6 : 1), clamp(dt * 9, 0, 1));
    q.cr = lerp(q.cr || 0, q.air ? 0 : inn ? 0.5 + 0.5 * Math.sin((q.pf || 0) + 2.2) : clamp(q.carga + Math.abs(q.ln) * 1.15 * smooth(0.3, 0.9, q.d / wall) + 0.25 * Math.abs(q.ln), 0, 1), clamp(dt * 7, 0, 1));
    const c = Math.cos(R.h), s = Math.sin(R.h), x = R.x - c * 0.75, z = R.z - s * 0.75; if (q.air) { q.ex = undefined; return; }
    if (q.ex === undefined || q.eN !== q.at) { q.ex = x; q.ez = z; q.ey = y; q.eN = q.at; return; }
    q.ex += P.dx * P.c * dt; q.ez += P.dz * P.c * dt;   // el último punto también va con la ola
    const D = Math.hypot(x - q.ex, y - q.ey, z - q.ez), paso = IS_MOBILE ? 0.3 : 0.17, n = Math.min(6, Math.floor(D / paso)), f = clamp(Math.abs(q.ln) * 1.25 + 0.12, 0, 1) * clamp(q.V / 6, 0.3, 1.1) * (1 + 0.7 * q.tb);
    for (let i = 1; i <= n; i++) {   // un copo cada palmo: apretando el canto, estela gorda; recto, un hilo
      const u = i / n, r = () => (Math.random() - 0.5) * (0.5 + 1.1 * f), al = Math.sign(yr) * f * 1.5;
      ESTELA.pon(lerp(q.ex, x, u), lerp(q.ey, y, u) + 0.07, lerp(q.ez, z, u), P.dx * P.c + r() + s * al, 0.25 + 0.9 * f * Math.random(), P.dz * P.c + r() - c * al,
        0.16 + 0.5 * f + 0.16 * Math.random(), 0.65 + 0.75 * f, 0.9, 0.35 + 0.5 * f);
    }
    if (n) { q.ex = x; q.ey = y; q.ez = z; }
    const duro = Math.abs(q.ln) * q.V; if (duro > 5 && Math.random() < dt * 42) ESTELA.pon(x, y + 0.12, z, P.dx * P.c * 0.6 + s * Math.sign(yr) * 3.4, 1.4 + 2.6 * Math.random(), P.dz * P.c * 0.6 - c * Math.sign(yr) * 3.4, 0.3 + 0.3 * Math.random(), 0.8, 7, 0.7);
  },
};
const surfWord = () => {
  const q = R.sw; if (!q) return '';
  const a = q.air ? 'AÉREO' : q.inT ? 'TUBO ' + q.tt.toFixed(1).replace('.', ',') + ' s' : q.tk > 0.5 ? 'EN EL TUBO' : q.foam && !q.arr ? 'EN LA ESPUMA' : q.tb >= 0.95 ? '¡TURBO!' : 'SURFEANDO';
  return q.mult > 1.05 ? a + ' · x' + q.mult.toFixed(1).replace('.', ',') : a;
};
