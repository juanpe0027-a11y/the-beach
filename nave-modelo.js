'use strict';
// =====================================================================================
//  LA NAVE DE LAS BOBINAS, cómo es: la nave de acero oscuro con sus cerchas y sus focos, el puente grúa amarillo con la cabina colgada y su escalera,
//  el carro con el gancho de rayas y la pinza que coge las bobinas por los dos lados del agujero. El manejo está en nave.js.
//  En el sistema de la nave: x a lo largo, z a lo ancho (+z, el lado del agua) e y desde el suelo.
// =====================================================================================
const NAVEMOD = (() => {
  const { bar, cil, rb } = COCHES, { tubo } = FORMAS, { sur, Y } = MUELLE, PI = Math.PI, NM = IS_MOBILE, LX = 32, LZ = 14, AL = 13, CU = 3.2, CARRIL = 10.3, ZC = 9;   // ZC: por dónde entran los camiones
  const p0 = sur.localToWorld(V3(-251, 0, -49)), g = new T.Group(), AM = 0xe8ab12, OS = 0x2b2f33, VC = MAT(0xffffff, 0.55, 0.25, { vertexColors: true }), VCh = MAT(0xffffff, 0.4, 0.3, { vertexColors: true });
  g.position.set(p0.x, Y, p0.z);
  g.rotation.y = sur.rotation.y;
  world.add(g);
  g.updateMatrixWorld(true);
  const mundo = (x, z) => {
    const p = g.localToWorld(V3(x, 0, z));
    return [p.x, p.z];
  };
  const local = (x, z) => {
    const p = g.worldToLocal(V3(x, Y, z));
    return [p.x, p.z];
  };
  const pon = (P, padre, m = VC, som = true) => {
    const o = new T.Mesh(P.isBufferGeometry ? P : mergeParts(P), m);
    o.castShadow = som;
    o.receiveShadow = true;
    padre.add(o);
    return o;
  };
  const caja = (w, h, d, c, x, y, z, r = [0, 0, 0]) => [rb(w, h, d, Math.min(w, h, d) * 0.12), c, [x, y, z], r];

  // =====================================================================================
  //  LA NAVE
  // =====================================================================================
  const chapa = (a, b, brillo) => canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = a;
    c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      const q = c.createLinearGradient(x, 0, x + 16, 0);
      [[0, 'rgba(0,0,0,.45)'], [0.35, 'rgba(255,255,255,.12)'], [0.6, 'rgba(0,0,0,.05)'], [1, 'rgba(0,0,0,.45)']].forEach(k => q.addColorStop(...k));
      c.fillStyle = q;
      c.fillRect(x, 0, 16, h);
    }
    for (let i = 0; i < 46; i++) {
      const x = Math.random() * w, y = Math.random() * h, l = 30 + Math.random() * 90, q = c.createLinearGradient(0, y, 0, y + l);
      q.addColorStop(0, `rgba(${b},${0.1 + 0.2 * Math.random()})`);
      q.addColorStop(1, `rgba(${b},0)`);
      c.fillStyle = q;
      c.fillRect(x, y, 2 + Math.random() * 7, l);
    }
    if (brillo) {   // las ventanas de plástico, a cuadros, con el sol detrás
      for (let x = 0; x < w; x += 32) for (let y = 0; y < h; y += 64) {
        c.fillStyle = `rgba(255,${190 + 40 * Math.random() | 0},${130 + 50 * Math.random() | 0},.55)`;
        c.fillRect(x + 2, y + 2, 28, 60);
      }
    }
  }, { repeat: true });
  const mPa = MAT(0xffffff, 0.75, 0.15, { map: chapa('#746c5a', '110,62,34'), side: T.DoubleSide }), mTe = MAT(0xffffff, 0.8, 0.1, { map: chapa('#736a56', '96,60,40'), side: T.DoubleSide });
  const mVe = MAT(0xffffff, 0.5, 0, { map: chapa('#b98a5a', '90,60,40', true), side: T.DoubleSide, emissive: 0xffb066, emissiveIntensity: 0.32 });
  mVe.emissiveMap = mVe.map;
  const calido = (m, k) => {   // la luz amarilla de los focos
    m.emissive = new T.Color(0xffb84a);
    m.emissiveIntensity = k;
    m.emissiveMap = m.map || null;
    m.envMapIntensity = 0.5;
    return m;
  };
  calido(mPa, 0.22);
  calido(mTe, 0.26);
  calido(VC, 0.045);
  const alto = z => AL + CU * (1 - Math.abs(z) / LZ), S = 1 / 3;
  const pared = (a, b, y0, y1, m) => {   // de a a b en planta
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), G = new T.BufferGeometry();
    G.setAttribute('position', new T.Float32BufferAttribute([a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1]], 3));
    G.setAttribute('uv', new T.Float32BufferAttribute([0, y0 * S, L * S, y0 * S, L * S, y1 * S, 0, y1 * S], 2));
    G.setIndex([0, 1, 2, 0, 2, 3]);
    G.computeVertexNormals();
    pon(G, g, m);
  };
  const HUECO = 5.6;   // lo alto de las puertas
  pared([-LX, -LZ], [LX, -LZ], 0, 7, mPa);
  pared([-LX, LZ], [LX, LZ], HUECO, 7, mPa);
  for (const [a, b] of [[-LX, -16], [16, LX]]) pared([a, LZ], [b, LZ], 0, HUECO, mPa);   // delante, abierta por el centro
  for (const z of [-LZ, LZ]) {
    pared([-LX, z], [LX, z], 7, 9.4, mVe);
    pared([-LX, z], [LX, z], 9.4, AL, mPa);
  }
  for (const x of [-LX, LX]) {   // las cabeceras, con la puerta de los camiones
    pared([x, -LZ], [x, ZC - 3], 0, HUECO, mPa);
    pared([x, ZC + 3], [x, LZ], 0, HUECO, mPa);
    pared([x, -LZ], [x, LZ], HUECO, AL, mPa);
    const G = new T.BufferGeometry();
    G.setAttribute('position', new T.Float32BufferAttribute([x, AL, -LZ, x, AL, LZ, x, AL + CU, 0], 3));
    G.setAttribute('uv', new T.Float32BufferAttribute([0, 0, LZ * 2 * S, 0, LZ * S, CU * S], 2));
    G.setIndex([0, 1, 2]);
    G.computeVertexNormals();
    pon(G, g, mPa);
  }
  for (const s of [-1, 1]) {   // el tejado, con su vuelo
    const G = new T.BufferGeometry(), l = Math.hypot(LZ, CU) * S, z = s * (LZ + 0.6), y = AL - 0.12;
    G.setAttribute('position', new T.Float32BufferAttribute([-LX - 0.6, y, z, LX + 0.6, y, z, LX + 0.6, AL + CU, 0, -LX - 0.6, AL + CU, 0], 3));
    G.setAttribute('uv', new T.Float32BufferAttribute([0, 0, LX * 2 * S, 0, LX * 2 * S, l, 0, l], 2));
    G.setIndex([0, 1, 2, 0, 2, 3]);
    G.computeVertexNormals();
    pon(G, g, mTe);
  }
  const FOCO = [];
  {   // los pilares, las cerchas, las vías del puente y los focos
    const P = [], AZ = 0x31465c, AC = 0x3b3632, perfil = (h, c, x, z) => P.push(caja(0.34, h, 0.05, c, x, h / 2, z - 0.17), caja(0.34, h, 0.05, c, x, h / 2, z + 0.17), caja(0.05, h, 0.32, c, x, h / 2, z));
    for (let x = -LX; x <= LX; x += 8) {
      for (const s of [-1, 1]) {
        const z = s * (LZ - 0.3);
        perfil(AL, AZ, x, z);
        P.push(caja(0.5, 0.35, 0.95, AZ, x, CARRIL - 0.75, s * (LZ - 0.75)), [new T.CylinderGeometry(0.03, 0.03, 1.1, 6), AZ, [x, CARRIL - 1.25, s * (LZ - 0.85)], [s * 0.7, 0, 0]]);
        OBST.push([...mundo(x, z), 0.35]);
      }
      if (Math.abs(x) < LX) {
        const N = 8, pt = i => -LZ + (2 * LZ * i) / N;
        P.push(bar([x, AL - 0.3, -LZ], [x, AL - 0.3, LZ], 0.09, AC, 5));
        for (let i = 0; i < N; i++) {
          const a = pt(i), b = pt(i + 1);
          P.push(bar([x, alto(a) - 0.15, a], [x, alto(b) - 0.15, b], 0.09, AC, 5), bar([x, AL - 0.3, a], [x, alto(b) - 0.15, b], 0.05, AC, 4));
          if (i) P.push(bar([x, AL - 0.3, a], [x, alto(a) - 0.15, a], 0.05, AC, 4));
        }
      }
    }
    for (const z of [-12, -9, -6, -3, 3, 6, 9, 12]) P.push(bar([-LX, alto(z) - 0.1, z], [LX, alto(z) - 0.1, z], 0.06, AC, 4));
    for (const s of [-1, 1]) {   // las vías, con sus rayas y sus números, y la baranda
      const z = s * (LZ - 1.05);
      P.push(caja(LX * 2, 0.12, 0.42, 0x3a3f42, 0, CARRIL - 0.06, z), caja(LX * 2, 0.62, 0.09, 0x4a4540, 0, CARRIL - 0.4, z), caja(LX * 2, 0.1, 0.4, 0x3a3f42, 0, CARRIL - 0.75, z), caja(LX * 2, 0.1, 0.09, 0x8d9296, 0, CARRIL + 0.05, z));
      for (let x = -LX + 2; x < LX; x += 4) P.push(caja(0.3, 0.5, 0.02, 0xe9b91c, x, CARRIL - 0.4, z - s * 0.06));
    }
    for (let x = -28; x <= 28; x += NM ? 14 : 8) for (const z of [-7, 5]) {
      P.push([new T.CylinderGeometry(0.02, 0.02, 0.9, 5), OS, [x + 4, AL - 0.1, z]], [new T.CylinderGeometry(0.1, 0.36, 0.34, 18, 1, true), 0x7d8589, [x + 4, AL - 0.7, z]], [new T.CylinderGeometry(0.12, 0.12, 0.2, 12), OS, [x + 4, AL - 0.5, z]]);
      FOCO.push([x + 4, AL - 0.83, z]);
    }
    for (const x of [-LX, LX]) for (const s of [-1, 1]) P.push([new T.CylinderGeometry(0.13, 0.13, 1.15, 14), 0xe9b91c, [x + Math.sign(x) * 0.6, 0.57, ZC + s * 3.1]], [new T.CylinderGeometry(0.132, 0.132, 0.2, 14), 0x1b1c1e, [x + Math.sign(x) * 0.6, 0.7, ZC + s * 3.1]]);
    pon(P, g, MAT(0xffffff, 0.6, 0.3, { vertexColors: true, side: T.DoubleSide }));
    const foc = new T.InstancedMesh(new T.SphereGeometry(0.3, 14, 8).scale(1, 0.35, 1), new T.MeshBasicMaterial({ color: 0xfff2cf }), FOCO.length), O = new T.Object3D();
    FOCO.forEach((p, i) => {
      O.position.set(...p);
      O.updateMatrix();
      foc.setMatrixAt(i, O.matrix);
    });
    g.add(foc);
    // el resplandor de cada foco
    const t = canvasTex(64, 64, (c, w) => {
      const q = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      [[0, 'rgba(255,236,190,.9)'], [0.25, 'rgba(255,214,140,.32)'], [1, 'rgba(255,190,110,0)']].forEach(k => q.addColorStop(...k));
      c.fillStyle = q;
      c.fillRect(0, 0, w, w);
    }), G = new T.BufferGeometry();
    G.setAttribute('position', new T.Float32BufferAttribute(FOCO.flat(), 3));
    g.add(new T.Points(G, new T.PointsMaterial({ map: t, size: 3.4, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.8 })));
    for (const [a, b] of [[[-LX, -LZ], [LX, -LZ]], [[-LX, LZ], [-16, LZ]], [[16, LZ], [LX, LZ]], [[-LX, -LZ], [-LX, ZC - 3.4]], [[LX, -LZ], [LX, ZC - 3.4]], [[-LX, ZC + 3.4], [-LX, LZ]], [[LX, ZC + 3.4], [LX, LZ]]]) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 1.3);
      for (let i = 0; i <= n; i++) OBST.push([...mundo(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)), 0.7]);
    }
  }
  {   // el suelo: hormigón pulido con el pasillo verde, las rayas amarillas y las rodadas
    const t = canvasTex(1024, 448, (c, w, h) => {
      const k = w / 64;
      c.fillStyle = '#7f7a62';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) {
        c.fillStyle = `rgba(${i % 2 ? '40,34,28' : '190,180,165'},${0.02 + 0.05 * Math.random()})`;
        c.beginPath();
        c.ellipse(Math.random() * w, Math.random() * h, 4 + 30 * Math.random(), 2 + 12 * Math.random(), 0, 0, TAU);
        c.fill();
      }
      c.fillStyle = 'rgba(46,96,62,.62)';   // por donde se anda
      c.fillRect(0, 20.1 * k, w, 0.9 * k);
      c.fillStyle = '#d8a81c';
      for (const z of [19.9, 21, 25.6]) c.fillRect(0, z * k, w, 0.13 * k);
      c.fillStyle = 'rgba(25,24,24,.28)';
      for (const z of [22.1, 23.7]) c.fillRect(0, z * k, w, 0.42 * k);
      c.strokeStyle = 'rgba(30,28,26,.35)';
      for (let x = 0; x < w; x += 8 * k) c.strokeRect(x, 0, 8 * k, h);
    });
    const o = new T.Mesh(new T.PlaneGeometry(LX * 2, LZ * 2).rotateX(-PI / 2), calido(MAT(0xffffff, 0.5, 0.05, { map: t, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -10 }), 0.26));
    o.position.y = 0.07;
    o.receiveShadow = true;
    g.add(o);
  }

  // =====================================================================================
  //  EL PUENTE
  // =====================================================================================
  const raya = canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#e8ab12';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#17181a';
    for (let i = -2; i < 4; i++) {
      c.beginPath();
      c.moveTo(i * 64, 0);
      c.lineTo(i * 64 + 32, 0);
      c.lineTo(i * 64 + 96, h);
      c.lineTo(i * 64 + 64, h);
      c.fill();
    }
  }, { repeat: true }), mRa = calido(MAT(0xffffff, 0.45, 0.2, { map: raya }), 0.1);
  const sucio = canvasTex(512, 128, (c, w, h) => {
    c.fillStyle = '#e6a814';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {   // los chorretones de grasa y de óxido
      const x = Math.random() * w, l = 20 + Math.random() * 100, q = c.createLinearGradient(0, 0, 0, l);
      q.addColorStop(0, `rgba(96,52,18,${0.1 + 0.28 * Math.random()})`);
      q.addColorStop(1, 'rgba(96,52,18,0)');
      c.fillStyle = q;
      c.fillRect(x, 0, 2 + Math.random() * 10, l);
    }
    c.fillStyle = 'rgba(60,34,12,.35)';
    for (let x = 0; x < w; x += 128) c.fillRect(x, 0, 2, h);
  }, { repeat: true }), mViga = calido(MAT(0xffffff, 0.5, 0.15, { map: sucio }), 0.12);
  const br = new T.Group(), ca = new T.Group(), cab = new T.Group();
  g.add(br);
  br.add(ca, cab);
  {
    const VZ = LZ - 1.05, VY = CARRIL + 0.12;
    for (const s of [-1, 1]) {   // las dos vigas de cajón, más delgadas en las puntas
      const q = new T.Shape([[-VZ, 0.75], [-VZ + 1.6, 0], [VZ - 1.6, 0], [VZ, 0.75], [VZ, 1.5], [-VZ, 1.5]].map(p => new T.Vector2(...p))), G = new T.ExtrudeGeometry(q, { depth: 0.62, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 }), uv = G.attributes.uv, po = G.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, po.getX(i) / 7, po.getY(i) / 1.5);
      G.rotateY(-PI / 2);
      G.translate(s * 1.55 + 0.31, VY, 0);
      pon(G, br, mViga);
    }
    const P = [], B = [];
    for (const s of [-1, 1]) {
      P.push(caja(5.2, 0.7, 0.5, AM, 0, VY + 0.55, s * VZ), ...[-2.1, 2.1].flatMap(x => [[cil(0.32, 0.16, 22), 0x3c4043, [x, CARRIL + 0.42, s * VZ], [PI / 2, 0, 0]], [cil(0.1, 0.56, 12), 0x8b9093, [x, CARRIL + 0.42, s * VZ], [PI / 2, 0, 0]]]));
      P.push(caja(0.36, 0.34, 0.7, 0x2f6a8c, -2.7, VY + 0.6, s * (VZ - 0.5)), caja(0.1, 0.1, VZ * 2, 0x8d9296, s * 1.55, VY + 1.56, 0));
      const X = s * 2.35;   // la pasarela, con su barandilla
      P.push(caja(0.85, 0.05, VZ * 2 - 1, 0x4b4f50, X, VY + 1.36, 0));
      for (let z = -VZ + 0.6; z <= VZ - 0.5; z += 1.6) B.push([[X + s * 0.4, VY + 1.36, z], [X + s * 0.4, VY + 2.4, z]]);
      for (const y of [1.9, 2.4]) B.push([[X + s * 0.4, VY + y, -VZ + 0.6], [X + s * 0.4, VY + y, VZ - 0.6]]);
    }
    P.push(caja(0.7, 1.5, 1.5, 0xc9bf9c, 2.35, VY + 2.15, 5), caja(0.72, 1.1, 0.05, 0x59605f, 2.35, VY + 2.15, 5.77), caja(0.6, 1.2, 1, 0x8f979a, 2.35, VY + 2, 7.4));
    // la cabina: cuelga por debajo de la viga, y la escalera que baja a ella desde la pasarela
    const CY = -2.35;
    cab.position.set(3.1, VY, -9.3);
    const C = [caja(1.9, 0.1, 2.1, AM, 0, CY, 0), caja(1.9, 0.1, 2.1, AM, 0, CY + 2.15, 0), caja(1.9, 0.75, 0.06, AM, 0, CY + 0.4, 1.03), caja(1.9, 2.1, 0.06, AM, 0, CY + 1.05, -1.03), caja(0.06, 0.75, 2.1, AM, 0.93, CY + 0.4, 0), caja(0.06, 0.75, 2.1, AM, -0.93, CY + 0.4, 0)];
    for (const x of [-0.92, 0.92]) for (const z of [-1.02, 1.02]) C.push(caja(0.09, 2.2, 0.09, AM, x, CY + 1.08, z));
    C.push(caja(0.55, 0.1, 0.5, 0x26282a, 0, CY + 0.5, -0.35), caja(0.55, 0.7, 0.1, 0x26282a, 0, CY + 0.88, -0.62), caja(0.2, 0.45, 0.2, 0x33373a, 0, CY + 0.25, -0.35));
    for (const x of [-0.45, 0.45]) C.push(caja(0.22, 0.6, 0.5, 0x59625f, x, CY + 0.42, 0.05), [cil(0.018, 0.2, 8), 0x141516, [x, CY + 0.8, 0.12], [0.15, 0, 0]], [new T.SphereGeometry(0.035, 10, 8), 0x141516, [x, CY + 0.9, 0.13]]);
    for (const x of [-0.6, 0.6]) C.push(bar([x, CY + 2.15, -0.4], [x, 0.02, -0.4], 0.06, AM, 6));
    pon(C, cab, MAT(0xffffff, 0.5, 0.15, { vertexColors: true }));
    const vid = MAT(0x9fc0c4, 0.08, 0.1, { transparent: true, opacity: 0.2, depthWrite: false });
    for (const [w, x, z, r] of [[1.75, 0, 1.03, 0], [2, 0.93, 0, PI / 2], [2, -0.93, 0, PI / 2]]) {
      const o = new T.Mesh(new T.PlaneGeometry(w, 1.35), vid);
      o.material.side = T.DoubleSide;
      o.position.set(x, CY + 1.45, z);
      o.rotation.y = r;
      cab.add(o);
    }
    const XE = 4.55, E0 = [XE, VY + CY, -9.7], E1 = [XE, VY + 1.36, -5.9], N = 13;   // la escalera
    P.push(caja(0.8, 0.05, 1, 0x4b4f50, XE, VY + CY, -10.1), caja(2.4, 0.05, 0.9, 0x4b4f50, 3.75, VY + 1.36, -5.5));
    for (let i = 0; i < N; i++) P.push(caja(0.7, 0.035, 0.24, 0x4b4f50, XE, lerp(E0[1], E1[1], (i + 0.5) / N), lerp(E0[2], E1[2], (i + 0.5) / N)));
    for (const x of [-0.37, 0.37]) {
      P.push(bar([XE + x, E0[1], E0[2]], [XE + x, E1[1], E1[2]], 0.07, AM, 5));
      for (const y of [0.5, 1]) B.push([[XE + x, E0[1] + y, E0[2]], [XE + x, E1[1] + y, E1[2]]]);
      for (let i = 0; i <= 4; i++) B.push([[XE + x, lerp(E0[1], E1[1], i / 4), lerp(E0[2], E1[2], i / 4)], [XE + x, lerp(E0[1], E1[1], i / 4) + 1, lerp(E0[2], E1[2], i / 4)]]);
    }
    for (const [a, b] of B) P.push(bar(a, b, 0.024, AM, 5));
    pon(P, br);
    // el carro: el bastidor, el tambor de los cables, el motor y la baliza
    const y = VY + 1.62, K = [caja(3.7, 0.22, 0.26, AM, 0, y + 0.2, -0.95), caja(3.7, 0.22, 0.26, AM, 0, y + 0.2, 0.95), caja(0.26, 0.22, 2.1, AM, -1.3, y + 0.2, 0), caja(0.26, 0.22, 2.1, AM, 1.3, y + 0.2, 0), [cil(0.4, 1.7, 26), 0x4c5154, [0, y + 0.65, 0], [0, 0, PI / 2]], [cil(0.47, 0.1, 26), AM, [-0.86, y + 0.65, 0], [0, 0, PI / 2]],
      [cil(0.47, 0.1, 26), AM, [0.86, y + 0.65, 0], [0, 0, PI / 2]], caja(0.55, 0.75, 0.7, 0x2f6a8c, 1.35, y + 0.62, -0.25), [cil(0.24, 0.75, 18), 0x2f6a8c, [1.3, y + 0.6, 0.6], [PI / 2, 0, 0]], [cil(0.08, 0.16, 12), 0xf0761a, [-1.35, y + 0.5, 0.7]]];
    for (let i = 0; i < 12; i++) K.push([new T.TorusGeometry(0.405, 0.014, 5, 26), 0x2a2d2f, [-0.7 + i * 0.127, y + 0.65, 0], [0, PI / 2, 0]]);
    for (const x of [-1.55, 1.55]) for (const z of [-0.8, 0.8]) K.push([cil(0.17, 0.14, 18), 0x3c4043, [x, y + 0.02, z], [0, 0, PI / 2]]);
    pon(K, ca);
  }

  // =====================================================================================
  //  EL GANCHO Y LA PINZA. El origen de la pinza es el suelo de la bobina que lleva cogida; el agujero queda a 0,97 m
  // =====================================================================================
  const pin = new T.Group(), arr = [], ALTOG = 5.45, YP = 3.02, ZP = 0.42, LB = 1.12, giro = 0.44;
  ca.add(pin);
  {
    const G = [];   // el aparejo: dos carrillos con sus poleas y el gancho
    for (const s of [-1, 1]) G.push([cil(0.52, 0.09, 30), AM, [s * 0.3, 5.05, 0], [0, 0, PI / 2]], [cil(0.12, 0.05, 16), 0x33373a, [s * 0.37, 5.05, 0], [0, 0, PI / 2]]);
    for (const x of [-0.17, 0, 0.17]) G.push([cil(0.45, 0.08, 28), 0x3c4043, [x, 5.05, 0], [0, 0, PI / 2]]);
    G.push(caja(0.5, 0.24, 0.42, AM, 0, 4.52, 0), [tubo([[0, 4.45, 0], [0, 4.2, 0], [0, 4.12, 0.1], [0, 3.98, 0.17], [0, 3.82, 0.1], [0, 3.8, -0.06], [0, 3.9, -0.17], [0, 4.0, -0.19]], u => 0.075 - 0.03 * u, 26, 10), 0x55585a]);
    // el cuerpo: dos placas que se abren hacia abajo, y la oreja de la que cuelga
    const q = new T.Shape([[-0.13, 4.05], [0.13, 4.05], [0.26, 3.45], [0.44, 3.3], [0.44, 2.5], [0.3, 2.28], [-0.3, 2.28], [-0.44, 2.5], [-0.44, 3.3], [-0.26, 3.45]].map(p => new T.Vector2(...p)));
    q.holes.push(new T.Path().absarc(0, 3.88, 0.09, 0, TAU, true));
    const E = new T.ExtrudeGeometry(q, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 12 });
    E.rotateY(PI / 2);
    for (const x of [-0.34, 0.25]) G.push([E, AM, [x, 0, 0]]);
    G.push(caja(0.5, 0.85, 0.62, 0xd79c0e, 0, 2.85, 0), [cil(0.06, 0.74, 14), 0x3c4043, [0, 3.88, 0], [0, 0, PI / 2]]);
    for (const x of [-0.37, 0.37]) for (const [y, z] of [[YP, 0.36], [YP, -0.36], [2.5, 0.28], [2.5, -0.28]]) G.push([cil(0.06, 0.05, 14), 0x2b2e30, [x, y, z], [0, 0, PI / 2]]);
    G.push([tubo([[0.42, 4.9, 0.3], [0.62, 4.4, 0.42], [0.56, 3.8, 0.4], [0.36, 3.4, 0.32]], () => 0.035, 22, 8), 0x26282a]);   // la manguera
    pon(G, pin);
    // las flechas negras de las dos caras y la carga que aguanta
    const t = canvasTex(256, 384, (c, w, h) => {
      c.fillStyle = '#e8ab12';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#17181a';
      c.lineWidth = 26;
      for (const y of [76, 128, 180, 300, 352]) {
        c.beginPath();
        c.moveTo(30, y + 46);
        c.lineTo(w / 2, y - 18);
        c.lineTo(w - 30, y + 46);
        c.stroke();
      }
      c.fillStyle = '#e8ab12';
      c.fillRect(56, 204, 144, 62);
      c.fillStyle = '#17181a';
      c.font = '900 60px system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillText('45 t', w / 2, 256);
    });
    for (const s of [-1, 1]) {
      const o = new T.Mesh(new T.PlaneGeometry(0.62, 0.86), MAT(0xffffff, 0.5, 0.1, { map: t }));
      o.position.set(s * 0.368, 2.84, 0);
      o.rotation.y = s * PI / 2;
      pin.add(o);
    }
    for (const s of [-1, 1]) {   // los brazos: el de arriba gira y la garra se queda derecha
      const a = new T.Group(), b = new T.Group(), A = [], B = [];
      a.position.set(0, YP - 0.12, s * ZP);
      for (const x of [-0.2, 0.2]) A.push(caja(0.07, LB + 0.26, 0.25, AM, x, -LB / 2, 0), ...[0, -LB].flatMap(y => [[cil(0.085, 0.06, 16), 0x2b2e30, [x + Math.sign(x) * 0.05, y, 0], [0, 0, PI / 2]], [cil(0.04, 0.08, 12), 0x9a9fa2, [x + Math.sign(x) * 0.06, y, 0], [0, 0, PI / 2]]]));
      A.push([cil(0.05, 0.62, 14), 0x4c5154, [0, -0.42, 0]], [cil(0.03, 0.5, 12), 0xc9cdcf, [0, -0.85, 0]], caja(0.34, 0.1, 0.12, AM, 0, -0.68, 0));
      pon(A, a);
      b.position.y = -LB;
      const y1 = -(YP - 0.12 - Math.cos(giro) * LB - 0.93);   // hasta donde llega la garra: el fondo del agujero
      B.push(caja(0.42, 0.3, 0.26, AM, 0, 0.02, s * 0.03), caja(0.3, -y1 + 0.02, 0.05, AM, 0, y1 / 2, s * 0.12), caja(0.24, 0.17, 0.4, 0x6b5a4a, 0, y1 + 0.18, -s * 0.12), caja(0.3, 0.5, 0.06, 0xa86a42, 0, y1 + 0.86, -s * 0.03));
      pon(B, b);
      const G2 = new T.BoxGeometry(0.31, -y1, 0.13), uv = G2.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.6, uv.getY(i) * 1.6);
      const gr = pon(G2, b, mRa);
      gr.position.set(0, y1 / 2, s * 0.04);
      a.add(b);
      pin.add(a);
      arr.push({ a, b, s });
    }
    for (const s of [-1, 1]) {   // las rayas del aparejo
      const o = new T.Mesh(new T.CircleGeometry(0.5, 30), mRa);
      o.position.set(s * 0.352, 5.05, 0);
      o.rotation.y = s * PI / 2;
      pin.add(o);
    }
  }
  const cab4 = [[-0.17, -0.42], [0.17, -0.42], [-0.17, 0.42], [0.17, 0.42]].map(([x, z]) => {
    const o = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 1, 6).translate(0, 0.5, 0), MAT(0x2a2d2f, 0.6, 0.4));
    ca.add(o);
    return { o, x, z };
  }), a0 = V3(), a1 = V3();
  function pose(x, z, y, su, sv, ab) {   // ab: 1, abierta del todo
    br.position.x = x;
    ca.position.z = z;
    pin.position.set(su, y, sv);
    const T0 = CARRIL + 2.2;
    const ax = Math.atan2(su, T0 - y), az = Math.atan2(sv, T0 - y), hu = su - Math.sin(ax) * (ALTOG - 0.35), hv = sv - Math.sin(az) * (ALTOG - 0.35);
    pin.rotation.set(-az, 0, ax);   // en línea con el cable: lo de arriba, hacia el carro
    for (const { a, b, s } of arr) {
      const w = giro + 0.42 * ab;
      a.rotation.x = -s * w;
      b.rotation.x = s * w;
    }
    for (const { o, x: X, z: Z } of cab4) {
      a0.set(X + hu, y + ALTOG - 0.35, Z + hv);
      a1.set(X, T0, Z);
      o.position.copy(a0);
      a1.sub(a0);
      o.scale.y = a1.length();
      o.quaternion.setFromUnitVectors(UP, a1.normalize());
    }
  }
  // las cunas de goma: dos carriles dentados por fila, y los tacos entre bobina y bobina. F: [x0, x1, z, paso]
  function cunas(F) {
    const P = [], cu = new T.Shape([[-0.42, 0], [0.42, 0], [0.36, 0.1], [0.1, 0.34], [-0.1, 0.34], [-0.36, 0.1]].map(p => new T.Vector2(...p))), G = new T.ExtrudeGeometry(cu, { depth: 0.24, bevelEnabled: false }).translate(0, 0, -0.12), L = [];
    for (const [x0, x1, z, paso] of F) for (const s of [-0.48, 0.48]) {
      P.push([new T.BoxGeometry(x1 - x0 + 2.4, 0.07, 0.26), 0x1d1e20, [(x0 + x1) / 2, 0.11, z + s]]);
      if (!NM) for (let x = x0 - 1.1; x < x1 + 1.15; x += 0.16) P.push([new T.BoxGeometry(0.08, 0.05, 0.26), 0x26282a, [x, 0.16, z + s]]);
      for (let x = x0 - paso / 2; x < x1 + paso; x += paso) L.push({ x, y: 0.1, z: z + s });
    }
    pon(P, g, MAT(0xffffff, 0.92, 0, { vertexColors: true }));
    inst(G, MAT(0x222325, 0.9, 0), L, g, true);
  }
  return { calido, g, br, ca, cab, pin, pose, mundo, local, cunas, LX, LZ, ZC, CARRIL, OPE: [0, CARRIL + 0.12 - 2.35 + 0.05, -0.28] };
})();
