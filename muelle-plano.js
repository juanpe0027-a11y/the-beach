'use strict';
// =====================================================================================
//  EL MUELLE DE TIERRA ADENTRO, el plano: el trozo de puerto que hay detrás de la dársena, con sus rotondas, sus naves y la vía del tren.
//  Aquí solo hay medidas (sacadas de la ortofoto del IGN); el suelo y las naves los pone muelle-nuevo.js, y la vía y la puerta, muelle-tren.js.
//  Lo usan borde.js (por dónde va la valla), muelle.js (las carreteras de los camiones), tierra.js (las palmeras) y casas.js (las casas de la avenida).
// =====================================================================================
const PLANOM = (() => {
  // del sistema del muelle del fondo al mapa: a, metros a lo largo del muelle; b, metros tierra adentro
  const P = (a, b) => [1678.5 + 0.945 * a - 0.327 * b, 634 + 0.327 * a + 0.945 * b], RUMBO = Math.atan2(0.327, 0.945);
  // la valla: desde la avenida, por detrás de las rotondas, hasta la del sur
  const VALLA = [[1474, 633], [1474, 1010], [1790, 1010], [1890, 1030], [1960, 1047], [2020, 1067], [2030, 1105], [2165, 1105], [2190, 1060]];
  // las puertas de los camiones: [x, z, media anchura, rumbo de la valla], y por dónde pasa el tren
  const PUERTA = [[1498, 1010, 7, 0], [1783.5, 1010, 9, 0], [2297, 1060, 9, 0]], PASO = [[1474, 700.5, 4], [2368, 1060, 5]];
  // las carreteras de los camiones, de lejos a cerca
  const VIAS = [[[1492, 1273], [1498, 1010], [1505, 985], [1531, 950], [1536, 930], [1525, 903], [1545, 815], [1550, 757], [1551, 720], [1558, 640]],
    [[1656, 1656], [1735, 1200], [1783.5, 1010], [1795, 965], [1779, 880], [1780, 795], [1797, 752]],
    [[2010, 1777], [2235, 1250], [2296, 1062], [2334, 1042], [2342, 985], [2336, 930], [2314, 885]]];
  // la vía: llega entre las casas de la avenida, cruza la carretera y va pegada a ella hasta la puerta del alto horno; por el otro lado sigue hasta salir del mapa
  const VIA = [[1370, 672], [1430, 689], [1474, 700.5], [1520, 713], [1560, 720], [1600, 725], [1632, 727], [1662, 733], [1689, 751], [1706, 785], [1723, 821], [1753, 849], [1800, 868], [1848, 882.5],
    P(262, 177), P(290, 177), P(350, 177), P(420, 177), P(520, 177), P(620, 177), P(700, 177), P(780, 177), P(860, 177)];
  const HORNO = { a: 280, b: 177, L: 64, W: 22 };   // la nave de ladrillo que atraviesa: empieza en a y mide L de largo y W de ancho
  // dónde cruza cada calle: [x, z, media anchura de la calle]
  const CRUCES = [[1497, 706.7, 9], [1551, 719, 6], [1656, 731.5, 9], [1779, 860, 7], [P(396, 177)[0], P(396, 177)[1], 7], [P(505, 177)[0], P(505, 177)[1], 16], [2333, 1048, 8]];
  // las naves: contorno (las dos primeras esquinas, el lado de la cumbrera), altura, aguas del tejado, color y tipo
  const NAVES = [
    { P: [[1575.8, 793], [1534.6, 910], [1610, 935], [1647, 817.6]], h: 9, n: 4, c: 0xc3c8c8, t: 0xaeb4b6 },
    { P: [P(487, 78), P(487, 146), P(526, 146), P(526, 78)].reverse(), h: 10, n: 1, c: 0xe6e6e1, t: 0xe9e9e4 },
    { P: [P(530, 78), P(530, 146), P(599, 146), P(599, 78)].reverse(), h: 10.5, n: 2, c: 0xe9e8e3, t: 0xecebe6 },
    { P: [[2324, 918], [2273.8, 901], [2261, 940], [2311.6, 962]], h: 8.5, n: 1, c: 0xdfe2e0, t: 0xe4e6e3 },
    { P: [[2305, 963], [2250.7, 943.6], [2231.8, 981], [2284, 1003]], h: 8.5, n: 1, c: 0xe3e3de, t: 0xe9e9e4 },
  ];
  // las casas de la avenida y las oficinas del muelle, para tierra.js: contorno, plantas y color
  const CASAS_ = [];
  [[640, 649], [649, 658], [658, 668], [668, 676], [676, 686], [707, 717], [717, 726], [726, 737], [737, 746], [746, 757], [757, 766], [766, 776], [776, 787], [787, 798]].forEach(([a, b], i) => {
    const f = 11 + (i * 7) % 4;
    CASAS_.push([[[1468, a], [1468, b], [1468 - f, b], [1468 - f, a]], [2, 3, 2, 2, 4][i % 5], [1, 9, 3, 14, 0, 8, 22][i % 7]]);
  });
  const OFI = [[1809, 770], [1910.5, 808.7], [1905, 825], [1803.4, 787.7]], TALLER = [[1801, 791], [1854, 813], [1849.6, 831], [1795, 812]];
  CASAS_.push([OFI, 3, 3], [TALLER, 2, 39]);
  // las palmeras de la rotonda de la avenida y los árboles sueltos de la foto: [x, z, radio de la copa]
  const PALMAS = [[1492, 668], [1501, 668], [1492, 680], [1501, 680], [1596, 671], [1604, 677], [1600, 682]].map(([x, z], i) => ({ x, z, wash: i < 4 }));
  const ARBOLES = [];
  for (let x = 1560; x < 1752; x += 9.5) ARBOLES.push([x, 984.4, 1.5 + (x * 7 % 10) / 12]);   // la mediana de la avenida de abajo
  for (let z = 806; z < 905; z += 8.6) ARBOLES.push([1487.5, z, 2 + (z * 3 % 10) / 10]);
  ARBOLES.push([1915, 991, 4], [1925, 997, 3.6], [1978, 989, 4.6], [1945, 1003, 3], [2061, 1062, 3.6], [2064, 1080, 3], [1528, 975, 3.4], [1519, 979, 3.6], [1574, 977, 3], [1590, 935, 2.8], [1602, 939, 2.8],
    [2091, 991, 2.6], [2082, 988, 2.2], [1610, 795, 2], [1597, 912, 1.8], [2098, 1047, 3], [2160, 1058, 3]);
  return { P, RUMBO, VALLA, PUERTA, PASO, VIAS, VIA, HORNO, CRUCES, NAVES, CASAS: CASAS_, OFI, TALLER, PALMAS, ARBOLES, AH: [1841, 988], FOTO: [1440, 633, 2360, 1120] };
})();
CASAS.mas(PLANOM.CASAS);
