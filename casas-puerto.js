'use strict';
// =====================================================================================
//  LOS EDIFICIOS QUE FALTABAN: las casas de pueblo del Puerto tierra adentro, las del lado de Almardà, las dos fincas curvas de Canet y las naves sueltas
//  (casas-puerto-datos.js, del Catastro y de la foto aérea). Van detrás de todos los demás, para que ninguno cambie de número: el primero es DESDE.
//  Va después de muelle-plano.js, que también añade edificios. De qué color es cada uno lo dice fachadas.js; los levanta tierra.js.
// =====================================================================================
const CASASP = (() => {
  const DESDE = CASAS.cuantos();
  // el solar del circuito de derrapes, que va mucho después (drift-pista.js): las esquinas de su valla
  const SOLAR = [[1521, 397], [1527, 425], [1529, 470], [1526.5, 512], [1521, 555], [1514, 594], [1545, 594], [1564, 541], [1574, 513], [1593, 461], [1603, 402]];
  // El Catastro no sabe nada de los circuitos: la casa que pisa la calle de las minimotos (con su valla), la pista de buggys o el solar no se levanta ni
  // estorba. Se queda en la lista, para que las demás no cambien de número.
  const SOBRAN = CASAS.SOBRAN, pisa = (x, z) => MCIR.en(x, z, 0.35) || MCIR.enPQ(x, z) || TRAZO.libre(x, z, 1) || CASAS.dentro(SOLAR, x, z);
  const sobra = (P, i) => {
    const si = P.some(([a, b], j) => {
      const [c, d] = P[(j + 1) % P.length], n = Math.ceil(Math.hypot(c - a, d - b) / 0.4) || 1;
      for (let t = 0; t < n; t++) if (pisa(a + (c - a) * t / n, b + (d - b) * t / n)) return true;
      return false;
    });
    if (si) SOBRAN.add(i);
    return SOBRAN.has(i);
  };
  CASAS.une(CASASP_DATA, DESDE, sobra);
  return { DESDE, HASTA: CASAS.cuantos(), SOLAR, SOBRAN };
})();
