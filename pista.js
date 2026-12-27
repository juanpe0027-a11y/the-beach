'use strict';
// =====================================================================================
//  EL CIRCUITO DE BUGGYS, lo que se ve: la tierra con sus rodadas, el barro y los charcos, el arco de salida con su semáforo, los neumáticos de
//  las curvas, los carteles y el aparcamiento. Por dónde va y qué altura tiene cada sitio está en pista-trazado.js (TRAZO).
//  La crono está en crono.js.
// =====================================================================================
const PISTA = (() => {
  const { W, FIN, LARGO, PASO } = TRAZO, NM = IS_MOBILE, g = new T.Group(), { rb, bar, cil, MX } = COCHES;
  world.add(g);
  const VC = { vertexColors: true };

  // ---- una tira de suelo que sigue la pista: de s0 a s1, con los puntos D a lo ancho. col(s, d) → [r, g, b, a]
  function tira(s0, s1, paso, D, col, alza, vv = 6) {
    const P = [], U2 = [], C = [], I = [], n = Math.round((s1 - s0) / paso), m = D.length;
    for (let i = 0; i <= n; i++) {
      const s = s0 + ((s1 - s0) * i) / n;
      for (const d of D) {
        const [x, z] = TRAZO.punto(s, d);
        P.push(x, groundH(x, z) + alza, z);
        U2.push(0.5 + d / (2 * FIN), s / vv);
        C.push(...col(s, d));
      }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) {
      const a = i * m + j, b = a + m;
      I.push(a, b, a + 1, a + 1, b, b + 1);
    }
    const G = new T.BufferGeometry();
    G.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    G.setAttribute('uv', new T.Float32BufferAttribute(U2, 2));
    G.setAttribute('color', new T.Float32BufferAttribute(C, 4));
    G.setIndex(I);
    G.computeVertexNormals();
    if (G.attributes.normal.getY(0) < 0) {
      for (let k = 0; k < I.length; k += 3) [I[k], I[k + 1]] = [I[k + 1], I[k]];
      G.setIndex(I);
      G.computeVertexNormals();
    }
    return G;
  }
  const cose = m => {
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  const LADOS = [-FIN, -6.5, -5.7, -5.1, -W, -3.9, -2.9, -1.9, -1.1, -0.75, -0.4, 0.4, 0.75, 1.1, 1.9, 2.9, 3.9, W, 5.1, 5.7, 6.5, FIN];
  // la tierra: rojiza y pisada por el centro, suelta en los bordes
  {
    const tex = canvasTex(512, 512, (c, w, h) => {
      c.fillStyle = '#b08a66';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) {
        const k = Math.random();
        c.fillStyle = k < 0.5 ? `rgba(70,44,26,${Math.random() * 0.22})` : `rgba(232,200,164,${Math.random() * 0.22})`;
        const r = 1 + Math.random() * 3.4;
        c.fillRect(Math.random() * w, Math.random() * h, r, r * (0.6 + Math.random()));
      }
      // las rodadas: los tacos marcados a lo largo
      for (const [x, a] of [[206, 0.3], [306, 0.3], [178, 0.17], [336, 0.17], [232, 0.14], [282, 0.14]]) {
        for (let y = 0; y < h; y += 16) {
          c.fillStyle = `rgba(66,42,24,${a})`;
          c.fillRect(x - 10, y, 8, 9);
          c.fillRect(x + 1, y + 8, 8, 9);
        }
        c.fillStyle = `rgba(76,48,28,${a * 0.6})`;
        c.fillRect(x - 12, 0, 23, h);
      }
      for (let i = 0; i < 240; i++) {   // piedrecillas
        const x = Math.random() * w, y = Math.random() * h, r = 1.5 + Math.random() * 3;
        c.fillStyle = 'rgba(40,26,16,.4)';
        c.fillRect(x + 1, y + 1, r, r);
        c.fillStyle = 'rgba(214,190,160,.85)';
        c.fillRect(x, y, r, r * 0.8);
      }
    }, { repeat: true });
    const m = MAT(0xffffff, 0.97, 0, { map: tex, vertexColors: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
      envMapIntensity: 0.5 });
    const col = (s, d) => {
      const e = Math.abs(d), r = Math.sin(s * 0.31) * Math.sin(s * 0.13 + 2) * 0.07, b = 1 - 0.55 * TRAZO.cierre(((s % LARGO) + LARGO) % LARGO), k = (0.92 + r) *
        (e > W ? 0.84 : 1) * b;
      return [k, k * 0.95, k * 0.9, 1 - smooth(5.6, FIN - 0.1, e)];
    };
    const n = 8, tr = Math.floor(LARGO / n);
    for (let i = 0; i < n; i++) cose(new T.Mesh(tira(i * tr, i === n - 1 ? LARGO : (i + 1) * tr, NM ? 1 : 0.5, LADOS, col, 0.004), m)).renderOrder = 1;
  }
  // el barro: oscuro y brillante, revuelto por las ruedas, con charcos en los surcos
  {
    const tex = canvasTex(512, 512, (c, w, h) => {
      c.fillStyle = '#4a3020';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) {
        const x = Math.random() * w, y = Math.random() * h, r = 3 + Math.random() * 13;
        c.fillStyle = Math.random() < 0.6 ? `rgba(26,14,8,${Math.random() * 0.3})` : `rgba(122,86,58,${Math.random() * 0.24})`;
        c.beginPath();
        c.ellipse(x, y, r * 0.5, r, Math.random() * 0.5, 0, TAU);
        c.fill();
      }
      for (const x of [190, 206, 300, 318]) for (let y = 0; y < h; y += 14) {
        c.fillStyle = 'rgba(18,10,6,.5)';
        c.fillRect(x + Math.random() * 3, y, 9, 8);
      }
    }, { repeat: true });
    const m = MAT(0xffffff, 0.62, 0, { map: tex, vertexColors: true, transparent: true, normalMap: NOISE.normal, normalScale: new T.Vector2(0.35, 0.35), polygonOffset: true,
      polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
    const agua = MAT(0x4d4031, 0.04, 0.1, { transparent: true, opacity: 0.74, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 });
    for (const b of TRAZO.BARRO) {
      const D = [-4.5, -3.9, -3, -2, -1.1, -0.75, -0.4, 0.4, 0.75, 1.1, 2, 3, 3.9, 4.5];
      cose(new T.Mesh(tira(b.a - 1, b.b + 1, 0.5, D, (s, d) => {
        const k = 0.9 + 0.14 * Math.sin(s * 1.7 + d * 2.1);
        return [k, k, k, Math.min(1, TRAZO.cierre(s) * 1.6) * (1 - smooth(3.7 + 0.4 * Math.sin(s * 1.3), 4.5, Math.abs(d)))];
      }, 0.012, 5), m)).renderOrder = 2;
      // el agua se queda en las dos rodadas y en alguna poza
      for (const [q, a, l, w] of [[-0.85, 3, 9, 0.5], [0.8, 8, 11, 0.55], [2.6, 5, 5, 0.9], [-2.7, 13, 6, 1], [-0.8, 16, 6, 0.55]]) {
        const c0 = b.a + a + l / 2;
        cose(new T.Mesh(tira(b.a + a, Math.min(b.b - 1, b.a + a + l), 0.5, [-1, -0.6, 0, 0.6, 1].map(k => q + k * w), (s, d) => {
          const e = Math.hypot((s - c0) / (l / 2), (d - q) / w);
          return [1, 1, 1, 1 - smooth(0.55, 0.95, e + 0.12 * Math.sin(s * 2.3 + d * 5))];
        }, 0.02, 4), agua)).renderOrder = 3;
      }
    }
  }
  // la línea de salida, a cuadros
  {
    const tex = canvasTex(256, 32, (c, w, h) => {
      for (let i = 0; i < 24; i++) for (let j = 0; j < 3; j++) {
        c.fillStyle = (i + j) % 2 ? '#f3f1ea' : '#191a1c';
        c.fillRect((i * w) / 24, (j * h) / 3, w / 24 + 1, h / 3 + 1);
      }
    });
    const G = tira(0, 1.2, 0.3, [-W, -2.3, 0, 2.3, W], () => [1, 1, 1, 0.86], 0.02), U2 = G.attributes.uv;
    for (let i = 0; i < U2.count; i++) U2.setXY(i, (i % 5) / 4, Math.floor(i / 5) / 4);
    cose(new T.Mesh(G, MAT(0xffffff, 0.9, 0, { map: tex, vertexColors: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 })))
      .renderOrder = 3;
  }

  // los bordes de las rampas, a rayas: así se ve de lejos dónde hay que soltar el impulso. En las que tienen dos caminos, el alto va en naranja.
  // Van todos en una sola malla
  {
    const tex = canvasTex(64, 64, (c, w, h) => {
      c.fillStyle = '#f1eee4';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#24262a';
      for (const x of [-w, 0]) {
        c.beginPath();
        for (const [a, b] of [[x, h], [x + w / 2, h], [x + w * 1.5, 0], [x + w, 0]]) c.lineTo(a, b);
        c.fill();
      }
    }, { repeat: true });
    const P2 = [], U2 = [], C2 = [], I2 = [];
    for (const j of TRAZO.SALTOS) {
      const D = [-4.3, -3, -1.7, -1.3, 0, 1.5, 3, 4.3], G = tira(j.s - 0.75, j.s - 0.1, 0.65 / 2, D, (s, d) => (j.k && d < -1.5 ? [1, 0.42, 0.06, 0.92] : [1, 1, 1, 0.8]), 0.055);
      const n = P2.length / 3, p = G.attributes.position;
      P2.push(...p.array);
      C2.push(...G.attributes.color.array);
      for (let i = 0; i < p.count; i++) U2.push(D[i % D.length] / 1.3, Math.floor(i / D.length) / 2);
      for (const k of G.index.array) I2.push(k + n);
    }
    const G = new T.BufferGeometry();
    G.setAttribute('position', new T.Float32BufferAttribute(P2, 3));
    G.setAttribute('uv', new T.Float32BufferAttribute(U2, 2));
    G.setAttribute('color', new T.Float32BufferAttribute(C2, 4));
    G.setIndex(I2);
    G.computeVertexNormals();
    cose(new T.Mesh(G, MAT(0xffffff, 0.9, 0, { map: tex, vertexColors: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -6,
      polygonOffsetUnits: -12 }))).renderOrder = 3;
  }

  // ---- lo que está de pie. en(s, d) → un sitio de la pista y cómo girar las piezas para que miren a quien llega
  const P = [], Y = (x, z) => groundH(x, z), choca = (x, z, r, b) => OBST.push([x, z, r, b]);
  const poste = (x, z, h, r, c) => P.push([cil(r, h, 10), c, [x, Y(x, z) + h / 2, z]]);
  const cartel = (w, h, f, o = {}) => MAT(0xffffff, 0.7, 0, { map: canvasTex(w, h, (c, a, b) => {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    f(c, a, b);
  }), side: T.DoubleSide, ...o });
  const tabla = (m, w, h, x, y, z, ry) => {
    const o = new T.Mesh(new T.PlaneGeometry(w, h), m);
    o.position.set(x, y, z);
    o.rotation.y = ry;
    o.castShadow = true;
    g.add(o);
    return o;
  };
  const luces = [];
  {   // el arco: dos torres de celosía, la pancarta y el semáforo
    const [cx, cz, h] = TRAZO.punto(0), y0 = Y(cx, cz), D = W + 1.7, q = [-1, 1].map(s => TRAZO.punto(0, s * D)), alto = 5.6;
    for (const [x, z] of q) {
      for (const [a, b] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) P.push(bar([x + a, y0 - 0.2, z + b], [x + a, y0 + alto, z + b], 0.03, 0xc9cdd0, 6));
      for (let i = 0; i < 9; i++) {
        const k = i % 2 ? 1 : -1, a = y0 + i * 0.62, b = a + 0.62;
        P.push(bar([x - 0.16 * k, a, z - 0.16], [x + 0.16 * k, b, z - 0.16], 0.014, 0xc9cdd0, 5), bar([x - 0.16 * k, a, z + 0.16], [x + 0.16 * k, b, z + 0.16], 0.014, 0xc9cdd0, 5));
      }
      P.push([rb(0.7, 0.24, 0.7, 0.04), 0x8f8a80, [x, y0 + 0.1, z]]);
      choca(x, z, 0.45);
    }
    const pan = f => cartel(1024, 160, (c, a, b) => {
      c.fillStyle = '#14181c';
      c.fillRect(0, 0, a, b);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) {
        c.fillStyle = (i + j) % 2 ? '#f3f1ea' : '#14181c';
        c.fillRect(i * 20, j * 20, 20, 20);
        c.fillRect(a - 120 + i * 20, j * 20, 20, 20);
      }
      c.fillStyle = '#ffc266';
      c.font = '900 104px Impact, Arial';
      c.fillText(f, a / 2, b / 2 + 6);
    }, { side: T.FrontSide });
    const an = 2 * D + 0.2, ry = -h - Math.PI / 2;
    tabla(pan('SALIDA · META'), an, 1.45, cx - Math.cos(h) * 0.2, y0 + alto - 0.72, cz - Math.sin(h) * 0.2, ry);
    tabla(pan('CIRCUITO DEL DELTA'), an, 1.45, cx + Math.cos(h) * 0.2, y0 + alto - 0.72, cz + Math.sin(h) * 0.2, ry + Math.PI);
    for (const k of [-0.18, 0.18]) for (const v of [0, 1.44]) {
      const [a, b] = [-1, 1].map(s => [cx - Math.sin(h) * s * D + Math.cos(h) * k, y0 + alto - v, cz + Math.cos(h) * s * D + Math.sin(h) * k]);
      P.push(bar(a, b, 0.03, 0xc9cdd0, 6));
    }
    // tres luces que se encienden una a una y se ponen verdes
    const bx = cx - Math.cos(h) * 0.34, bz = cz - Math.sin(h) * 0.34;
    P.push([rb(1.9, 0.56, 0.2, 0.05), 0x101214, [bx, y0 + alto - 1.8, bz], [0, ry, 0]]);
    for (const k of [1, 0, -1]) {
      const m = new T.MeshBasicMaterial({ color: 0x2a0d0b, toneMapped: false }), o = new T.Mesh(new T.CircleGeometry(0.2, 22), m);
      o.position.set(bx - Math.cos(h) * 0.115 + Math.sin(h) * k * 0.58, y0 + alto - 1.8, bz - Math.sin(h) * 0.115 - Math.cos(h) * k * 0.58);
      o.rotation.y = ry;
      g.add(o);
      luces.push(m);
    }
  }
  function semaforo(n, verde) {   // n luces rojas, o las tres verdes
    luces.forEach((m, i) => m.color.set(verde ? 0x35ff5a : i < n ? 0xff2a18 : 0x2a0d0b));
  }
  // los neumáticos: pilas de tres por fuera de las curvas cerradas
  {
    const G = new T.TorusGeometry(0.3, 0.125, 8, 14), L = [];
    G.rotateX(Math.PI / 2);
    for (let s = 0, u = 0; s < LARGO; s += PASO) {
      const k = TRAZO.SK[Math.round(s / PASO) % TRAZO.M];
      if (Math.abs(k) < 0.05 || (u -= PASO) > 0) continue;
      u = 1.3;
      const [x, z] = TRAZO.punto(s, -Math.sign(k) * (FIN - 0.5)), y = Y(x, z), n = L.length / 3;
      for (let i = 0; i < 3; i++) L.push({ x: x + (i % 2) * 0.05, y: y + 0.1 + i * 0.235, z, s: 1, c: n % 4 === 0 ? 0xe9e4da : n % 4 === 2 ? 0xc2322a : 0x202225 });
      choca(x, z, 0.4, 2);
    }
    inst(G, MAT(0xffffff, 0.85), L, g, true);
  }
  // flechas en las curvas, banderas en los saltos y balas de paja en la salida
  {
    const fle = cartel(256, 128, (c, w, h) => {
      c.fillStyle = '#f2cf12';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#15171a';
      for (const x of [30, 100, 170]) {
        c.beginPath();
        for (const [a, b] of [[x, 18], [x + 28, 18], [x + 66, 64], [x + 28, 110], [x, 110], [x + 38, 64]]) c.lineTo(a, b);
        c.fill();
      }
    }, { side: T.FrontSide });
    let u = 0;
    for (let s = 0; s < LARGO; s += PASO) {
      const i = Math.round(s / PASO) % TRAZO.M, k = TRAZO.SK[i];
      u -= PASO;
      if (Math.abs(k) < 0.066 || u > 0) continue;
      u = 13;
      const d = -Math.sign(k) * (FIN + 0.7), [x, z, h] = TRAZO.punto(s, d), y = Y(x, z), ry = -h - Math.PI / 2 + Math.sign(k) * 0.75;
      const o = tabla(fle, 1.7, 0.85, x, y + 1.5, z, ry);
      if (k < 0) o.scale.x = -1;
      for (const q of [-0.6, 0.6]) poste(x + Math.cos(ry) * q, z - Math.sin(ry) * q, 1.9, 0.035, 0x6b5641);
      choca(x, z, 0.5, 2);
    }
    const col = [0xf26a1b, 0xf4f1ea, 0x5b5088, 0xf2cf12];
    TRAZO.SALTOS.forEach((j, n) => {
      if (j.n === 'caida' || j.n === 'salida') return;
      for (const s of [-1, 1]) {
        const [x, z] = TRAZO.punto(j.s, s * (FIN + 0.2)), y = Y(x, z);
        poste(x, z, 3.2, 0.03, 0xe8e6e0);
        P.push([rb(0.02, 1.7, 0.55, 0.008), col[n % 4], [x, y + 2.3, z + 0.3]]);
      }
    });
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
      const [x, z, h] = TRAZO.punto(4 + i * 3.4, s * (FIN + 0.5));
      P.push([rb(1.15, 0.5, 0.5, 0.06), i % 2 ? 0xa58a55 : 0x94783f, [x, Y(x, z) + 0.24, z], [0, -h, 0]]);
      choca(x, z, 0.5, 2);
    }
  }

  // ---- el aparcamiento, antes de la salida: cuatro plazas en batería que apuntan a la línea, un toldo y el cartel
  const BH = -Math.PI / 4, box = i => [-93.2 + i * 4.2, 221.6, BH];   // se arranca de frente y se llega a la salida sin dar marcha atrás
  {
    const [x0, z0] = [-66.5, 222], y = Y(x0, z0);
    for (const [a, b] of [[-2.4, -2], [2.4, -2], [-2.4, 2], [2.4, 2]]) {
      poste(x0 + a, z0 + b, 2.5, 0.035, 0xd5d9dc);
      choca(x0 + a, z0 + b, 0.12);
    }
    const to = [];
    for (let i = 0; i < 4; i++) {
      const a = [[-2.6, -2.2], [2.6, -2.2], [2.6, 2.2], [-2.6, 2.2]], p = a[i], q = a[(i + 1) % 4], G = new T.BufferGeometry();
      const v = [x0 + p[0], y + 2.45, z0 + p[1], x0, y + 3.5, z0, x0 + q[0], y + 2.45, z0 + q[1]];
      G.setAttribute('position', new T.Float32BufferAttribute(v, 3));
      G.computeVertexNormals();
      to.push([G, i % 2 ? 0xf26a1b : 0xf4f1ea]);
      const f = new T.BoxGeometry(i % 2 ? 0.02 : 5.2, 0.26, i % 2 ? 4.4 : 0.02);
      to.push([f, i % 2 ? 0xf4f1ea : 0xf26a1b, [x0 + (p[0] + q[0]) / 2, y + 2.34, z0 + (p[1] + q[1]) / 2]]);
    }
    const lona = new T.Mesh(mergeParts(to), MAT(0xffffff, 0.85, 0, { vertexColors: true, side: T.DoubleSide }));
    lona.castShadow = true;
    g.add(lona);
    // la mesa con las herramientas y dos bidones
    P.push([rb(2.2, 0.06, 0.8, 0.02), 0xb9905c, [x0, y + 0.85, z0 + 1]], [rb(0.5, 0.24, 0.26, 0.03), 0xc2322a, [x0 - 0.6, y + 1.0, z0 + 1]], [rb(0.3, 0.1, 0.2, 0.02), 0x2c2f33,
      [x0 + 0.3, y + 0.93, z0 + 1.1]]);
    for (const a of [-1, 1]) for (const b of [-0.3, 0.3]) P.push([cil(0.025, 0.85, 8), 0x6f7478, [x0 + a, y + 0.42, z0 + 1 + b]]);
    for (const [a, c] of [[1.7, 0x2f6fae], [2.2, 0xc2322a]]) P.push([cil(0.28, 0.85, 18), c, [x0 + a, y + 0.42, z0 - 1.2]], [new T.TorusGeometry(0.28, 0.015, 6, 20), c,
      [x0 + a, y + 0.56, z0 - 1.2], [Math.PI / 2, 0, 0]]);
    choca(x0, z0 + 1, 0.9);
    choca(x0 + 1.95, z0 - 1.2, 0.5);
    for (let i = 0; i <= 4; i++) P.push([new T.BoxGeometry(0.14, 0.05, 4.6), 0xf1ede2, [box(i)[0] - 2.1, Y(box(i)[0] - 2.1, 221.6) + 0.02, 221.6], [0, -BH - Math.PI / 2, 0]]);
    const kx = -37.4, kz = 219.4, m = cartel(512, 320, (c, w, h) => {
      c.fillStyle = '#e9dfca';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#4a3020';
      c.lineWidth = 12;
      c.strokeRect(6, 6, w - 12, h - 12);
      c.fillStyle = '#c2322a';
      c.font = '900 56px Impact, Arial';
      c.fillText('CIRCUITO DEL DELTA', w / 2, 52);
      c.lineWidth = 9;
      c.lineJoin = 'round';
      c.strokeStyle = '#8a5a34';
      c.beginPath();   // el plano de la pista
      const px = i => [w / 2 + (TRAZO.SX[i] + 32) * 1.75, 176 + (TRAZO.SZ[i] - 160) * 1.75];
      for (let i = 0; i < TRAZO.M; i += 6) c.lineTo(...px(i));
      c.closePath();
      c.stroke();
      c.fillStyle = '#15171a';
      c.fillRect(px(0)[0] - 4, px(0)[1] - 12, 8, 24);
      c.font = '700 25px Arial';
      c.fillText('CRONO A 3 VUELTAS: PÁRATE EN LA SALIDA', w / 2, 292, 480);
    });
    tabla(m, 2.6, 1.62, kx, Y(kx, kz) + 1.75, kz, Math.PI);
    for (const a of [-1.15, 1.15]) poste(kx + a, kz + 0.04, 2.6, 0.05, 0x6b5641);
    choca(kx, kz, 0.7);
  }
  const cosas = new T.Mesh(mergeParts(P), MAT(0xffffff, 0.7, 0.05, VC));
  cosas.castShadow = cosas.receiveShadow = true;
  g.add(cosas);

  // ---- el barro que salta de las ruedas: gotas marrones que caen
  const N = NM ? 160 : 420, pos = new Float32Array(N * 3).fill(-50), vel = new Float32Array(N * 3), vida = new Float32Array(N), GP = new T.BufferGeometry();
  let ip = 0;
  GP.setAttribute('position', new T.BufferAttribute(pos, 3));
  const pun = new T.Points(GP, new T.PointsMaterial({ color: 0x3b2517, size: 0.13, map: canvasTex(32, 32, c => {
    c.clearRect(0, 0, 32, 32);
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(16, 16, 13, 0, TAU);
    c.fill();
  }), alphaTest: 0.5 }));
  pun.frustumCulled = false;
  pun.visible = false;
  scene.add(pun);
  function salpica(c, v) {
    const e = Math.random() < 0.6 ? -c.K.ax : c.K.ax, s = Math.random() < 0.5 ? -1 : 1, co = Math.cos(c.h), si = Math.sin(c.h), a = e - 0.2, b = s * (c.K.tk + 0.1);
    const f = 0.6 + Math.random() * 0.8, at = -v * 0.22 * f, la = s * (0.6 + Math.random() * 2.6) * clamp(v / 7, 0.4, 1.4), i = ip * 3;
    pos.set([c.x + co * a - si * b, c.y + 0.2, c.z + si * a + co * b], i);
    vel.set([co * (v * 0.3 + at) - si * la, 1.4 + Math.random() * v * 0.36, si * (v * 0.3 + at) + co * la], i);
    vida[ip] = 1.1;
    ip = (ip + 1) % N;
    pun.visible = true;
  }
  // ---- el polvo de la tierra seca: nubes pardas que se abren y se van
  const NP = NM ? 110 : 260, pp = new Float32Array(NP * 3).fill(-50), pv = new Float32Array(NP * 3), pc = new Float32Array(NP * 4).fill(1), pl = new Float32Array(NP), pf = new Float32Array(NP);
  const GD = new T.BufferGeometry();
  let id = 0;
  GD.setAttribute('position', new T.BufferAttribute(pp, 3));
  GD.setAttribute('color', new T.BufferAttribute(pc, 4));
  const nube = new T.Points(GD, new T.PointsMaterial({ color: 0xb8946f, size: 1.5, vertexColors: true, transparent: true, depthWrite: false, map: canvasTex(64, 64, c => {
    const q = c.createRadialGradient(32, 32, 2, 32, 32, 31);
    q.addColorStop(0, 'rgba(255,255,255,1)');
    q.addColorStop(0.5, 'rgba(255,255,255,.45)');
    q.addColorStop(1, 'rgba(255,255,255,0)');
    c.clearRect(0, 0, 64, 64);
    c.fillStyle = q;
    c.fillRect(0, 0, 64, 64);
  }) }));
  nube.frustumCulled = false;
  nube.visible = false;
  nube.renderOrder = 3;   // después de la pista, que si no se pinta encima y no se ve
  scene.add(nube);
  function polvo(x, y, z, vx, vy, vz, f = 0) {   // f: 1, la tierra recién arrancada, más oscura y espesa
    pc.set([1 - 0.58 * f, 1 - 0.63 * f, 1 - 0.68 * f], id * 4);
    pf[id] = 0.34 + 0.46 * f;
    pp.set([x, y, z], id * 3);
    pv.set([vx, vy, vz], id * 3);
    pl[id] = 1;
    id = (id + 1) % NP;
    nube.visible = true;
  }
  function sopla(dt) {
    let hay = false;
    for (let i = 0; i < NP; i++) {
      if (pl[i] <= 0) continue;
      pl[i] -= dt / 1.1;
      for (let j = 0; j < 3; j++) {
        pp[i * 3 + j] += pv[i * 3 + j] * dt;
        pv[i * 3 + j] *= Math.exp(-1.6 * dt);
      }
      pc[i * 4 + 3] = clamp(pl[i], 0, 1) * pf[i];
      if (pl[i] <= 0) pp[i * 3 + 1] = -50;
      else hay = true;
    }
    nube.visible = hay;
    GD.attributes.position.needsUpdate = GD.attributes.color.needsUpdate = true;
  }
  function tick(dt) {
    if (nube.visible) sopla(dt);
    g.visible = Math.hypot(camera.position.x + 32, camera.position.z - 160) < (NM ? 420 : 900);
    if (!pun.visible) return;
    let hay = false;
    for (let i = 0; i < N; i++) {
      if (vida[i] <= 0) continue;
      const k = i * 3;
      vida[i] -= dt;
      vel[k + 1] -= 9.8 * dt;
      for (let j = 0; j < 3; j++) pos[k + j] += vel[k + j] * dt;
      if (vida[i] <= 0 || vel[k + 1] < -1 && pos[k + 1] < groundH(pos[k], pos[k + 2])) {
        vida[i] = 0;
        pos[k + 1] = -50;
      } else hay = true;
    }
    pun.visible = hay;
    GP.attributes.position.needsUpdate = true;
  }
  return { g, box, tick, salpica, polvo, semaforo };
})();
