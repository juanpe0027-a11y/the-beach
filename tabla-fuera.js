'use strict';
// =====================================================================================
//  QUITARSE LA TABLA en el aire con el kite: pasarla por la espalda, lanzarla, enseñarla o volar tumbado con ella en la mano
// =====================================================================================
//  Lo elige circulo.js (el círculo a un lado y la barra): por la espalda (de una mano a la otra; si se aguanta, vuelve), Superman, al aire o en
//  la mano. Mientras se aguanta está fuera; al soltar se vuelve a calzar. Con un toque se hace una vez entera.
//  Hay que tenerla puesta antes de tocar el agua: con ella en la mano es caída. Con un agarre no se puede, y al revés.
//  El estado va en R.air.tf = { k: cuál, f: cuánto está fuera (0 a 1), u: por dónde va, n: veces, t: aguantado }. Lo usan trucos.js
//  (vuela y cuenta), postura.js (cuerpo, tabla y pies) y sala.js (st.tf: así lo ven también los demás).
const TABF = (() => {
  const SACA = 0.4, CALZA = 0.42;
  // [nombre, segundos de cada vez, puntos, lo que pone el botón]
  const CUAL = [
    ['Por la espalda', 0.9, 520, 'ESPALDA'], ['Superman', 0.4, 460, 'SUPERMAN'],
    ['Tabla al aire', 0.9, 560, 'AL AIRE'], ['Board-off', 0.35, 300, 'EN LA MANO'],
  ];
  const M = new T.Matrix4(), q0 = new T.Quaternion(), q1 = new T.Quaternion();
  const X = V3(), Y = V3(), Z = V3(), P = V3(), v = V3(), w = V3();
  let puesta = true;
  const suave = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const veces = k => k === 0 || k === 2;   // los que se repiten si se aguanta

  // ---- en el aire, en cada fotograma
  function saca(A, k) { A.tf = { k, f: 0, u: 0, n: 0, t: 0, e: 0 }; sfxBurst(0.12, 1400, 500, 0.12); }
  function vuela(A, dt, dedo) {   // dedo: sigue aguantando
    const s = A.tf; if (!s) return; s.e += dt;
    const quiere = dedo || !s.sale && (s.f < 1 || !veces(s.k) && s.t < 0.4 || veces(s.k) && s.u < 0.36); if (!quiere) s.sale = true;
      // un toque: una vez entera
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
  const BARRA = V3(), TW = V3();
  function codo(E, S, H, hx, hy, hz) {   // el codo, para que el brazo llegue justo: brazo 0,29 y antebrazo 0,27
    v.subVectors(H, S); const d = clamp(v.length(), 0.12, 0.55); v.normalize();
    const a = (0.29 * 0.29 - 0.27 * 0.27 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, 0.29 * 0.29 - a * a));
    w.set(hx, hy, hz); w.addScaledVector(v, -w.dot(v)).normalize(); E.copy(S).addScaledVector(v, a).addScaledVector(w, h);
  }
  function cuerpo(J, s, t) {
    const e = suave(s.f), G = PONE, q = sitio(s), tu = s.k === 1 ? 1.15 * suave(s.u) : 0, pat = Math.sin(t * 3.6) * 0.055, sub = s.k === 2 ? 1 : 0.6;
    G.hF.set(0.1, 0.76, -0.12); G.hB.set(-0.1, 0.76, -0.12); G.ch.set(0.02, 1.18, -0.3); G.sF.set(0.21, 1.21, -0.28); G.sB.set(-0.17, 1.23, -0.28);
      G.hd.set(0.04, 1.45, -0.25);
    G.kF.set(0.17, 0.56 + 0.05 * sub, 0.26 + pat); G.kB.set(-0.13, 0.5, 0.22 - pat); G.fF.set(0.13, 0.24, -0.04 + 2 * pat); G.fB.set(-0.12, 0.1, -0.12 - 2 * pat);
      // las dos rodillas dobladas, pataleando suave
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
    // al quitársela se encoge hasta el asa, la agarra y la sube con la mano; al calzarla, al revés
    const en = e < 0.4 ? smooth(0, 0.4, e) : 1 - smooth(0.4, 0.95, e), mano = q < 0.5 ? 'B' : 'F', ml = q < 0.5 ? -1 : 1, bul = Math.sin(Math.PI * e);
    TW.set(0, 0.13, 0).lerp(v.copy(P).addScaledVector(Y, 0.055), e).add(w.set((Math.sign(P.x) || -1) * 0.3 * bul, -0.05 * bul, 0.12 * bul));
    for (const k in G) if (J[k]) J[k].lerp(G[k], e);
    for (const k of ['hF', 'hB']) { J[k].y -= 0.16 * en; J[k].z -= 0.06 * en; }
    for (const k of ['ch', 'sF', 'sB', 'hd']) { J[k].y -= 0.34 * en; J[k].z += 0.24 * en; J[k].x += ml * 0.12 * en; }
    v.addVectors(J.hF, J.hB).multiplyScalar(0.5); w.subVectors(J.ch, v).normalize().multiplyScalar(0.5).add(v); w.y += 0.23; w.z += 0.07; J.hd.lerp(w, en);   // la cabeza sigue al tronco
    const H = J['a' + mano]; H.lerp(TW, smooth(0.08, 0.35, e) * (1 - smooth(0.9, 1, e)));
    { const O = q < 0.5 ? 'F' : 'B', b = J['a' + O]; b.x = lerp(b.x, -ml * 0.12, en); b.y -= 0.2 * en; b.z += 0.12 * en; J.bar.y -= 0.2 * en; J.bar.z += 0.12 * en;   // la otra sigue en la barra, delante
      codo(J['e' + mano], J['s' + mano], H, ml, 0.1, -0.5); codo(J['e' + O], J['s' + O], b, -ml, -0.6, -0.4); }
    const suelta = s.k === 2 ? smooth(0.12, 0.2, s.u % 1) * (1 - smooth(0.78, 0.86, s.u % 1)) : 0; J.gB = 1 - 0.7 * suelta * e;
    { const gi = s.k === 0 ? (q - 0.5) * 1.1 : -0.35; J.fw.lerp(w.set(Math.sin(gi), 0, Math.cos(gi)), e).normalize(); }   // el tronco se gira hacia la mano que la lleva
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

  return { CUAL, saca, queda, vuela, cuenta, cuerpo, aire, agarre, tabla, codo, pies, net, lee };
})();
