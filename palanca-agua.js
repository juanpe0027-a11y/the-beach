'use strict';
// =====================================================================================
//  EL CÍRCULO DE SUBIR Y BAJAR: el de la derecha al bucear, con botella (buceo.js), a pulmón (apnea.js) o con el fusil.
//  Hacia arriba subes y hacia abajo bajas, más deprisa cuanto más lejos lleves el dedo; a los lados, gira la vista. La vista va
//  siempre con el dedo: al subir mira hacia arriba y al bajar, hacia abajo. Toques seguidos en el centro: patadas para ir deprisa (patea).
//  PROFUNDO.crea(id, on): on.up y on.dn pasan a valer de 0 a 1 (con el teclado siguen siendo sí o no).
// =====================================================================================
const PROFUNDO = (() => {
  const HTML = `<svg viewBox="-70 -70 140 140" aria-hidden="true"><circle r="66"/><path d="M-9,-39 L0,-48 L9,-39 M-9,39 L0,48 L9,39"/>
    <text y="-24">SUBIR</text><text y="33">BAJAR</text></svg><i>${ICO.svg('run')}</i>`, TOQUE = 0.6;
  const zona = (v, z) => Math.sign(v) * Math.max(0, Math.abs(v) - z) / (1 - z);   // cerca del centro no hace nada
  function crea(id, on) {
    const e = document.createElement('div');
    let dedo = null, gira = false;
    e.id = id;
    e.className = 'prof';
    e.hidden = true;
    e.innerHTML = HTML;
    document.body.append(e);
    const bola = e.lastChild;
    const mueve = q => {
      const b = e.getBoundingClientRect(), r = b.width * 0.42;
      if (!(r > 1)) { suelta(); return; }   // al sacar la cabeza se esconde con el dedo aún puesto: mide 0 y dividiría entre cero
      let x = (q.clientX - b.left - b.width / 2) / r, y = (b.top + b.height / 2 - q.clientY) / r;
      const l = Math.hypot(x, y);
      if (l > 1) { x /= l; y /= l; }
      const s = zona(y, 0.18), g = zona(x, 0.2);
      on.up = Math.max(0, s);
      on.dn = Math.max(0, -s);
      if (g || s || gira) { IN.R.x = g * 0.9; IN.R.y = s * 0.55; }
      gira = !!(g || s);
      bola.style.transform = `translate(${(x * r * 0.62).toFixed(1)}px, ${(-y * r * 0.62).toFixed(1)}px)`;
    };
    const suelta = () => {
      if (dedo === null) return;
      dedo = null;
      on.up = on.dn = 0;
      if (gira) IN.R.x = IN.R.y = 0;
      gira = false;
      bola.style.transform = '';
      e.classList.remove('on');
    };
    e.addEventListener('pointerdown', q => {
      q.preventDefault();
      q.stopPropagation();
      if (dedo !== null) return;
      try { e.setPointerCapture(q.pointerId); } catch (x) {}
      dedo = q.pointerId;
      const b = e.getBoundingClientRect(), l = Math.hypot(q.clientX - b.left - b.width / 2, q.clientY - b.top - b.height / 2);
      if (l < b.width * 0.24 && !GAME.paused) {   // una patada
        on.pat = Math.min(1.1, Math.max(0, on.pat || 0) + TOQUE);
        e.classList.remove('toc');
        void e.offsetWidth;
        e.classList.add('toc');
      }
      e.classList.add('on');
      mueve(q);
    });
    e.addEventListener('pointermove', q => { if (q.pointerId === dedo) mueve(q); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(n, q => { if (q.pointerId === dedo) suelta(); });
    e.addEventListener('contextmenu', q => q.preventDefault());
    return e;
  }
  // ¿sigue el empujón de los toques? Lo preguntan apnea.js y buceo.js en cada fotograma
  const patea = (on, dt) => on.pat > 0 && ((on.pat -= dt), true);
  return { crea, patea };
})();
