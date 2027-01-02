'use strict';
// =====================================================================================
//  LOS EDIFICIOS QUE FALTABAN: las casas de pueblo del Puerto tierra adentro, las del lado de Almardà, las dos fincas curvas de Canet y las naves sueltas
//  (casas-puerto-datos.js, del Catastro y de la foto aérea). Van detrás de todos los demás, para que ninguno cambie de número: el primero es DESDE.
//  Va después de muelle-plano.js, que también añade edificios. De qué color es cada uno lo dice fachadas.js; los levanta tierra.js.
// =====================================================================================
const CASASP = (() => {
  const DESDE = CASAS.cuantos();
  CASAS.une(CASASP_DATA, DESDE);
  return { DESDE, HASTA: CASAS.cuantos() };
})();
