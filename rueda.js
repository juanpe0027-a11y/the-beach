'use strict';
// =====================================================================================
//  LA RUEDA DE TRUCOS: el círculo partido en ocho que se dibuja en la pantalla. Lo usan el kite (circulo.js) y el skate (skate.js)
// =====================================================================================
//  monta(e) la dibuja dentro de e y devuelve W; pinta(W, …) cambia solo lo que haya cambiado. Los trozos van desde arriba y como el reloj.
//  trozo(x, y) dice en cuál cae el dedo (x a la derecha, y hacia arriba).
const RUEDA = (() => {
  const trozo = (x, y) => (Math.round(Math.atan2(x, y) / (Math.PI / 4)) + 8) % 8;
  function monta(e) {
    const p = (a, r) => (r * Math.sin(a)).toFixed(1) + ',' + (-r * Math.cos(a)).toFixed(1), H = Math.PI / 8; let s = '';
    for (let i = 0; i < 8; i++) {
      const a = i * 2 * H;
      s += `<path class="tz" d="M${p(a - H, 24)} L${p(a - H, 66)} A66,66 0 0 1 ${p(a + H, 66)} L${p(a + H, 24)} A24,24 0 0 0 ${p(a - H, 24)}Z"/>`;
    }
    for (let i = 0; i < 8; i++) {
      const [x, y] = p(i * 2 * H, i % 2 ? 48 : i % 4 ? 46 : 47).split(',');
      s += `<text x="${x}" y="${y}"><tspan></tspan><tspan></tspan></text>`;
    }
    e.insertAdjacentHTML('beforeend', `<svg class="ciS" viewBox="-70 -70 140 140" aria-hidden="true"><circle r="66" class="rim"/>${s}
      <circle r="66" class="ti" transform="rotate(-90)"/><circle r="23" class="ce"/><text class="ba"><tspan x="0" y="-1.5"></tspan><tspan x="0" y="7"></tspan></text></svg>`);
    const q = e.lastElementChild;
    return { q, tz: q.querySelectorAll('.tz'), tx: [...q.querySelectorAll('text:not(.ba)')], ti: q.querySelector('.ti'), ba: q.querySelectorAll('.ba tspan'), v: {} };
  }
  const pon = (W, k, v, f) => { if (W.v[k] !== v) { W.v[k] = v; f(v); } };
  // N: los ocho nombres, cada uno [línea] o [línea, línea] · m: qué juego de nombres es (0, 1, 2: el color del centro) · i: el trozo encendido (−1, ninguno)
  // centro: 'arriba|abajo' · ya: en rojo · queda: el aro blanco, de 0 a 1
  function pinta(W, { N, m = 0, i = -1, centro = '|', ya = false, queda = 0 }) {
    pon(W, 'n', m + N.join(), () => {
      W.q.setAttribute('class', 'ciS b' + m); W.v.ya = null;
      N.forEach((l, j) => {
        const s = W.tx[j].children, x = W.tx[j].getAttribute('x'), y = +W.tx[j].getAttribute('y');
        for (let n = 0; n < 2; n++) { s[n].textContent = l[n] || ''; s[n].setAttribute('x', x); s[n].setAttribute('y', l.length > 1 ? y - 1 + 8 * n : y + 3); }
      });
    });
    pon(W, 'i', i, v => W.tz.forEach((t, j) => t.classList.toggle('va', j === v)));
    pon(W, 't', (415 * clamp(queda, 0, 1)).toFixed(0), v => W.ti.setAttribute('stroke-dasharray', v + ' 415'));
    pon(W, 'ya', ya, v => W.q.classList.toggle('ya', v));
    pon(W, 'c', centro, v => v.split('|').forEach((w, j) => { W.ba[j].textContent = w; }));
  }
  return { trozo, monta, pinta };
})();
