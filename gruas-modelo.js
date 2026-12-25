'use strict';
// =====================================================================================
//  CÓMO SON LAS TRES GRÚAS DEL MUELLE, según las fotos del puerto y sin los nombres de las marcas:
//    400  torre y pluma de celosía azul celeste, caseta roja y contrapeso negro de rombos blancos
//    420  torre gris oscura, pluma blanca con la rueda de radios en la punta, caseta naranja y tirantes por detrás
//    300  hidráulica, azul marino: brazo de dos piezas como una excavadora, cabina roja que sube y rotor amarillo
//  Ejes: +X hacia donde apunta el brazo, Y arriba. pon(a, r, y): gira a, a r metros del centro, con el enganche a la altura y (sobre el muelle)
//  También la ropa de estibador: naranja y azul marino con bandas.
// =====================================================================================
const GRUMOD = (() => {
  const { rb, bar, cil } = COCHES, VC = MAT(0xffffff, 0.6, 0.12, { vertexColors: true }), NG = 0x1d2022;
  const caja = (w, h, d, c, x, y, z, rz = 0, ry = 0) => [new T.BoxGeometry(w, h, d), c, [x, y, z], [0, ry, rz]];
  const malla = (P, padre, m = VC) => {
    const o = new T.Mesh(mergeParts(P), m);
    o.castShadow = o.receiveShadow = true;
    padre.add(o);
    return o;
  };
  // una barandilla por esos puntos
  const baranda = (p, c = 0xb9bfc2) => p.slice(1).flatMap((b, i) => {
    const a = p[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.6)), s = y => [[a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]]];
    return [bar(...s(1.05), 0.03, c, 5), bar(...s(0.55), 0.022, c, 5), ...Array.from({ length: n + 1 }, (_, k) => {
      const q = [0, 1, 2].map(j => lerp(a[j], b[j], k / n));
      return bar(q, [q[0], q[1] + 1.05, q[2]], 0.025, c, 5);
    })];
  });
  // rayas amarillas y negras, y rombos blancos
  const rayas = MAT(0xffffff, 0.7, 0, { map: canvasTex(128, 32, (c, w, h) => {
    c.fillStyle = '#e0b01c';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#17181a';
    for (let x = -32; x < w; x += 32) {
      c.beginPath();
      for (const [a, b] of [[x, h], [x + 16, h], [x + 48, 0], [x + 32, 0]]) c.lineTo(a, b);
      c.fill();
    }
  }) });
  const rombos = MAT(0xffffff, 0.75, 0, { map: canvasTex(128, 256, (c, w, h) => {
    c.fillStyle = '#26292b';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#eceae4';
    for (let j = 0; j < 5; j++) for (const x of [24, 104]) {
      const y = 26 + j * 51;
      c.beginPath();
      for (const [a, b] of [[x, y - 23], [x + 17, y], [x, y + 23], [x - 17, y]]) c.lineTo(a, b);
      c.fill();
    }
    c.fillStyle = 'rgba(0,0,0,.5)';
    for (let j = 0; j <= 5; j++) c.fillRect(0, j * 51, w, 3);
  }) });
  const letra = (t, c, w = 256, h = 96) => MAT(0xffffff, 0.6, 0, { transparent: true, polygonOffset: true, polygonOffsetFactor: -3, map: canvasTex(w, h, (x, a, b) => {
    x.clearRect(0, 0, a, b);
    x.fillStyle = c;
    x.font = `900 ${h * 0.86}px Arial Black, Arial`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(t, a / 2, b / 2 + 4, a);
  }) });
  function rotulo(padre, t, c, w, h, x, y, z, rz = 0) {   // en los dos costados
    const m = letra(t, c);
    for (const s of [-1, 1]) {
      const o = new T.Mesh(new T.PlaneGeometry(w, h), m);
      o.position.set(x, y, s * z);
      o.rotation.set(0, s > 0 ? 0 : Math.PI, s > 0 ? rz : -rz);
      padre.add(o);
    }
  }
  const rueda = (r, w, x, z) => [[cil(r, w, 20), 0x17181a, [x, r, z], [Math.PI / 2, 0, 0]], [cil(r * 0.52, w + 0.04, 14), 0x4b5054, [x, r, z], [Math.PI / 2, 0, 0]]];
  // la pluma de celosía: cuatro largueros que se abren y se cierran, con sus diagonales. A lo largo de +X
  function celosia(L, c) {
    const P = [], N = 15, w = s => (s < 0.12 ? lerp(0.5, 1.15, s / 0.12) : s > 0.72 ? lerp(1.15, 0.42, (s - 0.72) / 0.28) : 1.15), e = (i, a, b) => [(L * i) / N, a * w(i / N), b * w(i / N) * 1.05];
    for (let i = 0; i < N; i++) {
      for (const a of [-1, 1]) for (const b of [-1, 1]) P.push(bar(e(i, a, b), e(i + 1, a, b), 0.11, c, 6));
      const s = i % 2 ? 1 : -1;
      for (const q of [-1, 1]) P.push(bar(e(i, s, q), e(i + 1, -s, q), 0.055, c, 5), bar(e(i, q, s), e(i + 1, q, -s), 0.055, c, 5), bar(e(i, -1, q), e(i, 1, q), 0.05, c, 5), bar(e(i, q, -1), e(i, q, 1), 0.05, c, 5));
    }
    return P;
  }
  const cable = new T.MeshBasicMaterial({ color: 0x2a2d30 }), hierro = MAT(0xb9bec2, 0.35, 0.6), tubo = new T.CylinderGeometry(1, 1, 1, 6), A = V3(), B = V3();
  function hilo(padre, r, m = cable) {   // un cable o un cilindro que se estira entre dos puntos
    const o = new T.Mesh(tubo, m);
    padre.add(o);
    return (a, b) => {
      A.set(...a);
      B.set(...b).sub(A);
      const L = B.length();
      o.position.copy(A).addScaledVector(B, 0.5);
      o.scale.set(r, L, r);
      o.quaternion.setFromUnitVectors(UP, B.divideScalar(L || 1));
    };
  }
  // el enganche de contenedores: un marco amarillo con sus cuatro esquinas. Va siempre a lo largo del muelle
  function marco() {
    const Q = 0xe2a81a, P = [caja(11.9, 0.3, 0.42, Q, 0, 0.32, 0.55), caja(11.9, 0.3, 0.42, Q, 0, 0.32, -0.55), caja(2.4, 0.5, 1.7, 0x2a2d30, 0, 0.72, 0)], o = new T.Group();
    for (const x of [-5.95, 5.95]) {
      P.push(caja(0.36, 0.34, 2.44, Q, x, 0.3, 0));
      for (const z of [-1.12, 1.12]) P.push(caja(0.26, 0.36, 0.24, 0xc2322a, x, 0.12, z), caja(0.3, 0.55, 0.05, Q, x, -0.1, z * 1.12));
    }
    malla(P, o);
    return o;
  }
  // la cabina con sus cristales, mirando a +X, con el suelo en el origen
  function cabina(c, padre, x, y, z) {
    const g = new T.Group();
    malla([caja(2, 0.14, 1.7, 0x2b2f33, 0, 0, 0), caja(2, 0.12, 1.76, c, -0.05, 2.12, 0), caja(0.1, 2.1, 1.7, c, -0.98, 1.05, 0), caja(0.55, 2.1, 0.06, c, -0.7, 1.05, 0.84), caja(0.55, 2.1, 0.06, c, -0.7, 1.05, -0.84),
      ...[-1, 1].flatMap(s => [bar([0.95, 0, s * 0.82], [1.12, 1.1, s * 0.82], 0.045, c, 6), bar([1.12, 1.1, s * 0.82], [0.85, 2.1, s * 0.82], 0.045, c, 6), caja(1.6, 0.5, 0.05, c, 0.2, 0.25, s * 0.84)]), [rb(0.6, 0.14, 0.6, 0.05), 0x1c1e20, [-0.35, 0.5, 0]],
      [rb(0.14, 0.75, 0.56, 0.05), 0x1c1e20, [-0.68, 0.9, 0]], caja(0.4, 0.4, 0.3, 0x1c1e20, -0.35, 0.25, 0)], g);
    const v = new T.Mesh(mergeParts([caja(1.45, 1.45, 0.02, 0xffffff, 0.27, 1.27, 0.85), caja(1.45, 1.45, 0.02, 0xffffff, 0.27, 1.27, -0.85), caja(0.02, 1.95, 1.6, 0xffffff, 1.06, 1.05, 0)]), MAT(0x8fb4c4, 0.06, 0.1, { transparent: true, opacity: 0.26, depthWrite: false }));
    g.add(v);
    g.position.set(x, y, z);
    padre.add(g);
    return g;
  }

  // =====================================================================================
  //  LAS DOS DE CABLES
  // =====================================================================================
  function cables(n) {
    const G = new T.Group(), gi = new T.Group(), v4 = n === 400, L = v4 ? 41 : 44, PV = [3, 14.2], TT = [1, v4 ? 27.6 : 28.6], P = [], Q = [];
    G.add(gi);
    const TO = v4 ? 0x3f93cf : 0x4b5056, PL = v4 ? 0x4aa0da : 0xeceeec, CA = v4 ? 0xb52a26 : 0xe39220;
    // abajo: el chasis con sus ejes y las cuatro patas en estrella
    P.push([rb(15, 1.5, 3.4, 0.15), NG, [0, 2.15, 0]], [cil(2.6, 0.9, 26), 0x2f3336, [0, 3.2, 0]]);
    for (let i = 0; i < 8; i++) for (const z of [-2.3, 2.3]) P.push(...rueda(0.68, 0.9, -6.3 + i * 1.8, z), caja(0.5, 0.7, 0.5, NG, -6.3 + i * 1.8, 1.4, z * 0.7));
    const pad = [];
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      P.push(bar([x * 3.5, 2.3, z * 1], [x * 6.1, 1.5, z * 5.7], 0.42, NG, 4), [cil(0.26, 1.7, 10), 0xb9bec2, [x * 6.1, 1.0, z * 5.7]], caja(3.4, 0.24, 1.9, 0x3a3e42, x * 6.1, 0.14, z * 5.7));
      pad.push([new T.BoxGeometry(3.42, 0.2, 1.92), 0xffffff, [x * 6.1, 0.13, z * 5.7]]);
    }
    malla(P, G);
    const pd = new T.Mesh(mergeParts(pad), rayas);
    G.add(pd);
    // lo que gira: la plataforma, la caseta, el contrapeso y la torre
    Q.push([rb(12.5, 0.6, 5.2, 0.1), NG, [-1.6, 4.0, 0]], [rb(6.2, v4 ? 2.1 : 2.8, 4.6, 0.14), CA, [-2.6, v4 ? 5.35 : 5.7, 0]], caja(3.2, 1.3, 2.6, v4 ? 0x8f2320 : 0xd6d8d4, -3.4, v4 ? 7 : 7.7, 0.4));
    for (const s of [-1, 1]) Q.push([cil(0.55, 0.06, 20), 0x17181a, [-1.2, v4 ? 5.4 : 5.9, s * 2.32], [Math.PI / 2, 0, 0]], [cil(0.4, 0.08, 20), 0x4b5054, [-4.2, v4 ? 5.4 : 5.9, s * 2.32], [Math.PI / 2, 0, 0]]);
    Q.push(...baranda([[-1, 4.3, -2.5], [4.4, 4.3, -2.5], [4.4, 4.3, 2.5], [-1, 4.3, 2.5]]));
    if (v4) Q.push([new T.CylinderGeometry(1.15, 1.45, 22, 26), TO, [1, 15.3, 0]], [cil(1.5, 0.5, 26), TO, [1, 13.9, 0]], ...[-1, 1].map(s => bar([-5.6, 6.4, s * 1.4], [0.2, 13.4, s * 0.8], 0.2, TO, 8)));
    else {
      Q.push(bar([1.6, 4.2, 0], [0.9, 13, 0], 1.25, TO, 4), bar([0.9, 12.4, 0], [1, 27.6, 0], 1.12, TO, 4));
      for (const s of [-1, 1]) Q.push(bar([-7.4, 5, s * 1.9], [-6.6, 15.2, s * 1.6], 0.2, TO, 6), bar([-6.6, 15.2, s * 1.6], [0.6, 27.4, s * 0.7], 0.2, TO, 6), bar([-6.6, 15.2, s * 1.6], [0.6, 14.8, s * 0.9], 0.15, TO, 6));
      Q.push(bar([-6.6, 15.2, -1.6], [-6.6, 15.2, 1.6], 0.15, TO, 6));
    }
    // la cabeza de la torre con sus poleas, el balcón y la escalera
    Q.push([rb(3, 1.6, 1.7, 0.2), TO, [1.3, TT[1] - 0.6, 0]], [cil(2, 0.14, 20), 0x4b5054, [1, TT[1] - 2, 0]], ...[-0.6, -0.2, 0.2, 0.6].map(z => [cil(0.75, 0.14, 20), 0x55606a, [2.1, TT[1], z], [Math.PI / 2, 0, 0]]));
    { const r = 1.95, p = Array.from({ length: 13 }, (_, i) => [1 + Math.cos((i / 12) * TAU) * r, TT[1] - 1.95, Math.sin((i / 12) * TAU) * r]); Q.push(...baranda(p)); }
    for (const z of [1.35, 1.75]) Q.push(bar([-0.4, 4.4, z], [-0.3, TT[1] - 2, z * 0.9], 0.04, 0x9aa3a8, 5));
    for (let y = 5; y < 26; y += 0.7) Q.push(bar([-0.4, y, 1.33], [-0.4, y, 1.75], 0.025, 0x9aa3a8, 4));
    Q.push(caja(4.6, 0.2, 2.1, 0x565c60, 3.4, 17.2, 2.1), ...baranda([[1.2, 17.3, 3.1], [5.6, 17.3, 3.1]]), bar([1.2, 15.4, 1], [5, 17.1, 2.6], 0.12, TO, 6), [rb(2.2, 0.9, 1.4, 0.1), TO, [PV[0] - 1, PV[1], 0]]);
    malla(Q, gi);
    const cw = new T.Mesh(new T.BoxGeometry(1.8, 4.4, 4.9), rombos);
    cw.position.set(-7.4, 6.4, 0);
    cw.castShadow = true;
    gi.add(cw);
    rotulo(gi, String(n), v4 ? '#f3f1ea' : '#1c1e20', 1.9, 0.75, 0.0, 5.05, 2.33);
    const cab = cabina(v4 ? 0xb9c2c4 : 0xf1f1ec, gi, 4.2, 17.35, 2.15), bz = new T.Group();
    bz.position.set(PV[0], PV[1], 0);
    gi.add(bz);
    const R = celosia(L, PL);
    R.push(caja(2.2, 1.1, 1.3, PL, L - 0.4, 0.1, 0), [new T.TorusGeometry(1.05, 0.07, 6, 28), v4 ? 0x2c3034 : 0xeceeec, [L + 0.5, 0.2, 0.75]], [new T.TorusGeometry(1.05, 0.07, 6, 28), v4 ? 0x2c3034 : 0xeceeec, [L + 0.5, 0.2, -0.75]]);
    for (let i = 0; i < 10; i++) for (const z of [-0.75, 0.75]) R.push(bar([L + 0.5, 0.2, z], [L + 0.5 + Math.cos((i * TAU) / 10) * 1.03, 0.2 + Math.sin((i * TAU) / 10) * 1.03, z], 0.03, v4 ? 0x2c3034 : 0xeceeec, 4));
    malla(R, bz);
    const izq = [-0.6, -0.2, 0.2, 0.6].map(() => hilo(gi, 0.05)), car = [0, 1, 2, 3].map(() => hilo(G, 0.045));
    const bl = new T.Group();   // el motón y las eslingas hasta el marco
    malla([[rb(1.5, 0.9, 1, 0.12), v4 ? 0xb52a26 : 0xe2a81a, [0, 3, 0]], [cil(0.3, 0.8, 12), 0x2a2d30, [0, 2.3, 0]], ...[-1, 1].flatMap(x => [-1, 1].map(z => bar([0, 2, 0], [x * 2.6, 0.5, z * 0.7], 0.05, 0x2a2d30, 5)))], bl);
    const mk = marco();
    G.add(mk, bl);
    const tope = r => PV[1] + Math.sqrt(Math.max(0, L * L - (r - PV[0]) ** 2));
    function pon(a, r, y, su = 0, sv = 0) {   // su, sv: cuánto se ha ido la carga con el balanceo
      const th = Math.acos(clamp((r - PV[0]) / L, -1, 1)), ty = tope(r), c = Math.cos(a), s = Math.sin(a), tx = r * c, tz = r * s, x = tx + su, z = tz + sv;
      gi.rotation.y = -a;
      bz.rotation.z = th;
      izq.forEach((f, i) => f([2.1, TT[1] + 0.5, -0.6 + i * 0.4], [r - 0.7 * Math.cos(th), ty - 0.5, -0.6 + i * 0.4]));
      mk.position.set(x, y, z);
      bl.position.set(x, y, z);
      car.forEach((f, i) => f([tx + (i % 2 ? 0.4 : -0.4), ty + 0.1, tz + (i > 1 ? 0.4 : -0.4)], [x + (i % 2 ? 0.5 : -0.5), y + 3.3, z + (i > 1 ? 0.35 : -0.35)]));
    }
    return { n, G, gi, cab, pon, tope: r => Math.min(42, tope(r) - 6), r0: 9.5, r1: v4 ? 41 : 44, cuelga: true, largo: (r, y) => Math.max(5, tope(r) - y), puede: () => true };
  }

  // =====================================================================================
  //  LA HIDRÁULICA
  // =====================================================================================
  function viga(L, w0, w1, h0, h1, c, com = 0) {   // un cajón que se afina, con su comba
    const P = [], I = [], N = 10, K = [];
    const col = new T.Color(c);
    for (let i = 0; i <= N; i++) {
      const s = i / N, y = com * Math.sin(Math.PI * Math.min(1, s * 1.15)), w = lerp(w0, w1, s) / 2, h = lerp(h0, h1, Math.abs(s - 0.25) < 0.2 ? s * 0.8 : s) / 2;
      for (const [a, b] of [[-h, -w], [h, -w], [h, w], [-h, w]]) {
        P.push(L * s, y + a, b);
        K.push(col.r, col.g, col.b);
      }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) {
      const a = i * 4 + j, b = i * 4 + ((j + 1) % 4);
      I.push(a, b, a + 4, b, b + 4, a + 4);
    }
    I.push(0, 2, 1, 0, 3, 2, N * 4, N * 4 + 1, N * 4 + 2, N * 4, N * 4 + 2, N * 4 + 3);
    let G = new T.BufferGeometry();
    G.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    G.setAttribute('color', new T.Float32BufferAttribute(K, 3));
    G.setIndex(I);
    G = G.toNonIndexed();
    G.computeVertexNormals();
    return G;
  }
  function brazo() {
    const G = new T.Group(), gi = new T.Group(), AZ = 0x17357f, RJ = 0xc4242e, VD = 0x1c2a27, GR = 0xaab1b4, L1 = 23, L2 = 19.5, PV = [1.4, 10.6], P = [], Q = [];
    G.add(gi);
    P.push([rb(14.5, 2.7, 4.2, 0.12), VD, [0, 3.45, 0]], caja(3, 2, 0.1, 0x25362f, -4, 3.5, 2.13), caja(0.5, 2.7, 0.12, 0x25362f, 1.5, 3.45, 2.13), [cil(1.9, 2.6, 30), 0x17191b, [0, 6.1, 0]], [cil(2.2, 0.3, 30), 0x2c3034, [0, 7.3, 0]]);
    for (let i = 0; i < 6; i++) for (const z of [-1.7, 1.7]) P.push(...rueda(0.86, 1.05, -5.4 + i * 2.15, z), bar([-5.4 + i * 2.15, 0.9, z * 0.8], [-4.6 + i * 2.15, 2.2, z * 0.6], 0.2, VD, 4));
    const pad = [];
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      P.push(bar([x * 6.7, 4, z * 1.5], [x * 8, 0.6, z * 4.7], 0.55, VD, 4), bar([x * 7, 3, z * 1.4], [x * 8, 0.5, z * 4.4], 0.14, 0xc9cdd0, 8), caja(4.2, 0.26, 2, 0x4a5054, x * 8, 0.14, z * 4.9));
      pad.push([new T.BoxGeometry(4.22, 0.2, 2.02), 0xffffff, [x * 8, 0.13, z * 4.9]]);
    }
    P.push(caja(7.4, 0.12, 6.2, 0x7d8589, -1.4, 4.86, 0), ...baranda([[-5, 4.9, -3], [2.2, 4.9, -3], [2.2, 4.9, 3], [-5, 4.9, 3], [-5, 4.9, -3]]));
    for (const z of [2.4, 3]) P.push(bar([-7.6, 0.3, z], [-6.4, 4.9, z], 0.05, GR, 5));
    for (let i = 0; i < 9; i++) P.push(caja(0.3, 0.05, 0.6, GR, -7.5 + i * 0.13, 0.7 + i * 0.5, 2.7));
    malla(P, G);
    G.add(new T.Mesh(mergeParts(pad), rayas));
    // el cuerpo: la sala de máquinas azul, el pasillo con barandilla y el brazo rojo de la cabina
    Q.push([rb(9.6, 2.5, 3.7, 0.2), AZ, [-4.4, 9.4, 0]], [rb(1.5, 3.3, 3.9, 0.25), AZ, [-9.4, 9.6, 0]], caja(9, 0.5, 3.4, 0x17191b, -3.6, 7.8, 0), caja(2.4, 0.3, 1.6, 0x122a66, -5.6, 10.75, 0), ...[-1, 1].map(s => caja(9.4, 0.12, 1, 0x7d8589, -4.2, 8.15, s * 2.4)),
      ...baranda([[-8.8, 8.2, 2.85], [0.4, 8.2, 2.85]]), ...baranda([[-8.8, 8.2, -2.85], [0.4, 8.2, -2.85]]), [rb(2.6, 3, 2, 0.2), AZ, [1.2, 9.6, 0]]);
    malla(Q, gi);
    rotulo(gi, '300', '#eef0f2', 2.2, 0.85, -3.4, 9.7, 1.87);
    const cz = 2.7, cb = new T.Group();
    malla([bar([1.2, 8.8, cz], [2.6, 13.6, cz], 0.3, RJ, 4), bar([0.2, 8.8, cz], [2.4, 13.4, cz], 0.24, RJ, 4), bar([2.6, 13.6, cz], [4.4, 10.4, cz], 0.26, RJ, 4), bar([1.6, 9.2, cz - 0.5], [3.4, 12, cz - 0.5], 0.13, 0xc9cdd0, 8), caja(3.4, 0.14, 2.1, 0x7d8589, 5.4, 9.9, cz), ...baranda([[4, 9.95, cz + 1], [6.2, 9.95, cz + 1]])], cb);
    gi.add(cb);
    const cab = cabina(RJ, gi, 5.9, 10.0, cz), b1 = new T.Group(), b2 = new T.Group();
    b1.position.set(PV[0], PV[1], 0);
    gi.add(b1);
    b1.add(b2);
    b2.position.x = L1;
    const dob = m => Object.assign(m, { castShadow: true, receiveShadow: true });
    b1.add(dob(new T.Mesh(viga(L1, 1.7, 1.15, 2.1, 1.35, AZ, 1.1), VC)));
    b2.add(dob(new T.Mesh(viga(L2, 1.1, 0.62, 1.5, 0.62, AZ, 0), VC)));
    malla([[cil(0.75, 1.5, 18), AZ, [L1, 0, 0], [Math.PI / 2, 0, 0]], [cil(0.3, 1.9, 12), 0x3a3e42, [L1, 0, 0], [Math.PI / 2, 0, 0]], caja(1.1, 1.7, 0.7, AZ, 6.6, 2.1, 0), ...[-0.42, 0.42].map(z => bar([6.9, 2.9, z], [L1 - 1, 1.1, z], 0.13, AZ, 6)), ...[-0.2, 0.2].map(z => bar([12, 2, z], [L1 - 2.5, 0.9, z], 0.05, NG, 5))], b1);
    rotulo(b1, 'PUERTO', '#eef0f2', 5.4, 1.2, 9.6, 1.1, 0.8);
    const c1 = [-0.7, 0.7].map(z => [z, hilo(gi, 0.3, MAT(0x20262b, 0.5, 0.3)), hilo(gi, 0.17, hierro)]), mk = marco(), rot = new T.Group(), Z = 0xe2a81a;
    malla([[cil(0.62, 0.5, 18), Z, [0, 2.1, 0]], [rb(1.1, 0.8, 0.9, 0.1), Z, [0, 2.7, 0]], [cil(0.45, 0.6, 16), 0x2a2d30, [0, 1.6, 0]], ...[-1, 1].flatMap(x => [-1, 1].map(z => bar([x * 0.3, 1.5, z * 0.3], [x * 1.3, 0.6, z * 0.5], 0.12, Z, 5)))], rot);
    G.add(mk, rot);
    const TOP = 3.1;   // del marco a la punta del brazo
    const dis = (r, y) => Math.hypot(r - PV[0], y + TOP - PV[1]);
    function pon(a, r, y, su = 0, sv = 0) {
      const R = clamp(dis(r, y), 6, L1 + L2 - 0.02), al = Math.atan2(y + TOP - PV[1], r - PV[0]), q = Math.acos(clamp((L1 * L1 + R * R - L2 * L2) / (2 * L1 * R), -1, 1)), e = Math.acos(clamp((L1 * L1 + L2 * L2 - R * R) / (2 * L1 * L2), -1, 1));
      gi.rotation.y = -a;
      b1.rotation.z = al + q;
      b2.rotation.z = e - Math.PI;
      const w = al + q, x = PV[0] + 6.4 * Math.cos(w) - 2.2 * Math.sin(w), h = PV[1] + 6.4 * Math.sin(w) + 2.2 * Math.cos(w);
      for (const [z, f1, f2] of c1) {
        f1([-1.6, 10.6, z], [lerp(-1.6, x, 0.55), lerp(10.6, h, 0.55), z]);
        f2([lerp(-1.6, x, 0.5), lerp(10.6, h, 0.5), z], [x, h, z]);
      }
      const X = r * Math.cos(a) + su, V = r * Math.sin(a) + sv;
      mk.position.set(X, y, V);
      rot.position.copy(mk.position);
    }
    return { n: 300, G, gi, cab, pon, tope: () => 24, r0: 10, r1: 38, cuelga: false, largo: () => 6, puede: (r, y) => dis(r, y) < L1 + L2 - 0.4 && dis(r, y) > 7 };
  }

  // =====================================================================================
  //  LOS ESTIBADORES: polo naranja de manga larga con el cuello y los puños azules, pantalón azul marino con rodilleras naranjas y bandas grises
  // =====================================================================================
  // aY: de los pies (0) a la cabeza (1); aX: hacia los lados, con los brazos abiertos
  const ROPA = `float aY = (vOb.y + 1.0) * 0.5, aX = abs(vOb.x); vec3 na = vec3(0.93, 0.17, 0.015), az = vec3(0.012, 0.018, 0.045), gr = vec3(0.55, 0.57, 0.58);`;
  const TRAJE = `diffuseColor.rgb = aY > 0.42 ? na : az;
    if (aX < 0.3 && aY > 0.6 && aY < 0.655) diffuseColor.rgb = gr;
    if (aX < 0.3 && aY > 0.93) diffuseColor.rgb = az;
    if ((aX > 0.42 && aX < 0.5) || (aX > 0.62 && aX < 0.7)) diffuseColor.rgb = gr;
    if (aX > 0.88) diffuseColor.rgb = az;`;
  const PIERNA = `if (aY < 0.46 && aX < 0.3) {
      diffuseColor.rgb = aY > 0.17 && aY < 0.23 ? na : (aY > 0.14 && aY < 0.17) || (aY > 0.23 && aY < 0.26) ? gr : az;
    }`;
  function tinta(m, nombre, cuerpo) {
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vOb; void main() { vOb = position;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n ${nombre === 'pantalon' ? 'if (position.y < -0.1 && abs(position.x) < 0.3) transformed += objectNormal * 0.02;' : ''}`);
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vOb; void main() {').replace('#include <color_fragment>', `#include <color_fragment>\n ${ROPA} ${cuerpo}`);
    };
    m.customProgramCacheKey = () => 'estibador-' + nombre;
    return m;
  }
  function estibador(cara = 'leo', fuerte = 0, co = 0xf2c21a) {
    const src = RIDERS.leo || RIDERS.kai;
    if (!src) return null;
    const h = setupHuman({ scene: T.SkeletonUtils.clone(src.sc0 || src.sc) });
    if (!h) return null;
    h.sc.traverse(o => {
      if (!o.isMesh) return;
      if (/^(arnes|barra_arnes|dilatacion|ceja_|cartilago|casco|mo[ñn])/.test(o.name)) o.visible = false;
      if (o.name === 'neopreno') o.material = tinta(MAT(0xffffff, 0.86, 0), 'traje', TRAJE);
    });
    faceSkin(h.sc, cara);
    h.sc.traverse(o => { if (o.isMesh && o.name === 'Human') o.material = tinta(o.material.clone(), 'pantalon', PIERNA); });
    const inn = new T.Group(), body = new T.Group(), DK = 0x141517;
    inn.add(body);
    body.add(h.root);
    inn.updateMatrixWorld(true);
    for (const s of ['Left', 'Right']) {   // las botas
      const a = h.b[s + 'Foot'].getWorldPosition(V3()), b = h.b[s + 'ToeBase'].getWorldPosition(V3()), L = b.z - a.z, o = new T.Group();
      malla([[new T.SphereGeometry(1, 14, 10), DK, [(b.x - a.x) * 0.6, 0.008, L * 0.6], [0, 0, 0], [0.06, 0.066, 0.165]], [new T.CylinderGeometry(0.058, 0.064, 0.17, 14), DK, [0, 0.07, -0.008]]], o);
      o.position.set(a.x, Math.min(a.y, b.y), a.z);
      body.add(o);
      body.updateMatrixWorld(true);
      h.b[s + 'Foot'].attach(o);
    }
    if (fuerte) {
      h.sc.userData.fort = 1;   // se copia con el cuerpo: también se ve así en la pantalla de los demás
      const gu = MAT(0x2a2d31, 0.8, 0);
      h.sc.traverse(o => { if (o.isMesh && /guante/.test(o.name)) o.material = gu; });
    } else {
      const o = casco(co), p = h.b.Head.getWorldPosition(V3());
      o.position.set(p.x, p.y + 0.092, p.z + 0.012);
      o.scale.setScalar(0.98);
      body.add(o);
      body.updateMatrixWorld(true);
      h.b.Head.attach(o);
    }
    body.rotation.y = Math.PI / 2;
    inn.updateMatrixWorld(true);
    return { h, inn, body };
  }
  // una postura fija: f coloca J, y se deja J como estaba
  // el Cuello: músculo y, sobre todo, cuello. Los huesos se ensanchan después de ponerlo en su postura (y se deshace antes de la siguiente)
  const GORDO = [['Neck', 1.6, 1.75], ['Head', 0.8, 1.06], ['LeftArm', 1.7, 1], ['LeftForeArm', 1.55, 1], ['LeftHand', 1.15, 1], ['RightArm', 1.7, 1], ['RightForeArm', 1.55, 1], ['RightHand', 1.15, 1]];
  const PADRE = { Head: 'Neck', LeftForeArm: 'LeftArm', LeftHand: 'LeftForeArm', RightForeArm: 'RightArm', RightHand: 'RightForeArm' };
  function pescuezo() {   // una columna con sus tendones, de la clavícula a detrás de la oreja, la nuez, las venas y los trapecios. De 0 (abajo) a 1 (la mandíbula); +Z, el frente
    const N = 64, M = 26, P = [], I = [], K = [], c = new T.Color(), gau = (x, w) => Math.exp(-((x / w) ** 2));
    for (let i = 0; i <= M; i++) {
      const t = i / M, y = -0.22 + t * 1.42;
      for (let k = 0; k < N; k++) {
        const a = (k / N) * TAU, f = Math.abs(a > Math.PI ? a - TAU : a), b = clamp(y, 0, 1);   // f: 0 delante, π detrás
        let r = 0.113 + 0.055 * (1 - b) ** 2 + 0.05 * clamp(-y, 0, 1) - 0.1 * smooth(0.78, 1.2, y) ** 1.6;
        const ten = f - lerp(0.2, 1.75, b ** 0.8), vena = f - lerp(0.75, 1.15, b) - 0.09 * Math.sin(y * 9);
        r += (0.011 * gau(ten, 0.3) - 0.004 * gau(ten - 0.5, 0.2) - 0.005 * gau(f, 0.15)) * (1 - smooth(0.8, 1.05, y)) + 0.007 * gau(f, 0.1) * gau(y - 0.5, 0.12) + 0.0035 * gau(vena, 0.045);
        r += 0.02 * gau(f - 2.55, 0.5) * (1 - 0.7 * b) - 0.012 * gau(f - Math.PI, 0.16) + 0.05 * gau(f - 1.6, 0.5) * smooth(0.45, -0.1, y);
        P.push(Math.sin(a) * r * 1.06, y, Math.cos(a) * r * 0.94);
        c.set(0xb27b57).multiplyScalar(1 - 0.1 * gau(ten - 0.5, 0.2) - 0.12 * gau(f, 0.12) + 0.05 * gau(ten, 0.2));
        K.push(c.r, c.g, c.b);
        if (i < M) {
          const q = i * N + k, w = i * N + ((k + 1) % N);
          I.push(q, w, q + N, w, w + N, q + N);
        }
      }
    }
    const G = new T.BufferGeometry();
    G.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    G.setAttribute('color', new T.Float32BufferAttribute(K, 3));
    G.setIndex(I);
    G.computeVertexNormals();
    const o = new T.Mesh(G, MAT(0xffffff, 0.55, 0, { vertexColors: true }));
    o.castShadow = o.receiveShadow = true;
    return o;
  }
  function casco(W = 0xf4f3ee) {
    const o = new T.Group();
    malla([[new T.SphereGeometry(1, 26, 12, 0, TAU, 0, Math.PI / 2), W, [0, 0, 0], [0, 0, 0], [0.108, 0.122, 0.13]], [new T.CylinderGeometry(1, 1.03, 0.012, 26), W, [0, 0, 0.012], [0, 0, 0], [0.12, 1, 0.152]],
      [rb(0.035, 0.03, 0.2, 0.012), W, [0, 0.114, -0.005]], ...[-1, 1].map(s => [rb(0.012, 0.035, 0.19, 0.005), W, [s * 0.045, 0.102, -0.005], [0, 0, -s * 0.4]]), [new T.CylinderGeometry(0.112, 0.112, 0.012, 24), 0xf07a1c, [0, 0.022, 0], [0, 0, 0], [1, 1, 1.2]]], o);
    return o;
  }
  const e1 = V3(), e2 = V3(), GX = 1.42, GY = 0.95, GZ = 1.36;
  function hincha(h, si) {   // h: el cuerpo (setupHuman). Se quita antes de cada postura y se vuelve a poner después
    const b = h.b, oculta = b.Head.scale.x < 0.1;   // en primera persona no lleva cabeza
    for (const [n, w, l] of GORDO) {
      if (n === 'Head' && oculta) continue;
      const p = si && GORDO.find(e => e[0] === PADRE[n]);
      if (si) b[n].scale.set(w / (p ? p[1] : 1), l / (p ? p[2] : 1), w / (p ? p[1] : 1));
      else b[n].scale.set(1, 1, 1);
    }
    h.root.scale.set(GX, GY, GZ);
    if (!si) return;
    if (!h.cue) h.root.add(h.cue = pescuezo(), h.cas = casco());
    h.cue.visible = h.cas.visible = !oculta;
    h.root.updateMatrixWorld(true);
    h.root.worldToLocal(b.Neck.getWorldPosition(e1));
    h.root.worldToLocal(b.Head.getWorldPosition(e2));
    h.cue.position.set(e1.x, e1.y, e1.z - 0.012 / GZ);
    h.cue.scale.set(1 / GX, e2.y - e1.y - 0.015, 1 / GZ);
    h.cas.position.set(e2.x, e2.y + 0.118 / GY, e2.z + 0.026 / GZ);
    h.cas.scale.set(1 / GX, 1 / GY, 1 / GZ);
  }
  // con una caja en las manos (h.lleva: estibadores.js), los brazos van delante
  function agarra(j) {
    for (const [A, E, S, s] of [[j.aF, j.eF, j.sF, 1], [j.aB, j.eB, j.sB, -1]]) {
      A.set(s * 0.27, j.ch.y - 0.3, j.ch.z + 0.36);
      E.lerpVectors(S, A, 0.5);
      E.x += s * 0.08;
      E.y -= 0.12;
    }
    j.gF = j.gB = 0.6;
  }
  const pone = poseHuman;
  poseHuman = function (h, j) {
    const F = h.sc.userData.fort;
    if (F) hincha(h, false);
    if (h.lleva) agarra(j);
    pone(h, j);
    if (F) hincha(h, true);
  };
  function postura(q, f) {
    const J0 = {};
    for (const k in J) J0[k] = J[k] && J[k].isVector3 ? J[k].clone() : J[k];
    f();
    q.inn.updateMatrixWorld(true);
    poseHuman(q.h, J);
    for (const k in J0) if (J0[k] && J0[k].isVector3) J[k].copy(J0[k]);
    else J[k] = J0[k];
  }
  return { cables, brazo, estibador, postura, cabina, marco };
})();
window.__MOD = GRUMOD;
{   // si el personaje guardado es un portuario, puede que los modelos hayan llegado antes que este archivo
  let r = null;
  try {
    r = localStorage.getItem('kite-rider');
  } catch (e) { /* sin memoria */ }
  if (RESTIB[r] && HUMAN && RIDERS[r]) setRider(r);
}
