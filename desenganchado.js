'use strict';
// =====================================================================================
//  LOS TRUCOS DESENGANCHADO: el raley y sus cinco variantes, como en el vídeo que mandó Juanpe
// =====================================================================================
//  Se suelta el lazo del arnés y la cometa te estira entero: el cuerpo en horizontal, los brazos hacia la barra y la tabla arriba, detrás de
//  la espalda. Un toque a RALEY (Y en el teclado) y el truco se hace solo, de una vez y sin prisa; deslizando el dedo se elige cuál:
//  sin deslizar, Blind Judge (cae de espaldas) · a un lado, 313 (vuelta entera pasándose la barra) · al otro, Front to Blind ·
//  arriba, Front Mobe (mortal adelante y vuelta con pase de barra) · abajo, Back Mobe (lo mismo, hacia atrás).
//  Los que caen de espaldas acaban en el agua: media vuelta más, con la barra por detrás, y a navegar (R.pasa).
//  El estado va en R.air.ra = { k: cuál, p: por dónde va (0 a 1) }. Lo usan trucos.js, fisica.js (el giro), postura.js y sala.js (st.ra).
const RAL = (() => {
  // [nombre, puntos, mortal (−1 adelante, 1 atrás), cuánto gira de pie, cuándo empieza a girar, lo que pone el botón]
  const CUAL = [
    ['Blind Judge', 700, 0, Math.PI, 0.54, 'BLIND JUDGE'], ['313', 900, 0, TAU, 0.46, '313'], ['Front Mobe', 1150, -1, TAU, 0.52, 'FRONT MOBE'],
    ['Back Mobe', 1150, 1, TAU, 0.52, 'BACK MOBE'], ['Front to Blind', 950, -1, Math.PI, 0.6, 'FRONT TO BLIND'],
  ];
  const LARGO = 2.05, MINIMO = 1.85, TUMBA = 1.42, PASE = 0.85;   // segundos del truco, aire que hace falta, cuánto se tumba y la media vuelta en el agua
  const HP2 = Math.PI / 2, AG = { on: false, dx: 0, dy: 0 }, M = new T.Matrix4(), q0 = new T.Quaternion(), EX = V3(1, 0, 0), v = V3(), w = V3(), F = V3();
  let btn = null, visto = '', movida = false;
  const S5 = x => { x = clamp(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };   // arranca y frena sin golpes
  const tramo = (p, a, b) => S5((p - a) / (b - a)), pulsa = () => AG.on || !!IN.kb.KeyY;
  // cómo va el cuerpo: tumba (0 de pie, 1 en horizontal), mortal y giro de pie, en radianes
  function donde(s, o = {}) {
    const c = CUAL[s.k], m = c[2]; if (s.w) { o.e = o.r = 0; o.g = Math.PI * (1 + S5(s.p)); return o; }
    o.e = m ? tramo(s.p, 0, 0.2) * (1 - tramo(s.p, 0.3, 0.55)) : tramo(s.p, 0, 0.27) * (1 - tramo(s.p, 0.46, c[3] === TAU ? 0.74 : 0.88));
    o.r = m * TAU * tramo(s.p, 0.16, 0.74); o.g = c[3] * tramo(s.p, c[4], 0.95); return o;
  }
  function cual() {
    const x = AG.on ? AG.dx / 20 : (IN.kb.ArrowRight ? 1 : 0) - (IN.kb.ArrowLeft ? 1 : 0), y = AG.on ? -AG.dy / 20 : (IN.kb.ArrowUp ? 1 : 0) - (IN.kb.ArrowDown ? 1 : 0);
    if (Math.hypot(x, y) < 1) return 0; return Math.abs(y) > Math.abs(x) ? y > 0 ? 2 : 3 : x > 0 ? 1 : 4;
  }
  const D = {};
  // en el aire, en cada fotograma. Con un truco de estos no se hace otro a la vez
  function vuela(A, dt) {
    let s = A.ra; if (!pulsa()) A.raLibre = true;
    if (!s) {
      if (!pulsa() || !A.raLibre || A.t < 0.1 || A.giro || A.lp || A.tf || A.ag) return; A.raLibre = false;
      if (A.falta < MINIMO) { say('FALTA ALTURA', 'info', 0.7); return; }
      s = A.ra = { k: cual(), p: 0, e: 0, D: Math.min(LARGO, A.falta * 0.92) }; sfxBurst(0.16, 900, 300, 0.12);
    }
    s.e += dt; if (s.e < 0.16 && pulsa()) s.k = cual();   // al principio aún se puede cambiar deslizando
    if (s.p < 1) { s.p = Math.min(1, s.p + dt / s.D); if (s.p === 1) { s.ya = true; TRUCO.brilla(); (A.ras ||= []).push(s.k);
      if (CUAL[s.k][3] === TAU) A.ra = null; } }
    if (!s.tiro && s.p > 0.1) { s.tiro = true; R.v += 2; sfxBurst(0.3, 700, 200, 0.2); }   // el tirón
    A.des = !!A.ra; A.tx = TUMBA * donde(s, D).e; A.tz = 0;
  }
  // la cometa en potencia: al empezar baja y se queda delante, casi a su altura, con las líneas en línea con los brazos; al ponerse de pie vuelve a subir
  function potencia() {
    const s = R.air && R.air.ra; if (!s) return null;
      const p = s.p, sube = S5((p - 0.55) / 0.4), d = WIND.D, e = WIND.E0, lx = -Math.sin(R.h) * R.s, lz = Math.cos(R.h) * R.s;
    const x = clamp(Math.atan2(lx * e.x + lz * e.z, lx * d.x + lz * d.z) / (Math.PI / 3), -0.55, 0.55), lado = Math.sign(x) || 1;
      // enfrente de su pecho, sin salirse de la ventana
    return { x: lerp(x, lado * 0.5, sube), el: lerp(0.14, 0.95, sube), k: p < 0.3 ? 5.5 : 7, psi: p < 0.24 ? lado * 2.7 : lerp(lado * HP2, lado * 0.45, sube) };
  }
  const giro = A => A.ra ? donde(A.ra, D) : null;
  function cuenta(A, N) {
    let pts = 0; for (const k of A.ras || []) { N.push(CUAL[k][0]); pts += CUAL[k][1]; }
    const s = A.ra; return { pts, mal: s && !s.ya ? s.p > 0.9 ? 0.5 : 9 : 0 };
  }
  const cae = A => { const s = A.ra; R.pasa = s && s.ya ? { k: s.k, p: 0, w: 1 } : null; };   // cayó de espaldas: le queda media vuelta

  // ---- la figura. La tabla cuelga de los pies: con las rodillas dobladas sube detrás de la espalda
  const TB = e => { const b = 1.12 * e; P0.set(0, 0.2 * e, -0.36 * e); q0.setFromAxisAngle(EX, b); }, P0 = V3();
  function cuerpo(J, s) {
    const { e, g } = donde(s, D), o = s.w ? 1 - S5(s.p * 3 - 2) : S5(s.p * 6), pon = (n, x, y, z) => J[n].lerp(v.set(x, y, z), o), dob = Math.sin(Math.PI * clamp(Math.abs(D.r) / TAU, 0, 1));
    const hy = 0.84 - 0.1 * dob, cy = lerp(1.24, 1.3, e) - 0.2 * dob, cz = lerp(-0.13, 0.02, e) + 0.1 * dob, hz = lerp(-0.1, 0.1, e) - 0.1 * dob;
      // tumbado, la espalda arqueada
    pon('hF', 0.1, hy, hz); pon('hB', -0.1, hy, hz); pon('ch', 0, cy, cz); pon('sF', 0.19, cy + 0.05, cz + 0.02); pon('sB', -0.19, cy + 0.05, cz + 0.02);
      pon('hd', 0, cy + 0.27, cz + 0.05 + 0.03 * e);
    TB(e); for (const n of ['fF', 'fB', 'toeF', 'toeB']) { v.copy(J[n]).applyQuaternion(q0).add(P0); J[n].lerp(v, o); }
    // la barra se queda donde tira la cometa: si él gira, le pasa por el costado y por detrás de la espalda
    const a = g % TAU, det = (1 - Math.cos(a)) / 2, rad = lerp(0.42, 0.25, det) * (1 - 0.6 * e), c = Math.cos(a), si = Math.sin(a);
    J.bar.set(-si * rad, lerp(lerp(1.24, 0.98, det), cy + 0.56, e), lerp(cz * det - 0.02, cz + 0.1, e) + c * rad); J.barK = o;
    const suF = smooth(0.2, 0.32, a / Math.PI) * (1 - smooth(0.82, 0.94, a / Math.PI)), suB = smooth(1.04, 1.16, a / Math.PI) * (1 - smooth(1.66, 1.8, a / Math.PI));   // la mano que va suelta
    for (const [H, l, su] of [['aF', 1, suF], ['aB', -1, suB]]) {
      F.set(l * 0.52, cy - 0.12, cz + 0.12); w.copy(J.bar).add(v.set(l * 0.15 * c, 0, l * 0.15 * si)); w.lerp(F, su); J[H].lerp(w, o);
    }
    TABF.codo(J.eF, J.sF, J.aF, 1, -0.5, -0.4); TABF.codo(J.eB, J.sB, J.aB, -1, -0.5, -0.4);
  }
  // la tabla, en su sitio bajo los pies. b: la tabla; c: el cuerpo
  function tabla(b, c, s) {
    if (!s || s.w) { if (b === boardGroup && movida) { b.position.set(0, 0, 0); b.quaternion.identity(); movida = false; } return; }
    if (b === boardGroup) movida = true; TB(donde(s, D).e); b.position.copy(P0).applyQuaternion(c.quaternion);
      b.quaternion.copy(c.quaternion).multiply(q0).multiply(M1Q.copy(c.quaternion).invert());
  }
  const M1Q = new T.Quaternion();
  // la dirección de la barra: cruzada a las líneas, con la roja a su izquierda
  const cruza = (z, o) => { o.set(-z.z, 0, z.x); return o.lengthSq() < 1e-6 ? o.set(1, 0, 0) : o.normalize(); };
  // en el agua, después de caer de espaldas
  function agua(dt) { const s = R.pasa; if (!s) return 0; if (R.state !== 'ride' || (s.p += dt / PASE) >= 1) { R.pasa = null; return 0;
    } return donde(s, D).g; }

  const net = () => { const s = R.state === 'air' ? R.air && R.air.ra : R.pasa; return s ? [s.k, Math.round(s.p * 100) / 100, s.w ? 1 : 0] : null; };
  const lee = a => a ? { k: CUAL[a[0]] ? a[0] : 0, p: clamp(a[1], 0, 1), w: a[2] ? 1 : 0 } : null;

  function monta() {
    btn = document.createElement('button'); btn.id = 'bRa'; btn.textContent = 'RALEY'; $('hud').appendChild(btn); let p = null;
    btn.addEventListener('pointerdown', e => {
      e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch (r) { /* un dedo de mentira, en las pruebas */ }
      p = { id: e.pointerId, x: e.clientX, y: e.clientY }; Object.assign(AG, { on: true, dx: 0, dy: 0 });
    });
    btn.addEventListener('pointermove', e => { if (p && e.pointerId === p.id) { AG.dx = e.clientX - p.x; AG.dy = e.clientY - p.y; } });
    for (const n of ['pointerup', 'pointercancel']) btn.addEventListener(n, e => { if (p && e.pointerId === p.id) { p = null; AG.on = false; } });
  }
  function tick() {
    if (!btn) monta(); const A = R.air, on = GAME.running && GAME.mode === 'kite' && R.state === 'air' && A && A.tr;
    const est = !on ? '' : 'v' + (A.ra ? ' on' : '') + '|' + (A.ra ? CUAL[A.ra.k][5] : 'RALEY'); if (!on) AG.on = false; if (est === visto) return;
      visto = est;
    const [c, tx] = est.split('|'); btn.className = c; if (tx) btn.textContent = tx;
  }
  return { CUAL, vuela, giro, potencia, cuenta, cae, cuerpo, tabla, cruza, agua, net, lee, tick, AG };
})();
