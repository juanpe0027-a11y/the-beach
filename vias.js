'use strict';
// =====================================================================================
//  LA CARRETERA DE DOS ALTURAS (de la rotonda del Náutico hacia dentro) Y EL CAMINO DEL MAR (del Puerto a Canet): el suelo y los árboles.
//    Arriba, pegada a las casas, la calle de Canet; abajo, pegada al bosque, la que va al Puerto. Entre las dos, un talud de tierra con una fila de
//    árboles. Se puede bajar por cualquier hueco y por las dos RAMPAS. Medida sobre la foto aérea del IGN, y un poco más ancha.
//    El camino del mar es de grava, con su hombro y una escollera baja hasta el agua, y sube a la rotonda con un poco de rampa.
//  Va antes de calles.js, que pregunta por alto() y zona() y llama a calza() y a pon(). Los ARBOLES los planta tierra.js; el dibujo, en vias-dibujo.js.
// =====================================================================================
const VIAS = (() => {
  // z, borde de dentro de la calle de arriba, y los dos bordes de la de abajo (el de dentro y el del bosque)
  const TAB = [[17, -420.3, -420, -409.5], [20, -422.8, -417.8, -408.6], [24, -424, -416.8, -408], [30, -425.4, -416.8, -408.2], [40, -427.4, -417.5, -408.7],
    [60, -428.6, -418.2, -410], [80, -431.6, -421.5, -413], [100, -433.4, -424.5, -415.6], [120, -436.6, -428.3, -419.6], [140, -438.6, -432, -423],
    [160, -439.2, -432, -423], [180, -439.8, -430.3, -420.8], [200, -440, -428, -418.4], [220, -440.4, -427.3, -417.5], [240, -440.3, -427.3, -417.6],
    [260, -439.8, -428, -419], [280, -440, -428.5, -420], [300, -440.6, -429, -420.5], [320, -441.2, -429.5, -421], [340, -441.8, -430.8, -422.1],
    [360, -442.6, -432.6, -424], [380, -443.4, -434, -425.8], [400, -444, -435.7, -427.5], [420, -445, -437.6, -429], [440, -446, -438.7, -430.5],
    [460, -447, -440.3, -432], [480, -447.6, -441.4, -433], [500, -448.6, -442.5, -434.3], [520, -449.6, -443.2, -435], [540, -450.4, -443.7, -435.5],
    [560, -451, -444.3, -436.5], [580, -451.8, -445.4, -438.3], [600, -452.5, -447, -440.2], [620, -453.6, -448.4, -441.7], [641, -455, -450.2, -443]];
  const Z0 = 17, Z1 = 640, ALTA = 2.42, BAJA = 1.5;   // BAJA: cuánto más abajo va la del bosque
  const RAMPAS = [[262, 290], [444, 459]];   // por aquí el talud es suave de lado a lado y no hay árboles; la segunda, asfaltada
  // los bordes en cada metro, redondeados para que no hagan esquinas
  const B = [1, 2, 3].map(c => {
    const a = new Float32Array(Z1 - Z0 + 2);
    for (let i = 0, k = 0; i < a.length; i++) {
      const z = Z0 + i;
      while (k < TAB.length - 2 && TAB[k + 1][0] < z) k++;
      const P = [TAB[Math.max(0, k - 1)], TAB[k], TAB[k + 1], TAB[Math.min(TAB.length - 1, k + 2)]], L = P[2][0] - P[1][0], t = clamp((z - P[1][0]) / L, 0, 1);
      const m = (p, q) => (q[c] - p[c]) / (q[0] - p[0] || 1) * L, m1 = m(P[0], P[2]), m2 = m(P[1], P[3]), t2 = t * t, t3 = t2 * t;
      a[i] = (2 * t3 - 3 * t2 + 1) * P[1][c] + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * P[2][c] + (t3 - t2) * m2;
    }
    return a;
  });
  const borde = (c, z) => { const u = clamp(z - Z0, 0, B[c].length - 1.001), i = Math.floor(u); return lerp(B[c][i], B[c][i + 1], u - i); };
  const ui = z => borde(0, z), li = z => borde(1, z), lo = z => borde(2, z);
  const caida = z => BAJA * smooth(30, 84, z) * (1 - smooth(562, 620, z));
  const rampa = z => RAMPAS.reduce((m, [a, b]) => Math.max(m, smooth(a - 5, a, z) * (1 - smooth(b, b + 5, z))), 0);
  const ARCEN = 3.2;   // la tierra de al lado de la de abajo que también se dibuja aquí
  const dentro = (x, z) => z > Z0 && z < Z1 && x > ui(z) - 4.4 && x < lo(z) + ARCEN;
  const zona = (x, z, m = 0) => z > Z0 - 1 && z < Z1 && x > ui(z) - 3.4 - m && x < lo(z) + 1.5 + m;   // lo que había aquí ya no vale

  // =====================================================================================
  //  EL CAMINO DEL MAR
  // =====================================================================================
  const PISTA = URBE_DATA.pista, ANCHO = 0.8;   // ANCHO: lo que gana por cada lado
  for (const q of PISTA) {
    const L = Math.hypot(q[2] - q[0], q[3] - q[1]), u = (q[2] - q[0]) / L * ANCHO, v = (q[3] - q[1]) / L * ANCHO;
    q[0] -= u; q[1] -= v; q[2] += u; q[3] += v;
  }
  const eje = PISTA.filter((q, i) => q[0] < -60 && i % 3 === 0).map(q => [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2]);
  // lo más cerca del eje: [x de ese punto, metros hacia el mar (+) o hacia tierra (-)]
  function camino(x, z) {
    let m = 1e9, r = null;
    for (let i = 1; i < eje.length; i++) {
      const [a, b] = eje[i - 1], [c, d] = eje[i], L = Math.hypot(c - a, d - b), u = (c - a) / L, v = (d - b) / L, t = clamp((x - a) * u + (z - b) * v, 0, L);
      const X = a + u * t, Z = b + v * t, D = Math.hypot(x - X, z - Z);
      if (D < m) { m = D; r = [X, D * (u * (z - Z) - v * (x - X) > 0 ? -1 : 1)]; }
    }
    return r;
  }
  const cota = X => lerp(2.3, 1.72, smooth(-402, -352, X));   // sube a la rotonda
  const ESC = [-328, -128], OMBRO = 6.4, PIE = 12.5;   // dónde hay escollera, hasta dónde llega lo llano y dónde acaban las piedras
  const fuerza = X => smooth(-409, -400, X) * (1 - smooth(ESC[1], -66, X));

  // =====================================================================================
  //  EL RELIEVE: se rehace la cuadrícula de 4 m antes de que tierra.js la dibuje
  // =====================================================================================
  const { H, NX, NZ, C, CX, x0, z0 } = TERR, V = H.slice(), px = TERR.tex.image.data;
  const viejo = (x, z) => {
    const u = (x - x0) / 4, v = (z - z0) / 4, i = clamp(Math.floor(u), 0, NX - 2), j = clamp(Math.floor(v), 0, NZ - 2), f = u - i, g = v - j, k = j * NX + i;
    return ((V[k] * (1 - f) + V[k + 1] * f) * (1 - g) + (V[k + NX] * (1 - f) + V[k + NX + 1] * f) * g) * 0.04 - 3;
  };
  function perfil(x, z, h) {
    const U = ui(z), L = li(z), O = lo(z), d = caida(z);
    let y;
    if (x <= U) y = ALTA;
    else if (x < L) { const t = (x - U) / Math.max(0.5, L - U); y = ALTA - d * lerp(smooth(0.28, 1, t), t, rampa(z)); }
    else if (x < O) y = ALTA - d;
    else y = lerp(ALTA - d, h, smooth(0, 30, x - O));
    return lerp(h, y, smooth(Z0, 29, z) * (1 - smooth(624, 639, z)));
  }
  // por el bosque y el talud
  for (let j = Math.ceil((Z0 - z0) / 4); j < NZ; j++) for (let i = Math.floor((-470 - x0) / 4); i < (-370 - x0) / 4; i++) {
    const x = x0 + i * 4, z = z0 + j * 4, k = j * NX + i;
    if (z <= Z0 || x < ui(z) - 4) continue;
    const tapado = z >= 28 && x > ui(z) + 0.5 && x < lo(z) - 1;   // debajo de lo que se dibuja aparte: un poco hundido, que no asome
    H[k] = Math.round((perfil(x, z, viejo(x, z)) - (tapado ? 0.3 : 0) + 3) / 0.04);
  }
  // por la orilla
  for (let j = Math.floor((-70 - z0) / 4); j < (40 - z0) / 4; j++) for (let i = Math.floor((-410 - x0) / 4); i < (-60 - x0) / 4; i++) {
    const x = x0 + i * 4, z = z0 + j * 4, k = j * NX + i, [X, d] = camino(x, z), f = fuerza(X), h = viejo(x, z), pi = X > ESC[0] - 14;
    if (!f || d < -26 || d > 30) continue;
    const t = d < 0 ? 1 - smooth(-5, -24, d) : pi ? 1 - clamp((d - OMBRO) / (PIE - OMBRO), 0, 1) : 1 - smooth(OMBRO, 26, d), y = Math.max(h, lerp(h, cota(X), t * f));
    H[k] = px[k * 4] = px[k * 4 + 1] = px[k * 4 + 2] = Math.round((y + 3) / 0.04);
  }
  TERR.tex.needsUpdate = true;
  const enEsc = (X, d) => X > ESC[0] && X < ESC[1] && d > OMBRO - 0.6 && d < PIE;
  for (let j = Math.floor((-70 - z0) / 2); j < (30 - z0) / 2; j++) for (let i = Math.floor((ESC[0] - x0) / 2); i < (ESC[1] - x0) / 2; i++) {
    const [X, d] = camino(x0 + i * 2 + 1, z0 + j * 2 + 1);
    if (enEsc(X, d)) C[j * CX + i] = G_.ROCK;
  }
  for (let j = Math.floor((Z0 - z0) / 2); j < TERR.CZ; j++) for (let i = Math.floor((-460 - x0) / 2); i < (-400 - x0) / 2; i++) {   // en la calzada nueva no hay monte
    const x = x0 + i * 2 + 1, z = z0 + j * 2 + 1;
    if (z < Z1 && x > ui(z) - 4 && x < lo(z)) C[j * CX + i] = x < ui(z) || x > li(z) ? G_.TOWN : G_.SCRUB;
  }

  // la altura exacta en la carretera; lo demás, la de la cuadrícula
  const alto = (x, z, h) => x > -462 && x < -400 && z > Z0 && dentro(x, z) ? perfil(x, z, viejo(x, z)) : h;
  // qué es cada metro (calles.js): calzada, tierra o grava
  function calza(cls, inCell) {
    for (let z = Z0 + 0.5; z < Z1; z++) for (let x = Math.floor(ui(z) - 3.4) + 0.5; x < lo(z) + 3; x++) {
      const c = cls(x, z), via = x < ui(z) || x > li(z) && x < lo(z) || z > RAMPAS[1][0] && z < RAMPAS[1][1] && x < lo(z);
      if (c !== 3 && c !== 6) inCell(x, z, via ? 1 : 0);
    }
    for (const q of PISTA) for (let v = 0; v <= 1; v += 0.1) {
      const x = lerp(q[0], q[2], v), z = lerp(q[1], q[3], v);
      for (const d of [-1.5, -0.5, 0.5, 1.5]) if (!cls(x + d, z)) inCell(x + d, z, 7);
    }
  }

  // =====================================================================================
  //  LOS ÁRBOLES: [x, z, radio de la copa, si se choca con él]
  // =====================================================================================
  const ARBOLES = [], az = (i, k) => { const s = Math.sin(i * 91.7 + k * 217.3) * 43758.5453; return s - Math.floor(s); };   // al azar, pero igual para todos
  const pon = (x, z, r, duro = true) => ARBOLES.push([x, z, r, duro]);
  // la fila del talud, uno a uno por donde están en la foto; donde la foto es una mancha seguida, cada seis metros
  const FILA = [25, 31, 37.5, 43.5, 51, 58, 66, 74, 83, 90, 96, 104, 111, 121, 130, 139, 146, 154, 162, 170, 177, 185, 194, 201, 209, 217, 224, 231, 239, 247, 256];
  for (let z = 297; z < 634; z += 6) FILA.push(z);
  FILA.forEach((z, i) => {
    if (rampa(z) > 0.02) return;
    const U = ui(z), L = li(z);
    pon(lerp(U, L, 0.42 + 0.16 * (az(i, 1) - 0.5)), z + az(i, 2) - 0.5, (z < 34 ? 1.5 : 2.3) + 0.8 * az(i, 3));
  });
  // los grandes que tapan las dos calles, y la fila del lado del bosque
  for (const [x, z, r] of [[-437, 303, 5], [-432.5, 311, 5.4], [-437.5, 332, 5.2], [-418, 334, 5], [-434.8, 347, 4.6], [-418.6, 352, 5.4], [-420, 372, 5]]) pon(x, z, r);
  for (let z = 24, i = 0; z < 292; z += 6.5 + 3 * az(i, 5), i++) if (z < 255 || z > 276) pon(lo(z) + 4.6 + 2.4 * az(i, 6), z, 1.7 + 1.1 * az(i, 7));
  // y el bosque: se rellenan los claros desde la calzada hasta donde empieza el descampado
  const cerca = [];
  for (let i = 0; i < TERR.T.length; i += 3) {
    const x = TERR.T[i] / 4, z = TERR.T[i + 1] / 4;
    if (x > -446 && x < -375 && z > 20 && !(TERR.T[i + 2] >> 8)) cerca.push([x, z]);
  }
  for (let z = 282, i = 0; z < 636; z += 5) for (let u = 6; u < 46; u += 5, i++) {
    const x = lo(z) + u + 3 * (az(i, 8) - 0.5), Z = z + 3 * (az(i, 9) - 0.5);
    if (cerca.some(([a, b]) => Math.hypot(a - x, b - Z) < 3.6) || IS_MOBILE && i % 2) continue;
    pon(x, Z, 2.4 + 1.5 * az(i, 10), u < 16);
  }

  // =====================================================================================
  //  LAS PIEDRAS de la orilla: claras, de medio metro a metro y medio, y menudas donde moja
  // =====================================================================================
  const ROCAS = [];
  function piedras(apunta) {
    const l = [], S = IS_MOBILE ? 1.75 : 1.3;
    let L = 0;
    for (let i = 1; i < eje.length; i++) { const [a, b] = eje[i - 1], [c, d] = eje[i], q = Math.hypot(c - a, d - b); l.push([a, b, (c - a) / q, (d - b) / q, L, q]); L += q; }
    for (const [a, b, u, v, , q] of l) for (let t = 0; t < q; t += S) for (let d = OMBRO - 0.4; d < PIE + 0.6; d += S * 0.86) {
      const n = ROCAS.length * 7 + Math.round(t * 3 + d * 11), T_ = t + (az(n, 1) - 0.5) * S * 0.7, D = d + (az(n, 2) - 0.5) * S * 0.7;
      const x = a + u * T_ + v * D, z = b + v * T_ - u * D, k = clamp((D - OMBRO) / (PIE - OMBRO), 0, 1);
      if (x < ESC[0] || x > ESC[1]) continue;
      const r = S * lerp(0.74, 0.46, k) * (0.72 + 0.55 * az(n, 3)), h = groundH(x, z);
      const o = { x, y: h - r * 0.1 + 0.08, z, tipo: 0, sx: r * (0.9 + 0.35 * az(n, 5)), sy: r * (0.5 + 0.22 * az(n, 6)), sz: r * (0.9 + 0.35 * az(n, 7)), ry: az(n, 8) * TAU,
        rx: (az(n, 9) - 0.5) * 0.4, rz: (az(n, 10) - 0.5) * 0.4, t: az(n, 11) };
      ROCAS.push(o);
      apunta(o);
    }
  }
  const talud = (x, z) => z > Z0 && z < 640 && x > ui(z) - 1 && x < li(z) + 1;   // los de la fila: copa redonda y baja, no pinos
  const ROT = { x: -420, z: -3, r: 10.8 };   // la isleta de la rotonda del Náutico
  // los del plano que ya no van: los de la carretera y los de la isleta
  const libre = (x, z, r) => Math.hypot(x - ROT.x, z - ROT.z) < ROT.r + 1.5 || z > Z0 - 2 && x < -396 && x > ui(z) - 3 && x < lo(z) + 1 + r * 0.55 || camino(x, z)[1] > -5.4 - r * 0.6 && x < -62 && x > -400 && z < 24;
  ARBOLES.push([ROT.x - 1, ROT.z - 5.2, 2.9, true]);
  return { Z0, Z1, ui, li, lo, caida, rampa, RAMPAS, ARCEN, zona, alto, calza, libre, camino, talud, ARBOLES, ROCAS, piedras, ROT };
})();
