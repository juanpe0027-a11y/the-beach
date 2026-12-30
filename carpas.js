'use strict';
// =====================================================================================
//  LAS CARPAS DEL PUERTO: naves de lona blanca, abiertas por el lateral que da al muelle, donde se guarda el material:
//  bobinas y perfiles de acero, sacas, tubos y palés. Dos en el muelle del sur y dos en el del fondo
//  Cada una va en el sistema de su muelle: u a lo largo, v < 0 tierra adentro; [muelle, u, v, largo, fondo, lo que guarda]
// =====================================================================================
const CARPAS = (() => {
  const { fondo, sur, caja, Y } = MUELLE, { cil, bar } = COCHES, AL = 7, CU = 5, MOD = 8, VC = MAT(0xffffff, 0.7, 0.1, { vertexColors: true });
  const L = [
    [sur, -343, -54, 88, 42, ['bobina', 'saca', 'tubo', 'perfil']],   // al lado, la nave de las bobinas (nave.js)
    [sur, -111, -200, 62, 32, ['palé', 'saca', 'tubo']],
    [fondo, -320, -81, 96, 48, ['saca', 'bobina', 'palé', 'tubo', 'perfil']],
    [fondo, -546, -52, 72, 40, ['perfil', 'bobina', 'saca', 'palé']],
  ];
  const lona = MAT(0xffffff, 0.75, 0, { side: T.DoubleSide, map: canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#f3f3ef';
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(90,100,105,.28)';   // las costuras y algo de mugre
    c.fillRect(0, 0, 3, h);
    c.fillStyle = 'rgba(90,100,105,.1)';
    c.fillRect(w / 2, 0, 2, h);
    for (let i = 0; i < 26; i++) {
      c.fillStyle = `rgba(120,105,85,${0.02 + 0.05 * Math.random()})`;
      c.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 20 + Math.random() * 60);
    }
  }) });
  lona.map.wrapS = lona.map.wrapT = T.RepeatWrapping;
  // el dos aguas, de perfil: a cada distancia del centro (de -1 a 1), su altura
  const alto = s => AL + CU * (1 - Math.abs(s) ** 1.35);
  function techo(W, D) {   // la lona: tejado, pared de atrás y los dos costados. Delante no hay nada
    const P = [], V = [], I = [], pon = (q, u) => {
      const n = P.length / 3;
      for (const p of q) P.push(...p);
      V.push(...u);
      I.push(n, n + 1, n + 2, n, n + 2, n + 3);
    };
    const N = 10, w = W / 2, d = D / 2, k = W / MOD, z = i => (-1 + (2 * i) / N) * d, y = i => alto(-1 + (2 * i) / N);
    for (let i = 0; i < N; i++) {
      pon([[-w, y(i), z(i)], [-w, y(i + 1), z(i + 1)], [w, y(i + 1), z(i + 1)], [w, y(i), z(i)]], [0, i / 4, 0, (i + 1) / 4, k, (i + 1) / 4, k, i / 4]);
      for (const x of [-w, w]) pon([[x, 1.4, z(i)], [x, 1.4, z(i + 1)], [x, y(i + 1), z(i + 1)], [x, y(i), z(i)]], [i / 2, 0, (i + 1) / 2, 0, (i + 1) / 2, 1, i / 2, 1]);
    }
    pon([[-w, 1.4, -d], [w, 1.4, -d], [w, AL, -d], [-w, AL, -d]], [0, 0, k, 0, k, 1, 0, 1]);
    pon([[-w, AL, d], [w, AL, d], [w, AL - 0.9, d], [-w, AL - 0.9, d]], [0, 0, k, 0, k, 0.2, 0, 0.2]);   // el faldón de delante
    const G = new T.BufferGeometry();
    G.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    G.setAttribute('uv', new T.Float32BufferAttribute(V, 2));
    G.setIndex(I);
    G.computeVertexNormals();
    return G;
  }
  function hierro(W, D) {   // la solera, el murete de hormigón y los arcos
    const P = [caja(W + 3, 0.12, D + 3, 0xaaa59a, 0, 0.02, 0), caja(W, 1.4, 0.3, 0xb9b5ab, 0, 0.7, -D / 2)], n = Math.round(W / MOD), d = D / 2, AC = 0x9aa2a6;
    for (const x of [-W / 2, W / 2]) P.push(caja(0.3, 1.4, D, 0xb9b5ab, x, 0.7, 0));
    for (let i = 0; i <= n; i++) {
      const x = -W / 2 + (W * i) / n;
      for (const z of [-d + 0.25, d]) P.push(caja(0.3, AL, 0.3, AC, x, AL / 2, z));
      for (let j = 0; j < 6; j++) {
        const a = -1 + j / 3, b = a + 1 / 3;
        P.push(bar([x, alto(a) - 0.25, a * d], [x, alto(b) - 0.25, b * d], 0.13, AC, 4));
      }
      P.push(bar([x, AL - 0.3, -d], [x, AL - 0.3, d], 0.07, AC, 4), caja(0.5, 1.1, 0.5, 0xe0b01c, x, 0.55, d));
    }
    return mergeParts(P);
  }

  // ---- lo que se guarda, en montones de unos 14 × 12 m. Pocas caras: hay muchos
  const bobina = mergeParts([[cil(0.95, 1.5, 14), 0x73797f, [0, 0.95, 0], [Math.PI / 2, 0, 0]], [cil(0.33, 1.53, 8), 0x15171a, [0, 0.95, 0], [Math.PI / 2, 0, 0]]]);
  const GEO = {
    bobina, perfil: mergeParts([0, 1, 2, 3].flatMap(i => [caja(11, 0.05, 0.42, 0x7c5140, 0, 0.1, -0.69 + i * 0.46), caja(11, 0.34, 0.06, 0x6b4335, 0, 0.27, -0.69 + i * 0.46), caja(11, 0.05, 0.42, 0x85594a, 0, 0.46, -0.69 + i * 0.46)])),
    saca: mergeParts([[COCHES.rb(1.05, 1.1, 1.05, 0.2), 0xeeeeea, [0, 0.56, 0]], [cil(0.2, 0.2, 8), 0xdedcd2, [0, 1.16, 0]], ...[-0.4, 0.4].map(x => caja(0.06, 0.24, 0.8, 0x3a6fae, x, 1.16, 0))]),
    tubo: mergeParts([[cil(0.42, 11, 12), 0x4b545b, [0, 0.42, 0], [0, 0, Math.PI / 2]], [cil(0.36, 11.04, 12), 0x14161a, [0, 0.42, 0], [0, 0, Math.PI / 2]]]),
    palé: mergeParts([caja(1.2, 0.14, 1.2, 0xa87b4c, 0, 0.08, 0), caja(1.14, 1.05, 1.14, 0xc79a62, 0, 0.68, 0), caja(1.16, 0.05, 1.16, 0xe8e6e0, 0, 0.8, 0)]),
  };
  const MON = {   // cómo se amontona: [x, y, z] de cada pieza
    bobina: () => [0, 1, 2].flatMap(f => [0, 1].flatMap(y => Array.from({ length: 6 - y }, (_, i) => [-5 + (i + y / 2) * 2, y * 1.66, -4 + f * 4]))),
    perfil: () => [0, 1, 2, 3].flatMap(f => [0, 1, 2].map(y => [0, y * 0.56, -4.5 + f * 3])),
    saca: () => [0, 1].flatMap(y => Array.from({ length: y ? 24 : 40 }, (_, i) => [-5.2 + (i % (y ? 6 : 8)) * 1.3 + y * 1.3, y * 1.14, -3.6 + Math.floor(i / (y ? 6 : 8)) * 1.6 + y * 0.8])),
    tubo: () => [0, 1].flatMap(f => [0, 1, 2].flatMap(y => Array.from({ length: 6 - y }, (_, i) => [0, y * 0.74, -4.6 + f * 6 + (i + y / 2) * 0.86]))),
    palé: () => [0, 1].flatMap(y => Array.from({ length: 24 - y * 8 }, (_, i) => [-5 + (i % 8) * 1.45, y * 1.24, -3 + Math.floor(i / 8) * 2.6])),
  };
  const SIT = Object.fromEntries(Object.keys(GEO).map(k => [k, []])), g = new T.Group(), Q = new T.Object3D(), T_ = [];
  world.add(g);
  for (const [m, u, v, W, D, que] of L) {
    const G = new T.Group(), a = new T.Mesh(techo(W, D), lona), b = new T.Mesh(hierro(W, D), VC), p = m.localToWorld(V3(u, 0, v)), C = Math.cos(m.rotation.y), S = Math.sin(m.rotation.y);
    const en = (x, z) => [p.x + x * C + z * S, p.z - x * S + z * C];
    for (const o of [a, b]) o.castShadow = o.receiveShadow = true;
    G.add(a, b);
    G.position.set(p.x, Y + 0.06, p.z);
    G.rotation.y = m.rotation.y;
    g.add(G);
    T_.push({ p, en, W, D, r: m.rotation.y });
    for (let x = -W / 2; x <= W / 2; x += 3.4) OBST.push([...en(x, -D / 2), 1.8]);
    for (let z = -D / 2; z <= D / 2; z += 3.4) for (const x of [-W / 2, W / 2]) OBST.push([...en(x, z), 1.8]);
    que.forEach((k, i) => {   // dos filas: la del fondo, llena; la de delante, a ratos, para que se pueda pasar
      for (const f of D > 36 && i % 2 ? [0, 1] : [0]) {
        const X = -W / 2 + (W * (i + 0.5)) / que.length, Z = -D / 2 + 9 + f * 15;
        for (const [x, y, z] of MON[k]()) SIT[k].push([...en(X + x, Z + z), Y + 0.14 + y, m.rotation.y]);
        for (const x of [-4, 0, 4]) for (const z of [-2.4, 2.4]) OBST.push([...en(X + x, Z + z), 3]);
      }
    });
  }
  for (const k in SIT) {
    const o = new T.InstancedMesh(GEO[k], VC, SIT[k].length);
    SIT[k].forEach(([x, z, y, r], i) => {
      Q.position.set(x, y, z);
      Q.rotation.y = r;
      Q.updateMatrix();
      o.setMatrixAt(i, Q.matrix);
    });
    o.castShadow = o.receiveShadow = true;
    g.add(o);
  }
  // si un punto está bajo alguna
  const dentro = (x, z) => T_.some(({ p, r, W, D }) => {
    const a = x - p.x, b = z - p.z, C = Math.cos(r), S = Math.sin(r);
    return Math.abs(a * C - b * S) < W / 2 && Math.abs(a * S + b * C) < D / 2;
  });
  return { L: T_, g, dentro, GEO, MON, VC };
})();
window.__CRP = CARPAS;
