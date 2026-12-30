'use strict';
// =====================================================================================
//  EL CIRCUITO DE MINIMOTOS, por las calles cortadas del Puerto (la plaza de los ficus y las cuatro calles de alrededor): por dónde va, qué
//  altura tiene, dónde están las vallas y por dónde se puede cruzar. Va antes que calles.js, que le pide el suelo (alto) y las celdas (corta).
//  Lo que se ve está en minimotos-calles.js; la carrera, en minimotos-carrera.js.
//  s = metros desde la salida, en el sentido de la carrera · d = metros al centro (+, a la derecha)
// =====================================================================================
const MCIR = (() => {
  const W = 3.8, VAL = W + 0.65, FIN = W + 0.45;   // media anchura, a cuánto está la valla y hasta dónde baja el asfalto nuevo
  const PTS = [[575, 403], [590, 407.5], [605, 412.5], [622, 417.5], [640, 425.5], [655, 432.6], [668, 434.8], [680, 434], [690, 435], [700, 439.5], [720, 448.5],
    [740, 457.5], [760, 466.5], [780, 475], [792, 480], [802, 484.3], [808.5, 488.5], [810.3, 495], [808, 502], [802.5, 506.3], [794, 506.3], [785, 503.5], [778, 505.5], [772, 513.5],
    [763, 520.5], [753, 523], [745.5, 518.5], [745, 509], [747.5, 498], [745.5, 488.5], [737, 481.5], [727, 478], [718.5, 480], [715.5, 489], [713.5, 500],
    [711, 510], [706, 522], [701, 540], [696.2, 560], [692.5, 575], [688.6, 590], [684.4, 606], [682, 619], [676.8, 630.2], [666, 633.3], [650, 629.3],
    [630, 625.4], [610, 620.8], [590, 616.6], [570, 611.9], [553, 607.6], [541.8, 601], [534.5, 590], [529.5, 577], [529.5, 560], [533.5, 540], [537.5, 520],
    [541.5, 500], [546, 480], [550.5, 460], [554.5, 440], [558, 421], [562.5, 408.5]];
  const SX = [], SZ = [], SH = [], SK = [], N = PTS.length;
  {   // una curva suave por todos los puntos, alisada tres veces y partida cada medio metro
    let L = [];
    const f = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i < N; i++) {
      const [a, b, c, d] = [-1, 0, 1, 2].map(k => PTS[(i + k + N) % N]);
      for (let j = 0; j < 20; j++) L.push([f(a[0], b[0], c[0], d[0], j / 20), f(a[1], b[1], c[1], d[1], j / 20)]);
    }
    for (let r = 0; r < 3; r++) L = L.map((p, i) => {
      let x = 0, z = 0;
      for (let k = -6; k < 7; k++) {
        const q = L[(i + k + L.length) % L.length];
        x += q[0] / 13;
        z += q[1] / 13;
      }
      return [x, z];
    });
    L.push(L[0]);
    let T_ = 0;
    for (let i = 0; i < L.length - 1; i++) T_ += Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]);
    const n = Math.round(T_ * 2), paso = T_ / n;
    let q = 0;
    for (let i = 0; i < L.length - 1 && SX.length < n; i++) {
      const l = Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]);
      for (; q < l && SX.length < n; q += paso) {
        SX.push(L[i][0] + ((L[i + 1][0] - L[i][0]) * q) / l);
        SZ.push(L[i][1] + ((L[i + 1][1] - L[i][1]) * q) / l);
      }
      q -= l;
    }
  }
  const M = SX.length, PASO = 0.5, LARGO = M * PASO, mod = i => ((i % M) + M) % M, gira = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  for (let i = 0; i < M; i++) SH.push(Math.atan2(SZ[mod(i + 1)] - SZ[mod(i - 1)], SX[mod(i + 1)] - SX[mod(i - 1)]));
  for (let i = 0; i < M; i++) SK.push(gira(SH[mod(i - 5)], SH[mod(i + 5)]) / 5);   // lo cerrada que es la curva: 1 / radio, + a la derecha
  const punto = (s, d = 0) => {
    const i = mod(Math.round(s / PASO)), h = SH[i];
    return [SX[i] - Math.sin(h) * d, SZ[i] + Math.cos(h) * d, h];
  };
  // ---- el parque de salida, a la izquierda de la recta: ahí está el furgón. Es un marco con u a lo largo de la recta y v hacia el mar
  const PQ = (() => {
    const [x, z, h] = punto(12), c = Math.cos(h), s = Math.sin(h);
    return { x, z, h, U: 11.5, V0: VAL, V1: 14.6, PUERTA: [2.2, 5], SALE: [-8, -1.5], en: (u, v) => [x + c * u + s * v, z + s * u - c * v],
      inv: (X, Z) => [c * (X - x) + s * (Z - z), s * (X - x) - c * (Z - z)] };
  })();
  // por dónde se cruza andando: hay un paso en las dos vallas, con su cinta
  const CRUCES = [36, 107, 194, 283, 398, 470, 578, 652, 716, 786];
  // las calles que se cortan: [x, z, x, z] de lado a lado de la calzada
  const CORTES = [[550.5, 389], [567.5, 393], [603, 394], [613, 397.5], [597.5, 424], [606, 426.5], [674.5, 419.5], [684, 422.5], [667.5, 447.5], [678.5, 450.5],
    [728, 436.5], [735, 439], [758.5, 453], [768, 456.6], [811, 473.5], [820.5, 477.5], [799, 514.5], [809, 517.5], [818.5, 498.5], [815.5, 508.5],
    [732, 531.5], [743, 534.5], [689, 629], [686.8, 638], [636, 612], [648, 615], [593.5, 622], [603.5, 624.5], [632.5, 630.5], [641, 632.5], [565, 598], [574, 600.5], [553.5, 614.5],
    [563, 617], [541.5, 606.5], [549, 612], [521, 588], [531, 584.5]].reduce((a, p, i) => (i % 2 ? a[a.length - 1].push(...p) : a.push([...p]), a), []);

  // ---- la rejilla de medio metro: a qué punto toca cada sitio (IDX, DD) y qué hay (T_: 1 no pasan los vehículos, 2 no pasa la gente)
  const P = 0.5, X0 = Math.floor(Math.min(...SX)) - 24, Z0 = Math.floor(Math.min(...SZ)) - 28;
  const GX = Math.ceil((Math.max(...SX) + 24 - X0) / P), GZ = Math.ceil((Math.max(...SZ) + 24 - Z0) / P);
  const IDX = new Int16Array(GX * GZ).fill(-1), DD = new Float32Array(GX * GZ).fill(99), TP = new Uint8Array(GX * GZ), RC = Math.ceil(6.5 / P);
  for (let i = 0; i < M; i++) {
    const cx = Math.round((SX[i] - X0) / P - 0.5), cz = Math.round((SZ[i] - Z0) / P - 0.5), c = Math.cos(SH[i]), n = Math.sin(SH[i]);
    for (let b = -RC; b <= RC; b++) for (let a = -RC; a <= RC; a++) {
      const k = (cz + b) * GX + cx + a, x = X0 + (cx + a + 0.5) * P - SX[i], z = Z0 + (cz + b + 0.5) * P - SZ[i], q = Math.hypot(x, z);
      if (q >= Math.abs(DD[k]) || q > 6.3) continue;
      DD[k] = (z * c - x * n < 0 ? -1 : 1) * q;
      IDX[k] = i;
    }
  }
  const celda = (x, z) => {
    const i = Math.floor((x - X0) / P), j = Math.floor((z - Z0) / P);
    return i < 0 || j < 0 || i >= GX || j >= GZ ? -1 : j * GX + i;
  };
  const donde = (x, z) => {
    const k = celda(x, z);
    return k < 0 || IDX[k] < 0 ? null : [IDX[k] * PASO, DD[k]];
  };
  const en = (x, z, m = 0) => {
    const k = celda(x, z);
    return k >= 0 && Math.abs(DD[k]) < W + m;
  };
  const cruce = s => CRUCES.some(c => Math.abs(gira(((s - c) / LARGO) * Math.PI * 2, 0)) * LARGO < 1.3 * Math.PI * 2);
  const enPQ = (x, z, m = 0) => {
    const [u, v] = PQ.inv(x, z);
    return Math.abs(u) < PQ.U + m && v > PQ.V0 - 0.6 && v < PQ.V1 + m;
  };
  {
    const pinta = (a, b, c, d, r, bit, salvo) => {   // una pared recta de grosor 2r
      const L = Math.hypot(c - a, d - b);
      for (let q = 0; q <= L; q += 0.2) {
        const x = a + ((c - a) * q) / L, z = b + ((d - b) * q) / L;
        if (salvo && salvo(q, L)) continue;
        for (let e = -r; e <= r + 0.01; e += r / 2) {
          const k = celda(x - ((d - b) / L) * e, z + ((c - a) / L) * e);
          if (k >= 0) TP[k] |= bit;
        }
      }
    };
    for (let k = 0; k < TP.length; k++) {
      const a = Math.abs(DD[k]);
      if (a < W + 0.25 || a > W + 1.05) continue;
      const s = IDX[k] * PASO, [u] = PQ.inv(X0 + ((k % GX) + 0.5) * P, Z0 + (Math.floor(k / GX) + 0.5) * P);
      if (DD[k] < 0 && (s < 30 || s > LARGO - 5) && u > PQ.SALE[0] && u < PQ.SALE[1]) continue;   // del parque a la recta se sale rodando
      TP[k] = cruce(s) ? 1 : 3;
    }
    const e = (u, v) => PQ.en(u, v), { U, V0, V1, PUERTA } = PQ;
    pinta(...e(-U, V0), ...e(-U, V1), 0.4, 3);
    pinta(...e(U, V0), ...e(U, V1), 0.4, 3);
    pinta(...e(-U, V1), ...e(U, V1), 0.4, 1);
    pinta(...e(-U, V1), ...e(U, V1), 0.4, 2, q => q - U > PUERTA[0] && q - U < PUERTA[1]);
    for (const c of CORTES) {   // por el bordillo pasa quien va andando
      pinta(...c, 0.5, 1);
      pinta(...c, 0.5, 2, (q, L) => q < 1.2 || q > L - 1.2);
    }
  }
  const valla = (x, z) => {   // lo pregunta carHit (jeep.js)
    const k = celda(x, z);
    return k >= 0 && (TP[k] & 1) > 0;
  };
  const corta = (x, z) => {   // y canWalk (andar.js)
    const k = celda(x, z);
    return k >= 0 && (TP[k] & 2) > 0;
  };

  // ---- la altura: el terreno de debajo tiene baches de foto; el asfalto nuevo va por encima de todos, liso y con las dos orillas a nivel
  const ALT = new Float32Array(M);
  function nivela(H) {   // H: el terreno sin calles (gH0)
    const top = SX.map((_, i) => {
      let m = -9;
      for (const d of [-3.2, -1.6, 0, 1.6, 3.2]) m = Math.max(m, H(...punto(i * PASO, d)));
      return m;
    });
    for (let i = 0; i < M; i++) {
      let a = 0, n = 0;
      for (let j = -10; j <= 10; j++) {
        const k = 11 - Math.abs(j);
        a += Math.max(top[mod(i + j)], top[mod(i + j - 3)], top[mod(i + j + 3)]) * k;
        n += k;
      }
      ALT[i] = a / n + 0.15;
    }
  }
  const nivel = s => ALT[mod(Math.round(s / PASO))];
  function alto(x, z, h) {   // h: lo que habría sin circuito
    const k = celda(x, z);
    if (k < 0) return h;
    const a = Math.abs(DD[k]);
    if (a > FIN + 0.5) return h;
    const y = ALT[IDX[k]];
    return a <= FIN ? y : y + (h - y) * ((a - FIN) / 0.5);
  }
  const caja = (x, z, m = 0) => x > X0 - m && x < X0 + GX * P + m && z > Z0 - m && z < Z0 + GZ * P + m;
  // lo que tiene que quedar despejado de árboles y coches: la calle cortada, con sus dos aceras, y el parque
  function libre(x, z, m = 0) {
    if (!caja(x, z, m)) return false;
    if (enPQ(x, z, m)) return true;
    const r = (VAL + m) ** 2;
    for (let i = 0; i < M; i += 4) if ((SX[i] - x) ** 2 + (SZ[i] - z) ** 2 < r) return true;
    return false;
  }
  return { W, VAL, FIN, M, PASO, LARGO, SX, SZ, SH, SK, PQ, CRUCES, CORTES, punto, donde, en, enPQ, valla, corta, nivela, nivel, alto, caja, libre, cruce };
})();
