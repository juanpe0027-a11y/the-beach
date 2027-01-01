'use strict';
// =====================================================================================
//  EL BARCO Y LAS MOTOS DE AGUA DE «EL MERCANTE» (mercante.js): el portacontenedores que pasa mar adentro, con su pasillo por la borda desde donde tiran los
//  sacos, y las motos de los dos equipos: las de la policía, blancas y azules con sus luces, y las de los cacos, oscuras y con los sacos atados detrás.
//  Todo se hace la primera vez que hace falta. Ni el barco ni las motos llevan nombre de nadie.
//  El barco va hacia -X: su costado de tierra es el de z negativa del dibujo.
// =====================================================================================
const MERBAR = (() => {
  const P = { L: 152, B: 21, alto: 7.2, c: 0x1d3f5e, bajo: 0x6e2420, chim: 0xc9922e, pisos: 6 }, Y = P.alto + 0.06;   // Y: el pasillo donde se pisa
  let g = null;
  function barco() {
    if (g) return g;
    g = MUELLE.barco(P);
    const { rb } = COCHES, LAR = 92, N = 7, D = [];
    // los pasillos de la borda, con su rejilla, y las bitas
    for (const s of [-1, 1]) {
      D.push([new T.BoxGeometry(LAR, 0.12, 2.9), 0x77807c, [1, Y - 0.06, s * (P.B / 2 - 1.6)]]);
      for (let i = 0; i < 46; i++) D.push([new T.BoxGeometry(0.05, 0.02, 2.7), 0x565e5b, [-44 + i * 2, Y + 0.01, s * (P.B / 2 - 1.6)]]);
      for (let i = 0; i < 6; i++) D.push([rb(0.5, 0.45, 0.5, 0.12), 0xd9a520, [-38 + i * 16, Y + 0.22, s * (P.B / 2 - 2.6)]]);
    }
    const m = new T.Mesh(mergeParts(D), MAT(0xffffff, 0.75, 0.2, { vertexColors: true }));
    m.receiveShadow = true;
    g.add(m);
    // los contenedores: siete filas a lo largo, seis a lo ancho y de dos a cinco alturas
    const Q = [];
    let a = 7;
    const dado = n => (a = a * 48271 % 2147483647) % n;
    for (let i = 0; i < N; i++) for (let j = 0; j < 6; j++) {
      const alto = 2 + dado(3) + (j > 0 && j < 5 ? 1 : 0);
      for (let k = 0; k < alto; k++) Q.push([-38 + i * 13, P.alto + 0.1 + (k + 0.5) * 2.6, (j - 2.5) * 2.5, dado(97)]);
    }
    const c = new T.InstancedMesh(new T.BoxGeometry(12.19, 2.56, 2.44), CARGA.chapa, Q.length), O = new T.Object3D(), C = new T.Color();
    Q.forEach(([x, y, z, k], i) => {
      O.position.set(x, y, z); O.updateMatrix();
      c.setMatrixAt(i, O.matrix); c.setColorAt(i, C.set(CARGA.color(k)));
    });
    c.castShadow = c.receiveShadow = true;
    c.frustumCulled = false;
    g.add(c);
    g.rotation.y = Math.PI;
    scene.add(g);
    return g;
  }

  // =====================================================================================
  //  LAS MOTOS
  // =====================================================================================
  const G = {};
  const COL = [[[0xd2ea1c, 0x17429c], [0x5fcf2e, 0x15171a]], [[0xf0f3f2, 0x1b1e21], [0xd2ea1c, 0x2a4634], [0x5fcf2e, 0x3aa648]]];
  const letras = () => G.letras ||= [COCHES.dec(512, 100, (c, w, h) => {
    c.fillStyle = '#17429c'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 76px Arial'; c.fillText('POLICÍA', w / 2, h / 2 + 5, 480);
  }), COCHES.dec(512, 100, (c, w, h) => {   // la cinta de cuadros
    for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#17429c' : '#f4f6f7'; c.fillRect(i * w / 16, j * h / 2, w / 16 + 1, h / 2 + 1); }
  })];
  function moto(e) {
    const m = makeMoto(), g = m.g;
    G[e] ||= [0, 1].map(i => recolor(g.children[i].geometry, COL[e]));
    g.children[0].geometry = G[e][0]; g.children[1].geometry = G[e][1];
    for (const o of g.children.filter(q => q === m.sled || q.geometry && q.geometry.type === 'PlaneGeometry')) g.remove(o);   // sin camilla ni número
    m.sled = null;
    if (e) return m;
    const L = letras();
    for (const s of [-1, 1]) for (const [k, w, h, x, y, z, tl] of [[0, 0.56, 0.13, -0.92, 0.53, 0.247, 0], [1, 1.5, 0.16, -0.45, 0.285, 0.578, 0.36]]) {
      const o = new T.Mesh(new T.PlaneGeometry(w, h), L[k]);
      o.position.set(x, y, s * z);
      o.rotation.set(s * tl, s < 0 ? Math.PI : 0, 0);
      g.add(o);
    }
    // el mástil de las luces, detrás del asiento
    const c = COCHES.cil, palo = [[c(0.018, 0.62, 10), 0x2a2e31, [-1.42, 0.98, 0.2], [0, 0, 0.1]], [c(0.018, 0.62, 10), 0x2a2e31, [-1.42, 0.98, -0.2], [0, 0, 0.1]],
      [COCHES.rb(0.11, 0.04, 0.62, 0.015), 0x15171a, [-1.46, 1.29, 0]], [COCHES.rb(0.1, 0.07, 0.1, 0.02), 0xe9ecee, [-1.46, 1.34, 0]]];
    const p = new T.Mesh(mergeParts(palo), COCHES.mB);
    p.castShadow = true;
    g.add(p);
    m.lamps = [-1, 1].map(s => {
      const q = MAT(0x1d4fff, 0.15, 0.1, { transparent: true, opacity: 0.92, emissive: 0x1f55ff, emissiveIntensity: 0.15 });
      const o = new T.Mesh(COCHES.rb(0.1, 0.09, 0.2, 0.03), q);
      o.position.set(-1.46, 1.355, s * 0.17);
      g.add(o);
      return q;
    });
    return m;
  }
  function sacos(m) {   // los dos que lleva cada moto de caco, tumbados y atados donde iría otra persona
    const g = new T.Group();
    for (const [x, y, z, a] of [[-0.94, 1.02, 0.2, 0.3], [-1.3, 0.98, -0.14, -0.4]]) {
      const s = CACOSAS.saco();
      s.position.set(x, y, z); s.rotation.set(-Math.PI / 2 * Math.sign(z), 0, a); s.scale.setScalar(0.92);
      g.add(s);
    }
    g.visible = false;
    m.g.add(g);
    return g;
  }
  return { P, Y, barco, moto, sacos, get g() { return g; } };
})();
