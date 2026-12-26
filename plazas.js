'use strict';
// =====================================================================================
//  LA AVENIDA DEL PUERTO, de las fincas del complejo al parque: los bares de los bajos con sus terrazas, la rotonda de las flores, el restaurante rojo,
//  la plaza de las velas con sus juegos, los quioscos del paseo, el restaurante de las carpas y las calles de alrededor del complejo. Ningún local lleva nombre.
//
//  Va antes de avenida.js, que le pide los colores de las fincas (tinta) y llama a pon(). aparcamiento.js pinta CALLES y RAYAS,
//  Cada fachada es un marco e = { o, t, n }: u va a lo largo, de izquierda a derecha según se mira, y o es lo que se separa de la pared, en metros.
// =====================================================================================
const PLAZAS = (() => {
  const marco = (a, b) => {   // de a (la izquierda, vista desde la calle) a b
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    return { o: a, t, n: [-t[1], t[0]], L };
  };
  const sitio = (e, u, o) => [e.o[0] + e.t[0] * u + e.n[0] * o, e.o[1] + e.t[1] * u + e.n[1] * o];
  const en = (P, x, z) => {
    let d = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [a, b] = P[i], [c, e] = P[j];
      if ((b > z) !== (e > z) && x < (c - a) * (z - b) / (e - b) + a) d = !d;
    }
    return d;
  };
  const RND = (() => { let q = 9173; return () => (q = q * 16807 % 2147483647) / 2147483647; })(), RAYAS = [];

  // =====================================================================================
  //  LOS COLORES DE LAS FINCAS: [ids, pared, barandillas, toldos, cuántos echados de cada siete]
  // =====================================================================================
  const ARE = [0.74, 0.6, 0.43], TEJ = [0.69, 0.22, 0.17], BLA = [0.95, 0.95, 0.93], VER = [0.12, 0.43, 0.29], AZU = [0.52, 0.62, 0.74], LAD = [0.6, 0.36, 0.23], GRI = [0.36, 0.37, 0.39], CRE = [0.9, 0.84, 0.7];
  const TINTA = [[[444, 446, 451, 452], 'ocre', ARE, [CRE, ARE], 1], [[434, 435, 436, 437, 438, 439, 432], 'crema', ARE, [CRE, BLA], 1], [[411, 412, 413, 414, 415], 'gris', [0.83, 0.81, 0.77], [CRE, CRE], 0],
    [[242, 243], 'ladrillo', LAD, [CRE, VER], 2], [[374, 376, 377], 'ocre', LAD, [CRE, LAD], 2], [[375, 371, 372], 'ocre', LAD, [VER, CRE], 2], [[308, 309, 321, 322, 316], 'blanco', TEJ, [VER, VER], 5],
    [[307, 315, 320, 325, 328], 'ladrillo', BLA, [VER, VER], 3], [[284, 285], 'gris', AZU, [BLA, AZU], 1], [[277, 278, 280, 281], 'ocre', GRI, [CRE, BLA], 2], [[266, 268, 269, 270, 263, 267], 'salmon', LAD, [CRE, VER], 3], [[37, 38, 39], 'kios']];
  const tinta = FIN => { for (const [ids, kind, rail, aw, ad] of TINTA) for (const i of ids) FIN[i] = rail ? { kind, rail, aw, ad } : { kind }; };

  // ---- lo que los datos daban por un edificio en la plaza de las velas es su suelo de colores
  const FALSO = 36, U36 = [[896.1, 269.4], [903, 272], [892.5, 301.3], [921.6, 307.4], [927.8, 277], [935.1, 278.4], [927.1, 316.2], [882.3, 306.3]];
  for (let j = Math.floor((264 - TERR.z0) / 2); j < (322 - TERR.z0) / 2; j++) for (let i = Math.floor((878 - TERR.x0) / 2); i < (940 - TERR.x0) / 2; i++) {
    const k = j * TERR.CX + i, x = TERR.x0 + i * 2 + 1, z = TERR.z0 + j * 2 + 1;
    if (TERR.C[k] === G_.BUILD && [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => en(U36, x + a, z + b))) TERR.C[k] = G_.TOWN;
  }

  // =====================================================================================
  //  LAS CALLES DE ALREDEDOR DEL COMPLEJO, con sus coches en batería
  // =====================================================================================
  const eje = (a, b) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    return { L, t, h: Math.atan2(t[1], t[0]), W: (s, d) => [a[0] + t[0] * s + t[1] * d, a[1] + t[1] * s - t[0] * d] };   // d: hacia +x
  };
  const OE = eje([474.6, 220], [454.4, 286]), ES = eje([546.4, 238.5], [529.8, 303]), SU = eje([449, 281.5], [531, 309.5]);
  const CALLES = [[OE.W(-7, -4), OE.W(-7, 4), OE.W(1, 7.4), OE.W(67, 7.4), OE.W(67, -7.6), OE.W(1, -7.6)], [ES.W(-7, -4), ES.W(-7, 4), ES.W(3, 6.6), ES.W(66, 6.6), ES.W(66, -7.4), ES.W(1, -7.4)],
    [SU.W(0, -4), SU.W(86, -4), SU.W(86, 4), SU.W(0, 4)]];
  for (const P of CALLES) {
    const xs = P.map(p => p[0]), zs = P.map(p => p[1]);
    for (let x = Math.floor(Math.min(...xs)) + 0.5; x < Math.max(...xs); x++) for (let z = Math.floor(Math.min(...zs)) + 0.5; z < Math.max(...zs); z++) {
      const c = groundC(x, z);
      if (en(P, x, z) && c !== G_.BUILD && URB.cls(x, z) !== 3 && URB.cls(x, z) !== 6) URB.inCell(x, z, 1);
    }
  }
  const coche = (E, s, d, giro, max) => {   // una plaza y, si toca, su coche
    const [x, z] = E.W(s, d), h = E.h + giro, c = Math.cos(h), q = Math.sin(h), cabe = [[-2.2, 0], [2.2, 0], [0, 0]].every(([a]) => groundC(x + c * a, z + q * a) !== G_.BUILD && URB.cls(x + c * a, z + q * a) !== 3);
    if (!cabe) return;
    for (const k of [-1.25, 1.25]) RAYAS.push([[x - q * k - c * 2.2, z + c * k - q * 2.2], [x - q * k + c * 2.2, z + c * k + q * 2.2]]);
    if (RND() < max) APARCA.AUTOS.push({ k: RND() < 0.5 ? 0 : RND() < 0.6 ? 1 : 2, c: RND() * 12 | 0, x, z, h: h + (RND() < 0.3 ? Math.PI : 0), l: 2.1, w: 0.88, n: 1 });
  };
  const LL = IS_MOBILE ? 0.3 : 0.72;
  for (let s = 6; s < 58; s += 2.6) {
    coche(OE, s, -5, Math.PI / 2, LL);
    coche(OE, s, 4.9, Math.PI / 2 + 0.35, LL);
    if (s < 55) coche(ES, s, -5, Math.PI / 2 - 0.35, LL);
    if (s > 8) coche(ES, s, 4.6, Math.PI / 2, LL);
  }

  // =====================================================================================
  //  EL TALLER: cajas, palos, mesas y toldos, juntados por sitios para que solo se pinte lo que se tiene cerca
  // =====================================================================================
  const y0 = (x, z) => Math.max(0.4, gH0(x, z)), OSC = 0x18212a, ZON = [];
  const PIEL = [0xc98f68, 0xd6a27c, 0xb67a54, 0xdcae8a], PELO = [0x2a1c14, 0x6a4526, 0x18120e, 0x9a7440, 0x8d8a86], ROPA = [0xf2efe6, 0x33507a, 0xb8433a, 0x4f7a5a, 0xd9b45a, 0x23272c, 0x8fb3c9, 0xc98aa0], BAJO = [0x2f3d55, 0x8a7a5e, 0x23272c, 0x5c6b78];
  const uno = L => L[RND() * L.length | 0];
  function sienta(M, x, y, z, ry) {   // alguien vestido, sentado a la mesa
    const p = uno(PIEL), o = uno(PELO), r = uno(ROPA), b = uno(BAJO), n = IS_MOBILE ? 5 : 8, cap = (q, l) => new T.CapsuleGeometry(q, l, 2, n), bola = q => new T.SphereGeometry(q, n + 2, n - 1), come = RND() < 0.5 ? 0.25 : 0;
    const pon = (g, c, [a, h, d], [rx, rz] = [0, 0], s) => {
      if (s) g.scale(...s);
      g.rotateX(rx).rotateZ(rz).translate(a, h, d).rotateY(ry).translate(x, y, z);
      M.push([g, c]);
    };
    for (const s of [-0.1, 0.1]) {
      pon(cap(0.08, 0.32), b, [s, 0.14, 0.2], [1.5, 0]);
      pon(cap(0.055, 0.34), b, [s, -0.12, 0.42], [0.1, 0]);
      pon(cap(0.05, 0.1), 0x2a2522, [s, -0.35, 0.47], [1.57, 0]);
      pon(cap(0.055, 0.2), r, [s * 2.25, 0.5, 0.03], [-0.45, s * 1.2]);
      pon(cap(0.04, 0.22), p, [s * 2.1, 0.4 + (s > 0 ? come : 0), 0.24], [1.45 - (s > 0 ? come * 3 : 0), 0]);
    }
    pon(cap(0.15, 0.3), r, [0, 0.4, -0.03], [0.08, 0], [1.1, 1, 0.75]);
    pon(cap(0.05, 0.07), p, [0, 0.7, 0]);
    pon(bola(0.105), p, [0, 0.85, 0.02], [0, 0], [0.9, 1.12, 1]);
    pon(bola(0.115), o, [0, 0.885, -0.012], [0, 0], [0.95, 0.98, 1]);
    if (RND() < 0.45) pon(cap(0.075, 0.16), o, [0, 0.76, -0.08]);
  }
  function zona(x, z, r = IS_MOBILE ? 190 : 330) {
    const M = [];
    ZON.push({ M, x, z, r });
    const caja = (e, u, o, y, l, h, d, c, r_ = [0, 0]) => {   // centrada en u y en o; y es el pie
      const [a, b] = sitio(e, u, o);
      M.push([new T.BoxGeometry(l, h, d), c, [a, y + h / 2, b], [r_[0], -Math.atan2(e.t[1], e.t[0]), r_[1]]]);
    };
    const palo = (e, u, o, y, r_, h, c, r2 = r_, n = 8) => {
      const [a, b] = sitio(e, u, o);
      M.push([new T.CylinderGeometry(r_, r2, h, n), c, [a, y + h / 2, b]]);
    };
    const mesa = (e, u, o, y, c, s, sent = 0.3) => {   // una mesa, sus sillas y, a ratos, gente sentada
      caja(e, u, o, y + 0.72, 0.74, 0.04, 0.74, c);
      palo(e, u, o, y, 0.035, 0.72, 0x3a3c3f, 0.035, 6);
      for (const [a, b] of [[-0.7, 0], [0.7, 0], [0, -0.7], [0, 0.7]]) {
        caja(e, u + a, o + b, y + 0.42, 0.42, 0.05, 0.42, s);
        caja(e, u + a * 1.29, o + b * 1.29, y + 0.46, a ? 0.045 : 0.42, 0.42, a ? 0.42 : 0.045, s);
        if (!IS_MOBILE) for (const i of [-0.18, 0.18]) for (const j of [-0.18, 0.18]) caja(e, u + a + i, o + b + j, y, 0.03, 0.42, 0.03, s);
        if (RND() < sent * (IS_MOBILE ? 0.4 : 1)) {
          const p = sitio(e, u + a, o + b), q = sitio(e, u, o);
          sienta(M, p[0], y + 0.4, p[1], Math.atan2(q[0] - p[0], q[1] - p[1]));
        }
      }
      OBST.push([...sitio(e, u, o), 0.95]);
    };
    const sombrilla = (e, u, o, y, c, r_ = 1.55, alto = 2.35) => {
      const [a, b] = sitio(e, u, o);
      palo(e, u, o, y, 0.03, alto + 0.45, 0x6b5136, 0.03, 6);
      palo(e, u, o, y, 0.24, 0.09, 0x55585c, 0.26, 10);
      M.push([new T.ConeGeometry(r_, 0.55, 8), c, [a, y + alto + 0.3, b], [0, 0.39 - Math.atan2(e.t[1], e.t[0]), 0]]);
      M.push([new T.CylinderGeometry(r_ * 0.995, r_, 0.17, 8, 1, true), c, [a, y + alto - 0.05, b], [0, 0.39 - Math.atan2(e.t[1], e.t[0]), 0]]);
    };
    const carpa = (e, u0, u1, o0, o1, y, H, techo, viga, poste, cada) => {   // un techo plano con su marco
      const l = u1 - u0, u = (u0 + u1) / 2, d = o1 - o0, o = (o0 + o1) / 2, n = Math.max(1, Math.round(l / cada));
      caja(e, u, o, y + H + 0.14, l + 0.24, 0.07, d + 0.3, techo);
      for (const p of [o0, o1]) caja(e, u, p, y + H, l + 0.1, 0.16, 0.1, viga);
      for (const p of [u0, u1]) caja(e, p, o, y + H, 0.1, 0.16, d, viga);
      for (let i = 0; i <= n; i++) for (const p of [o0, o1]) {
        caja(e, u0 + l * i / n, p, y, 0.1, H, 0.1, poste);
        OBST.push([...sitio(e, u0 + l * i / n, p), 0.12]);
      }
    };
    const vela = (e, u, o, y, l, d, H, pico) => {   // una carpa blanca de una punta, tensada
      const G = new T.ConeGeometry(Math.SQRT1_2, pico, 4, 5, true), p = G.attributes.position, [a, b] = sitio(e, u, o);
      G.rotateY(Math.PI / 4);
      for (let i = 0; i < p.count; i++) {   // la tela cae más deprisa junto al mástil
        const k = 0.5 - p.getY(i) / pico, q = k > 0.001 ? Math.pow(k, 1.35) / k : 0;
        p.setX(i, p.getX(i) * q * l);
        p.setZ(i, p.getZ(i) * q * d);
      }
      G.computeVertexNormals();
      M.push([G, 0xf6f5f0, [a, y + H + pico / 2, b], [0, -Math.atan2(e.t[1], e.t[0]), 0]]);
      palo(e, u, o, y, 0.05, H + pico, 0xe4e4e0);
      for (const i of [-1, 1]) for (const j of [-1, 1]) palo(e, u + i * l * 0.49, o + j * d * 0.49, y, 0.045, H, 0xe4e4e0);
      OBST.push([a, b, 0.2]);
    };
    return { M, caja, palo, mesa, sombrilla, carpa, vela };
  }
  const cierra = (e, a, b, o) => {   // por ahí no se pasa
    for (let u = a; u <= b; u += 0.4) {
      const [x, z] = sitio(e, u, o), c = URB.cls(x, z);
      if (c !== 1 && c !== 6) URB.inCell(x, z, 3);
    }
  };
  const borde = (e, a, b) => {   // hasta dónde llega la acera libre, sin coches ni calzada
    let m = 12;
    for (let u = a; u <= b; u += 0.5) for (let o = 2.5; o < m; o += 0.25) {
      const c = URB.cls(...sitio(e, u, o));
      if (c === 1 || c === 6) m = o;
    }
    return m - 0.2;
  };
  const letrero = (e, u, y, w, h, txt, fondo, tinta_, o = 0.2) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), MAT(0xffffff, 0.6, 0, { map: canvasTex(512, Math.max(40, Math.round(512 * h / w)), (c, W, H) => {
      c.fillStyle = fondo;
      c.fillRect(0, 0, W, H);
      c.fillStyle = tinta_;
      c.font = `700 ${H * 0.6 | 0}px Georgia, serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(txt, W / 2, H * 0.53, W * 0.9);
    }) })), [x, z] = sitio(e, u, o);
    m.position.set(x, y + h / 2, z);
    m.rotation.y = Math.atan2(e.n[0], e.n[1]);
    m.visible = false;
    world.add(m);
    URB.near.push([m, x, z, IS_MOBILE ? 170 : 240]);
  };

  // =====================================================================================
  //  LOS BARES: [fachada, de u, a u, rótulo, colores (pared, zócalo, marco, cartel, letra), terraza]
  // =====================================================================================
  const A1 = marco([635.1, 263.1], [621.4, 259.5]), A2 = marco([669, 270.3], [647.3, 264.1]), A3 = marco([770.6, 305.8], [759.8, 301.7]), A4 = marco([799.9, 316.6], [779.2, 308.4]), A5 = marco([828.5, 327.3], [809.1, 319.9]);
  const A6 = marco([855.7, 337.7], [839.9, 331.4]), A7 = marco([887.75, 349.35], [866.55, 342.65]), A8 = marco([908.5, 358.1], [893.4, 352.8]), A9 = marco([951.4, 374.9], [919.9, 362.1]), A10 = marco([1004.9, 396.6], [989.9, 390.8]), A11 = marco([1037.5, 410.1], [1023, 404.2]);
  const BARES = [
    [A1, 1, 13, 'BAR · CAFETERÍA', [0xe6d3b0, 0x8a7a63, 0x24272a, '#1f2226', '#f3efe4'], 'negra'], [A2, 0.6, 10.4, 'HELADERÍA', [0xf3f1ea, 0xc9d6da, 0x4f8fa8, '#e8f2f4', '#2f7f9c'], 'blanca'],
    [A2, 11.4, 22, 'RESTAURANTE', [0xe9dcc2, 0x7a5a42, 0x4a3324, '#4a3324', '#efe0bd'], 'sombrillas'], [A3, 0.6, 11, 'TAPAS', [0xf1eee6, 0xa8553a, 0x6b3a1e, '#a33b2a', '#fbf2dc'], 'blanca'],
    [A4, 0.8, 10.6, 'CAFETERÍA', [0xe9e2d2, 0x5c6a5e, 0x33443a, '#33443a', '#f2ecd9'], 'negra'], [A4, 11.6, 21.6, 'ARROCERÍA', [0xf0e7d3, 0xb07a58, 0x7a4b2c, '#d9a441', '#3a2415'], 'blanca'],
    [A5, 0.5, 10, 'BAR', [0x2b2624, 0x17181a, 0x8a5a2e, '#17181a', '#e8c778'], 'madera'], [A5, 10.6, 20.4, 'RESTAURANTE', [0x3a2620, 0x17181a, 0x8a5a2e, '#5d1f20', '#f3e2bd'], 'madera'],
    [A6, 0.6, 8, 'PIZZERÍA', [0xefe2c2, 0xa8553a, 0x2f6b45, '#2f6b45', '#fbf6e8'], 'sombrillas'], [A6, 9, 16.4, 'BAR', [0xeceae4, 0x7f8c93, 0x33404a, '#33404a', '#f4f3ee'], 'paneles'],
    [A7, 0.8, 10.6, 'CERVECERÍA', [0xe5e1d8, 0x55606b, 0x2a3a52, '#2a3a52', '#f0d48a'], 'blanca'], [A7, 11.6, 21.4, 'BAR · CAFETERÍA', [0xf0eee8, 0x9aa4a8, 0x3f6f9a, '#3f6f9a', '#ffffff'], 'sombrillas'],
    [A8, 0.8, 8.6, 'TAPAS', [0xe0a63c, 0x6b4a2e, 0x4a3324, '#4a3324', '#f0c75a'], 'paneles'], [A9, 0.8, 11, 'RESTAURANTE', [0xe8d9ba, 0x7a4a38, 0x4a2c22, '#7a2b24', '#f6e6c2'], 'negra'],
    [A9, 12, 22.4, 'BAR', [0xf0c24a, 0x55585c, 0x2b2e31, '#2b2e31', '#f0c24a'], 'paneles'], [A9, 23.4, 33, 'HELADERÍA', [0xf6f1ea, 0xe7b7bf, 0xc05a78, '#fbeef0', '#b8446a'], 'sombrillas'],
    [A10, 0.7, 15.2, 'BAR · CAFETERÍA', [0xe5dcc8, 0x7f6a55, 0x4a3324, '#4a3324', '#f1e6cc'], 'blanca'], [A11, 0.6, 14.8, 'RESTAURANTE', [0xdfe6e0, 0x3f5a50, 0x24382f, '#24382f', '#e9e2c4'], 'sombrillas'],
  ];
  const BAJA = [A1, A2];   // fincas de pocas plantas, con el bajo más bajo
  function local(Z, e, a, b, txt, [pared, zoc, mar, fondo, letra], y) {   // el bajo, por delante de la pintura
    const l = b - a, u = (a + b) / 2, n = Math.max(3, Math.round(l / 2.5)), w = l / n, p = n >> 1;
    Z.caja(e, u, 0.02, y - 0.2, l, BAJA.includes(e) ? 3.95 : 4.62, 0.1, pared);
    Z.caja(e, u, 0.05, y - 0.2, l, 0.85, 0.12, zoc);
    Z.caja(e, u, 0.09, y + 2.9, l, 0.74, 0.16, mar);
    letrero(e, u, y + 2.96, Math.min(l * 0.7, 5.4), 0.6, txt, fondo, letra);
    for (let i = 0; i < n; i++) {
      const c = a + w * (i + 0.5);
      if (i === p) {   // la puerta, abierta de par en par
        Z.caja(e, c, 0.07, y, 1.9, 2.75, 0.1, mar);
        for (const d of [-0.44, 0.44]) Z.caja(e, c + d, 0.11, y + 0.1, 0.76, 2.5, 0.08, OSC);
      } else {
        Z.caja(e, c, 0.07, y + 0.72, w - 0.35, 1.98, 0.1, mar);
        Z.caja(e, c, 0.11, y + 0.82, w - 0.52, 1.78, 0.08, OSC);
        if (!IS_MOBILE) Z.caja(e, c, 0.13, y + 0.82, 0.05, 1.78, 0.08, mar);
      }
    }
  }
  function terraza(Z, e, a, b, tipo, y) {
    const o1 = Math.min(borde(e, a, b), 8), o0 = Math.max(1.9, o1 - (tipo === 'sombrillas' || tipo === 'madera' ? 4.3 : 3.4)), l = b - a, u = (a + b) / 2, d = o1 - o0, o = (o0 + o1) / 2;
    if (d < 1.6) return;
    const col = { negra: [0x33363a, 0x1c1d20], blanca: [0xe9e5dc, 0xb9bec1], sombrillas: [0xb98a5a, 0x5b6a4c], madera: [0x3a2d25, 0x17181a], paneles: [0xf0efea, 0xf4f4f0] }[tipo], n = Math.round(l / 2.45), filas = d > 3.6 ? 2 : 1;
    if (tipo === 'negra' || tipo === 'blanca') {
      const N = tipo === 'negra' ? 0x1b1d20 : 0xf2f1ec;
      Z.carpa(e, a, b, o0, o1, y, 2.6, tipo === 'negra' ? 0x24272b : 0xf6f4ee, N, N, 3.2);
      Z.caja(e, u, o, y - 0.2, l + 0.1, 0.26, d + 0.1, 0x6f5a49);
      Z.caja(e, u, o1 + 0.03, y + 0.1, l, 0.92, 0.05, tipo === 'negra' ? 0xf0efe9 : 0xcfd8da);
      if (tipo === 'negra' && !IS_MOBILE) for (let i = 0; i < l / 0.2 - 1; i++) for (let j = 0; j < 4; j++) Z.caja(e, a + 0.2 + i * 0.2, o1 + 0.06, y + 0.22 + j * 0.2, 0.08, 0.08, 0.006, 0x8d9296);
      for (let q = a; q <= b + 0.05; q += l / Math.round(l / 1.9)) {
        Z.palo(e, q, o1 + 0.12, y, 0.055, 1.12, 0x1a1b1d);
        Z.palo(e, q, o1 + 0.12, y + 1.0, 0.06, 0.09, 0xe0a91c);
      }
    } else if (tipo === 'madera') {   // la valla de listones de punta, con postes negros
      for (let q = a + 0.1; q < b; q += 0.19) Z.caja(e, q, o1, y + 0.08, 0.1, 0.82 + 0.05 * (Math.round(q / 0.19) % 2), 0.025, 0xb8742f);
      for (const h of [0.28, 0.66]) Z.caja(e, u, o1 - 0.03, y + h, l, 0.07, 0.03, 0x9a5f26);
      for (let q = a; q <= b + 0.05; q += l / Math.round(l / 2)) Z.palo(e, q, o1 + 0.04, y, 0.05, 1.08, 0x17181a);
    } else if (tipo === 'paneles') {
      for (let q = a + 0.25; q < b; q += 0.55) Z.caja(e, q, o1, y, 0.3, 1.25, 0.05, Math.round(q / 0.55) % 2 ? 0x1d1f22 : 0xf0efea);
      for (const p of [a, b]) for (let q = o0 + 0.4; q < o1; q += 0.55) Z.caja(e, p, q, y, 0.05, 1.25, 0.3, 0x1d1f22);
    } else for (let q = a + 0.5; q < b; q += 2.3) {   // maceteros con plantas
      Z.caja(e, q, o1 - 0.05, y, 1.3, 0.5, 0.36, 0x7a4f35);
      for (const k of [-0.4, 0, 0.4]) Z.M.push([new T.IcosahedronGeometry(0.27, 0), k ? 0x4f7a3a : 0x5f8c42, (([x, z]) => [x, y + 0.66, z])(sitio(e, q + k, o1 - 0.05)), [q, k, 0]]);
    }
    for (let f = 0; f < filas; f++) for (let i = 0; i < n; i++) {
      const q = a + l * (i + 0.5) / n, p = filas > 1 ? o0 + d * (f ? 0.74 : 0.24) : o - 0.1;
      if ((i + f) % 5 !== 4) Z.mesa(e, q, p, y + (tipo === 'negra' || tipo === 'blanca' ? 0.06 : 0), ...col);
    }
    if (tipo !== 'negra' && tipo !== 'blanca') for (let i = 0; i < Math.round(l / 3.3); i++) Z.sombrilla(e, a + l * (i + 0.5) / Math.round(l / 3.3), o, y, tipo === 'paneles' ? 0xcfc8ba : 0xf6f4ee, 1.75);
    cierra(e, a, b, o1 - 0.2);
    // la pizarra del menú y, a veces, el camarero
    Z.caja(e, a + 0.5, Math.max(1.1, o0 - 0.5), y, 0.6, 1, 0.05, 0x23201d, [0.16, 0]);
  }

  // =====================================================================================
  //  LAS PLAZAS
  // =====================================================================================
  const pinta = (P, x0, z0, x1, z1, W, H, f, k) => {   // un suelo pintado a medida: el dibujo va en metros, con el mapa delante
    const map = canvasTex(W, H, c => {
      c.scale(W / (x1 - x0), H / (z1 - z0));
      c.translate(-x0, -z0);
      f(c);
    }, { repeat: true });
    map.repeat.set(1 / (x1 - x0), -1 / (z1 - z0));
    map.offset.set(-x0 / (x1 - x0), 1 + z0 / (z1 - z0));
    APARCA.suelo(P, MAT(0xffffff, 0.92, 0, { map, envMapIntensity: 0.4, polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -2 * k }), 3, 0.004 * k - 0.02, 1);
  };
  const pol = (c, P, col) => {
    c.fillStyle = col;
    c.beginPath();
    P.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z)));
    c.fill();
  };
  function losas(c, x0, z0, x1, z1, paso, col) {
    c.strokeStyle = col;
    c.lineWidth = 0.03;
    c.beginPath();
    for (let x = x0; x < x1; x += paso) {
      c.moveTo(x, z0);
      c.lineTo(x, z1);
    }
    for (let z = z0; z < z1; z += paso) {
      c.moveTo(x0, z);
      c.lineTo(x1, z);
    }
    c.stroke();
  }

  function rotonda() {   // piedra rosada y, dentro, una flor grande hecha con flores
    const X = 601, Z_ = 247.6, R0 = 8.7, map = canvasTex(1024, 1024, c => {
      c.translate(512, 512);
      c.scale(512 / R0, 512 / R0);
      const disco = (r, col) => {
        c.fillStyle = col;
        c.beginPath();
        c.arc(0, 0, r, 0, TAU);
        c.fill();
      };
      disco(R0 + 0.5, '#b9a08f');
      for (let i = 0; i < 2600; i++) {   // los cantos
        const a = Math.random() * TAU, r = 5.9 + Math.random() * 3;
        c.fillStyle = ['#c9b0a0', '#a88674', '#d8c8ba', '#93786a', '#bfa08e'][i % 5];
        c.beginPath();
        c.ellipse(Math.cos(a) * r, Math.sin(a) * r, 0.13 + Math.random() * 0.1, 0.09 + Math.random() * 0.06, a, 0, TAU);
        c.fill();
      }
      disco(6.1, '#e9e4d8');
      disco(5.9, '#4d7437');
      const mata = (x, z, r, cols, n) => {
        for (let i = 0; i < n; i++) {
          const a = Math.random() * TAU, q = Math.sqrt(Math.random()) * r;
          c.fillStyle = cols[Math.random() * cols.length | 0];
          c.beginPath();
          c.arc(x + Math.cos(a) * q, z + Math.sin(a) * q, 0.05 + Math.random() * 0.05, 0, TAU);
          c.fill();
        }
      };
      for (let k = 0; k < 8; k++) for (let i = 0; i < 9; i++) {   // ocho pétalos
        const a = k * TAU / 8, r = 1.5 + i * 0.43, w = 0.95 * Math.sin(Math.PI * (i + 1) / 10);
        mata(Math.cos(a) * r, Math.sin(a) * r, w, k % 2 ? ['#7a4fb0', '#9468c8', '#5f3a96'] : ['#d6336c', '#e85a8c', '#b8264f'], 130);
      }
      for (let i = 0; i < 1500; i++) {
        const a = Math.random() * TAU;
        c.fillStyle = i % 3 ? '#f3f0e6' : '#f2c84b';
        c.beginPath();
        c.arc(Math.cos(a) * (5.45 + Math.random() * 0.35), Math.sin(a) * (5.45 + Math.random() * 0.35), 0.06, 0, TAU);
        c.fill();
      }
      mata(0, 0, 1.1, ['#f2c84b', '#f0a93a', '#ffe08a'], 700);
    });
    const G = new T.CircleGeometry(R0, 48, 0, TAU), H = new T.RingGeometry(0.01, R0, 48, 8), p = H.attributes.position, y = gH0(X, Z_);
    G.dispose();
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.12 + 0.75 * (1 - (Math.hypot(p.getX(i), p.getY(i)) / R0) ** 2));   // abombada
    H.rotateX(-Math.PI / 2);
    H.computeVertexNormals();
    const m = new T.Mesh(H, MAT(0xffffff, 0.95, 0, { map, envMapIntensity: 0.4 }));
    m.position.set(X, y, Z_);
    m.receiveShadow = true;
    world.add(m);
    const Q = zona(X, Z_, 420), e = { o: [X, Z_], t: [1, 0], n: [0, 1] };
    for (let i = 0; i < 40; i++) {   // el bordillo
      const a = i / 40 * TAU, x = X + Math.cos(a) * R0, z = Z_ + Math.sin(a) * R0;
      Q.M.push([new T.BoxGeometry(1.36, 0.26, 0.3), i % 2 ? 0xe8e6e0 : 0xd0cdc5, [x, y + 0.12, z], [0, -a + Math.PI / 2, 0]]);
    }
    for (let i = 0; i < 7; i++) {   // unas matas con flor en el centro
      const a = i / 7 * TAU, r = i ? 0.8 : 0;
      Q.M.push([new T.IcosahedronGeometry(0.42, 1), i % 2 ? 0x5f8c42 : 0x4f7a3a, [X + Math.cos(a) * r, y + 1.05, Z_ + Math.sin(a) * r], [i, 0, i]]);
    }
    Q.palo(e, 0, 0, y + 0.8, 0.05, 0.1, 0x888888);
    OBST.push([X, Z_, 4.9]);
    for (let i = 0; i < 12; i++) OBST.push([X + Math.cos(i / 12 * TAU) * 5.6, Z_ + Math.sin(i / 12 * TAU) * 5.6, 3]);
  }

  function velas() {   // la plaza de las velas azules y blancas: baldosas, el suelo de colores y los juegos
    pinta([[887, 268.5], [938, 276.5], [929.5, 331], [903, 322], [879, 312]], 876, 264, 940, 332, 1024, 1088, c => {
      c.fillStyle = '#ded0bd';
      c.fillRect(870, 260, 80, 80);
      pol(c, U36, '#d2a79c');
      for (const P of [[[897, 283.5], [907, 285.5], [899.5, 299]], [[909, 286], [919, 288], [911, 298]], [[921, 280], [925, 290], [917, 300]]]) pol(c, P, '#d2a79c');
      for (const P of [[[902, 291], [907, 288.5], [909.5, 299], [904, 300]], [[888, 276], [893, 270], [896, 271], [890, 288]]]) pol(c, P, '#cfcac2');
      losas(c, 876, 264, 940, 332, 0.8, 'rgba(110,90,80,.22)');
      pol(c, [[884, 309.5], [900, 313], [898, 321], [882, 314]], '#7fa9c8');   // el caucho de los juegos
      pol(c, [[904, 317.5], [917, 320.5], [914.5, 327], [904, 323]], '#7fa9c8');
      for (const [x, z, r, q] of [[889, 312.5, 1.7, '#d98a6a'], [895, 315.5, 2.1, '#e3c46a'], [908, 321.5, 1.6, '#d98a6a'], [912.5, 323.5, 1.4, '#e3c46a']]) {
        c.fillStyle = q;
        c.beginPath();
        c.arc(x, z, r, 0, TAU);
        c.fill();
      }
      for (let i = 0; i < 9000; i++) {
        c.fillStyle = `rgba(${i % 2 ? '40,30,20' : '255,255,255'},${(Math.random() * 0.1).toFixed(3)})`;
        c.fillRect(876 + Math.random() * 64, 264 + Math.random() * 68, 0.12, 0.12);
      }
    }, 4);
    const Z = zona(908, 300), y = y0(908, 300);
    juegos(Z, 890.5, 313, 0.3, y);
    muelles(Z, 910, 322.4, y);
    for (const [x, z, a] of [[900, 278.5, 0.2], [912, 281, 0.2], [924, 283.4, 0.2], [898, 295, 1.8], [915, 311, 0.2], [902, 308.6, 0.2], [886, 300, 1.85]]) banco(Z, x, z, a, y);
    for (const [x, z] of [[893, 288], [906, 296], [918, 292]]) maceta(Z, x, z, y);
  }
  function juegos(Z, x, z, a, y) {   // dos torres con su puente y el tobogán
    const e = { o: [x, z], t: [Math.cos(a), Math.sin(a)], n: [-Math.sin(a), Math.cos(a)] };
    for (const u of [-2.2, 2.2]) {
      for (const p of [-0.65, 0.65]) for (const q of [-0.65, 0.65]) Z.palo(e, u + p, q, y, 0.06, 2.9, u < 0 ? 0xd8352a : 0x2f7fc0);
      Z.caja(e, u, 0, y + 1.25, 1.4, 0.08, 1.4, 0xf0b93a);
      Z.M.push([new T.ConeGeometry(1.3, 0.75, 4), u < 0 ? 0x2f7fc0 : 0xd8352a, (([p, q]) => [p, y + 3.2, q])(sitio(e, u, 0)), [0, Math.PI / 4 - a, 0]]);
      OBST.push([...sitio(e, u, 0), 1.05]);
    }
    Z.caja(e, 0, 0, y + 1.2, 3.1, 0.07, 0.8, 0xa8744a);
    for (const q of [-0.42, 0.42]) Z.caja(e, 0, q, y + 1.95, 3.1, 0.06, 0.06, 0x3fae6a);
    Z.caja(e, 4.05, 0, y + 0.62, 2.7, 0.06, 0.62, 0x3fae6a, [0, -0.47]);
    for (const h of [0.35, 0.7, 1.05]) Z.caja(e, -3, 0, y + h, 0.3, 0.06, 0.8, 0xa8744a);
  }
  function muelles(Z, x, z, y) {
    const e = { o: [x, z], t: [1, 0], n: [0, 1] };
    for (const [u, o, c] of [[-2, 0, 0xd8352a], [0.4, 1.2, 0x2f7fc0], [2.6, 0.6, 0xf0b93a]]) {
      Z.palo(e, u, o, y, 0.1, 0.45, 0x55585c);
      Z.caja(e, u, o, y + 0.42, 1, 0.4, 0.24, c);
      Z.caja(e, u + 0.45, o, y + 0.7, 0.24, 0.35, 0.2, c);
      OBST.push([x + u, z + o, 0.6]);
    }
  }
  function banco(Z, x, z, a, y) {
    const e = { o: [x, z], t: [Math.cos(a), Math.sin(a)], n: [-Math.sin(a), Math.cos(a)] };
    Z.caja(e, 0, 0, y + 0.42, 1.8, 0.07, 0.45, 0xa8744a);
    Z.caja(e, 0, -0.24, y + 0.62, 1.8, 0.32, 0.05, 0xa8744a);
    for (const q of [-0.7, 0.7]) Z.caja(e, q, 0, y, 0.07, 0.42, 0.4, 0x3a4045);
    OBST.push([x, z, 0.8]);
  }
  function maceta(Z, x, z, y) {
    Z.M.push([new T.CylinderGeometry(0.75, 0.55, 0.7, 12), 0xcfc7ba, [x, y + 0.35, z]], [new T.IcosahedronGeometry(0.75, 1), 0x4f7a3a, [x, y + 1.05, z], [x, 0, z]]);
    OBST.push([x, z, 0.85]);
  }

  function rojo() {   // el restaurante rojo: la terraza de dentro, las pérgolas hacia el mar y las sombrillas rojas
    const Z = zona(860, 295), y = y0(858, 300), e = marco([877.8, 283.6], [850.1, 273.3]), i = marco([866.5, 295.6], [845.5, 288.6]);
    Z.carpa(e, 1, 15, 0.6, 4.6, y, 2.7, 0x8f9a98, 0x6f777a, 0x8d9296, 3.5);
    Z.carpa(e, 17, 27, 0.6, 4.2, y, 2.7, 0x7fa08c, 0x6f777a, 0x8d9296, 3.4);
    for (let u = 2.6; u < 27; u += 2.7) if (Math.abs(u - 16) > 1) for (const o of [1.6, 3.5]) Z.mesa(e, u, o, y, 0xf4f4f0, 0xf4f4f0, 0.35);
    for (const [k, u] of [3, 6.6, 10.2, 13.8, 18, 21.6, 25.2].entries()) {
      Z.mesa(e, u, 6.7, y, 0xf4f4f0, 0xc02a26, 0.4);
      Z.sombrilla(e, u, 6.7, y, k % 3 === 1 ? 0xf6f4ee : 0xc02a26, 1.5);
    }
    pinta([[838, 285], [879, 296], [866, 315], [846, 306], [838, 304]], 834, 280, 882, 318, 512, 405, c => {
      c.fillStyle = '#cfc3b0';
      c.fillRect(830, 276, 60, 50);
      for (let x = 830; x < 890; x += 1.2) for (let z = 276; z < 322; z += 1.2) if ((Math.round(x / 1.2) + Math.round(z / 1.2)) % 2) {
        c.fillStyle = '#bcae9a';
        c.fillRect(x, z, 1.2, 1.2);
      }
    }, 3);
    for (const [u, o] of [[2, 3.4], [5.4, 3.6], [8.8, 3.4], [12.2, 3.6]]) {   // dentro del patio
      Z.mesa(i, u, -o, y, 0x3a2d25, 0x8a4a20, 0.3);
      Z.sombrilla(i, u, -o, y, 0xf6f4ee, 1.5);
    }
    // las banderas, el buzón de reciclaje y los contenedores de la avenida
    const p = marco([897, 262], [887, 260]);
    for (const [k, u] of [0, 2.6, 5.2, 7.8].entries()) {
      Z.palo(p, u, 0, y, 0.05, 8, 0xe8e8e4, 0.07);
      Z.caja(p, u + 0.62, 0, y + 6.9, 1.15, 0.8, 0.02, [0x2f6fc0, 0xf4f4f0, 0xd8352a, 0xf0b93a][k]);
      OBST.push([...sitio(p, u, 0), 0.2]);
    }
    const q = marco([870, 317.6], [850, 310.4]);
    for (const [u, c, t] of [[2, 0x3b4450, 0x2f3640], [4.2, 0x3b4450, 0x2f3640], [6.4, 0xd9b23a, 0xc79f2c], [8.6, 0x3b4450, 0x3f7a4a], [10.8, 0x2f6fae, 0x25598c]]) {
      const o = 0.6, h = y0(...sitio(q, u, o));
      Z.caja(q, u, o, h + 0.12, 1.7, 1.15, 1.05, c);
      Z.caja(q, u, o, h + 1.27, 1.78, 0.16, 1.12, t);
      OBST.push([...sitio(q, u, o), 0.9]);
    }
  }

  function quioscos() {   // los del paseo, con su tarima, su toldo blanco y sus mesas mirando al mar
    for (const [k, [a, b]] of [[[980.5, 276.4], [956.5, 271.6]], [[1040.2, 288.1], [1016.1, 283]], [[1145, 306.9], [1120.6, 302.1]], [[1175, 312.8], [1150.8, 307.9]]].entries()) {
      const e = marco(a, b), Z = zona(...sitio(e, 12, 3)), y = y0(...sitio(e, 12, 3));
      Z.caja(e, 12.2, 2.9, y - 0.2, 24.4, 0.3, 5.6, 0x8a6a4c);
      if (!IS_MOBILE) for (let i = 0; i < 18; i++) Z.caja(e, 12.2, 0.3 + i * 0.31, y + 0.1, 24.3, 0.006, 0.025, 0x5f4631);
      Z.carpa(e, 0.6, 11.6, 0.3, 5.2, y + 0.1, 2.6, 0xf7f5ef, 0xf2f1ec, 0xf2f1ec, 3.6);
      Z.carpa(e, 12.8, 23.8, 0.3, 5.2, y + 0.1, 2.6, 0xf7f5ef, 0xf2f1ec, 0xf2f1ec, 3.6);
      for (let u = 2; u < 23.5; u += 2.7) for (const o of [1.6, 3.9]) if (Math.abs(u - 12.2) > 0.9) Z.mesa(e, u, o, y + 0.1, k % 2 ? 0xe9e5dc : 0xb98a5a, k % 2 ? 0x2f6fae : 0xf4f4f0, 0.35);
      letrero(e, 12.2, y + 2.15, 3, 0.55, ['BAR', 'HELADOS', 'BAR', 'RESTAURANTE'][k], '#f7f5ef', '#8f3d33', 0.08);
    }
  }
  function carpas() {   // el restaurante del jardín, con sus carpas blancas
    const e = marco([1093, 330.4], [1063.5, 324.6]), Z = zona(1077, 335), y = y0(1077, 332), Q = [[3.6, -3], [11, -3], [18.4, -3], [25.8, -3], [3.6, -10], [11, -10], [18.4, -10], [25.8, -10], [12, -20.5], [19.6, -20.5]];
    pinta([[1096, 312], [1101, 338], [1095, 356], [1049, 348], [1049, 316]], 1046, 310, 1104, 358, 512, 424, c => {
      c.fillStyle = '#d6c8b0';
      c.fillRect(1040, 300, 70, 70);
      losas(c, 1040, 300, 1110, 370, 1, 'rgba(110,90,70,.3)');
      for (let i = 0; i < 6000; i++) {
        c.fillStyle = `rgba(${i % 2 ? '60,45,30' : '255,250,240'},.1)`;
        c.fillRect(1040 + Math.random() * 70, 300 + Math.random() * 70, 0.15, 0.15);
      }
    }, 3);
    for (const [u, o] of Q) {
      Z.vela(e, u, o, y, 7.2, 6.8, 2.6, 1.7);
      for (const p of [-1.8, 1.8]) for (const q of [-1.6, 1.6]) Z.mesa(e, u + p, o + q, y, 0xf4f1e8, 0x9a6a3c, 0.25);
    }
    for (const [x, z] of [[1099, 322], [1098, 342], [1053, 336], [1056, 346]]) maceta(Z, x, z, y);
  }

  function pon() {
    for (const [e, a, b, txt, col, tipo] of BARES) {
      const [x, z] = sitio(e, (a + b) / 2, 2), Z = zona(x, z), y = Math.max(y0(...sitio(e, a, 1.5)), y0(...sitio(e, b, 1.5))) + 0.06;
      local(Z, e, a, b, txt, col, y);
      terraza(Z, e, a, b, tipo, y);
    }
    rotonda();
    velas();
    rojo();
    quioscos();
    carpas();
    const m = MAT(0xffffff, 0.75, 0, { vertexColors: true, side: T.DoubleSide });
    for (const { M, x, z, r } of ZON) {
      if (!M.length) continue;
      const o = new T.Mesh(mergeParts(M), m);
      o.castShadow = !IS_MOBILE;
      o.receiveShadow = true;
      o.visible = false;
      world.add(o);
      URB.near.push([o, x, z, r]);
    }
  }
  return { FALSO, CALLES, RAYAS, tinta, pon };
})();
