'use strict';
// =====================================================================================
//  LOS PESQUEROS Y EL ASTILLERO DEL PUERTO, detrás de la dársena pequeña:
//    barcas de pesca amarradas, con sus redes, cajas y boyas en el muelle
//    megayates en seco sobre calzos, dos amarrados y el elevador, que sube y baja uno entre sus dos muelles
//  Se guía por fotos públicas del astillero; los barcos, los nombres y los colores son inventados. a lo largo del muelle, u; v > 0 es agua
// =====================================================================================
const ASTILLERO = (() => {
  const { rb, bar, cil } = COCHES, { casco, caja, pon, BAR } = MUELLE, Y = 2.2, AN = Math.atan2(0.345, 0.94), C = Math.cos(AN), S = Math.sin(AN), O = [2130, 62];
  const mundo = (u, v) => [O[0] + u * C + v * S, O[1] - u * S + v * C], g = new T.Group(), VC = MAT(0xffffff, 0.6, 0.05, { vertexColors: true });
  g.position.set(O[0], 0, O[1]);
  g.rotation.y = AN;
  world.add(g);
  const choca = (u, v, r) => OBST.push([...mundo(u, v), r]);
  const laca = MAT(0xffffff, 0.22, 0.12, { vertexColors: true, side: T.DoubleSide });

  // =====================================================================================
  //  LOS YATES
  // =====================================================================================
  function yate(L, B, c, pisos) {
    const G = new T.Group(), al = L * 0.085, W = 0xf4f4f1, V = 0x10181e, P = [], F = [[-L * 0.052, 0x14181c, 0.1], [-L * 0.03, 0x14181c, 0.72], [0.1, 0x14181c, 0.95], [0.11, c, 0.95], [al * 0.72, c, 1], [al * 0.73, W, 1], [al, W, 1.01]];
    const h = new T.Mesh(casco(L, B, al, c, 0, { F, abre: L * 0.07, pw: 1.35, arr: L * 0.028 }), laca);
    h.castShadow = h.receiveShadow = true;
    G.add(h);
    P.push(caja(L * 0.82, 0.12, B * 0.92, 0xb98a58, -L * 0.09, al - 0.2, 0), caja(L * 0.08, 0.3, B * 0.86, 0xb98a58, -L * 0.525, 0.6, 0));
    // las cubiertas: cada una más corta, con el frente echado hacia atrás y su franja de cristal
    let y = al - 0.15, a = -L * 0.36, b = L * 0.2, w = B * 0.8;
    const hp = L * 0.043;
    for (let i = 0; i < pisos; i++) {
      const s = new T.Shape(), r = hp * 1.5, z = q => {
        s.moveTo(a + q, 0);
        s.lineTo(b - q, 0);
        s.lineTo(b - r - q, hp);
        s.lineTo(a - hp * 0.5 + q, hp);
      };
      z(0);
      const e = new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
      e.translate(0, 0, -w / 2);
      P.push([e, W, [0, y, 0]]);
      const v = new T.Shape();
      v.moveTo(a + hp * 1.4, hp * 0.4);
      v.lineTo(b - r * 0.4 + 0.12, hp * 0.4);
      v.lineTo(b - r * 0.78 + 0.12, hp * 0.8);
      v.lineTo(a + hp, hp * 0.8);
      const ve = new T.ExtrudeGeometry(v, { depth: w + 0.1, bevelEnabled: false });
      ve.translate(0, 0, -w / 2 - 0.05);
      P.push([ve, V, [0, y, 0]], caja(b - a + hp, 0.16, w + 0.9, W, (a + b) / 2 - hp * 1.3, y + hp, 0));
      for (const q of [-1, 1]) P.push(bar([a - hp * 1.2, y + hp + 0.95, (q * w) / 2], [a + L * 0.1, y + hp + 0.95, (q * w) / 2], 0.035, 0xc9cdd0, 5));
      y += hp;
      a += L * 0.035;
      b -= L * 0.075;
      w *= 0.86;
    }
    const m = (a + b) / 2 - L * 0.02;   // el arco con el radar y las dos bolas
    P.push([new T.CylinderGeometry(0.25, L * 0.014, L * 0.06, 4), W, [m, y + L * 0.03, 0], [0, Math.PI / 4, -0.15]], caja(0.3, 0.25, B * 0.3, W, m, y + L * 0.045, 0), bar([m, y + L * 0.05, 0], [m - 0.5, y + L * 0.1, 0], 0.05, W, 6));
    for (const q of [-1, 1]) P.push([new T.SphereGeometry(L * 0.012, 14, 10), W, [m - L * 0.03, y + L * 0.014, q * B * 0.2]]);
    for (let i = 0; i < 7; i++) for (const q of [-1, 1]) P.push([cil(0.24, 0.06, 12), V, [-L * 0.3 + i * L * 0.075, al * 0.5, q * (B / 2) * 0.985], [Math.PI / 2, 0, 0]]);
    pon(P, G, VC);
    G.L = L;
    G.B = B;
    G.q = L * 0.052;   // lo que cala
    return G;
  }
  // en seco, sobre los calzos negros y los tacos naranjas
  function enSeco(u, v, ry, L, B, c, n) {
    const o = yate(L, B, c, n), P = [], h = o.q + 1.5, s = new T.Group();
    o.position.set(u, Y + h, v);
    o.rotation.y = s.rotation.y = ry;
    s.position.set(u, Y, v);
    for (let i = 0; i < 9; i++) {
      const x = -L * 0.4 + (i * L * 0.7) / 8;
      P.push(caja(0.6, 0.5, B * 0.8, 0x17191b, x, 0.9, 0), caja(0.9, 0.55, 1.1, 0xc8642a, x, 1.3, 0));
      for (const q of [-1, 1]) P.push(caja(0.6, 0.9, 0.6, 0x17191b, x, 0.45, q * B * 0.34), bar([x, 1, q * B * 0.4], [x, 1.5 + o.q, q * B * 0.44], 0.12, 0x2f6fae, 6));
    }
    pon(P, s);
    g.add(o, s);
    for (let x = -L * 0.42; x <= L * 0.36; x += 4) choca(u + x * Math.cos(ry), v - x * Math.sin(ry), B * 0.36);
  }
  const AZ = 0x1d2f45, GR = 0x8c969c, W = 0xf6f6f3;
  enSeco(6, -62, Math.PI / 2, 46, 8.6, AZ, 3);
  enSeco(26, -66, Math.PI / 2, 58, 10.4, W, 4);
  enSeco(94, -64, Math.PI / 2, 52, 9.6, GR, 3);
  enSeco(196, -112, 0.12, 70, 12, W, 4);
  enSeco(192, -138, 0.12, 60, 10.6, 0x3e7f84, 4);
  const flota = [[108, 40, 60, 10.6, AZ, 4], [126, 36, 52, 9.4, GR, 3]].map(([u, v, L, B, c, n]) => {   // los dos amarrados, de popa al muelle
    const o = yate(L, B, c, n), q = mundo(u, v);
    o.position.set(u, 0, v);
    o.rotation.y = -Math.PI / 2;
    g.add(o);
    BAR.push([...q, L / 2 + 2, B / 2 + 0.6, AN - Math.PI / 2, 'un yate']);
    return o;
  });
  // el elevador: dos muelles con sus tornos turquesa y, entre medias, la plataforma que sube el yate
  const EU = 168, ES = { p: 0 }, plat = new T.Group(), sube = yate(62, 11, W, 4);
  {
    const P = [], Q = [];
    for (const s of [-1, 1]) {
      const u = EU + s * 14.5;
      P.push(caja(5, 1.5, 80, 0xb9b5a9, u, Y - 0.72, 34), caja(0.3, 0.25, 80, 0xd8b52a, u - s * 2.4, Y + 0.12, 34));
      for (let i = 0; i < 10; i++) {
        const v = 2 + i * 7.6;
        P.push([cil(0.8, 6, 12), 0x8a4a34, [u, -1.4, v]], caja(2.6, 0.5, 2, 0x70787c, u - s * 0.8, Y + 0.3, v), [cil(0.75, 2, 18), 0x1aa79c, [u - s * 0.8, Y + 1.15, v], [Math.PI / 2, 0, 0]], [rb(1, 1.1, 1.2, 0.12), 0x1aa79c, [u + s * 0.6, Y + 1, v]]);
      }
      const q = mundo(u, 34);
      BAR.push([...q, 3, 41, AN, 'el elevador del astillero']);
    }
    for (let i = 0; i < 20; i++) Q.push(caja(23.4, 0.7, 0.5, 0x6e7a70, 0, 0, -36 + i * 3.8));
    for (const x of [-10, -5, 0, 5, 10]) Q.push(caja(0.5, 0.6, 74, 0x59645c, x, -0.1, 0));
    for (let i = 0; i < 9; i++) Q.push(caja(8, 0.5, 0.6, 0x17191b, 0, 0.7, -25 + i * 5.4), caja(1.1, 0.5, 0.9, 0xc8642a, 0, 1.1, -25 + i * 5.4));
    pon(P, g);
    pon(Q, plat);
    plat.position.set(EU, 0, 34);
    sube.position.set(EU, 0, 34);
    sube.rotation.y = -Math.PI / 2;
    g.add(plat, sube);
    BAR.push([...mundo(EU, 34), 12, 39, AN, 'el elevador del astillero']);
  }
  // el canto del muelle, la grúa pórtico azul, la carpa, las orugas rojas y las casetas
  {
    const P = [], A = 0x2563b0;
    for (let u = 0; u < 236; u += 26) P.push(caja(25.94, 5.2, 7, 0xa9a69c, u + 13, Y - 2.54, -5), caja(25.94, 0.3, 0.35, 0xd8b52a, u + 13, Y, -1.6), [new T.CylinderGeometry(0.24, 0.32, 0.5, 10), 0xe2b91c, [u + 13, Y + 0.3, -2.8]], [cil(0.4, 0.16, 10), 0xe2b91c, [u + 13, Y + 0.6, -2.8]]);
    for (const x of [53, 69]) for (const z of [-22, -10]) {
      P.push(caja(0.9, 9.5, 0.9, A, x, Y + 6, z), [cil(0.85, 0.7, 18), 0x17181a, [x, Y + 0.85, z], [0, 0, Math.PI / 2]]);
      choca(x, z, 1);
    }
    for (const x of [53, 69]) P.push(caja(0.9, 1, 13, A, x, Y + 10.6, -16), caja(0.7, 0.7, 12, A, x, Y + 2, -16));
    P.push(caja(17, 1.1, 1, A, 61, Y + 10.8, -22), caja(1.8, 1.8, 2, 0xe8e6e0, 69, Y + 3.2, -16));
    for (const x of [57, 65]) for (const z of [-20, -12]) P.push(bar([x, Y + 10.4, z], [x, Y + 4, z], 0.06, 0x2a2c2e, 4));
    P.push([new T.CylinderGeometry(7.5, 7.5, 24, 26, 1, false, -Math.PI / 2, Math.PI), 0xf1f1ec, [128, Y + 0.2, -40], [Math.PI / 2, Math.PI / 2, 0], [1, 1, 0.95]], caja(0.2, 6, 7, 0x3a4248, 115.9, Y + 3, -40));
    for (let x = 118; x <= 138; x += 4) for (const z of [-46, -40, -34]) choca(x, z, 3.2);
    for (let i = 0; i < 12; i++) for (const z of [-60, -56]) P.push([rb(3.4, 0.9, 2.4, 0.1), 0xb52a26, [158 + i * 3.7, Y + 0.95, z]], [cil(0.4, 2.5, 12), 0x17181a, [157.2 + i * 3.7, Y + 0.4, z], [Math.PI / 2, 0, 0]], [cil(0.4, 2.5, 12), 0x17181a, [158.8 + i * 3.7, Y + 0.4, z], [Math.PI / 2, 0, 0]]);
    for (let x = 158; x < 200; x += 3.6) choca(x, -58, 2.6);
    P.push([rb(11, 3.2, 5, 0.1), 0x5f6a70, [214, Y + 1.6, -34]], caja(9, 0.9, 5.06, 0x1b2730, 214, Y + 2, -34));
    for (const x of [210, 214, 218]) choca(x, -34, 2.9);
    pon(P, g);
  }

  // =====================================================================================
  //  LOS PESQUEROS
  // =====================================================================================
  const pes = new T.Group();
  world.add(pes);
  function barca(L, c, c2, grande) {
    const G = new T.Group(), B = L * 0.3, al = L * 0.1 + 0.35, P = [], F = [[-0.5, 0x7c2b25, 0.8], [0.15, 0x7c2b25, 0.94], [0.16, c, 0.95], [al - 0.28, c, 1], [al - 0.27, c2, 1.01], [al, c2, 1.02]], y = al - 0.45;
    const h = new T.Mesh(casco(L, B, al, c, 0, { F, abre: L * 0.05, pw: 1.7, arr: L * 0.06 }), MAT(0xffffff, 0.55, 0.05, { vertexColors: true, side: T.DoubleSide })), X = grande ? L * 0.12 : -L * 0.06, e = grande ? 1.25 : 1;
    h.castShadow = true;
    G.add(h);
    P.push(caja(L * 0.8, 0.1, B * 0.86, 0x9b7b56, -L * 0.07, y, 0), caja(L * 0.24, 1.15 * e, B * 0.52, 0xf2f1ea, X, y + 0.58 * e, 0), caja(L * 0.24 + 0.05, 0.6 * e, B * 0.52 + 0.05, 0x17242c, X, y + 1.42 * e, 0), caja(L * 0.29, 0.12, B * 0.62, c, X, y + 1.8 * e, 0));
    P.push(bar([X - L * 0.1, y + 1.8, 0], [X - L * 0.1, y + 1.8 + L * 0.28, 0], 0.06, 0xe8e6e0, 6), bar([X - L * 0.1, y + 1.6 + L * 0.2, 0], [-L * 0.4, y + 2.4, 0], 0.045, 0xe8e6e0, 5), [new T.SphereGeometry(0.16, 8, 6), 0xf0561c, [X, y + 2.1 * e, B * 0.2]]);
    if (grande) {   // el arrastrero: el arco de popa, las puertas y el carrete de la red
      for (const s of [-1, 1]) P.push(bar([-L * 0.43, y, s * B * 0.36], [-L * 0.43, y + 3.4, s * B * 0.3], 0.12, 0xe2a81a, 6), [rb(1.5, 1.1, 0.12, 0.04), 0x5a3a28, [-L * 0.42, y + 1.2, s * B * 0.46]]);
      P.push(bar([-L * 0.43, y + 3.4, -B * 0.3], [-L * 0.43, y + 3.4, B * 0.3], 0.12, 0xe2a81a, 6), [cil(0.65, B * 0.5, 16), 0x2f7d55, [-L * 0.24, y + 0.9, 0], [Math.PI / 2, 0, 0]]);
    } else P.push([new T.SphereGeometry(0.8, 10, 6), 0x3f8f5a, [-L * 0.32, y + 0.1, 0], [0, 0, 0], [1.2, 0.45, 1]], [cil(0.32, 0.5, 12), 0xb9bec2, [L * 0.18, y + 0.5, 0], [Math.PI / 2, 0, 0]]);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) P.push([new T.SphereGeometry(0.24, 8, 6), i % 2 ? 0x22262a : 0xf0f0ea, [-L * 0.32 + i * L * 0.17, al * 0.45, s * (B / 2 + 0.14)], [0, 0, 0], [1, 1.5, 1]]);
    pon(P, G);
    return G;
  }
  const COL = [[0x2563b0, 0xf2f1ea], [0xf2f1ea, 0xc4302a], [0x2f7d55, 0xf2f1ea], [0xf2f1ea, 0x2563b0], [0xb3302a, 0xf2f1ea], [0x1e8fb0, 0xf2c23a], [0xf2f1ea, 0x2f7d55], [0x24466e, 0xf2f1ea], [0xe8a52a, 0x24466e]], BO = [];
  {
    const P = [];
    COL.forEach(([a, b], i) => {
      const x = 1892 + i * 10.6 + (i > 5 ? 3 : 0), L = [13, 9, 16, 10, 12, 18, 9.5, 14, 11][i];
      let z = 15;
      while (z < 90 && groundH(x, z) > -1.4) z += 0.5;
      const o = barca(L, a, b, L > 12.5);
      o.position.set(x, 0, z + L / 2 + 1.2);
      o.rotation.y = Math.PI / 2 + (i % 3 - 1) * 0.05;
      o.f = i * 1.7;
      pes.add(o);
      BO.push(o);
      BAR.push([x, z + L / 2 + 1.2, L / 2 + 1, L * 0.15 + 0.5, Math.PI / 2, 'una barca de pesca']);
      // en tierra: noray, redes, cajas y boyas
      let t = z;
      while (t > 5 && groundH(x, t) < 1.6) t -= 0.5;
      const y = groundH(x, t - 2.4), R1 = [0x3f8f5a, 0x2f6fae, 0xd9772a][i % 3];
      P.push([new T.CylinderGeometry(0.16, 0.22, 0.6, 10), 0xe2b91c, [x, groundH(x, t) + 0.25, t]], bar([x, groundH(x, t) + 0.4, t], [x, L * 0.1 + 1, z + 1.6], 0.035, 0xd9d2bd, 5));
      if (i % 2) P.push([new T.SphereGeometry(1.5, 12, 7), R1, [x + 3.6, y, t - 3], [0, i, 0], [1.3, 0.42, 1]], [new T.SphereGeometry(1, 12, 7), R1, [x + 5, y, t - 2.6], [0, 1, 0], [1.2, 0.4, 1]]);
      else for (let k = 0; k < 8; k++) P.push(caja(0.6, 0.24, 0.4, k % 3 ? 0xe8edf0 : 0x2f6fae, x + 3.4 + (k % 2) * 0.66, y + 0.13 + Math.floor(k / 2) * 0.25, t - 2.6));
      for (let k = 0; k < 3; k++) P.push([new T.SphereGeometry(0.22, 10, 8), k % 2 ? 0xf0561c : 0xf2c23a, [x + 6.4 + k * 0.4, y + 0.2, t - 3.6 - (k % 2) * 0.3]]);
      OBST.push([x + 4, t - 2.8, 1.2]);
    });
    pon(P, pes);
  }

  // =====================================================================================
  //  CADA FOTOGRAMA. El elevador va con la hora de verdad: igual para toda la sala
  // =====================================================================================
  function tick(dt, t) {
    const d = Math.hypot(camera.position.x - 2150, camera.position.z - 30), F = IS_MOBILE ? 1000 : 2000;
    g.visible = d < F;
    pes.visible = d < F * 0.7;
    if (d > F) return;
    const q = (Date.now() / 1000) % 200, k = q < 30 ? 0 : q < 90 ? smooth(30, 90, q) : q < 130 ? 1 : 1 - smooth(130, 190, q);
    ES.p = lerp(-5.8, 1.4, k);
    plat.position.y = ES.p;
    sube.position.y = Math.max(0.05 * Math.sin(t * 0.8), ES.p + 1.3 + sube.q);
    flota.forEach((o, i) => { o.position.y = 0.05 * Math.sin(t * 0.7 + i); });
    if (pes.visible && d < 500) for (const o of BO) {
      o.position.y = 0.06 * Math.sin(t * 1.1 + o.f);
      o.rotation.z = 0.02 * Math.sin(t * 0.9 + o.f);
    }
  }
  return { g, pes, mundo, tick, ES };
})();
