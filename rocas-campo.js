'use strict';
// =====================================================================================
//  EL CAMPO DE ROCAS, donde trepan los todoterrenos: dónde está, por dónde va el camino y dónde no puede crecer nada (tierra.js lo pregunta).
//  Está en el descampado de detrás del minigolf, hacia el mar de los paramotores. Las piedras y lo que se ve las hace rocas.js; los coches, trepador.js.
//  Dentro se mide en [u, v]: metros desde el centro, hacia el sur y hacia tierra.
// =====================================================================================
const ROCAM = (() => {
  const X = -154, Z = 279, U = 34, V = 41;
  // el camino, de la salida a la meta
  const P = [[18, -31], [9, -31.5], [-2, -31], [-12, -30.5], [-19, -27], [-21, -20], [-21, -12], [-21, -4], [-21, 4], [-21, 12], [-20, 20], [-15, 27.5], [-8, 30],
    [0, 30], [6, 27.5], [8, 21], [7.5, 14], [6, 8], [5.5, 2], [8, -5], [13, -12], [20, -17]];
  const SITIOS = [{ x: X + 22.5, z: Z - 23.5, h: -2.6 }, { x: X + 25, z: Z - 27.5, h: -2.6 }];   // los dos coches, mirando a la salida
  const SITIO3 = { x: X + 27.3, z: Z - 20.6, h: -2.6 };   // el escarabajo, detrás de ellos; aparte, para que las piedras no cambien de sitio
  const ARGOLLAS = [[-27, 5.5], [-14.6, 3.5], [-4.5, 8], [13.5, 15], [6.4, 9.5], [-13, -18], [-21, 27.5]];   // donde engancha el cabrestante: arriba de las paredes
  // de 0 (fuera) a 1 (en medio); el borde es redondo
  const borde = (x, z) => 1 - Math.pow(Math.abs((x - X) / U), 2.6) - Math.pow(Math.abs((z - Z) / V), 2.6);
  const dentro = (x, z) => Math.abs(x - X) < U && Math.abs(z - Z) < V && borde(x, z) > 0;
  return { X, Z, U, V, P, SITIOS, SITIO3, ARGOLLAS, borde, dentro, libre: dentro };
})();
