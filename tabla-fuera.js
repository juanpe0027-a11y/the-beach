'use strict';
// =====================================================================================
//  QUITARSE LA TABLA en el aire con el kite: pasarla por la espalda, lanzarla, enseñarla o volar tumbado con ella en la mano
// =====================================================================================
//  Se mantiene TABLA (T en el teclado) y sale de los pies; al soltar se vuelve a calzar. Deslizando el dedo al empezar se elige cuál:
//  sin deslizar, por la espalda (de una mano a la otra; si se aguanta, vuelve) · arriba, Superman · a un lado, al aire · abajo, en la mano.
//  Hay que tenerla puesta antes de tocar el agua: con ella en la mano es caída. Con un agarre no se puede, y al revés.
//  El estado va en R.air.tf = { k: cuál, f: cuánto está fuera (0 a 1), u: por dónde va, n: veces, t: aguantado }. Lo usan trucos.js
//  (vuela y cuenta), postura.js (cuerpo, tabla y pies) y sala.js (st.tf: así lo ven también los demás).
const TABF = (() => {
  const SACA = 0.4, CALZA = 0.42, AIRE = 1.75;
  // [nombre, segundos de cada vez, puntos, lo que pone el botón]
  const CUAL = [
    ['Por la espalda', 0.9, 520, 'ESPALDA'], ['Superman', 0.4, 460, 'SUPERMAN'],
    ['Tabla al aire', 0.9, 560, 'AL AIRE'], ['Board-off', 0.35, 300, 'EN LA MANO'],
  ];
  const AG = { on: false, dx: 0, dy: 0 }, M = new T.Matrix4(), q0 = new T.Quaternion(), q1 = new T.Quaternion();
  const X = V3(), Y = V3(), Z = V3(), P = V3(), v = V3(), w = V3();
  let puesta = true, btn = null, visto = '';
  const suave = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const pulsa = () => AG.on || !!IN.kb.KeyT;
  function cual() {
    const x = AG.on ? AG.dx / 20 : 0, y = AG.on ? -AG.dy / 20 : (IN.kb.ArrowUp ? 1 : 0) - (IN.kb.ArrowDown ? 1 : 0), l = AG.on ? x : (IN.kb.ArrowRight ? 1 : 0) - (IN.kb.ArrowLeft ? 1 : 0);
    if (Math.hypot(l, y) < 1) return 0;
    return Math.abs(l) > Math.abs(y) ? 2 : y > 0 ? 1 : 3;
  }
  const veces = k => k === 0 || k === 2;   // los que se repiten si se aguanta

  // ---- en el aire, en cada fotograma
  function vuela(A, dt) {
    const quiere = pulsa() && !A.ag; let s = A.tf;
    if (!pulsa()) A.tfLibre = true;
    if (!s) { if (!quiere || !A.tfLibre || A.t < 0.12 || A.giro || A.lp || A.ra) return; if (A.falta < AIRE) { A.tfLibre = false;
      say('FALTA ALTURA', 'info', 0.7);
      return; } s = A.tf = { k: cual(), f: 0, u: 0, n: 0, t: 0, e: 0 }; A.tfLibre = false; sfxBurst(0.12, 1400, 500, 0.12); }
    s.e += dt; if (quiere && s.e < 0.15) s.k = cual();
    const paso = dt / CUAL[s.k][1];
    if (quiere) {
      s.f = Math.min(1, s.f + dt / SACA); if (s.f < 1) return;
      const a = Math.floor(s.u); s.u = veces(s.k) ? s.u + paso : Math.min(1, s.u + paso); s.t += dt;
      if (Math.floor(s.u) > a) { s.n++; TRUCO.brilla(); }
      return;
    }
    // al soltar: acaba la que lleva, o la deshace si apenas ha empezado, y a los pies
    const r = s.u - Math.floor(s.u);
    if (veces(s.k) && r > 0) {
      const vale = s.k === 2 || r > 0.35, b = Math.floor(s.u); s.u += vale ? paso * 1.15 : -paso * 1.4;
      if (vale && Math.floor(s.u) > b) { s.u = b + 1; s.n++; } else if (!vale && s.u <= b) s.u = b;
      return;
    }
    if (!veces(s.k) && s.u > 0) s.u = Math.max(0, s.u - paso * 1.6);
    s.f -= dt / CALZA; if (s.f > 0) return;
    A.tf = null; sfxThump(180, 0.1, 0.14);
    if (s.n && (veces(s.k) || s.t > 0.3)) { (A.fuera ||= []).push({ k: s.k, n: s.n, t: s.t }); say('¡CALZADA!', 'clean', 0.6); }
  }
  // lo que se tarda desde ahora en tenerla otra vez en los pies
  const queda = s => s.f * CALZA + (veces(s.k) && s.u % 1 ? 1 - s.u % 1 : 0) * CUAL[s.k][1];
  // al tocar el agua: los nombres y los puntos; devuelve cuánto de mal se cae
  function cuenta(A, N) {
    let pts = 0; for (const g of A.fuera || []) {
      const doble = veces(g.k) && g.n > 1;
        N.push((doble ? ['', '', 'Doble ', 'Triple '][Math.min(g.n, 3)] : '') + (doble ? CUAL[g.k][0].toLowerCase() : CUAL[g.k][0]));
      pts += CUAL[g.k][2] * (veces(g.k) ? g.n : 1) + (veces(g.k) ? 0 : Math.min(g.t, 2) * 140);
    }
    return { pts, mal: A.tf ? A.tf.f > 0.35 ? 9 : 0.5 : 0 };
  }

  // ---- dónde está la tabla, vista desde el cuerpo (+x el lado de delante, +z hacia los dedos, el suelo en y = 0). Devuelve q: 0 en una mano, 1 en la otra
  function sitio(s) {
    const n = Math.floor(s.u), r = suave(s.u - n), q = s.k === 0 ? n % 2 ? 1 - r : r : 0;
    let a = Math.PI * q, cx = 0.45, cz = 0.36, y = 0.84, giro = 0;
    if (s.k === 1) { const e = suave(s.u); cx += 0.2 * e; y += 0.3 * e; }
    if (s.k === 3) { const e = suave(s.u); cx += 0.22 * e; y += 0.34 * e; a -= 0.35 * e; }
    if (s.k === 2) { const t = s.u - n; y += 4.6 * t * (1 - t); cx += 0.2 * Math.sin(Math.PI * t); giro = TAU * t; }
    P.set(-Math.cos(a) * cx, y, -Math.sin(a) * cz - 0.12);
    X.set(Math.sin(a), 0, -Math.cos(a)); Y.set(Math.cos(a), 0, Math.sin(a)); Z.crossVectors(X, Y); M.makeBasis(X, Y, Z); q1.setFromRotationMatrix(M);
    if (giro) q1.multiply(q0.setFromAxisAngle(v.set(1, 0, 0), giro));
    return q;
  }
  // coloca la tabla: b, la tabla; c, el cuerpo (los dos cuelgan de lo mismo)
  const Q = new T.Quaternion(), IDEN = new T.Quaternion();
  function tabla(b, c, s) {
    if (!s) { if (b === boardGroup && !puesta) { b.position.set(0, 0, 0); b.quaternion.identity(); puesta = true; } return; }
    if (b === boardGroup) puesta = false;
    sitio(s); const e = suave(s.f), sb = Math.cos(c.rotation.y) >= 0 ? 1 : -1, bulto = Math.sin(Math.PI * e);
    const lado = Math.sign(P.x) || -1; if (sb < 0) q1.multiply(q0.setFromAxisAngle(v.set(0, 1, 0), Math.PI));
    c.updateMatrix(); P.applyMatrix4(c.matrix); Q.copy(c.quaternion).multiply(q1);
    b.position.set(0, 0, 0).lerp(P, e); v.set(lado * 0.3 * bulto, -0.05 * bulto, 0.12 * bulto).applyQuaternion(c.quaternion); b.position.add(v);
    b.quaternion.copy(IDEN).slerp(Q, e);
  }

  // ---- la figura en el aire con la tabla puesta: estirado y echado atrás, una pierna recta y la otra recogida. s: hacia qué lado navega
  const tronco = (J, hx, hy, hz, cx, cy, cz, baja, k) => {   // baja: cuánto cae el hombro del lado +x
    for (const [n, x, y, z] of [['hF', hx + 0.1, hy, hz], ['hB', hx - 0.1, hy, hz], ['ch', cx, cy, cz], ['sF', cx + 0.18, cy + 0.04 - baja, cz + 0.02], ['sB', cx - 0.18, cy + 0.04 + baja, cz + 0.02],
      ['hd', cx + (cx - hx) * 0.35, cy + 0.27, cz + 0.07]]) J[n].lerp(w.set(x, y, z), k);
  };
  function aire(J, A, s) {
    const e = smooth(0.05, 0.4, A.t) * (A.tr ? smooth(0.1, 0.5, A.falta) : 1), c = A.enc || 0;
    tronco(J, s * 0.13 * (1 - c), 0.82 - 0.2 * c, -0.24, s * 0.27 * (1 - c), 1.24 - 0.26 * c, -0.44 + 0.16 * c, s * 0.06 * (1 - c), e);
  }
  // con la mano en la tabla: el pecho cae hacia ella, la pierna de ese lado se recoge y la otra se estira
  function agarre(J, k, g, canto, s) {
    const l = Math.abs(g.x) < 0.2 ? -s : Math.sign(g.x), talon = canto < 0;
    if (talon) tronco(J, l * 0.1, 0.52, 0.08, l * 0.24, 0.8, -0.24, l * 0.09, k); else tronco(J, l * 0.17, 0.52, -0.27, l * 0.3, 0.78, 0.06, l * 0.09, k);
  }

  // ---- el cuerpo: colgado del arnés, las piernas sueltas, una mano en la barra y la otra con la tabla
  const PONE = {}; for (const k of ['hB', 'hF', 'kB', 'kF', 'fB', 'fF', 'ch', 'hd', 'sB', 'sF', 'aB', 'aF', 'eB', 'eF', 'toeB', 'toeF']) PONE[k] = V3();
  const BARRA = V3();
  function codo(E, S, H, hx, hy, hz) {   // el codo, para que el brazo llegue justo: brazo 0,29 y antebrazo 0,27
    v.subVectors(H, S); const d = clamp(v.length(), 0.12, 0.55); v.normalize();
    const a = (0.29 * 0.29 - 0.27 * 0.27 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, 0.29 * 0.29 - a * a));
    w.set(hx, hy, hz); w.addScaledVector(v, -w.dot(v)).normalize(); E.copy(S).addScaledVector(v, a).addScaledVector(w, h);
  }
  function cuerpo(J, s, t) {
    const e = suave(s.f), G = PONE, q = sitio(s), tu = s.k === 1 ? 1.15 * suave(s.u) : 0, pat = Math.sin(t * 5) * 0.05, sub = s.k === 2 ? 1 : 0.6;
    G.hF.set(0.1, 0.76, -0.12); G.hB.set(-0.1, 0.76, -0.12); G.ch.set(0.02, 1.18, -0.3); G.sF.set(0.21, 1.21, -0.28); G.sB.set(-0.17, 1.23, -0.28);
      G.hd.set(0.04, 1.45, -0.25);
    G.kF.set(0.12, 0.62 + 0.05 * sub, 0.26 + pat); G.kB.set(-0.07, 0.36, 0.06 - pat); G.fF.set(0.09, 0.27, -0.02 + pat); G.fB.set(-0.09, -0.04, 0.04 - pat);
    if (s.k === 1) { G.kF.set(0.13, 0.36, -0.06); G.kB.set(-0.13, 0.35, -0.03); G.fF.set(0.13, -0.05, -0.18 + pat); G.fB.set(-0.13, -0.06, -0.15 - pat); }
    BARRA.set(0.02, 1.24, 0.2); J.bar.copy(BARRA); J.barK = e;
    if (tu) for (const k in G) {   // tumbado boca abajo, estirado detrás de la barra
      if (k[0] === 'a' || k[0] === 'e' || k[0] === 't') continue; const y = G[k].y - 1.2, z = G[k].z + 0.15;
        G[k].y = 1.2 + y * Math.cos(tu) - z * Math.sin(tu); G[k].z = -0.15 + y * Math.sin(tu) + z * Math.cos(tu);
    }
    if (tu) J.bar.copy(BARRA.set(0.02, 1.2 + 0.05 * tu, 0.3));
    for (const l of ['F', 'B']) { v.subVectors(G['f' + l], G['k' + l]).normalize();
      G['toe' + l].copy(G['f' + l]).add(w.set(l === 'F' ? 0.02 : -0.02, 0.02, 0.13)).addScaledVector(v, 0.06); }
    // las manos: la que tiene la tabla va al asa; la otra, a la barra. En el cambio, las dos en la tabla
    v.copy(P).addScaledVector(Y, 0.055); const asa = X.copy(v), con = (l, k) => G['a' + l].copy(BARRA).lerp(asa, k);
    let kB = 1 - smooth(0.52, 0.72, q); const kF = smooth(0.28, 0.48, q);
    if (s.k === 2) { const r = s.u - Math.floor(s.u), r1 = smooth(0.14, 0.24, r) * (1 - smooth(0.76, 0.86, r));
      if (r1 > 0) asa.lerp(w.set(-0.5, 1.28, 0.02), r1); }
    con('B', kB); con('F', kF); G.aB.x -= 0.09 * (1 - kB); G.aF.x += 0.09 * (1 - kF);
    codo(G.eB, G.sB, G.aB, -1, -0.5, -0.5); codo(G.eF, G.sF, G.aF, 1, -0.5, -0.5);
    // la mano sale ya hacia la tabla mientras esta sube
    for (const k in G) if (J[k]) J[k].lerp(G[k], e);
    const suelta = s.k === 2 ? smooth(0.12, 0.2, s.u % 1) * (1 - smooth(0.78, 0.86, s.u % 1)) : 0; J.gB = 1 - 0.7 * suelta * e;
    J.fw.lerp(w.set(0, 0, 1), e).normalize();
  }
  // las rodillas, para que el pie quede justo en su atadura y no asome por debajo de la tabla: muslo y espinilla del muñeco
  let LP = null; const F0 = V3();
  function pies(J, k) {
    if (!HUMAN) return; const b = HUMAN.b;
    if (!LP || LP.h !== HUMAN) { const d = (p, q) => p.getWorldPosition(v).distanceTo(q.getWorldPosition(w));
      LP = { h: HUMAN, m: d(b.LeftUpLeg, b.LeftLeg), e: d(b.LeftLeg, b.LeftFoot) }; }
    for (const l of ['F', 'B']) {
      const H = J['h' + l], K = J['k' + l]; J['f' + l].y += 0.03 * k; J['toe' + l].y += 0.03 * k; F0.copy(J['f' + l]); v.subVectors(F0, H);
        const d = clamp(v.length(), 0.2, LP.m + LP.e - 0.005); v.normalize();
      const a = (LP.m * LP.m - LP.e * LP.e + d * d) / (2 * d), h = Math.sqrt(Math.max(0, LP.m * LP.m - a * a));
      w.set(0.3 * (Math.cos(R.yaw) >= 0 ? 1 : -1) + (l === 'F' ? 0.12 : -0.12), 0.35, 1);
        // las dos rodillas miran hacia el mismo lado: abiertas parecía una sentadilla
      w.addScaledVector(v, -w.dot(v)).normalize(); X.copy(H).addScaledVector(v, a).addScaledVector(w, h); K.lerp(X, k);
    }
  }

  // ---- lo que va a la sala, y de vuelta
  const net = () => { const s = R.state === 'air' && R.air && R.air.tf; return s ? [s.k, Math.round(s.f * 100) / 100, Math.round(s.u * 100) / 100] : null; };
  const lee = a => a ? { k: CUAL[a[0]] ? a[0] : 0, f: clamp(a[1], 0, 1), u: clamp(a[2], 0, 50) } : null;

  // ---- el botón
  function monta() {
    btn = document.createElement('button'); btn.id = 'bTf'; btn.textContent = 'TABLA'; $('hud').appendChild(btn); let p = null;
    btn.addEventListener('pointerdown', e => {
      e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch (r) { /* un dedo de mentira, en las pruebas */ }
      p = { id: e.pointerId, x: e.clientX, y: e.clientY }; Object.assign(AG, { on: true, dx: 0, dy: 0 });
    });
    btn.addEventListener('pointermove', e => { if (p && e.pointerId === p.id) { AG.dx = e.clientX - p.x; AG.dy = e.clientY - p.y; } });
    for (const n of ['pointerup', 'pointercancel']) btn.addEventListener(n, e => { if (p && e.pointerId === p.id) { p = null; AG.on = false; } });
  }
  function tick() {
    if (!btn) monta();
    const A = R.air, on = GAME.running && GAME.mode === 'kite' && R.state === 'air' && A && A.tr, s = on && A.tf;
    const ya = s && A.falta < queda(s) + 0.4, est = !on ? '' : 'v' + (s ? ' on' : '') + (ya ? ' ya' : '') + '|' + (ya ? 'SUELTA' : s ? CUAL[s.k][3] : 'TABLA');
    if (!on) AG.on = false; if (est === visto) return; visto = est;
    const [c, tx] = est.split('|'); btn.className = c; if (tx) btn.textContent = tx;
  }
  return { CUAL, vuela, cuenta, cuerpo, aire, agarre, tabla, codo, pies, net, lee, tick, AG };
})();
