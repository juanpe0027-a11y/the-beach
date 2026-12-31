'use strict';
// =====================================================================================
//  EL CÍRCULO DE TRUCOS DEL KITE: en el aire, todos los trucos salen del círculo derecho, y la barra decide de qué manera se hacen
// =====================================================================================
//  Se empuja hacia un lado y sale el truco: delante, raley · atrás, handle pass · a los lados, la tabla · en diagonal, mortales (arriba) y agarres (abajo).
//  La barra, en ese momento, elige la versión: centrada, la normal · tirada (en potencia), la desenganchada o la difícil · girada, con kiteloop
//  hacia ese lado. Lo que pone cada trozo del círculo cambia al mover la barra. Para otro truco se suelta y se vuelve a empujar.
//  La tabla y los agarres duran lo que se aguante el dedo (con un toque se hace uno entero); lo demás se hace solo.
//  Bajando, la barra también manda en la caída (caida): tirada, la cometa baja y se cae en potencia, con velocidad; empujada hacia arriba, la
//  cometa sube, frena la bajada y se cae despacio y suave.
//  La barra sola, girada hacia el lado contrario, cruza la cometa (cruza): el cuerpo se va detrás de ella girando por sotavento, y se cae navegando
//  hacia el lado al que apunta la cometa. Girada hacia su propio lado, sigue siendo el kiteloop.
//  Aquí solo se elige: el mortal y la cometa están en trucos.js, la tabla en tabla-fuera.js y lo desenganchado en desenganchado.js.
const CIRC = (() => {
  // por trozos, desde delante y como el reloj. Cada uno: [barra centrada, tirada, girada]; cada truco: [lo que pone, cuál es, su número o nombre]
  const TABLA = [['PASAR', 'TABLA'], 'tf', 0], LTAB = [['TABLA', '+LOOP'], 'tf', 3], LAG = [['MELON', '+LOOP'], 'ag', 'melon'];
  const TROZOS = [
    [[['RALEY'], 'ra', 5], [['BLIND', 'JUDGE'], 'ra', 0], [['S-LOOP'], 'ra', 6]],
    [[['BACK', 'ROLL'], 'g', 1], [['BACK', 'MOBE'], 'ra', 3], [['BACK', '+LOOP'], 'g', 1]],
    [TABLA, [['TABLA', 'AL AIRE'], 'tf', 2], LTAB],
    [[['INDY'], 'ag', 'indy'], [['NOSE'], 'ag', 'nose'], LAG],
    [[['HANDLE', 'PASS'], 'ra', 1], [['FRONT', 'MOBE'], 'ra', 2], [['KGB'], 'ra', 7]],
    [[['TAIL'], 'ag', 'tail'], [['STALE', 'FISH'], 'ag', 'stale'], LAG],
    [TABLA, [['SUPER', 'MAN'], 'tf', 1], LTAB],
    [[['FRONT', 'ROLL'], 'g', -1], [['FRONT', 'TO BLIND'], 'ra', 4], [['FRONT', '+LOOP'], 'g', -1]],
  ];
  const BARRA = ['NORMAL', 'POTENCIA', 'CON LOOP'], AIRE = { g: 1.3, tf: 1.75, ag: 0.8 }, LOOP = 1.5, TARDE = 0.3;
  const tecla = (a, b) => (IN.kb[a] ? 1 : 0) - (IN.kb[b] ? 1 : 0);
  // cómo está la barra: 0 centrada, 1 tirada, 2 girada (si viene girada desde antes de saltar no cuenta hasta pasar por el centro)
  function barra(A, x, y) { return A.lp && !A.lp.auto && A.lp.f < 0.45 || Math.abs(x) > 0.6 && (A.bLibre || A.cruT > 0) ? 2 : y > 0.5 ? 1 : 0; }

  function lanza(A, c, bx) {
    if (A.giro || A.tf || A.ra || A.ag || A.lp && (A.lp.auto || A.lp.f >= 0.45)) return;
    const [, que, k] = TROZOS[c.i][c.b], pide = Math.max(que === 'ra' ? RAL.minimo(k) : AIRE[que], c.b === 2 ? LOOP : 0);
    if (A.falta < pide) { say('FALTA ALTURA', 'info', 0.7); return; }
    c.va = que; c.k = k; c.e = 0;
    if (c.b === 2) TRUCO.enlaza(A, Math.sign(bx) || (A.lp ? A.lp.s : 1), que === 'ra');
    if (que === 'g') TRUCO.rueda(A, k); else if (que === 'tf') TABF.saca(A, k); else if (que === 'ra') RAL.empieza(A, k);
  }
  // en cada fotograma del salto. bx y by: la barra, a los lados y tirando
  function vuela(A, dt, bx, by) {
    cruza(A, dt, bx); caida(A, dt, by); A.arriba = by < -0.4;
    const x = IN.R.x + clamp(tecla('ArrowRight', 'ArrowLeft') + tecla('KeyE', 'KeyQ'), -1, 1), y = IN.R.y + clamp(tecla('ArrowUp', 'ArrowDown') + tecla('KeyW', 'KeyS'), -1, 1);
    const m = Math.hypot(x, y), b = A.barra = barra(A, bx, by); let c = A.ci;
    if (m < 0.3) {
      if (c && !c.ya && A.t > 0.1) { c.ya = true; c.b = b; lanza(A, c, bx); }   // un toque muy corto también vale
      A.libre = true; if (c) c.dedo = false; A.gesto = null;
    } else if (A.libre && m > 0.5 && !(c && c.dedo)) A.gesto = c = A.ci = { t: 0, i: RUEDA.trozo(x, y), dedo: true, ya: false };
    if (!c) return;
    c.t += dt; c.e = (c.e || 0) + dt;
    if (!c.ya && A.t > 0.1) { c.i = RUEDA.trozo(x, y); if (c.t > 0.08) { c.ya = true; c.b = b; lanza(A, c, bx); } }
    // la barra llega un pelo más tarde que el dedo: aún cuenta
    else if (c.va && b && !c.b && c.e < TARDE) {
      const n = TROZOS[c.i][b];
      if (c.va === 'ra' && n[1] === 'ra' && A.ra) { c.b = b; c.k = A.ra.k = n[2]; if (b === 2) TRUCO.enlaza(A, Math.sign(bx), true); }
        else if (b === 2 && !A.lp && c.va !== 'ra' && A.falta > LOOP) { c.b = b; TRUCO.enlaza(A, Math.sign(bx), false); }
    }
  }
  // ¿sigue el dedo aguantando la tabla (tf) o el agarre (ag)?
  const sujeta = (A, que) => !!(A.ci && A.ci.dedo && A.ci.va === que);
  const agarra = A => A.ci && A.ci.va === 'ag' && (A.ci.dedo && A.ci.ya || A.ag && A.ag.t < 0.45 || A.ci.e < 0.1) && A.falta > (A.ci.dedo ? 0 : 0.35) ? A.ci.k : null;

  // ---- cruzar la cometa en el aire. A.lado: el lado de la ventana donde se quiere (-1 izquierda, 1 derecha)
  function cruza(A, dt, bx) {
    if (!A.lado) {   // al despegar, el suyo; si ya la había cruzado antes de saltar, el lado en el que está
      A.lado0 = sideOfS(R.s); A.lado = Math.abs(KITE.kx) > 0.3 ? Math.sign(KITE.kx) : A.lado0; A.bT = 0; A.cruT = 0;
    }
    if (Math.abs(bx) < 0.4) A.gastada = false; else if (A.lp) A.gastada = true;   // la barra que ha hecho un loop no cruza hasta soltarla
    A.cruT = Math.max(0, A.cruT - dt);
    const s = Math.sign(bx), ocupa = A.lp || A.ra || A.giro || A.tf;
    A.bT = Math.abs(bx) > 0.55 && s !== A.lado && !ocupa && !A.gastada ? A.bT + dt : 0;
    if (A.bT > 0.12) { A.lado = s; A.cruT = 1.3; A.bLibre = false; A.bT = 0; }
    // en cuanto la cometa ha pasado, tira de él hacia el otro lado: gira por sotavento, a tiempo de caer con la tabla ya en su rumbo
    const e = angDiff(R.h, RUMBO.haciaLado(A.lado));
    if (A.lado === sideOfS(R.s) && Math.abs(e) < 1 && !A.vira || ocupa || KITE.kx * A.lado < 0.03) return;
    A.vira = true; const popa = angDiff(R.h, Math.atan2(WIND.D.z, WIND.D.x)), g = Math.abs(e) > 2.2 ? Math.abs(e) * (Math.sign(popa) || 1) : e;
    if (Math.abs(g) < 0.03) { A.vira = false; return; }
    R.h += Math.sign(g) * Math.min(Math.abs(g), dt * clamp(Math.abs(g) / Math.max(0.15, A.falta * 0.8), 1, 3.4));
  }

  // ---- la caída: A.cae va de -1 (suave, la cometa arriba) a 1 (en potencia, la cometa baja y delante)
  function caida(A, dt, by) {
    const libre = R.vy < 0 && !A.lp && !A.ra && A.maxY > 0.8, q = !libre ? 0 : by > 0.4 ? 1 : by < -0.4 ? -1 : 0;
    A.cae = lerp(A.cae || 0, q, clamp(dt * 5, 0, 1)); if (!libre) return;
    const s = Math.max(0, -A.cae), p = Math.max(0, A.cae);
    if (s) { R.vy += Math.max(0, -R.vy - 1.8) * 1.7 * s * dt; R.v *= 1 - 0.32 * s * dt; }
    if (p) { R.vy -= 1.2 * p * dt; R.v += 2.6 * p * dt; }
  }
  // dónde va la cometa mientras se cae así, para postura.js
  function cometa() {
    const A = R.air, c = A && A.cae || 0; const l = A && A.lado || Math.sign(KITE.kx) || 1;
    if (A && A.giro && c < 0.15) return { x: l * 0.4, el: 0.95, k: 2.4, psi: l * 0.5 };   // en los mortales, a media altura
    if (Math.abs(c) < 0.15) return A && A.cruT > 0 ? { x: l * 0.6, el: 0.95, k: 2.6, psi: l * 1.3 } : null;
    return c > 0 ? { x: l * 0.55, el: 0.42, k: 3.5 * c, psi: l * 2.3 } : { x: l * 0.1, el: 1.36, k: 3 * -c, psi: l * 0.1 };
  }
  // al tocar el agua
  function toca(A) {
    const c = A.cae || 0; if (Math.abs(c) < 0.5) return ''; if (c > 0) { R.v = Math.max(R.v, A.v0); R.surge = 1; return 'EN POTENCIA'; }
    R.v = Math.min(R.v, A.v0 * 0.8); R.surge = 0; return 'CAÍDA SUAVE';
  }

  // ---- lo que se ve: la rueda (rueda.js), con el nombre de cada truco, que cambia con la barra
  let W = null, puesta = false; const NOM = [0, 1, 2].map(b => TROZOS.map(q => q[b][0]));
  function tick() {
    const A = R.air, on = !!(TRUCO.on && GAME.running && GAME.mode === 'kite' && R.state === 'air' && A && A.tr);
    if (on !== puesta) { puesta = on; W ||= RUEDA.monta($('stR')); $('hud').classList.toggle('ciR', on); } if (!on) return;
    // si a medio truco se vuelve a empujar, ese empujón aún no es ningún truco (no tiene va): no se enciende
    const c = A.ci, act = c && c.va && (A.giro || A.tf || A.ra || A.ag) ? c : null, b = act ? c.b : A.barra || 0;
    const ya = !!(c && A.tf && c.dedo && TABF.queda(A.tf) + 0.4 > A.falta || A.ag && c.dedo && A.falta < 0.45);   // hay que soltar ya
    RUEDA.pinta(W, { N: NOM[b], m: b, i: act ? c.i : -1, ya, queda: A.falta / (A.vt || 1), centro: ya ? '¡SUELTA!|YA' : 'BARRA|' + (!act && !b && A.arriba ? 'SUAVE' : BARRA[b]) });
  }
  return { TROZOS, vuela, cometa, toca, sujeta, agarra, tick };
})();
