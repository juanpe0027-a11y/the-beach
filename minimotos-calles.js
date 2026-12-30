'use strict';
// =====================================================================================
//  LAS CALLES CORTADAS PARA LAS MINIMOTOS, lo que se ve: el asfalto nuevo con sus pasos de cebra, las vallas, las balas de paja y los neumáticos de las
//  curvas, las calles cerradas, el público, el arco de salida con su semáforo, el parque con el furgón, la plaza de los ficus y sus bares.
//  Por dónde va el circuito, en minimotos-trazado.js (MCIR). Los bares y los colores de las fincas los monta plazas.js, que también llama a pon().
//  Ningún local ni ninguna lona lleva un nombre de verdad.
// =====================================================================================
const CALLEMOTO = (() => {
  const { W, VAL, FIN, LARGO, M, PASO, SK, PQ, punto } = MCIR, NM = IS_MOBILE;
  const RND = (() => { let q = 5107; return () => (q = q * 16807 % 2147483647) / 2147483647; })(), uno = L => L[RND() * L.length | 0];
  const Y = (x, z) => groundH(x, z);

  // =====================================================================================
  //  LAS FINCAS DE ALREDEDOR: [ids, pared, barandillas, toldos, cuántos echados de cada siete, plantas de arriba]. Las lee plazas.js (tinta)
  // =====================================================================================
  const BLA = [0.95, 0.95, 0.93], CRE = [0.9, 0.84, 0.7], VER = [0.2, 0.46, 0.34], LAD = [0.66, 0.42, 0.29], GRI = [0.36, 0.42, 0.4], AZU = [0.55, 0.68, 0.78];
  const HOR = [0.8, 0.75, 0.66], ROJ = [0.55, 0.16, 0.14], NAR = [0.86, 0.5, 0.22];
  const TINTA = [[[392, 393, 394, 395, 1044, 788, 789, 790, 791, 792], 'caravista', GRI, [CRE, BLA], 2, 'atico'], [[396, 397, 398], 'hormigon', HOR, [AZU, AZU], 1],
    [[417, 418, 419, 420, 421, 422, 423, 424], 'gresite', HOR, [CRE, BLA], 1], [[769, 780, 781, 782, 783, 784, 785, 786, 787], 'caravista', LAD, [CRE, VER], 2],
    [[770, 771, 772, 773, 774, 775, 776, 777, 778, 779], 'caravista', LAD, [CRE, VER], 2], [[221, 222, 223, 224, 225, 226, 230, 231], 'arena', HOR, [NAR, BLA], 3],
    [[341, 342, 343, 344, 345, 346], 'gresite', BLA, [CRE, BLA], 2], [[286, 287, 288, 289, 294, 298], 'caravista', GRI, [CRE, BLA], 2, 'atico'],
    [[334, 335], 'arena', HOR, [NAR, CRE], 3], [[181, 182, 183, 174], 'arena', BLA, [ROJ, BLA], 2], [[330, 331, 332, 333, 329], 'tostado', BLA, [CRE, BLA], 2], [[589, 590, 591, 592], 'pilastra', CRE, [ROJ, CRE], 1],
    [[584, 585, 586, 587, 588], 'granate', BLA, [ROJ, BLA], 2], [[565, 566, 567, 568, 569, 570, 571], 'caravista', LAD, [VER, CRE], 3],
    [[259, 260, 261, 262], 'caravista', GRI, [VER, BLA], 3, 'atico'], [[664, 665, 666, 667, 668, 669, 670, 671, 672, 673, 674, 675], 'tostado', LAD, [VER, BLA], 4],
    [[654, 655, 656, 657, 658, 659, 660, 661, 662, 663], 'tostado', LAD, [CRE, VER], 2], [[619, 620, 621, 622, 623, 624, 625], 'tostado', LAD, [VER, BLA], 3],
    [[607, 608, 609, 610, 611, 612, 613, 614, 615, 616, 617, 618], 'caravista', LAD, [CRE, VER], 2], [[1025, 1026, 1027, 1028, 1029, 1030, 1031], 'arena', CRE, [CRE, VER], 2],
    [[1032, 1033, 1034, 1035, 1036, 1037], 'caravista', CRE, [CRE, VER], 2], [[1038, 1039, 1040, 1041, 1042, 1007, 1008], 'arena', BLA, [CRE, BLA], 1]];
  const LOC = {};   // de esas, las que dan al circuito llevan balcones de verdad y los bajos con persianas, sin rótulos
  for (const [ids, kind, rail, aw, ad, ati] of TINTA) for (const i of ids) LOC[i] = { kind, rail, aw, ad, ati, bal: true, pers: true };

  // ---- los bares: como los de plazas.js, y al final hasta dónde puede llegar la terraza, que aquí no hay coches
  const BARES = [
    [[[616.2, 404.1], [624, 407.7]], 0.5, 8.1, 'BAR', [0xe6d3b0, 0x8a7a63, 0x24272a, '#1f2226', '#f3efe4'], 'sombrillas', 4.4],
    [[[626, 408.6], [635.4, 413.2]], 0.5, 9.9, 'CAFETERÍA', [0xf0eee8, 0x9aa4a8, 0x33443a, '#33443a', '#f2ecd9'], 'blanca', 3.9],
    [[[668, 451], [649.4, 442.2]], 0.6, 9.6, 'BAR', [0x1f8f96, 0x17666c, 0x12464a, '#12464a', '#eafcfb'], 'sombrillas', 7],
    [[[668, 451], [649.4, 442.2]], 10.6, 20, 'RESTAURANTE', [0x4a5654, 0x33403e, 0x17181a, '#17181a', '#e8c778'], 'madera', 7],
    [[[703.2, 428.9], [726.9, 439]], 0.8, 12, 'CERVECERÍA', [0xe5e1d8, 0x55606b, 0x2a3a52, '#2a3a52', '#f0d48a'], 'madera', 5.2],
    [[[703.2, 428.9], [726.9, 439]], 13.2, 25, 'TAPAS', [0xf1eee6, 0xa8553a, 0x6b3a1e, '#a33b2a', '#fbf2dc'], 'sombrillas', 5.2],
    [[[738.1, 440], [746.4, 442.5]], 0.4, 8.2, 'CAFÉ', [0xe9e2d2, 0x5c6a5e, 0x33443a, '#33443a', '#f2ecd9'], 'blanca', 5],
    [[[765.9, 455.4], [785.6, 463.7]], 0.8, 10.4, 'BAR · CAFETERÍA', [0xe7dcc6, 0x7f6a55, 0x4a3324, '#4a3324', '#f1e6cc'], 'sombrillas', 6.2],
    [[[765.9, 455.4], [785.6, 463.7]], 11.4, 20.8, 'ARROCERÍA', [0xb0322a, 0x7c1f1b, 0x3a1412, '#3a1412', '#f3e2bd'], 'madera', 6.2],
    [[[785.6, 463.7], [811.1, 475]], 1, 13, 'RESTAURANTE', [0xdfe6e0, 0x3f5a50, 0x24382f, '#24382f', '#e9e2c4'], 'paneles', 5.4],
    [[[785.6, 463.7], [811.1, 475]], 14.2, 26.8, 'BAR', [0xf0c24a, 0x55585c, 0x2b2e31, '#2b2e31', '#f0c24a'], 'sombrillas', 5.4],
    [[[813.3, 509.5], [810.6, 517.5]], 0.4, 8, 'TAPAS', [0xd9542a, 0xa83a1c, 0x5a3420, '#5a3420', '#ffe6c4'], 'sombrillas', 4.6],
    [[[759.2, 535.1], [746.1, 531.6]], 0.8, 12.8, 'PIZZERÍA', [0xefe2c2, 0xa8553a, 0x2f6b45, '#2f6b45', '#fbf6e8'], 'sombrillas', 4.8],
    [[[704.2, 497.5], [707.1, 485.1]], 0.6, 12.1, 'BAR', [0xd8c49c, 0x6f4a36, 0x4a2c22, '#4a2c22', '#f6e6c2'], 'sombrillas', 3.6],
  ];
  for (const b of BARES) {   // la terraza acaba un poco antes de la valla
    const [[p, q], u0, u1] = b, L = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / L, (q[1] - p[1]) / L];
    let o = 9;
    for (let u = u0; u <= u1; u++) for (let v = 1.5; v < o; v += 0.25)
      if (Math.abs((MCIR.donde(p[0] + t[0] * u - t[1] * v, p[1] + t[1] * u + t[0] * v) || [0, 99])[1]) < VAL + 0.55) o = v;
    b[6] = Math.min(b[6], o);
  }

  // =====================================================================================
  //  LA PLAZA: los ficus grandes, los jardines y las palmeras de la mediana (los planta tierra.js)
  // =====================================================================================
  const cae = ({ x, z }, m) => Math.abs((MCIR.donde(x, z) || [0, 99])[1]) < VAL + m;   // si quedaría en la calle o en la valla
  const ARBOLES = [], PALMAS = [];
  for (const [x, z, r] of [[698, 455, 4.6], [704, 459.5, 5], [709, 456.5, 4.4], [712, 463.5, 4.8], [701.5, 463, 4], [727, 465, 4.4], [732, 470, 4.8], [737.5, 470.5, 4.6],
    [741, 474.5, 4], [735, 475, 3.4], [722, 485, 2.6], [728, 484, 2.8], [735, 488, 2.7], [738, 496, 2.6], [737, 505, 2.7], [735, 513, 2.6], [726, 516, 2.6],
    [718.5, 514, 2.4], [721, 497, 2.4], [720, 506, 2.4], [754, 496, 2.8], [761, 499, 2.9], [768, 504, 2.6], [754, 505, 2.8], [762, 508.5, 2.6], [755, 513, 2.4],
    [750, 529.5, 2.3], [758, 528, 2.3], [776, 521, 2.2], [783, 511, 2], [790, 512, 2], [686, 463, 2.6], [693, 468, 2.2]]) ARBOLES.push({ x, z, r });
  for (let s = 734; s < 878; s += 8) {   // la mediana y los naranjos de la acera del parque
    if (MCIR.cruce(s) || MCIR.cruce(s - 1.5) || MCIR.cruce(s + 1.5)) continue;
    const [a, b] = punto(s, -7.3), [c, d] = punto(s + 3, 6.9);
    PALMAS.push({ x: a, z: b, wash: s % 16 < 8, h: 5 + (s % 5) * 0.6 });
    if (!NM || s % 16 < 8) ARBOLES.push({ x: c, z: d, r: 1.7 });
  }
  for (let i = ARBOLES.length; i--;) if (cae(ARBOLES[i], 0.9)) ARBOLES.splice(i, 1);
  const PLAZA = [[683, 441.5], [700, 445], [722, 454.8], [742, 463.8], [762, 472.5], [782, 480.5], [796, 486.5], [802.5, 492], [802, 498], [795, 501.8], [785, 498.8],
    [762, 490], [742, 481.2], [720, 473.8], [700, 465.5], [681.5, 458]];
  const JARDIN = [[[721.5, 484.5], [729, 482.6], [737.5, 488.6], [740.6, 497], [739, 509], [738.5, 517], [721, 513.5], [717.5, 511], [719.5, 499]],
    [[753, 495], [765, 498], [773, 503.5], [768, 509], [760, 514.8], [752.5, 517], [750.6, 512], [752.5, 502]]];
  const dentro = (P, x, z) => {
    let d = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [a, b] = P[i], [c, e] = P[j];
      if ((b > z) !== (e > z) && x < (c - a) * (z - b) / (e - b) + a) d = !d;
    }
    return d;
  };
  for (let x = 678.5; x < 806; x++) for (let z = 439.5; z < 520; z++) if (dentro(PLAZA, x, z) || JARDIN.some(P => dentro(P, x, z))) URB.inCell(x, z, 2);

  // ---- las casas bajas que no estaban en los datos: [izquierda, derecha (vistas desde la calle), fondo, colores]
  const linea = (s0, s1, d) => [punto(s0, d), punto(s1, d)].map(p => [p[0], p[1]]);
  const FILAS = [[...linea(565, 586, -6.9), 11], [...linea(600, 628, -6.9), 12], [...linea(640, 667, -6.9), 12], [[621, 549], [613, 588], 10], [[637, 597], [646, 552], 10], [[543.5, 567], [546.5, 592], 13]]
    .map(([a, b, f]) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      return { o: a, t, n: [-t[1], t[0]], L, f };
    });
  for (const { o, t, n, L, f } of FILAS) CASAS.tapa([[0, 0], [L, 0], [L, -f], [0, -f]].map(([u, v]) => [o[0] + t[0] * u + n[0] * v, o[1] + t[1] * u + n[1] * v]));

  // ---- el suelo que solo era foto aérea: aceras alrededor del circuito y la tierra del parque
  const PARQUE = [[567, 413.5], [597, 419], [592, 450], [583, 500], [571, 561], [540, 558], [543.5, 530], [551, 498], [561, 450]], RELL = [], TIERRA = [];
  for (let x = 522.5; x < 830; x++) for (let z = 380.5; z < 648; z++) {
    const cl = URB.cls(x, z);   // también donde ya había acera: a trozos no tenía baldosa. Va un pelo más baja y no se ve si la hay
    const PQ_ = MCIR.enPQ(x, z, -0.2) && Math.abs((MCIR.donde(x, z) || [0, 99])[1]) > FIN + 0.6;   // y el parque, entero
    if (cl && cl !== 2 && !PQ_ || z > 638) continue;
    let b = 1e9, i = 0;
    for (let k = 0; k < M; k += 6) {
      const q = (MCIR.SX[k] - x) ** 2 + (MCIR.SZ[k] - z) ** 2;
      if (q < b) { b = q; i = k; }
    }
    const parque = dentro(PARQUE, x, z), h = MCIR.SH[i], d = (z - MCIR.SZ[i]) * Math.cos(h) - (x - MCIR.SX[i]) * Math.sin(h);
    if (!parque && (b > 30 ** 2 || i * PASO > 700 && d < -10)) continue;
    const casa = groundC(x, z) === G_.BUILD;
    if (casa && [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]].every(([a, c]) => groundC(x + a, z + c) === G_.BUILD)) continue;
    (parque ? TIERRA : RELL).push([x, z]);
    if (!parque && !casa && cl !== 2) URB.inCell(x, z, 2);
  }

  // =====================================================================================
  //  EL ASFALTO: una tira a medida, el bordillo, los pasos de cebra, las flechas y la parrilla
  // =====================================================================================
  const cerca = (m, x, z, r) => {
    m.visible = false;
    world.add(m);
    URB.near.push([m, x, z, r]);
  };
  const TROZO = 64, NT = Math.ceil(LARGO / TROZO), medio = t => punto(Math.min(t * TROZO + TROZO / 2, LARGO));
  function tira(s0, s1, D, col, uv) {
    const G = new Geo(), n = Math.max(1, Math.round((s1 - s0) / (NM ? 2 : 1))), m = D.length;
    for (let i = 0; i <= n; i++) {
      const s = s0 + (s1 - s0) * i / n;
      for (const d of D) {
        const [x, z] = punto(s, d);
        G.v(x, Math.abs(d) > FIN ? Y(x, z) - 0.06 : MCIR.nivel(s), z, 0, 1, 0, d / uv, s / uv, ...col(s, d));
      }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) G.quad(i * m + j, i * m + j + 1, i * m + m + j + 1, i * m + m + j);
    return G;
  }
  function asfalto() {
    const tex = canvasTex(512, 512, c => {
      c.fillStyle = '#4d4f52';
      c.fillRect(0, 0, 512, 512);
      motas(c, 42000, 0.16, 512);
      for (let i = 0; i < 5; i++) {   // remiendos
        c.fillStyle = `rgba(28,28,30,${0.06 + RND() * 0.08})`;
        c.fillRect(RND() * 400, RND() * 400, 60 + RND() * 120, 40 + RND() * 90);
      }
    }, { repeat: true });
    const VC = { vertexColors: true, polygonOffset: true };
    const m = MAT(0xffffff, 0.93, 0, { ...VC, map: tex, envMapIntensity: 0.5, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    const li = MAT(0xffffff, 0.7, 0, { ...VC, polygonOffsetFactor: -5, polygonOffsetUnits: -14 });
    const goma = (s, d) => {   // la trazada, ennegrecida: por dentro de cada curva
      const k = SK[Math.round(s / PASO) % M], a = 1 - 0.2 * Math.exp(-(((d - clamp(k * 20, -2.2, 2.2)) / 0.8) ** 2));
      return [a, a, a];
    };
    const D = [-FIN - 0.5, -FIN, -3, -2.2, -1.5, -0.75, 0, 0.75, 1.5, 2.2, 3, FIN, FIN + 0.5];
    for (let t = 0; t < NT; t++) {
      const a = t * TROZO, b = Math.min(LARGO, a + TROZO), o = new T.Mesh(tira(a, b, D, goma, 5).build(), m), [x, z] = medio(t);
      o.receiveShadow = true;
      cerca(o, x, z, NM ? 260 : 460);
    }
    // lo pintado, como en cualquier calle: pasos de cebra, flechas y la línea de detenerse. Todo en una malla
    const G = new Geo(), cuadro = (s0, s1, d0, d1, c, h = 0.012) => {
      const k = G.p.length / 3, y = MCIR.nivel(s0) + h, y1 = MCIR.nivel(s1) + h;
      for (const [s, d, q] of [[s0, d0, y], [s0, d1, y], [s1, d1, y1], [s1, d0, y1]]) {
        const [x, z] = fino(s, d);
        G.v(x, q, z, 0, 1, 0, 0, 0, ...c);
      }
      G.quad(k, k + 1, k + 2, k + 3);
    };
    const BL = [0.8, 0.8, 0.78], NE = [0.03, 0.03, 0.035], recta = s => [0, 6, 12, 18, 24].every(q => Math.abs(SK[Math.round(s / PASO + q) % M]) < 0.02);
    for (let s = 24; s < LARGO - 26; s += 46) {   // una flecha de frente de vez en cuando, en lo recto
      if (!recta(s) || MCIR.CRUCES.some(c => c > s - 5 && c < s + 9)) continue;
      cuadro(s, s + 2.2, -0.09, 0.09, BL);
      const k = G.p.length / 3;
      for (const [q, d] of [[s + 2.2, -0.36], [s + 2.2, 0.36], [s + 3.7, 0]]) {
        const [x, z] = fino(q, d);
        G.v(x, MCIR.nivel(q) + 0.012, z, 0, 1, 0, 0, 0, ...BL);
      }
      G.i.push(k, k + 2, k + 1, k, k + 1, k + 2);
    }
    // la salida y meta, a cuadros, y la parrilla
    for (let i = 0; i < 3; i++) for (let j = 0; j < 17; j++) cuadro(i * 0.5, i * 0.5 + 0.5, -3.74 + j * 0.44, -3.74 + (j + 1) * 0.44, (i + j) % 2 ? BL : NE, 0.02);
    for (let i = 0; i < 8; i++) {
      const s = LARGO - 2.6 - i * 2.2, d = i % 2 ? 1.2 : -1.2;
      cuadro(s + 0.9, s + 1, d - 0.55, d + 0.55, BL, 0.018);
      for (const q of [-0.55, 0.47]) cuadro(s, s + 1, d + q, d + q + 0.08, BL, 0.018);
    }
    for (const c of MCIR.CRUCES) {
      for (let j = 0; j < 8; j++) cuadro(c - 1.5, c + 1.5, -3.75 + j, -3.25 + j, BL, 0.015);
      cuadro(c - 2.9, c - 2.5, -3.7, 3.7, BL, 0.015);
    }
    bordillo();
      // por donde se cruza
    const o = new T.Mesh(G.build(), li);
    o.receiveShadow = true;
    world.add(o);
  }
  function bordillo() {   // piedra gris a los dos lados, como en todas las calles de alrededor
    const G = new Geo(), GR = [0.62, 0.61, 0.58], n = Math.round(LARGO / (NM ? 2 : 1));
    for (const l of [-1, 1]) {
      const k = G.p.length / 3, a = l * (FIN - 0.02), b = l * (FIN + 0.16), c = l * (FIN + 0.6);
      for (let i = 0; i <= n; i++) {
        const s = i / n * LARGO, y = MCIR.nivel(s), baja = MCIR.cruce(s % LARGO) || hueco(s % LARGO, l) ? 0.02 : 0.12, h = fino(s, 0)[2];
        const fuera = Math.min(y + baja, Y(...fino(s, c)) + 0.02);
        for (const [d, q, nx, ny] of [[a, y - 0.03, -l, 0], [a, y + baja, -l, 0], [a, y + baja, 0, 1], [b, y + baja, 0, 1], [c, fuera, 0, 1]]) {
          const [x, z] = fino(s, d);
          G.v(x, q, z, -Math.sin(h) * nx, ny, Math.cos(h) * nx, 0, 0, ...GR);
        }
      }
      for (let i = 0; i < n; i++) for (const j of [0, 2, 3]) {
        const p = k + i * 5 + j, q = [p, p + 1, p + 6, p + 5];
        G.quad(...(l > 0 ? q : q.reverse()));
      }
    }
    const o = new T.Mesh(G.build(), MAT(0xffffff, 0.92, 0, { vertexColors: true, side: T.DoubleSide }));
    o.receiveShadow = true;
    world.add(o);
  }
  function fino(s, d) {   // como punto, pero sin saltar de medio en medio metro
    const i = Math.floor(s / PASO), f = s / PASO - i, a = punto(i * PASO, d), b = punto((i + 1) * PASO, d);
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2]];
  }

  // =====================================================================================
  //  LAS VALLAS, LA PAJA, LOS NEUMÁTICOS Y LAS CALLES CORTADAS
  // =====================================================================================
  const caja = (l, h, d) => new T.BoxGeometry(l, h, d);
  const reparte = (G, mat, L, r, sombra) => {   // un InstancedMesh por trozo de circuito, que se apaga de lejos
    const T_ = new Map();
    for (const o of L) {
      if (!T_.has(o.t)) T_.set(o.t, []);
      T_.get(o.t).push(o);
    }
    for (const [t, l] of T_) {
      const o = inst(G, mat, l, world, sombra && !NM), [x, z] = t < 0 ? [l[0].x, l[0].z] : medio(t);
      o.visible = false;
      URB.near.push([o, x, z, r]);
    }
  };
  // el hueco de la valla por el que se sale rodando del parque a la recta
  const hueco = (s, l) => {
    if (l > 0 || s > 30 && s < LARGO - 5) return false;
    const [u] = PQ.inv(...punto(s, l * VAL));
    return u > PQ.SALE[0] - 0.6 && u < PQ.SALE[1] + 0.6;
  };
  function vallas() {
    const GR = 0xb4babf, P = [[caja(2.3, 0.045, 0.045), GR, [0, 1.06, 0]], [caja(2.3, 0.045, 0.045), GR, [0, 0.2, 0]]], n = NM ? 7 : 13;
    for (const s of [-1.13, 1.13]) P.push([caja(0.045, 1.06, 0.045), GR, [s, 0.53, 0]], [caja(0.05, 0.035, 0.62), GR, [s * 0.86, 0.02, 0]]);
    for (let i = 1; i < n; i++) P.push([caja(0.016, 0.86, 0.016), GR, [-1.13 + 2.26 * i / n, 0.63, 0]]);
    const L = [], LO = [];
    const pon = (x, z, h, t, s) => {
      L.push({ x, y: Y(x, z), z, ry: -h, t });
      if (s !== null && L.length % 3) LO.push({ x, y: Y(x, z) + 0.62, z, ry: -h, t, c: [0xffffff, 0xf4c63a, 0x5aa0d8, 0xe8564a][(s / 30 | 0) % 4] });
    };
    const recta = (a, b, salta) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), h = Math.atan2(b[1] - a[1], b[0] - a[0]), k = Math.max(1, Math.round(l / 2.34));
      for (let i = 0; i < k; i++) {
        const q = l * (i + 0.5) / k;
        if (!salta || !salta(q)) pon(a[0] + Math.cos(h) * q, a[1] + Math.sin(h) * q, h, 0, null);
      }
    };
    for (const l of [-1, 1]) for (let s = 0; s < LARGO - 1;) {
      const k = SK[Math.round(s / PASO) % M], paso = 2.34 / (1 - l * VAL * k), m = s + paso / 2, [x, z, h] = punto(m, l * VAL);   // por fuera entran más
      s += Math.max(1.2, paso);
      if (!MCIR.cruce(m) && !hueco(m, l)) pon(x, z, h, m / TROZO | 0, m);
    }
    const { U, V0, V1, PUERTA, en } = PQ;
    recta(en(-U, V0), en(-U, V1));
    recta(en(U, V0), en(U, V1));
    recta(en(-U, V1), en(U, V1), q => q - U > PUERTA[0] && q - U < PUERTA[1]);
    reparte(mergeParts(P), MAT(0xffffff, 0.45, 0.55, { vertexColors: true }), L, NM ? 110 : 190, true);
    const lona = canvasTex(512, 160, (c, w, h) => {   // tela de colores: sin marcas, solo la carrera
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#17191c';
      for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) {
        c.fillRect(i * 20, j * 20, 20, 20);
        c.fillRect(w - 80 + i * 20, j * 20, 20, 20);
      }
      c.font = 'italic 900 62px Arial';
      c.textAlign = 'center';
      c.fillText('MINIMOTOS', w / 2, 78, 320);
      c.font = '700 34px Arial';
      c.fillText('THE BEACH', w / 2, 126, 320);
    });
    const GL = new T.PlaneGeometry(2.16, 0.68), GD = GL.clone().rotateY(Math.PI), ml = MAT(0xffffff, 0.8, 0, { map: lona });
    for (const [G, o] of [[GL, 0.035], [GD, -0.035]])
      reparte(G, ml, LO.map(q => ({ ...q, x: q.x + Math.sin(q.ry) * o, z: q.z + Math.cos(q.ry) * o })), NM ? 90 : 170);
  }
  function paja() {
    const tex = canvasTex(256, 256, c => {
      c.fillStyle = '#c9a552';
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 5200; i++) {
        const k = RND(), x = RND() * 256, y = RND() * 256;
        c.strokeStyle = `rgba(${150 + k * 100 | 0},${115 + k * 90 | 0},${40 + k * 60 | 0},.7)`;
        c.lineWidth = 1 + RND();
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + (RND() - 0.5) * 34, y + (RND() - 0.5) * 9);
        c.stroke();
      }
      c.fillStyle = 'rgba(70,50,20,.75)';   // las cuerdas
      for (const y of [80, 176]) c.fillRect(0, y, 256, 4);
    }), L = [], N_ = [];
    for (const l of [-1, 1]) for (let s = 0; s < LARGO - 1;) {
      const i = Math.round(s / PASO), k = SK[i % M], a = Math.abs(k), fuera = -Math.sign(k) === l, paso = Math.max(0.6, 1.1 / (1 - l * (W + 0.32) * k));
      const pre = [8, 16, 24].some(q => Math.abs(SK[(i + q) % M]) > 0.07 && -Math.sign(SK[(i + q) % M]) === l);   // y antes de llegar, por si no frenas
      const m = s + paso / 2, [x, z, h] = punto(m, l * (W + 0.32)), t = m / TROZO | 0;
      s += paso;
      if (hueco(m, l)) continue;
      if (fuera && a > 0.035 || pre) {
        const y = Y(x, z), n = a > 0.08 ? 2 : 1;
        for (let j = 0; j < n; j++)
          L.push({ x, y: y + 0.21 + j * 0.41, z, ry: -h + (RND() - 0.5) * 0.12 + j * 0.03, t, c: [0xffffff, 0xf3e6c8, 0xffeeb8][L.length % 3] });
      } else if (!fuera && a > 0.085) for (let j = 0; j < 3; j++) for (const q of [-0.29, 0.29]) N_.push({
        x: x + Math.cos(h) * q, y: Y(x, z) + 0.1 + j * 0.19, z: z + Math.sin(h) * q, t, c: j === 1 ? 0xe6e2d8 : N_.length % 4 < 2 ? 0xb8302a : 0x232528 });
    }
    reparte(caja(1.06, 0.42, 0.46), MAT(0xffffff, 0.96, 0, { map: tex }), L, NM ? 120 : 220, true);
    const G = new T.TorusGeometry(0.2, 0.09, NM ? 5 : 7, NM ? 9 : 14);
    G.rotateX(Math.PI / 2);
    reparte(G, MAT(0xffffff, 0.85), N_, NM ? 90 : 170, true);
  }
  function cortes(zona) {   // bloques de plástico rojos y blancos de bordillo a bordillo y el cartel en medio
    const s = new T.Shape([[-0.24, 0], [0.24, 0], [0.24, 0.16], [0.1, 0.34], [0.08, 0.84], [-0.08, 0.84], [-0.1, 0.34], [-0.24, 0.16]].map(p => new T.Vector2(...p)));
    const G = new T.ExtrudeGeometry(s, { depth: 1.14, bevelEnabled: false }), L = [];
    G.translate(0, 0, -0.57);
    G.rotateY(Math.PI / 2);
    for (const [k, [a, b, c, d]] of MCIR.CORTES.entries()) {
      const l = Math.hypot(c - a, d - b), h = Math.atan2(d - b, c - a), n = Math.max(2, Math.floor((l - 2.4) / 1.2));
      for (let i = 0; i < n; i++) {
        const q = l / 2 + (i - (n - 1) / 2) * 1.2, x = a + Math.cos(h) * q, z = b + Math.sin(h) * q;
        L.push({ x, y: Y(x, z), z, ry: -h, t: -1 - k, c: i % 2 ? 0xf2f2ee : 0xd23a26 });
      }
      const x = (a + c) / 2, z = (b + d) / 2, y = Y(x, z), Z = zona(x, z, NM ? 120 : 220), e = { o: [x, z], t: [Math.cos(h), Math.sin(h)], n: [-Math.sin(h), Math.cos(h)] };
      for (const u of [-0.9, 0.9]) Z.palo(e, u, 0, y, 0.035, 2.3, 0x8d9296);
      for (const v of [-1, 1])
        CENTRO.cartel(x + e.n[0] * 0.06 * v, y + 1.72, z + e.n[1] * 0.06 * v, Math.atan2(e.n[0] * v, e.n[1] * v), 2.3, 1.05, cortada, 130);
      for (const u of [-l / 2 + 0.6, l / 2 - 0.6]) Z.palo(e, u, 0, y, 0.05, 0.95, 0xe07a1c);
    }
    reparte(G, MAT(0xffffff, 0.6), L, NM ? 130 : 240, true);
  }
  function cortada(c, w, h) {
    c.fillStyle = '#f2c21a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#17191c';
    c.fillRect(0, 0, w, h * 0.06);
    c.fillRect(0, h * 0.94, w, h * 0.06);
    c.textAlign = 'center';
    c.font = `900 ${h * 0.27 | 0}px Arial`;
    c.fillText('CALLE CORTADA', w / 2, h * 0.43, w * 0.92);
    c.font = `700 ${h * 0.17 | 0}px Arial`;
    c.fillText('CARRERA DE MINIMOTOS', w / 2, h * 0.76, w * 0.9);
  }

  // =====================================================================================
  //  EL PÚBLICO: de pie detrás de las vallas, vestido de calle y cada uno a lo suyo
  // =====================================================================================
  const PIEL = [0xc98f68, 0xd6a27c, 0xb67a54, 0xdcae8a, 0x8a5a3c], PELO = [0x2a1c14, 0x6a4526, 0x18120e, 0x9a7440, 0x8d8a86, 0xb98a4a];
  const ROPA = [0xf2efe6, 0x33507a, 0xb8433a, 0x4f7a5a, 0xd9b45a, 0x23272c, 0x8fb3c9, 0xc98aa0, 0xe07a3a, 0x5a4a7a], BAJO = [0x2f3d55, 0x8a7a5e, 0x23272c, 0x5c6b78, 0xc9bfa8];
  function gente(Q, x, y, z, ry, pose, col) {   // pose: 0 brazos caídos · 1 en alto · 2 con el móvil · 3 apoyado en la valla · 4 en jarras
    const n = NM ? 5 : 8, p = uno(PIEL), o = uno(PELO), r = col || uno(ROPA), b = uno(BAJO), e = 0.93 + RND() * 0.13;
    const corto = RND() < 0.55, melena = RND() < 0.45, gorra = RND() < 0.25;
    const cap = (q, l) => new T.CapsuleGeometry(q, l, 2, n), bola = q => new T.SphereGeometry(q, n + 2, n - 1), mete = (g, c, [a, h, d], [rx, rz] = [0, 0], s) => {
      if (s) g.scale(...s);
      g.rotateX(rx).rotateZ(rz).translate(a, h, d).scale(e, e, e).rotateY(ry).translate(x, y, z);
      Q.push([g, c]);
    };
    for (const s of [-1, 1]) {
      if (corto) {
        mete(cap(0.088, 0.26), b, [s * 0.1, 0.72, 0], [0, s * 0.03]);
        mete(cap(0.056, 0.42), p, [s * 0.115, 0.34, 0]);
      } else mete(cap(0.08, 0.66), b, [s * 0.11, 0.47, 0], [0, s * 0.03]);
      mete(cap(0.05, 0.11), uno([0xf2f2ee, 0x2a2522, 0xb8433a]), [s * 0.12, 0.055, 0.05], [1.57, 0]);
      const A = [[[s * 0.23, 1.22, 0], [0, s * 0.16], [s * 0.27, 0.96, 0.04], [-0.25, s * 0.06]], [[s * 0.245, 1.43, 0.01], [0, -s * 0.5], [s * 0.345, 1.69, 0.03], [0.1, -s * 0.15]],
        [[s * 0.21, 1.27, 0.1], [-0.8, s * 0.1], [s * 0.12, 1.37, 0.28], [-2.2, -s * 0.35]], [[s * 0.23, 1.24, 0.11], [-0.75, s * 0.12], [s * 0.2, 1.1, 0.31], [-1.45, 0]],
        [[s * 0.27, 1.24, -0.03], [0.3, s * 0.45], [s * 0.27, 1.05, 0.05], [-0.7, -s * 0.75]]][pose];
      mete(cap(0.054, 0.2), r, A[0], A[1]);
      mete(cap(0.04, 0.24), p, A[2], A[3]);
    }
    if (pose === 2) mete(caja(0.075, 0.15, 0.012), 0x17181a, [0, 1.5, 0.38]);
    mete(cap(0.135, 0.12), b, [0, 0.92, 0], [0, 1.57], [1, 1, 0.8]);
    mete(cap(0.15, 0.3), r, [0, 1.16, 0], [pose === 3 ? 0.12 : 0, 0], [1.12, 1, 0.74]);
    mete(cap(0.05, 0.07), p, [0, 1.47, 0.01]);
    mete(bola(0.105), p, [0, 1.62, 0.025], [0, 0], [0.9, 1.12, 1]);
    mete(bola(0.115), o, [0, 1.655, -0.01], [0, 0], [0.95, 0.98, 1]);
    if (melena) mete(cap(0.078, 0.17), o, [0, 1.52, -0.075]);
    if (gorra) {
      mete(bola(0.12), r, [0, 1.685, 0], [0, 0], [0.97, 0.82, 1.02]);
      mete(caja(0.17, 0.015, 0.13), r, [0, 1.685, 0.15]);
    }
  }
  function publico(zona) {
    // [desde, hasta, lado, cuántos por metro]
    const DONDE = [[30, 74, -1, 0.7], [28, 72, 1, 0.8], [80, 104, 1, 0.7], [122, 156, -1, 0.55], [112, 238, 1, 0.75], [166, 238, -1, 0.5], [242, 276, -1, 1], [246, 272, 1, 0.9],
      [284, 332, 1, 0.8], [300, 344, -1, 0.55], [346, 372, 1, 0.5], [352, 392, 1, 0.7], [376, 420, -1, 0.7], [424, 470, 1, 0.55], [540, 572, -1, 0.9], [580, 620, -1, 0.5],
      [668, 700, 1, 0.6], [706, 730, 1, 0.5], [884, 898, 1, 1], [2, 26, 1, 1.1]];
    const Zs = new Map();
    for (const [a, b, l, k] of DONDE) for (let s = a; s < b; s += 1 / (k * (NM ? 0.42 : 1))) {
      const q = s + RND() * 0.6, d = l * (VAL + 1.05 + (RND() < 0.35 ? 0.75 : 0) + RND() * 0.18), [x, z, h] = punto(q, d), t = q / TROZO | 0;
      if (MCIR.cruce(q) || groundC(x, z) === G_.BUILD || OBST.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + 0.3)) continue;
      if (Math.abs((MCIR.donde(x, z) || [0, 99])[1]) < VAL + 0.45 || MCIR.corta(x, z)) continue;   // que no caiga en otra curva
      if (!Zs.has(t)) Zs.set(t, zona(...medio(t).slice(0, 2), NM ? 90 : 170));
      const mira = Math.atan2(l * Math.sin(h), -l * Math.cos(h)) + (RND() - 0.5) * 0.9;
      gente(Zs.get(t).M, x, Y(x, z), z, mira, uno([0, 1, 1, 2, 2, 3, 3, 3, 4]));
      OBST.push([x, z, 0.24]);
    }
  }

  // =====================================================================================
  //  LA SALIDA: el arco con su semáforo y el parque del furgón
  // =====================================================================================
  const luces = [];
  function salida(zona) {
    const [x, z, h] = punto(0), y = MCIR.nivel(0), Z = zona(x, z, NM ? 200 : 380), e = { o: [x, z], t: [-Math.sin(h), Math.cos(h)], n: [Math.cos(h), Math.sin(h)] };
    for (const s of [-1, 1]) {   // dos torres de celosía
      for (const a of [-0.17, 0.17]) for (const b of [-0.17, 0.17]) Z.palo(e, s * 5 + a, b, y - 0.15, 0.03, 4.9, 0xaeb4b9, 0.03, 6);
      for (let i = 0; i < 9; i++) for (const b of [-0.17, 0.17]) Z.caja(e, s * 5, b, y + 0.2 + i * 0.52, 0.42, 0.03, 0.03, 0xaeb4b9, [0, i % 2 ? 0.9 : -0.9]);
      Z.caja(e, s * 5, 0, y - 0.15, 0.8, 0.12, 0.8, 0x4a4f54);
      OBST.push([x + e.t[0] * s * 5, z + e.t[1] * s * 5, 0.35]);
    }
    Z.caja(e, 0, 0, y + 3.75, 10.5, 1.05, 0.3, 0x17191c);
    const banda = (c, w, H) => {
      c.fillStyle = '#d2281e';
      c.fillRect(0, 0, w, H);
      for (let i = 0; i < 5; i++) for (let j = 0; j < 8; j++) for (const k of [0, w - H * 5 / 8]) {
        c.fillStyle = (i + j) % 2 ? '#f6f6f2' : '#17191c';
        c.fillRect(k + i * H / 8, j * H / 8, H / 8 + 1, H / 8 + 1);
      }
      c.fillStyle = '#fff';
      c.textAlign = 'center';
      c.font = `italic 900 ${H * 0.62 | 0}px Arial`;
      c.fillText('SALIDA · META', w / 2, H * 0.72, w * 0.7);
    };
    for (const v of [-1, 1]) CENTRO.cartel(x + e.n[0] * 0.17 * v, y + 4.28, z + e.n[1] * 0.17 * v, Math.atan2(e.n[0] * v, e.n[1] * v), 10.4, 1, banda, 380);
    Z.caja(e, 0, -0.05, y + 3.16, 1.7, 0.5, 0.22, 0x101214);
    for (let i = 0; i < 3; i++) {
      const m = new T.Mesh(new T.CircleGeometry(0.17, 20), new T.MeshBasicMaterial({ color: 0x2a0d0b })), q = (i - 1) * 0.5;
      m.position.set(x + e.t[0] * q - e.n[0] * 0.18, y + 3.41, z + e.t[1] * q - e.n[1] * 0.18);
      m.rotation.y = Math.atan2(-e.n[0], -e.n[1]);
      cerca(m, x, z, 200);
      luces.push(m);
    }
    // ---- el parque: la carpa del taller, el banco de herramientas, los bidones y la gente que lo lleva
    const p = { o: [PQ.x, PQ.z], t: [Math.cos(PQ.h), Math.sin(PQ.h)], n: [Math.sin(PQ.h), -Math.cos(PQ.h)] }, K = zona(...PQ.en(0, 9), NM ? 130 : 260);
    const g = Y(...PQ.en(0, 9)) + 0.02;
    K.carpa(p, -9.4, -2.4, 9.2, 13.4, g, 2.5, 0xd2281e, 0xe8e8e4, 0xe8e8e4, 3.5);
    K.caja(p, -5.9, 12.9, g + 0.85, 5.4, 0.06, 0.7, 0x9a6b43);
    for (const u of [-8.4, -5.9, -3.4]) K.caja(p, u, 12.9, g, 0.08, 0.85, 0.6, 0x3a3d41);
    for (let i = 0; i < 9; i++)
      K.caja(p, -8.3 + i * 0.6, 12.8 + (i % 3) * 0.12, g + 0.91, 0.12 + (i % 3) * 0.1, 0.07 + (i % 4) * 0.06, 0.1, [0xb8302a, 0x55585c, 0xe0a91c, 0x2f6fae][i % 4]);
    K.caja(p, -2.1, 10.8, g, 0.7, 0.95, 0.5, 0xb8302a);
    for (let i = 0; i < 4; i++) K.caja(p, -2.1, 10.53, g + 0.1 + i * 0.21, 0.62, 0.17, 0.03, 0x7c1f1b);
    for (const [u, v, c] of [[0.2, 13.2, 0xd23a26], [0.7, 13.3, 0xd23a26], [8.6, 13.4, 0x2f6fae]]) K.palo(p, u, v, g, 0.2, 0.42, c, 0.2, 12);
    for (let i = 0; i < 6; i++) {
      const t = new T.TorusGeometry(0.15, 0.06, 6, 12), [a, b] = PQ.en(9.6 + (i > 2 ? 0.45 : 0), 12.6);
      t.rotateX(Math.PI / 2);
      K.M.push([t, 0x1b1d1f, [a, g + 0.06 + (i % 3) * 0.12, b]]);
    }
    for (const [u, v, r, ps, c] of [[-6.6, 11.6, 0, 3, 0xd2281e], [-3.7, 11.4, 0.5, 4, 0xd2281e], [1.4, 9.6, 2.7, 0, 0x23272c], [8.4, 9.4, 3.4, 4, 0xe07a3a]]) {
      const [a, b] = PQ.en(u, v);
      gente(K.M, a, g, b, Math.atan2(p.n[0], p.n[1]) + r, ps, c);
      OBST.push([a, b, 0.3]);
    }
    for (let u = -8.4; u < -3; u += 0.8) OBST.push([...PQ.en(u, 12.9), 0.5]);
    OBST.push([...PQ.en(-2.1, 10.8), 0.5]);
    const [a, b] = PQ.en(-5.9, 9.05);
    CENTRO.cartel(a, g + 2.75, b, Math.atan2(-p.n[0], -p.n[1]), 6.4, 0.6, CENTRO.letras('COGE TU MINIMOTO', '#17191c', '#f2c21a', 0.62), 160);
  }
  function semaforo(n, verde) {   // n luces rojas, o las tres verdes
    luces.forEach((m, i) => m.material.color.set(verde ? 0x35ff5a : i < n ? 0xff2a18 : 0x2a0d0b));
  }

  // =====================================================================================
  //  LA PLAZA: el suelo, los alcorques, los bancos, los setos, la caseta y los jardines
  // =====================================================================================
  function plaza(zona) {
    const { suelo, baldosa } = CENTRO;
    suelo(PLAZA, c => {
      baldosa('#c9bfae', 8, 'rgba(96,84,70,.4)', 0.1)(c);
      c.fillStyle = 'rgba(158,84,66,.55)';   // la franja de baldosa roja
      c.fillRect(0, 0, 512, 64);
    }, 6.4, 0.078);
    for (const P of JARDIN) suelo(P, c => {
      c.fillStyle = '#6b8344';
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 15000; i++) {
        const k = RND(), x = RND() * 512, y = RND() * 512;
        c.strokeStyle = `rgba(${70 + k * 80 | 0},${95 + k * 80 | 0},${40 + k * 40 | 0},.6)`;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + RND() * 6 - 3, y - 4 - RND() * 6);
        c.stroke();
      }
    }, 5, 0.08);
    const Z = zona(742, 474, NM ? 170 : 330), y = (x, z) => Y(x, z) + 0.01, HP = 0.4;
    const e0 = (x, z, h) => ({ o: [x, z], t: [Math.cos(h), Math.sin(h)], n: [-Math.sin(h), Math.cos(h)] });
    const banco = (x, z, h) => {
      if (cae({ x, z }, 0.9)) return;
      const e = e0(x, z, h), Q = y(x, z);
      for (const d of [-0.14, 0, 0.14]) Z.caja(e, 0, d, Q + 0.42, 1.8, 0.045, 0.11, 0x9a6438);
      for (const k of [0.62, 0.78]) Z.caja(e, 0, -0.25, Q + k, 1.8, 0.11, 0.045, 0x9a6438);
      for (const q of [-0.7, 0.7]) Z.caja(e, q, -0.05, Q, 0.06, 0.45, 0.42, 0x2f3337);
      OBST.push([x, z, 0.8]);
    };
    for (const [x, z, h] of [[692, 448, HP], [718, 459, HP], [724, 472, HP + 3.14], [747, 469, HP], [752, 482, HP + 3.14], [764, 476, HP], [790, 487, HP], [733, 499, 1.8],
      [757, 500, 0.3]]) banco(x, z, h);
    const macizo = (x, z, h, l, a = 0.8, alt = 0.75) => {   // un seto recortado con su bordillo
      const e = e0(x, z, h), Q = y(x, z);
      Z.caja(e, 0, 0, Q - 0.1, l + 0.3, 0.24, a + 0.3, 0xb7b1a5);
      Z.caja(e, 0, 0, Q + 0.1, l, alt, a, 0x4d6b35);
      for (let q = -l / 2 + 0.3; q < l / 2; q += 0.55) Z.M.push([new T.IcosahedronGeometry(0.36, 0), [0x55753a, 0x466230, 0x628443][Math.abs(q * 7 | 0) % 3],
        [x + Math.cos(h) * q, Q + alt + 0.02, z + Math.sin(h) * q], [q, q * 2, 0], [1, 0.6, a * 1.1]]);
      for (let q = -l / 2 + 0.4; q <= l / 2 - 0.3; q += 0.8) OBST.push([x + Math.cos(h) * q, z + Math.sin(h) * q, a * 0.62]);
    };
    for (const [x, z, h, l] of [[776, 484, HP, 9], [773.5, 489.8, HP, 9], [781.6, 488.6, HP + 1.57, 4.4], [688.5, 454, HP, 5]]) macizo(x, z, h, l);
    // la caseta de la luz, pintada de colores
    const c = e0(760, 483, HP), Q = y(760, 483);
    Z.caja(c, 0, 0, Q, 5.6, 2.1, 2, 0xb9a7c8);
    Z.caja(c, 0, 0, Q + 2.1, 6, 0.14, 2.4, 0x9a5a48);
    for (const [u, w, col] of [[-1.7, 1.2, 0x6b4f9a], [-0.3, 1, 0xd98ac0], [1, 1.3, 0x4a7ab8], [2.1, 0.6, 0xe3c46a]]) for (const o of [-1.01, 1.01]) Z.caja(c, u, o, Q + 0.35, w, 1.05, 0.02, col);
    for (const u of [-2, 0, 2]) OBST.push([760 + Math.cos(HP) * u, 483 + Math.sin(HP) * u, 1.3]);
    // las farolas de bola
    for (const [x, z] of [[694, 445.5], [716, 455], [745, 465.5], [770, 478], [792, 489], [715, 470], [747, 482.5], [784, 497], [731, 486], [736, 511], [757, 511]].filter(p => !cae({ x: p[0], z: p[1] }, 0.4))) {
      const e = e0(x, z, 0), q = y(x, z);
      Z.palo(e, 0, 0, q, 0.05, 4, 0xe8e8e4, 0.08);
      Z.M.push([new T.SphereGeometry(0.24, 12, 9), 0xfbf3dc, [x, q + 4.15, z]]);
      OBST.push([x, z, 0.16]);
    }
    for (const [x, z] of [[690, 446], [727, 458.5], [768, 481], [798, 490.5], [740, 479], [724, 512.5]].filter(p => !cae({ x: p[0], z: p[1] }, 0.5))) {   // papeleras
      Z.palo(e0(x, z, 0), 0, 0, y(x, z) + 0.25, 0.2, 0.6, 0x3f7a5a, 0.17, 10);
      OBST.push([x, z, 0.25]);
    }
    for (const { x, z, r } of ARBOLES) if (r > 3) {   // el alcorque de los ficus, redondo
      const q = y(x, z);
      Z.M.push([new T.CylinderGeometry(1.15, 1.2, 0.42, 14), 0xb7b1a5, [x, q + 0.2, z]], [new T.CylinderGeometry(1.0, 1.0, 0.03, 14), 0x5a4634, [x, q + 0.42, z]]);
      Z.palo(e0(x, z, 0), 0, 0, q, 0.28, 3.4, 0x77695a, 0.42);
      for (let i = 0; i < 4; i++) Z.caja(e0(x, z, i * 1.57 + x), 0.55, 0, q + 2.4, 1.9, 0.2, 0.2, 0x77695a, [0, 0.9]);
      OBST.push([x, z, 1.2]);
    }
    for (const [x, z] of [[697, 449.5], [752, 473.5], [786, 484], [798, 492]].filter(p => !cae({ x: p[0], z: p[1] }, 0.9))) {   // macetones con palmito
      Z.M.push([new T.CylinderGeometry(0.62, 0.48, 0.65, 12), 0xd8d2c6, [x, y(x, z) + 0.32, z]], [new T.IcosahedronGeometry(0.62, 1), 0x4f7a3a, [x, y(x, z) + 0.95, z]]);
      OBST.push([x, z, 0.7]);
    }
  }

  function baldosas() {   // cada metro cuadrado en su sitio y a la altura de la acera de al lado
    for (const [L, sube, col, dibuja, uv] of [[RELL, 0.108, 1, CENTRO.baldosa('#bdb6a9', 8, 'rgba(80,72,62,.45)', 0.1), 3.2], [TIERRA, 0.02, 0, c => {
      c.fillStyle = '#b39a74';
      c.fillRect(0, 0, 512, 512);
      motas(c, 16000, 0.12, 512);
      for (let i = 0; i < 26; i++) {   // hierba a rodales
        const x = RND() * 512, y = RND() * 512, r = 30 + RND() * 70;
        for (let k = 0; k < 260; k++) {
          const a = RND() * TAU, q = Math.sqrt(RND()) * r;
          c.fillStyle = `rgba(${84 + RND() * 50 | 0},${108 + RND() * 45 | 0},${50 + RND() * 30 | 0},.6)`;
          c.fillRect(x + Math.cos(a) * q, y + Math.sin(a) * q, 3, 5);
        }
      }
    }, 9]]) {
      const G = new Geo();
      for (const [x, z] of L) {
        const k = G.p.length / 3;
        for (const [a, b] of [[-0.5, -0.5], [-0.5, 0.5], [0.5, 0.5], [0.5, -0.5]]) G.v(x + a, gH0(x + a, z + b) + sube, z + b, 0, 1, 0, (x + a) / uv, (z + b) / uv);
        G.quad(k, k + 1, k + 2, k + 3);
      }
      const o = new T.Mesh(G.build(), MAT(0xffffff, 0.94, 0, { map: canvasTex(512, 512, dibuja, { repeat: true }), envMapIntensity: 0.4, polygonOffset: true,
        polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
      o.receiveShadow = true;
      world.add(o);
    }
  }
  function casas(zona) {   // casas de pueblo de dos y tres plantas, cada una con su puerta, su balcón y sus persianas
    const COL = [0xe9d8b4, 0xf0ede4, 0xd9a878, 0xe8c9a8, 0xc98560, 0xf2e6c8, 0xb9c4c0, 0xe3b98a], BLA_ = 0xf1efe8;
    for (const [q, e] of FILAS.entries()) {
      const n = Math.max(1, Math.round(e.L / 6.6)), w = e.L / n, Z = zona(e.o[0] + e.t[0] * e.L / 2, e.o[1] + e.t[1] * e.L / 2, NM ? 170 : 330);
      for (let i = 0; i < n; i++) {
        const u = w * (i + 0.5), p = [e.o[0] + e.t[0] * u, e.o[1] + e.t[1] * u], y = Math.max(0.4, gH0(...p)) + 0.05, k = (i * 5 + q * 3) % 8, fl = q === 5 ? 2 : 2 + (k % 3 === 1), H = fl * 3.05;
        const c = COL[k], per = [0x6b4a33, 0xe6e3da, 0x4f6b52, 0x7c2f28][k % 4];
        Z.caja(e, u, -e.f / 2, y - 0.6, w - 0.02, H + 0.6, e.f, c);
        Z.caja(e, u, 0.03, y - 0.6, w - 0.02, 1.5, 0.08, [0x8c7d6b, 0xa39a8c, 0x6f5a49][k % 3]);
        Z.caja(e, u, 0.08, y + H - 0.05, w, 0.2, 0.3, BLA_);
        Z.caja(e, u, -0.05, y + H + 0.1, w - 0.02, 0.8, 0.16, c);
        if (k % 2) Z.caja(e, u, -e.f / 2 - 0.4, y + H + 0.05, w + 0.1, 0.22, e.f - 1, 0xa8553a);
        const hueco = (x, h, a, b, col, reja) => {   // marco, persiana y raya de sombra
          Z.caja(e, x, 0.05, y + h - 0.07, a + 0.18, b + 0.14, 0.06, BLA_);
          Z.caja(e, x, 0.09, y + h, a, b, 0.05, 0x26313a);
          const r = b * [0.95, 0.5, 0.75, 0.35][(k + (h | 0)) % 4];
          Z.caja(e, x, 0.12, y + h + b - r, a, r, 0.04, col);
          if (reja) for (let g = -a / 2 + 0.1; g < a / 2; g += 0.18) Z.caja(e, x + g, 0.17, y + h, 0.025, b, 0.025, 0x2b2e31);
        };
        const s = k % 2 ? 1 : -1;
        Z.caja(e, u - s * w * 0.27, 0.06, y, 1.15, 2.35, 0.08, BLA_);
        Z.caja(e, u - s * w * 0.27, 0.11, y, 0.95, 2.25, 0.06, [0x5a3a24, 0x2f4a3a, 0x3a3d41][k % 3]);
        if (k % 3) hueco(u + s * w * 0.18, 0.95, 1.4, 1.25, per, true);
        else {
          Z.caja(e, u + s * w * 0.16, 0.07, y, 2.6, 2.4, 0.08, 0x9da2a5);
          for (let g = 0.3; g < 2.3; g += 0.3) Z.caja(e, u + s * w * 0.16, 0.12, y + g, 2.6, 0.03, 0.02, 0x7d8285);
        }
        for (let f = 1; f < fl; f++) {
          const h = f * 3.05;
          hueco(u - s * w * 0.27, h + 0.95, 1, 1.25, per);
          hueco(u + s * w * 0.18, h + 0.1, 1.5, 2.15, per);
          Z.caja(e, u + s * w * 0.18, 0.5, y + h - 0.08, 2.4, 0.14, 0.95, BLA_);
          Z.caja(e, u + s * w * 0.18, 0.95, y + h + 0.95, 2.4, 0.05, 0.05, 0x2b2e31);
          for (let g = -1.18; g < 1.2; g += 0.148) Z.caja(e, u + s * w * 0.18 + g, 0.95, y + h + 0.05, 0.02, 0.92, 0.02, 0x2b2e31);
          if ((k + f) % 3 === 0) for (const g of [-0.8, 0, 0.8]) Z.M.push([new T.IcosahedronGeometry(0.17, 0), 0x5f8c42,
            [e.o[0] + e.t[0] * (u + s * w * 0.18 + g) + e.n[0] * 0.8, y + h + 0.3, e.o[1] + e.t[1] * (u + s * w * 0.18 + g) + e.n[1] * 0.8]]);
        }
      }
    }
  }

  function pon(zona) {   // lo llama plazas.js
    baldosas();
    casas(zona);
    asfalto();
    vallas();
    paja();
    cortes(zona);
    salida(zona);
    plaza(zona);
    publico(zona);
  }
  const aparca = (x, z) => MCIR.libre(x, z, 28) || x > 676 && x < 812 && z > 440 && z < 530;   // por aquí no aparca nadie
  return { LOC, BARES, ARBOLES, PALMAS, pon, semaforo, aparca, gente };
})();
