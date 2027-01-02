'use strict';
// =====================================================================================
//  LA FACHADA DE CADA EDIFICIO: de qué color es y qué lleva, mirando la calle. FIN (avenida.js) dice el tipo de pared (kind, los de tierra.js), las barandillas
//  y los toldos; aquí se añade col, el color de verdad de esa finca, que tiñe la pared.
//  · VISTAS: las fincas que se han mirado una a una, por su número en CASAS.B: [números, tipo, color, barandilla, toldos]
//  · las casas de pueblo que no se han mirado llevan uno de los colores de su barrio, siempre el mismo
//  Sin nombres ni rótulos. Va entre avenida.js y tierra.js.
// =====================================================================================
const FACHADAS = (() => {
  const FIN = AVENIDA.FIN, B = CASAS.B;
  const rgb = c => {   // algo más cálido: la sombra del juego es azulada y los enfriaba
    const k = new T.Color(c), g = k.r * 0.3 + k.g * 0.59 + k.b * 0.11;
    return [k.r * 1.04, k.g, k.b * 0.9].map(v => v + (g - v) * 0.07);
  };
  // los colores de las casas del Puerto: el ladrillo claro sobre todo, y enlucidos crema, blanco, ocre, salmón…
  const PUEBLO = ['#c49a72', '#ead9b4', '#c98f6a', '#f2eee4', '#d8b98a', '#b98560', '#e2a98a', '#efe3c8', '#cfa77c', '#f4f1ea', '#d9c7a4', '#b5674a', '#e8c9a0', '#dcd6ca'];
  const CHAPA = ['#d8d4c8', '#b9c0b8', '#cdb79a', '#a9b3b0', '#e4e0d6', '#b88a6a', '#9fae9a'];
  const VISTAS = [
    // Canet: [números, tipo, pared, barandilla, toldos, cuántos de cada siete]
    ['1369-1376 2327-2334', 'ocre', '#ddd0b6'], ['1360-1368 1377 1378 2320-2326', 'torre', '#dcd8ce'],
    ['1660 1661', 'blanco', '#e6dfd6', '#e9e0d6', ['#b5483f', '#f0e6dc'], 5],
    ['1655-1657 1663', 'blanco', '#e3cda4', '#eddcbb', ['#ecd9a8', '#f3ead2'], 5],
    ['1582', 'blanco', '#d8d0c4', '#a9adb8', ['#eceae4', '#d8d6d0'], 5],
    ['1579', 'blanco', '#c9ac8c', '#ead6b0', ['#cfc3ae', '#efe8da'], 5],
    ['1618 1620 1622', 'gris', '#e0b978', '#efe0bd'], ['1624', 'gris', '#c79a92', '#ecdcc8'],
    ['1619 1621 1623', 'gris', '#e6c886', '#f0deb4', ['#efe4c8', '#e2cfa0'], 3],
    ['1399-1404', 'caravista', '#cf9172', '#ecd8c8', ['#efe9dd', '#ddd2bf'], 4],
    ['1750 1752', 'gris', '#e2bb9c', '#e6d2ba'], ['1745 1747-1749', 'gris', '#d8a684', '#d9d2cc', ['#c9beaa', '#efe8da'], 5],
    ['1555', 'gris', '#e2b07c', '#4f78b5', ['#4f78b5', '#efe8da'], 3],
    ['1541 1542 1544', 'gris', '#c48a70', '#ecdcd0', ['#b98a78', '#efe6dc'], 5],
    ['1548 1576 1577 1580', 'gris', '#c9a070', '#f0e2cc', ['#c9b79a', '#f0e8da'], 5],
    ['1596 1598 1601', 'gris', '#e6ddcc', '#efe8da', ['#2f4f8a', '#e9e6e0'], 5], ['1670', 'gris', '#e2cba0', '#eddcbb', ['#ecd9a8', '#f3ead2'], 4],
    ['1658', 'blanco', '#cfc6ba', '#b9b3aa', ['#a8473f', '#ece2d8'], 5],
    ['1953 1954 1963 1966 1967', 'gris', '#d9a63c', '#b9bcc4', ['#c9ccd2', '#e9e6e0'], 2], ['1880 1883 1886', 'gris', '#cdbba6', '#dccfbe'],
    ['1753 1755', 'gris', '#ece6da', '#e6ded0'], ['1725 1726', 'gris', '#d9a988', '#8a4a40', ['#e4dcc8', '#f0eadc'], 4],
    ['1727 1728 1736 1737', 'gris', '#d8cdbf', '#4b5a70', ['#efe8da', '#d9d2c4'], 3], ['1429 1430', 'gris', '#b5bcc9', '#dfe3ea'],
    ['1612 1613', 'gris', '#dcbf9c', '#ecdcc0', ['#bdb5a4', '#f0eadd'], 4], ['1595', 'gris', '#e0b88e', '#b0503c'],
    ['1786', 'caravista', '#bd9a78', '#3a322e'], ['1848 1849', 'gris', '#ece7da', '#efe8da', ['#5b8fc4', '#e9e4d8'], 4],
    ['1644', 'gris', '#e6d6bc', '#5a5048', ['#2f4f8a', '#efe6d6'], 5], ['1628', 'gris', '#e2bf86', '#eed8ac', ['#efe4c8', '#d9c9a0'], 4],
    ['1535-1537', 'gris', '#cf9a78', '#e6d0bc', ['#8a6f5c', '#e9dccb'], 6], ['1480 1481', 'gris', '#e0d2c0', '#c9a890', ['#2f9a84', '#c7553f'], 5],
    ['1492 1493', 'caravista', '#b58468', '#d8c2ac'], ['1757 1760 1764 1767 1772', 'gris', '#e9e2d4', '#eee8dc', ['#efe8da', '#d9d2c4'], 3],
    ['1836 1839 1842', 'caravista', '#b98a62', '#e9dccb', ['#efe6d6', '#cdbb9f'], 4],
    ['1940 1941', 'gris', '#dcb877', '#e6c78e', ['#1f8a6a', '#1f8a6a'], 5], ['1935-1937', 'gris', '#d9a948', '#e6bf6c', ['#1f8a6a', '#1f8a6a'], 5],
    ['2451-2453', 'villa', '#cfc2b0'], ['1229 1230 1264', 'gris', '#d9b98a', '#efe0c0', ['#efe8d8', '#e2d4b4'], 4], ['1296', 'villa', '#e9dfd0'],
    ['1525 1527', 'gris', '#d98a58', '#e8b48c'],
    // el Puerto
    ['821 845 850 932 934', 'caravista', '#c79a6a', '#5d6a60', ['#cfc69a', '#ece8d6'], 4], ['888', 'caravista', '#cf9a7c', '#e8cdb8'],
    ['445', 'caravista', '#d9a96c', '#e6c48c'], ['426-429', 'caravista', '#b9835f', '#efe6dc', ['#efe8da', '#cfae8c'], 2],
    ['646', 'blanco', '#e9e6e0', '#8fa3b8', ['#2f8a6b', '#2b62a8'], 5], ['645', 'blanco', '#e9e6e0', '#3a3d42', ['#2b62a8', '#2f8a6b'], 5],
    ['647', 'blanco', '#e9e6e0', '#9aa6ae', ['#2f8a6b', '#a8392f'], 5], ['648 649', 'caravista', '#c2603f', '#e6d8cc', ['#2f8a6b', '#e9e2d2'], 3],
    ['635', 'gris', '#e4d3a6', '#4a72b0'], ['633', 'caravista', '#d09a5c', '#e6c48c'], ['218 219', 'blanco', '#e6e4de', '#b9c6c0', ['#2f8a6b', '#2f8a6b'], 5],
    ['211 213', 'caravista', '#c99777', '#4a3a34', ['#c9a68c', '#efe4d4'], 2], ['201 203 204', 'caravista', '#cf9474', '#f0e9dc', ['#3d8a5f', '#e8dcc0'], 4],
    ['854 855', 'caravista', '#b98062', '#efe8e0'], ['957 961 964', 'rosa', '#d9b9a2', '#e9e4dc'],
    ['400 405', 'caravista', '#dcc096', '#e0b48c', ['#f0ece2', '#e8d8b0'], 3], ['229 234', 'gris', '#d09c86', '#5f6a60', ['#f0ece2', '#d9d6cc'], 4],
    ['644 651', 'gris', '#cfa07c', '#cfc8bc'], ['173 175', 'caravista', '#b5674a', '#e6e2da', ['#3f6fa8', '#efe8da'], 3],
    ['535 537 540 541', 'caravista', '#bd7f6c', '#f0eae2', ['#efe6da', '#c9a08c'], 2], ['531', 'blanco', '#e8e0d4', '#efe9de'],
    ['526 528', 'caravista', '#b98a66', '#3a3230', ['#c9764a', '#efe4d0'], 4], ['594 597', 'caravista', '#cf9a78', '#f1ece4', ['#c25a48', '#f1e8dc'], 3],
    ['840-842', 'caravista', '#d9c29c', '#6b4a33'], ['893-896', 'gris', '#d9a878', '#e6bf98'], ['899 902', 'gris', '#e9e9ea', '#dfe2e6'],
    ['637 642', 'caravista', '#dfcfae', '#b7bcbc'], ['128', 'caravista', '#c9825c', '#8fa3ad'], ['1087-1090 1093', 'gris', '#b98672', '#e2d6c8'],
    ['762 764-766', 'gris', '#d59472', '#e6d8cc', ['#efe8da', '#d9c2a8'], 2], ['185 187 190', 'caravista', '#d3a783', '#d08a66'],
    ['80', 'blanco', '#efece6', '#f3f1ec', ['#b0583f', '#efe6d8'], 5], ['83 85', 'caravista', '#cf7d4c', '#d98a58', ['#efe6d8', '#b0583f'], 2],
    ['288 290 292', 'caravista', '#b08270', '#b98a78'], ['336', 'caravista', '#d3b284', '#e09a74'],
  ];
  // y las que no se han mirado, con los colores que se repiten en su barrio: ladrillo claro, salmón y blanco en el Puerto; cremas y tostados en Canet
  const BARRIO = { puerto: ['#c99b70', '#cf9a7c', '#b9835f', '#dcc096', '#e9e4da', '#d3a783', '#bd7f6c', '#d9b98a', '#c27a55', '#e2cfae'],
    canet: ['#e3cda4', '#e9e2d4', '#d8a684', '#dcbf9c', '#e6d6bc', '#c9a070', '#ddd0bf', '#e0b978', '#cf9172', '#ece6da'] };
  const TOL = [['#efe8da', '#d9c9a8'], ['#2f8a6b', '#efe8da'], ['#c9beaa', '#efe8da'], ['#3f6fa8', '#efe8da'], ['#b5583f', '#f0e6dc']];
  // los bares vistos al pie de esas fincas, como los de plazas.js: sin sus nombres, con sus colores y su terraza
  const BARES = [
    [[[889.1, 463.8], [880.7, 492.5]], 0.6, 11.4, 'RESTAURANTE', [0xe9dfca, 0x6b2420, 0x5d1f20, '#5d1f20', '#f3e2bd'], 'blanca', 3.3],
    [[[827.2, 425.4], [843, 377]], 38.5, 50, 'BAR · CAFETERÍA', [0x2b2c2e, 0x17181a, 0x17181a, '#17181a', '#f2f0ea'], 'blanca', 4.1],
    [[[929, 498.2], [932.9, 486.5]], 0.6, 11.6, 'TAPAS', [0xe6e1d8, 0x9a8f84, 0x8e2b25, '#8e2b25', '#fbf2dc'], 'sombrillas', 5.4],
    [[[937, 474.7], [941.2, 463.1]], 0.6, 11.6, 'RESTAURANTE', [0x2f3236, 0x17181a, 0x1d4f8f, '#b3302a', '#f7f3ea'], 'madera', 4.6],
    ...BARESC,   // los demás, en bares-calle.js
  ];
  const aparca = (x, z) => BARES.some(([[p, q], a, b, , , t, o]) => {   // ¿aparcaría encima de una terraza?
    if (!t) return false;
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), tx = (q[0] - p[0]) / L, tz = (q[1] - p[1]) / L, dx = x - p[0], dz = z - p[1], u = dx * tx + dz * tz, v = dz * tx - dx * tz;
    return u > a - 2.6 && u < b + 2.6 && v > 0 && v < o + 1.3;
  });
  // ---- dónde cae cada edificio
  const EDI = [];
  for (let q = 0; q < B.length;) {
    const n = B[q], f = B[q + 1] & 255, s = B[q + 1] >> 8 & 63, P = [];
    q += 2;
    for (let i = 0; i < n; i++) P.push([B[q++] / 10, B[q++] / 10]);
    EDI.push({ P, f, s, c: cajaDe(P) });
  }
  const en = (x, z) => EDI.flatMap((e, i) => (x > e.c[0] && x < e.c[1] && z > e.c[2] && z < e.c[3] && CASAS.dentro(e.P, x, z) ? [i] : []));
  for (let i = CASASP.DESDE; i < EDI.length; i++) {
    const { f, s, c } = EDI[i], x = (c[0] + c[1]) / 2, k = Math.abs(Math.round(c[0] * 3 + c[2] * 7)) % PUEBLO.length;
    if (x > 300 && x < 1700 && f < 4) FIN[i] ||= { kind: /^#(c4|c9|b9|cf|b5)/.test(PUEBLO[k]) && !FLOJO ? 'casaL' : 'casa', col: rgb(PUEBLO[k]) };
    else if (x < -1000 && x > -1300) FIN[i] ||= { kind: 'casa', col: rgb('#e0a684'), rail: [0.93, 0.88, 0.78], aw: [[0.9, 0.86, 0.76], [0.9, 0.86, 0.76]], ad: 2, bal: 1 };
    else if (x > 1700) FIN[i] ||= { kind: 'nave', baja: 1 };
    else if (x > -450 && x < 130) FIN[i] ||= { kind: 'nave', baja: 1, col: rgb(CHAPA[k % CHAPA.length]) };   // las casetas de la huerta
  }
  // en las calles de dentro del Puerto los bajos son garajes, persianas y portales, y los balcones van sueltos
  const deCalle = c => (c[1] > 300 && c[2] > 300 ? { pers: true, sueltos: 6.2 } : {});
  for (const [l, kind, col, rail, aw, ad = 2] of VISTAS) for (const r of l.split(' ')) {
    const [a, b = a] = r.split('-').map(Number);
    for (let i = a; i <= b; i++) {
      if (FIN[i]) continue;   // las de la avenida y las plazas ya tienen lo suyo
      FIN[i] = { kind, col: rgb(col), bal: true, ...deCalle(EDI[i].c), ...(rail && { rail: rgb(rail) }), ...(aw && { aw: aw.map(rgb), ad }) };
    }
  }
  // todas las demás, con el color mirado en su calle (fachadas-datos.js); el tipo de pared sale del color: ladrillo, blanco o enlucido
  const tipoDe = (c, f, s, pueblo) => {
    const k = new T.Color(c).getHSL({}, T.SRGBColorSpace), lad = k.h < 0.09 && k.s > 0.3 && k.l < 0.64;
    if (pueblo) return lad && !FLOJO ? 'casaL' : 'casa';
    return f < 3 ? 'villa' : f > 10 ? 'torre' : lad ? 'caravista' : k.l > 0.84 ? 'blanco' : s % 2 ? 'crema' : 'gris';
  };
  for (const [l, col, rail, aw, ad = 2] of COLORES) for (const r of l.split(' ')) {
    const [a, b = a] = r.split('-').map(Number);
    for (let i = a; i <= b; i++) {
      const { f, s, c } = EDI[i], ya = FIN[i], x = (c[0] + c[1]) / 2;
      if (ya && MIRADAS.has(i) && !ya.col && !CALLEMOTO.LOC[i] && /^(ocre|crema|gris|blanco|ladrillo|salmon)$/.test(ya.kind))
        Object.assign(ya, { kind: tipoDe(col, Math.max(3, f), s), col: rgb(col) }, rail && { rail: rgb(rail) });
      if (ya && !/^casaL?$/.test(ya.kind) || s === 39 && x > 1500) continue;   // las de VISTAS y la avenida, y las naves, se quedan como están
      FIN[i] = { ...ya, kind: tipoDe(col, f, s, !!ya), col: rgb(col), ...(f > 2 && !ya && { bal: true, ...deCalle(c) }),
        ...(rail && { rail: rgb(rail) }), ...(aw && { aw: aw.map(rgb), ad }) };
    }
  }
  const TIPOS = ['crema', 'gris', 'caravista', 'blanco', 'caravista'];
  for (let i = 0; i < CASASP.DESDE; i++) {
    const { f, s, c } = EDI[i], x = (c[0] + c[1]) / 2, l = x > 250 ? BARRIO.puerto : BARRIO.canet, k = s * 7 + f;
    if (FIN[i] || f < 3 || f > 10 || s === 39 && x > 1500) continue;
    FIN[i] = { kind: TIPOS[k % 5], col: rgb(l[k % l.length]), aw: TOL[k % TOL.length].map(rgb), ad: 3, ...deCalle(c) };
  }
  return { en, EDI, BARES, aparca };
})();
