'use strict';
// =====================================================================================
//  EL PASEO DEL PANTALÁN: sale de la última rotonda y va por encima de la escollera hasta el Pantalán, sacado de las fotos de satélite de Juanpe.
//  Gradas de entrada, rampa, jardineras con palmeras, seis pérgolas de lamas, chiringuito (sin nombre), sombrillas de paja, columpios,
//  las olas de hormigón, la tolva roja con su cinta, la tarima del final y el carril bici.
//
//  Todo va en los ejes del paseo: u a lo largo (0 en el punto 39.655124, -0.212119; crece hacia el mar) y v a lo ancho (+ hacia el puerto).
//  El grupo G ya está girado: dentro de él, x = u, z = v e y es la altura de verdad. alto(u, v) es el suelo que se pisa; null, el de siempre.
//  Se carga tras calles.js, que pregunta por dentro() para no pintar la acera vieja; tierra.js llama a pon() y planta PALMAS.
// =====================================================================================
const PASEO = (() => {
  const OX = 1634, OZ = 319.4, CU = 0.3467, SU = 0.938, GIRO = Math.atan2(SU, CU), Y0 = 2.36, SUBE = 1.4, MAR = -7.5, FIN = 591;
  const at = (u, v) => [OX + CU * u + SU * v, OZ - SU * u + CU * v];
  const de = (x, z) => [CU * (x - OX) - SU * (z - OZ), SU * (x - OX) + CU * (z - OZ)];
  const mix = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k));

  // =====================================================================================
  //  LAS ALTURAS
  // =====================================================================================
  const PASAM = [{ g: 6.6, v: 0.6 }, { g: 16.8, v: 0.6 }, { g: 28.5, v: 0.6 }, { g: 39.6, v: 0.6 }];   // los pasamanos: en qué tramo y a qué lado
  const GRADAS = [6.6, 16.8, 28.5, 39.6];   // dónde empieza cada tramo de escalones; cada uno sube SUBE / 4
  const sube = u => u < 41 ? mix(0, SUBE, (u - 6) / 35) : u < 205 ? SUBE : mix(SUBE, 0, (u - 205) / 40);
  const bici = u => 9.6 + 1.6 * u / 555, topeFin = v => FIN + (v + 6.1) * 0.56;   // dónde empieza el carril bici · el corte en diagonal del final
  function alto(u, v) {
    if (u < 6 || v < -12 || v > 15 || u > topeFin(v)) return null;
    const b = bici(u);
    if (u < 41 && v < 3.3) {
      if (v < -4.2) return u > 31 && v > MAR ? Y0 + mix(0, SUBE, (u - 31) / 61) : null;
      let h = 0;
      for (const g of GRADAS) h += mix(0, SUBE / 4, (u - g) / 1.4);
      return Y0 + h;
    }
    if (u < 92 && v < -4.2) return v > MAR ? Y0 + mix(0, SUBE, (u - 31) / 61) : null;
    if (v < MAR) return u > 153.3 && u < 189.8 ? mix(Y0 + SUBE, 1.98, (MAR - v) / 4) : null;   // las gradas de la playa
    if (v <= 5.4 || u > 506 && v < b) return Y0 + sube(u);
    if (v < b) return mix(Y0 + sube(u), 2.3, (v - 5.4) / (b - 5.4 - 0.3));
    return v < b + 3.5 || u > 555 && v < 14.6 ? u > 555 ? Y0 : 2.31 : null;
  }
  { const suelo0 = groundH; groundH = (x, z) => {
    if (x > 1600 && x < 1880 && z > -280 && z < 360) {
      const h = alto(...de(x, z));
      if (h !== null) return h;
    }
    return suelo0(x, z);
  }; }
  // la plaza de la entrada, a ras de suelo: del borde de la rotonda a las gradas, y el camino de abajo junto a la arena
  const PLAZA = [];
  for (let i = 0; i <= 12; i++) {
    const a = -1.3 + i / 12 * 2.4;
    PLAZA.push([-22.7 + 18.3 * Math.cos(a), -10.3 + 18.3 * Math.sin(a)]);
  }
  PLAZA.push([-4, 8.5], [8, 8.5], [8, 5.4], [41, 5.4], [41, MAR], [109, MAR], [109, -11.8], [20, -11.8], [15.5, -27]);
  const enPlaza = (u, v) => {
    let d = false;
    for (let i = 0, j = PLAZA.length - 1; i < PLAZA.length; j = i++) {
      const [a, b] = PLAZA[i], [c, e] = PLAZA[j];
      if ((b > v) !== (e > v) && u < (c - a) * (v - b) / (e - b) + a) d = !d;
    }
    return d;
  };
  function dentro(x, z) {
    if (x < 1600 || x > 1880 || z < -280 || z > 360) return false;
    const [u, v] = de(x, z);
    return enPlaza(u, v) || alto(u, v) !== null || u > 6 && u < FIN && v > -13 && v < 14;
  }
  for (let x = 1600.5; x < 1880; x++) for (let z = -279.5; z < 360; z++) {
    const [u, v] = de(x, z);
    if (enPlaza(u, v) || alto(u, v) !== null) URB.inCell(x, z, 2);
  }

  // =====================================================================================
  //  LOS DATOS, medidos en las fotos: [u, v]
  // =====================================================================================
  const JARD = [[55.1, 65.7], [68.3, 89.4], [206.2, 210.8], [214.6, 218.8]], PG = [];
  for (const [u, v] of [[57, -1.3], [59.6, -1.3], [62, -1.3], [64.4, -1.3], [70, -1.3], [74, -1.3], [78, -1.3], [82, -1.3], [86, -1.3], [208, -1.3],
      [216.4, -1.3], [403.7, -3.7], [124, -8.9], [130, -8.9], [134, -8.9], [141, -8.9]]) PG.push([u, v]);
  const PALMAS = PG.map(q => at(...q));
  const PERG = [
    [[110.6, 5.4], [115, 5.4], [125.2, -1.4], [144.5, 5.8], [148.9, 5.4]], [[144.9, 0.7], [150.4, 0.4], [169.4, 7.6], [180.3, 0.4], [194.9, 5.8], [200, 5.6]],
    [[250, 1.2], [254.4, 1], [273.8, 8.2], [284.7, 0.9], [288.7, 1.5]], [[261.3, 0.3], [265.7, 0.7], [276.3, -6.3], [296.4, 0.9], [304.3, 0.9], [324.1,
        8.3], [334.2, 1.4], [338, 1.4]],
    [[418.4, 1.9], [423.5, 1.1], [442.5, 8.6], [453.4, 1.1], [457.5, 1.8]], [[454.8, 6.7], [458.8, 7], [478.6, -0.1], [490.1, 7.2], [505.7, 1.3],
        [507.9, 1]]];
  const bajo = u => PERG.some(p => u > p[0][0] - 2 && u < p[p.length - 1][0] + 2);
  const SOMB = [[246, -7], [249.1, -7], [252.2, -7], [255.5, -7], [258.4, -7], [261.7, -7], [265, -7], [253.8, -4.5], [257, -4.5], [260, -4.5], [263.2,
      -4.5], [255.4, -2], [258.4, -2], [261.5, -2.2]];
  const BOLAS = [[351.2, -4.5], [349.8, -2.8], [349, -4.5], [578, -4.5], [575.9, -4.5], [576.2, -2.7], [568.8, -3.8], [569, -1.3], [567, -2.2], [546.3,
      -4.7], [544.1, -4.8], [544.5, -2.9], [537.9, -4.1], [538.1, -1.6], [536.1, -2.4]];

  // =====================================================================================
  //  PIEZAS
  // =====================================================================================
  const G = new T.Group(), TROZ = new Map(), LEJOS = IS_MOBILE ? 190 : 340;
  G.position.set(OX, 0, OZ);
  G.rotation.y = GIRO;
  const pieza = (u, geo, c, p, r, s) => {
    const k = Math.floor(u / 90);
    if (!TROZ.has(k)) TROZ.set(k, []);
    TROZ.get(k).push([geo, c, p, r || [0, 0, 0], s || [1, 1, 1]]);
  };
  const suelo = (u, v) => alto(u, v) ?? gH0(...at(u, v)) + 0.12;
  const caja = (u, v, y, lu, h, lv, c, r = 0) => pieza(u, new T.BoxGeometry(lu, h, lv), c, [u, y + h / 2, v], [0, r, 0]);
  const palo = (u, v, y, r, h, c, r2 = r) => pieza(u, new T.CylinderGeometry(r2, r, h, 10), c, [u, y + h / 2, v]);
  const tubo = (a, b, r, c, r2 = r) => {   // de a a b, en [u, y, v]
    const A = V3(...a), B = V3(...b).sub(A), l = B.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP,
        B.clone().normalize()));
    A.addScaledVector(B, 0.5);
    pieza(a[0], new T.CylinderGeometry(r2, r, l, 10), c, [A.x, A.y, A.z], [e.x, e.y, e.z]);
  };
  const choca = (u, v, r, al) => {   // al: lo alto que es, si con el skate se puede pasar por encima
    const o = [...at(u, v), r];
    if (al) o.al = al;
    OBST.push(o);
  };
  const RAILES = [], rail = (n, P) => RAILES.push({ n, P: P.map(([u, v, y]) => [at(u, v)[0], y, at(u, v)[1]]) });   // por donde desliza el skate (skate-fisica.js)
  const cerca = (m, u, r = LEJOS) => {
    m.visible = false;
    G.add(m);
    URB.near.push([m, ...at(u, 0), r]);
    return m;
  };
  // una franja de suelo pegada a las alturas; v0 y v1 pueden cambiar con u
  function franja(mat, u0, u1, v0, v1, sob = 0, tile = 3) {
    const g = new Geo(), f = a => typeof a === 'function' ? a : () => a, a = f(v0), b = f(v1), K = new Set([u0, u1]);
    for (let u = Math.ceil(u0 / 2) * 2; u < u1; u += 2) K.add(u);
    for (const x of [31, 41, 92, 205, 245, ...GRADAS, ...GRADAS.map(q => q + 1.4)]) if (x > u0 && x < u1) K.add(x);
    const U = [...K].sort((p, q) => p - q), n = 3;
    U.forEach((u, i) => {
      const e = Math.min(Math.max(u, u0 + 0.01), u1 - 0.01);
      for (let j = 0; j <= n; j++) {
        const lo = a(u), hi = b(u), v = lo + (hi - lo) * j / n;
        g.v(u, suelo(e, Math.min(hi - 0.01, Math.max(lo + 0.01, v))) + 0.004 + sob, v, 0, 1, 0, u / tile, v / tile);
        if (i && j) {
          const s = i * (n + 1) + j;
          g.quad(s - n - 2, s - n - 1, s, s - 1);
        }
      }
    });
    const m = new T.Mesh(g.build(), mat);
    m.receiveShadow = true;
    G.add(m);
  }
  function muro(u0, u1, v, base, c, extra = 0.1, g = 0.3) {   // de contención: sigue la altura del suelo de al lado
    const lado = v < 0 ? 0.3 : -0.3;
    for (let u = u0; u < u1; u += 3) {
      const l = Math.min(3, u1 - u), h = suelo(u + l / 2, v + lado) + extra;
      caja(u + l / 2, v, base, l + 0.02, h - base, g, c);
    }
  }
  let mb = null;
  function baranda(P, choque = 1) {   // P: [u, v, altura del pie]; choque: no deja caer
    mb ||= MAT(0xffffff, 0.45, 0.4, { alphaTest: 0.4, side: T.DoubleSide, map: canvasTex(256, 128, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = '#aeb5b8';
      c.fillRect(0, 0, w, 10);
      c.fillRect(0, h - 22, w, 7);
      for (let i = 0; i < 16; i++) c.fillRect(i * 16 + 5, 0, 5, h - 16);
      c.fillStyle = '#8d9599';
      c.fillRect(0, 0, 12, h);
    }, { repeat: true }) });
    const g = new Geo();
    let s = 0;
    if (choque) rail('baranda', P.map(([u, v, y]) => [u, v, y + 1.08]));
    P.forEach(([u, v, y], i) => {
      if (i) {
        const [a, b] = P[i - 1], l = Math.hypot(u - a, v - b);
        s += l;
        if (choque) for (let q = 0.3; q < l; q += 0.7) {
          choca(a + (u - a) * q / l, b + (v - b) * q / l, 0.36);
          OBST[OBST.length - 1].va = lerp(P[i - 1][2], y, q / l) + 1.08;   // se puede saltar (vallas.js)
        }
      }
      g.v(u, y, v, 0, 0, 1, s / 2, 0);
      g.v(u, y + 1.08, v, 0, 0, 1, s / 2, 1);
      if (i) g.quad(i * 2 - 2, i * 2, i * 2 + 1, i * 2 - 1);
    });
    cerca(new T.Mesh(g.build(), mb), (P[0][0] + P[P.length - 1][0]) / 2, LEJOS + Math.abs(P[P.length - 1][0] - P[0][0]) / 2);
  }
  const fila = (u0, u1, v, paso = 3) => {   // los pies de una baranda recta
    const P = [];
    for (let u = u0; u < u1; u += paso) P.push([u, v, suelo(u, v + (v < 0 ? 0.3 : -0.3))]);
    P.push([u1, v, suelo(u1, v + (v < 0 ? 0.3 : -0.3))]);
    return P;
  };

  // =====================================================================================
  //  LOS SUELOS
  // =====================================================================================
  const losa = (cols, junta) => canvasTex(512, 512, c => {   // adoquín trabado: 32 × 16 cm
    c.fillStyle = junta;
    c.fillRect(0, 0, 512, 512);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 9; i++) {
      const x = i * 64 - (j % 2) * 32, k = cols[Math.random() * cols.length | 0];
      for (const d of x < 0 ? [0, 512] : [0]) {
        c.fillStyle = k;
        c.fillRect(x + d + 1, j * 32 + 1, 62, 30);
      }
    }
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = `rgba(${i % 2 ? '40,35,32' : '255,250,245'},.09)`;
      c.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
  }, { repeat: true });
  const grano = (base, cols) => canvasTex(512, 512, c => {
    c.fillStyle = base;
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 16000; i++) {
      c.fillStyle = cols[i % cols.length];
      c.globalAlpha = 0.35;
      c.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    c.globalAlpha = 1;
  }, { repeat: true });
  function suelos() {
    const M = (map, o = {}) => MAT(0xffffff, 0.92, 0, { map, envMapIntensity: 0.4, side: T.DoubleSide, ...o });
    const rosa = M(losa(['#cfa99c', '#d8b6a9', '#c59c8f', '#dcc0b4', '#c9a598'], '#a88a80')), azul = M(losa(['#a3a8a8', '#b3b5b1', '#929b9e', '#c0bfb8',
        '#9ba3a5'], '#7f8587')), crema = M(losa(['#c3bfb2', '#b0b8ba', '#d0c8b6', '#a9b3b8', '#c8b9a4'], '#928f86'));
    const rojo = M(losa(['#a9705f', '#b67d6b', '#9c6554'], '#84574a')), hormi = M(grano('#dfddd6', ['#c9c6bd', '#f1efe9', '#b9b6ad'])),
        arena = M(grano('#cdb491', ['#b89c76', '#e0cba9', '#a98e6b'])), albero = M(grano('#cf9d66', ['#b9854f', '#e0b27c', '#a87545']));
    const tierra = M(grano('#8c6a4c', ['#6f7a3e', '#5c7034', '#a4633f', '#a88763', '#4f6a30'])), grava = M(grano('#b3a58c', ['#8f836e', '#cdc1a9',
        '#75695a']));
    const carril = M(grano('#7c2f28', ['#8f3a31', '#69251f', '#a04a3e']));
    const tarima = M(canvasTex(512, 512, c => {
      for (let i = 0; i < 16; i++) {
        c.fillStyle = ['#7b5547', '#86604f', '#714c40', '#8d6857'][i * 7 % 4];
        c.fillRect(0, i * 32, 512, 31);
        c.fillStyle = 'rgba(30,18,12,.75)';
        c.fillRect(0, i * 32 + 30, 512, 2);
        c.fillRect((i * 197) % 512, i * 32, 3, 30);
      }
    }, { repeat: true }));
    // la plaza, pegada al terreno
    APARCA.suelo(PLAZA.map(q => at(...q)), crema.clone(), 4, 0.115, 3);
    // las gradas: el hormigón, solo en los rellanos (los peldaños los pone entrada)
    GRADAS.forEach((g, i) => { if (g + 1.4 < 41) franja(hormi, g + 1.4, GRADAS[i + 1] ?? 41, -4.2, 3.3); });
    franja(rosa, 6, 41, 3.3, 5.4);
    franja(rosa, 31, 92, MAR, -4.2);
    franja(rosa, 41, 92, -4.2, -3.6);
    franja(azul, 41, 92, -3.6, 0);
    franja(rosa, 41, 506, 0, 5.4);
    // a la izquierda, según el tramo: [de, a, suelo]
    const IZQ = [[92, 245, azul], [245, 268, albero], [268, 289, azul], [289, 347, arena], [347, 371, azul], [371, 400, albero], [400, 410, azul], [410,
        432, grava], [432, 443.5, azul], [443.5, 465, albero], [465, 506, azul]];
    for (const [a, b, m] of IZQ) franja(m, a, b, MAR, m === albero && a === 371 ? -3.2 : 0);
    franja(azul, 371, 400, -3.2, 0);
    franja(hormi, 153.3, 189.8, -11.5, MAR);
    franja(crema, 506, 533.5, MAR, bici);
    franja(tarima, 533.5, 582, MAR, 2.1, 0.02, 2);
    franja(crema, 533.5, 582, 2.1, bici);
    franja(crema, 555, 582, bici, 14.5);
    {   // el pico del final, cortado en diagonal
      const g = new Geo(), P = [[582, MAR], [topeFin(MAR), MAR], [topeFin(14.5), 14.5], [582, 14.5]];
      for (const [u, v] of P) g.v(u, Y0 + 0.004, v, 0, 1, 0, u / 3, v / 3);
      g.quad(0, 3, 2, 1);
      const m = new T.Mesh(g.build(), crema);
      m.receiveShadow = true;
      G.add(m);
    }
    franja(tierra, 6, 506, 5.4, u => bici(u) - 0.02);
    franja(carril, 8, 555, bici, u => bici(u) + 3.4, 0, 4);
    for (const [a, va, b, vb] of [[92.5, -3.6, 96, 5.4], [103, MAR, 103, 5.4], [119, MAR, 119, -0.5], [144, MAR, 144, -0.5], [208.6, MAR, 200, 0], [242,
        MAR, 248.5, 5.4], [289, MAR, 295, 5.4], [347, MAR, 340, 5.4], [371.5, MAR, 366, 5.4], [400, MAR, 406.5, 5.4], [410, MAR, 404, 5.4], [432, MAR,
        436, 0], [443.5, MAR, 441, 0], [506, MAR, 506, 0]]) {
      const g = new Geo(), n = 6;
      for (let i = 0; i <= n; i++) for (const s of [-0.45, 0.45]) {
        const u = a + (b - a) * i / n + s, v = va + (vb - va) * i / n;
        g.v(u, Y0 + sube(u) + 0.016, v, 0, 1, 0, u / 3, v / 3);
        if (i && s > 0) g.quad(i * 2 - 2, i * 2, i * 2 + 1, i * 2 - 1);
      }
      const m = new T.Mesh(g.build(), rojo);
      m.receiveShadow = true;
      G.add(m);
    }
    // las rayas del carril bici, y su STOP al final
    const L = [];
    for (let u = 10; u < 550; u += 4.6) L.push({ x: u, y: 2.325, z: bici(u) + 1.7 });
    for (const o of [0, 3.3]) for (let u = 9; u < 555; u += 6) L.push({ x: u, y: 2.324, z: bici(u) + 0.05 + o, sx: 3.5, sz: 0.5 });
    inst(new T.BoxGeometry(1.7, 0.006, 0.13), MAT(0xf2f1ec, 0.8), L, G);
    const t = new T.Mesh(new T.PlaneGeometry(3.3, 3.3), MAT(0xffffff, 0.8, 0, { transparent: true, polygonOffset: true, polygonOffsetFactor: -4,
        polygonOffsetUnits: -8, map: canvasTex(256, 256, c => {
      c.clearRect(0, 0, 256, 256);
      c.fillStyle = c.strokeStyle = '#f4f2ec';
      c.fillRect(128, 0, 122, 26);
      c.font = '900 50px Arial';
      c.textAlign = 'center';
      c.save();
      c.translate(188, 62);
      c.scale(0.8, 1.4);
      c.rotate(Math.PI);
      c.fillText('STOP', 0, 0);
      c.restore();
      c.lineWidth = 6;   // la bicicleta
      for (const x of [36, 92]) {
        c.beginPath();
        c.arc(x, 170, 20, 0, TAU);
        c.stroke();
      }
      c.beginPath();
      for (const [x, y] of [[36, 170], [56, 138], [84, 138], [64, 170], [36, 170]]) c.lineTo(x, y);
      c.moveTo(64, 170);
      c.lineTo(52, 126);
      c.moveTo(92, 170);
      c.lineTo(80, 122);
      c.lineTo(92, 118);
      c.stroke();
    }) }));
    t.rotation.x = -Math.PI / 2;
    t.rotation.z = -Math.PI / 2;
    t.position.set(553, 2.33, bici(553) + 1.7);
    G.add(t);
  }

  // =====================================================================================
  //  LAS PÉRGOLAS: una viga blanca en zigzag y, colgadas, las lamas de acero oxidado
  // =====================================================================================
  function pergolas() {
    const lam = [], ALT = 5.3, OXI = [0x6e4632, 0x7c5039, 0x64402e, 0x865a42];
    for (const p of PERG) {
      const u0 = p[0][0], u1 = p[p.length - 1][0], eje = u => {
        let i = 1;
        while (i < p.length - 1 && u > p[i][0]) i++;
        return mix(p[i - 1][1], p[i][1], (u - p[i - 1][0]) / (p[i][0] - p[i - 1][0]));
      };
      for (let u = u0 + 0.2, i = 0; u < u1; u += 0.56, i++) {
        const v = eje(u), y = Y0 + sube(u) + ALT, q = Math.min(1, (u - u0 + 3) / 6, (u1 - u + 3) / 6), l = 4.4 * q + 0.35 * Math.sin(u * 0.55), d = v * 0.12;
        for (const s of [-1, 1]) lam.push({ x: u, y: y + 0.16, z: v + s * l / 2 - d, rx: -s * 0.05, sz: l, c: OXI[(i * 5 + (s > 0 ? 2 : 0)) % 4] });
      }
      for (let i = 1; i < p.length; i++) {
        const [a, b] = p[i - 1], [c, d] = p[i], l = Math.hypot(c - a, d - b), y = Y0 + sube((a + c) / 2) + ALT, N = Math.ceil(l / 9);
        caja((a + c) / 2, (b + d) / 2, y + 0.38, l + 0.4, 0.16, 0.5, 0xe9e7e1, -Math.atan2(d - b, c - a));
        for (let k = i === 1 ? 0 : 1; k <= N; k++) {   // los pilares, de dos en dos lados alternos
          if (l < 6 && k) continue;
          const u = a + (c - a) * k / N, v = Math.max(-6.6, Math.min(4.9, b + (d - b) * k / N + (k % 2 ? 1.5 : -1.5))), h = Y0 + sube(u);
          caja(u, v, h - 0.05, 0.62, ALT + 0.12, 0.34, 0xc4c0b7);
          choca(u, v, 0.38);
        }
      }
    }
    const by = new Map();
    for (const o of lam) {
      const k = Math.floor(o.x / 60);
      if (!by.has(k)) by.set(k, []);
      by.get(k).push(o);
    }
    for (const [k, l] of by) cerca(inst(new T.BoxGeometry(0.09, 0.3, 1), MAT(0xffffff, 0.85, 0.1), l, G, !IS_MOBILE), k * 60 + 30, IS_MOBILE ? 420 : 900);
  }

  // =====================================================================================
  //  LA ENTRADA, LOS MUROS Y EL MOBILIARIO
  // =====================================================================================
  const BL = 0xe6e3db, OXID = 0x6b4433, NG = 0x1d2023;
  const banco = (u, v, r = 0, l = 1.9) => {
    caja(u, v, suelo(u, v), l, 0.46, 0.55, BL, r);
    for (const s of [-0.6, 0, 0.6]) if (Math.abs(s) < l / 2) choca(u + Math.cos(r) * s, v - Math.sin(r) * s, 0.36, suelo(u, v) + 0.46);
    rail('banco', [-0.54, 0.54].map(k => [u + Math.cos(r) * k * l, v - Math.sin(r) * k * l, suelo(u, v) + 0.47]));
  };
  function entrada() {
    for (const [i, g] of GRADAS.entries()) for (let k = 0; k < 4; k++) caja(g + 0.2 + k * 0.35, -0.45, Y0 + SUBE / 4 * i - 0.2, 0.36,
        0.2 + SUBE / 16 * (k + 1) + 0.012, 7.4, k % 2 ? 0xd8d5cc : 0xe6e3db);
    // el costado de las gradas, macizo: un tramo de pared por peldaño y otro por rellano, para que no se vea por debajo
    const COR = [];
    GRADAS.forEach((g, i) => {
      for (let k = 0; k < 4; k++) COR.push([g + 0.02 + k * 0.35, g + 0.37 + k * 0.35, SUBE / 4 * i + SUBE / 16 * (k + 1)]);
      COR.push([g + 1.42, GRADAS[i + 1] ?? 41.2, SUBE / 4 * (i + 1)]);
    });
    for (const [a, b, h] of COR) caja((a + b) / 2, -4.22, 1.6, b - a + 0.01, Y0 + h + 0.014 - 1.6, 0.2, BL);
    muro(31, 153.3, MAR, 1.7, BL);
    muro(189.8, 224, MAR, 1.7, BL);
    muro(238, FIN, MAR, 0.7, BL, 0.06);
    for (let k = 0; k < 3; k++) rail('grada', [153.4, 189.7].map(u => [u, MAR - 1.28 - k * 1.3, 3.57 - k * 0.55]));   // el canto de cada grada
    rail('grada', [[153.4, MAR + 0.02, Y0 + SUBE + 0.02], [189.7, MAR + 0.02, Y0 + SUBE + 0.02]]);
    rail('bordillo', Array.from({ length: 91 }, (_, i) => [238.1 + i * 3, MAR, suelo(238.1 + i * 3, MAR + 0.3) + 0.07]));   // el murete que da al mar
    for (let k = 0; k < 3; k++) caja(171.5, MAR - 0.65 - k * 1.3, 1.6, 36.4, 2.16 - k * 0.55 - 0.2, 1.3,
        k % 2 ? 0xd8d5cc : 0xe9e6de);   // las gradas de la playa
    // el muro de la rampa y el de las gradas, con su baranda
    for (let u = 41; u < 90; u += 3) caja(u + 1.5, -4.2, 2.2, 3.02, Y0 + SUBE + 0.08 - 2.2, 0.26, BL);
    baranda(Array.from({ length: 17 }, (_, i) => [41 + i * 3, -4.2, Y0 + SUBE + 0.08]));
    baranda(fila(31, 153, MAR + 0.02));
    baranda(fila(190, 224, MAR + 0.02));
    for (let u = 6.6; u < 41; u += 2) caja(u + 1, 3.3, 2.2, 2.02, suelo(u + 1, 4) + 0.55 - 2.2, 0.24, BL);
    for (let u = 7; u < 41; u += 0.7) choca(u, 3.3, 0.3, suelo(u, 4) + 0.55);
    rail('muro', Array.from({ length: 18 }, (_, i) => [6.6 + i * 2.03, 3.3, suelo(6.6 + i * 2.03, 4) + 0.56]));
    for (const { g, v } of PASAM) {   // los pasamanos bajos de los escalones, para deslizar
      const y = SUBE / 4 * GRADAS.indexOf(g) + Y0, P = [[g - 1.5, v, y + 0.5], [g, v, y + 0.5], [g + 1.4, v, y + 0.85], [g + 2.7, v, y + 0.85]];
      for (let i = 1; i < 4; i++) tubo([P[i - 1][0], P[i - 1][2], v], [P[i][0], P[i][2], v], 0.03, 0xb9c0c4);
      for (const [u, , h] of [P[0], P[3]]) tubo([u, h - 0.5, v], [u, h, v], 0.026, 0xb9c0c4);
      rail('pasamanos', P.map(([u, w, h]) => [u, w, h + 0.03]));
      for (let u = g - 1.4; u < g + 2.8; u += 0.45) choca(u, v, 0.08, y + (u > g + 0.7 ? 0.88 : 0.53));
    }
    // el muro pintado
    const L = 27, my = Y0 + SUBE, mu = new T.Mesh(new T.PlaneGeometry(L, 1.25), MAT(0xffffff, 0.9, 0, { map: canvasTex(2048, 96, (c, w, h) => {
      c.fillStyle = '#d9d2c2';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 150; i++) {
        c.fillStyle = ['#e0a92e', '#2f7fa8', '#1f4d6e', '#d9d2c2', '#c4553a', '#3f3b38', '#7fb3c4', '#efe7d2'][Math.random() * 8 | 0];
        c.beginPath();
        const x = Math.random() * w, a = 8 + Math.random() * 40;
        for (const [p, q] of [[x, 0], [x + a, 0], [x + a * 0.6 - 20, h], [x - 20, h]]) c.lineTo(p, q);
        c.fill();
      }
    }) }));
    caja(41 + L / 2, 5.75, my - 0.2, L, 1.42, 0.22, BL);
    mu.position.set(41 + L / 2, my + 0.6, 5.62);
    mu.rotation.y = Math.PI;
    cerca(mu, 55);
    for (let u = 41; u < 68; u += 0.7) choca(u, 5.75, 0.3, my + 1.22);
    rail('muro', [[41, 5.75, my + 1.23], [68, 5.75, my + 1.23]]);
    // la escultura azul y los bolardos
    const su = suelo(5.5, -19);
    for (const [a, b, y, r, s] of [[5.1, -19.4, 0.55, 0.75, [1.2, 0.75, 0.9]], [6.2, -18.5, 0.6, 0.7, [0.9, 0.85, 1.1]], [5.7, -18.9, 1.05, 0.5, [1.3,
        0.8, 0.8]], [6.5, -19.3, 0.3, 0.42, [1, 0.8, 1]]]) pieza(a, new T.SphereGeometry(r, 20, 14), 0x2b66a8, [a, su + y, b], [0, 0.6, 0.2], s);
    choca(5.7, -19, 1.2);
    for (let i = 0; i < 11; i++) {
      const a = -1.15 + i * 0.2, u = -22.7 + 19.2 * Math.cos(a), v = -10.3 + 19.2 * Math.sin(a);
      palo(u, v, suelo(u, v), 0.09, 0.75, NG);
      choca(u, v, 0.13);
    }
  }
  function mobiliario() {
    for (const [a, b] of JARD) {   // jardineras de chapa oxidada, bajas, y los bancos blancos delante
      const h = Y0 + sube((a + b) / 2), l = b - a;
      caja((a + b) / 2, -1.3, h - 0.05, l, 0.4, 2.2, OXID);
      caja((a + b) / 2, -1.3, h + 0.3, l - 0.12, 0.08, 2.08, 0x4b3a2a);
      for (let u = a + 0.4; u < b - 0.2; u += 0.5) for (let k = 0; k < 3; k++) pieza(u, new T.IcosahedronGeometry(0.26, 0), [0x4f7434, 0x5f8840,
          0x3f632a][(u * 7 + k | 0) % 3], [u + 0.2 * Math.sin(u * 9 + k), h + 0.42, -2 + k * 0.7], [u, k, 0], [1, 0.8, 1]);
      for (let u = a + 1.4; u < b - 0.8; u += 4.2) banco(u, -2.9);
      for (let u = a + 0.5; u < b; u += 1) choca(u, -1.3, 1);
      for (const v of [-2.4, -0.2]) rail('bordillo', [[a, v, h + 0.36], [b, v, h + 0.36]]);
    }
    caja(403.7, -3.7, Y0 - 0.05, 2, 0.5, 2, 0xd8d5cc);
    choca(403.7, -3.7, 1.2);
    for (const s of [-1, 1]) rail('bordillo', [[402.7, -3.7 + s, Y0 + 0.46], [404.7, -3.7 + s, Y0 + 0.46]]);
    for (const [u, v, r] of [[437.1, -5, 0], [469, -5, 0], [474, -5.6, 0], [500, -5, 0], [589.6, -2.6, 0], [590.4, -0.4, 1.57], [592, 1.8, 0], [593, 4,
        1.57]]) banco(u, v, r);
    // farolas: las altas oxidadas, del lado del puerto; las negras de siempre, del lado del mar
    const alta = (u, v) => {
      const y = suelo(u, v);
      caja(u, v, y, 0.16, 7.2, 0.16, OXID);
      caja(u, v - 0.75, y + 6.6, 0.12, 0.07, 1.5, 0x9a9fa2);
      caja(u, v - 1.3, y + 6.55, 0.22, 0.05, 0.5, 0xf4f1df);
      choca(u, v, 0.18);
    };
    for (let u = 75; u < 500; u += 14.6) if (!bajo(u)) alta(u, 5.2);
    for (const u of [519, 537.8, 556.5, 574.8, 591]) alta(u, 10.4);
    for (let u = 211; u < 588; u += 13.4) {
      if (u > 222 && u < 240 || u > 414 && u < 428) continue;
      palo(u, -7.15, Y0 + sube(u), 0.075, 4.1, NG, 0.045);
      palo(u, -7.15, Y0 + sube(u), 0.14, 0.5, NG, 0.09);
      palo(u, -7.15, Y0 + sube(u) + 4.1, 0.09, 0.42, 0xeef0ea, 0.13);
      palo(u, -7.15, Y0 + sube(u) + 4.52, 0.15, 0.1, NG, 0.05);
      choca(u, -7.15, 0.18);
    }
    BOLAS.forEach(([u, v], i) => {   // los asientos redondos
      pieza(u, new T.SphereGeometry(0.5, 20, 14), [0xf1f0ea, 0xe2b81f, 0x1d1f22][i % 3], [u, suelo(u, v) + 0.36, v], [0, 0, 0], [1, 0.82, 1]);
      choca(u, v, 0.5, suelo(u, v) + 0.77);
      rail('bola', [-0.32, 0, 0.32].map(d => [u + d, v, suelo(u, v) + 0.78 - d * d * 0.7]));
    });
    for (const [u, v] of [[560.5, -3.3], [558.4, -3.8], [555.7, -3.5], [553.6, -4]]) {   // las tumbonas
      caja(u, v, Y0 + 0.25, 0.75, 0.12, 1.9, 0xefeee8, 0.35);
      pieza(u, new T.BoxGeometry(0.75, 0.1, 0.8), 0xefeee8, [u + 0.4, Y0 + 0.55, v + 1.15], [-0.7, 0.35, 0]);
      for (const s of [-0.6, 0.6]) caja(u + s * 0.34, v + s, Y0, 0.6, 0.27, 0.08, 0x8f8b82, 0.35);
      choca(u, v, 0.8, Y0 + 0.4);
      rail('tumbona', [-0.95, 0.95].map(d => [u + d * Math.sin(0.35), v + d * Math.cos(0.35), Y0 + 0.38]));
    }
    const Z = [[354.4, -5], [356.2, -3.7], [358.6, -5.6], [363, -4.3]];   // el banco en zigzag y las flechas blancas
    rail('banco', Z.map(([u, v]) => [u, v, Y0 + 0.49]));
    for (let i = 1; i < 4; i++) {
      const [a, b] = Z[i - 1], [c, d] = Z[i], l = Math.hypot(c - a, d - b), r = -Math.atan2(d - b, c - a);
      caja((a + c) / 2, (b + d) / 2, Y0, l + 0.4, 0.48, 0.5, 0xf0eee8, r);
      for (let q = 0; q <= l; q += 0.7) choca(a + (c - a) * q / l, b + (d - b) * q / l, 0.36, Y0 + 0.48);
    }
    for (const s of [-1, 1]) for (const k of [-1, 1]) tubo([515.2 + k * 0.03, Y0 + 0.2, s * 1.35], [515.2 + k * 1.3, Y0 + 0.35, s * 0.6], 0.16, 0xf3f2ee);
    for (const s of [-1, 1]) {
      choca(515.2, s, 0.7, Y0 + 0.5);
      rail('flecha', [[513.9, s * 0.6, Y0 + 0.52], [515.2, s * 1.35, Y0 + 0.37], [516.5, s * 0.6, Y0 + 0.52]]);
    }
    // la valla del carril bici y las del final
    baranda(Array.from({ length: 183 }, (_, i) => [8 + i * 3, bici(8 + i * 3) + 3.6, 2.25]));
    for (let u = 8; u < 555; u += 6) caja(u + 3, bici(u + 3) + 3.6, 2, 6.02, 0.3, 0.2, 0xc3c0b7);
    baranda(fila(508, FIN - 1, MAR + 0.02));
    baranda([[555, 14.75, Y0], [topeFin(14.75) - 0.4, 14.75, Y0], [topeFin(MAR) - 0.4, MAR, Y0]].flatMap((q, i, L) => i ? Array.from({ length: 9 }, (_,
        k) => L[i - 1].map((a, j) => a + (q[j] - a) * (k + 1) / 9)) : [q]));
  }

  // =====================================================================================
  //  EL CHIRINGUITO Y LAS SOMBRILLAS DE PAJA
  // =====================================================================================
  function chiringuito() {
    const y = Y0 + sube(231), MA = 0x6a4a38;
    rail('tarima', [[224, 0.1, y + 0.14], [238, 0.1, y + 0.14]]);
    caja(231, -4.1, 1.4, 14, y + 0.1 - 1.4, 8.4, 0x74533f);
    for (let i = 0; i < 28; i++) caja(224.25 + i * 0.5, -4.1, y + 0.1, 0.47, 0.03, 8.4, [0x7d5a45, 0x86634c, 0x735140][i * 5 % 3]);
    caja(234.6, -2.6, y + 0.12, 6.4, 0.95, 4.2, 0xf1f0ec);   // el quiosco: abajo, el mostrador; arriba, el hueco y el tejado
    for (const [u, v] of [[231.5, -4.6], [237.7, -4.6], [231.5, -0.6], [237.7, -0.6]]) caja(u, v, y + 0.12, 0.2, 2.7, 0.2, 0xf1f0ec);
    caja(234.6, -0.62, y + 0.12, 6.4, 2.7, 0.14, 0xf1f0ec);
    caja(237.7, -2.6, y + 0.12, 0.14, 2.7, 4.2, 0xf1f0ec);
    caja(234.6, -2.6, y + 2.75, 7, 0.22, 4.8, 0xfaf9f5);
    caja(234.6, -4.85, y + 1.05, 6.6, 0.07, 0.6, 0x9a6d48);
    caja(234.6, -1.2, y + 1.2, 5.6, 0.06, 0.4, 0x9a6d48);
    for (let i = 0; i < 14; i++) palo(232.2 + i * 0.37, -1.2, y + 1.26, 0.045, 0.26 + 0.08 * (i % 3), [0x2f6b45, 0xb3802f, 0xd8d4c4, 0x7a2b24][i % 4]);
    for (let i = 0; i < 9; i++) caja(224.8 + i * 0.75, -4.1, y + 2.95, 0.5, 0.05, 8, 0x4e382b);   // el sombrajo
    for (const [u, v] of [[224.5, -8], [224.5, -0.3], [230.8, -8], [230.8, -0.3]]) caja(u, v, y + 0.1, 0.16, 2.9, 0.16, MA);
    for (const v of [-8, -4.1, -0.3]) caja(227.7, v, y + 2.8, 6.8, 0.16, 0.12, MA);
    const t = new T.Mesh(new T.PlaneGeometry(4.2, 0.62), MAT(0xffffff, 0.7, 0, { map: canvasTex(768, 112, (c, w, h) => {
      c.fillStyle = '#2f7f9c';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#fbf8ee';
      c.font = '700 74px Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('CHIRINGUITO', w / 2, h * 0.55, w * 0.92);
    }) }));
    t.position.set(234.6, y + 3.3, -4.9);
    t.rotation.y = Math.PI;
    cerca(t, 234);
    caja(234.6, -4.8, y + 2.97, 4.3, 0.66, 0.08, 0x2f7f9c);
    const mesa = (u, v, h) => {
      palo(u, v, h, 0.03, 0.72, NG);
      palo(u, v, h + 0.72, 0.4, 0.04, 0xe9e2d2);
      for (const a of [0.6, 2.7, 4.8]) {
        palo(u + Math.cos(a) * 0.72, v + Math.sin(a) * 0.72, h, 0.17, 0.44, 0xb58c5a, 0.2);
        choca(u + Math.cos(a) * 0.72, v + Math.sin(a) * 0.72, 0.2);
      }
      choca(u, v, 0.4);
    };
    for (const [u, v] of [[226.3, -6.2], [226.3, -2.2], [229, -4.3], [233, -6.7], [236.2, -6.7]]) mesa(u, v, y + 0.13);
    for (let u = 231.6; u < 238; u += 0.8) for (const v of [-4.4, -3, -1.4]) choca(u, v, 0.5);
    for (const [u, v] of SOMB) {
      const h = suelo(u, v);
      palo(u, v, h, 0.05, 2.35, 0x8a6a48);
      for (const [r, a, k] of [[1.45, 0.5, 0], [1.05, 0.45, 0.28], [0.6, 0.42, 0.55]]) pieza(u, new T.ConeGeometry(r, a, 18, 1), [0xc69a5c, 0xd0a76a,
          0xbb8d50][k * 4 | 0], [u, h + 2.3 + k, v], [0, u, 0]);
      choca(u, v, 0.12);
    }
    for (const [u, v] of SOMB.filter((_, i) => i % 2 === 0)) mesa(u + 1, v + 0.9, suelo(u + 1, v + 0.9));
  }

  // =====================================================================================
  //  LOS COLUMPIOS, LAS BARRAS Y EL VÓLEY
  // =====================================================================================
  function juegos() {
    const AC = 0xaab1b5, y = Y0;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) tubo([339.8 + a * 1.7, y, -4 + b * 1.7], [339.8 + a * 0.9, y + 5.2, -4 + b * 0.9], 0.09,
        AC);   // la torre del tobogán
    caja(339.8, -4, y + 3.1, 2.3, 0.1, 2.3, 0x8f979b);
    for (const [u, v, l, w] of [[339.8, -5.1, 2.1, 0.05], [339.8, -2.9, 2.1, 0.05], [340.9, -4, 0.05, 2.1]]) caja(u, v, y + 3.2, l, 1.5, w, 0x9fc0cf);
    for (let i = 0; i < 9; i++) tubo([341.4 - i * 0.09, y + 0.3 + i * 0.34, -4.7], [341.4 - i * 0.09, y + 0.3 + i * 0.34, -3.3], 0.03, 0x3a5f9a);
    const T0 = [[338.8, 3.7], [337.6, 3.45], [336.4, 2.7], [335.3, 1.8], [334.2, 1.0], [333, 0.62], [332, 0.55]];
    for (let i = 1; i < T0.length; i++) {   // el tubo
      tubo([T0[i - 1][0], y + T0[i - 1][1], -4], [T0[i][0], y + T0[i][1], -4], 0.46, i % 2 ? 0xb9c0c4 : 0xaeb6ba);
      pieza(T0[i][0], new T.TorusGeometry(0.47, 0.035, 8, 22), 0x8f979b, [T0[i][0], y + T0[i][1], -4], [0, Math.PI / 2, 0]);
    }
    pieza(331.9, new T.CircleGeometry(0.42, 22), 0x23272a, [331.7, y + 0.55, -4], [0, -Math.PI / 2, 0]);
    for (const [u, r] of [[339.8, 1.6], [336.8, 0.6], [335.2, 0.6], [333.6, 0.6], [332.3, 0.6]]) choca(u, -4, r);
    palo(327, -3.7, y, 0.06, 1.1, AC);   // el tiovivo
    palo(327, -3.7, y + 0.12, 1.1, 0.08, 0x3f7fb0);
    pieza(327, new T.TorusGeometry(0.75, 0.03, 8, 24), 0xe2b81f, [327, y + 0.95, -3.7], [Math.PI / 2, 0, 0]);
    choca(327, -3.7, 1.15);
    for (const u of [315.8, 298.5]) {   // los columpios
      for (const s of [-1.7, 1.7]) for (const q of [-0.9, 0.9]) tubo([u + s, y, -4.2 + q], [u + s, y + 2.6, -4.2], 0.05, AC);
      tubo([u - 1.8, y + 2.6, -4.2], [u + 1.8, y + 2.6, -4.2], 0.055, 0xd9542b);
      for (const s of [-0.75, 0.75]) {
        for (const q of [-0.22, 0.22]) tubo([u + s + q, y + 0.5, -4.2], [u + s + q, y + 2.6, -4.2], 0.012, 0x6f777c);
        caja(u + s, -4.2, y + 0.47, 0.5, 0.05, 0.22, NG);
      }
      for (const s of [-1.7, 1.7]) choca(u + s, -4.2, 0.5);
    }
    pieza(306.5, new T.SphereGeometry(0.45, 16, 10, 0, TAU, 0, Math.PI / 2), 0xc4553a, [306.5, y, -4.4]);
    // las barras de calistenia, en la arena (las redes de vóley, en voley.js)
    const s0 = (u, v) => groundH(...at(u, v));
    for (const [u, h] of [[116, 2.5], [118.2, 2.2], [120.4, 1.5]]) {
      const g = s0(u, -16);
      for (const s of [-1, 1]) {
        palo(u, -16 + s * 1.1, g - 0.2, 0.05, h + 0.2, 0x2f7f9c);
        choca(u, -16 + s * 1.1, 0.12);
      }
      tubo([u, g + h, -17.1], [u, g + h, -14.9], 0.028, 0xd6d9db);
    }
    // las olas de hormigón: cada una, un perfil con su cresta
    for (const u of [374.4, 379.4, 384.4, 389.4, 394.4]) {
      const s = new T.Shape();
      s.moveTo(-2.2, 0);
      s.bezierCurveTo(-1.7, 1.05, -0.8, 1.0, 0.1, 0.5);
      s.bezierCurveTo(0.9, 0.1, 1.5, 0.18, 2.3, 0.42);
      s.lineTo(2.3, 0);
      s.closePath();
      const g = new T.ExtrudeGeometry(s, { depth: 1.1, bevelEnabled: false, curveSegments: 14 });
      g.translate(0, 0, -0.55);
      pieza(u, g, 0xd3cfc5, [u, y, -5.2], [0, -Math.PI / 2, 0]);
      for (const v of [-6.8, -6, -5.2]) choca(u, v, 0.55, y + 0.9);
      const P = s.getPoints(14).slice(0, 29).filter(p => p.y > 0.02 || p.x < 0);   // se desliza por el lomo, de punta a punta
      rail('ola', P.map(p => [u, -5.2 + p.x, y + p.y + 0.01]));
    }
  }

  // =====================================================================================
  //  LA TOLVA ROJA y su cinta, que sube hacia el mar
  // =====================================================================================
  function tolva() {
    const RO = 0xd9401c, RO2 = 0xb93314, u = 421.3, v = -2.9, y = Y0, g = new T.CylinderGeometry(4.1, 1.0, 2.3, 4, 1, true);
    g.rotateY(Math.PI / 4);
    pieza(u, g, RO, [u, y + 4.6, v]);
    const h = g.clone(), ix = h.index.array;   // por dentro
    for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
    pieza(u, h, 0x8d2a12, [u, y + 4.62, v], [0, 0, 0], [0.985, 1, 0.985]);
    for (const [a, b, l, w] of [[0, -2.9, 5.95, 0.16], [0, 2.9, 5.95, 0.16], [-2.9, 0, 0.16, 5.95], [2.9, 0, 0.16, 5.95]]) caja(u + a, v + b, y + 5.66,
        l, 0.18, w, RO2);
    for (const a of [-2, 2]) for (const b of [-2, 2]) {
      caja(u + a, v + b, y, 0.24, 4.4, 0.24, RO);
      caja(u + a, v + b, y, 0.5, 0.06, 0.5, RO2);
      choca(u + a, v + b, 0.3);
    }
    for (const q of [1.9, 3.7]) for (const s of [-2, 2]) {
      caja(u, v + s, y + q, 4, 0.16, 0.14, RO2);
      caja(u + s, v, y + q, 0.14, 0.16, 4, RO2);
    }
    for (const s of [-2, 2]) {
      tubo([u - 2, y + 0.1, v + s], [u + 2, y + 1.9, v + s], 0.05, RO);
      tubo([u + s, y + 0.1, v - 2], [u + s, y + 1.9, v + 2], 0.05, RO);
    }
    const A = [y + 1.0, -1.6], B = [y + 5.6, -15.4], p = k => [mix(A[0], B[0], k), mix(A[1], B[1], k)];   // la cinta: dos vigas en celosía
    for (const s of [-0.62, 0.62]) for (const d of [0, 0.55]) tubo([u + s, A[0] + d, A[1]], [u + s, B[0] + d, B[1]], 0.06, RO);
    for (let i = 0; i < 16; i++) {
      const [a, b] = p(i / 16), [c, d] = p((i + 1) / 16);
      for (const s of [-0.62, 0.62]) tubo([u + s, a + (i % 2 ? 0.55 : 0), b], [u + s, c + (i % 2 ? 0 : 0.55), d], 0.03, RO2);
      tubo([u - 0.6, a + 0.5, b], [u + 0.6, a + 0.5, b], 0.07, 0x3a3d40);
    }
    pieza(u, new T.BoxGeometry(1.05, 0.05, 14.5), 0x1b1c1e, [u, (A[0] + B[0]) / 2 + 0.6, (A[1] + B[1]) / 2], [Math.atan2(B[0] - A[0], A[1] - B[1]), 0, 0]);
    for (const [k, w] of [[0.5, 1], [0.78, 1.1]]) for (const s of [-w, w]) tubo([u + s, 1.2, p(k)[1]], [u + s * 0.6, p(k)[0], p(k)[1]], 0.08, RO);
    pieza(u, new T.CylinderGeometry(0.34, 0.34, 1.3, 16), RO2, [u, B[0] + 0.3, B[1]], [0, 0, Math.PI / 2]);
    choca(u, v - 2.6, 0.9);
    choca(u, v - 4.2, 0.9);
  }

  function pon() {
    world.add(G);
    suelos();
    entrada();
    mobiliario();
    pergolas();
    chiringuito();
    juegos();
    tolva();
    const m = MAT(0xffffff, 0.75, 0.05, { vertexColors: true, side: T.DoubleSide });
    for (const [k, l] of TROZ) {
      const o = new T.Mesh(mergeParts(l), m);
      o.castShadow = !IS_MOBILE;
      o.receiveShadow = true;
      cerca(o, k * 90 + 45, IS_MOBILE ? 330 : 700);
    }
    TROZ.clear();
  }
  function rocas() {   // las piedras que arriman la escollera al muro del paseo
    const L = [];
    let s = 7;
    const r = (a, b) => a + (b - a) * ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let u = 206; u < 594; u += IS_MOBILE ? 0.8 : 0.42) {
      if (u > 224 && u < 238) continue;
      const v = r(-13.5, -8.8), k = r(0.7, 1.5), [x, z] = at(u, v);
      L.push({ x, z, y: 1.1 + (-8.5 - v) * 0.2 + r(-0.35, 0.2), rx: r(0, 6), ry: r(0, 6), rz: r(0, 6), sx: k * r(0.8, 1.3), sy: k, sz: k * r(0.8, 1.2),
          c: r(0, 3.99) | 0 });
    }
    return L;
  }
  const grada = (x, z) => {   // ¿está en un tramo de escalones?
    const [u, v] = de(x, z);
    return v > -4.2 && v < 3.3 && GRADAS.some(g => u > g && u < g + 1.4);
  };
  return { pon, rocas, dentro, alto, at, de, PALMAS, GIRO, GRADAS, PASAM, RAILES, grada, zona: (x, z) => { const [u, v] = de(x, z); return u > 0 && u < 610 && v > -8 && v < 15; } };
})();
