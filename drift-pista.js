'use strict';
// =====================================================================================
//  EL CIRCUITO DE DERRAPES, escondido en el solar entre la calle estrecha y la carretera del Puerto: una valla ciega de chapa lo rodea entero y desde
//  fuera no se ve nada. No lleva carteles ni sale en el mapa. Se entra por la calle estrecha: la puerta corredera se abre sola al acercarse y detrás
//  cuelga una cortina de lamas, para que tampoco se vea con ella abierta. Los coches y cómo se conducen, en drift.js.
//  El trazado es un OCHO con eses: la recta larga sube, cruza por un PUENTE y baja, y la otra parte pasa por debajo. En ese trozo hay dos suelos en
//  el mismo sitio: groundH da el de arriba o el de abajo según por dónde venga quien pregunta (capa). Cada coche recuerda el suyo (como).
//  V = la valla (esquinas) · P = por dónde va la pista (su eje) · W = media anchura · asfalto(x, z) = si ahí agarra
// =====================================================================================
const DRPISTA = (() => {
  const V = [[1521, 397], [1527, 425], [1529, 470], [1526.5, 512], [1521, 555], [1514, 594], [1545, 594], [1564, 541], [1574, 513], [1593, 461], [1603, 402]];
  const P = [[1554, 409], [1548.6, 410.6], [1544.2, 414.1], [1541.5, 419.1], [1541.1, 424.8], [1542.2, 433], [1543.2, 441.2], [1544.3, 449.4], [1545.3, 457.6],
    [1546.4, 465.7], [1547.5, 473.9], [1548.5, 482.1], [1549.6, 490.3], [1550.6, 498.5], [1551.7, 506.7], [1552.7, 514.9], [1553.8, 523.1], [1554.8, 531.3],
    [1555.9, 539.5], [1555.3, 545.1], [1552.2, 549.8], [1547.3, 552.5], [1541.6, 552.8], [1536.5, 550.4], [1533.1, 546], [1532, 540.4], [1532.4, 532.2],
    [1532.8, 524], [1533.2, 515.8], [1533.6, 507.6], [1534, 499.4], [1535.5, 493.8], [1539.3, 489.5], [1544.5, 487.2], [1553.2, 485.6], [1561.8, 483.9],
    [1570.4, 482.3], [1575.5, 480], [1579.2, 475.6], [1580.5, 470.1], [1579.3, 464.6], [1576.2, 458.2], [1573.1, 451.8], [1572, 446.9], [1573.2, 442],
    [1576.5, 438.1], [1585, 431.9], [1588.8, 427.6], [1590.5, 422.1], [1589.7, 416.4], [1586.6, 411.5], [1581.8, 408.4], [1576.1, 407.5], [1568.7, 408],
    [1561.4, 408.5]];
  const W = 6, ALTO = 5, Y = groundH(1550, 480), N = 280, PAD = 563, RAD = [1557.3, 432, 7.6];
  // =====================================================================================
  //  EL PUENTE. Su eje es una recta: u, metros desde el cruce (hacia el sur sube la z); d, a un lado. HP: lo alto que está; VANO: medio hueco de abajo
  // =====================================================================================
  const HP = 4.1, VANO = 8.4, CANTO = 0.6, MED = W + 0.85, B0 = [1541.1, 424.8], B1 = [1555.9, 539.5], BL = Math.hypot(B1[0] - B0[0], B1[1] - B0[1]);
  const BU = [(B1[0] - B0[0]) / BL, (B1[1] - B0[1]) / BL], CRZ = [1549.1, 486.2], capas = { yo: 0, de: null };
  const eje = (x, z) => [(x - CRZ[0]) * BU[0] + (z - CRZ[1]) * BU[1], -(x - CRZ[0]) * BU[1] + (z - CRZ[1]) * BU[0]];
  const enEje = (u, d) => [CRZ[0] + BU[0] * u - BU[1] * d, CRZ[1] + BU[1] * u + BU[0] * d];
  const perfil = u => HP * smooth(-61, -10, u) * (1 - smooth(10, 52, u));
  function rampa(x, z) {   // la altura del camino de arriba, haya o no haya paso por debajo
    if (x < 1530 || x > 1570 || z < 420 || z > 545) return 0;
    const [u, d] = eje(x, z);
    return Math.abs(d) > MED ? 0 : perfil(u);
  }
  const vano = (x, z, m = 0) => {
    const [u, d] = eje(x, z);
    return Math.abs(u) < VANO + m && Math.abs(d) < MED + m;
  };
  const deCapa = (x, z, c) => (vano(x, z, 0.4) ? c || 0 : rampa(x, z) > 1.5 ? 1 : 0);
  function como(c) {   // las preguntas que siguen son de este coche (o de esta capa); como(null), otra vez las tuyas
    if (c && typeof c === 'object') c = cerca(c.x, c.z) ? c.cap = deCapa(c.x, c.z, c.cap) : null;
    capas.de = c;
  }
  const alto = (x, z) => {
    const h = rampa(x, z);
    return h && !(capas.de ?? capas.yo) && vano(x, z) ? 0 : h;
  };
  const EJE = new T.CatmullRomCurve3(P.map(p => V3(p[0], 0, p[1])), true, 'catmullrom', 0.5), PT = EJE.getSpacedPoints(N).slice(0, N);
  const TG = PT.map((p, i) => PT[(i + 1) % N].clone().sub(PT[(i + N - 1) % N]).normalize());
  const HT = PT.map((p, i) => (i > 10 && i < 110 ? rampa(p.x, p.z) : 0));   // lo alto que va el asfalto en cada punto
  const LARGO = EJE.getLength(), CUR = PT.map((p, i) => {   // cuánto gira en cada punto (+, a la derecha)
    const a = TG[(i + N - 3) % N], b = TG[(i + 3) % N];
    return Math.atan2(a.x * b.z - a.z * b.x, a.dot(b)) / (6 * LARGO / N);
  });
  const dentro = (x, z) => {
    let k = false;
    for (let i = 0, j = V.length - 1; i < V.length; j = i++) if (V[i][1] > z !== V[j][1] > z && x < (V[j][0] - V[i][0]) * (z - V[i][1]) / (V[j][1] - V[i][1]) + V[i][0]) k = !k;
    return k;
  };

  // la cámara: no cruza la valla (andar.js), ni se mete en los muros del puente si vas por abajo
  const corta = (x, z, a, b) => cerca(x, z) && (dentro(x, z) !== dentro(a, b) || !capas.yo && rampa(x, z) < 0.1 && rampa(a, b) > 1.2 && !vano(a, b));
  function techo(x, z, y) {   // al pasar por debajo, la cámara se agacha antes de llegar a la viga y se levanta al salir
    if (capas.yo || !vano(R.x, R.z, 16) || !cerca(x, z)) return y;
    const [u, d] = eje(x, z), f = Math.max(Math.abs(d) - MED, Math.abs(u) - VANO, 0);
    return Math.min(y, Y + 2.35 + f * 0.24);
  }
  const cerca = (x, z) => x > 1505 && x < 1610 && z > 390 && z < 600;
  function asfalto(x, z) {
    if (!cerca(x, z)) return false;
    if (z > PAD - 5 && dentro(x, z) || Math.hypot(x - RAD[0], z - RAD[1]) < RAD[2] || Math.abs(z - PU.z) < 4.5 && x < PU.x + 1 && x > 1508) return true;
    return PT.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < (W + 0.4) ** 2);
  }

  const g0 = groundH;
  groundH = (x, z) => (cerca(x, z) ? g0(x, z) + alto(x, z) : g0(x, z));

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
        p.push(x, alza(j) + HT[k], z);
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
  const pad = [[1521.1, PAD - 5], [1514.4, 593.4], [1544.6, 593.4], [1557.4, PAD - 5]];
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
  //  EL PUENTE: los muros de las rampas, el tablero con sus vigas, los estribos y las barreras de hormigón de los lados
  // =====================================================================================
  const QUIT = { alto: [], bajo: [] };   // los estorbos que solo cuentan si vas por arriba o por abajo
  {
    const horm = canvasTex(512, 512, (c, w, h) => {
      c.fillStyle = '#b9b6ad';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) {
        const v = 120 + Math.random() * 110 | 0;
        c.fillStyle = `rgba(${v},${v},${v - 6},.16)`;
        c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3);
      }
      for (let i = 0; i < 34; i++) {   // chorretones y humedad
        const x = Math.random() * w, l = 60 + Math.random() * 320, g = c.createLinearGradient(0, 0, 0, l);
        g.addColorStop(0, 'rgba(58,54,46,.34)');
        g.addColorStop(1, 'rgba(58,54,46,0)');
        c.fillStyle = g;
        c.fillRect(x, 0, 3 + Math.random() * 15, l);
      }
      c.fillStyle = 'rgba(60,58,52,.55)';
      c.fillRect(0, 0, 3, h);
      for (const y of [0.25, 0.75]) for (const x of [0.17, 0.5, 0.83]) {   // los agujeros del encofrado
        c.beginPath();
        c.arc(x * w, y * h, 5, 0, TAU);
        c.fill();
      }
    });
    horm.wrapS = horm.wrapT = T.RepeatWrapping;
    const mH = MAT(0xffffff, 0.9, 0, { map: horm, side: T.DoubleSide }), malla = (p, t, ix) => {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(t, 2));
      g.setIndex(ix);
      g.computeVertexNormals();
      const o = new T.Mesh(g, mH);
      o.castShadow = o.receiveShadow = true;
      G.add(o);
    };
    const tira = (us, f) => {   // f(u) → [[d, y, v]…]: la sección en cada punto
      const p = [], t = [], ix = [];
      let n = 0;
      us.forEach((u, i) => {
        const S = f(u);
        for (const [d, y, v] of S) {
          const [x, z] = enEje(u, d);
          p.push(x, y, z);
          t.push(u / 4, v);
        }
        n = S.length;
        if (i) for (let j = 0; j < n - 1; j++) {
          const a = i * n + j, b = a - n;
          ix.push(b, b + 1, a, b + 1, a + 1, a);
        }
      });
      malla(p, t, ix);
    };
    const us = (a, b, m = 1) => {
      const n = Math.ceil((b - a) / m);
      return Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
    };
    const U0 = -61, U1 = 52, B_ = [-53, 45];   // de dónde a dónde va la barrera
    for (const s of [-1, 1]) {
      const D = s * MED;
      for (const [a, b] of [[U0, -VANO], [VANO, U1]]) tira(us(a, b), u => [[D, 0, 0], [D, perfil(u), perfil(u) / 4]]);
      tira(us(-VANO, VANO), u => [[D - s * 0.04, perfil(u) - CANTO, 0], [D + s * 0.05, perfil(u) - CANTO, 0.01], [D + s * 0.05, perfil(u), 0.15]]);
      tira(us(U0, U1), u => [[s * (W - 0.1), perfil(u) + 0.004, 0], [D, perfil(u) + 0.004, 0.24]]);   // el arcén de hormigón
      // la barrera, con su perfil de pie ancho; en las puntas baja hasta el suelo
      const FB = [[0.36, 0], [0.38, 0.09], [0.52, 0.32], [0.58, 0.84], [0.62, 0.88], [0.76, 0.88], [0.8, 0.84], [0.85, 0]];
      tira(us(...B_), u => {
        const k = smooth(B_[0] - 0.5, B_[0] + 4, u) * (1 - smooth(B_[1] - 4, B_[1] + 0.5, u));
        return FB.map(([d, y], i) => [s * (W + d), perfil(u) + y * (0.12 + 0.88 * k), i * 0.06]);
      });
      for (let u = B_[0]; u <= B_[1]; u += 0.95) {
        const [x, z] = enEje(u, s * (W + 0.95)), o = [x, z, 0.52];
        OBST.push(o);
        if (Math.abs(u) < VANO + 0.3) QUIT.alto.push(o);
      }
    }
    // los estribos: la pared de debajo a cada lado del paso, el techo y las vigas
    for (const s of [-1, 1]) {
      const p = [], t = [], ix = [];
      for (let i = 0; i <= 8; i++) for (const y of [0, HP - 0.05]) {
        const d = lerp(-MED, MED, i / 8), [x, z] = enEje(s * VANO, d);
        p.push(x, y, z);
        t.push(d / 4, y / 4);
        if (i && y) ix.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1);
      }
      malla(p, t, ix);
      for (let d = -MED + 0.4; d <= MED - 0.3; d += 0.95) {
        const [x, z] = enEje(s * (VANO + 0.42), d), o = [x, z, 0.52];
        OBST.push(o);
        QUIT.bajo.push(o);
      }
    }
    tira(us(-VANO, VANO, 2), u => [[-MED, perfil(u) - CANTO, 0], [MED, perfil(u) - CANTO, 3.4]]);
    const VI = [], rv = -Math.atan2(BU[1], BU[0]);
    for (let i = 0; i < 6; i++) {
      const [x, z] = enEje(0, -MED + 0.9 + i * (MED * 2 - 1.8) / 5);
      VI.push([bloque(VANO * 2, 0.26, 0.34), 0x9a988f, [x, HP - CANTO - 0.12, z], [0, rv, 0]], [bloque(VANO * 2, 0.07, 0.6), 0x8f8d85, [x, HP - CANTO - 0.26, z], [0, rv, 0]]);
    }
    // las franjas del canto, para no darse
    for (const s of [-1, 1]) for (let i = 0; i < 24; i++) {
      const [x, z] = enEje(-VANO + (i + 0.5) * VANO / 12, s * (MED + 0.06));
      VI.push([bloque(VANO / 12, 0.2, 0.02), i % 2 ? 0x1c1e20 : 0xe9b91e, [x, HP - CANTO + 0.12, z], [0, rv, 0]]);
    }
    vM(VI);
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
    if (asfalto(x, z) && !dif || rampa(x, z)) return;
    for (let i = 0; i < n; i++) NEU.push({ x: x + (az() - 0.5) * 0.05, y: 0.12 + i * 0.225, z: z + (az() - 0.5) * 0.05, ry: az() * 6, c: (Math.floor(x + z) + i) % 5 === 0 ? 0xd8d6d0 : (Math.floor(x * 1.3) + i) % 7 === 0 ? 0xb3261f : 0x26282a });
    OBST.push([x, z, 0.36]);
  };
  for (const [a, b, s] of curvas) for (let i = a - 1; i <= b + 1; i++) {   // por fuera de las curvas
    const k = (i + N) % N, q = PT[k], g = TG[k], x = q.x + g.z * s * (W + 1.7), z = q.z - g.x * s * (W + 1.7);
    if (i % 1 === 0 && dentro(x, z) && z < PAD - 6 && Math.abs(CUR[k]) > 1 / 22) neu(x, z, 3);
  }
  for (const u of [-1, 1]) for (const d of [-1, 1]) for (const k of [0, 0.8]) neu(...enEje(u * (VANO + 0.5 + k), d * (MED + 0.75)), 4);   // en las esquinas del puente
  for (let i = 0; i < 5; i++) neu(1519 + i * 0.72, 592.6, 4 - (i % 2), 1);
  const toro = new T.TorusGeometry(0.235, 0.115, 8, 18).rotateX(Math.PI / 2);
  G.add(inst(toro, MAT(0xffffff, 0.92), NEU, G, true));
  const PIE = [], cono = (x, z) => {
    PIE.push([new T.CylinderGeometry(0.025, 0.13, 0.5, 14), 0xe8601c, [x, 0.3, z]], [new T.CylinderGeometry(0.068, 0.094, 0.13, 14), 0xf1f1ec, [x, 0.33, z]], [bloque(0.34, 0.035, 0.34), 0x26282a, [x, 0.045, z]]);
  };
  for (let i = 0; i < 3; i++) cono(1525.5 + i * 2.6, PAD + 3.4);
  cono(RAD[0], RAD[1]);
  for (const [x, z, c] of [[1515.9, 589.8, 0x2f5f96], [1516.7, 590.4, 0x8c2620], [1516, 591, 0x2b2e30]]) {   // bidones
    PIE.push([new T.CylinderGeometry(0.29, 0.29, 0.88, 22), c, [x, 0.46, z]], ...[0.2, 0.46, 0.72].map(y => [new T.TorusGeometry(0.292, 0.014, 6, 22), c, [x, y, z], [Math.PI / 2, 0, 0]]));
    OBST.push([x, z, 0.36]);
  }
  vM(PIE);

  // =====================================================================================
  function mueve(dt) {   // la puerta y las lamas
    if (!cerca(R.x, R.z) && Math.hypot(R.x - PU.x, R.z - PU.z) > 60) return;
    const yo = inCar() ? CAR : R, c = deCapa(yo.x, yo.z, capas.yo);   // por arriba o por debajo del puente
    if (c !== capas.yo || !hoja.userData.cp) {
      hoja.userData.cp = 1;
      capas.yo = c;
      for (const o of QUIT.alto) o[2] = c ? 0.52 : -6;
      for (const o of QUIT.bajo) o[2] = c ? -6 : 0.52;
    }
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
  const cuesta = (x, z, h) => (rampa(x, z) ? (groundH(x + Math.cos(h), z + Math.sin(h)) - groundH(x - Math.cos(h), z - Math.sin(h))) / 2 : 0);
  return { HT, HP, capas, como, techo, cuesta, rampa, vano, enEje, V, PT, TG, CUR, N, W, PU, PLAZAS, ALTO, Y, G, corta, dentro, asfalto, mueve, dent };
})();
