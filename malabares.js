'use strict';
// =====================================================================================
//  LOS MALABARISTAS del césped del Puerto, junto al paseo: uno con mazas en un monociclo alto, con dilataciones en las orejas,
//  y otros dos a pie, uno con pelotas y otro con aros. Son inventados. Cada jugador ve los suyos; por la sala no va nada.
//
//  La cascada de tres: cada cosa se lanza cada tres tiempos, y las manos se turnan. Una mano aguanta DU tiempos lo que coge.
//  Todo se calcula con la hora, así que nada se cae. psPose (puesto.js) llama a pose() con la postura de estar de pie ya puesta.
// =====================================================================================
const MALABARES = (() => {
  const DU = 1.3, G = 9.8, RR = 0.31, SILLIN = 1.64, PED = 0.9, BIELA = 0.14, C = { x: 1197, z: 330 };
  const QUIEN = [
    { k: 'bot', mono: 1, cosa: 'maza', tau: 0.5, x: 1191, z: 334.4, h: 0, top: [0.045, 0.05, 0.055], bot: [0.05, 0.075, 0.13], face: 'pol2', src: 'leo',
      hair: [0.035, 0.024, 0.018], tz: [1, 0.93, 0.86], sz: [1, 1], va: [[1190.5, 334.4], [1202.4, 335]] },
    { k: 'bot', cosa: 'pelota', tau: 0.4, x: 1193.4, z: 330.2, h: 0.5, top: [0.02, 0.02, 0.024], bot: [0.03, 0.055, 0.12], face: 'pol4', src: 'leo',
        gorra: 0x8c2a22, gafas: 1, sz: [1.03, 1.01] },
    { k: 'bot', cosa: 'aro', tau: 0.46, x: 1198.8, z: 321.6, h: 1.9, top: [0.42, 0.13, 0.04], bot: [0.09, 0.1, 0.06], face: 'kai', src: 'kai',
        hair: [0.3, 0.17, 0.08], sz: [0.97, 0.99] }];
  const S = { L: [], n: 0, dicho: false, hecho: false }, mod = (a, b) => ((a % b) + b) % b, v0 = V3(), v1 = V3();
  const malla = (L, r = 0.5, m = 0.05) => {
    const o = new T.Mesh(mergeParts(L), MAT(0xffffff, r, m, { vertexColors: true }));
    o.castShadow = true;
    return o;
  };

  // ---- lo que lanzan
  function cosa(k, i) {
    if (k === 'pelota') return malla([[new T.SphereGeometry(0.038, 16, 12), [0xd2502a, 0x3f7a3a, 0x7a4fc0][i]]]);
    if (k === 'aro') return malla([[new T.TorusGeometry(0.15, 0.013, 8, 32), [0xe2b81f, 0x2f8fc4, 0xe0457a][i], [0, 0.15, 0], [0, 0, 0], [1, 1, 0.5]]]);
    const P = [[0.012, 0], [0.014, 0.06], [0.015, 0.2], [0.03, 0.3], [0.044, 0.38], [0.04, 0.46], [0.022, 0.51], [0, 0.515]].map(p => new T.Vector2(...p));
    const B = 0xf1efe8, RO = 0xc4332b;
    return malla([[new T.LatheGeometry(P, 14), B, [0, -0.08, 0]], [new T.SphereGeometry(0.02, 10, 8), RO, [0, -0.085, 0]],
      [new T.CylinderGeometry(0.0445, 0.036, 0.05, 14), RO, [0, 0.26, 0]], [new T.CylinderGeometry(0.036, 0.0425, 0.04, 14), RO, [0, 0.375, 0]]]);
  }

  // ---- el monociclo alto: sillín, horquilla, cadena, bielas y rueda
  function monociclo(f) {
    const AC = 0xc3c8cc, NG = 0x17181a, cil = (a, b, r, c) => {
      const A = V3(...a), D = V3(...b).sub(A), l = D.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, D.normalize()));
      A.addScaledVector(D, l / 2);
      return [new T.CylinderGeometry(r, r, l, 10), c, [A.x, A.y, A.z], [e.x, e.y, e.z]];
    };
    const g = new T.Group(), L = [cil([0, PED, 0], [0, SILLIN - 0.1, 0], 0.017, AC), cil([-0.05, PED, 0], [0.05, PED, 0], 0.028, AC), cil([0.045, RR,
        0.02], [0.045, PED, 0.02], 0.005, NG), cil([0.045, RR, -0.02], [0.045, PED, -0.02], 0.005, NG)];
    for (const s of [-1, 1]) L.push(cil([s * 0.055, RR, 0], [s * 0.02, PED + 0.05, 0], 0.012, AC), cil([s * 0.055, RR, 0], [s * 0.095, RR, 0], 0.012, AC));
    L.push([new T.CapsuleGeometry(0.055, 0.17, 4, 12), NG, [0, SILLIN - 0.07, 0.02], [Math.PI / 2, 0, 0], [1, 1, 0.6]], cil([-0.047, 0.68, 0], [0.047,
        0.68, 0], 0.008, AC));
    g.add(malla(L, 0.35, 0.5));
    const R0 = [[new T.TorusGeometry(RR - 0.022, 0.024, 10, 40), NG, [0, 0, 0], [0, Math.PI / 2, 0]], [new T.TorusGeometry(RR - 0.05, 0.009, 6, 36), AC,
        [0, 0, 0], [0, Math.PI / 2, 0]], cil([-0.04, 0, 0], [0.04, 0, 0], 0.024, AC)];
    for (let i = 0; i < 10; i++) R0.push([new T.BoxGeometry(0.003, (RR - 0.05) * 2, 0.003), AC, [0, 0, 0], [i * Math.PI / 10, 0, 0]]);
    f.rueda = malla(R0, 0.6, 0.3);
    f.rueda.position.y = RR;
    f.bielas = malla([cil([0.06, 0, 0], [0.065, BIELA, 0], 0.01, AC), cil([-0.06, 0, 0], [-0.065, -BIELA, 0], 0.01, AC), [new T.BoxGeometry(0.09, 0.02,
        0.08), NG, [0.115, BIELA, 0]], [new T.BoxGeometry(0.09, 0.02, 0.08), NG, [-0.115, -BIELA, 0]]], 0.4, 0.4);
    f.bielas.position.y = PED;
    g.add(f.rueda, f.bielas);
    f.mo = g;
    f.body.add(g);
  }
  function aLaCabeza(f, g, x, y, z) {
    f.h.root.updateMatrixWorld(true);
    const p = f.h.root.worldToLocal(f.h.b.Head.getWorldPosition(V3()));
    g.position.set(p.x + x, p.y + y, p.z + z);
    f.h.root.add(g);
    f.h.root.updateMatrixWorld(true);
    f.h.b.Head.attach(g);
  }
  function gafas(f) {
    const AZ = 0x1f6fd0, NG = 0x141517, caja = (a, b, c, col, p, r = 0) => [new T.BoxGeometry(a, b, c), col, p, [0, r, 0]];
    aLaCabeza(f, malla([caja(0.056, 0.036, 0.01, AZ, [0.035, 0, 0], 0.14), caja(0.056, 0.036, 0.01, AZ, [-0.035, 0, 0], -0.14), caja(0.15, 0.008, 0.012,
        NG, [0, 0.018, -0.004]),
      caja(0.006, 0.008, 0.1, NG, [0.073, 0.016, -0.05]), caja(0.006, 0.008, 0.1, NG, [-0.073, 0.016, -0.05])], 0.15, 0.3), 0, 0.052, 0.108);
  }
  function dilataciones(f) {   // un tubo negro en cada lóbulo
    for (const s of [-1, 1]) {
      const X = [0, Math.PI / 2, 0], L = [[new T.TorusGeometry(0.0085, 0.0032, 8, 20), 0x101113, [0, 0, 0], X], [new T.CircleGeometry(0.007, 16),
          0x3a2a22, [0, 0, 0], [0, s * Math.PI / 2, 0]]];
      aLaCabeza(f, malla(L, 0.25, 0.2), s * 0.078, -0.008, 0.024);
    }
  }

  // ---- las manos y la cascada. q: tiempos desde que soltó; de dentro (suelta) a fuera (coge) y vuelta por abajo
  function mano(o, s, q, y) {
    const libre = 2 - DU, k = q < libre ? q / libre : 1 - (q - libre) / DU;
    return o.set(s * (0.13 + 0.2 * ease(k)), y + (q < libre ? 0.05 * Math.sin(Math.PI * k) : -0.13 * Math.sin(Math.PI * k)), 0.36 - 0.03 * k);
  }
  function pose(f, h, t) {
    if (f.mono) {
      const p = f.giro, dy = J.hF.y;
      f.hop = SILLIN - dy + 0.03;
      const c = PED - f.hop + 0.1;
      J.fF.set(0.115, c + BIELA * Math.cos(p), BIELA * Math.sin(p) - 0.03);
      J.fB.set(-0.115, c - BIELA * Math.cos(p), -BIELA * Math.sin(p) - 0.03);
      J.hF.z = J.hB.z = 0;
      psKnees(h);
      J.toeF.copy(J.fF).add(v0.set(0.015, -0.07, 0.14));
      J.toeB.copy(J.fB).add(v0.set(-0.015, -0.07, 0.14));
      f.rueda.rotation.x = p;
      f.bielas.rotation.x = p;
      f.mo.position.y = -f.hop;
    }
    const b = (t + f.fase) / f.tau, alto = 1.02 + (f.mono ? 0.04 : 0);
    for (const [A, E, Q, s] of PARM) {
      mano(J[A], s, mod(b - (s > 0 ? 0 : 1), 2), alto);
      psElb(J[E], J[Q], J[A], s, 0.08, -0.12, -0.06);
    }
    J.gF = J.gB = f.cosa === 'pelota' ? 0.35 : 0.65;
    J.hd.y += 0.01;
    f.cosas.forEach((m, i) => {
      const e = Math.floor((b - i) / 3), q = mod(b - i, 3), s = mod(i + 3 * e, 2) < 0.5 ? 1 : -1, vuela = 3 - DU;
      if (q < vuela) {   // en el aire: sale de una mano y llega a la otra
        const T1 = vuela * f.tau, k = q / vuela, tt = q * f.tau;
        mano(v0, s, 0, alto);
        mano(v1, -s, 2 - DU, alto);
        v0.lerp(v1, k);
        v0.y += G * tt * (T1 - tt) / 2;
        m.rotation.set(f.cosa === 'maza' ? 1.25 - TAU * k : 0, f.cosa === 'aro' ? s * 0.2 : 0, 0);
      } else {
        mano(v0, -s, 2 - DU + q - vuela, alto);
        m.rotation.set(f.cosa === 'maza' ? 1.25 : 0, 0, 0);
      }
      m.position.set(v0.x, v0.y + (f.cosa === 'pelota' ? 0.05 : 0.02), v0.z + 0.05);
    });
  }
  function nace() {
    for (const w of QUIEN) {
      const f = psBuild({ ...w, pose });
      if (!f) return;
      Object.assign(f, { fase: S.L.length * 1.7, giro: 0, n: 1, casa: [w.x, w.z, w.h] });
      if (f.mono) {
        monociclo(f);
        dilataciones(f);
      }
      if (f.gafas) gafas(f);
      f.cosas = [0, 1, 2].map(i => cosa(f.cosa, i));
      f.body.add(...f.cosas);
      S.L.push(f);
    }
    S.hecho = true;
  }
  function tick(dt, t) {
    const d = Math.hypot(camera.position.x - C.x, camera.position.z - C.z);
    if (!S.hecho) {
      if (d < 150 && !S.L.length && (RIDERS.kai || RIDERS.leo)) nace();
      return;
    }
    const on = d < 160;
    S.n++;
    for (const f of S.L) {
      f.inn.visible = on;
      f.lt -= dt;
      if (f.label) f.label.visible = on && f.lt > 0;
      if (!on) continue;
      const r = Math.hypot(R.x - f.x, R.z - f.z);
      if (f.mono) {
        if (psGo(f, f.va[f.n], 1.15, dt)) f.n = 1 - f.n;
        f.giro += (f.sp + 0.12 * Math.sin(t * 2.6)) * dt / RR;
        f.body.rotation.x = 0.035 * Math.sin(t * 2.1);
        f.body.rotation.z = -0.03 - 0.025 * Math.sin(t * 1.7 + 1);
        if (r < 9 && !S.dicho && GAME.running) {
          S.dicho = true;
          psSay(f, '¡Mira, sin manos!', 3);
        } else if (r > 60) S.dicho = false;
      } else psTurn(f, r < 7 ? Math.atan2(R.z - f.z, R.x - f.x) : f.casa[2], dt, 1.5);
      const sp = f.sp;
      if (d < 70 || S.n % 2) {
        f.sp = 0;
        psPose(f, dt, t);
        f.sp = sp;
      }
      if (f.label && f.label.visible) {
        const s = clamp(d / 9, 0.4, 2.2);
        f.label.position.set(f.x, f.inn.position.y + (f.mono ? 2.3 : 2.15), f.z);
        f.label.scale.set(3.6 * s, 0.45 * s, 1);
      }
    }
  }
  return { tick, S };
})();
