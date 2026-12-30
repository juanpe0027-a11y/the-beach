'use strict';
// =====================================================================================
//  LA EXPLANADA DE LOS PARAMOTORES: dónde está, dónde va aparcado cada uno y dónde no puede crecer nada (tierra.js lo pregunta).
//  Está en el campo de tierra que hay detrás del minigolf, junto al cruce de caminos. Se despega hacia el mar.
//  El dibujo (la tierra pisada, las marcas de cal y la manga de viento) lo hace paramotor.js.
// =====================================================================================
const CAMPOV = (() => {
  const X = -122, Z = 398, U = 38, V = 27, PLAZA = 12.4;   // el centro y la media medida; lo que hay de un paramotor a otro
  const SITIOS = [0, 1, 2, 3, 4].map(i => ({ x: X + (i - 2) * PLAZA, z: Z + 6 + Math.abs(i - 2) * 0.9, h: -Math.PI / 2 }));
  // dentro: de 0 (fuera) a 1 (en medio); el borde es redondo
  const borde = (x, z) => 1 - Math.pow(Math.abs((x - X) / U), 3) - Math.pow(Math.abs((z - Z) / V), 3);
  const dentro = (x, z) => borde(x, z) > 0;
  const libre = (x, z) => dentro(x, z) || Math.abs(x - X) < 32 && z > 322 && z <= Z;   // y la pista, hasta el minigolf
  return { X, Z, U, V, SITIOS, borde, dentro, libre };
})();
