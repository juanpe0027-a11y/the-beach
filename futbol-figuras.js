'use strict';
// =====================================================================================
//  LAS FUTBOLISTAS EN MARCHA: coloca a las 22 donde dice PARTIDO (futbol.js) y les pone la postura: correr, chutar, meter el pie, estirarse,
//  cabecear, sacar con las manos y celebrar. También pinta el balón rodando y las señales del suelo.
//  Las que están lejos de la cámara cambian de postura menos veces y no llevan ojos ni sombra: en el móvil se nota.
// =====================================================================================
const FIGFUT = (() => {
  const { J: JJ, B, M, DUR, PAR, di } = PARTIDO, { g, Y } = CAMPO, D = [], W_ = { ...STILL };
  const a = V3(), b = V3(), qa = new T.Quaternion(), qb = new T.Quaternion(), Z1 = V3(0, 0, 1), seno = k => Math.sin(Math.PI * clamp(k, 0, 1));
  let n = 0;

  // ---- las señales: un aro bajo la tuya y otro, blanco, bajo la que recibiría el pase
  const aro = (r, c) => {
    const mt = new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8,
      polygonOffsetUnits: -16 });
    const m = new T.Mesh(new T.RingGeometry(r - 0.09, r, 40), mt);
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    m.renderOrder = 1;
    g.add(m);
    return m;
  };
  const YO = aro(0.62, 0xffd23d), EL = aro(0.55, 0xffffff);
  const flecha = new T.Mesh(new T.ConeGeometry(0.13, 0.24, 4), new T.MeshBasicMaterial({ color: 0xffd23d }));
  flecha.rotation.x = Math.PI;
  flecha.visible = false;
  g.add(flecha);

  // ---- las posturas, en el espacio del cuerpo: mira a +Z, su izquierda es +X; F es el lado izquierdo y B el derecho
  const pierna = (h, F, K, H, T_, x, y, z, k, punta = 0.1) => {
    F.lerp(a.set(x, y, z), k);
    kneeIK(H, F, h.thigh, h.shin, K);
    T_.lerp(b.set(F.x, F.y - 0.05 + punta * 0.4, F.z + 0.15), k);
  };
  const brazo = (A, E, x, y, z, ex, ey, ez, k) => {
    A.lerp(a.set(x, y, z), k);
    E.lerp(a.set(ex, ey, ez), k);
  };
  const dos = f => {   // los dos brazos a la vez, cada uno en su lado
    f(J.aF, J.eF, 1);
    f(J.aB, J.eB, -1);
  };
  function gesto(p, h, o) {
    const k = p.at / DUR[p.act];
    let gira = 0, sube = 0;
    if (p.act === 1 || p.act === 2) {   // la pierna derecha va atrás, golpea y sube
      const w = smooth(0, 0.12, k) * (1 - smooth(0.7, 1, k)), f = p.act === 1 ? 1 : 0.62, s = smooth(0.12, 0.42, k), u = smooth(0.42, 0.62, k);
      pierna(h, J.fB, J.kB, J.hB, J.toeB, -0.1, lerp(lerp(0.42 * f, 0.14, s), 0.55 * f, u), lerp(lerp(-0.5 * f, 0.36, s), 0.62 * f, u), w, -0.3);
      brazo(J.aF, J.eF, 0.52, 1.18, 0.12, 0.42, 1.24, 0.02, w * f);
      brazo(J.aB, J.eB, -0.42, 1.0, -0.22, -0.36, 1.14, -0.12, w * f);
      J.ch.z += 0.06 * w * lerp(1, -1.4, u);
    } else if (p.act === 3) {   // el pie por delante
      const w = seno(k);
      pierna(h, J.fF, J.kF, J.hF, J.toeF, 0.05, 0.13, 0.82, w);
      brazo(J.aF, J.eF, 0.5, 0.95, -0.1, 0.42, 1.12, -0.05, w);
      brazo(J.aB, J.eB, -0.5, 1.05, 0.1, -0.42, 1.16, 0.02, w);
    } else if (p.act === 4) {   // la estirada, hacia su lado
      const w = smooth(0, 0.2, k) * (1 - smooth(0.82, 1, k)), d = p.ad > 0;
      gira = -p.ad * 1.32 * w;
      sube = 0.42 * seno(k / 0.55) + 0.16 * w;
      dos((A, E, s) => brazo(A, E, s * 0.13, 1.96, 0.16, s * 0.21, 1.68, 0.12, w));
      pierna(h, J.fF, J.kF, J.hF, J.toeF, 0.12, d ? 0.12 : 0.3, d ? -0.05 : 0.2, w);
      pierna(h, J.fB, J.kB, J.hB, J.toeB, -0.12, d ? 0.3 : 0.12, d ? 0.2 : -0.05, w);
    } else if (p.act === 5) {   // los brazos al cielo
      const q = 0.1 * Math.sin(p.at * 9 + p.i), w = smooth(0, 0.03, k);
      dos((A, E, s) => brazo(A, E, s * (0.36 + q), 1.88, 0.06, s * 0.36, 1.58, 0, w));
      sube = 0.16 * Math.abs(Math.sin(p.at * 6 + p.i)) * (p.sp < 1 ? 1 : 0.3);
    } else if (p.act === 6) {   // de cabeza
      const w = seno(k), c = smooth(0.35, 0.6, k);
      sube = 0.34 * w;
      J.hd.z += lerp(-0.1, 0.15, c) * w;
      J.ch.z += lerp(-0.08, 0.07, c) * w;
      dos((A, E, s) => brazo(A, E, s * 0.46, 1.22, 0.1, s * 0.4, 1.3, -0.06, w));
    } else if (p.act === 7) {   // con las manos, desde detrás de la cabeza
      const w = 1 - smooth(0.7, 1, k), c = smooth(0.1, 0.45, k);
      dos((A, E, s) => brazo(A, E, s * 0.12, lerp(1.84, 1.62, c), lerp(-0.12, 0.44, c), s * 0.24, lerp(1.68, 1.52, c), lerp(0.02, 0.2, c), w));
    } else if (p.act === 8) dos((A, E, s) => brazo(A, E, s * 0.13, 1.12, 0.33, s * 0.27, 1.02, 0.08, 1));
    o.position.y = Y + sube;
    return gira;
  }
  const enBanda = p => M.fase === 'banda' && M.quien === p.i && PAR.has(M.fase) && di(p, B.u, B.v) < 1.1;
  function pose(p, d, t) {
    const { h, o } = d;
    W_.sp = p.sp;
    W_.gait = p.gait;
    W_.cr = 0;
    poseWalk(W_, h, 'kite', t + p.i);
    o.position.set(p.u, Y, p.v);
    let gira = 0;
    if (p.act) gira = gesto(p, h, o);
    else if (enBanda(p)) dos((A, E, s) => brazo(A, E, s * 0.12, 1.86, -0.06, s * 0.25, 1.66, 0.04, 1));
    qa.setFromAxisAngle(UP, Math.PI / 2 - p.h);
    if (gira) qa.multiply(qb.setFromAxisAngle(Z1, gira));
    o.quaternion.copy(qa);
    J.gF = J.gB = p.act === 5 ? 1 : 0.3;
    o.updateMatrixWorld(true);
    poseHuman(h, J);
  }

  function pinta(dt, t, yo, el) {
    n++;
    if (CAMPO.lista() && D.length < 22 && n % 3 === 0) {   // de una en una, que montarlas cuesta
      const d = CAMPO.jugadora(JJ[D.length]);
      if (d) D.push(d);
    }
    const [cu, cv] = CAMPO.aCampo(camera.position.x, camera.position.z), LEJ = IS_MOBILE ? 16 : 30;
    D.forEach((d, i) => {
      const p = JJ[i], l = Math.hypot(p.u - cu, p.v - cv), cada = p === yo || l < LEJ ? 1 : l < LEJ * 2 ? 2 : 3;
      const ce = l < (IS_MOBILE ? 11 : 20), sh = l < (IS_MOBILE ? 26 : 45);
      if (d.verCe !== ce) {
        d.verCe = ce;
        for (const m of d.cerca) m.visible = ce;
      }
      if (d.verSh !== sh) {
        d.verSh = sh;
        d.o.traverse(m => { if (m.isMesh) m.castShadow = sh; });
      }
      if ((n + i) % cada === 0) pose(p, d, t);
      else {   // solo se mueve
        d.o.position.x = p.u;
        d.o.position.z = p.v;
      }
    });
    // el balón: rueda según lo que avanza
    const m = CAMPO.balon, du = B.u - m.position.x, dv = B.v - m.position.z, l = Math.hypot(du, dv), q = JJ[M.quien];
    if (l > 1e-4 && l < 3) m.quaternion.premultiply(qa.setFromAxisAngle(a.set(dv / l, 0, -du / l), l / CAMPO.RB));
    if (enBanda(q)) m.position.set(q.u, Y + 1.92, q.v);
    else m.position.set(B.u, Y + B.y, B.v);
    YO.visible = flecha.visible = !!yo;
    if (yo) {
      YO.position.set(yo.u, Y + 0.02, yo.v);
      flecha.position.set(yo.u, Y + 2.05 + 0.05 * Math.sin(t * 5), yo.v);
    }
    EL.visible = !!el;
    if (el) EL.position.set(el.u, Y + 0.02, el.v);
  }
  return { D, pinta };
})();
