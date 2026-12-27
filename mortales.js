'use strict';
// =====================================================================================
//  LOS MORTALES AL SALTAR AL AGUA desde el Pantalán: hacia atrás, estirado y con la espalda arqueada, y entra de pies; hacia delante,
//  vuelta y media: agrupado, se abre en el salto del ángel y entra de cabeza.
//  El salto (la altura, el agua, la espuma) es el de nado.js: aquí está solo cuánto ha girado el cuerpo en cada momento y su postura.
//  u: por dónde va el salto, de 0 (despega) a 1 (toca el agua). Los demás lo ven con st.mt = [cuál, u].
//  Las posturas son [x, y, z] del lado F (el otro es su espejo): y hacia la cabeza, z hacia la barriga.
// =====================================================================================
const MORTAL = (() => {
  const P = {
    arriba: { ch: [1.41, 0.0], hd: [1.68, 0.0], fw: [0.25, 1], S: [0.18, 1.46, -0.02], E: [0.24, 1.74, 0.02], A: [0.2, 2.0, 0.08],
      H: [0.09, 0.94, 0.03], K: [0.08, 0.51, 0.02], F: [0.06, 0.1, -0.05], T: [0.05, -0.05, -0.02] },
    // la espalda en arco: la cadera sale, el pecho se abre, la cabeza va hacia atrás y los pies se quedan
    arco: { ch: [1.36, 0.0], hd: [1.58, -0.2], fw: [0.95, 0.35], S: [0.19, 1.42, -0.08], E: [0.45, 1.5, -0.19], A: [0.7, 1.57, -0.25],
      H: [0.09, 0.95, 0.15], K: [0.07, 0.53, 0.06], F: [0.045, 0.16, -0.16], T: [0.04, 0.02, -0.23] },
    bola: { ch: [1.27, 0.12], hd: [1.42, 0.32], fw: [-0.35, 1], S: [0.18, 1.27, 0.2], E: [0.27, 1.05, 0.22], A: [0.14, 0.96, 0.27],
      H: [0.09, 0.93, -0.12], K: [0.1, 1.15, 0.24], F: [0.07, 0.77, 0.04], T: [0.07, 0.63, 0.1] },
    angel: { ch: [1.38, 0.02], hd: [1.64, -0.05], fw: [0.6, 0.8], S: [0.19, 1.44, -0.03], E: [0.46, 1.52, -0.06], A: [0.72, 1.58, -0.06],
      H: [0.09, 0.95, 0.09], K: [0.07, 0.52, 0.04], F: [0.045, 0.12, -0.08], T: [0.04, -0.03, -0.12] },
    flecha: { ch: [1.4, 0.02], hd: [1.68, 0.04], fw: [0.05, 1], S: [0.16, 1.45, 0.02], E: [0.14, 1.72, 0.03], A: [0.03, 2.0, 0.05],
      H: [0.08, 0.94, 0.02], K: [0.06, 0.51, 0.02], F: [0.045, 0.1, -0.03], T: [0.04, -0.05, -0.05] },
    lapiz: { ch: [1.41, 0.01], hd: [1.69, 0.02], fw: [-0.1, 1], S: [0.19, 1.44, 0.0], E: [0.27, 1.17, -0.01], A: [0.17, 0.92, 0.05],
      H: [0.085, 0.94, 0.02], K: [0.06, 0.51, 0.02], F: [0.045, 0.1, -0.02], T: [0.04, -0.05, 0.01] },
  };
  // gira: [momento, con qué fuerza gira]; se suma y se ajusta para que dé justo la vuelta · pasos: [momento, postura]
  const T0 = {
    atras: { n: 1, nom: 'MORTAL ATRÁS', a: -0.08, b: -TAU, pies: true, vy: 5.1, sp: 3.2, gira: [[0, 0.35], [0.12, 1], [0.7, 1.1], [0.88, 0.45], [1, 0.12]],
      pasos: [[0, 'arriba'], [0.17, 'arco'], [0.68, 'arco'], [0.88, 'lapiz'], [1, 'lapiz']] },
    adelante: { n: 2, nom: 'MORTAL ADELANTE', a: 0.45, b: TAU + 2.72, pies: false, vy: 5.2, sp: 3.3, gira: [[0, 0.4], [0.12, 0.9], [0.22, 1.7], [0.47, 1.7], [0.6, 0.5], [1, 0.35]],
      pasos: [[0, 'arriba'], [0.2, 'bola'], [0.47, 'bola'], [0.63, 'angel'], [0.8, 'angel'], [0.95, 'flecha'], [1, 'flecha']] },
  };
  const N = 60;
  for (const q of Object.values(T0)) {   // lo girado hasta cada momento, de 0 a 1
    const w = u => { let i = 0; while (i < q.gira.length - 2 && q.gira[i + 1][0] < u) i++; const [a, b] = [q.gira[i], q.gira[i + 1]]; return lerp(a[1], b[1], (u - a[0]) / (b[0] - a[0])); };
    q.S = [0];
    for (let i = 1; i <= N; i++) q.S.push(q.S[i - 1] + w((i - 0.5) / N));
    q.S = q.S.map(v => v / q.S[N]);
  }
  const angulo = (q, u) => { const x = clamp(u, 0, 1) * N, i = Math.min(N - 1, Math.floor(x)); return lerp(q.a, q.b, lerp(q.S[i], q.S[i + 1], x - i)); };
  const LADO = [[J.aF, J.eF, J.sF, J.hF, J.kF, J.fF, J.toeF, 1], [J.aB, J.eB, J.sB, J.hB, J.kB, J.fB, J.toeB, -1]], v = V3();
  function pon(p, k) {
    const L = (o, x, y, z) => o.lerp(v.set(x, y, z), k);
    for (const [A, E, S, H, K, F, To, s] of LADO) for (const [o, c] of [[A, p.A], [E, p.E], [S, p.S], [H, p.H], [K, p.K], [F, p.F], [To, p.T]]) L(o, s * c[0], c[1], c[2]);
    L(J.ch, 0, ...p.ch);
    L(J.hd, 0, ...p.hd);
    J.fw.lerp(v.set(0, ...p.fw), k).normalize();
  }
  function posa(n, u, h, t) {
    const q = Object.values(T0).find(q => q.n === n) || T0.atras, L = q.pasos;
    let i = 0;
    while (i < L.length - 2 && L[i + 1][0] < u) i++;
    poseWalk(STILL, h, 'kite', t);
    pon(P[L[i][1]], 1);
    pon(P[L[i + 1][1]], ease((u - L[i][0]) / (L[i + 1][0] - L[i][0])));
    J.gF = J.gB = 0.15;
  }
  // lo que tarda en llegar al agua, para que la vuelta acabe justo entonces
  const vuelo = (alto, vy) => (vy + Math.sqrt(vy * vy + 19.6 * Math.max(0.1, alto))) / 9.8;

  // ---- los dos botones, asomado al borde; con teclado, 1 y 2
  const caja = document.createElement('div');
  caja.id = 'mortales';
  caja.hidden = true;
  let pide = null;
  for (const [k, n] of [['atras', 'Mortal atrás'], ['adelante', 'Mortal adelante']]) {
    const b = document.createElement('button');
    b.innerHTML = ICO.svg('rotate') + '<span>' + n + '</span>';
    b.dataset.k = k;
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pide = k; });
    caja.append(b);
  }
  $('hud').append(caja);
  const puede = () => PL.on && PL.s === 'top' && PL.edge !== null && GAME.running && !GAME.paused;
  addEventListener('keydown', e => {
    if (e.repeat || e.target.closest('input') || !puede()) return;
    if (e.code === 'Digit1') pide = 'atras';
    if (e.code === 'Digit2') pide = 'adelante';
  });
  const toma = () => { const q = T0[pide]; pide = null; return q || null; };   // cuál se ha pedido, una sola vez
  function mira() { const s = puede(); if (caja.hidden === s) caja.hidden = !s; if (!s) pide = null; }
  return { T: T0, P, angulo, posa, vuelo, toma, mira, pide: k => { pide = k; } };
})();
