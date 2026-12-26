'use strict';
// =====================================================================================
//  EL MINIGOLF, los nueve hoyos y cómo rueda la bola. Aquí no se dibuja nada (minigolf-dibujo.js) ni se manda nada (minigolf.js).
//  Está en el claro que hay tierra adentro del circuito de buggys. La bola rueda igual en todos los móviles: a pasos fijos de 1/240 s.
//  Cada hoyo tiene sus metros: s, hacia delante desde la salida · d, a la derecha. Para añadir uno: una ficha en HOYOS.
//    P      el contorno, dando la vuelta (primero el lado de d negativa)      hoyo   dónde está el agujero
//    h      altura de la moqueta (si no es llana)                             fijos  bloques que estorban: contornos cerrados
//    post   postes redondos [s, d, r]                                         mov    lo que se mueve: t → { seg, circ }
//    agua   true si ahí se cae al agua                                        guia   hacia dónde mirar desde ese punto
// =====================================================================================
const GOLF = (() => {
  const X = -84, Z = 303, U = 28, V = 21, Y = 2.5;   // el solar: centro, media medida y altura del suelo
  const RB = 0.05, RC = 0.13, VMAX = 7.6, G = 7, ROCE = 0.8, DT = 1 / 240, MAXG = 8;
  const arco = (cx, cy, r, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + (a1 - a0) * i / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
  const fondo = (w, cx, r, cy = 0) => {   // un pasillo de media anchura w que acaba en un ruedo
    const a = Math.PI - Math.asin(w / r);
    return [[-0.9, -w], ...arco(cx, cy, r, -a, a), [-0.9, w]];
  };
  const suave = (a, b, x) => {
    const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };
  const caja = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]];
  const LOOP = { s: 5, a: -0.25, b: 0.25, w: 0.22, r: 0.55 };
  const MOLINO = { s: 5.3, w: 1.15 }, BOLAS = [[3.2, 0], [5.4, 2.1], [7.6, 4.2]];
  const bolaEn = (i, t) => 0.74 * Math.sin(1.75 * t + BOLAS[i][1]);
  const MUELLE_ = [caja(2.3, 4.6, -0.8, 0.8), caja(4.6, 7, -0.8, 2), caja(7, 8.7, 0.2, 2)];
  const HOYOS = [
    { n: 'La bienvenida', par: 2, u: -24, v: -8, k: 1, P: fondo(1, 9.3, 1.75), hoyo: [9.6, 0], post: [[5, -0.52, 0.17], [5, 0.52, 0.17]] },
    { n: 'El codo', par: 3, u: -7, v: -10.3, k: 1, hoyo: [7.9, 4.7],
      P: [[-0.9, -1], [7.7, -1], [9, 0.3], [9, 5.7], [6.8, 5.7], [6.8, 1], [-0.9, 1]], guia: (s, d) => (s < 6.7 && d < 1.2 ? [7.9, 0] : null) },
    { n: 'La duna', par: 3, u: 9, v: -8, k: 1, P: fondo(1, 10, 1.8), hoyo: [10.4, 0.6],
      h: s => (Math.abs(s - 4.7) < 1.7 ? 0.42 * Math.cos((s - 4.7) / 1.7 * Math.PI / 2) ** 2 : 0) },
    { n: 'La cueva', par: 3, u: 24, v: 3.5, k: -1, P: fondo(1.1, 9.8, 1.8), hoyo: [10.3, -0.5],
      fijos: [caja(4.2, 6.6, -1.1, -0.32), caja(4.2, 6.6, 0.32, 1.1)] },
    { n: 'El molino', par: 3, u: 7, v: 3.5, k: -1, P: fondo(1.1, 10, 1.8), hoyo: [10.4, 0.4],
      fijos: [caja(5.6, 6.7, -1.1, -0.32), caja(5.6, 6.7, 0.32, 1.1)],
      mov: t => ({ seg: molinoTapa(t) ? [[MOLINO.s, -0.32, MOLINO.s, 0.32]] : [], circ: [] }) },
    { n: 'Las boyas', par: 3, u: -10, v: 3.5, k: -1, P: fondo(1.1, 10.6, 1.8), hoyo: [11, 0],
      mov: t => ({ seg: [], circ: BOLAS.map(([s, f], i) => [s, bolaEn(i, t), 0.2, 0, 0.74 * 1.75 * Math.cos(1.75 * t + f)]) }) },
    { n: 'El looping', par: 3, u: -24, v: 15, k: 1, P: fondo(1, 9.7, 2), hoyo: [10.1, 0], loop: LOOP,
      fijos: [[[2.4, -1], [4.2, -0.47], [4.9, -0.47], [4.9, -1]], [[2.4, 1], [4.9, 1], [4.9, -0.03], [4.2, -0.03]],
        [[5.1, -1], [5.1, 0.03], [5.7, 0.03], [7, -1]], [[5.1, 0.47], [5.1, 1], [7, 1], [5.7, 0.47]]],
      guia: s => (s < 5 ? [5, -0.25] : null) },
    { n: 'El volcán', par: 3, u: -7, v: 15, k: 1, P: fondo(1, 8.2, 3), hoyo: [8.2, 0],
      h: (s, d) => 0.5 * (1 - suave(0.45, 2, Math.hypot(s - 8.2, d))) },
    { n: 'El embarcadero', par: 4, u: 9, v: 14.6, k: 1, hoyo: [11.5, 0.7], post: [[9.7, 0.35, 0.34]],
      P: [[-0.9, -1.1], [2.3, -1.1], [2.3, -2.1], [8.7, -2.1], ...arco(10.6, 0.7, 2, -2.824, 2.824, 18), [8.7, 2.7], [2.3, 2.7], [2.3, 1.1], [-0.9, 1.1]],
      agua: (s, d) => s > 2.3 && s < 8.7 && !MUELLE_.some(([a, , c]) => s >= a[0] && s <= c[0] && d >= a[1] && d <= c[1]),
      guia: (s, d) => (s < 4.4 ? [5.6, 0.2] : s < 8.6 ? [8.7, Math.max(0.9, d)] : null) }];
  const giro = t => (t * MOLINO.w) % (Math.PI / 2);   // las aspas: a cero, una mira hacia abajo
  function molinoTapa(t) {
    const g = giro(t);
    return g < 0.24 || g > Math.PI / 2 - 0.24;
  }
  // los bordes de cada hoyo, ya partidos en tramos
  for (const H of HOYOS) {
    H.alto = H.h || (() => 0);
    H.seg = [];
    for (const L of [H.P, ...(H.fijos || [])]) L.forEach((p, i) => H.seg.push([...p, ...L[(i + 1) % L.length]]));
    H.post ||= [];
  }
  const aMundo = (H, s, d) => [X + H.u + H.k * s, Z + H.v + H.k * d], angulo = (H, a) => a + (H.k < 0 ? Math.PI : 0);
  const aHoyo = (H, x, z) => [(x - X - H.u) * H.k, (z - Z - H.v) * H.k];
  const mira = (H, s, d) => (H.guia && H.guia(s, d)) || H.hoyo;
  const dentro = (x, z, m = 0) => Math.abs(x - X) < U + m && Math.abs(z - Z) < V + m;

  // ---- la bola: { s, d, a, b (velocidad), y (lo que va por el aire), lo (dentro del looping), fin: '' | 'para' | 'hoyo' | 'agua' }
  const bola = (s, d, a = 0, b = 0) => ({ s, d, a, b, y: 0, vy: 0, lo: null, fin: '', t: 0, golpe: 0 });
  function rebota(B, px, pd, r, e, wa = 0, wb = 0) {   // contra un punto; wa y wb, a qué velocidad va él
    let n = B.s - px, m = B.d - pd;
    const l = Math.hypot(n, m);
    if (l >= r || l < 1e-9) return;
    n /= l;
    m /= l;
    B.s = px + n * r;
    B.d = pd + m * r;
    const v = (B.a - wa) * n + (B.b - wb) * m;
    if (v >= 0) return;
    B.a -= (1 + e) * v * n;
    B.b -= (1 + e) * v * m;
    B.golpe = Math.max(B.golpe, -v);
  }
  function tramo(B, [a, b, c, d]) {
    const x = c - a, y = d - b, k = Math.min(1, Math.max(0, ((B.s - a) * x + (B.d - b) * y) / (x * x + y * y)));
    rebota(B, a + x * k, b + y * k, RB, 0.72);
  }
  function looping(B, Q) {
    const q = B.lo;
    q.w -= G / Q.r * Math.sin(q.th) * DT;
    q.th += q.w * DT;
    const v = q.w * Q.r;
    B.s = Q.s + Q.r * Math.sin(q.th);
    B.y = Q.r * (1 - Math.cos(q.th));
    B.d = q.d + (Q.b - Q.a) * Math.min(1, Math.max(0, q.th / (2 * Math.PI)));
    if (q.th >= 2 * Math.PI) Object.assign(B, { s: Q.s + 0.02, y: 0, vy: 0, a: Math.abs(v), b: 0, lo: null });
    else if (q.th <= 0) Object.assign(B, { s: Q.s - 0.02, y: 0, vy: 0, a: -Math.abs(v), b: 0, lo: null });
    else if (Math.cos(q.th) < 0 && v * v / Q.r + G * Math.cos(q.th) < 0) Object.assign(B, { s: Q.s - 0.06, d: q.d, vy: 0, a: -0.7, b: 0, lo: null });   // se cae
  }
  function paso(H, B, t) {   // un pasito de DT; t, la hora de lo que se mueve
    if (B.fin) return;
    B.t += DT;
    if (B.lo) {
      looping(B, H.loop);
      return;
    }
    if (B.y > 0) {
      B.vy -= 9.8 * DT;
      B.y = Math.max(0, B.y + B.vy * DT);
    }
    const e = 0.02, gs = H.h ? (H.h(B.s + e, B.d) - H.h(B.s - e, B.d)) / (2 * e) : 0, gd = H.h ? (H.h(B.s, B.d + e) - H.h(B.s, B.d - e)) / (2 * e) : 0;
    const cs = H.hoyo[0] - B.s, cd = H.hoyo[1] - B.d, c = Math.hypot(cs, cd);
    let v = Math.hypot(B.a, B.b);
    if (c < RC && v < 2.5) {
      B.fin = 'hoyo';
      return;
    }
    let fa = -G * gs, fb = -G * gd;
    if (c < 0.3 && c > 0.01 && v < 1.2) {   // cerca del agujero, el suelo cae un poco hacia él
      fa += cs / c * 1.1;
      fb += cd / c * 1.1;
    }
    if (v < 0.03 && Math.hypot(fa, fb) < ROCE || B.t > 16) {
      B.fin = 'para';
      return;
    }
    B.a += fa * DT;
    B.b += fb * DT;
    v = Math.hypot(B.a, B.b);
    const k = v > 0 ? Math.max(0, v - (ROCE + 0.14 * v) * DT) / v : 0;
    B.a *= k;
    B.b *= k;
    const s0 = B.s, Q = H.loop;
    B.s += B.a * DT;
    B.d += B.b * DT;
    if (Q && (s0 - Q.s) * (B.s - Q.s) <= 0 && s0 !== B.s) {
      const va = B.a > 0, m = va ? Q.a : Q.b;
      if (Math.abs(B.d - m) < Q.w) {
        B.lo = { th: va ? 0.001 : 2 * Math.PI - 0.001, w: B.a / Q.r, d: Q.a };
        return;
      }
    }
    if (H.agua && H.agua(B.s, B.d)) {
      B.fin = 'agua';
      return;
    }
    for (const q of H.seg) tramo(B, q);
    for (const [a, b, r] of H.post) rebota(B, a, b, r + RB, 0.85);
    if (!H.mov) return;
    const M = H.mov(t);
    for (const q of M.seg) tramo(B, q);
    for (const [a, b, r, wa, wb] of M.circ) rebota(B, a, b, r + RB, 0.7, wa, wb);
  }
  const fuerza = p => 0.35 + (VMAX - 0.35) * p ** 1.35;   // de la goma (0 a 1) a metros por segundo
  return { X, Z, U, V, Y, RB, RC, DT, MAXG, HOYOS, LOOP, MOLINO, BOLAS, MUELLE: MUELLE_, bolaEn, giro, aMundo, aHoyo, angulo, mira, dentro, bola, paso, fuerza };
})();
{ // el suelo del minigolf: llano, y alrededor baja hasta el campo
  const g0 = groundH;
  groundH = (x, z) => {
    if (!GOLF.dentro(x, z, 3)) return g0(x, z);
    const k = Math.max(Math.abs(x - GOLF.X) - GOLF.U, Math.abs(z - GOLF.Z) - GOLF.V) / 3;
    return k <= 0 ? GOLF.Y : GOLF.Y + (g0(x, z) - GOLF.Y) * k;
  };
}
