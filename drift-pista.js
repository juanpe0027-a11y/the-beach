'use strict';
// =====================================================================================
//  EL CIRCUITO DE DERRAPES, escondido en el solar entre la calle estrecha y la carretera del Puerto: una valla ciega de chapa lo rodea entero y desde
//  fuera no se ve nada. No lleva carteles ni sale en el mapa. Se entra por la calle estrecha: la puerta corredera se abre sola al acercarse y detrás
//  cuelga una cortina de lamas, para que tampoco se vea con ella abierta. Los coches y cómo se conducen, en drift.js.
//  V = la valla (esquinas) · P = por dónde va la pista (su eje) · W = media anchura · asfalto(x, z) = si ahí agarra
// =====================================================================================
const DRPISTA = (() => {
  const V = [[1521, 397], [1527, 425], [1529, 470], [1526.5, 512], [1521, 555], [1514, 594], [1545, 594], [1564, 541], [1574, 513], [1593, 461], [1603, 402]];
  const P = [[1535.5, 446], [1536, 470], [1535, 496], [1531.5, 520], [1527.8, 540], [1530, 552.5], [1538.5, 558], [1547.3, 552], [1549.5, 537], [1554.5, 519],
    [1559.5, 502], [1558.5, 486], [1561, 470], [1571, 456], [1580, 441], [1584.5, 424], [1580, 411], [1568, 406.5], [1553, 407], [1541.5, 414], [1536, 428]];
  const W = 5, ALTO = 5, Y = groundH(1550, 480), N = 280, PAD = 567, RAD = [1557, 433, 8.5];
  const EJE = new T.CatmullRomCurve3(P.map(p => V3(p[0], 0, p[1])), true, 'catmullrom', 0.5), PT = EJE.getSpacedPoints(N).slice(0, N);
  const TG = PT.map((p, i) => PT[(i + 1) % N].clone().sub(PT[(i + N - 1) % N]).normalize());
  const LARGO = EJE.getLength(), CUR = PT.map((p, i) => {   // cuánto gira en cada punto (+, a la derecha)
    const a = TG[(i + N - 3) % N], b = TG[(i + 3) % N];
    return Math.atan2(a.x * b.z - a.z * b.x, a.dot(b)) / (6 * LARGO / N);
  });
  const dentro = (x, z) => {
    let k = false;
    for (let i = 0, j = V.length - 1; i < V.length; j = i++) if (V[i][1] > z !== V[j][1] > z && x < (V[j][0] - V[i][0]) * (z - V[i][1]) / (V[j][1] - V[i][1]) + V[i][0]) k = !k;
    return k;
  };
  const corta = (x, z, a, b) => cerca(x, z) && dentro(x, z) !== dentro(a, b);   // la cámara no cruza la valla (andar.js)
  const cerca = (x, z) => x > 1505 && x < 1610 && z > 390 && z < 600;
  function asfalto(x, z) {
    if (!cerca(x, z)) return false;
    if (z > PAD - 5 && dentro(x, z) || Math.hypot(x - RAD[0], z - RAD[1]) < RAD[2] || Math.abs(z - PU.z) < 4.5 && x < PU.x + 1 && x > 1508) return true;
    return PT.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < (W + 0.4) ** 2);
  }

  // =====================================================================================
  //  LA VALLA Y LA PUERTA
  // =====================================================================================
  const [G0, G1] = [V[4], V[5]], gl = Math.hypot(G1[0] - G0[0], G1[1] - G0[1]), gu = [(G1[0] - G0[0]) / gl, (G1[1] - G0[1]) / gl], enG = d => [G0[0] + gu[0] * d, G0[1] + gu[1] * d];
  const PA = 18, PB = 25.4, PU = { x: enG((PA + PB) / 2)[0], z: enG((PA + PB) / 2)[1], k: 0 }, paso = [], chapa = [], poste = [], muro = [];
  const tramo = (a, b) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 2.5));
    chapa.push([a, b, l]);
    for (let i = 0; i <= n; i++) poste.push([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), Math.atan2(b[1] - a[1], b[0] - a[0])]);
    for (let d = 0, k = Math.ceil(l / 0.95); d <= k; d++) OBST.push([lerp(a[0], b[0], d / k), lerp(a[1], b[1], d / k), 0.52]);
  };
  V.forEach((a, i) => {
    const b = V[(i + 1) % V.length];
    if (i === 4) {
      tramo(a, enG(PA));
      tramo(enG(PB), b);
    } else tramo(a, b);
  });
  for (let d = PA + 0.7; d < PB; d += 0.95) paso.push([...enG(d), 0.52]);
  OBST.push(...paso);

  // la chapa grecada: las ondas van en la malla de verdad, para que coja sombras y no se vea lisa
  const tono = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#d6dad6';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const x = Math.random() * w, v = 150 + Math.random() * 90 | 0;
      c.fillStyle = `rgba(${v},${v},${v - 8},.09)`;
      c.fillRect(x, 0, 1 + Math.random() * 7, h);
    }
    for (let i = 0; i < 26; i++) {   // el óxido de abajo y los chorretones
      const x = Math.random() * w, l = 8 + Math.random() * 46, g = c.createLinearGradient(0, h, 0, h - l);
      g.addColorStop(0, 'rgba(120,72,38,.5)');
      g.addColorStop(1, 'rgba(120,72,38,0)');
      c.fillStyle = g;
      c.fillRect(x, h - l, 3 + Math.random() * 12, l);
    }
  });
  tono.wrapS = T.RepeatWrapping;
  const mCH = MAT(0x59685f, 0.62, 0.25, { map: tono, side: T.DoubleSide });
  function greca(l, alto, y0) {   // de 0 a l por X, con la onda hacia Z
    const F = [[0, 0], [0.11, 0], [0.14, 0.045], [0.25, 0.045]], p = [], n = [], t = [], ix = [], C = [];
    for (let x = 0; x < l; x += 0.28) for (const [d, z] of F) C.push([Math.min(l, x + d), z]);
    C.push([l, 0]);
    C.forEach(([x, z], i) => {
      const a = C[Math.max(0, i - 1)], b = C[Math.min(C.length - 1, i + 1)], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      for (const y of [y0, alto]) {
        p.push(x, y, z);
        n.push((b[1] - a[1]) / -m, 0, (b[0] - a[0]) / m);
        t.push(x / 5, (y - y0) / (alto - y0));
      }
      if (i) ix.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1);
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(t, 2));
    g.setIndex(ix);
    return g;
  }
  const G = new T.Group();
  G.position.y = Y;
  world.add(G);
  const bloque = (w, h, d) => new T.BoxGeometry(w, h, d);
  for (const [a, b, l] of chapa) {
    const o = new T.Mesh(greca(l, ALTO, 0.02), mCH), an = -Math.atan2(b[1] - a[1], b[0] - a[0]), cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2;
    o.position.set(a[0], 0, a[1]);
    o.rotation.y = an;
    o.castShadow = o.receiveShadow = true;
    G.add(o);
    muro.push([bloque(l + 0.2, 0.42, 0.24), 0xb4b0a6, [cx, 0.2, cz], [0, an, 0]], [bloque(l + 0.1, 0.09, 0.13), 0x3d4742, [cx, ALTO, cz], [0, an, 0]]);
  }
  for (const [x, z, a] of poste) muro.push([bloque(0.12, ALTO + 0.04, 0.16), 0x3d4742, [x, ALTO / 2, z], [0, -a, 0]]);
  const mM = MAT(0xffffff, 0.85, 0.05, { vertexColors: true }), vM = (L, som = true) => {
    const o = new T.Mesh(mergeParts(L), mM);
    o.castShadow = som;
    o.receiveShadow = true;
    G.add(o);
    return o;
  };
  // la puerta: hoja de chapa con su marco, que corre por dentro sobre un carril
  const hoja = new T.Group(), hl = PB - PA + 0.5, ang = -Math.atan2(gu[1], gu[0]);
  {
    const c = new T.Mesh(greca(hl, ALTO - 0.15, 0.1), mCH), m = new T.Mesh(mergeParts([[bloque(hl, 0.14, 0.09), 0x3d4742, [hl / 2, 0.16, 0]], [bloque(hl, 0.12, 0.09), 0x3d4742, [hl / 2, ALTO - 0.16, 0]],
      ...[0, hl / 3, hl * 2 / 3, hl].map(x => [bloque(0.1, ALTO - 0.2, 0.09), 0x3d4742, [x, ALTO / 2, 0]]), [bloque(0.05, 0.4, 0.14), 0xc9ccce, [0.35, 1.2, 0]]]), mM);
    c.castShadow = true;
    hoja.add(c, m);
    hoja.rotation.y = ang;
    G.add(hoja);
    const [x, z] = enG((PA + PB + 7.4) / 2);
    muro.push([bloque(15, 0.03, 0.12), 0x6b6f70, [x + 0.35, 0.025, z], [0, ang, 0]]);
  }
  // la cortina de lamas, un poco más adentro
  const dent = [-gu[1] * -1, gu[0] * -1], NL = 26, cor = new T.InstancedMesh(new T.BoxGeometry(0.34, 4.55, 0.012).translate(0, -2.27, 0), MAT(0x1b1e20, 0.55, 0.1), NL), LA = [];
  if (!dentro(PU.x + dent[0] * 2, PU.z + dent[1] * 2)) dent.forEach((q, i) => { dent[i] = -q; });
  for (let i = 0; i < NL; i++) {
    const [x, z] = enG(PA - 0.35 + (PB - PA + 0.7) * i / (NL - 1));
    LA.push({ x: x + dent[0] * (1 + (i % 2) * 0.03), z: z + dent[1] * (1 + (i % 2) * 0.03), a: 0, v: 0 });
  }
  cor.castShadow = true;
  cor.frustumCulled = false;
  G.add(cor);
  {
    const [x, z] = enG((PA + PB) / 2);
    muro.push([bloque(hl + 1.2, 0.2, 0.2), 0x3d4742, [x + dent[0], 4.66, z + dent[1]], [0, ang, 0]]);
    for (const d of [PA - 0.75, PB + 0.75]) {   // los costados, cerrados hasta la valla
      const [a, b] = enG(d);
      muro.push([bloque(0.08, 4.75, 1.2), 0x3f4b45, [a + dent[0] * 0.6, 2.38, b + dent[1] * 0.6], [0, ang, 0]]);
      OBST.push([a + dent[0], b + dent[1], 0.4]);
    }
    muro.push([bloque(hl + 1.4, 0.05, 1.3), 0x3f4b45, [x + dent[0] * 0.55, 4.78, z + dent[1] * 0.55], [0, ang, 0]]);
  }
  vM(muro);

  // =====================================================================================
  //  EL SUELO: el solar barrido, el asfalto gastado, las rayas de goma, los pianos y las líneas
  // =====================================================================================
  const suelo = (g, m, y, orden) => {
    const o = new T.Mesh(g, m);
    o.position.y = y;
    o.receiveShadow = true;
    o.renderOrder = orden;
    G.add(o);
    return o;
  };
  const forma = L => {
    const s = new T.Shape();
    L.forEach(([x, z], i) => s[i ? 'lineTo' : 'moveTo'](x, -z));
    return new T.ShapeGeometry(s).rotateX(-Math.PI / 2);
  };
  const grano = (base, n, a, b) => {
    const t = canvasTex(512, 512, (c, w, h) => {
      c.fillStyle = base;
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < n; i++) {
        const v = a + Math.random() * (b - a) | 0;
        c.fillStyle = `rgba(${v},${v},${v},.3)`;
        c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
      }
      for (let i = 0; i < 26; i++) {
        const x = Math.random() * w, y = Math.random() * h, r = 20 + Math.random() * 70, g = c.createRadialGradient(x, y, 0, x, y, r), v = Math.random() < 0.6 ? 20 : 150;
        g.addColorStop(0, `rgba(${v},${v},${v},.12)`);
        g.addColorStop(1, `rgba(${v},${v},${v},0)`);
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
      }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(1 / 9, 1 / 9);
    return t;
  };
  const des = k => ({ polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k });
  const mT = MAT(0xa08f76, 0.98, 0, { map: grano('#d8d2c8', 9000, 90, 255), ...des(1) }), mA = MAT(0xffffff, 0.86, 0, { map: grano('#4b4d50', 14000, 30, 150), ...des(2) });
  suelo(forma(V), mT, 0.004, 0);
  function cinta(a, b, f0 = 0, f1 = N, uv, alza = () => 0) {   // de a a b metros a la derecha del eje, entre dos puntos de la pista
    const p = [], t = [], n = [], ix = [];
    for (let i = f0; i <= f1; i++) {
      const k = (i + N) % N, q = PT[k], g = TG[k], s = (i - f0) / Math.max(1, f1 - f0);
      [a, b].forEach((d, j) => {
        const o = typeof d === 'function' ? d(i, s) : d, x = q.x - g.z * o, z = q.z + g.x * o;
        p.push(x, alza(j), z);
        n.push(0, 1, 0);
        t.push(...(uv ? uv(i, j, s) : [x, z]));
      });
      if (i > f0) {
        const v = (i - f0) * 2;
        ix.push(v - 2, v - 1, v, v - 1, v + 1, v);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(t, 2));
    g.setIndex(ix);
    return g;
  }
  mA.side = T.DoubleSide;
  suelo(cinta(-W, W), mA, 0.009, 1);
  const pad = [[1519.9, PAD - 5], [1514.4, 593.4], [1544.6, 593.4], [1557.6, PAD - 5]];
  suelo(forma(pad), mA, 0.007, 1);
  suelo(new T.CircleGeometry(RAD[2], 48).rotateX(-Math.PI / 2).translate(RAD[0], 0, RAD[1]), mA, 0.007, 1);
  {
    const a = enG(PA - 0.4), b = enG(PB + 0.4);   // la rampa de la puerta a la calle
    suelo(forma([a, b, [1511, b[1] + 0.8], [1512, a[1] - 0.8]]), mA, 0.009, 1);
  }
  const mL = new T.MeshStandardMaterial({ color: 0xe9e9e4, roughness: 0.8, side: T.DoubleSide, ...des(4) });
  for (const s of [-1, 1]) suelo(cinta(s * (W - 0.28), s * (W - 0.13)), mL, 0.0105, 2);
  // los pianos, por dentro de cada curva
  const pia = canvasTex(128, 16, (c, w, h) => {
    c.fillStyle = '#e8e6e0';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#c0241d';
    c.fillRect(0, 0, w / 2, h);
  });
  pia.wrapS = T.RepeatWrapping;
  const mPi = MAT(0xffffff, 0.75, 0, { map: pia, side: T.DoubleSide, ...des(4) }), curvas = [];
  for (let i = 0, a = -1; i <= N; i++) {
    const va = i < N && Math.abs(CUR[i]) > 1 / 26 && (a < 0 || Math.sign(CUR[i]) === Math.sign(CUR[a]));
    if (va && a < 0) a = i;
    if (!va && a >= 0) {
      if (i - a > 5) curvas.push([a, i, Math.sign(CUR[a + 2])]);
      a = i < N && Math.abs(CUR[i]) > 1 / 26 ? i : -1;
    }
  }
  for (const [a, b, s] of curvas) suelo(cinta(s * (W - 0.1), s * (W + 0.75), a - 2, b + 2, (i, j) => [i * LARGO / N / 1.6, j], j => j ? 0.035 : 0.001), mPi, 0.011, 2);
  // las rayas de goma de otros: por la trazada, abriéndose en las curvas, y los aros de la explanada
  const goma = canvasTex(64, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    for (let x = 0; x < w; x++) {
      const a = Math.sin(x / w * Math.PI) ** 0.5 * (0.5 + Math.random() * 0.5);
      for (let y = 0; y < h; y += 8) {
        c.fillStyle = `rgba(14,14,16,${a * (0.55 + Math.random() * 0.3)})`;
        c.fillRect(x, y, 1, 8);
      }
    }
  });
  goma.wrapT = T.RepeatWrapping;
  const mG = new T.MeshBasicMaterial({ map: goma, transparent: true, opacity: 0.78, depthWrite: false, side: T.DoubleSide, ...des(5) });
  let sem = 11;
  const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
  for (const [a, b, s] of curvas) for (let k = 0; k < 5; k++) {
    const i0 = a - 6 - (az() * 8 | 0), i1 = b + 2 + (az() * 10 | 0), o0 = -s * (1.5 + az() * 2.4), o1 = s * (az() * 3.4 - 0.4), ab = 0.5 + az() * 0.9;
    for (const q of [0, 1]) {
      const d = (i, u) => lerp(lerp(o0, o1, Math.sin(u * Math.PI) ** 0.8), -s * 2, smooth(0.55, 1, u) * 0.7) + q * (1.1 + ab * Math.sin(u * Math.PI));
      suelo(cinta((i, u) => d(i, u), (i, u) => d(i, u) + 0.24 * Math.sin(Math.PI * clamp(u, 0.02, 0.98)) ** 0.3, i0, i1, (i, j) => [j, i / 4]), mG, 0.0115 + k * 0.0003, 3);
    }
  }
  for (let k = 0; k < 16; k++) {   // y por toda la vuelta, culebreando de un lado a otro
    const i0 = az() * N | 0, n = 14 + (az() * 26 | 0), o0 = (az() - 0.5) * 6, o1 = (az() - 0.5) * 6, f = az() * 6;
    const d = u => clamp(lerp(o0, o1, u) + 0.8 * Math.sin(u * 5 + f), -W + 0.5, W - 2);
    for (const q of [0, 1.3]) suelo(cinta((i, u) => d(u) + q, (i, u) => d(u) + q + 0.24 * Math.sin(Math.PI * clamp(u, 0.02, 0.98)) ** 0.3, i0, i0 + n, (i, j) => [j, i / 4]), mG, 0.0115 + (k % 5) * 0.0003, 3);
  }
  for (let k = 0; k < 7; k++) {
    const r = 2.2 + az() * 4.4, g = new T.RingGeometry(r, r + 0.24, 60, 1, az() * 6, 2.5 + az() * 3.6);
    const u = g.attributes.uv, q = g.attributes.position;
    for (let i = 0; i < u.count; i++) u.setXY(i, Math.hypot(q.getX(i), q.getY(i)) > r + 0.12 ? 1 : 0, Math.atan2(q.getY(i), q.getX(i)) * 3);
    suelo(g.rotateX(-Math.PI / 2).translate(RAD[0] + az() * 1.6 - 0.8, 0, RAD[1] + az() * 1.6 - 0.8), mG, 0.0115 + k * 0.0003, 3);
  }

  // =====================================================================================
  //  LAS PLAZAS DE LOS COCHES, LOS NEUMÁTICOS APILADOS Y LO DEMÁS
  // =====================================================================================
  const [E0, E1] = [V[7], V[6]], el = Math.hypot(E1[0] - E0[0], E1[1] - E0[1]), eu = [(E1[0] - E0[0]) / el, (E1[1] - E0[1]) / el], NP = 8, PLAZAS = [];
  for (let i = 0; i <= NP; i++) {
    const d = el - 2.2 - 3.5 * i, at = (q, m) => [E0[0] + eu[0] * d - eu[1] * m + eu[0] * q, E0[1] + eu[1] * d + eu[0] * m + eu[1] * q];   // m: metros hacia dentro
    const [a, b] = at(0, 1.3), [c, e] = at(0, 6.3);
    suelo(forma([[a - eu[0] * 0.06, b - eu[1] * 0.06], [a + eu[0] * 0.06, b + eu[1] * 0.06], [c + eu[0] * 0.06, e + eu[1] * 0.06], [c - eu[0] * 0.06, e - eu[1] * 0.06]]), mL, 0.0105, 2);
    if (i < NP) PLAZAS.push([...at(-1.75, 3.7), Math.atan2(eu[0], -eu[1])]);
  }
  const NEU = [], neu = (x, z, n, dif = 0) => {
    if (asfalto(x, z) && !dif) return;
    for (let i = 0; i < n; i++) NEU.push({ x: x + (az() - 0.5) * 0.05, y: 0.12 + i * 0.225, z: z + (az() - 0.5) * 0.05, ry: az() * 6, c: (Math.floor(x + z) + i) % 5 === 0 ? 0xd8d6d0 : (Math.floor(x * 1.3) + i) % 7 === 0 ? 0xb3261f : 0x26282a });
    OBST.push([x, z, 0.36]);
  };
  for (const [a, b, s] of curvas) for (let i = a - 1; i <= b + 1; i++) {   // por fuera de las curvas
    const k = (i + N) % N, q = PT[k], g = TG[k], x = q.x + g.z * s * (W + 1.7), z = q.z - g.x * s * (W + 1.7);
    if (i % 1 === 0 && dentro(x, z) && z < PAD - 6 && Math.abs(CUR[k]) > 1 / 22) neu(x, z, 3);
  }
  for (let i = 0; i < 5; i++) neu(1519 + i * 0.72, 592.6, 4 - (i % 2), 1);
  const toro = new T.TorusGeometry(0.235, 0.115, 8, 18).rotateX(Math.PI / 2);
  G.add(inst(toro, MAT(0xffffff, 0.92), NEU, G, true));
  const PIE = [], cono = (x, z) => {
    PIE.push([new T.CylinderGeometry(0.025, 0.13, 0.5, 14), 0xe8601c, [x, 0.3, z]], [new T.CylinderGeometry(0.068, 0.094, 0.13, 14), 0xf1f1ec, [x, 0.33, z]], [bloque(0.34, 0.035, 0.34), 0x26282a, [x, 0.045, z]]);
  };
  for (let i = 0; i < 3; i++) cono(1526.5 + i * 2.6, PAD - 0.6);
  cono(RAD[0], RAD[1]);
  for (const [x, z, c] of [[1515.9, 589.8, 0x2f5f96], [1516.7, 590.4, 0x8c2620], [1516, 591, 0x2b2e30]]) {   // bidones
    PIE.push([new T.CylinderGeometry(0.29, 0.29, 0.88, 22), c, [x, 0.46, z]], ...[0.2, 0.46, 0.72].map(y => [new T.TorusGeometry(0.292, 0.014, 6, 22), c, [x, y, z], [Math.PI / 2, 0, 0]]));
    OBST.push([x, z, 0.36]);
  }
  vM(PIE);

  // =====================================================================================
  function mueve(dt) {   // la puerta y las lamas
    if (!cerca(R.x, R.z) && Math.hypot(R.x - PU.x, R.z - PU.z) > 60) return;
    const d = Math.hypot(R.x - PU.x, R.z - PU.z), k0 = PU.k;
    PU.k = clamp(PU.k + dt * (d < (PU.k > 0 ? 11 : 9) ? 0.75 : -0.6), 0, 1);
    if (PU.k !== k0 || !hoja.userData.ok) {
      hoja.userData.ok = 1;
      const [x, z] = enG(PA - 0.25 + ease(PU.k) * (hl + 0.1));
      hoja.position.set(x + dent[0] * 0.24, 0, z + dent[1] * 0.24);
      paso.forEach((o, i) => { o[2] = PU.k > 0.15 + 0.7 * i / paso.length ? -0.28 : 0.52; });
      if (d < 25 && Math.random() < dt * 9) sfxBurst(0.18, 420, 160, 0.05);
    }
    if (d > 40) return;
    const vivo = inCar() ? [CAR.x, CAR.z, CAR.K.l, 2.6, Math.cos(CAR.vh) * CAR.v, Math.sin(CAR.vh) * CAR.v] : [R.x, R.z, 0.35, 0.5, Math.cos(R.h) * WK.sp, Math.sin(R.h) * WK.sp];
    LA.forEach((l, i) => {
      const dx = l.x - vivo[0], dz = l.z - vivo[1], de = Math.abs(dx * dent[0] + dz * dent[1]), la = Math.abs(dx * gu[0] + dz * gu[1]);
      const toca = la < vivo[3] * 0.55 + 0.15 && de < vivo[2] + 0.2, em = toca ? clamp((vivo[4] * dent[0] + vivo[5] * dent[1]) * 1.6, -1.25, 1.25) : 0.02 * Math.sin(GAME.t * 1.1 + i * 0.5);
      l.v += ((em - l.a) * (toca ? 60 : 16) - l.v * 3) * Math.min(dt, 0.03);
      l.a = clamp(l.a + l.v * Math.min(dt, 0.03), -1.35, 1.35);
      Obj.position.set(l.x, 4.6, l.z);
      Obj.rotation.set(0, ang, 0);
      Obj.rotateX(-l.a * lado);
      Obj.scale.set(1, 1, 1);
      Obj.updateMatrix();
      cor.setMatrixAt(i, Obj.matrix);
    });
    cor.instanceMatrix.needsUpdate = true;
  }
  const lado = Math.sign(Math.sin(ang) * dent[0] + Math.cos(ang) * dent[1]) || 1;   // hacia qué lado del eje de las lamas queda dentro
  return { V, PT, TG, CUR, N, W, PU, PLAZAS, ALTO, Y, G, corta, dentro, asfalto, mueve, dent };
})();
