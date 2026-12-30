'use strict';
// =====================================================================================
//  EL TELÓN: al pulsar JUGAR, una pantalla de carga hasta que la playa está de verdad lista. Lo que da parones al empezar (llegan los cuerpos
//  de los kiters de al lado, se preparan sus materiales, se buscan los caminos de los paseantes) pasa detrás, y con más prisa que jugando.
//  Se levanta cuando no queda nada pendiente y las imágenes salen a ritmo parejo; si algo tarda, a los TOPE segundos se entra igual.
//  Mientras aún faltan archivos (GAME.listo), espera: el tope cuenta desde que empieza a dibujarse.
// =====================================================================================
const TELON = (() => {
  const TOPE = 11, TOPE_PREVIA = 5, SEGUIDAS = 10;   // segundos, segundos e imágenes
  const info = { t: 0, peor: 0, motivo: '' }, d = document.createElement('div');
  let puesto = false, pinta = 0, t0 = 0, ant = 0, F = [], faltan = 0;
  d.id = 'telon';
  d.hidden = true;
  d.innerHTML = '<div class="logo"><div class="a">THE BEACH</div></div><div class="telCarga">Preparando la playa…<div class="loadbar"><i></i></div></div>';
  document.body.append(d);
  const barra = d.querySelector('i');
  loader.manager.onStart = loader.manager.onProgress = (u, van, son) => { faltan = son - van; };   // modelos y dibujos que se están descargando

  function echa() {
    puesto = true;
    pinta = 2;
    t0 = ant = 0;
    F = [];
    info.peor = 0;
    barra.style.width = '4%';
    d.classList.remove('sube');
    d.hidden = false;
  }
  function quita(motivo) {
    puesto = false;
    info.motivo = motivo;
    d.classList.add('sube');   // se va fundiendo (menus.css)
    setTimeout(() => { if (!puesto) d.hidden = true; }, 450);
    if (R.state === 'walk' && Math.hypot(R.x - BASE.x, R.z - BASE.z) > 80) return;   // ya se ha ido a otro sitio
    say('COGE TU MATERIAL<small>kite · wing foil · pádel surf · jeep · quad</small>', 'clean', 3);
  }
  const pendiente = () => ({ archivos: faltan, previa: PREVIA.quedan(), imagenes: F.map(Math.round) });
  // las últimas imágenes, sin ningún salto: ni un parón suelto ni un ritmo que aún va a tirones
  function parejo() {
    if (F.length < SEGUIDAS) return false;
    const o = [...F].sort((a, b) => a - b);
    return o[SEGUIDAS - 1] < Math.max(70, o[SEGUIDAS >> 1] * 2);
  }
  function tick() {   // una vez por imagen (juego.js)
    if (!puesto) return;
    const n = performance.now();
    if (!t0) t0 = ant = n;
    else {
      F.push(n - ant);
      info.peor = Math.max(info.peor, n - ant);
      if (F.length > SEGUIDAS) F.shift();
    }
    ant = n;
    const t = info.t = (n - t0) / 1000, hecho = faltan < 1 && (t > TOPE_PREVIA || !PREVIA.quedan());
    barra.style.width = Math.round(100 * Math.max(1 - Math.exp(-t / 3), t / TOPE)) + '%';
    if (hecho && parejo()) quita('listo');
    else if (t > TOPE) {
      info.queda = pendiente();   // para las pruebas: qué lo ha retenido
      quita('tope');
    }
  }
  // las dos primeras imágenes no se hace nada más: que se vea el telón antes del parón gordo
  const espera = () => puesto && pinta-- > 0;
  return { echa, tick, espera, info, puesto: () => puesto };
})();
