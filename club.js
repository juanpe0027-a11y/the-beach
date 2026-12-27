'use strict';
// =====================================================================================
//  EL RECINTO DEL NÁUTICO: por dónde va el muro y dónde están las puertas (siempre abiertas), y el suelo de dentro, llano hasta el muro.
//  Sacado de la foto aérea y de las capturas de Juanpe. Va después de calles.js y antes de tierra.js: aquí se nivela el relieve y se marca
//  por dónde no se pasa (cuadrícula de calles.js, clase 3). Lo que se ve lo dibuja club-dibujo.js.
// =====================================================================================
const CLUB = (() => {
  const Y = 2.24;   // la altura del patio: la del hormigón de los muelles
  // las puertas: centro, media anchura y hacia dónde se mira al salir
  const PERROS_ = { x: -436.3, z: -74, m: 2.7, a: 0.123 };
  const PUERTA = [{ x: -600.3, z: -16, m: 4.1 }, { x: -666.1, z: -3.6, m: 3.5 }];
  // el muro que da a la playa de perros, de sur a norte, partido por su puerta; y el del otro lado, partido por la escalera
  const LEV = [[-432.4, -30], [-434.2, -57], [-437.4, -82.9], [-441.3, -110.8], [-444.9, -132.3], [-454.6, -136.6], [-461, -145.2], [-463.2, -171], [-463.6, -188]];
  const PON = [[-727.7, -10.8], [-730.9, -46.3], [-739.5, -115], [-731.5, -135.5], [-736.7, -188], [-737.4, -198], [-733.7, -211.4]];
  const DIQ = [[-733.7, -211.4], [-686.8, -221.5], [-639.5, -233.4], [-596.5, -243.7], [-551.4, -251], [-510.5, -258.1], [-466.4, -266.2]];
  const cruza = (P, k, v) => {   // en una línea que avanza siempre por la coordenada k, cuánto vale la otra
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i];
      if ((a[k] - v) * (b[k] - v) <= 0 && a[k] !== b[k]) return a[1 - k] + (b[1 - k] - a[1 - k]) * (v - a[k]) / (b[k] - a[k]);
    }
    return null;
  };
  const parte = (P, x, z, m) => {   // la línea, con un hueco de media anchura m en el punto dado
    const A = [], B = [];
    let paso = false;
    for (let i = 0; i < P.length; i++) {
      if (i) {
        const [a, b] = P[i - 1], [c, d] = P[i], L = Math.hypot(c - a, d - b), u = (c - a) / L, v = (d - b) / L, t = (x - a) * u + (z - b) * v;
        if (!paso && t > 0 && t < L && Math.abs((z - b) * u - (x - a) * v) < 1.5) {
          A.push([a + u * (t - m), b + v * (t - m)]);
          B.push([a + u * (t + m), b + v * (t + m)]);
          paso = true;
        }
      }
      (paso ? B : A).push(P[i]);
    }
    return paso ? [A, B] : [A];
  };
  const LINEAS = [
    ...parte(LEV, PERROS_.x, PERROS_.z, PERROS_.m).map(p => ({ k: 'muro', p })),
    ...parte(PON, -738.2, -105, 1.3).map(p => ({ k: 'muro', p })),
    { k: 'dique', p: DIQ },
    { k: 'verja', p: [[-727.7, -10.8], [-711.5, -12.2]] },
    { k: 'verja', p: [[-695.5, -1.9], [-670, -5.1]] },
    { k: 'verja', p: [[-662.2, -2], [-640, -7], [-612.5, -10.2], [-604.6, -15.6]] },
    { k: 'verja', p: [[-596, -15.6], [-595.4, -13.7], [-538, -18.6], [-470.5, -24.4]] },
  ];

  // ---- el relieve: dentro, llano; al otro lado del muro, la arena baja como siempre
  const lim = z => [cruza(PON, 1, z), cruza(LEV, 1, z)], fondo = x => cruza(DIQ, 0, x);
  const dentro = (x, z, m = 0) => {
    if (z < -186) { const q = fondo(x); return q !== null && z > q - m && z < q + 26; }
    if (z > -10) return false;
    const [a, b] = lim(z);
    return a !== null && b !== null && x > a - m && x < b + m;
  };
  for (let j = 0; j < TERR.NZ; j++) for (let i = 0; i < TERR.NX; i++) {
    const x = TERR.x0 + i * 4, z = TERR.z0 + j * 4, k = j * TERR.NX + i;
    if (x < -745 || x > -425 || z < -270 || z > -8) continue;
    const h = TERR.H[k] * 0.04 - 3, dq = z < -186;
    if (dentro(x, z, 3) && (dq ? z < fondo(x) + 10 : h > 0.6 && h < Y)) TERR.H[k] = Math.round((Y + 3) / 0.04);
  }
  // y el suelo es firme: ni arena ni rocas
  for (let x = -743; x < -430; x += 2) for (let z = -267; z < -10; z += 2) {
    if (!dentro(x, z) || marAt(x, z)) continue;
    const k = Math.floor((z - TERR.z0) / 2) * TERR.CX + Math.floor((x - TERR.x0) / 2);
    if (TERR.C[k] === G_.SAND || TERR.C[k] === G_.ROCK) TERR.C[k] = G_.QUAY;
  }
  for (const { p } of LINEAS) for (let i = 1; i < p.length; i++) {
    const [a, b] = p[i - 1], [c, d] = p[i], n = Math.ceil(Math.hypot(c - a, d - b) / 0.25);
    for (let q = 0; q <= n; q++) URB.inCell(a + (c - a) * q / n, b + (d - b) * q / n, 3);
  }
  // el campo de césped de al lado del restaurante: ahí no hay árboles
  const campo = (x, z) => x > -502 && x < -468 && z > -47 && z < -25;
  return { Y, LINEAS, PERROS: PERROS_, PUERTA, LEV, PON, DIQ, lim, fondo, dentro, campo };
})();
