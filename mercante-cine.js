'use strict';
// =====================================================================================
//  LA PRESENTACIÓN DE «EL MERCANTE» (mercante.js): el barco de contenedores mar adentro, dos marineros que tiran los sacos por la borda a los cacos, que los
//  cogen al vuelo desde las motos, y la policía que aparece por la popa. Va con el reloj de la partida: todos ven lo mismo a la vez, y no se puede saltar.
//    intro(u, dt, t, D): u, los segundos que lleva · tras(dt, t): las personas, con las motos ya puestas en el agua · letra(u): lo que se lee
// =====================================================================================
const MERCINE = (() => {
  const TIRA = [5.2, 6.9, 8.9, 10.3], VUELO = 1.35;   // cuándo sale cada saco, y lo que tarda en bajar
  const TX = [[0.3, 3.9, 'Mar adentro, frente a Puerto City'], [4.5, 6.4, '¡Ahí va el dinero!'], [8.5, 10.2, '¡Otro, que pesa!'], [11.5, 13.5, '¡La policía! ¡Largo de aquí!'],
    [13.9, 16.4, '¡Al Náutico, que os espera el 4x4!']];
  const letra = u => (TX.find(q => u >= q[0] && u < q[1]) || [])[2] || '';
  let F = {}, S = [], modo = false, hechos = {}, G = 0, UU = 0;
  const fig = (k, n) => F[k + n] ||= CACOSAS.HACE[k](n);
  const una = (k, f) => { if (!hechos[k]) { hechos[k] = true; f(); } };
  const mira = (x, y, z, a, b, c) => { camera.position.set(x, y, z); camera.lookAt(a, b, c); };
  const quien = (k, D) => k % Math.min(2, Math.max(1, D.lista(1).length));   // a qué caco le toca el saco k
  const Q = [0, 1].map(() => ({ s: 'seat', seat: 0, sp: 0, gait: 0, t: 0, h: 0, x: 0, z: 0 }));

  function intro(u, dt, t, D) {
    if (u >= MERC.CINE) { if (modo) quita(); MERC.L.forEach(c => { if (c.sac) c.sac.visible = true; }); return; }
    if (!modo) { quita(); modo = true; }
    G = D; UU = u;
    for (const k of [0, 1]) for (const c of MERC.L) {   // las motos que no lleva nadie más desde su móvil, en su sitio
      if (c.who || c.z > 5000 || c.mer !== (k ? 'caco' : 'poli')) continue;
      const [x, z, h] = MERC.salida(k, c.num, u), [x2, z2] = MERC.salida(k, c.num, u + 0.1);
      Object.assign(c, { x, z, h, vh: h, v: Math.hypot(x2 - x, z2 - z) * 10, st: 0 });
      if (c.v > 6) svEspuma(c, dt);
    }
    camara(u);
  }
  function camara(u) {
    const [x, z] = MERC.sitio(u), b = z + MERBAR.P.B / 2, Y = MERBAR.Y;
    if (u < 4) { const k = ease(u / 4); mira(x - 104 + 22 * k, 5.5 + 3 * k, b + 62 - 16 * k, x - 10, 9, b); return; }
    if (u < 8.3) { const k = (u - 4) / 4.3; mira(x + 1.9 - 0.9 * k, Y + 3.5, b - 0.7, x - 8.6, 3.2 - 1.2 * k, b + 4.2); return; }   // desde la cubierta, por encima del hombro
    if (u < 11.4) { const k = (u - 8.3) / 3.1; mira(x - 15.5 + 1.2 * k, 1.9, b + 9.6 - 0.8 * k, x - 6.6, 4.3 - 1.6 * k, b + 1.6); return; }   // desde el agua
    if (u < 13.6) { const k = (u - 11.4) / 2.2; mira(x - 12.2 + 0.8 * k, Y + 2.3, b - 1, x + 60, -4, b + 17); return; }   // la popa, y lo que viene
    const k = ease((u - 13.6) / 3); mira(x - 17 - 4 * k, 2.2, b + 9.6 + 1.2 * k, x + 20, 1.6, b + 10);
  }

  // =====================================================================================
  //  LAS PERSONAS Y LOS SACOS
  // =====================================================================================
  const lleva = (f, P) => { [J.aF, J.eF, J.aB, J.eB].forEach((v, i) => v.set(...P[i])); };
  const mez = (a, b, k) => a.map((p, i) => p.map((v, j) => lerp(v, b[i][j], k)));
  const COGE = [[0.15, 1.02, 0.36], [0.31, 1.1, 0.06], [-0.15, 1.02, 0.36], [-0.31, 1.1, 0.06]],
    ATRAS = [[0.3, 0.84, 0.2], [0.37, 1.08, -0.04], [0.02, 0.86, 0.34], [-0.2, 1.06, 0.14]],
    FUERA = [[0.17, 1.5, 0.56], [0.24, 1.36, 0.27], [-0.17, 1.5, 0.56], [-0.24, 1.36, 0.27]],
    BAJOS = [[0.24, 0.86, 0.1], [0.28, 1.12, -0.03], [-0.24, 0.86, 0.1], [-0.28, 1.12, -0.03]],
    SENALA = [[0.26, 1.02, 0.28], [0.36, 1.12, 0.02], [-0.2, 1.48, 0.62], [-0.25, 1.42, 0.3]];
  function manos(u, i) {   // el gesto de cada marinero: coge el saco, toma impulso y lo lanza
    const k = TIRA.findIndex((q, j) => j % 2 === i && u < q + 0.7);
    if (k < 0) return [smooth(11.2, 11.6, u) > 0 ? mez(BAJOS, SENALA, smooth(11.2, 11.7, u) * (i ? 1 : 0.0) + (i ? 0 : 0)) : BAJOS, 0];
    const q = u - TIRA[k];
    if (q < -0.75) return [mez(BAJOS, COGE, smooth(-1.9, -1.4, q)), 0];
    if (q < -0.28) return [mez(COGE, ATRAS, ease((q + 0.75) / 0.47)), 0.5 * ease((q + 0.75) / 0.47)];
    if (q < 0) return [mez(ATRAS, FUERA, ease((q + 0.28) / 0.28)), 0.5 * (1 - ease((q + 0.28) / 0.28))];
    return [mez(FUERA, BAJOS, ease(clamp((q - 0.2) / 0.5, 0, 1))), 0];
  }
  function tras(dt, t) {
    if (!modo || !G) return;
    const u = UU, [x, z] = MERC.sitio(u), b = z + MERBAR.P.B / 2, g = MERBAR.g;
    g.updateMatrixWorld(true);
    for (const i of [0, 1]) {
      const f = fig('marinero', i);
      if (!f) continue;
      const X = x - MERC.LX[i] + 0.3, Z = b - 0.95, [P, giro] = manos(u, i), a = i && u > 11.3 ? Math.PI / 2 - 1.05 * smooth(11.3, 11.8, u) : Math.PI / 2 - giro;
      f.inn.position.set(X, MERBAR.Y + g.position.y, Z);
      f.inn.quaternion.setFromAxisAngle(UP, -a);
      f.inn.visible = true;
      f.inn.updateMatrixWorld(true);
      poseWalk({ ...STILL }, f.h, 'kite', t + i * 3);
      lleva(f, P);
      J.gF = J.gB = 0.7;
      poseHuman(f.h, J);
      TIRA.forEach((q, k) => { if (k % 2 === i) saco(k, u, u - q, f); });
    }
    cacos(u, dt, t);
  }
  const V1 = V3(), V2 = V3(), SAL = [];
  function saco(k, u, q, f) {
    const s = S[k] ||= CACOSAS.saco(), c = MERC.moto(1, quien(k, G));
    s.visible = q > -1.5 && q < VUELO + (k > 1 ? 99 : 0.1) && u < MERC.CINE;
    if (!s.visible) { if (q >= VUELO) { if (c.sac) c.sac.visible = true; llega(k, c); } return; }
    if (q < 0) {   // en las manos
      f.body.localToWorld(V1.copy(J.aF).lerp(J.aB, 0.5));
      s.position.set(V1.x, V1.y - 0.2, V1.z); s.rotation.set(0, 0.4, 0);
      SAL[k] = s.position.clone();
      return;
    }
    una('sale' + k, () => sfxBurst(0.25, 900, 300, 0.1));
    const w = clamp(q / VUELO, 0, 1), A = SAL[k] || V1.set(c.x, 8, c.z);
    V2.set(-0.3, 0.95, 0).applyQuaternion(c.m.g.quaternion).add(c.m.g.position);
    s.position.lerpVectors(A, V2, w);
    s.position.y += 4.9 * VUELO * VUELO * w * (1 - w);   // la curva de lo que se tira
    s.rotation.set(w * 5 + k, k, w * 3);
    if (w >= 1) {   // en la moto, con los demás
      s.visible = false;
      if (c.sac) c.sac.visible = true;
      llega(k, c);
    }
  }
  const llega = (k, c) => una('llega' + k, () => { sfxThump(95, 0.4, 0.2); for (let i = 0; i < 14; i++) emit(c.x, 0.5, c.z, Math.random() * 4 - 2, 1.5 + Math.random() * 2, Math.random() * 4 - 2, 0.25, 0.6); });
  function cacos(u, dt, t) {
    const n = Math.min(2, Math.max(1, G.lista(1).length));
    for (let i = 0; i < n; i++) {
      const f = fig('caco', i), c = MERC.moto(1, i);
      if (!f) continue;
      const k = TIRA.findIndex((q, j) => quien(j, G) === i && u < q + VUELO + 0.4), q = k < 0 ? -9 : u - TIRA[k], al = smooth(0, 0.5, q) * (1 - smooth(VUELO, VUELO + 0.35, q));
      Object.assign(Q[i], { car: c, fig: f });
      f.inn.visible = true;
      copShow(Q[i], { cars: [c], cops: [Q[i]], c, m: 'pat' }, dt, t);
      if (al <= 0) continue;
      // las dos manos arriba, a por el saco
      for (const [A, E, H, s] of [[J.aF, J.eF, J.sF, 1], [J.aB, J.eB, J.sB, -1]]) {
        A.lerp(V1.set(H.x - s * 0.03, H.y + 0.5, H.z + 0.2), al);
        E.lerp(V1.set(H.x + s * 0.13, H.y + 0.22, H.z + 0.16), al);
      }
      J.fw.lerp(V1.set(0, 0.5, 0.85), al).normalize();
      J.gF = J.gB = 0.3;
      poseHuman(f.h, J);
    }
  }
  const tapa = (i, D) => modo && D.mio && i < 2;   // a esos dos los hace la escena: quien los lleva no se ve dos veces
  function quita() {
    for (const k in F) if (F[k]) F[k].inn.visible = false;
    for (const s of S) if (s) s.visible = false;
    modo = false; hechos = {}; SAL.length = 0;
  }
  return { intro, tras, letra, quita, tapa, TIRA, get modo() { return modo; } };
})();
