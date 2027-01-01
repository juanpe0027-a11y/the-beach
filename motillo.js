'use strict';
// =====================================================================================
//  LA MOTO PEQUEÑA NEGRA (motillo-modelo.js): cuatro en el parque de las minimotos, mezcladas con ellas (y cuatro minimotos más), y otras por las
//  calles de las dos clases, unas con alguien que las lleva y otras aparcadas. Con cualquiera se puede correr (K.mini) o irse por ahí.
//  Las del parque van en MINI.L: las usan también los rivales y vuelven solas si las dejas tiradas. Las de la calle son del tráfico
//  (trafico.js). Van al final de CARS, para no cambiar el número de las demás en la sala.
// =====================================================================================
const MOTILLO = (() => {
  const K = { ...COCHES.K2.moto, n: 'MOTO', mini: true, casco: true, l: 0.92, w: 0.24, ax: 0.59, tk: 0.28, r: MOTILLOMOD.RAD, seat: [-0.34, 0, 0], door: [-0.2, 0.7],
    vm: [17.5, 3, 8], ac: 5.6, agarra: 13, eng: 'ciclo', cam: 5.1, tumba: 0.66,
    quad: { hy: 0.89, hz: 0, fy: 0.3, fz: 0.21, fw: 0.265, ay: 1.07, az: 0.4, aw: 0.33, le: 0.06, kx: 0.15, cu: 0.6 } };
  const L = [0, 1, 2, 3].map(() => MINI.aparca(K, MOTILLOMOD.haz()));
  const mini = (a, b, n) => MINIMOD.haz(a, b, n);
  for (const [a, b, n] of [[0x0f9aa8, 0xf6f5f0, 18], [0xe8479b, 0x17191b, 3], [0x8fd12a, 0x1c2f52, 62], [0xf6f5f0, 0x1f55d6, 9]]) MINI.aparca(MINI.K, mini(a, b, n));
  // ---- por la calle, también mezcladas: [clase, recorrido, por dónde empieza, quién la lleva, y su sitio si está aparcada]
  const negra = () => [K, MOTILLOMOD.haz()], chica = (...c) => [MINI.K, mini(...c)];
  const CALLE = [[negra(), 'puerto', 0.68, 4], [negra(), 'canet', 0.26, 5], [negra(), 'paseo', 0.85, 3], [negra(), 'centro', 0.45, 6],
    [negra(), 'puerto', 0, 2, { x: 736, z: 286, h: 0.33 }], [negra(), 'puerto', 0, 1, { x: 1121, z: 463, h: 0.71 }],
    [negra(), 'canet', 0, 4, { x: -566, z: 282, h: -0.17 }], [negra(), 'paseo', 0, 5, { x: -522, z: 9.5, h: 3.11 }],
    [chica(0x1f55d6, 0xf2c21a, 12), 'puerto', 0.44, 3], [chica(0xf2c21a, 0x17191b, 25), 'canet', 0.88, 6], [chica(0xd8261c, 0xf6f5f0, 8), 'paseo', 0.2, 1],
    [chica(0x7a3fb0, 0xf6f5f0, 77), 'nautico', 0.35, 5],
    [chica(0x8fd12a, 0x17191b, 4), 'puerto', 0, 0, { x: 735.5, z: 287.4, h: 0.33 }], [chica(0xe4571b, 0xf6f5f0, 31), 'paseo', 0, 2, { x: -520, z: 9.5, h: 3.11 }]]
    .map(([[k, m], r, f, q, casa]) => TR.mete(k, m, r, f, q, casa));
  return { K, L, CALLE };
})();
window.__MOT = MOTILLO;
