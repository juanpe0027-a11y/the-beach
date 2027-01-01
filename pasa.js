'use strict';
// =====================================================================================
//  SALTARSE LA ANIMACIÓN: mientras el muñeco hace algo él solo (se sube a un coche, a una moto o al paramotor, empuja la moto de agua, sale a la
//  arena y recoge la cometa, trepa al Pantalán, se coloca para la cucaña, se pone el equipo de buceo…) sale el botón SALTAR donde el de correr.
//  No se inventa el final: da de golpe los mismos pasos que daría la animación, así que acaba igual. En el teclado, Espacio.
//  De camino al agua ya está el de salida.js (AL AGUA). Una actividad con ficha lo pide con solo: () => true mientras vaya sola.
//  En una partida no se salta nada: todos tardan lo mismo en echar la moto al agua o en levantar la cometa.
//    PASA.va()  ¿hay algo que saltarse?      PASA.ya()  se lo salta
// =====================================================================================
const PASA = (() => {
  const FASES = new Set(['glide', 'up', 'kite', 'drop', 'go', 'pick', 'launch', 'in', 'mount', 'geton', 'push', 'flip', 'sit', 'off', 'arrest']);
  const MUELLE = new Set(['moor', 'hop', 'swim', 'climb', 'over', 'back', 'board']), PASO = 1 / 30, TOPE = 90, ESPERA = 0.3;
  let t = 0, ve = false, libre = false, mio = false;

  function va() {
    if (!GAME.running || R.state !== 'walk' || PARTIDA.juega || SALIDA.va()) return false;
    const F = ficha();
    if (F) return !!(F.solo && F.solo());
    return PL.on ? MUELLE.has(PL.s) : FASES.has(WK.ph);
  }
  function ya() {
    const son = SFX.on, S = readSticks();
    SFX.on = false;   // un minuto de pisadas a la vez sería un estruendo
    try {
      for (let q = 0; q < TOPE && va(); q += PASO) updateWalk(PASO, S);
    } finally { SFX.on = son; }
    for (const M of [WK.bd, WK.wg]) if (M) M.d = 0;   // el material, ya en su sitio
    WK.press = WK.pe = true;
    if (R.state !== 'walk' || ficha() && !ficha().ojos) return;
    Object.assign(WK, { look: null, camT: 9 });
    camWalk(9);
  }

  // solo vale si el dedo se ha puesto en él, no si es el mismo toque de antes que se levanta
  const b = document.createElement('button');
  b.id = 'bPasa';
  b.textContent = 'Saltar';
  ICO.fondo(b, 'player-skip-forward');
  $('hud').appendChild(b);
  b.addEventListener('pointerdown', e => { e.stopPropagation(); mio = true; });
  b.onclick = () => { b.blur(); if (mio && va()) ya(); mio = false; };

  function tick(dt) {
    t = va() ? t + dt : 0;
    const v = t > ESPERA;
    if (v !== ve) { ve = v; libre = false; $('hud').classList.toggle('pasa', v); }
    if (!v) return;
    if (!IN.kb.Space) libre = true; else if (libre) { libre = false; ya(); }
  }
  return { va, ya, tick };
})();
