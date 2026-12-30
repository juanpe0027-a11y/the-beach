'use strict';
// =====================================================================================
//  EL MUELLE DE TIERRA ADENTRO, lo que se ve: el suelo con su ortofoto (PNOA © IGN), las naves de chapa, las farolas, el acero apilado y el Alto Horno
//  nº 2, que está de verdad en esa rotonda. Las medidas están en muelle-plano.js; la vía, el tren y la puerta de la fábrica, en muelle-tren.js.
//  Se anda y se conduce por él. MUNUEVO.mapa() lo dibuja en el mapa grande (viaje.js).
// =====================================================================================
const MUNUEVO = (() => {
  const { FOTO, NAVES, OFI, TALLER, AH, P, RUMBO } = PLANOM, { bar, cil, rb } = COCHES, { piel, tubo } = FORMAS, Y = 2.2, NM = IS_MOBILE, Q = (a, b) => (NM ? b : a), PI = Math.PI;
  const g = new T.Group();
  world.add(g);
  const muro = (a, b, r = 1.3) => {   // por ahí no se pasa: una hilera de topes
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 2.5);
    for (let i = 0; i <= n; i++) OBST.push([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), r]);
  };
  const vuelta = L => L.forEach((p, i) => muro(p, L[(i + 1) % L.length]));

  // =====================================================================================
  //  EL SUELO: la foto aérea sobre el llano, hasta el borde del agua
  // =====================================================================================
  const foto = texLoader.load(`suelo_${NM ? 'm_' : ''}muelle.jpg?v=2`);
  foto.colorSpace = T.SRGBColorSpace;
  foto.anisotropy = 8;
  {
    const [x0, z0, x1, z1] = FOTO, L = [[x0, 640], [1678.5, 640], [1695, 641.2], [2266, 838.8], [2272.6, 836], [2347, 640], [x1, 640], [x1, z1], [x0, z1]].map(p => new T.Vector2(...p)), G = new Geo();
    for (const p of L) G.v(p.x, Y + 0.012, p.y, 0, 1, 0, (p.x - x0) / (x1 - x0), 1 - (p.y - z0) / (z1 - z0));
    for (const f of T.ShapeUtils.triangulateShape(L, [])) {
      const [a, b, c] = f.map(i => L[i]), v = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
      G.i.push(f[0], ...(v > 0 ? [f[2], f[1]] : [f[1], f[2]]));
    }
    // de cerca, la foto se queda borrosa: grano de asfalto y manchas por encima, que se van perdiendo con la distancia
    const m = MAT(0xffffff, 0.96, 0, { map: foto, envMapIntensity: 0.55 });   // igual que el resto del suelo (tierra.js), que no se note el corte
    m.onBeforeCompile = s => {
      s.uniforms.tNoise = U.tNoise;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG; uniform sampler2D tNoise;').replace('#include <color_fragment>', `#include <color_fragment>
        { float k = 1.0 - smoothstep(12.0, 90.0, length(vG - cameraPosition)), a = texture2D(tNoise, vG.xz * 5.3).r, b = texture2D(tNoise, vG.zx * 1.7).r, c = texture2D(tNoise, vG.xz * 0.11).r;
          diffuseColor.rgb *= 1.0 + k * ((a - 0.5) * 0.55 + (b - 0.5) * 0.22 + (c - 0.5) * 0.3); }`);
    };
    m.customProgramCacheKey = () => 'muelle-suelo';
    Object.assign(m, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 });
    const o = new T.Mesh(G.build(), m);
    o.receiveShadow = true;
    world.add(o);
  }

  // =====================================================================================
  //  LAS NAVES: tejado de chapa en arco, una bóveda por crujía, con sus claraboyas; canalones, bajantes, zócalo y los portones de corredera
  // =====================================================================================
  const chapa = canvasTex(256, 256, (c, w, h) => {
    for (let x = 0; x < w; x += 16) {   // la onda
      const q = c.createLinearGradient(x, 0, x + 16, 0);
      [[0, '#a9a9a9'], [0.3, '#ffffff'], [0.6, '#e4e4e4'], [1, '#9b9b9b']].forEach(k => q.addColorStop(...k));
      c.fillStyle = q;
      c.fillRect(x, 0, 16, h);
    }
    for (let i = 0; i < 60; i++) {   // los chorretones de óxido, desde cada fila de tornillos
      const x = Math.random() * w, y = [6, 90, 172][i % 3], l = 14 + Math.random() * 60, q = c.createLinearGradient(0, y, 0, y + l);
      q.addColorStop(0, `rgba(120,72,44,${0.1 + Math.random() * 0.25})`);
      q.addColorStop(1, 'rgba(120,72,44,0)');
      c.fillStyle = q;
      c.fillRect(x, y, 1.5 + Math.random() * 3, l);
    }
    c.fillStyle = 'rgba(40,40,40,.35)';
    for (const y of [0, 84, 168]) c.fillRect(0, y, w, 2);
  }, { repeat: true });
  const mCh = MAT(0xffffff, 0.55, 0.25, { map: chapa, vertexColors: true, side: T.DoubleSide }), mVC = MAT(0xffffff, 0.7, 0.15, { vertexColors: true });
  const pinta = (geo, col) => {
    const k = new T.Color(col), n = geo.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3);
    geo.setAttribute('color', new T.BufferAttribute(a, 3));
    return geo;
  };
  function nave({ P: E, h, n, c, t }) {
    {   // que los ejes queden a derechas: si no, las caras salen del revés
      const [a, b, d] = E;
      if (-(b[1] - a[1]) * (d[0] - b[0]) + (b[0] - a[0]) * (d[1] - b[1]) < 0) E = [E[1], E[0], E[3], E[2]];
    }
    const [A, B, C] = E, L = Math.hypot(B[0] - A[0], B[1] - A[1]), W = Math.hypot(C[0] - B[0], C[1] - B[1]), o = new T.Group(), w = W / n, sube = Math.min(2.4, w * 0.1);
    const X = V3((B[0] - A[0]) / L, 0, (B[1] - A[1]) / L), Z = V3((C[0] - B[0]) / W, 0, (C[1] - B[1]) / W);
    o.matrixAutoUpdate = false;   // x a lo largo de la cumbrera, z a lo ancho
    o.matrix.makeBasis(X, V3(0, 1, 0), Z).setPosition(A[0], Y, A[1]);
    const alto = z => h + sube * (1 - Math.pow(Math.abs(((z / w) % 1) * 2 - 1), 2.2)), D = [];
    const pon = (geo, m) => {
      const q = new T.Mesh(geo, m);
      q.castShadow = q.receiveShadow = true;
      o.add(q);
    };
    for (let i = 0; i < n; i++) pon(pinta(piel(1, 14, (u, v) => [-0.5 + u * (L + 1), alto((i + 0.001 + v * 0.998) * w) + 0.05, (i + v) * w], p => [p[0] / 2, p[2] / 9]), t), mCh);
    for (const x of [0, L]) pon(pinta(piel(n * 14, 1, (u, v) => [x, v * alto(Math.min(u, 0.9999) * W), u * W], p => [p[2] / 2, p[1] / 9]), c), mCh);
    for (const z of [0, W]) pon(pinta(piel(1, 1, (u, v) => [u * L, v * h, z], p => [p[0] / 2, p[1] / 9]), c), mCh);
    for (let i = 0; i <= n; i++) {   // los canalones, y en cada pilar su bajante
      D.push([tubo([[-0.6, h - 0.02, i * w], [L / 2, h + 0.02, i * w], [L + 0.6, h - 0.02, i * w]], () => 0.16, 4, 8), 0x8f979b]);
      for (const x of [-0.1, L + 0.1]) D.push([tubo([[x, h, i * w], [x, h * 0.5, i * w], [x, 0.5, i * w], [x + Math.sign(x) * 0.35, 0.12, i * w]], () => 0.075, 14, 8), 0x8f979b]);
    }
    for (const z of [0, W]) D.push([rb(L + 0.3, 1.1, 0.34, 0.05), 0xaaa79d, [L / 2, 0.5, z]]);
    for (let i = 0; i < n; i++) for (const x of [0, L]) {   // el portón de cada crujía, y los trozos de zócalo de al lado
      const s = x ? 1 : -1, m = Math.min(6.5, w * 0.6), z = (i + 0.5) * w, r = (w - m) / 2;
      for (const q of [-1, 1]) D.push([rb(0.34, 1.1, r, 0.05), 0xaaa79d, [x, 0.5, z + q * (m / 2 + r / 2)]], [new T.CylinderGeometry(0.12, 0.15, 1.1, 12), 0xd9ab28, [x + s * 0.7, 0.55, z + q * (m / 2 + 0.2)]]);
      for (const q of [-1, 1]) {
        D.push([rb(0.1, 5.4, m / 2 - 0.03, 0.03), 0x5d7480, [x + s * 0.12, 2.75, z + q * m / 4]]);
        for (let k = 0; k < 6; k++) D.push([tubo([[x + s * 0.19, 0.3, z + q * (0.3 + k * (m / 2 - 0.6) / 5)], [x + s * 0.19, 2.7, z + q * (0.3 + k * (m / 2 - 0.6) / 5)], [x + s * 0.19, 5.2, z + q * (0.3 + k * (m / 2 - 0.6) / 5)]], () => 0.035, 2, 6), 0x52676f]);
        D.push([tubo([[x + s * 0.2, 1, z + q * 0.18], [x + s * 0.3, 1.2, z + q * 0.18], [x + s * 0.2, 1.4, z + q * 0.18]], () => 0.02, 8, 6), 0x20262a]);
      }
      D.push([rb(0.3, 0.26, m + 1.2, 0.06), 0x39444a, [x + s * 0.18, 5.62, z]], [tubo([[x, 6.6, z], [x + s * 0.7, 6.75, z], [x + s * 0.95, 6.45, z]], () => 0.04, 12, 7), 0x3a4146],
        [new T.SphereGeometry(0.24, 14, 8, 0, TAU, 0, PI / 2), 0x3a4146, [x + s * 0.95, 6.36, z]], [new T.SphereGeometry(0.13, 12, 8), 0xfff0c0, [x + s * 0.95, 6.36, z]]);
    }
    if (!NM) for (let i = 0; i < n; i++) for (let x = 6; x < L - 4; x += 9) D.push([new T.CylinderGeometry(0.42, 0.42, 0.7, 14), 0x9aa3a6, [x, h + sube + 0.3, (i + 0.5) * w]], [new T.SphereGeometry(0.56, 14, 7, 0, TAU, 0, PI / 2), 0xb4bcbe, [x, h + sube + 0.62, (i + 0.5) * w], [0, 0, 0], [1, 0.6, 1]]);   // los aireadores
    pon(mergeParts(D), mVC);
    g.add(o);
    o.updateMatrixWorld(true);
    vuelta(E);
  }
  NAVES.forEach(nave);
  vuelta(OFI);
  vuelta(TALLER);

  // =====================================================================================
  //  EL ACERO del terminal: bobinas y perfiles, como los guardan de verdad, al aire
  // =====================================================================================
  {
    const { GEO, MON, VC } = CARPAS, S = { bobina: [], perfil: [] }, O = new T.Object3D();
    for (const [k, a, b] of [['bobina', 424, 128], ['perfil', 424, 150], ['bobina', 442, 128], ['bobina', 442, 150], ['perfil', 460, 128], ['bobina', 460, 150], ['perfil', 442, 106], ['bobina', 424, 106]]) {
      for (const [x, y, z] of MON[k]()) S[k].push([...P(a + x, b + z), Y + y]);
      for (const x of [-4, 0, 4]) for (const z of [-3, 1.5]) OBST.push([...P(a + x, b + z), 2.6]);
    }
    for (const k in S) {
      const m = new T.InstancedMesh(GEO[k], VC, S[k].length);
      S[k].forEach(([x, z, y], i) => {
        O.position.set(x, y, z);
        O.rotation.y = -RUMBO;
        O.updateMatrix();
        m.setMatrixAt(i, O.matrix);
      });
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    }
  }

  // =====================================================================================
  //  LAS FAROLAS de la carretera, de brazo curvo, y el bordillo de las rotondas
  // =====================================================================================
  {
    const F = [], poste = mergeParts([[tubo([[0, 0, 0], [0, 4, 0], [0, 8, 0], [0.35, 9.5, 0], [1.4, 10.2, 0], [2.6, 10.3, 0]], u => 0.11 - 0.055 * u, 26, 10), 0x8d9699], [new T.CylinderGeometry(0.17, 0.21, 0.7, 14), 0x7d8689, [0, 0.35, 0]],
      [new T.SphereGeometry(0.3, 16, 8), 0x5e676b, [2.75, 10.28, 0], [0, 0, 0], [1.5, 0.35, 0.7]], [new T.SphereGeometry(0.24, 14, 6), 0xfff4d2, [2.78, 10.22, 0], [0, 0, 0], [1.3, 0.3, 0.7]]]);
    const linea = [[1645, 700], [1650, 728], [1664, 762], [1681, 802], [1700, 836], [1728, 862], [1768, 885], [1810, 902], [1852, 918]];
    linea.forEach(([x, z], i) => {   // por el lado de tierra, con el brazo hacia la calzada
      const [a, b] = [linea[Math.max(0, i - 1)], linea[Math.min(linea.length - 1, i + 1)]];
      F.push([x, z, Math.atan2(b[1] - a[1], b[0] - a[0]) - PI / 2]);
    });
    for (let a = 230; a < 500; a += 32) F.push([...P(a, 215.5), RUMBO - PI / 2]);
    for (let x = 1575; x < 1770; x += 32) F.push([x, 989.5, PI / 2]);
    const m = new T.InstancedMesh(poste, mVC, F.length), O = new T.Object3D();
    F.forEach(([x, z, h], i) => {
      O.position.set(x, Y, z);
      O.rotation.y = -h;
      O.updateMatrix();
      m.setMatrixAt(i, O.matrix);
      OBST.push([x, z, 0.25]);
    });
    m.castShadow = true;
    m.frustumCulled = false;
    g.add(m);
    const B = [];
    for (const [x, z, r] of [[1602, 676, 12.5], [2065, 1070, 15.5], [...AH, 24.5], [1496.5, 674, 14.5], [1501, 934, 27.5]]) B.push([new T.TorusGeometry(r, 0.2, 8, Q(72, 40)), 0xc9c5ba, [x, Y + 0.02, z], [PI / 2, 0, 0], [1, 1, 0.9]]);
    const k = new T.Mesh(mergeParts(B), mVC);
    k.receiveShadow = true;
    g.add(k);
  }

  // =====================================================================================
  //  EL ALTO HORNO Nº 2, en su rotonda: la cuba de chapa con sus zunchos, la corona del viento, las plataformas con barandilla, la torre, los tubos
  //  de gas que bajan al botellón y el puente inclinado por el que subía la carga
  // =====================================================================================
  {
    const o = new T.Group(), M = [], OX = 0x7a4a36, OS = 0x4a3a33, GR = 0x5c5650, torno = L => new T.LatheGeometry(L.map(p => new T.Vector2(...p)), Q(40, 24));
    o.position.set(AH[0], Y, AH[1]);
    o.rotation.y = 0.5;
    M.push([torno([[0, 0], [7.5, 0], [7.5, 1.2], [6.9, 1.35], [5, 1.4], [5, 5], [4.6, 5.3], [4.7, 6], [5.9, 10], [6.05, 12.5], [5.8, 16], [4.2, 32], [4, 34], [3.4, 35.4], [2.6, 36.6], [2.6, 38.4], [3.3, 40.4], [3.3, 41], [0, 41]]), OX]);
    for (const [y, r] of [[2.4, 5.1], [3.8, 5.1], [10, 6], [12.5, 6.16], [16, 5.92], [20, 5.42], [24, 4.92], [28, 4.42], [32, 4.32], [36.6, 2.75], [40.6, 3.4]]) M.push([new T.TorusGeometry(r, 0.16, 8, Q(44, 26)), OS, [0, y, 0], [PI / 2, 0, 0], [1, 1, 1.5]]);
    M.push([new T.TorusGeometry(7.6, 0.75, Q(16, 10), Q(56, 32)), GR, [0, 7.4, 0], [PI / 2, 0, 0]]);
    for (let i = 0; i < 12; i++) {   // las toberas: de la corona a la cuba
      const a = i / 12 * TAU, c = Math.cos(a), s = Math.sin(a);
      M.push([tubo([[c * 7.6, 7, s * 7.6], [c * 7.5, 5.9, s * 7.5], [c * 6.7, 4.7, s * 6.7], [c * 4.9, 4.4, s * 4.9]], u => 0.3 - 0.1 * u, 12, 9), GR]);
      if (i % 2) M.push([torno([[0.62, 0], [0.5, 0.3], [0.42, 0.6], [0.42, 9.4], [0.55, 9.7], [0.75, 10]]), OS, [Math.cos(a + 0.26) * 6.5, 1, Math.sin(a + 0.26) * 6.5]]);
    }
    const plat = (y, r0, r1) => {   // una plataforma redonda, con su barandilla
      M.push([torno([[r0, y], [r1, y], [r1 + 0.06, y - 0.05], [r1, y - 0.3], [r0, y - 0.3]]), OS]);
      for (const k of [0.55, 1.1]) M.push([new T.TorusGeometry(r1 - 0.08, 0.035, 6, Q(48, 28)), 0xb98a2c, [0, y + k, 0], [PI / 2, 0, 0]]);
      const n = Q(26, 14);
      for (let i = 0; i < n; i++) M.push(bar([Math.cos(i / n * TAU) * (r1 - 0.08), y, Math.sin(i / n * TAU) * (r1 - 0.08)], [Math.cos(i / n * TAU) * (r1 - 0.08), y + 1.1, Math.sin(i / n * TAU) * (r1 - 0.08)], 0.03, 0xb98a2c, 5));
    };
    plat(12.6, 6, 9.4);
    plat(20.4, 5.3, 8.6);
    plat(28.4, 4.3, 8);
    plat(36.6, 2.6, 8.4);
    plat(45, 0.5, 5.4);
    const T4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]], en = (i, y) => [T4[i % 4][0] * lerp(9, 6.2, y / 50), y, T4[i % 4][1] * lerp(9, 6.2, y / 50)];
    for (let i = 0; i < 4; i++) {   // la torre: cuatro patas, travesaños y aspas
      M.push(bar(en(i, 0), en(i, 50), 0.38, OS, 10), [torno([[1.1, 0], [1.1, 0.5], [0.8, 0.9], [0, 0.9]]), 0xa8a397, [en(i, 0)[0], 0, en(i, 0)[2]]]);
      for (let k = 0; k < 6; k++) {
        const a = k ? k * 8.2 + 0.8 : 1, b = (k + 1) * 8.2 + 0.8;
        M.push(bar(en(i, b), en(i + 1, b), 0.22, OS, 8));
        if (k > 0) M.push(bar(en(i, a), en(i + 1, b), 0.13, OX, 7), bar(en(i + 1, a), en(i, b), 0.13, OX, 7));
      }
    }
    // la campana, y los cuatro tubos de gas que suben, se juntan y bajan al botellón
    M.push([torno([[0, 47.6], [0.8, 47.4], [2.6, 45.4], [2.7, 43], [1.5, 41.4], [1.5, 41]]), GR]);
    for (let i = 0; i < 4; i++) {
      const c = T4[i][0], s = T4[i][1];
      M.push([tubo([[c * 2, 36, s * 2], [c * 3, 40, s * 3], [c * 3.2, 47, s * 3.2], [c * 2.6, 52, s * 2.6], [c * 0.9, 55.5, s * 0.9], [0, 56.5, 0]], () => 0.75, Q(26, 16), 12), OX]);
    }
    M.push([tubo([[0, 56.2, 0], [2.5, 57.8, 1], [7, 56, 3], [15, 40, 6.5], [19.5, 29, 8.6], [21, 23.5, 9.2]], () => 1.05, Q(40, 24), 16), OX], [torno([[0, 57.8], [0.7, 57.6], [0.95, 56.8], [0.95, 55]]), GR]);
    M.push([torno([[0.5, 5], [0.6, 6], [3.6, 10], [3.7, 10.4], [3.7, 19.6], [3.5, 20.4], [1.2, 23.6], [1.1, 24.4]]), OX, [21, 0, 9.2]]);
    for (const y of [10.4, 15, 19.6]) M.push([new T.TorusGeometry(3.75, 0.13, 8, Q(36, 22)), OS, [21, y, 9.2], [PI / 2, 0, 0]]);
    for (const [c, s] of T4) M.push(bar([21 + c * 3, 0, 9.2 + s * 3], [21 + c * 2.6, 11, 9.2 + s * 2.6], 0.26, OS, 9));
    // el puente de la carga: dos vigas de celosía, con la vagoneta arriba
    const p = (u, z, y) => [lerp(-27, -2.2, u), lerp(1, 46, u) + y, z];
    for (const z of [-1.7, 1.7]) {
      M.push(bar(p(0, z, 0), p(1, z, 0), 0.2, OS, 8), bar(p(0.03, z, 3), p(1, z, 3), 0.16, OS, 8));
      for (let i = 0; i < 16; i++) M.push(bar(p(i / 16, z, 0), p((i + 1) / 16, z, i ? 3 : 1.6), 0.08, OX, 6), bar(p((i + 1) / 16, z, 0), p((i + 1) / 16, z, 3), 0.08, OX, 6));
    }
    for (let i = 1; i < 16; i++) M.push(bar(p(i / 16, -1.7, 0), p(i / 16, 1.7, 0), 0.09, OS, 6), bar(p(i / 16, -1.7, 3), p(i / 16, 1.7, 3), 0.07, OS, 6));
    M.push([rb(2.6, 1.9, 2.4, 0.3), GR, p(0.86, 0, 1.4), [0, 0, 1.066]]);
    for (const z of [-3, 3]) M.push(bar([-15.5, 0, z], p(0.46, z > 0 ? 1.7 : -1.7, 0), 0.28, OS, 9));
    // la escalera que sube en zigzag
    for (let k = 0; k < 5; k++) {
      const a = 0.4 + k * 8.2, b = a + 8.2, s = k % 2 ? 1 : -1;
      for (const z of [9.6, 10.5]) M.push(bar([-s * 4.5, a, z], [s * 4.5, b, z], 0.07, 0xb98a2c, 6), bar([-s * 4.5, a + 1, z], [s * 4.5, b + 1, z], 0.03, 0xb98a2c, 5));
      if (!NM) for (let i = 1; i < 24; i++) M.push([rb(0.28, 0.05, 0.9, 0.01), OS, [lerp(-s * 4.5, s * 4.5, i / 24), lerp(a, b, i / 24), 10.05]]);
    }
    const m = new T.Mesh(mergeParts(M), HORNOM.sucio(MAT(0xffffff, 0.8, 0.25, { vertexColors: true, side: T.DoubleSide }), 0.06, 'monumento'));
    m.castShadow = m.receiveShadow = true;
    o.add(m);
    g.add(o);
    o.updateMatrixWorld(true);
    const choca = (x, z, r) => {
      const v = o.localToWorld(V3(x, 0, z));
      OBST.push([v.x, v.z, r]);
    };
    choca(0, 0, 4.9);
    for (let i = 0; i < 12; i++) choca(Math.cos(i / 12 * TAU) * 6, Math.sin(i / 12 * TAU) * 6, 1.6);
    for (const [c, s] of T4) {
      choca(c * 9, s * 9, 1.1);
      choca(21 + c * 3, 9.2 + s * 3, 0.5);
    }
    for (const z of [-3, 3]) choca(-15.5, z, 0.5);
    choca(-27, -1.7, 0.6);
    choca(-27, 1.7, 0.6);
  }

  // en el mapa grande: la foto, en su sitio
  let lam = null;
  function mapa(k, xy, m) {
    const im = foto.image;
    if (!im || !im.width) return;
    if (!lam) {   // sin el mar
      lam = document.createElement('canvas');
      lam.width = im.width;
      lam.height = im.height;
      const c = lam.getContext('2d'), e = im.width / (FOTO[2] - FOTO[0]);
      c.beginPath();
      [[1440, 633], [1678.5, 634], [2268, 838], [2345, 633], [2360, 633], [2360, 1120], [1440, 1120]].forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo']((x - FOTO[0]) * e, (z - FOTO[1]) * e));
      c.clip();
      c.drawImage(im, 0, 0);
    }
    const s = (FOTO[2] - FOTO[0]) / lam.width / m, [u, v] = xy(FOTO[0], FOTO[1]);
    k.save();
    k.transform(0, s, -s, 0, u, v);
    k.drawImage(lam, 0, 0);
    k.restore();
  }
  const tick = () => { g.visible = camera.position.x > 900 && camera.position.z > -500; };
  return { g, mapa, tick, muro, vuelta };
})();
window.__MNU = MUNUEVO;
