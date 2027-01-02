'use strict';
// =====================================================================================
//  LAS CASAS DEL INTERIOR DE CANET: en mapa.js solo estaban los edificios altos y los de cerca de la playa. Aquí se suman las casas,
//  los adosados y los bajos que faltaban (casas-datos.js), con su contorno, sus plantas y su tejado de verdad.
//
//  tierra.js las levanta con las demás: B son todos los edificios (los de siempre delante, para que nadie cambie de número) y TV y TI,
//  los tejados. Aquí se apunta también su hueco en el suelo, para que ni la gente ni los coches las atraviesen.
// =====================================================================================
const CASAS = (() => {
  const D = CASAS_DATA, { i16, u32 } = URB, junta = (T_, a, b) => {
    const o = new T_(a.length + b.length);
    o.set(a);
    o.set(b, a.length);
    return o;
  };
  const N = i16(D.b), v0 = i16(URB.D.tej.v), i0 = u32(URB.D.tej.i), q = u32(D.tq);
  const B = junta(Int16Array, TERR.B, N), TV = junta(Int16Array, v0, i16(D.tv)), TI = junta(Uint32Array, i0, u32(D.ti).map(i => i + v0.length / 3));
  for (let i = 0, a = 0; i < q.length; i += 4) {
    const c = [q[i + 2] & 255, q[i + 2] >> 8 & 255, q[i + 3]].map(v => v / 255);
    URB.roof.set(q[i], { a: i0.length + a * 3, b: i0.length + q[i + 1] * 3, c });
    a = q[i + 1];
  }
  const dentro = (P, x, z) => {
    let d = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [a, b] = P[i], [c, e] = P[j];
      if ((b > z) !== (e > z) && x < (c - a) * (z - b) / (e - b) + a) d = !d;
    }
    return d;
  };
  // El Catastro apunta también garajes bajo tierra, aparcamientos, piscinas y pistas como si fueran casas de una planta. Estas se han visto una a una en la
  // foto aérea y no son casas: ni se levantan ni ocupan suelo. Siguen en la lista, para que las demás no cambien de número (casas-puerto.js añade las suyas).
  const SOBRAN = new Set([1310, 1311, 1312, 1313, 1314, 1315, 1602, 1791, 2753, 2754, 2756, 2758, 2759, 2760, 2761, 2762, 2863, 3710,   // calles y aparcamientos
    1224, 1247, 1535, 1536, 1574, 2363, 1172, 1823, 2401, 2806]);   // piscinas, pistas y un jardín
  let num = 0;
  for (let q = 0; q < TERR.B.length; num++) q += 2 + TERR.B[q] * 2;
  // el suelo va en casillas de 2 m; la calzada y la acera se quedan como estaban
  function tapa(P) {
    const [x0, x1, z0, z1] = cajaDe(P).map((v, i) => Math.floor((v - (i < 2 ? TERR.x0 : TERR.z0)) / 2));
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) {
      const x = TERR.x0 + i * 2 + 1, z = TERR.z0 + j * 2 + 1, c = URB.cls(x, z);
      if (j >= 0 && j < TERR.CZ && i >= 0 && i < TERR.CX && c !== 1 && c !== 2 && dentro(P, x, z)) TERR.C[j * TERR.CX + i] = G_.BUILD;
    }
  }
  for (let k = 0; k < N.length; num++) {
    const n = N[k], P = [];
    k += 2;
    for (let i = 0; i < n; i++) P.push([N[k++] / 10, N[k++] / 10]);
    if (!SOBRAN.has(num)) tapa(P);
  }
  const O = { B, TV, TI, dentro, tapa, SOBRAN };
  O.cuantos = () => { let n = 0; for (let q = 0; q < O.B.length; n++) q += 2 + O.B[q] * 2; return n; };
  O.une = (E, n0, sobra) => {   // más casas con sus tejados, desde el número n0 (casas-puerto.js); las que sobran no ocupan suelo
    const M = i16(E.b), r = u32(E.tq), iv = O.TV.length / 3, it = O.TI.length;
    O.B = junta(Int16Array, O.B, M);
    O.TV = junta(Int16Array, O.TV, i16(E.tv));
    O.TI = junta(Uint32Array, O.TI, u32(E.ti).map(i => i + iv));
    for (let i = 0, a = 0; i < r.length; i += 4) {
      URB.roof.set(n0 + r[i], { a: it + a * 3, b: it + r[i + 1] * 3, c: [r[i + 2] & 255, r[i + 2] >> 8 & 255, r[i + 3]].map(v => v / 255) });
      a = r[i + 1];
    }
    for (let k = 0, i = n0; k < M.length; i++) {
      const n = M[k], P = [];
      k += 2;
      for (let j = 0; j < n; j++) P.push([M[k++] / 10, M[k++] / 10]);
      if (!sobra || !sobra(P, i)) tapa(P);
    }
  };
  O.mas = L => {   // más casas, sin tejado de teja: [contorno, plantas, color] (muelle-plano.js)
    O.B = junta(Int16Array, O.B, Int16Array.from(L.flatMap(([P, pl, sd]) => [P.length, pl | sd << 8, ...P.flat().map(v => Math.round(v * 10))])));
    for (const [P] of L) tapa(P);
  };
  return O;
})();
