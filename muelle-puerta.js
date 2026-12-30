'use strict';
// =====================================================================================
//  LA PUERTA DEL ALTO HORNO: una nave de ladrillo de 1965 en el muelle, atravesada por la vía, con un arco y un portón de dos hojas en cada punta.
//  Al cruzar cualquiera de los dos se está en la fábrica (horno.js). La portada es la de horno-modelo.js; el tren y los portones los mueve muelle-tren.js.
//
//  puertas: las dos bocas { x, z, h (hacia fuera), pasa(x, z) }. dentro(x, z): en cuál se está. aMapa(x, z): de su sistema (z hacia fuera) al mapa.
// =====================================================================================
const MUPUERTA = (() => {
  const { HORNO: E, P, RUMBO } = PLANOM, { bar, rb } = COCHES, { piel, tubo } = FORMAS, Y = 2.2, NM = IS_MOBILE, Q = (a, b) => (NM ? b : a), PI = Math.PI;
  const g = new T.Group(), N = new T.Group(), ALTO = 6.4, SUBE = 4.2, w = E.W / 2, bocas = [], LA = 0x9c6e58, PIE = 0xb5ad9d, HI = 0x3f4a45;
  const [X0, Z0] = P(E.a, E.b), VL = HORNOM.muro(), VC = HORNOM.hierro(), M = [], D = [];   // M: lo de ladrillo; D: piedra y hierro
  world.add(g);
  g.add(N);
  N.position.set(X0, Y, Z0);
  N.rotation.y = -RUMBO - PI / 2;   // su +z mira hacia fuera, al pueblo; hacia dentro es -z
  N.updateMatrixWorld(true);
  const aMapa = (x, z) => {
    const v = N.localToWorld(V3(x, 0, z));
    return [v.x, v.z];
  };
  const arco = s => ALTO + SUBE * Math.sqrt(Math.max(0, 1 - s * s)) * (1 - 0.18 * s * s);   // el tejado, de lado a lado (de -1 a 1)

  // =====================================================================================
  //  LOS DOS HASTIALES: el arco con su portón, el óculo, y lo que se ve al pasar
  // =====================================================================================
  for (const cara of [0, 1]) {
    const F = new T.Shape(), O = new T.Path(), s = cara ? -1 : 1, zf = cara ? -E.L : 0, vuelto = [0, cara ? PI : 0, 0];
    [[-w, 0], [-2.8, 0], [-2.8, 5], [2.8, 5], [2.8, 0], [w, 0]].forEach((p, i) => (i ? F.lineTo(...p) : F.moveTo(...p)));
    for (let i = 0; i <= 30; i++) F.lineTo(w * (1 - i / 15), arco(1 - i / 15) + 0.35);
    O.absellipse(0, 8.9, 0.85, 0.85, 0, TAU, true);
    F.holes.push(O);
    M.push([new T.ExtrudeGeometry(F, { depth: 0.5, bevelEnabled: false, curveSegments: 24 }), LA, [0, 0, cara ? -E.L + 0.55 : -1.05]]);
    D.push([tubo(Array.from({ length: 13 }, (_, i) => [w * (-1 + i / 6) * 1.01, arco(-1 + i / 6) + 0.42, zf - s * 0.75]), () => 0.24, 40, 8), PIE], [new T.TorusGeometry(0.95, 0.16, 8, 30), PIE, [0, 8.9, zf - s * 0.5]],
      [new T.CircleGeometry(0.86, 28), 0x2a3436, [0, 8.9, zf - s * 0.8], vuelto], bar([-0.85, 8.9, zf - s * 0.7], [0.85, 8.9, zf - s * 0.7], 0.04, HI, 6), bar([0, 8.05, zf - s * 0.7], [0, 9.75, zf - s * 0.7], 0.04, HI, 6));
    const p = HORNOM.portada('ALTO HORNO · 1965', null, true);
    p.position.z = zf;
    p.rotation.y = vuelto[1];
    N.add(p);
    const foto = canvasTex(512, 512, (c, a, b) => {   // la fábrica, a contraluz
      c.scale(2, 2);
      HORNOM.pintaFabrica(c, a / 2, b / 2);
    }), fo = new T.Mesh(new T.PlaneGeometry(5.6, 5), new T.MeshBasicMaterial({ map: foto }));
    fo.position.set(0, 2.5, zf - s * 13);
    fo.rotation.y = vuelto[1];
    N.add(fo);
    for (const k of [-1, 1]) M.push([new T.BoxGeometry(0.3, 5, 12.4), 0x6e5a4e, [k * 2.85, 2.5, zf - s * 7]]);
    D.push([new T.BoxGeometry(6, 0.3, 12.4), 0x2b2623, [0, 5.05, zf - s * 7]]);
    for (let i = 0; i < 4; i++) D.push([tubo([[-2.7, 3.6], [-1.6, 4.7], [0, 4.95], [1.6, 4.7], [2.7, 3.6]].map(([x, y]) => [x, y, zf - s * (2.5 + i * 3)]), () => 0.09, 16, 7), HI]);
    bocas.push({ p, k: 0, zf, s });
  }

  // =====================================================================================
  //  LOS COSTADOS: pilastras, ventanales de medio punto con su reja, zócalo y canalón
  // =====================================================================================
  for (const k of [-1, 1]) {
    M.push([new T.BoxGeometry(0.5, ALTO, E.L - 1.2), LA, [k * (w - 0.25), ALTO / 2, -E.L / 2]]);
    D.push([rb(0.7, 0.8, E.L - 0.8, 0.08), PIE, [k * (w - 0.2), 0.4, -E.L / 2]], [tubo([[k * (w + 0.18), ALTO + 0.12, -0.6], [k * (w + 0.18), ALTO + 0.06, -E.L / 2], [k * (w + 0.18), ALTO + 0.12, -E.L + 0.6]], () => 0.13, 3, 8), HI]);
    const n = 10, d = (E.L - 2) / n, x0 = k * (w + 0.015);
    for (let i = 0; i <= n; i++) {
      M.push([new T.BoxGeometry(0.4, ALTO, 0.8), LA, [k * (w + 0.12), ALTO / 2, -1 - i * d]]);
      D.push([rb(0.56, 0.24, 0.96, 0.05), PIE, [k * (w + 0.12), ALTO - 0.12, -1 - i * d]]);
      if (i === n) continue;
      const F = new T.Shape(), z0 = -1 - (i + 0.5) * d;
      F.moveTo(-1.5, 0);
      F.lineTo(1.5, 0);
      F.absarc(0, 2.1, 1.5, 0, PI, false);
      const v = new T.ShapeGeometry(F, 14), m = new T.TorusGeometry(1.58, 0.14, 7, 20, PI);
      v.rotateY(k * PI / 2);
      m.rotateY(PI / 2);
      D.push([v, 0x33454a, [x0, 1.6, z0]], [m, 0x7c4f3e, [x0, 3.7, z0]], [rb(0.3, 0.16, 3.4, 0.04), PIE, [x0, 1.55, z0]]);
      for (const q of [-0.75, 0, 0.75]) D.push(bar([x0 + k * 0.04, 1.6, z0 + q], [x0 + k * 0.04, 3.7 + Math.sqrt(2.25 - q * q), z0 + q], 0.035, HI, 6));
      for (const y of [2.3, 3, 3.7]) D.push(bar([x0 + k * 0.04, y, z0 - 1.5], [x0 + k * 0.04, y, z0 + 1.5], 0.03, HI, 6));
    }
  }

  // =====================================================================================
  //  EL TEJADO de chapa curva, con su linterna, y las dos chimeneas de ladrillo
  // =====================================================================================
  const tej = canvasTex(256, 256, (c, a, b) => {
    for (let i = 0; i < 16; i++) {
      const q = c.createLinearGradient(i * 16, 0, i * 16 + 16, 0);
      [[0, '#6f6660'], [0.4, '#b3a79d'], [1, '#5f5751']].forEach(k => q.addColorStop(...k));
      c.fillStyle = q;
      c.fillRect(i * 16, 0, 16, b);
    }
    for (let i = 0; i < 90; i++) {
      c.fillStyle = `rgba(${i % 3 ? '122,66,38' : '40,36,34'},${0.08 + Math.random() * 0.25})`;
      c.fillRect(Math.random() * a, Math.random() * b, 3 + Math.random() * 26, 10 + Math.random() * 70);
    }
  }, { repeat: true }), mTej = MAT(0xffffff, 0.75, 0.3, { map: tej, side: T.DoubleSide });
  for (const [r, f, z0, z1] of [[w + 0.4, s => arco(s) + 0.1, -0.8, -E.L + 0.8], [2.2, s => 12.2 - s * s, -6, -E.L + 6]]) {
    const o = new T.Mesh(piel(1, 24, (u, v) => [(v * 2 - 1) * r, f(v * 2 - 1), lerp(z0, z1, u)], (p, u, v) => [p[2] / 3, v * r / 2.5]), mTej);
    o.castShadow = o.receiveShadow = true;
    N.add(o);
  }
  for (const k of [-1, 1]) for (let i = 0; i <= 13; i++) D.push(bar([k * 1.9, 10.2, -6 - i * (E.L - 12) / 13], [k * 1.9, 11.6, -6 - i * (E.L - 12) / 13], 0.09, HI, 7));
  D.push([rb(3.7, 1.5, E.L - 13, 0.1), 0x241f1c, [0, 10.7, -E.L / 2]]);
  const chi = h => new T.LatheGeometry([[2.1, 0], [2.1, 1.4], [1.8, 1.7], [1.62, 3], [1.1, h - 2.4], [1.1, h - 2.2], [1.34, h - 1.8], [1.34, h - 1.1], [1.16, h - 0.8], [1.16, h], [0.86, h], [0.86, h - 3]].map(p => new T.Vector2(...p)), Q(30, 18));
  for (const [z0, h] of [[-20, 27], [-31, 31]]) {
    M.push([chi(h), LA, [-w - 4, 0, z0]]);
    for (let y = 6; y < h - 3; y += 4) D.push([new T.TorusGeometry(lerp(1.58, 1.12, (y - 3) / (h - 5)) + 0.02, 0.05, 6, 28), HI, [-w - 4, y, z0], [PI / 2, 0, 0]]);
    D.push([tubo([[-w + 0.4, 3.6, z0], [-w - 1.4, 3.7, z0], [-w - 2.9, 3.7, z0]], () => 0.6, 10, 14), 0x4a413c]);
    OBST.push([...aMapa(-w - 4, z0), 2.2]);
  }
  for (const [L, m] of [[M, VL], [D, VC]]) {
    const o = new T.Mesh(mergeParts(L), m);
    o.castShadow = o.receiveShadow = true;
    N.add(o);
  }
  // el montón de carbón donde palea uno
  const car = new T.Mesh(TREN.trozos(Q(240, 110), az => {
    const a = az() * TAU, r = Math.sqrt(az()) * 1.5;
    return [Math.cos(a) * r, 0.75 * Math.pow(1 - r / 1.6, 0.9), Math.sin(a) * r, 0.07 + az() * 0.09];
  }, 77), MAT(0x1d1d20, 0.6, 0.15, { flatShading: true }));
  car.position.set(-6.9, 0, 7.8);
  car.castShadow = car.receiveShadow = true;
  N.add(car);

  // =====================================================================================
  //  POR DÓNDE NO SE PASA: los costados, los hastiales a los lados del arco y el fondo de cada boca
  // =====================================================================================
  const m = (a, b, r) => MUNUEVO.muro(aMapa(...a), aMapa(...b), r);
  for (const k of [-1, 1]) {
    m([k * (w - 1), -1.6], [k * (w - 1), -E.L + 1.6], 1.4);
    for (const z of [-0.9, -E.L + 0.9]) m([k * 4, z], [k * (w - 1), z], 1.2);
    for (const [a, b] of [[-0.4, -12], [-E.L + 0.4, -E.L + 12]]) m([k * 3.7, a], [k * 3.7, b], 1.3);
  }
  for (const z of [-13.4, -E.L + 13.4]) m([-2.4, z], [2.4, z], 1.2);
  OBST.push([...aMapa(-6.9, 7.8), 1.4]);

  const [a0, b0] = [aMapa(0, 0), aMapa(0, 1)], giro = Math.atan2(b0[1] - a0[1], b0[0] - a0[0]);   // hacia fuera
  const puertas = bocas.map(b => {
    const [x, z] = aMapa(0, b.zf + b.s * 4.6), h = b.s > 0 ? giro : giro + PI, [x0, z0] = aMapa(0, b.zf), c = Math.cos(h), n = Math.sin(h);
    return { x, z, h, x0, z0, pasa: (a, e) => (a - x0) * c + (e - z0) * n < -1.4 };
  });
  const dentro = (x, z) => puertas.find(p => {   // delante del arco o debajo
    const c = Math.cos(p.h), n = Math.sin(p.h), a = (x - p.x0) * c + (z - p.z0) * n;
    return a > -13 && a < 5.5 && Math.abs((z - p.z0) * c - (x - p.x0) * n) < 3;
  }) || null;
  return { g, N, bocas, puertas, dentro, aMapa, giro };
})();
