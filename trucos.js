'use strict';
// =====================================================================================
//  LOS TRUCOS EN EL AIRE: girar encogido y abrirse a tiempo, agarrar la tabla y dar la vuelta a la cometa
// =====================================================================================
//  Antes cada truco era un botón y el juego cerraba la vuelta solo. Ahora la vuelta es de quien juega, y es igual en todos los deportes:
//  - Girar con el kite y el wing: un empujón al círculo es UNA vuelta entera, lenta y redonda, que se cierra sola. De una en una: para otra se
//    suelta y se vuelve a empujar, y si no da tiempo a acabarla antes del agua, no empieza (vuelta). En el kite, el truco lo elige circulo.js.
//  - Girar en el surf y el wake: mantener el círculo encoge el cuerpo y gira rápido; al soltar se abre, frena y se planta si iba casi derecho. Soltar pronto es
//    seguro pero lento (hay que tener altura); soltar tarde es pasarse. Arriba y abajo, mortal; a los lados, giro; en diagonal, los dos.
//  - Agarre (en el wing; en el kite va en el círculo): un botón que se mantiene; deslizando el dedo se elige cuál. Agarrado se gira algo más deprisa, y hay que soltar antes de caer.
//  - Kiteloop: la barra a un lado hasta que la cometa da la vuelta y vuelve arriba; se suelta en lo verde. Antes, se queda sin fuerza.
//    Es hacia el lado en el que está la cometa; hacia el contrario, la cruza (circulo.js). Si se empieza alto es un megaloop: tira más y deja el cuerpo tumbado.
//  - La tabla fuera de los pies está en tabla-fuera.js, y los trucos con la barra suelta del arnés (raley), en desenganchado.js.
//  Lo usan fisica.js (kite y wing), olas.js (surf) y wake.js. Con TRUCO.on = false vuelven los botones: solo para comparar en la copia de prueba.
const TRUCO = (() => {
  const MEGA = 4.5, ABIERTO = 1.7, COGIDO = 3.4, FRENO = 28, ENTRA = 34, PLANTA = 0.5, VUELTA = 1.25, V0 = 0.8, V1 = 1.1, TUMBO = 1.45;
  const VEL = { kite: 6.4, wing: 7, surf: 7.4 };
  // agarre: [nombre, mano (F delante, B detrás), a lo largo de la tabla, hacia los dedos (+) o los talones (−), puntos]
  const AGARRES = {
    indy: ['Indy', 'B', -0.08, 0.2, 0], nose: ['Nose', 'F', 0.5, 0.06, 60], tail: ['Tail', 'B', -0.5, 0.06, 60],
    melon: ['Melon', 'F', 0.1, -0.2, 90], stale: ['Stalefish', 'B', -0.12, -0.2, 90],
  };
  // cómo se tuerce el cuerpo con cada agarre, para que la tabla suba hacia la mano: [hacia delante o atrás, punta arriba o abajo]
  // sin agarre va colgado del arnés, con las piernas por delante y la punta algo arriba
  const ESTILO = { indy: [-0.8, 0.22], nose: [-0.4, 0.72], tail: [-0.4, -0.62], melon: [0.22, 0.6], stale: [0.2, -0.55] }, SUELTO = [-0.3, 0.3];
  const S = { on: true, AGARRES };
  const AG = { on: false, dx: 0, dy: 0 };
  let pegado = false, D = null;
  const GIRO = 1.55, MINIMO = 1.3, SUBE = 0.28;   // lo que tarda una vuelta, el aire que hace falta, y la parte en que arranca y frena
  const eje = () => ({ a: 0, v: 0, dentro: false, limpio: false, limpias: 0, tarde: false });
  const resto = (o, paso) => { const g = o.a * (Math.sign(o.v) || 1), m = ((g % paso) + paso) % paso; return paso - m; };   // lo que falta para ir derecho
  const viaje = v => Math.max(0, (v * v - ABIERTO * ABIERTO) / (2 * FRENO));   // lo que aún se gira mientras se frena
  // ¿es el momento de soltar?
  function verde(o, paso) {
    const d = resto(o, paso) - viaje(o.v);
    return Math.abs(d) < PLANTA || Math.abs(o.a) > 0.9 * paso && Math.abs(d - paso) < PLANTA;   // recién empezado no cuenta: aún no hay vuelta
  }
  // un eje de giro: mete es -1, 0 o 1. Devuelve true cuando se planta después de dar alguna vuelta
  function gira(o, mete, dt, paso, vel, cogido) {
    if (mete) { o.v += clamp(mete * vel - o.v, -ENTRA * dt, ENTRA * dt); o.dentro = true; o.a += o.v * dt; return false; }
    if (!o.v) return false;
    if (o.dentro) {   // acaba de soltar: a tiempo, o ya metido en otra vuelta
      const va = paso - resto(o, paso); o.dentro = false; o.limpio = verde(o, paso); o.tarde = !o.limpio && Math.abs(o.a) > paso && va < 0.6 * paso;
    }
    const lento = cogido ? COGIDO : ABIERTO, sg = Math.sign(o.v);
    o.v = sg * Math.max(lento, Math.abs(o.v) - FRENO * dt);
    const n = Math.round(o.a / paso), e = n * paso - o.a;
    if (Math.abs(e) > PLANTA || Math.abs(o.v) > lento + 0.01) { o.a += o.v * dt; return false; }
    const s = 5 * dt; if (Math.abs(e) > s) { o.a += Math.sign(e) * s; return false; }
    o.a = n * paso; o.v = 0; if (n && o.limpio) o.limpias++;
    return n !== 0;
  }
  // el gesto se decide al empezar y no cambia hasta soltar: así el dedo puede moverse un poco sin estropear el truco
  function gesto(A, x, y) {
    const m = Math.hypot(x, y);
    if (m < 0.3) { A.libre = true; A.gesto = null; } else if (A.libre && !A.gesto && m > 0.45) {
      const g = Math.atan2(Math.abs(y), Math.abs(x)) / DEG; A.gesto = { r: g > 28 ? Math.sign(y) : 0, s: g < 62 ? -Math.sign(x) : 0 };
    }
    return A.gesto || { r: 0, s: 0 };
  }
  const tecla = (a, b) => (IN.kb[a] ? 1 : 0) - (IN.kb[b] ? 1 : 0);
  const agarra = () => AG.on || !!IN.kb.KeyG;
  function cual() {
    const x = AG.on ? AG.dx / 20 : tecla('ArrowRight', 'ArrowLeft'), y = AG.on ? -AG.dy / 20 : tecla('ArrowUp', 'ArrowDown');
    if (Math.hypot(x, y) < 1) return 'indy';
    return Math.abs(y) > Math.abs(x) ? y > 0 ? 'nose' : 'tail' : x < 0 ? 'melon' : 'stale';
  }

  // la vuelta entera: arranca y frena poco a poco, como la de verdad
  const redonda = p => { const k = 1 / (1 - SUBE);
    return p < SUBE ? k * p * p / (2 * SUBE) : p > 1 - SUBE ? 1 - k * (1 - p) * (1 - p) / (2 * SUBE) : k * (p - SUBE / 2); };
  const rueda = (A, s, o = A.roll) => A.giro = { o, s, a: o.a, p: 0, D: Math.min(GIRO, A.falta * 0.88) };
  function vuelta(A, g, dt) {
    let q = A.giro;
    if (!q) {
      if (!g || !A.gesto || A.usado === A.gesto || A.t < 0.1) return;
      A.usado = A.gesto;
      if (A.falta < MINIMO) { say('FALTA ALTURA', 'info', 0.7); return; }
      q = rueda(A, g.r || g.s, g.r ? A.roll : A.spin);
    }
    q.p = Math.min(1, q.p + dt / q.D); const a = q.a + q.s * TAU * redonda(q.p);
      q.o.v = q.p < 1 ? q.s * Math.max(0.1, Math.abs(a - q.o.a) / Math.max(dt, 1e-3)) : 0; q.o.a = a;
    A.enc = Math.sin(Math.PI * q.p); if (q.p === 1) { q.o.limpias++; A.giro = null; A.enc = 0; brilla(); }
  }

  // ---- kite y wing en el aire
  function vuela(A, dt, barraX, surf, barraY) {
    const kite = GAME.mode === 'kite', G = !!IN.kb.KeyG; A.falta = SALTO.falta(surf);
    if (!A.tr) Object.assign(A, { tr: true, roll: eje(), spin: eje(), libre: false, gesto: null, grabs: [], ag: null, lp: null, vueltas: 0, loops: 0, bLibre: false, vt: 0 });
    const bx = clamp(barraX + (IN.kb.KeyL ? 1 : 0), -1, 1), cg = A.grab > 0.7;
    if (kite) { CIRC.vuela(A, dt, bx, barraY || 0); vuelta(A, null, dt); } else {
      const x = IN.R.x + tecla('KeyE', 'KeyQ') + (G ? 0 : tecla('ArrowRight', 'ArrowLeft'));
      const y = IN.R.y + tecla('KeyW', 'KeyS') + (G ? 0 : tecla('ArrowUp', 'ArrowDown')), g = gesto(A, x, y);
      vuelta(A, Math.abs(y) >= Math.abs(x) ? { r: g.r || Math.sign(y), s: 0 } : { r: 0, s: g.s || -Math.sign(x) }, dt);
    }
    // el agarre: cuenta lo que se aguanta
    const cg0 = kite ? CIRC.agarra(A) : agarra() && cual(), quiere = !!cg0;
    if (quiere && !A.ag) A.ag = { k: cg0, t: 0 }; else if (quiere && A.ag.t < 0.15) A.ag.k = cg0;
    A.grab = lerp(A.grab, quiere ? 1 : 0, clamp(dt * 6, 0, 1));
    if (A.ag) { if (quiere) { if (cg) A.ag.t += dt; } else { guarda(A); A.ag = null; } }
    if (A.ag) A.agK = A.ag.k;
    { const e = ESTILO[A.agK] || [0, 0], k = A.grab, q = clamp(dt * 6, 0, 1), v = !kite || A.giro || A.lp && !A.lp.auto || A.ra || A.falta < 0.6 ? 0 : 1, l = v * (1 - k) * (1 - (A.tf ? A.tf.f : 0));
      A.tx = lerp(A.tx || 0, e[0] * k * v + SUELTO[0] * l, q); A.tz = lerp(A.tz || 0, e[1] * k * v + SUELTO[1] * l, q); }
    if (kite) { TABF.vuela(A, dt, CIRC.sujeta(A, 'tf')); RAL.vuela(A, dt); if (A.t < 0.3) A.y0 = Math.min(A.y0 ?? 1e9, R.y); }
    if (kite) bucle(A, dt, bx);
    A.tum = lerp(A.tum || 0, A.lp && A.lp.mega && !A.lp.auto ? smooth(0.3, 0.5, A.lp.f) * (1 - smooth(0.8, 1, A.lp.f)) : 0, clamp(dt * 7, 0, 1));
      // el tirón lo deja tumbado
    A.falta = SALTO.falta(surf); A.vt = Math.max(A.vt, A.falta);
  }
  const guarda = A => { if (A.ag && A.ag.t > 0.3) A.grabs.push({ k: A.ag.k, t: A.ag.t }); };

  // un truco del círculo con la barra girada: la cometa da una vuelta sola a la vez. mudo: el nombre del truco ya lo dice (S-Loop, KGB)
  function enlaza(A, s, mudo) { A.lp ||= { f: 0, s, n: 0, tiron: false, mega: R.y - A.y0 > MEGA }; Object.assign(A.lp, { auto: true, mudo });
    A.bLibre = false; }
  // el kiteloop: lp.f es la parte de la vuelta que lleva la cometa
  function bucle(A, dt, x) {
    const l = A.lp;
    if (!l) {
      if (Math.abs(x) < 0.5) A.bLibre = true;
        else if (A.bLibre && !A.giro && !A.tf && !A.ra && Math.abs(x) > 0.8 && A.t > 0.25 && Math.sign(x) === A.lado) A.lp = {
        f: 0, s: Math.sign(x), n: 0, tiron: false, mega: R.y - A.y0 > MEGA };
      return;
    }
    if (l.auto && A.ra) { const p = A.ra.p, q = p / 0.35; l.f = Math.max(l.f, p < 0.35 ? 0.5 * q * q * (3 - 2 * q) : 0.5 + 0.5 * (p - 0.35) / 0.55);
      } else l.f += dt / VUELTA;
    if (l.f > 0.4 && !l.tiron) {   // abajo del todo la cometa pega el tirón
      l.tiron = true; R.vy += 2.5; R.v += l.mega ? 5 : 3; A.lift += 0.25; sfxBurst(0.3, 700, 200, 0.2); say(l.n ? '¡OTRA VUELTA!' : '¡TIRÓN!', 'info', 0.7);
    }
    if (l.auto) {   // se cierra sola
      if (l.f >= 1) { A.lp = null; A.bLibre = false; A.loops++; if (!l.mudo) { A.vueltas++; if (l.mega) A.megas = (A.megas || 0) + 1; } }
      return;
    }
    if (Math.abs(x) > 0.5 && Math.sign(x) === l.s) { if (l.f > V1) { l.n++; A.vueltas++; l.f -= 1; l.tiron = false; } return; }
    A.lp = null; A.bLibre = false;   // para otra, primero al centro
    if (l.f >= V0) { A.vueltas++; A.loops++; if (l.mega) A.megas = (A.megas || 0) + 1; say(l.mega ? '¡MEGALOOP!' : 'KITELOOP', 'clean', 0.9); brilla();
      } else if (l.f > 0.15) {
      A.lift -= 0.45 * (1 - l.f); A.mal = true; if (l.tiron) R.vy -= 3.2; say('COMETA SIN FUERZA<small>aguanta la barra hasta lo verde</small>', 'info', 1.2);
    }
  }
  // cómo va el cuerpo con la cometa. Los mortales (back roll, front roll y los mobes) giran alrededor de las líneas, que le salen del arnés: siempre las tiene
  // delante del pecho y la tabla da la vuelta por fuera, sin cruzarlas. Para eso se echa atrás hasta quedar casi atravesado a ellas, y va de lado
  const LN = V3(), QL = new T.Quaternion(), EY = V3(0, 1, 0), QUE = new T.Quaternion();
  function coloca(A, ra) {
    const g = A.roll.a + (ra ? ra.r : 0), q = A.giro ? A.giro.p : 0;
    KITE.g.getWorldPosition(LN).sub(riderRoot.position).y -= 0.9; LN.applyQuaternion(QUE.setFromAxisAngle(EY, R.h)).normalize();
    const atras = Math.max(0, TUMBO - Math.acos(clamp(LN.y, -1, 1))) * smooth(0, 0.3, q) * (1 - smooth(0.7, 1, q));
    trick.rotation.set(-R.s * (atras + IMPULSO.salida(A) - 1.05 * (A.tum || 0) - (A.tx || 0)), A.spin.a + (ra ? ra.g : 0), A.tz || 0, 'YXZ');
    if (Math.abs(g % TAU) > 1e-3) trick.quaternion.premultiply(QL.setFromAxisAngle(LN, R.s * g));
  }
  // para updateKite: el camino de la cometa en el loop, un círculo que baja delante de ti hasta casi el agua y vuelve arriba
  function potencia() {
    const l = S.on && R.air && R.air.lp; if (!l) return S.on && R.air && R.air.tr ? CIRC.cometa() : null; const a = TAU * l.f, r = l.mega ? 0.58 : 0.48;
    return { x: l.s * 0.5 * Math.sin(a), el: 0.74 + r * Math.cos(a), k: 9, psi: Math.atan2(l.s * 0.5 * Math.cos(a), -r / 1.57 * Math.sin(a)) };
  }

  // para la cámara: de 0 a 1, cuánto acercarse
  let zoom = 0;
  function cerca(dt) {
    const A = R.state === 'air' && S.on ? R.air : null, si = A && A.tr && (!A.lp || A.lp.auto) && (A.roll.v || A.spin.v || A.grab > 0.2 || A.tf || A.ra);
    zoom = lerp(zoom, si ? 1 : 0, 1 - Math.exp(-dt * (si ? 5 : 3))); return zoom;
  }

  // ---- al tocar el agua: qué ha salido, cuánto vale y cuánto faltaba para ir derecho
  const VECES = ['', '', 'Doble ', 'Triple ', 'Cuádruple '];
  function torcido(o, paso) {
    const n = Math.round(o.a / paso), e = Math.abs(o.a - n * paso); return { n, e, pasado: o.tarde || o.dentro && Math.abs(o.a) > 1.1 * paso };
  }
  function cuenta(A, H) {
    const paso = TAU; guarda(A);
    const r = torcido(A.roll, TAU), s = torcido(A.spin, paso), w = r.e > s.e ? r : s, l = A.lp, N = []; let pts = H * 40, peor = w.e, por = '';
    if (w.e > 1.1) por = 'te faltaba vuelta: empieza antes o salta más alto';
    if (l && l.f > 0.15) { peor = 9; por = 'la cometa aún estaba dando la vuelta'; }
    if (A.grab > 0.7 || A.mal) peor = Math.max(peor, 0.5);   // con la mano en la tabla o la cometa sin fuerza se cae, pero feo
    if (r.n) { const v = Math.abs(r.n); N.push((VECES[Math.min(v, 4)]) + (r.n > 0 ? 'Back Roll' : 'Front Roll')); pts += v * 300 * (1 + 0.2 * (v - 1)); }
    if (s.n) { const v = Math.abs(s.n); N.push(v * 360 + ''); pts += v * 300; }
    if (A.vueltas) { N.push(VECES[Math.min(A.vueltas, 4)] + (A.megas ? 'Megaloop' : 'Kiteloop'));
      pts += A.vueltas * 400 + (A.megas || 0) * 300 + (A.vueltas - 1) * 300; }
    for (const g of A.grabs) { N.push(AGARRES[g.k][0] + (g.t > 1 ? ' largo' : '')); pts += 150 + Math.min(g.t, 2) * 130 + AGARRES[g.k][4]; }
    const f = TABF.cuenta(A, N); pts += f.pts; if (f.mal > peor) peor = f.mal; if (f.mal > 1) por = 'aún tenías la tabla en la mano: suelta el círculo antes';
    const u = RAL.cuenta(A, N); pts += u.pts; if (u.mal > peor) peor = u.mal; if (u.mal > 1) por = 'el raley aún no había acabado: empiézalo antes';
    pts += (A.roll.limpias + A.spin.limpias + A.loops) * 80; pts *= 1 + 0.2 * Math.max(0, N.length - 1);
    pegado = !!(A.libre && A.gesto);   // el dedo sigue en el círculo desde el truco: que no cambie el rumbo al caer
    return { N, pts: Math.round(pts), peor, por };
  }
  const suelto = () => { if (pegado && !(IN.R.on || tecla('ArrowRight', 'ArrowLeft') || tecla('ArrowUp', 'ArrowDown'))) pegado = false; return !pegado; };

  // ---- lo que se ve: una marca que gira contigo y, en verde, dónde hay que soltar
  const arco = (r, a, b) => {
    const p = q => (r * Math.sin(q)).toFixed(1) + ',' + (-r * Math.cos(q)).toFixed(1);
    return `M${p(a)} A${r},${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${p(b)}`;
  };
  function medidor(en) {
    en.insertAdjacentHTML('beforeend', `<svg class="trS" viewBox="-70 -70 140 140" aria-hidden="true"><circle r="66" class="rim"/>
      <circle r="66" class="ti" transform="rotate(-90)"/><path class="ve"/><g class="yo"><path d="M0,-30 V-54"/><circle cy="-56" r="8"/></g>
      <text y="-1"></text><text class="ab" y="12"></text></svg>`);
    const q = en.lastElementChild; return { q, ti: q.querySelector('.ti'), ve: q.querySelector('.ve'), yo: q.querySelector('.yo'), tx: q.querySelectorAll('text'), n: {} };
  }
  const pon = (M, k, el, at, v) => { if (M.n[k] !== v) { M.n[k] = v; if (at) el.setAttribute(at, v); else el.textContent = v; } };
  // o: el eje que se mira; queda: de 0 a 1, lo que falta para el agua
  function pinta(M, o, paso, queda, sola) {   // sola: la vuelta se cierra sin tener que soltar
    const v = o.v, sg = Math.sign(v) || 1, k = TAU / paso, ya = !!v && verde(o, paso) && o.dentro, t = viaje(v || 6.4);
    pon(M, 't', M.ti, 'stroke-dasharray', `${(415 * clamp(queda, 0, 1)).toFixed(0)} 415`);
    const a = sg > 0 ? [-(t + PLANTA) * k, -(t - PLANTA) * k] : [(t - PLANTA) * k, (t + PLANTA) * k];
    if (sola) pon(M, 'v', M.ve, 'd', ''); else if (!v || o.dentro) pon(M, 'v', M.ve, 'd', arco(56, a[0], a[1]));
    pon(M, 'y', M.yo, 'transform', `rotate(${Math.round(o.a * k / DEG)})`);
    pon(M, 'c', M.q, 'class', 'trS' + (ya ? ' ya' : '') + (v ? ' va' : ''));
    pon(M, 'x', M.tx[0], '', ya ? 'SUELTA' : sola && v ? 'GIRANDO' : o.dentro ? 'AGUANTA' : v ? 'ABIERTO' : 'GIRAR');
      pon(M, 'z', M.tx[1], '', v ? '' : sola ? 'una vuelta' : 'mantén y suelta');
  }
  const brilla = () => { if (!D) return; sfxThump(420, 0.12, 0.1); for (const c of [$('stR'), $('stL')]) { c.classList.remove('clav'); void c.offsetWidth; c.classList.add('clav'); } };
  function tick() {
    CIRC.tick();
    if (!D) {
      D = { R: medidor($('stR')), L: medidor($('stL')), n: {} };
      const b = document.createElement('button'); b.id = 'bAg'; b.textContent = 'AGARRE'; $('hud').appendChild(b); D.b = b;
      const e = document.createElement('div'); e.id = 'bucle'; e.hidden = true; e.innerHTML = '<i></i><b></b>'; $('hud').appendChild(e); D.e = e;
      let p = null; const fuera = q => { if (p && q.pointerId === p.id) { p = null; AG.on = false; b.classList.remove('on'); } };
      b.addEventListener('pointerdown', q => {
        q.preventDefault(); try { b.setPointerCapture(q.pointerId); } catch (r) { /* un dedo de mentira, en las pruebas */ }
        p = { id: q.pointerId, x: q.clientX, y: q.clientY }; Object.assign(AG, { on: true, dx: 0, dy: 0 }); b.classList.add('on');
      });
      b.addEventListener('pointermove', q => { if (p && q.pointerId === p.id) { AG.dx = q.clientX - p.x; AG.dy = q.clientY - p.y; } });
      for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, fuera);
    }
    const A = R.air, aire = S.on && GAME.running && R.state === 'air' && A && A.tr, q = GAME.mode === 'sup' && R.sw && R.sw.air, ola = S.on && GAME.running && q && q.tr;
    const est = (S.on ? 'tru' : '') + (aire ? ' vue' : '') + (ola ? ' vuS' : '');
    if (D.n.est !== est) { D.n.est = est; const c = $('hud').classList; c.toggle('tru', S.on); c.toggle('vue', !!aire); c.toggle('vuS', !!ola); }
    if (!aire) { AG.on = false; if (!D.e.hidden) D.e.hidden = true; suelto(); }
    if (aire) {
      const o = A.roll.v ? A.roll : A.spin.v ? A.spin : A.roll.a && !A.spin.a ? A.roll : A.spin;
      pinta(D.R, o, TAU, A.falta / (A.vt || 1), true);
      const w = A.ag ? AGARRES[A.ag.k][0].toUpperCase() : 'AGARRE'; if (D.b.textContent !== w) { D.b.textContent = w; D.b.classList.toggle('largo', w.length > 7); }
      const l = A.lp, on = !!l && !l.auto; if (D.e.hidden === on) D.e.hidden = !on;
      if (on) {
        const f = l.f / V1, ya = l.f >= V0; D.e.style.setProperty('--f', clamp(f, 0, 1).toFixed(3)); D.e.classList.toggle('ya', ya);
        const h = ya ? 'SUELTA LA BARRA' : 'AGUANTA LA BARRA'; if (D.e.lastChild.textContent !== h) D.e.lastChild.textContent = h;
      }
    }
    if (ola) { const o = q.flip_.v ? q.flip_ : q.spin_; pinta(D.L, o, o === q.flip_ ? TAU : Math.PI, q.queda); }
  }
  return Object.assign(S, { coloca, rueda, enlaza, eje, gira, verde, gesto, torcido, vuela, cuenta, potencia, cerca, suelto, tick, brilla, agarra, AG, VEL, viaje, medidor, pinta });
})();
