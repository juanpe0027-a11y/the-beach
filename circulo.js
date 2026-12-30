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
  const trozo = (x, y) => (Math.round(Math.atan2(x, y) / (Math.PI / 4)) + 8) % 8;
  // cómo está la barra: 0 centrada, 1 tirada, 2 girada (si viene girada desde antes de saltar no cuenta hasta pasar por el centro)
  function barra(A, x, y) { return A.lp && !A.lp.auto && A.lp.f < 0.45 || Math.abs(x) > 0.6 && A.bLibre ? 2 : y > 0.5 ? 1 : 0; }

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
    caida(A, dt, by); A.arriba = by < -0.4;
    const x = IN.R.x + clamp(tecla('ArrowRight', 'ArrowLeft') + tecla('KeyE', 'KeyQ'), -1, 1), y = IN.R.y + clamp(tecla('ArrowUp', 'ArrowDown') + tecla('KeyW', 'KeyS'), -1, 1);
    const m = Math.hypot(x, y), b = A.barra = barra(A, bx, by); let c = A.ci;
    if (m < 0.3) {
      if (c && !c.ya && A.t > 0.1) { c.ya = true; c.b = b; lanza(A, c, bx); }   // un toque muy corto también vale
      A.libre = true; if (c) c.dedo = false; A.gesto = null;
    } else if (A.libre && m > 0.5 && !(c && c.dedo)) A.gesto = c = A.ci = { t: 0, i: trozo(x, y), dedo: true, ya: false };
    if (!c) return;
    c.t += dt; c.e = (c.e || 0) + dt;
    if (!c.ya && A.t > 0.1) { c.i = trozo(x, y); if (c.t > 0.08) { c.ya = true; c.b = b; lanza(A, c, bx); } }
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
    const A = R.air, c = A && A.cae || 0; if (Math.abs(c) < 0.15) return null; const l = Math.sign(KITE.kx) || 1;
    return c > 0 ? { x: l * 0.55, el: 0.42, k: 3.5 * c, psi: l * 2.3 } : { x: l * 0.1, el: 1.36, k: 3 * -c, psi: l * 0.1 };
  }
  // al tocar el agua
  function toca(A) {
    const c = A.cae || 0; if (Math.abs(c) < 0.5) return ''; if (c > 0) { R.v = Math.max(R.v, A.v0); R.surge = 1; return 'EN POTENCIA'; }
    R.v = Math.min(R.v, A.v0 * 0.8); R.surge = 0; return 'CAÍDA SUAVE';
  }

  // ---- lo que se ve: el círculo partido en ocho, con el nombre de cada truco, que cambia con la barra
  let D = null, visto = [];
  function monta() {
    const p = (a, r) => (r * Math.sin(a)).toFixed(1) + ',' + (-r * Math.cos(a)).toFixed(1), H = Math.PI / 8; let s = '';
    for (let i = 0; i < 8; i++) { const a = i * 2 * H;
      s += `<path class="tz" d="M${p(a - H, 24)} L${p(a - H, 66)} A66,66 0 0 1 ${p(a + H, 66)} L${p(a + H, 24)} A24,24 0 0 0 ${p(a - H, 24)}Z"/>`; }
    for (let i = 0; i < 8; i++) { const [x, y] = p(i * 2 * H, i % 2 ? 48 : i % 4 ? 46 : 47).split(',');
      s += `<text x="${x}" y="${y}"><tspan></tspan><tspan></tspan></text>`; }
    $('stR').insertAdjacentHTML('beforeend', `<svg class="ciS" viewBox="-70 -70 140 140" aria-hidden="true"><circle r="66" class="rim"/>${s}
      <circle r="66" class="ti" transform="rotate(-90)"/><circle r="23" class="ce"/><text class="ba"><tspan x="0" y="-1.5">BARRA</tspan><tspan x="0" y="7"></tspan></text></svg>`);
    const q = $('stR').lastElementChild;
      D = { q, tz: q.querySelectorAll('.tz'), tx: [...q.querySelectorAll('text:not(.ba)')], ti: q.querySelector('.ti'), ba: q.querySelectorAll('.ba tspan') };
  }
  const pon = (k, v, f) => { if (visto[k] !== v) { visto[k] = v; f(v); } };
  function tick() {
    const A = R.air, on = TRUCO.on && GAME.running && GAME.mode === 'kite' && R.state === 'air' && !!A && A.tr;
    if (!D) { if (!on) return; monta(); }
    pon('on', !!on, v => $('hud').classList.toggle('ciR', v)); if (!on) return;
    const c = A.ci, act = A.giro || A.tf || A.ra || A.ag ? c : null, b = act ? c.b : A.barra || 0;
    pon('b', b, v => { D.q.setAttribute('class', 'ciS b' + v); TROZOS.forEach((t, i) => {
      const l = t[v][0], s = D.tx[i].children, x = D.tx[i].getAttribute('x'), y = +D.tx[i].getAttribute('y');
      for (let j = 0; j < 2; j++) { s[j].textContent = l[j] || ''; s[j].setAttribute('x', x); s[j].setAttribute('y', l.length > 1 ? y - 1 + 8 * j : y + 3); }
    }); });
    pon('i', act ? c.i : -1, v => D.tz.forEach((t, i) => t.classList.toggle('va', i === v)));
    pon('t', (415 * clamp(A.falta / (A.vt || 1), 0, 1)).toFixed(0), v => D.ti.setAttribute('stroke-dasharray', v + ' 415'));
    const ya = !!(A.tf && c.dedo && TABF.queda(A.tf) + 0.4 > A.falta || A.ag && c.dedo && A.falta < 0.45);   // hay que soltar ya
    pon('ya', ya, v => D.q.classList.toggle('ya', v));
    pon('c', ya ? '¡SUELTA!|YA' : 'BARRA|' + (!act && !b && A.arriba ? 'SUAVE' : BARRA[b]), v => v.split('|').forEach((w, i) => { D.ba[i].textContent = w; }));
  }
  return { TROZOS, vuela, cometa, toca, sujeta, agarra, tick };
})();
