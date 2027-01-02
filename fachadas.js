'use strict';
// =====================================================================================
//  LA FACHADA DE CADA EDIFICIO: de qué color es y qué lleva, mirando la calle. FIN (avenida.js) dice el tipo de pared (kind, los de tierra.js), las barandillas
//  y los toldos; aquí se añade col, el color de verdad de esa finca, que tiñe la pared.
//  · VISTAS: las fincas que se han mirado una a una, por un punto de dentro de su planta: [x, z, tipo, color, barandilla, toldos]
//  · las casas de pueblo que no se han mirado llevan uno de los colores de su barrio, siempre el mismo
//  Sin nombres ni rótulos. Va entre avenida.js y tierra.js.
// =====================================================================================
const FACHADAS = (() => {
  const FIN = AVENIDA.FIN, B = CASAS.B;
  const rgb = c => { const k = new T.Color(c); return [k.r, k.g, k.b]; };
  // los colores de las casas del Puerto: el ladrillo claro sobre todo, y enlucidos crema, blanco, ocre, salmón…
  const PUEBLO = ['#c49a72', '#ead9b4', '#c98f6a', '#f2eee4', '#d8b98a', '#b98560', '#e2a98a', '#efe3c8', '#cfa77c', '#f4f1ea', '#d9c7a4', '#b5674a', '#e8c9a0', '#dcd6ca'];
  const CHAPA = ['#d8d4c8', '#b9c0b8', '#cdb79a', '#a9b3b0', '#e4e0d6', '#b88a6a', '#9fae9a'];
  const VISTAS = [];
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
  for (const [x, z, kind, col, rail, aw, ad = 2] of VISTAS) for (const i of en(x, z)) {
    const a = FIN[i] && !FIN[i].deLejos ? FIN[i] : {};
    FIN[i] = { ...a, kind, col: col && rgb(col), ...(rail && { rail: rgb(rail) }), ...(aw && { aw: aw.map(rgb), ad }) };
  }
  return { en, EDI };
})();
