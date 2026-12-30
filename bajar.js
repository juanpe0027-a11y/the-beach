'use strict';
// =====================================================================================
//  BAJAR, SIEMPRE ARRIBA A LA IZQUIERDA, debajo del nombre del sitio y de la velocidad: en los coches, las motos, los barcos y todo lo demás.
//  El dibujo lo coloca menus.css; aquí se mide dónde acaba lo de arriba (--baja) y se marca cuándo el botón es de bajarse (#hud.baja), porque a
//  pie ese mismo botón sirve para subir a las cosas, y entonces se queda junto al pulgar.
// =====================================================================================
const BAJAR = (() => {
  const hud = $('hud'), b = $('bExit'), ES = /^(bajar|salir|dejar|de pie)/i, S = { y: 0 };
  const fondo = q => {   // hasta dónde llega lo que se ve arriba a la izquierda
    const o = document.querySelector(q);
    if (!o || !o.offsetParent && getComputedStyle(o).position !== 'fixed') return 0;
    let y = 0;
    for (const e of [o, ...o.children]) {
      const r = e.getBoundingClientRect();
      if (r.width && r.height && r.top < innerHeight * 0.5) y = Math.max(y, r.bottom);
    }
    return y;
  };
  function mira() {
    hud.classList.toggle('baja', hud.classList.contains('sube') && ES.test(b.textContent));
    const y = Math.round(clamp(Math.max(fondo('#hud .tl'), fondo('#wkHud:not([hidden]) .wtl'), fondo('#vid'), 60) + 7, 70, innerHeight * 0.42));
    if (Math.abs(y - S.y) < 2) return;
    S.y = y;
    document.documentElement.style.setProperty('--baja', y + 'px');
  }
  setInterval(mira, 150);
  return { mira, S };
})();
window.__BAJ = BAJAR;
