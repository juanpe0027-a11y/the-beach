'use strict';
// =====================================================================================
//  LAS MOTOS DE AGUA DE MÁS PARA EL RESCATE (rescate-partida.js): una por persona en cada playa, en fila junto a la de siempre y cada una en su remolque.
//  Solo existen en la página de una partida: van al final de CARS, esperan escondidas y se sacan al empezar, tantas como gente haya en cada equipo.
//  El dibujo es una copia de la moto de esa playa: comparte las piezas y casi no gasta memoria.
//    saca(e, n): que en la playa e haya n · de(e): las que hay, con la de siempre la primera · guarda(): las de más, fuera
// =====================================================================================
const RESMOT = (() => {
  const MAX = 4, FUERA = 6100, PASOS = [[-4.4, 4, 8], [4, 8, -4.4]];   // al otro lado del cartel de la playa
  const L = [[], []], hay = [1, 1];
  if (SALA_P) for (const e of [0, 1]) for (let k = 0; k < MAX - 1; k++) {
    const x = MOTOS[e].home.x + PASOS[e][k], home = { x, z: shoreZ(x) + 13, h: MOTOS[e].home.h }, c = mkCar({ x: -900 + (e * 3 + k) * 9, z: FUERA, h: 0 }, MOTO_K);
    Object.assign(c, { home, vy: 0, air: false, lean: 0, say: 0, fold: 1, onT: false, tr2: { x: c.x, z: c.z, h: 0 },
      m: { g: new T.Group(), wheels: [], swm: new T.Group(), quad: true, dress() {} } });
    L[e].push(c);
  }
  // por turnos, para que el número de cada una no dependa de cuántas se usen
  for (let k = 0; k < MAX - 1; k++) for (const e of [0, 1]) if (L[e][k]) CARS.push(L[e][k]);
  function copia(de) {
    const g = de.g.clone(true), i = o => de.g.children.indexOf(o);
    scene.add(g);
    return { ...de, g, swm: g.children[i(de.swm)], sled: g.children[i(de.sled)], hk: 0 };
  }
  function dibuja(c, e) {
    if (c.ya) return;
    c.ya = true;
    c.m = copia(MOTOS[e].m);
    c.trl = MOTOS[e].trl.clone(true);
    scene.add(c.trl);
  }
  const libre = c => !c.who && !(CAR === c && inCar());
  function saca(e, n) {
    hay[e] = clamp(n, 1, MAX);
    L[e].forEach((c, k) => {
      if (k >= hay[e] - 1) { if (libre(c)) lejos(c, e * 3 + k); return; }
      dibuja(c, e);
      c.m.g.visible = c.trl.visible = true;
      if (libre(c) && Math.abs(c.z - FUERA) < 50) { c.npc = 0; motoHome([c]); }
    });
  }
  function lejos(c, i) {
    Object.assign(c, { x: -900 + i * 9, z: FUERA, v: 0, used: false, tgt: null, onT: false });
    c.m.g.visible = false;
    if (c.trl) c.trl.visible = false;
  }
  const guarda = () => { for (const e of [0, 1]) saca(e, 1); };
  return { saca, guarda, de: e => [MOTOS[e], ...L[e].slice(0, hay[e] - 1)], L };
})();
window.__RMO = RESMOT;   // hasta que no está esto, no empieza un rescate (partida.js)
