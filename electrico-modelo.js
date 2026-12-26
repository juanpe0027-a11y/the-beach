'use strict';
// =====================================================================================
//  EL COCHE ELÉCTRICO: un cinco puertas alto, blanco nacarado, con los pasos de rueda y los bajos negros y llantas grandes de radios
//  cruzados en negro y plata. Sin marcas. También sus cargadores. Las chapas son superficies curvas calculadas a partir de su perfil.
//  Ejes: +X = hacia delante, +Z = su derecha, y = 0 en el suelo. Quién lo lleva y la batería, en electrico.js
// =====================================================================================
const ELEMOD = (() => {
  const { rb, bar, cil, mB, mS, MZ, MX } = COCHES, BLA = 0xeaf0f6, NEG = 0x14161a, OSC = 0x24272c, PLATA = 0xd2d6da, JUN = 0x4c545c;
  const XF = 2.3, XR = -2.31, HW = 0.93, EJ = [1.42, -1.44], RU = 0.375, ARC = 0.43, CO = 1.86, NN = 4.4;
  const curva = P => x => {
    let i = 0;
    while (i < P.length - 2 && x > P[i + 1][0]) i++;
    const [x0, y0] = P[i], [x1, y1] = P[i + 1], k = clamp((x - x0) / (x1 - x0), 0, 1), d = x1 - x0;
    const m = j => { const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); };
    const k2 = k * k, k3 = k2 * k;
    return y0 * (2 * k3 - 3 * k2 + 1) + m(i) * d * (k3 - 2 * k2 + k) + y1 * (3 * k2 - 2 * k3) + m(i + 1) * d * (k3 - k2);
  };
  const alto = curva([[XR, 1.0], [-2.05, 1.055], [-1.5, 1.075], [-0.8, 1.05], [0, 1.02], [0.8, 0.995], [1.3, 0.955], [1.8, 0.875], [2.1, 0.79], [XF, 0.7]]);   // la línea del hombro
  const ancho = x => HW * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x / (x > 0 ? XF : XR)), NN * 1.5)), 1 / NN);
  const largo = (z, f) => (f ? XF : XR) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(z / HW), NN)), 1 / (NN * 1.5));
  // el contorno en planta, del centro del morro al centro de la cola por su derecha
  const PL = [];
  for (let i = 0; i <= 26; i++) { const z = ancho(CO) * i / 26; PL.push([largo(z, true), z]); }
  for (let x = CO - 0.03; x > -CO; x -= 0.03) PL.push([x, ancho(x)]);
  for (let i = 26; i >= 0; i--) { const z = ancho(-CO) * i / 26; PL.push([largo(z, false), z]); }
  const LL = [0];
  for (let i = 1; i < PL.length; i++) LL.push(LL[i - 1] + Math.hypot(PL[i][0] - PL[i - 1][0], PL[i][1] - PL[i - 1][1]));
  const TOT = LL[LL.length - 1];
  const en = s => {
    let a = 0, b = LL.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (LL[m] <= s) a = m; else b = m; }
    const k = clamp((s - LL[a]) / (LL[b] - LL[a] || 1), 0, 1);
    return [lerp(PL[a][0], PL[b][0], k), lerp(PL[a][1], PL[b][1], k)];
  };
  const busca = (a, b, f) => { for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (f(en(m))) a = m; else b = m; } return a; };
  const S1 = LL[26], S2 = LL[PL.length - 27], sX = x => busca(S1, S2, q => q[0] > x), sD = z => busca(0, S1, q => q[1] < z), sT = z => busca(S2, TOT, q => q[1] > z);
  const BAJ = 0.2, bajo = x => {
    let y = BAJ + 0.06 * smooth(-1.9, -2.3, x) + 0.03 * smooth(1.9, 2.3, x);
    for (const e of EJ) { const d = Math.abs(x - e); if (d < ARC) y = Math.max(y, RU + Math.sqrt(ARC * ARC - d * d)); }
    return y;
  };
  // un punto de la chapa: s = recorrido por el contorno, y = altura, o = cuánto sobresale
  const chapa = (s, y, o = 0) => {
    const [x, z] = en(s), a = en(Math.max(0, s - 0.03)), b = en(Math.min(TOT, s + 0.03));
    let nx = b[1] - a[1], nz = -(b[0] - a[0]);
    const l = Math.hypot(nx, nz) || 1;
    nx /= l;
    nz /= l;
    if (s < 0.001) [nx, nz] = [1, 0];
    if (s > TOT - 0.001) [nx, nz] = [-1, 0];
    const h = alto(x), e = smooth(1.7, 2.1, Math.abs(x)), k = (y - 0.62) / Math.max(0.1, h - 0.62), lat = 1 - e;
    let q = y > 0.62 ? -0.06 * k * k * (1 + e * 0.9) : -0.035 * ((0.62 - y) / 0.42) ** 2 * (1 + e);
    for (const w of EJ) q += 0.022 * Math.exp(-(((Math.hypot(x - w, y - RU) - ARC - 0.06) / 0.11) ** 2));   // las aletas, más anchas
    const u = clamp((x + 0.95) / 1.9, 0, 1);   // el pliegue de las puertas: se mete por abajo y sube hacia atrás
    q -= 0.034 * lat * Math.sin(Math.PI * u) * Math.exp(-(((y - lerp(0.62, 0.5, u)) / 0.12) ** 2));
    q += 0.012 * lat * Math.exp(-(((y - 0.86) / 0.07) ** 2));
    if (x < 0) q -= 0.05 * e * smooth(0.55, 0.8, y);   // el portón, por dentro del paragolpes
    return V3(x + nx * (q + o), y, z + nz * (q + o));
  };
  const malla = (nu, nv, f, lado = 1) => {   // superficie f(u, v) → punto, con sus normales; lado = -1 la refleja al otro costado
    const p = [], ix = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = f(i / nu, j / nv); p.push(q.x, q.y, q.z * lado); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const k = i * (nv + 1) + j; ix.push(k, k + nv + 1, k + 1, k + 1, k + nv + 1, k + nv + 2); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    let s = 0;
    const n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 21) s += p[i] * 0.3 * n[i] + (p[i + 1] - 0.62) * n[i + 1] + p[i + 2] * n[i + 2];
    if (s < 0) {   // que miren siempre hacia fuera
      for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
      g.setIndex(ix);
      g.computeVertexNormals();
    }
    return g;
  };
  const num = (f, u) => (typeof f === 'function' ? f(u) : f);
  const parche = (sa, sb, n, ya, yb, m, lado, o = 0.006) => malla(n, m, (u, v) => { const s = lerp(sa, sb, u); return chapa(s, lerp(num(ya, u), num(yb, u), v), o); }, lado);

  // ---- la rueda: radios que se abren y se cruzan, negros con la cara pulida
  function rueda() {
    const R_ = [], w = 0.235, q = RU * 0.79;
    const torno = P => { const g = new T.LatheGeometry(P.map(p => new T.Vector2(...p)), 40); g.rotateX(Math.PI / 2); return g; };
    R_.push([torno([[q, -w / 2], [RU * 0.95, -w / 2], [RU, -w * 0.38], [RU, w * 0.38], [RU * 0.95, w / 2], [q, w / 2]]), 0x141517], [torno([[q, -w * 0.49], [q * 0.94, -w * 0.3], [q * 0.94, w * 0.3], [q, w * 0.49]]), 0x1a1c1f]);
    R_.push([cil(q * 0.95, 0.03, 30), 0x0c0d0f, [0, 0, 0], MZ], [cil(0.175, 0.09, 28), 0x5d6266, [0, 0, 0], MZ]);
    for (const s of [-1, 1]) {
      const z = s * w * 0.4;
      const radio = (r0, a0, r1, a1, an) => {
        const A = [Math.cos(a0) * r0, Math.sin(a0) * r0], B = [Math.cos(a1) * r1, Math.sin(a1) * r1], l = Math.hypot(B[0] - A[0], B[1] - A[1]), g = Math.atan2(B[1] - A[1], B[0] - A[0]);
        const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
        R_.push([new T.BoxGeometry(l, an + 0.009, 0.034), 0x17191c, [...M, z - s * 0.012], [0, 0, g]], [new T.BoxGeometry(l, an, 0.006), PLATA, [...M, z + s * 0.007], [0, 0, g]]);
      };
      R_.push([new T.TorusGeometry(q * 0.985, 0.007, 8, 44), PLATA, [0, 0, s * w * 0.48]], [cil(0.05, 0.05, 20), 0x1a1c1f, [0, 0, z - s * 0.01], MZ], [cil(0.03, 0.012, 18), PLATA, [0, 0, z + s * 0.018], MZ]);
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * TAU;
        radio(0.035, a, 0.155, a, 0.019);
        for (const d of [-1, 1]) radio(0.15, a, q * 0.98, a + d * 0.27, 0.0135);
      }
    }
    return mergeParts(R_);
  }
  const HE = {};
  function modelo() {
    if (HE.P) return HE;
    const P = [], N = [], S = [], G = [], K_ = [];   // blanco, negro mate, brillos, cristal claro y cristal oscuro
    const FAL = x => 0.36 + 0.035 * smooth(-0.55, -0.95, x) + 0.02 * smooth(0.6, 0.95, x);   // hasta dónde llega el negro de los bajos
    // ---- el casco: costado, morro y cola, y la tapa por arriba
    for (const l of [-1, 1]) {
      P.push([malla(230, 24, (u, v) => { const s = TOT * u, x = en(s)[0], y0 = Math.max(bajo(x), 0.24); return chapa(s, lerp(y0, alto(x), v)); }, l), BLA]);
      // los pasos de rueda y los bajos, negros
      for (const e of EJ) {
        N.push([malla(44, 3, (u, v) => {
          const a = lerp(-0.42, Math.PI + 0.42, u), r = lerp(ARC - 0.03, ARC + 0.07, v), x = e + Math.cos(a) * r, y = Math.max(0.205, RU + Math.sin(a) * r);
          return chapa(sX(clamp(x, -2.2, 2.2)), y, 0.014 * Math.sin(Math.PI * clamp(v * 0.75 + 0.2, 0, 1)) + 0.004);
        }, l), NEG], [new T.CylinderGeometry(ARC, ARC, 0.4, 30, 1, false), 0x0a0b0c, [e, RU + 0.01, l * 0.62], MZ]);
      }
      N.push([parche(sX(EJ[0] - ARC - 0.04), sX(EJ[1] + ARC + 0.04), 50, 0.2, u => FAL(lerp(EJ[0] - ARC, EJ[1] + ARC, u)), 6, l, 0.011), NEG]);
      N.push([parche(0, sX(EJ[0] + ARC + 0.05), 40, 0.22, u => 0.37 - 0.05 * smooth(0.55, 0.9, u), 5, l, 0.009), NEG], [parche(sX(EJ[1] - ARC - 0.05), TOT, 40, 0.25, u => 0.44 + 0.05 * smooth(0.3, 0.7, u), 5, l, 0.012), NEG]);
      S.push([parche(0, sD(0.62), 16, 0.235, 0.255, 1, l, 0.022), 0xaab0b5]);   // la boca de abajo, con su filo
      N.push([parche(0, sD(0.4), 12, 0.42, 0.6, 3, l, 0.012), 0x1b1d21]);   // el hueco de la placa
      // rendijas de las puertas, del capó y del portón
      const ren = (x0, y0, y1, fn) => malla(1, 14, (u, v) => { const y = lerp(y0, y1, v); return chapa(sX(x0 + (fn ? fn(y) : 0)) + (u - 0.5) * 0.008, y, 0.0025); }, l);
      N.push([ren(0.93, 0.4, 0.985, y => -0.05 * smooth(0.6, 0.4, y)), JUN], [ren(-0.13, 0.38, 1.02), JUN], [ren(-1.02, 0.62, 1.05, y => 0.1 * smooth(0.85, 0.62, y)), JUN]);
      N.push([parche(sX(0.9), sX(-0.85), 40, 0.4, 0.407, 1, l, 0.004), JUN]);
      N.push([malla(26, 1, (u, v) => { const x = lerp(1.3, 1.98, u); return chapa(sX(x), alto(x) - 0.052 + v * 0.007, 0.003); }, l), JUN]);
      for (const x of [0.13, -0.88]) N.push([parche(sX(x + 0.105), sX(x - 0.105), 6, 0.875, 0.918, 2, l, 0.0025), 0xb4bcc4], [parche(sX(x + 0.099), sX(x - 0.099), 6, 0.88, 0.913, 2, l, 0.005), BLA]);   // tiradores enrasados
      // el espejo, negro
      N.push([new T.SphereGeometry(0.1, 18, 12), NEG, [0.72, 1.115, l * 1.03], [0, l * 0.12, 0], [0.8, 0.7, 1.15]], [rb(0.09, 0.035, 0.16, 0.012), NEG, [0.76, 1.05, l * 0.93]]);
      S.push([cil(0.062, 0.006, 18), 0x9fb2bd, [0.642, 1.115, l * 1.03], MX, [0.9, 1, 1.35]]);
      // faros: el rasgado de arriba y la luz grande del paragolpes, con su esquina recortada
      const a = sD(0.5), b = sX(1.78);
      N.push([parche(a, b, 22, u => lerp(0.655, 0.795, u ** 1.15), u => lerp(0.715, 0.862, u ** 0.95), 4, l, 0.007), 0x101215]);
      S.push([parche(lerp(a, b, 0.04), lerp(a, b, 0.96), 20, u => lerp(0.703, 0.846, u ** 0.95), u => lerp(0.712, 0.856, u ** 0.95), 1, l, 0.013), 0xf7fbff]);
      for (const u of [0.2, 0.42, 0.62]) { const s0 = lerp(a, b, u), y = lerp(0.688, 0.815, u); S.push([parche(s0 - 0.03, s0 + 0.03, 3, y - 0.017, y + 0.012, 2, l, 0.012), 0xc9d6e2]); }
      const c0 = sD(0.66), c1 = sX(1.96);
      N.push([parche(c0 - 0.012, c1 + 0.012, 12, u => 0.4 + 0.1 * smooth(0.75, 1, u), u => 0.565 + 0.055 * smooth(0.55, 1, u), 5, l, 0.007), 0x15181c]);
      S.push([parche(c0, lerp(c0, c1, 0.8), 10, 0.447, 0.545, 3, l, 0.014), 0xb9c3cc], [parche(c0, lerp(c0, c1, 0.8), 10, 0.549, 0.557, 1, l, 0.015), 0xf7fbff]);
      // pilotos: una tira roja de lado a lado, que dobla la esquina
      N.push([parche(sX(-1.98), TOT, 30, 0.862, 0.945, 4, l, 0.008), 0x16080a]);
      S.push([parche(sX(-2.0), TOT, 30, 0.912, 0.932, 1, l, 0.014), 0xff2a22], [parche(sX(-2.0), sT(0.5), 14, 0.874, 0.904, 2, l, 0.013), 0xa3141a]);
      S.push([parche(sT(0.62), sT(0.42), 5, 0.36, 0.385, 1, l, 0.018), 0xa3141a]);
      // la tapa del cargador, en la aleta de atrás
      if (l < 0) N.push([parche(sX(-1.62), sX(-1.78), 5, 0.9, 1.0, 3, l, 0.003), 0xaeb7bf], [parche(sX(-1.626), sX(-1.774), 5, 0.905, 0.995, 3, l, 0.005), BLA]);
    }
    const media = x => { const s = Math.abs(x) > CO ? (x > 0 ? busca(0, S1, q => q[0] > Math.abs(x)) : busca(S2, TOT, q => q[0] > x)) : sX(x); return Math.max(0.001, Math.abs(chapa(s, alto(x)).z)); };
    // el capó, abombado y con sus dos nervios
    P.push([malla(34, 26, (u, v) => {
      const x = lerp(0.84, 2.225, u), k = v * 2 - 1, w = media(x), f = smooth(2.225, 1.7, x);
      return V3(x + 0.05 * (1 - k * k) * (1 - f), alto(x) - 0.004 + (0.03 + 0.055 * f) * (1 - k * k) + 0.014 * f * Math.exp(-(((Math.abs(k) - 0.62) / 0.12) ** 2)), w * k);
    }), BLA]);
    P.push([malla(16, 4, (u, v) => {   // el canto del morro, entre el capó y la chapa
      const k = u * 2 - 1, q = chapa(sD(Math.abs(k) * 0.72), alto(en(sD(Math.abs(k) * 0.72))[0])), w = media(2.225);
      return V3(lerp(q.x, 2.225 + 0.05 * (1 - k * k), v), lerp(q.y, alto(2.225) + 0.03 * (1 - k * k), v), lerp(q.z * Math.sign(k || 1), w * k, v));
    }), BLA]);
    P.push([malla(10, 16, (u, v) => { const x = lerp(-2.0, -2.3, u), k = v * 2 - 1; return V3(x, alto(x) + 0.012 * (1 - k * k), media(x) * k); }), BLA]);
    // ---- la cabina: perfil del techo, y cuánto se mete hacia dentro por arriba
    const Y0 = 1.0, YT = 1.575, LUZ = [[1.12, 0.985], [0.84, 1.15], [0.52, 1.335], [0.22, 1.475], [-0.12, 1.552], [-0.55, 1.578], [-1.0, 1.562], [-1.45, 1.508], [-1.8, 1.435], [-1.98, 1.3], [-2.12, 1.14], [-2.2, 1.02]];
    const CR = new T.CatmullRomCurve3(LUZ.map(p => V3(p[0], p[1], 0)), false, 'centripetal'), wz = y => lerp(0.865, 0.61, Math.pow(clamp((y - Y0) / (YT - Y0), 0, 1), 1.25));
    const wx = x => 1 - 0.16 * smooth(-1.1, -2.2, x) - 0.03 * smooth(0.5, 1.1, x);   // y se estrecha hacia atrás
    const arriba = (ta, tb, n, va, vb, m, o = 0) => malla(n, m, (u, v) => {
      const q = CR.getPoint(lerp(ta, tb, u)), k = lerp(va, vb, v), pl = q.x > 0 ? 0.13 : -0.05;
      return V3(q.x + pl * (1 - k * k) * smooth(1.55, 1.1, q.y), q.y + 0.034 * (1 - k * k) + o, wz(q.y) * wx(q.x) * k);
    });
    const T1 = 0.335, T2 = 0.735;
    P.push([arriba(T1, T2, 30, -1, 1, 20), BLA]);
    for (const v of [[-1, -0.93], [0.93, 1]]) P.push([arriba(0, T1, 14, ...v, 2), BLA], [arriba(T2, 1, 14, ...v, 2), BLA]);
    N.push([arriba(0, 0.05, 2, -0.93, 0.93, 12), NEG], [arriba(0.95, 1, 2, -0.93, 0.93, 12), NEG], [arriba(T1 - 0.02, T1, 2, -0.93, 0.93, 12), NEG]);
    G.push([arriba(0.05, T1 - 0.02, 16, -0.93, 0.93, 14), 0xffffff]);
    K_.push([arriba(T2, 0.95, 16, -0.93, 0.93, 14), 0xffffff]);
    P.push([malla(20, 4, (u, v) => {   // el alerón
      const k = u * 2 - 1, q = CR.getPoint(T2), a = v * TAU / 2;
      return V3(q.x + 0.05 - 0.2 * Math.sin(a * 0.5) - 0.05 * (1 - k * k), q.y + 0.034 * (1 - k * k) + 0.012 * Math.sin(a) - 0.03 * v, wz(q.y) * wx(q.x) * k * 0.97);
    }), BLA]);
    // los costados de la cabina, con las ventanas recortadas en un solo dibujo negro
    const pega = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, wz(p.getY(i)) * wx(p.getX(i))); g.computeVertexNormals(); return g; };
    const espejo = (g, l) => {
      if (l > 0) return g;
      const q = g.clone(), p = q.attributes.position, I = q.index.array;
      for (let i = 0; i < p.count; i++) p.setZ(i, -p.getZ(i));
      for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]];
      q.computeVertexNormals();
      return q;
    };
    const trama = (dentro, x0, x1, nx, ny, abajo, arr) => {   // una malla fina entre dos líneas, para que siga la curva
      const g = new T.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5, x = lerp(x0, x1, u); p.setXYZ(i, x, lerp(abajo(x), Math.max(abajo(x), arr(x)), v), 0); }
      return pega(g);
    };
    const PT = CR.getPoints(160), techo = x => { for (let i = 1; i < PT.length; i++) if (PT[i].x <= x) { const a = PT[i - 1], b = PT[i]; return lerp(a.y, b.y, (a.x - x) / (a.x - b.x || 1)); } return PT[PT.length - 1].y; };
    const lat = trama(0, 1.12, -2.2, 90, 12, () => 0.96, techo);
    // el contorno de las ventanas: sube hacia atrás y acaba en punta
    const wa = curva([[-1.62, 1.33], [-1.45, 1.2], [-1.25, 1.1], [-0.9, 1.075], [0, 1.045], [1.0, 1.015]]), wb = curva([[-1.62, 1.345], [-1.4, 1.435], [-1.0, 1.492], [-0.5, 1.512], [-0.1, 1.487], [0.25, 1.4], [0.55, 1.255], [0.8, 1.115], [1.0, 1.02]]);
    const marco = trama(0, 1.0, -1.62, 60, 6, wa, wb), v1 = trama(0, 0.72, -0.1, 30, 6, x => wa(x) + 0.022, x => wb(x) - 0.026), v2 = trama(0, -0.2, -1.06, 26, 6, x => wa(x) + 0.022, x => wb(x) - 0.026), v3 = trama(0, -1.1, -1.55, 16, 5, x => wa(x) + 0.022, x => wb(x) - 0.026);
    for (const l of [-1, 1]) {
      P.push([espejo(lat, l), BLA]);
      N.push([espejo(marco, l), 0x0e1013, [0, 0, l * 0.006]]);
      K_.push([espejo(v1, l), 0xffffff, [0, 0, l * 0.011]], [espejo(v2, l), 0xffffff, [0, 0, l * 0.011]], [espejo(v3, l), 0xffffff, [0, 0, l * 0.011]]);
    }
    // ---- placas: la de atrás dice lo que es
    S.push([rb(0.012, 0.11, 0.5, 0.004), 0xf1f3f2, [XF + 0.012, 0.51, 0]], [rb(0.012, 0.11, 0.5, 0.004), 0xf1f3f2, [XR - 0.022, 0.69, 0]]);
    for (const [x, y] of [[XF + 0.019, 0.51], [XR - 0.029, 0.69]]) S.push([rb(0.004, 0.1, 0.045, 0.002), 0x1f4fb0, [x, y, 0.222]], [rb(0.004, 0.1, 0.045, 0.002), 0x2f9a4c, [x, y, -0.222]]);
    // ---- por debajo
    N.push([rb(4.1, 0.1, 1.5, 0.04), 0x0d0e10, [0, 0.24, 0]], [rb(1.9, 0.1, 1.72, 0.04), 0x0d0e10, [0, 0.25, 0]]);
    N.push([rb(0.02, 0.012, 1.0, 0.004), NEG, [1.0, 1.045, 0.05], [0, 0.1, 0.55]]);
    return Object.assign(HE, { P: mergeParts(P), N: mergeParts(N), S: mergeParts(S), G: mergeParts(G), K: mergeParts(K_), R: rueda() });
  }
  function haz() {
    const M = modelo(), g = new T.Group();
    const mP = new T.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.32, metalness: 0.06, clearcoat: 1, clearcoatRoughness: 0.08, side: T.DoubleSide });
    const mN = MAT(0xffffff, 0.5, 0.08, { vertexColors: true, side: T.DoubleSide }), mG = MAT(0x1a2328, 0.05, 0.25, { side: T.DoubleSide }), mK = MAT(0x07090b, 0.06, 0.2, { side: T.DoubleSide });
    const L = [[M.P, mP], [M.N, mN], [M.S, mS], [M.G, mG], [M.K, mK]].map(([q, m]) => new T.Mesh(q, m));
    for (const o of [L[0], L[1]]) o.castShadow = o.receiveShadow = true;
    g.add(...L);
    const wheels = [[EJ[0], -1], [EJ[0], 1], [EJ[1], -1], [EJ[1], 1]].map(([x, s]) => {
      const p = new T.Group(), m = new T.Mesh(M.R, mB);
      p.position.set(x, RU, s * (HW - 0.115));
      m.castShadow = true;
      p.add(m);
      g.add(p);
      return p;
    });
    scene.add(g);
    return { g, wheels, dress(st, spin) { wheels.forEach((w, i) => { w.rotation.y = i < 2 ? -st : 0; w.children[0].rotation.z = -spin; }); } };
  }

  // ---- el cargador: un poste blanco con su pantalla, el aro de luz, el enchufe colgado y un cartel. La cara mira a +X
  function poste(texto) {
    const g = new T.Group(), Q = [], pl = new T.Mesh(new T.PlaneGeometry(0.34, 0.5), new T.MeshBasicMaterial({ map: canvasTex(256, 376, (c, w, h) => {
      c.fillStyle = '#0c1a22';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#3ee08a';
      c.beginPath();
      for (const [x, y] of [[142, 40], [84, 158], [122, 158], [104, 250], [176, 118], [134, 118], [160, 40]]) c.lineTo(x, y);
      c.fill();
      c.fillStyle = '#fff';
      c.textAlign = 'center';
      c.font = '700 34px Arial';
      c.fillText('COCHE', w / 2, 298);
      c.fillText('ELÉCTRICO', w / 2, 338);
    }) }));
    Q.push([rb(0.5, 0.12, 0.62, 0.03), 0x8d9296, [0, 0.06, 0]], [rb(0.26, 1.62, 0.46, 0.05), 0xf2f5f7, [0, 0.9, 0]], [rb(0.27, 0.5, 0.47, 0.04), 0x1b8f63, [0, 0.42, 0]], [rb(0.3, 0.05, 0.5, 0.02), 0x2b3036, [0, 1.73, 0]]);
    Q.push([rb(0.1, 0.2, 0.1, 0.02), 0x202428, [0.02, 0.98, 0.27]], [new T.TorusGeometry(0.16, 0.017, 7, 26), 0x17191c, [0.02, 0.72, 0.265]], [new T.TorusGeometry(0.135, 0.017, 7, 26), 0x17191c, [0.02, 0.7, 0.29]]);
    const m = new T.Mesh(mergeParts(Q), MAT(0xffffff, 0.45, 0.1, { vertexColors: true })), luz = new T.Mesh(new T.TorusGeometry(0.075, 0.012, 8, 28), new T.MeshBasicMaterial({ color: 0x3ee08a }));
    m.castShadow = m.receiveShadow = true;
    pl.position.set(0.134, 1.36, 0);
    pl.rotation.y = Math.PI / 2;
    luz.position.set(0.134, 0.9, 0);
    luz.rotation.y = Math.PI / 2;
    g.add(m, pl, luz);
    return { g, luz };
  }
  const K = { n: 'ELÉCTRICO', art: 'EL', l: 2.31, w: 0.94, ax: 1.43, tk: 0.8, r: RU, seat: [-0.05, 0.02, -0.38], door: [0.1, 1.42], vm: [20, 4, 9.5], eng: 'elec', ac: 6.4, pl: 1, elec: true };
  return { haz, poste, K, HW, tapa: [-1.7, 0.95, -HW] };
})();
