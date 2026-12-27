'use strict';
// =====================================================================================
//  EL BAR DE LA ESQUINA DEL PASEO DE CANET y las tres casas blancas que tiene detrás, junto al parking de los árboles.
//  Medido sobre la foto aérea y mirando la calle: pérgola de madera oscura con toldos claros, mesas de mantel blanco y sillas negras,
//  el muro gris con cristal, la puerta de marco blanco, la torre del rótulo y la caseta del tejado granate. Sin el nombre del local.
//
//  centro.js quita de ahí las tapias y las casas del Catastro (CAJAS, suyo) y presta sus piezas; plazas.js llama a pon(zona).
//  Con el marco E: u = metros desde el paseo hacia tierra, por el borde de la calle; o = metros hacia dentro del solar (o < 0, la acera).
// =====================================================================================
const ESQUINA = (() => {
  const { marco, cartel, letras, suelo, baldosa, cierra } = CENTRO, Y = 2.45, E = marco([-1345, 105], [-1337.4, 181]);
  const en = (u, o) => [E.o[0] + E.t[0] * u + E.n[0] * o, E.o[1] + E.t[1] * u + E.n[1] * o];
  const caja4 = (u0, u1, o0, o1) => [en(u0, o0), en(u1, o0), en(u1, o1), en(u0, o1)];
  const CALLE = Math.atan2(-E.n[0], -E.n[1]), MAR = Math.atan2(-E.t[0], -E.t[1]);   // hacia dónde mira un cartel
  const BLANCO = 0xf4f2ec, MADERA = 0x4a2a20, CREMA = 0xefe6d2, GRIS = 0x7f8285, NEGRO = 0x222427, GRANATE = 0x9c3b3f, ROJO = 0xb5513f;
  const FONDO = 9.2, PUERTA = [19.4, 23];   // el fondo del bar, y la puerta en el muro de la calle
  const CASA = [[37, 50.4, 0x55585c, 13], [50.4, 63.4, 0x2559a8, 15.6], [63.4, 76, 0x5f8f6a, 18.4]];   // [desde, hasta, color del toldo, fondo]

  // ---- por dónde no se pasa: al solar se le quita lo construido y se vuelve a poner lo que hay de verdad
  for (let u = 0; u < 37; u += 0.5) for (let o = 0; o < 13; o += 0.5) {
    const [x, z] = en(u, o), k = Math.floor((z - TERR.z0) / 2) * TERR.CX + Math.floor((x - TERR.x0) / 2);
    if (TERR.C[k] === G_.BUILD) TERR.C[k] = G_.TOWN;
  }
  const muro = (a, b) => cierra(en(...a), en(...b));
  for (const P of [caja4(-0.4, 4.2, FONDO, 12), caja4(18, 35.4, 5, FONDO + 0.6)]) CASAS.tapa(P);
  for (const [a, b, , f] of CASA) CASAS.tapa(caja4(a, b, 5, f - 1.6));
  muro([13, 0], [PUERTA[0], 0]);
  muro([PUERTA[1], 0], [76, 0]);
  muro([4.2, FONDO + 0.3], [36, 14]);
  muro([36, 0], [36, 14]);
  muro([36, 14], [76, 21]);

  function bar(Z) {
    suelo(caja4(0, 36, -0.1, FONDO + 1.4), baldosa('#8a7867', 3, 'rgba(45,34,26,.45)', 0.12), 3);
    // la pérgola: pies y vigas de madera oscura, y encima los toldos claros, a tiras
    const H = 2.75, viga = (u, o, l, d, y = H) => Z.caja(E, u, o, Y + y, l, 0.24, d, MADERA);
    for (const u of [0.2, 6, 12, 17.8]) {
      for (const o of [0.2, 4.6, 9]) {
        Z.caja(E, u, o, Y, 0.26, H, 0.26, MADERA);
        OBST.push([...en(u, o), 0.22]);
      }
      viga(u, 4.6, 0.2, 9.4);
    }
    for (const u of [23.6, 29.4, 35.2]) {
      Z.caja(E, u, 0.2, Y, 0.26, H, 0.26, MADERA);
      viga(u, 2.4, 0.2, 4.8);
    }
    viga(17.7, 0.2, 35.6, 0.2);
    for (const o of [4.6, 9]) viga(9, o, 18, 0.2);
    for (let u = 0.8; u < 17.6; u += 1.16) for (const o of [2.4, 6.8]) Z.caja(E, u, o, Y + H + 0.24, 0.86, 0.05, 4.1, CREMA);
    for (let u = 18.4; u < 35; u += 1.16) Z.caja(E, u, 2.5, Y + H + 0.24, u > 24 ? 1.17 : 0.86, 0.05, 4.4, CREMA);
    for (const o of [2.4, 6.8]) for (let i = 0; i < 12; i++) Z.caja(E, -0.06, o - 1.95 + i * 0.355, Y + H - 0.24 + (i % 2) * 0.05, 0.04, 0.44, 0.34, CREMA);   // los faldones del frente
    for (let u = 0.6; u < 17.5; u += 0.36) Z.caja(E, u, -0.02, Y + H - 0.2 + (Math.round(u / 0.36) % 2) * 0.05, 0.34, 0.4, 0.04, CREMA);
    for (const u of [0.2, 6, 12]) for (const o of [0.2, 9]) Z.caja(E, u - 0.18, o, Y + 2, 0.1, 0.24, 0.14, 0xfff2cf);   // apliques

    // el muro de la calle: gris con líneas blancas y cristal encima
    for (const [a, b] of [[13, PUERTA[0]], [PUERTA[1], 36]]) {
      Z.caja(E, (a + b) / 2, 0, Y - 0.2, b - a, 1.3, 0.2, GRIS);
      for (const y of [0.25, 0.52, 0.79]) Z.caja(E, (a + b) / 2, -0.11, Y + y, b - a, 0.035, 0.02, 0xe6e6e2);
      Z.caja(E, (a + b) / 2, 0, Y + 1.1, b - a, 0.35, 0.03, 0xa9c4c0);
    }
    for (const u of PUERTA) Z.caja(E, u, -0.1, Y, 0.4, 2.9, 0.5, BLANCO);
    Z.caja(E, 21.2, -0.1, Y + 2.6, 4, 0.36, 0.5, BLANCO);
    Z.caja(E, 21.2, -0.1, Y + 2.95, 6.4, 1.05, 0.3, 0x1d2226);
    const pega = (u, o, y, ry, w, h, d, r) => {
      const [x, z] = en(u, o);
      cartel(x, Y + y, z, ry, w, h, d, r);
    };
    pega(21.2, -0.27, 3.48, CALLE, 6.2, 0.95, letras('BAR · RESTAURANTE', '#1d2226', '#d9e4e6', 0.5));
    // la torre del rótulo
    Z.caja(E, 36.4, 0.4, Y, 0.95, 7.4, 0.95, BLANCO);
    const alto = (c, w, h) => {
      c.fillStyle = '#f4f2ec';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#3d4a52';
      c.font = `bold ${h / 13 | 0}px Georgia`;
      c.textAlign = 'center';
      [...'RESTAURANTE'].forEach((l, i) => c.fillText(l, w / 2, h * (0.08 + i * 0.085)));
    };
    pega(36.4, -0.09, 5, CALLE, 0.9, 4.6, alto, 320);
    pega(35.91, 0.4, 5, MAR, 0.9, 4.6, alto, 320);

    // dentro: la sala blanca con su techo rojo, las puertas de cristal y la barra con las botellas
    Z.caja(E, 26.7, 7.4, Y - 0.2, 17.4, 3.5, 4.4, BLANCO);
    Z.caja(E, 26.7, 7.4, Y + 3.3, 17.6, 0.12, 4.7, ROJO);
    Z.caja(E, 17.97, 7.3, Y, 0.06, 2.5, 3.6, 0x26343c);
    for (const o of [5.5, 6.7, 7.9, 9.1]) Z.caja(E, 17.92, o, Y, 0.06, 2.5, 0.09, NEGRO);
    for (const [u, l] of [[21.2, 3], [27.6, 5.4], [33, 3]]) Z.caja(E, u, 5.17, Y + (l > 5 ? 1 : 0.1), l, l > 5 ? 1.4 : 2.3, 0.06, 0x2a343a);
    for (const y of [1.15, 1.6, 2.05]) {
      Z.caja(E, 27.6, 5.08, Y + y, 5.2, 0.03, 0.16, 0xd8b98a);
      for (let i = 0; i < 20; i++) Z.caja(E, 25.2 + i * 0.25, 5.07, Y + y + 0.03, 0.075, 0.26, 0.075, [0x3f7a4a, 0xb5803a, 0xd9d4c4, 0x8f2f2a, 0x3a5f8f][(i * 3 + y * 20 | 0) % 5]);
    }
    Z.caja(E, 27.6, 4, Y, 5.6, 1.08, 0.5, 0x3a2c25);
    Z.caja(E, 27.6, 3.95, Y + 1.08, 5.8, 0.06, 0.75, 0xe4e0d6);
    for (let i = 0; i < 6; i++) OBST.push([...en(25.2 + i, 4), 0.5]);
    for (let i = 0; i < 5; i++) {   // taburetes
      Z.palo(E, 25.4 + i * 1.1, 3.05, Y, 0.03, 0.72, 0xb9bdc0, 0.14, 8);
      Z.palo(E, 25.4 + i * 1.1, 3.05, Y + 0.72, 0.18, 0.06, NEGRO, 0.18, 10);
    }

    // las mesas: debajo de la pérgola, junto al muro y, al sol, las del paseo con sus dos sombrillas
    const mesa = (u, o, s) => {
      Z.mesa(E, u, o, Y + 0.02, 0xfbfaf6, NEGRO, s);
      Z.caja(E, u, o, Y + 0.6, 0.8, 0.165, 0.8, 0xfbfaf6);   // el mantel
    };
    for (const u of [2, 4.6, 7.8, 10.4, 13.6, 16]) for (const o of [1.7, 6.1, 7.9]) if (u < 15 || o < 3) mesa(u, o, 0.55);
    for (const u of [9.1, 14.8]) mesa(u, 3.8, 0.55);
    for (const u of [31.4, 34]) mesa(u, 2.4, 0.4);
    for (const [u, o] of [[-2.3, 1.4], [-2.3, 3.7], [-2.3, 6]]) mesa(u, o, 0.6);
    for (const o of [2.55, 4.85]) {
      const [x, z] = en(-2.3, o);
      Z.sombrilla(E, -2.3, o, Y, 0xf6f4ee, 1.95, 2.45);
      OBST.push([x, z, 0.3]);
    }
    // el atril de la carta, la jardinera y la caseta del tejado granate
    Z.caja(E, 0.3, 8.2, Y, 0.5, 1.25, 0.8, 0x8a4f2e);
    Z.caja(E, 0.2, 8.2, Y + 1.25, 0.5, 0.04, 0.7, 0xf4f2ec);
    OBST.push([...en(0.3, 8.2), 0.5]);
    Z.caja(E, 1.9, 10.6, Y - 0.2, 4.6, 2.7, 2.7, BLANCO);
    Z.caja(E, 1.9, 10.6, Y + 2.5, 5, 0.1, 3.1, GRANATE);
    for (let i = 0; i < 16; i++) Z.caja(E, 1.9, 9.15 + i * 0.193, Y + 2.6, 5, 0.05, 0.07, 0xb04a4e);
    Z.caja(E, -0.43, 10.8, Y, 0.05, 2, 0.95, 0xdfe2e2);
    const P = marco(en(4.2, FONDO + 0.3), en(36, 14));   // la tapia del fondo
    Z.caja(P, P.L / 2, 0, Y - 0.2, P.L, 2.7, 0.18, CREMA);
    const Q = marco(en(36, 1), en(36, 14));
    Z.caja(Q, Q.L / 2, 0, Y - 0.2, Q.L, 2.9, 0.18, BLANCO);
  }

  // ---- las casas: valla con puertas de lamas, porche con toldo, dos plantas blancas y azotea roja
  function casa(Z, [a, b, toldo, f], n) {
    const m = (a + b) / 2, L = b - a, F = f - 1.6;
    suelo(caja4(a, b, 0, 5), baldosa('#c9b7a0', 5, 'rgba(110,90,70,.35)'), 3);
    Z.caja(E, m, (5 + F) / 2, Y - 0.2, L - 0.1, 3.3, F - 5, BLANCO);
    Z.caja(E, m, 5.9, Y + 3.1, L - 0.2, 0.08, 1.7, ROJO);
    Z.caja(E, m, 5.05, Y + 3.1, L, 0.4, 0.14, BLANCO);
    Z.caja(E, m, 5.05, Y + 3.95, L, 0.06, 0.08, BLANCO);
    for (let u = a + 0.3; u < b; u += 1.2) Z.caja(E, u, 5.05, Y + 3.5, 0.05, 0.48, 0.05, BLANCO);
    Z.caja(E, m + 0.6, (6.8 + F) / 2, Y + 3.1, L - 1.6, 2.9, F - 6.8, BLANCO);
    Z.caja(E, m + 0.6, (6.8 + F) / 2, Y + 6, L - 1.4, 0.08, F - 6.6, ROJO);
    Z.caja(E, m + 0.6, 6.85, Y + 6, L - 1.4, 0.5, 0.16, BLANCO);
    Z.caja(E, a + 0.9, 5.9, Y + 3.1, 1.7, 3.5, 1.9, BLANCO);   // la torreta de la escalera
    const hueco = (u, o, y, w, h, c) => {
      Z.caja(E, u, o - 0.03, Y + y - 0.07, w + 0.16, h + 0.14, 0.05, 0xdedbd2);
      Z.caja(E, u, o - 0.06, Y + y, w, h, 0.05, c);
      for (let i = 1; i < h / 0.22; i++) Z.caja(E, u, o - 0.09, Y + y + i * 0.22, w, 0.03, 0.03, 0x8b8d8f);
    };
    hueco(a + 4.2, 6.8, 3.2, 1.8, 2.1, 0x3b4044);
    hueco(b - 3, 6.8, 4.1, 1.8, 1.2, 0x3b4044);
    hueco(a + 3, 5, 0.05, 1.6, 2.2, 0x4a4f53);
    hueco(m + 0.6, 5, 1, 1.5, 1.2, 0x4a4f53);
    hueco(b - 2.6, 5, 0.05, 1.7, 2.2, 0x4a4f53);
    // el porche: hierros blancos y el toldo recogido, que cuelga por delante
    for (let u = a + 0.4; u < b; u += (L - 0.8) / 3) Z.caja(E, u, 0.35, Y, 0.1, 2.7, 0.1, BLANCO);
    for (const o of [0.35, 2.6]) Z.caja(E, m, o, Y + 2.7, L - 0.6, 0.1, 0.1, BLANCO);
    for (let u = a + 0.4; u < b; u += (L - 0.8) / 6) Z.caja(E, u, 2.7, Y + 2.72, 0.07, 0.08, 4.6, BLANCO);
    Z.caja(E, m, 3.3, Y + 2.82, L - 1.2, 0.05, 3.2, toldo);
    for (let i = 0; i < 18; i++) Z.caja(E, a + 0.7 + (i + 0.5) * (L - 1.4) / 18, 1.7, Y + 2.4 + (i % 2) * 0.06, (L - 1.4) / 18, 0.42, 0.04, i % 2 && n === 2 ? BLANCO : toldo);
    // la valla: pilares pardos y puertas blancas de lamas
    const lamas = (u, w, h) => {
      Z.caja(E, u, 0, Y, w, h, 0.05, 0xe9ebea);
      for (let i = 1; i < h / 0.17; i++) Z.caja(E, u, -0.035, Y + i * 0.17, w - 0.12, 0.03, 0.03, 0xb9bdbd);
    };
    for (const u of [a + 0.3, a + 4.4, a + 6.3, b - 0.3]) Z.caja(E, u, 0, Y - 0.2, 0.55, 2.3, 0.4, 0x8f867b);
    lamas(a + 2.35, 3.5, 1.9);
    lamas(a + 5.35, 1.35, 1.9);
    Z.caja(E, (a + 6.3 + b - 0.3) / 2, 0, Y - 0.2, L - 6.6, 1.3, 0.22, n % 2 ? BLANCO : 0x9c9388);
    Z.caja(E, (a + 6.3 + b - 0.3) / 2, 0, Y + 1.1, L - 7, 0.75, 0.05, 0xe9ebea);
    Z.caja(E, a, 2.5, Y - 0.2, 0.18, 2.3, 5, BLANCO);
    Z.caja(E, a + 6.3, -0.22, Y + 1.2, 0.26, 0.36, 0.06, 0x7d8a86);   // el buzón
    if (n < 2) Z.mesa(E, m, 2.6, Y, 0xe8e3d6, 0xf0eee8, 0.3);
  }

  function pon(zona) {
    const e = en(12, 4), h = en(56, 6), Z = zona(...e, IS_MOBILE ? 220 : 360), Q = zona(...h, IS_MOBILE ? 200 : 340);
    bar(Z);
    CASA.forEach((c, i) => casa(Q, c, i));
    const M = marco(en(36, 14), en(76, 21));
    Q.caja(M, M.L / 2, 0, Y - 0.2, M.L, 2.4, 0.18, BLANCO);
    // las barandillas grises del bordillo, dejando libre la puerta del bar
    for (let u = 3; u < 75; u += 4.6) if (u < 15 || u > 24) {
      const S = u < 36 ? Z : Q;
      for (const y of [0.5, 0.95]) S.caja(E, u + 1.3, -1.85, Y + y, 2.6, 0.05, 0.05, 0x9da2a5);
      for (const q of [0, 2.6]) {
        S.caja(E, u + q, -1.85, Y, 0.05, 1, 0.05, 0x9da2a5);
        OBST.push([...en(u + q, -1.85), 0.1]);
      }
    }
  }
  return { E, en, pon };
})();
