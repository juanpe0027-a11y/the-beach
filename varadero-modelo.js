'use strict';
// =====================================================================================
//  CÓMO SON la grúa del varadero, sus eslingas, los calzos y la lancha de proa abierta. Quien los mueve es varadero.js.
//  Todo va en el sistema del varadero (grupo g): x hacia tierra por el eje del foso, z hacia el sur, y desde el suelo; el foso es x < 0.
//  h: hacia dónde mira la grúa, por el lado abierto (0, tierra; π, el agua). y: a qué altura van los ganchos. El barco cuelga con la proa hacia atrás
// =====================================================================================
const VARMOD = (() => {
  const O = [-566.35, -179.95], A = 0.1442, H = MAR.H, PI = Math.PI, { rb, bar, cil } = COCHES, BX = 3.1, BZ = 3, GAN = 1.35, REP = 0.95;   // GAN: del gancho a la flotación del barco; REP: a qué altura descansa en el calzo
  const bx = (w, h, d) => new T.BoxGeometry(w, h, d), VC = MAT(0xffffff, 0.5, 0.15, { vertexColors: true }), g = new T.Group();
  const CAL = [[12, -11], [22, -11], [32, -11], [14, 9.2], [25, 9.2]].map(([x, z]) => ({ x, z, h: z < 0 ? PI / 2 : -PI / 2 }));   // los calzos, y cómo se pone la grúa
  const ca = Math.cos(A), sa = Math.sin(A), mundo = (x, z) => [O[0] + ca * x + sa * z, O[1] - sa * x + ca * z], local = (x, z) => [(x - O[0]) * ca - (z - O[1]) * sa, (x - O[0]) * sa + (z - O[1]) * ca];
  g.position.set(O[0], H, O[1]);
  g.rotation.y = A;
  scene.add(g);
  function pieza(P, padre, m = VC) {
    const o = new T.Mesh(mergeParts(P), m);
    o.castShadow = o.receiveShadow = true;
    padre.add(o);
    return o;
  }
  function malla(V, I) {
    const e = new T.BufferGeometry();
    e.setAttribute('position', new T.Float32BufferAttribute(V, 3));
    e.setIndex(I);
    e.computeVertexNormals();
    return e;
  }

  // =====================================================================================
  //  LA LANCHA: de proa abierta, blanca con una franja de color. Mira a +Z y flota con y = 0 en el agua
  // =====================================================================================
  const cristal = new T.MeshStandardMaterial({ color: 0x2b4450, transparent: true, opacity: 0.5, roughness: 0.05, metalness: 0.3, side: T.DoubleSide, depthWrite: false });
  const BL = 0xf6f5f0, CR = 0xe9e2d2, GR = 0x8e979c, CO = 0xf4efe4, CR2 = 0xddd3bf, ACE = 0xd8dcde, N = 30, Z0 = -2.95, L = 6.1;
  // las curvas, de popa (t = 0) a proa (1): media manga, borda, pantoque y quilla
  const manga = t => t < 0.42 ? lerp(1.1, 1.2, t / 0.42) : 1.2 * Math.pow(Math.max(0, 1 - Math.pow((t - 0.42) / 0.58, 2.7)), 0.66);
  const borda = t => 0.84 + 0.2 * t * t, pant = t => 0.1 + 0.62 * Math.pow(t, 3.2), quilla = t => -0.34 + 1.02 * Math.pow(t, 4.2);
  const lado = (t, k) => [manga(t) * lerp(0.86, 1, Math.pow(k, 0.7)), lerp(pant(t), borda(t), k), 0.32 * k * t * t];   // k: 0 en el pantoque y 1 en la borda
  function banda(f) {   // una banda del casco entre dos curvas, a los dos lados
    const V = [], I = [];
    for (const s of [1, -1]) for (let i = 0; i <= N; i++) {
      const t = i / N, [p, q] = f(t), z = Z0 + L * t, o = V.length / 3;
      V.push(s * p[0], p[1], z + (p[2] || 0), s * q[0], q[1], z + (q[2] || 0));
      if (i) I.push(...(s > 0 ? [o - 2, o, o - 1, o, o + 1, o - 1] : [o - 2, o - 1, o, o, o - 1, o + 1]));
    }
    return malla(V, I);
  }
  function casco(franja) {
    const den = t => Math.max(0, manga(t) - 0.2), ab = t => t > 0.13 && t < 0.93, alto = t => borda(t) + 0.05, P = [];
    const tira = (a, b, c) => P.push([banda(t => [lado(t, a), lado(t, b)]), c]);
    P.push([banda(t => [[0.001, quilla(t)], [manga(t) * 0.86, pant(t)]]), BL]);
    tira(0, 0.22, BL);
    tira(0.22, 0.27, GR);
    tira(0.27, 0.62, franja);
    tira(0.62, 0.66, GR);
    tira(0.66, 1, BL);
    P.push([banda(t => [lado(t, 1), [den(t), alto(t), 0.3 * t * t]]), BL]);   // la regala y, por dentro, la bañera
    P.push([banda(t => [[ab(t) ? den(t) : 0, alto(t), 0.3 * t * t], [ab(t) ? den(t) * 0.93 : 0, ab(t) ? 0.3 : alto(t), 0.25 * t * t]]), CR]);
    P.push([banda(t => [[ab(t) ? den(t) * 0.93 : 0, 0.3], [0, 0.3]]), 0xb9b3a4]);
    P.push([bx(2.18, 0.76, 0.06), BL, [0, 0.46, Z0]], [rb(2.1, 0.1, 0.62, 0.05), BL, [0, 0.3, Z0 - 0.3]], [bx(1.7, 0.02, 0.44), 0xb98d5a, [0, 0.36, Z0 - 0.3]]);   // el espejo y la plataforma de baño
    return P;
  }
  function interior(franja) {   // el solárium de popa, el banco, los dos asientos, las consolas y los cojines de proa
    const P = [[bx(1.9, 0.55, 0.9), CR, [0, 0.55, -2.42]], [rb(1.8, 0.2, 0.5, 0.08), CO, [0, 0.62, -1.72]], [rb(1.8, 0.5, 0.16, 0.07), CO, [0, 0.85, -1.94], [-0.12, 0, 0]]];
    for (let i = 0; i < 3; i++) P.push([rb(0.62, 0.17, 0.86, 0.08), i === 1 ? CR2 : CO, [-0.64 + i * 0.64, 0.88, -2.42]]);
    for (const s of [-1, 1]) {
      P.push([rb(0.54, 0.22, 0.52, 0.09), CO, [s * 0.52, 0.72, -0.42]], [rb(0.54, 0.56, 0.17, 0.08), CO, [s * 0.52, 1.02, -0.68], [-0.14, 0, 0]]);
      P.push([rb(0.4, 0.3, 0.19, 0.06), franja, [s * 0.52, 1.04, -0.67], [-0.14, 0, 0]], [cil(0.07, 0.35, 10), 0x6d757a, [s * 0.52, 0.45, -0.42]]);
      P.push([rb(0.62, 0.62, 0.5, 0.08), BL, [s * 0.6, 0.62, 0.62]], [rb(0.6, 0.12, 0.42, 0.05), 0x22282d, [s * 0.6, 0.98, 0.52], [0.35, 0, 0]]);
      P.push([rb(0.42, 0.18, 1.35, 0.07), CO, [s * 0.56, 0.62, 1.55], [0, -s * 0.22, 0]], [rb(0.1, 0.32, 1.25, 0.05), CR2, [s * 0.74, 0.8, 1.52], [0, -s * 0.24, 0]]);
    }
    return P;
  }
  function herrajes() {   // pasamanos, cornamusas, volante, luz de proa y la cola del motor
    const M = [[new T.TorusGeometry(0.17, 0.022, 8, 22), 0x22262a, [0.6, 1.08, 0.24], [-0.6, 0, 0]], [cil(0.02, 0.24, 6), 0x9aa1a5, [0.6, 1.04, 0.33], [0.9, 0, 0]], [cil(0.03, 0.03, 8), 0xc42a22, [0, 1.13, 3.12]]];
    for (const s of [-1, 1]) {
      M.push(bar([s * 1.02, 1.0, -2.5], [s * 1.12, 1.04, -1.1], 0.02, ACE, 6), bar([s * 0.98, 1.09, 1.35], [s * 0.7, 1.2, 2.35], 0.018, ACE, 6));
      M.push([cil(0.05, 0.05, 10), ACE, [s * 1.07, 0.98, -2.72]], [cil(0.05, 0.05, 10), ACE, [s * 0.5, 1.12, 2.62]]);
    }
    M.push([rb(0.36, 0.5, 0.3, 0.06), 0x2a2e32, [0, 0.02, Z0 - 0.24]], [rb(0.14, 0.62, 0.3, 0.05), 0x2a2e32, [0, -0.32, Z0 - 0.32]], [cil(0.05, 0.36, 10), 0x2a2e32, [0, -0.36, Z0 - 0.42], [PI / 2, 0, 0]]);
    for (let i = 0; i < 3; i++) M.push([bx(0.06, 0.34, 0.03), 0xaab0b3, [0, -0.36, Z0 - 0.62], [0, 0.3, i * PI * 2 / 3]]);
    return M;
  }
  function parabrisas(G, M) {   // envolvente, con su marco
    const V = [], I = [], n = 28, ab = [], ar = [];
    for (let i = 0; i <= n; i++) {
      const a = i / n * 2 - 1, k = Math.abs(a), x = Math.sign(a) * 1.05 * Math.pow(k, 0.8), z = 1.22 - 1.75 * Math.pow(k, 2.6), y = lerp(1.06, 0.95, k), al = 0.52 * Math.pow(1 - Math.pow(k, 5), 0.8);
      ab.push(V3(x, y, z));
      ar.push(V3(x * (1 - 0.1 * al), y + al, z - 0.55 * al));
      V.push(...ab[i].toArray(), ...ar[i].toArray());
      if (i) I.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
    }
    const c = new T.Mesh(malla(V, I), cristal);
    c.renderOrder = 3;
    G.add(c);
    for (const q of [ar, ab]) M.push([new T.TubeGeometry(new T.CatmullRomCurve3(q), 40, 0.02, 6), ACE]);
    for (const i of [9, 19]) M.push(bar(ab[i].toArray(), ar[i].toArray(), 0.018, ACE, 6));
  }
  const mLan = MAT(0xffffff, 0.28, 0.02, { vertexColors: true, side: T.DoubleSide }), mHer = MAT(0xffffff, 0.28, 0.7, { vertexColors: true });
  function lancha(franja) {
    const G = new T.Group(), M = herrajes();
    parabrisas(G, M);
    pieza([...casco(franja), ...interior(franja)], G, mLan);
    pieza(M, G, mHer);
    return { o: G, L: 6.7, W: 2.4 };
  }
  function clasico([k, largo, c]) {   // uno como los del puerto (nautico.js)
    const K = NAUT.KIND[k], s = largo / K.L, m = new T.InstancedMesh(K.g, NAUT.bm, 1), o = new T.Group();
    m.setMatrixAt(0, new T.Matrix4().makeScale(s, s, s));
    m.setColorAt(0, new T.Color(c));
    m.castShadow = true;
    m.frustumCulled = false;
    o.add(m);
    return { o, L: largo, W: K.W * s };
  }
  // los barcos: los de tierra de siempre (0-2) y los que van llegando, que empiezan por la de la franja azul marino
  const BA = [['crucero', 7.4, 0x23508f], 0x8f2230, ['lancha', 6.4, 0x2f6f73], 0x1c2b52, 0x17616b, 0x23272b, 0x7a1f2b, 0x2a5fa6].map((q, id) => {
    const b = typeof q === 'number' ? lancha(q) : clasico(q);
    b.o.visible = false;
    g.add(b.o);
    return { id, ...b };
  });

  // =====================================================================================
  //  LA GRÚA: cuatro patas con ruedas, dos vigas largas y una sola atravesada, atrás. Mira a +X
  // =====================================================================================
  const AZ = 0x1f5fae, AZ2 = 0x184a8a, NG = 0x1a1c1e, GRI = 0xaeb5b9, AM = 0xf0c02c, C = new T.Group(), RU = [], Y = 6.9;
  g.add(C);
  const rueda = (() => {
    const m = [[cil(0.6, 0.42, 26), NG, [0, 0, 0], [PI / 2, 0, 0]], [cil(0.34, 0.46, 18), GRI, [0, 0, 0], [PI / 2, 0, 0]]];
    for (let i = 0; i < 6; i++) m.push([bx(0.07, 0.07, 0.5), 0x6d7478, [Math.cos(i) * 0.22, Math.sin(i) * 0.22, 0]]);
    for (let i = 0; i < 16; i++) m.push([bx(0.05, 0.09, 0.44), 0x0f1011, [Math.cos(i * PI / 8) * 0.595, Math.sin(i * PI / 8) * 0.595, 0], [0, 0, i * PI / 8 + PI / 2]]);
    return mergeParts(m);
  })();
  const baranda = (P, a, b, y) => {   // de a a b, con sus pies
    for (const q of [0.55, 1.0]) P.push(bar([a[0], y + q, a[1]], [b[0], y + q, b[1]], 0.022, GRI, 6));
    for (let i = 0; i <= 5; i++) {
      const x = lerp(a[0], b[0], i / 5), z = lerp(a[1], b[1], i / 5);
      P.push(bar([x, y - 0.03, z], [x, y + 1, z], 0.022, GRI, 6));
    }
  };
  function pata(P, e, s) {
    P.push([rb(0.5, Y - 1.1, 0.44, 0.05), AZ, [e * BX, 1.1 + (Y - 1.1) / 2, s * BZ]], [rb(0.95, 0.5, 0.56, 0.08), AZ2, [e * BX, 1.3, s * BZ]], [bx(0.06, 0.6, 0.46), AM, [e * (BX + 0.25), 1.95, s * BZ]]);
    P.push(bar([e * (BX - 0.1), Y - 1.5, s * BZ], [e * (BX - 1.4), Y - 0.1, s * BZ], 0.1, AZ, 6));
    const w = new T.Group(), rs = [-0.61, 0.61].map(q => {
      const r = new T.Mesh(rueda, VC);
      r.castShadow = true;
      r.position.x = q;
      w.add(r);
      return r;
    });
    w.position.set(e * BX, 0.62, s * BZ);
    pieza([[bx(1.3, 0.16, 0.2), AZ2, [0, 0.14, s * 0.3]], [cil(0.16, 0.6, 12), GRI, [0, 0.45, 0]]], w);
    C.add(w);
    RU.push({ w, rs, e });
  }
  {
    const P = [];
    for (const s of [-1, 1]) {
      pata(P, -1, s);
      pata(P, 1, s);
      P.push([rb(BX * 2 + 0.7, 0.62, 0.46, 0.06), AZ, [0, Y + 0.1, s * BZ]], [bx(BX * 2, 0.05, 0.5), GRI, [0, Y + 0.43, s * BZ]]);
      baranda(P, [-BX, s * (BZ + 0.24)], [BX, s * (BZ + 0.24)], Y + 0.43);
      for (const e of [-1, 1]) P.push([cil(0.24, 0.7, 18), 0x555c60, [e * 1.55, Y - 0.34, s * (BZ - 0.02)], [PI / 2, 0, 0]], [cil(0.3, 0.06, 18), AM, [e * 1.55, Y - 0.34, s * (BZ - 0.38)], [PI / 2, 0, 0]], [bx(0.4, 0.36, 0.3), AZ2, [e * 1.55 + 0.4, Y - 0.32, s * BZ]]);   // los tambores
    }
    P.push([rb(0.6, 0.74, BZ * 2 + 0.5, 0.06), AZ, [-BX, Y + 0.12, 0]], [bx(0.5, 0.05, BZ * 2), GRI, [-BX, Y + 0.51, 0]]);
    baranda(P, [-BX - 0.28, -BZ], [-BX - 0.28, BZ], Y + 0.51);
    P.push([rb(1.9, 1.15, 0.85, 0.08), 0xe9ebea, [-1.6, 1.75, -BZ - 0.72]], [bx(1.5, 0.7, 0.03), 0x565d62, [-1.6, 1.75, -BZ - 1.15]], [cil(0.06, 0.8, 8), 0x55595c, [-1, 2.65, -BZ - 0.72]], [bx(2, 0.12, 0.9), AZ2, [-1.6, 1.12, -BZ - 0.7]]);   // el motor
    P.push([bx(1.9, 0.12, 1.1), AZ2, [-1.5, 1.12, BZ + 0.92]], [new T.SphereGeometry(0.12, 10, 8), 0xf0961c, [-BX, Y + 0.65, BZ - 0.3]]);
    for (let i = 0; i < 9; i++) P.push([cil(0.018, 0.42, 6), GRI, [-BX - 0.34, 1.6 + i * 0.6, BZ], [PI / 2, 0, 0]]);   // la escalera
    for (const s of [-0.21, 0.21]) P.push(bar([-BX - 0.34, 1.3, BZ + s], [-BX - 0.34, 7.9, BZ + s], 0.022, GRI, 6));
    pieza(P, C);
  }
  const cab = GRUMOD.cabina(0xf2f3f1, C, -1.45, 1.22, BZ + 0.98);

  // =====================================================================================
  //  LAS ESLINGAS: los cables, la polea con su gancho y la cinta, que cuelga a los lados o pasa por debajo del casco
  // =====================================================================================
  const cable = new T.CylinderGeometry(0.035, 0.035, 1, 6), mCa = MAT(0x2c3034, 0.4, 0.6), mCi = MAT(0xff8a12, 0.8, 0, { side: T.DoubleSide, emissive: 0xff7a00, emissiveIntensity: 0.18 }), v1 = V3(), v2 = V3(), arriba = V3(0, 1, 0);
  const uve = (() => {   // la cinta por debajo del casco
    const V = [], I = [], n = 28;
    for (let i = 0; i <= n; i++) {
      const c = Math.cos(PI * i / n), z = -Math.sign(c) * 1.5 * Math.pow(Math.abs(c), 0.62), d = -1.72 * Math.pow(Math.max(0, Math.sin(PI * i / n)), 0.5);
      V.push(-0.25, d, z, 0.25, d, z);
      if (i) I.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
    }
    return malla(V, I);
  })();
  const ES = [-1.55, 1.55].map(x => {
    const u = new T.Mesh(uve, mCi);
    u.castShadow = true;
    C.add(u);
    return { x, u, L: [-1, 1].map(s => {
      const p = new T.Group(), cs = [-0.09, 0.09].map(d => ({ d, c: new T.Mesh(cable, mCa) }));
      pieza([[rb(0.3, 0.34, 0.2, 0.05), AM, [0, 0.34, 0]], [cil(0.13, 0.24, 14), 0x5a6165, [0, 0.38, 0], [PI / 2, 0, 0]], [new T.TorusGeometry(0.09, 0.03, 8, 16, 4.6), 0x34393c, [0, 0.06, 0]]], p);
      const t = pieza([[bx(0.5, 1.7, 0.03), 0xffffff, [0, -0.85, 0]]], p, mCi);
      C.add(p, ...cs.map(q => q.c));
      return { p, t, cs, s };
    }) };
  });
  // vacías cuelgan de lado a lado, como una hamaca; al llegar a un barco se abren (ab: 1) para poder bajar por fuera, y enganchadas pasan por debajo
  let ab = 0;
  function eslingas(y, lleno, sobre, dt) {
    ab = clamp(ab + (sobre ? 2.4 : -2.4) * dt, 0, 1);
    const uv = lleno ? 1 : clamp(1 - ab * 2, 0, 1), ti = lleno ? 0 : clamp(ab * 2 - 1, 0, 1);
    for (const { x, u, L: l } of ES) {
      u.visible = uv > 0.02;
      u.scale.y = Math.max(uv, 0.02);
      u.position.set(x, y, 0);
      for (const { p, t, cs, s } of l) {
        p.position.set(x, y, s * 1.52);
        t.visible = ti > 0.02;
        t.scale.y = Math.max(ti, 0.02);
        for (const { c, d } of cs) {
          v1.set(x + d, 6.5, s * 2.6);
          v2.set(x + d, y + 0.48, s * 1.52);
          c.position.lerpVectors(v1, v2, 0.5);
          c.scale.y = v1.distanceTo(v2);
          c.quaternion.setFromUnitVectors(arriba, v1.sub(v2).normalize());
        }
      }
    }
  }

  // =====================================================================================
  //  LOS CALZOS: las rayas del suelo, la cuna de hierro con sus brazos y los tacos de madera
  // =====================================================================================
  {
    const P = [], F = 0x2c5fa0, MD = 0x8a6a48, LI = 0xf0c02c;
    for (const { x, z } of CAL) {
      P.push([rb(1.7, 0.18, 0.18, 0.03), F, [x, 0.12, z]]);
      for (const e of [-1, 1]) {
        P.push([rb(0.2, 0.2, 4.6, 0.03), F, [x + e * 0.72, 0.12, z]], [bx(0.1, 0.012, 7.2), LI, [x + e * 2.05, 0.008, z]], [bx(4.2, 0.012, 0.1), LI, [x, 0.008, z + e * 3.6]], [rb(1.7, 0.18, 0.18, 0.03), F, [x, 0.12, z + e * 1.9]]);
        for (const q of [-1.9, 1.9]) P.push(bar([x + e * 0.8, 0.12, z + q], [x + e * 1.12, 0.98, z + q], 0.05, F, 8), [rb(0.1, 0.3, 0.42, 0.03), NG, [x + e * 1.09, 0.98, z + q], [0, 0, e * 0.75]]);
        P.push([bx(0.46, 0.36, 0.3), MD, [x, 0.39, z + e * 1.9]], [bx(0.4, 0.1, 0.26), 0xa58157, [x, 0.6, z + e * 1.9]]);
        OBST.push(Object.assign([...mundo(x, z + e * 1.45), 1.0], { cg: true }));
      }
    }
    for (const z of [5, -6.6]) P.push([bx(33, 0.012, 0.12), LI, [18, 0.008, z]]);   // el pasillo de la grúa
    pieza(P, g, MAT(0xffffff, 0.75, 0.05, { vertexColors: true })).castShadow = !IS_MOBILE;
  }

  let op = null, st = 0;
  function pon(x, z, h, y, lleno, sobre, giro, cr, rueda_, dentro, dt) {   // la grúa entera. sobre: hay un barco debajo; giro: cuánto gira; cr: hacia dónde ruedan; rueda_: lo que ha rodado; dentro: va alguien en la cabina
    C.position.set(x, 0, z);
    C.rotation.y = h;
    st = lerp(st, clamp(giro * 2.4, -0.6, 0.6), amort(dt, 5));
    for (const { w, rs, e } of RU) {
      w.rotation.y = lerp(w.rotation.y, cr + e * st, amort(dt, 6));
      for (const r of rs) r.rotation.z = -rueda_ / 0.6;
    }
    eslingas(y, lleno, sobre, dt);
    if (dentro && !op && RIDERS.leo && (op = GRUMOD.estibador('kai'))) {
      cab.add(op.inn);
      op.inn.position.set(-0.4, 0.04, 0);
      GRUMOD.postura(op, () => poseSeat(0, 0));
    }
    if (op) op.inn.visible = dentro;
  }
  return { g, O, A, H, BX, BZ, GAN, REP, CAL, BA, mundo, local, pon };
})();
