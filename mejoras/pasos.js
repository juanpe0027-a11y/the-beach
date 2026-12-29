'use strict';
// =====================================================================================
//  PASOS: el andar y el correr de personas reales, grabadas con sensores (pasos-datos.js), en vez de fórmulas.
// =====================================================================================
//  Se pone encima de la postura de andar (poseWalk), que sigue siendo la base de casi todas las actividades:
//  - piernas y cadera: la zancada se estira o se encoge para que el pie que apoya vaya a la velocidad a la que se avanza, y no patine
//  - tronco, cabeza y brazos: se guardan en J.an y los pone poseHuman (humano.js). Si después alguien mueve ese brazo o ese tronco
//    (llevar la tabla, un golpe, botar el balón…), manda lo que haya puesto él: se nota porque el punto ya no está donde se dejó aquí
//  Quietos, la postura de siempre.
//  PASOS.pon(0) vuelve a las fórmulas.
const PASOS = (() => {
  // columnas: caderas (2 × 3) · pies (2 × [x, y, z, punta hacia abajo, punta hacia fuera]) · tronco (6 giros) · brazos (4 direcciones) · manos (2 giros)
  const NC = 60, PIE = 6, TOR = 16, BRA = 40, MAN = 52, HUESOS = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'], D = PASOS_DATOS, C = {};
  for (const k of ['anda', 'trota', 'corre']) {
    const s = atob(D[k].d), b = new Uint8Array(s.length);
    for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i);
    C[k] = { ...D[k], f: Float32Array.from(new Int16Array(b.buffer), x => x / 10000) };
  }
  // a qué altura va la cadera según lo larga que sea la zancada: la justa para que la pierna que más se estira se quede casi recta, como al andar
  // de verdad. Con pasos cortos sube; si no, se andaría agachado. Una casilla por cada 0,15 de zancada
  const PZ = 0.15, NZ = 11;
  for (const k of ['anda', 'trota', 'corre']) {
    const c = C[k], f = c.f;
    c.hy = 0;
    for (let i = 0; i < c.n; i++) c.hy += f[i * NC + 1] / c.n;   // las dos caderas dan la misma media
    c.sube = Array.from({ length: NZ }, (_, z) => {
      let m = 9;
      for (let i = 0; i < c.n; i++) for (const [h, p] of [[0, PIE], [3, PIE + 5]]) {
        const o = i * NC, dx = f[o + p] - f[o + h], s = Math.min(1, z * PZ), dz = f[o + p + 2] * s - f[o + h + 2];
        const y = c.hy + (f[o + h + 1] - c.hy) * s - Math.max(0, f[o + p + 1]) * lerp(0.6, 1, s);
        m = Math.min(m, Math.sqrt(Math.max(0, c.ext * c.ext - dx * dx - dz * dz)) - y);
      }
      return m;
    });
  }
  const sube = (c, s) => {
    const x = clamp(s / PZ, 0, NZ - 1.001), i = Math.floor(x);
    return lerp(c.sube[i], c.sube[i + 1], x - i);
  };
  let si = true;
  const M = new Float32Array(NC), A = new Float32Array(NC);
  const v = V3(), H = V3(), F = V3(), K = V3(), P = V3(), q = new T.Quaternion(), q1 = new T.Quaternion();

  // los giros se suman con el mismo signo, o la mezcla daría la vuelta por el lado largo
  function mezcla(a, b, k, out) {
    for (let i = 0; i < NC; i++) out[i] = a[i] + (b[i] - a[i]) * k;
    for (const [i0, n] of [[TOR, 6], [MAN, 2]]) for (let j = 0; j < n; j++) {
      const i = i0 + j * 4;
      if (a[i] * b[i] + a[i + 1] * b[i + 1] + a[i + 2] * b[i + 2] + a[i + 3] * b[i + 3] < 0) for (let c = i; c < i + 4; c++) out[c] = a[c] - (b[c] + a[c]) * k;
    }
    return out;
  }
  function saca(c, u, out) {   // el instante u (0 a 1) de un movimiento
    const x = ((u % 1) + 1) % 1 * c.n, i = Math.floor(x) % c.n, j = (i + 1) % c.n;
    return mezcla(c.f.subarray(i * NC, i * NC + NC), c.f.subarray(j * NC, j * NC + NC), x - Math.floor(x), out);
  }

  // El cuerpo pasa de andar a correr (y al revés) a su propio paso, en algo más de medio segundo, aunque la velocidad cambie de golpe: sigue a la
  // velocidad como un muelle sin rebote, y así ni arranca ni acaba de sopetón. Se guarda en cada persona; si llevaba un rato sin dibujarse, se pone al día
  function ritmo(h, sp, t) {
    const r = h.paso ||= { t: -9, x: sp, v: 0 }, dt = t - r.t, w = 8;
    r.t = t;
    if (dt < 0 || dt > 0.25) {
      r.x = sp;
      r.v = 0;
    } else if (dt > 0) {   // la solución exacta del muelle: da lo mismo a 30 que a 120 fotogramas
      const d = r.x - sp, c = r.v + w * d, e = Math.exp(-w * dt);
      r.x = sp + (d + c * dt) * e;
      r.v = (r.v - w * c * dt) * e;
    }
    return r.x;
  }

  // ---- lo que se lleva J hasta poseHuman
  const an = { k: 0, Q: M, ch: V3(), hd: V3(), e: { F: V3(), B: V3() }, a: { F: V3(), B: V3() }, torso, brazos };
  const cerca = (a, b) => 1 - smooth(0.002, 0.07, a.distanceTo(b));
  function reposo(h) {   // cómo está cada hueso sin postura, visto desde el cuerpo
    for (const k in h.b) h.b[k].quaternion.copy(h.rest[k]);
    h.root.updateMatrixWorld(true);
    hM.inv.copy(h.root.matrixWorld).invert();
    const r = h.an = {};
    for (const n of [...HUESOS, 'LeftHand', 'RightHand']) r[n] = relQuat(h.b[n], new T.Quaternion()).clone();
    // el movimiento se grabó con los brazos en cruz: la mano, como si la nuestra también lo estuviera
    for (const [n, s] of [['Left', 1], ['Right', -1]]) {
      relPos(h.b[n + 'ForeArm'], v);
      relPos(h.b[n + 'Hand'], K);
      r[n + 'Hand'].premultiply(q.setFromUnitVectors(K.sub(v).normalize(), H.set(s, 0, 0)));
    }
  }
  const gira = (h, n, i, k) => {
    const b = h.b[n];
    q.fromArray(an.Q, i).normalize().multiply(h.an[n]);
    setBoneRelQuat(b, relQuat(b, q1).slerp(q, k));
  };
  function torso(h, j) {
    if (!h.an) return;
    const k = an.k * Math.min(cerca(j.ch, an.ch), cerca(j.hd, an.hd));
    if (k > 0.01) HUESOS.forEach((n, i) => gira(h, n, TOR + i * 4, k));
  }
  const DIR = V3();
  function brazos(h, j, L, R) {   // la dirección de cada hueso, desde donde esté de verdad el hombro
    if (!h.an) return;
    [[L, 'Left', 0], [R, 'Right', 1]].forEach(([N, lado, s]) => {
      const k = an.k * Math.min(cerca(j['e' + N], an.e[N]), cerca(j['a' + N], an.a[N]));
      if (k < 0.01) return;
      const b = h.b, i = BRA + s * 6;
      for (const [o, hijo, c, obj] of [[b[lado + 'Arm'], b[lado + 'ForeArm'], i, j['e' + N]], [b[lado + 'ForeArm'], b[lado + 'Hand'], i + 3, j['a' + N]]]) {
        relPos(o, H);
        relPos(hijo, F);
        const l = F.distanceTo(H);
        P.copy(obj).sub(H).setLength(l);
        P.lerp(DIR.fromArray(an.Q, c).setLength(l), k * k).add(H);
        aimBone(o, hijo, P);
      }
      gira(h, lado + 'Hand', MAN + s * 4, k * 0.6);
    });
  }

  const antes = poseWalk;
  poseWalk = function (W, h, mode, t) {
    antes(W, h, mode, t);
    J.an = an;
    an.k = 0;
    if (!si || !h || !h.b) return;
    const sp = W.sp || 0, cr = W.cr || 0, libre = 1 - clamp(cr * 2.5, 0, 1), amp = smooth(0, 0.9, sp);
    const k = libre * amp * (1 - Math.max(W.pu || 0, W.sl > 0 ? 1 : 0, W.hu > 0 ? 1 : 0));
    const sv = ritmo(h, sp, t);
    if (k < 0.01) return;
    if (!h.an) reposo(h);
    // qué movimiento toca y en qué instante
    const a = h.thigh || 0.43, b = h.shin || 0.43, e = a + b, S = sp * TAU / gaitRate(sp) / e, y0 = (J.hF.y + J.hB.y) / 2, x0 = (J.hF.x + J.hB.x) / 2;
    {
      const u = (W.gait || 0) / TAU, run = smooth(1.8, 3.3, sv), spr = smooth(2.9, 4.25, sv);
      let zan = C.anda.zan;
      saca(C.anda, u, M);
      if (run > 0) {
        mezcla(M, saca(C.trota, u, A), run, M);
        zan = lerp(zan, C.trota.zan, run);
      }
      if (spr > 0) {
        mezcla(M, saca(C.corre, u, A), spr, M);
        zan = lerp(zan, C.corre.zan, spr);
      }
      // caderas y piernas. s: cuánto se estira la zancada para que el pie apoyado vaya justo a la velocidad a la que se avanza
      const s = clamp(S / zan, 0.1, 1.12), s1 = Math.min(1, s), mz = (x, y, z) => lerp(lerp(x, y, run), z, spr);
      const hy = mz(C.anda.hy, C.trota.hy, C.corre.hy), alza = mz(sube(C.anda, s), sube(C.trota, s), sube(C.corre, s));
      [['F', 0], ['B', 1]].forEach(([N, i]) => {
        const c = i * 3, p = PIE + i * 5, g = M[p + 3] * lerp(0.5, 1, s1), fuera = M[p + 4];
        H.set(M[c] * e, 0.09 + (hy + (M[c + 1] - hy) * s1 + alza) * e, M[c + 2] * e);
        F.set(M[p] * e, 0.09 + Math.max(0, M[p + 1]) * lerp(0.6, 1, s1) * e, M[p + 2] * e * s);
        // la pierna llega a estirarse poco a poco: con un tope seco, la rodilla daría un golpe
        const d = F.distanceTo(H), L0 = e * 0.98, L1 = e * 0.018;
        if (d > L0) F.sub(H).setLength(L0 + L1 * (1 - Math.exp((L0 - d) / L1))).add(H);
        kneeIK(H, F, a, b, K);
        const l = 0.155 * Math.cos(g) - 0.045 * Math.sin(g);
        P.set(F.x + 0.16 * Math.sin(fuera), F.y - 0.045 * Math.cos(g) - 0.155 * Math.sin(g), F.z + l);
        J['h' + N].lerp(H, k);
        J['f' + N].lerp(F, k);
        J['k' + N].lerp(K, k);
        J['toe' + N].lerp(P, k);
      });
    }
    v.set((J.hF.x + J.hB.x) / 2 - x0, (J.hF.y + J.hB.y) / 2 - y0, 0);
    for (const n of ['ch', 'sF', 'sB', 'hd', 'eF', 'eB', 'aF', 'aB']) J[n].add(v);
    J.tw *= 1 - k;
    // los brazos, salvo el que lleva algo
    [['F', W.carry || 0, 0], ['B', W.right || 0, 1]].forEach(([N, lleva, i]) => {
      const c = k * (1 - lleva), S = J['s' + N], j = BRA + i * 6;
      F.fromArray(M, j).multiplyScalar(0.275).add(S);
      H.fromArray(M, j + 3).multiplyScalar(0.25).add(F);
      J['e' + N].lerp(F, c);
      J['a' + N].lerp(H, c);
      an.e[N].copy(lleva > 0.02 ? v.set(9, 9, 9) : J['e' + N]);
      an.a[N].copy(J['a' + N]);
    });
    an.ch.copy(J.ch);
    an.hd.copy(J.hd);
    an.k = k;
  };
  return { C, an, pon: n => { si = !!n; }, puesto: () => si };
})();
