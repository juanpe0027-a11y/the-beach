'use strict';
// =====================================================================================
//  LAS ESCENAS DE POLIS Y CACOS (cacos.js): el atraco a la gasolinera, que se ve antes de salir, y los dos finales: el caco esposado entre los agentes, o de
//  fiesta con los sacos del dinero. El atraco va con el reloj de la partida: todos ven lo mismo a la vez. No hay armas: es de risa.
// =====================================================================================
const CACINE = (() => {
  const PU = [-1145.3, 421.2], CO = [-1141, 424], MI = [-1144.1, 421.5];   // el dependiente en la puerta, donde acaba el coche y donde se planta el caco
  const TX = [[-9, 1.6, 'Gasolinera de Canet'], [3.9, 5.5, '¡Esto es un atraco!'], [5.6, 7.1, '¡Tranquilo, tranquilo!'], [7.2, 8.4, '¡Todo al saco!'],
    [9.3, 12, '¡Policía! ¡Al ladrón!']];
  let F = {}, S = [], B = null, E = null, hechos = {}, C = null, modo = '';
  const letra = u => (TX.find(q => u >= q[0] && u < q[1]) || [])[2] || '';
  const fig = (k, n = 0) => F[k + n] ||= CACOSAS.HACE[k](n);
  const saco = i => S[i] ||= CACOSAS.saco();
  const una = (k, f) => { if (!hechos[k]) { hechos[k] = true; f(); } };
  const mira = (x, y, z, a, b, c) => { camera.position.set(x, y, z); camera.lookAt(a, b, c); };
  const brazos = (f, l) => {   // l: [mano izquierda, codo izquierdo, mano derecha, codo derecho], en metros desde los pies
    [J.aF, J.eF, J.aB, J.eB].forEach((v, i) => { if (l[i]) v.lerp(V3(...l[i]), f); });
  };
  const ARRIBA = [[0.36, 1.74, 0.12], [0.42, 1.43, 0.06], [-0.36, 1.74, 0.12], [-0.42, 1.43, 0.06]];
  function cuelga(s, f, izq) {   // el saco, colgado de la mano
    const v = f.body.localToWorld((izq ? J.aF : J.aB).clone());
    s.visible = true;
    s.position.set(v.x, v.y - 0.42, v.z);
    s.rotation.set(0.08 * Math.sin(f.gait * 2), v.x, 0.1 * Math.sin(f.gait));
  }

  // =====================================================================================
  //  EL ATRACO
  // =====================================================================================
  function intro(u, dt, t, D) {
    if (u >= CACOS.CINE) { if (modo === 'intro') { escondeTodo(); if (!C.who && C !== CAR) CACOS.pon(C, ...CACOS.salida(1, 0)); } return; }
    if (modo !== 'intro') { escondeTodo(); modo = 'intro'; hechos = {}; C = CACOS.coche(1, 0, (D.lista(1)[0] || {}).ve || CACOS.yo.tipoBot); }
    const Y = groundH(...CO), c = C, lle = clamp(u / 2.7, 0, 1);
    // el coche entra lanzado, derrapa y da media vuelta
    const z = lerp(468, CO[1], 1 - (1 - lle) ** 1.9), gi = ease(clamp((u - 1.45) / 1.15, 0, 1));
    Object.assign(c, { x: CO[0] + 1.5 * Math.sin(gi * Math.PI), z, h: -Math.PI / 2 - Math.PI * gi, v: lle < 1 ? 17 * (1 - lle) : 0,
      st: gi > 0 && gi < 1 ? 0.5 : 0, quieto: null });
    c.vh = c.h;
    c.spin += c.v * dt / c.K.r;
    if (gi > 0.02 && gi < 0.97) {
      una('derrapa', () => sfxSkid(1.1, 0.5));
      for (let i = 0; i < 2; i++) emit(c.x + Math.random() - 0.5, Y + 0.15, c.z + 1.4 + Math.random(), Math.random() - 0.5, 0.8, Math.random() - 0.5, 0.6, 1);
    }
    const A = fig('tendero'), L = fig('caco');
    if (A) tendero(A, u, dt, t);
    if (L) ladron(L, u, dt, t);
    camaraIntro(u, Y);
    V = u < 2.75 || u > 10.1;
  }
  let V = false;
  const Q = { s: 'seat', seat: -1, sp: 0, gait: 0, t: 0, h: 0, x: 0, z: 0 };
  function sienta(dt, t) {   // al volante, al llegar y al irse
    const f = F.caco0;
    if (modo !== 'intro' || !V || !f) return;
    Object.assign(Q, { car: C, fig: f, seat: C.K.quad ? 0 : -1 });
    f.inn.visible = true;
    copShow(Q, { cars: [C], cops: [Q], c: C, m: 'pat' }, dt, t);
  }
  function tendero(f, u, dt, t) {
    const sus = smooth(4, 4.35, u), baja = smooth(9, 9.4, u), da = smooth(7.2, 7.6, u) * (1 - smooth(8, 8.3, u)), corre = u > 9.3;
    const x = corre ? PU[0] + Math.min(1.5, (u - 9.3) * 1.3) : PU[0], z = PU[1] + (corre ? Math.min(1.1, u - 9.3) * 0.5 : 0);
    CACOSAS.pon(f, x, z, corre ? 0.7 : 0.12, corre && u < 10.4 ? 1.4 : 0, dt, t, () => {
      const ti = 0.012 * Math.sin(t * 31) * sus * (1 - baja);   // tiembla
      brazos(sus * (1 - baja) * (1 - da), ARRIBA.map(q => [q[0], q[1] + ti, q[2]]));
      brazos(da, [[0.12, 1.12, 0.5], [0.27, 1.14, 0.18], [-0.12, 1.12, 0.5], [-0.27, 1.14, 0.18]]);
      if (baja) {   // el puño en alto, a gritos
        const a = 0.12 * Math.sin(t * 12);
        brazos(baja, [[0.1, 1.5, 0.28], [0.3, 1.28, 0.12], [-0.3, 1.78 + a, 0.24], [-0.38, 1.46, 0.12]]);
      }
    });
    const s = saco(0);
    if (u < 7.2) s.visible = false; else if (u < 7.95) { cuelga(s, f, true); s.position.y += 0.1; }
  }
  function ladron(f, u, dt, t) {
    const va = clamp((u - 2.85) / 1.05, 0, 1), vu = clamp((u - 8.35) / 1.25, 0, 1), sube = clamp((u - 9.6) / 0.5, 0, 1), P = [CO[0] - 1.35, CO[1] - 0.2];
    f.inn.visible = u > 2.75 && sube < 1;
    if (!f.inn.visible) { if (sube >= 1) saco(0).visible = false; if (sube >= 1) { una('arranca', () => { sfxThump(70, 0.4, 0.4); sfxSkid(0.8, 0.4); });
      } return; }
    const k = vu > 0 ? 1 - vu : va, x = lerp(P[0], MI[0], k) + 0.8 * sube, z = lerp(P[1], MI[1], k),
      an = vu > 0 ? Math.atan2(P[1] - MI[1], P[0] - MI[0]) : Math.atan2(PU[1] - MI[1], PU[0] - MI[0]);
    f.a = f.a === undefined || u < 3 ? an : f.a + clamp(angDiff(f.a, an), -9 * dt, 9 * dt);
    const ame = smooth(3.9, 4.1, u) * (1 - smooth(7.6, 7.9, u)), coge = smooth(7.6, 7.9, u) * (1 - smooth(8.1, 8.4, u));
    CACOSAS.pon(f, x, z, f.a, k > 0 && k < 1 && sube === 0 ? 4 : 0, dt, t, () => {
      const g = 0.05 * Math.sin(t * 9);   // le señala con el dedo, moviendo la mano
      brazos(ame, [[0.28, 1.02, 0.3], [0.38, 1.12, 0.02], [-0.1, 1.4 + g, 0.6], [-0.25, 1.27, 0.28]]);
      brazos(coge, [[0.16, 1.1, 0.42], [0.3, 1.14, 0.12], [-0.12, 1.1, 0.46], [-0.28, 1.14, 0.14]]);
    }, 0.45 * Math.sin(Math.PI * sube * 0.8));
    if (u >= 7.95) { cuelga(saco(0), f, false); una('saco', () => sfxThump(140, 0.3, 0.16)); }
  }
  function camaraIntro(u, Y) {
    if (u < 2.9) { mira(-1133.6, Y + 1.5, 413.5, lerp(C.x, CO[0], 0.3), Y + 1, C.z); return; }
    if (u < 4.5) { const k = ease((u - 2.9) / 1.6); mira(-1146, Y + 1.75, lerp(427.4, 425.5, k), lerp(-1143.4, -1144.6, k), Y + 1.25, lerp(422.6, 421.4, k));
      return; }
    // la cara del caco
    if (u > 5.6 && u < 7.4) { const k = (u - 5.6) / 1.8; mira(-1146 + 0.15 * k, Y + 1.66, 418.9 + 0.25 * k, -1144.3, Y + 1.38, 421.5); return; }
    if (u < 8.4) { const k = (u - 4.5) / 3.9; mira(-1142.2 - 0.3 * k, Y + 1.62, 424.3 - 0.35 * k, -1144.7, Y + 1.28, 421.25); return; }   // los dos de cerca
    const k = ease(clamp((u - 8.4) / 3.6, 0, 1));
    mira(lerp(-1138.6, -1135.4, k), Y + lerp(1.7, 2.6, k), lerp(414.5, 412.2, k), lerp(-1143.2, -1142, k), Y + 1.1, 422.6);
    if (u > 9.6) { const n = Math.floor((u - 9.6) / 0.28); una('alarma' + n, () => sfxThump(n % 2 ? 620 : 880, 0.16, 0.2)); }
  }

  // =====================================================================================
  //  LOS FINALES
  // =====================================================================================
  // un sitio llano y despejado cerca de (x, z), con siete metros libres por delante para la cámara: [x, z, hacia dónde]
  function claro(x, z) {
    const coche = (a, b) => CARS.some(c => Math.abs(c.x - a) < 4 && Math.abs(c.z - b) < 4 && Math.hypot(c.x - a, c.z - b) < c.K.l + 0.5),
      bien = (a, b) => footOK(a, b) && !coche(a, b);
    for (let r = 2.5; r < 60; r += r > 15 ? 4 : 1.5) for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r;
      if (!bien(X, Z)) continue;
      for (const g of [0, 0.5, -0.5, 1.1, -1.1, 2, -2, 3.1]) {
        const h = a + g, c = Math.cos(h), s = Math.sin(h);
        if ([-1, 1, 2.5, 4, 5.5, 7.5].every(k => bien(X + c * k, Z + s * k)) &&
          [1.2, -1.2].every(k => bien(X - s * k, Z + c * k) && bien(X - s * k + c * 3, Z + c * k + s * 3))) return [X, Z, h];
      }
    }
    return [x, z, 0];
  }
  function fin(p, e, n) {   // e: quién gana. n: cuántos salen de caco
    escondeTodo();
    modo = e ? 'botin' : 'preso'; hechos = {};
    E = { p: claro(...p), n };
    if (e) return;
    const [x, z, h] = E.p, c = Math.cos(h), s = Math.sin(h);   // detrás, un coche patrulla con las luces, si cabe
    for (const [a, l] of [[-4.6, -1.5], [-4.6, 2.5], [-3, 4.6], [-3, -4.6], [-8, 0]]) {
      const X = x + c * a - s * l, Z = z + s * a + c * l, g = h + 1.15;
      if (![-2.2, 0, 2.2].every(k => footOK(X + Math.cos(g) * k, Z + Math.sin(g) * k))) continue;
      if (CARS.some(o => Math.hypot(o.x - X, o.z - Z) < o.K.l + 2.8)) continue;
      // ni encima de una columna
      if ([-2, 0, 2].some(k => OBST.some(o => Math.hypot(o[0] - X - Math.cos(g) * k, o[1] - Z - Math.sin(g) * k) < o[2] + 1.6))) continue;
      E.c = CACOS.pon(CACOS.coche(0, 3, 'p'), X, Z, g);
      break;
    }
  }
  function sigue(u, dt, t) {
    if (!E) return;
    const [x, z, h] = E.p, c = Math.cos(h), s = Math.sin(h), Y = groundH(x, z), en = (a, l) => [x + c * a - s * l, z + s * a + c * l];
    if (modo === 'preso') {
      // se lo llevan andando hacia la cámara, cada agente de un brazo, y ahí se queda
      const k = Math.min(u, 3.2), a = -0.9 + 0.62 * k, v = u < 3.2 ? 0.62 : 0, L = fig('caco');
      if (L) {
        CACOSAS.pon(L, ...en(a, 0), h, v, dt, t, () => {
          const d = 0.01 * Math.sin(L.gait * 2);   // las manos por delante: así se ven las esposas
          brazos(1, [[0.062, 1.03 + d, J.ch.z + 0.27], [0.27, 1.13, J.ch.z + 0.02], [-0.062, 1.03 + d, J.ch.z + 0.27], [-0.27, 1.13, J.ch.z + 0.02]]);
          J.gF = J.gB = 0.9;
          J.hd.y -= 0.03; J.hd.z += 0.05 + 0.015 * Math.sin(t * 1.3);   // cabizbajo
        });
        E.m ||= L.body.add(CACOSAS.esposas()).children.at(-1);
        E.m.visible = true;
        E.m.position.copy(J.aF).lerp(J.aB, 0.5);
      }
      [[1, 0.66], [-1, 0.66]].forEach(([q, d], i) => {
        const f = fig('poli', i);
        if (f) CACOSAS.pon(f, ...en(a - 0.1, q * d), h - q * 0.12, v, dt, t, () => q > 0
          ? brazos(1, [[0.38, 1.14, 0.1], [0.31, 1.2, -0.1]]) : brazos(1, [null, null, [-0.38, 1.14, 0.1], [-0.31, 1.2, -0.1]]));
      });
      const g = fig('poli', 2);
      if (g) CACOSAS.pon(g, ...en(-1.5, 1.9), h - 0.25, 0, dt, t, () => brazos(1,
        [[0.17, 1, 0.14], [0.4, 1.17, -0.06], [-0.17, 1, 0.14], [-0.4, 1.17, -0.06]]));
      if (E.c && E.c.m.lamps) E.c.m.lamps.forEach((m, i) => { m.emissiveIntensity = Math.sin(t * 17 + i * Math.PI) > 0 ? 3.2 : 0.2; });
      const q = Math.min(u, 8), C2 = en(5.2 - 0.07 * q, -1.5 + 0.28 * q);
      mira(C2[0], Math.max(groundH(...C2), Y) + 1.55, C2[1], ...[en(a, 0.15)].flatMap(([b, d]) => [b, Y + 1.22 - 0.3 * smooth(2.6, 3.6, u), d]));
      return;
    }
    for (let i = 0; i < E.n; i++) {
      const f = fig('caco', i), l = E.n > 1 ? (i ? 1 : -1) * 0.95 : 0;
      if (!f) continue;
      const w = t * 7.2 + i * 2.1, sal = Math.max(0, Math.sin(w)), ba = u > 5 && u % 4 < 2;   // salta, y a ratos baila
      CACOSAS.pon(f, ...en(0, l), h + 0.35 * Math.sin(t * 2.1 + i), 0, dt, t, () => {
        const m = 0.1 * Math.sin(w * 2), b = 0.16 * Math.sin(w);
        if (ba) brazos(1, [[0.42, 1.5 + b, 0.3], [0.44, 1.26, 0.1], [-0.42, 1.5 - b, 0.3], [-0.44, 1.26, 0.1]]);
        else brazos(1, [[0.4, 1.83 + m, 0.16], [0.4, 1.5, 0.07], [-0.4, 1.83 - m, 0.16], [-0.4, 1.5, 0.07]]);
        J.gF = J.gB = 0.95;
        J.hd.z += 0.02; J.ch.x += 0.03 * Math.sin(w / 2);
      }, 0.3 * sal);
      cuelga(saco(i * 2), f, true); cuelga(saco(i * 2 + 1), f, false);
    }
    for (let i = 0; i < 3; i++) {   // y más en el suelo
      const q = saco(4 + i), P = en(0.35 + 0.25 * (i % 2), [-1.75, 1.8, 2.25][i]);
      q.visible = true; q.position.set(P[0], groundH(...P), P[1]); q.rotation.set(0, i * 2 + h, i === 2 ? 0.12 : 0);
    }
    (B ||= CACOSAS.billetes()).m.visible = true;
    B.mueve(x, Y, z, t);
    if (Math.floor(u * 2) !== Math.floor((u - dt) * 2) && u < 5) sfxThump([523, 659, 784, 1047][Math.floor(u * 2) % 4], 0.18, 0.2);
    const q = Math.min(u, 10), P = en(5.3, -1.9 + 0.33 * q);
    mira(P[0], Math.max(groundH(...P), Y) + 1.45, P[1], x, Y + 1.35 - 0.3 * smooth(2.6, 3.6, u), z);
  }

  function escondeTodo() {
    for (const k in F) if (F[k]) F[k].inn.visible = false;
    for (const s of S) if (s) s.visible = false;
    if (B) B.m.visible = false;
    if (E && E.m) E.m.visible = false;
    if (E && E.m) E.m.removeFromParent();
    E = null; modo = '';
  }
  return { intro, sienta, fin, sigue, letra, quita: escondeTodo, get modo() { return modo; } };
})();
