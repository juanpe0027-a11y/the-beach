'use strict';
// =====================================================================================
//  ACTIVIDADES: la pantalla «¿Qué hacemos?». Tocas una y apareces allí, sin saber en qué parte del mapa está.
//  Se abre desde el inicio y desde la pausa. Los sitios son los mismos que al invitar al equipo (EQUIPO.ACTS y EQUIPO.ve) y salen del mapa.
//  Aquí están también los atajos de siempre: las olas (O), mar adentro (M) y la playa (B).
//  Para añadir una actividad: una línea en ACTS (equipo.js) y su nombre en ORDEN.
// =====================================================================================
const DESTINOS = (() => {
  // de donde estés, primero a pie en la arena: así se deja bien el barco o el vehículo que lleves
  const enTierra = f => () => {
    if (R.state === 'walk' && WK.ph !== 'free') {
      const p = [PLACES[0], PLACES[1]].sort((a, b) => Math.abs(a[1] - R.x) - Math.abs(b[1] - R.x))[0];
      landAt(p[1], p[2]);
    }
    f();
  };
  const ATAJOS = {
    olas: ['ripple', 'A las olas', enTierra(() => toWaves(false))],
    mar: ['wind', 'Mar adentro', enTierra(() => toOpenSea())],
    playa: ['beach', 'A la playa', enTierra(() => toBeach())],
  };
  const ORDEN = 'kite wing efoil surf sup kayak buceo wake olas velero pesca moto jeep quad futbol tenis basquet golf piscina buggy cross mini grua mar playa'.split(' ');
  const que = k => ATAJOS[k] || EQUIPO.ACTS[k];
  const caja = $('destinos').querySelector('.acts');
  caja.innerHTML = ORDEN.map(k => `<button data-k="${k}">${ICO.svg(que(k)[0])}${que(k)[1]}</button>`).join('');
  function ir(k) {
    if (PARTIDA.quieto()) return;
    if (ATAJOS[k]) EQUIPO.dentro(ATAJOS[k][2]);
    else EQUIPO.ve(k, R.x, R.z);
  }
  caja.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) ir(b.dataset.k);
  });
  $('iActs').onclick = $('paActs').onclick = () => MENUS.abre('destinos');
  $('destinos').querySelector('.cx').onclick = MENUS.cierra;
  return { ir, ORDEN };
})();
