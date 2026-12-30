'use strict';
// =====================================================================================
//  EL CUPÉ ROJO DE DERRAPES: dos puertas, las dos aletas de delante y la puerta derecha negras, de recambio, llantas de diez radios, jaula y dos
//  baquets. Sin marcas ni pegatinas. Las chapas son superficies curvas calculadas a partir de su perfil.
//  Ejes: +X = hacia delante, +Z = su derecha, y = 0 en el suelo.
// =====================================================================================
const CUPE = (() => {
  const { rb, bar, cil, mB, mS, MZ, MX } = COCHES, ROJO = 0x930f19, NEG = 0x15171a, GRIS = 0x2c2f33, PLATA = 0xc4c8cb;
  const XF = 2.2, XR = -2.24, HW = 0.875, EJ = [1.4, -1.32], RU = 0.325, ARC = 0.385, CO = 1.9, NN = 5.2;
  const curva = (P) => x => { let i = 0; while (i < P.length - 2 && x > P[i + 1][0]) i++; const [x0, y0] = P[i], [x1, y1] = P[i + 1], k = clamp((x - x0) / (x1 - x0), 0, 1), s = j => { const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)]; return (b[1] - a[1]) / (b[0] - a[0] || 1); }, h = x1 - x0, k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * y0 + (k3 - 2 * k2 + k) * h * s(i) + (3 * k2 - 2 * k3) * y1 + (k3 - k2) * h * s(i + 1); };
  const alto = curva([[XR, 0.93], [-1.9, 0.955], [-1.3, 0.95], [-0.4, 0.925], [0.6, 0.9], [1.2, 0.855], [1.8, 0.765], [2.08, 0.69], [XF, 0.64]]);   // la línea del hombro
  const ancho = x => HW * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x / (x > 0 ? XF : XR)), NN * 1.4)), 1 / NN), largo = (z, f) => (f ? XF : XR) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(z / HW), NN)), 1 / (NN * 1.4));
  // el contorno en planta, del centro del morro al centro de la cola por su derecha
  const PL = []; { for (let i = 0; i <= 26; i++) { const a = i / 26, z = ancho(CO) * a; PL.push([largo(z, true), z]); } for (let x = CO - 0.03; x > -CO; x -= 0.0275) PL.push([x, ancho(x)]); for (let i = 26; i >= 0; i--) { const z = ancho(-CO) * i / 26; PL.push([largo(z, false), z]); } }
  const LL = [0]; for (let i = 1; i < PL.length; i++) LL.push(LL[i - 1] + Math.hypot(PL[i][0] - PL[i - 1][0], PL[i][1] - PL[i - 1][1])); const TOT = LL[LL.length - 1];
  const en = s => { let a = 0, b = LL.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (LL[m] <= s) a = m; else b = m; } const k = clamp((s - LL[a]) / (LL[b] - LL[a] || 1), 0, 1); return [lerp(PL[a][0], PL[b][0], k), lerp(PL[a][1], PL[b][1], k)]; };
  const sX = x => { let i = 26; while (i < PL.length - 27 && PL[i][0] > x) i++; return LL[i]; }, sZ = (z, f) => { let i = 0; if (f) { while (PL[i][1] < z && i < 26) i++; } else { i = PL.length - 1; while (PL[i][1] < z && i > PL.length - 27) i--; } return LL[i]; };
  const bajo = x => { let y = 0.2 + 0.05 * smooth(-1.75, -2.2, x) - 0.02 * smooth(1.8, 2.1, x); for (const e of EJ) { const d = Math.abs(x - e); if (d < ARC) y = Math.max(y, RU + Math.sqrt(ARC * ARC - d * d)); } return y; };
  // un punto de la chapa: s = recorrido por el contorno, y = altura, o = cuánto sobresale
  const chapa = (s, y, o = 0) => {
    const [x, z] = en(s), a = en(Math.max(0, s - 0.02)), b = en(Math.min(TOT, s + 0.02)); let nx = -(b[1] - a[1]), nz = b[0] - a[0]; const l = Math.hypot(nx, nz) || 1; nx = -nx / l; nz = -nz / l; if (s < 0.001) { nx = 1; nz = 0; } if (s > TOT - 0.001) { nx = -1; nz = 0; }
    const e = smooth(1.75, 2.1, Math.abs(x)), h = alto(x), k = (y - 0.52) / Math.max(0.1, h - 0.52); let q = y > 0.52 ? -0.055 * k * k * (1 + e * 0.6) : -0.05 * ((0.52 - y) / 0.32) ** 2;
    for (const w of EJ) { const d = Math.hypot(x - w, y - RU); q += 0.028 * Math.exp(-(((d - ARC - 0.03) / 0.075) ** 2)); }   // las aletas, algo más anchas
    q += (x < 0 ? 0.042 * smooth(1.72, 1.95, -x) : 0.03 * e) * smooth(0.28, 0.34, y) * (1 - (x < 0 ? smooth(0.585, 0.635, y) : smooth(0.54, 0.6, y)));   // los paragolpes, marcados
    return V3(x + nx * (q + o), y, z + nz * (q + o));
  };
  const malla = (nu, nv, f, lado = 1, dentro) => {   // superficie f(u, v) → punto, con sus normales; lado = -1 la refleja al otro costado
    const p = [], n = [], ix = [], E = 1e-3, a = V3(), b = V3(); for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, q = f(u, v); a.copy(f(Math.min(1, u + E), v)).sub(f(Math.max(0, u - E), v)); b.copy(f(u, Math.min(1, v + E))).sub(f(u, Math.max(0, v - E))); a.cross(b).normalize(); p.push(q.x, q.y, q.z * lado); n.push(a.x, a.y, a.z * lado); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { if (dentro && !dentro((i + 0.5) / nu, (j + 0.5) / nv)) continue; const k = i * (nv + 1) + j, t = [k, k + nv + 1, k + 1, k + 1, k + nv + 1, k + nv + 2]; if (lado < 0) ix.push(t[0], t[2], t[1], t[3], t[5], t[4]); else ix.push(...t); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(ix);
    // que la normal mire siempre hacia fuera
    const c = V3(0, 0.55, 0); let s = 0; for (let i = 0; i < p.length; i += 3 * 7) s += (p[i] - c.x * 0) * 0.3 * n[i] + (p[i + 1] - c.y) * n[i + 1] + p[i + 2] * n[i + 2]; if (s < 0) { for (let i = 0; i < n.length; i++) g.attributes.normal.array[i] *= -1; const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const q = I[i]; I[i] = I[i + 1]; I[i + 1] = q; } } return g;
  };
  // el costado se parte en trozos: la puerta derecha y la aleta de delante son negras
  const PTA = y => -0.34 + 0.2 * smooth(0.55, 0.2, y) - 0.03 * smooth(0.6, 0.9, y), FAL = 0.27;   // borde de atrás de la puerta y por dónde acaba el faldón
  const tira = (sa, sb, n, ya, yb, m, lado, o = 0) => malla(n, m, (u, v) => { const s = lerp(sa, sb, u), x = en(s)[0], y0 = Math.max(bajo(x), ya ? ya(x) : 0), y1 = yb ? yb(x) : alto(x); return chapa(s, lerp(y0, Math.max(y0, y1), v), o); }, lado);
  const parche = (sa, sb, n, ya, yb, m, lado, o = 0.006) => malla(n, m, (u, v) => { const s = lerp(sa, sb, u); return chapa(s, lerp(typeof ya === 'function' ? ya(u) : ya, typeof yb === 'function' ? yb(u) : yb, v), o); }, lado);
  // la trasera: juntas de la tapa y del paragolpes, el borde levantado del maletero, el tirador, la placa y el escape
  const LET = { D: [[0, 0, 0, 1], [0, 1, 0.7, 0.8], [0.7, 0.8, 0.7, 0.2], [0.7, 0.2, 0, 0]], R: [[0, 0, 0, 1], [0, 1, 0.7, 0.95], [0.7, 0.95, 0.7, 0.55], [0.7, 0.55, 0, 0.5], [0.25, 0.5, 0.75, 0]], I: [[0.35, 0, 0.35, 1]], F: [[0, 0, 0, 1], [0, 1, 0.7, 1], [0, 0.52, 0.55, 0.52]], T: [[0.35, 0, 0.35, 1], [0, 1, 0.75, 1]], E: [[0, 0, 0, 1], [0, 1, 0.7, 1], [0, 0.52, 0.5, 0.52], [0, 0, 0.7, 0]], A: [[0, 0, 0.35, 1], [0.35, 1, 0.7, 0], [0.15, 0.4, 0.55, 0.4]], M: [[0, 0, 0.05, 1], [0.05, 1, 0.4, 0.45], [0.4, 0.45, 0.75, 1], [0.75, 1, 0.8, 0]], '!': [[0.2, 0.35, 0.35, 1], [0.15, 0, 0.17, 0.08]], ' ': [] };
  function trasera(P, N, S) {
    const zs = z => { let a = LL[PL.length - 28], b = TOT; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (en(m)[1] > z) a = m; else b = m; } return a; }, pt = (z, y, o) => { const q = chapa(zs(Math.abs(z)), y, o); return [q.x, y, z < 0 ? -q.z : q.z]; };
    const escribe = (L, txt, z, y, w, h, paso, r, col, o) => { if (limpio) return; for (const c of txt) { for (const [a, b, d, e] of LET[c]) L.push(bar(pt(z + a * w, y + b * h, o), pt(z + d * w, y + e * h, o), r, col, 5)); z += paso; } };
    for (const s of [-1, 1]) {
      const co = y => zs(lerp(0.475, 0.525, clamp((y - 0.675) / 0.195, 0, 1))), li = (ya, yb, o) => malla(1, 12, (u, v) => { const y = lerp(ya, yb, v); return chapa(co(y) + (u - 0.5) * 0.008, y, o); }, s);
      N.push([li(0.865, 0.94, 0.003), 0x16070a], [li(0.632, 0.675, 0.003), 0x16070a]);   // la junta de la tapa, entre los dos pilotos
      N.push([parche(sX(EJ[1] - ARC - 0.02), TOT, 60, 0.628, 0.637, 1, s, 0.004), 0x16070a], [parche(sX(EJ[1] - ARC - 0.03), TOT, 60, 0.392, 0.4, 1, s, 0.003), 0x4a0a10], [parche(sX(EJ[1] - ARC - 0.03), TOT, 60, 0.362, 0.368, 1, s, 0.003), 0x4a0a10]);
      P.push([malla(40, 6, (u, v) => { const a = lerp(zs(0.6), TOT, u), [x] = en(a), y = alto(x), k = smooth(0, 0.12, u), q = chapa(a, y, 0); return v < 0.5 ? V3(q.x - 0.012 * k * v * 2, y - 0.012 + (0.012 + 0.024 * k) * v * 2, q.z) : V3(q.x - 0.012 * k + 0.11 * (v - 0.5) * 2, y + 0.024 * k * (1 - (v - 0.5) * 2) + 0.012 * (v - 0.5) * 2, q.z * (1 - 0.02 * (v - 0.5))); }, s), ROJO]);   // el borde levantado
      N.push([parche(TOT, zs(0.27), 8, 0.795, 0.812, 1, s, 0.006), 0x0d0a0b], [parche(TOT, zs(0.285), 8, 0.668, 0.782, 3, s, 0.004), 0x3a070c]);   // tirador y hueco de la placa
    }
    // la placa: negra, con un cuadro amarillo y letras blancas
    const px = pt(0, 0.727, 0)[0] - 0.016; N.push([rb(0.012, 0.108, 0.53, 0.004), 0x0d0e10, [px, 0.727, 0]]); S.push([rb(0.006, 0.088, 0.098, 0.003), 0xe6d614, [px - 0.007, 0.727, -0.2]]);
    const L = (a, b, r, c) => bar([px - 0.009, a[1], a[0]], [px - 0.009, b[1], b[0]], r, c, 5); for (const z of [-0.222, -0.18]) N.push(L([z - 0.009, 0.732], [z + 0.009, 0.75], 0.003, NEG), L([z - 0.009, 0.75], [z + 0.009, 0.732], 0.003, NEG)); N.push(L([-0.217, 0.704], [-0.185, 0.704], 0.003, NEG));
    { let z = -0.125; for (const c of limpio ? '' : 'DRIFT') { for (const [a, b, d, e] of LET[c]) S.push(L([z + a * 0.062, 0.698 + b * 0.058], [z + d * 0.062, 0.698 + e * 0.058], 0.0085, 0xf4f4f2)); z += c === 'I' ? 0.058 : 0.074; } }
    escribe(S, 'DRIFT', -0.42, 0.878, 0.02, 0.026, 0.026, 0.0022, 0xd9a441, 0.004); escribe(S, 'TEAM !!', -0.44, 0.838, 0.02, 0.026, 0.026, 0.0022, 0xd9a441, 0.004);
    // la chapita redonda del centro
    { const q = pt(0, 0.865, 0.006); N.push([cil(0.03, 0.01, 20), 0x0d0e10, q, MX]); S.push([new T.SphereGeometry(0.016, 12, 9), 0xe8e8e4, [q[0] - 0.002, q[1] + 0.004, 0]], [rb(0.012, 0.016, 0.017, 0.004), 0xe8e8e4, [q[0] - 0.01, q[1] - 0.012, 0]]); for (const z of [-0.006, 0.006]) N.push([new T.SphereGeometry(0.0045, 6, 5), NEG, [q[0] - 0.016, q[1] + 0.003, z]]); }
    N.push([cil(0.042, 0.2, 16), 0x24272a, [-2.17, 0.215, -0.1], MX], [cil(0.034, 0.205, 14), 0x070808, [-2.172, 0.215, -0.1], MX]);
  }
  const HE = {};
  let limpio = false, HL = null;   // sin el letrero del maletero ni la placa: para los del circuito (drift-modelo.js)
  function sinLetras() {
    if (HL) return HL;
    const g = { ...HE };
    for (const k in HE) delete HE[k];
    limpio = true;
    HL = { ...modelo() };
    limpio = false;
    for (const k in HE) delete HE[k];
    Object.assign(HE, g);
    return HL;
  }
  function modelo() {
    if (HE.P) return HE; const P = [], N = [], S = [], G = [], s = PL.length;
    // ---- costados, morro y cola
    const sm = sX(1.93), sf = sX(0.74); P.push([tira(0, sm, 60, null, null, 16, -1), ROJO], [tira(sf, TOT, 220, null, null, 26, -1), ROJO]); N.push([tira(sm, sf, 60, null, null, 16, -1), 0x17191b]);   // por la izquierda, roja con la aleta de delante negra
    const corte = v => sX(PTA(lerp(FAL, alto(-0.34), v)));
    P.push([tira(0, sm, 60, null, null, 16, 1), ROJO], [malla(170, 26, (u, v) => { const s0 = corte(v), a = lerp(s0, TOT, u), x = en(a)[0], y0 = Math.max(bajo(x), FAL); return chapa(a, lerp(y0, alto(x), v)); }, 1), ROJO], [tira(sX(EJ[0] - ARC - 0.005), sX(EJ[1] + ARC + 0.005), 60, null, () => FAL, 3, 1), ROJO], [tira(sX(EJ[1] - ARC), TOT, 40, null, () => FAL, 3, 1), ROJO]);
    N.push([malla(150, 16, (u, v) => { const a = lerp(sm, corte(v), u), x = en(a)[0], y0 = Math.max(bajo(x), x > 1.7 ? 0 : FAL); return chapa(a, lerp(y0, alto(x), v)); }, 1), 0x17191b]);
    // ---- capó, tapa del maletero y la bandeja de debajo de los cristales
    const tapa = (xa, xb, n, cr) => malla(n, 20, (u, v) => { const x = lerp(xa, xb, u), z0 = chapa(sX(x), alto(x)).z, w = Math.abs(x) > CO ? (() => { let a = 0, b = z0; const f = x > 0; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (Math.abs(chapa(sZ(m, f), alto(x)).x) > Math.abs(x)) a = m; else b = m; } return a; })() : z0, k = v * 2 - 1; return V3(x, alto(x) + cr(x) * (1 - k * k) + 0.012 * smooth(0.62, 0.7, Math.abs(k)) * (x > 0 ? 1 - smooth(0.9, 1, Math.abs(k)) : 0), w * k); });
    // morro y cola: del contorno de arriba hacia el centro, para que cierre bien la curva
    const cierre = (f) => malla(30, 14, (u, v) => { const zz = ancho(CO) * (u * 2 - 1), sgn = Math.sign(zz) || 1, q = chapa(sZ(Math.abs(zz), f), alto(largo(Math.abs(zz), f))); const xb = f ? CO : -CO, w = chapa(sX(xb), alto(xb)).z, B = V3(xb, 0, w * (u * 2 - 1)); const k = u * 2 - 1, cr = (f ? 0.055 : 0.03) * (1 - k * k); B.y = alto(xb) + cr; q.z = Math.abs(q.z) * sgn; const r = q.clone().lerp(B, v), x = r.x; r.y = lerp(q.y, B.y, Math.pow(v, 0.7)); return r; });
    P.push([cierre(true), ROJO], [cierre(false), ROJO], [tapa(0.86, CO, 24, () => 0.055), ROJO], [tapa(-CO, -1.42, 12, () => 0.03), ROJO]);
    // ---- la cabina: perfil del techo y cuánto se mete hacia dentro
    const Y0 = 0.915, YT = 1.365, LUZ = [[0.98, 0.9], [0.66, 1.075], [0.3, 1.255], [0.04, 1.335], [-0.3, 1.365], [-0.62, 1.352], [-0.95, 1.275], [-1.28, 1.13], [-1.62, 0.962]], CR = new T.CatmullRomCurve3(LUZ.map(p => V3(p[0], p[1], 0)), false, 'centripetal'), wz = y => lerp(0.795, 0.565, Math.pow(clamp((y - Y0) / (YT - Y0), 0, 1), 1.15));
    const arriba = (ta, tb, n, va, vb, m, o = 0) => malla(n, m, (u, v) => { const q = CR.getPoint(lerp(ta, tb, u)), k = lerp(va, vb, v), pl = q.x > 0 ? 0.1 : -0.07; return V3(q.x + pl * (1 - k * k) * smooth(1.36, 0.95, q.y), q.y + (0.02 + 0.012 * smooth(1.2, 1.36, q.y)) * (1 - k * k) + o, wz(q.y) * k); });
    const T1 = 0.355, T2 = 0.665; P.push([arriba(T1, T2, 26, -1, 1, 18), ROJO]); for (const [a, b] of [[0.0, T1], [T2, 1]]) for (const v of [[-1, -0.9], [0.9, 1]]) P.push([arriba(a, b, 14, v[0], v[1], 2), ROJO]);
    P.push([arriba(T1 - 0.02, T1, 2, -0.9, 0.9, 12), ROJO], [arriba(T2, T2 + 0.02, 2, -0.9, 0.9, 12), ROJO]); G.push([arriba(0.03, T1 - 0.02, 14, -0.9, 0.9, 12), 0xffffff], [arriba(T2 + 0.02, 0.965, 14, -0.9, 0.9, 12), 0xffffff]); N.push([arriba(0, 0.03, 2, -0.9, 0.9, 8), NEG], [arriba(0.965, 1, 2, -0.9, 0.9, 8), NEG], [arriba(T1 - 0.045, T1 - 0.018, 2, -0.9, 0.9, 12, 0.003), NEG]);
    // costados de la cabina: chapa con las dos ventanas recortadas
    const red = (Q, r) => { const h = new T.Path(), n = Q.length; Q.forEach((q, i) => { const a = Q[(i + n - 1) % n], b = Q[(i + 1) % n], f = (p) => { const l = Math.hypot(p[0] - q[0], p[1] - q[1]), k = Math.min(0.45, r / l); return [lerp(q[0], p[0], k), lerp(q[1], p[1], k)]; }, A = f(a), B = f(b); if (i) h.lineTo(...A); else h.moveTo(...A); h.quadraticCurveTo(q[0], q[1], ...B); }); h.closePath(); return h; };
    const V1 = [[0.7, 0.955], [0.28, 1.2], [0.03, 1.285], [-0.3, 1.315], [-0.45, 1.312], [-0.4, 0.955]], V2 = [[-0.5, 0.955], [-0.55, 1.31], [-0.7, 1.29], [-0.95, 1.205], [-1.15, 1.09], [-1.24, 0.985], [-1.2, 0.955]];
    const pega = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, wz(p.getY(i))); g.computeVertexNormals(); return g; }, plano = (sh) => pega(new T.ShapeGeometry(sh, 10)), al = (g, lado) => { if (lado > 0) return g; const q = g.clone(), p = q.attributes.position, I = q.index.array; for (let i = 0; i < p.count; i++) p.setZ(i, -p.getZ(i)); for (let i = 0; i < I.length; i += 3) { const a = I[i]; I[i] = I[i + 1]; I[i + 1] = a; } q.computeVertexNormals(); return q; };
    const f = new T.Shape(), pts = CR.getPoints(60); f.moveTo(0.98, 0.86); for (const p of pts) f.lineTo(p.x, p.y); f.lineTo(-1.62, 0.86); f.closePath(); f.holes.push(red(V1, 0.035), red(V2, 0.05)); const lat = plano(f), v2 = plano(new T.Shape(red(V2, 0.05).getPoints(8)));
    const mt = plano(new T.Shape([[-0.395, 0.95], [-0.445, 1.316], [-0.555, 1.313], [-0.505, 0.95]].map(p => new T.Vector2(...p))));
    for (const s of [-1, 1]) {
      P.push([al(lat, s), ROJO]); G.push([al(v2, s), 0xffffff]); N.push([al(mt, s), NEG, [0, 0, s * 0.004]]);
      const h = [[0.76, 0.925], [-0.4, 0.935], [-1.22, 0.95]]; for (let i = 0; i < 2; i++) N.push(bar([h[i][0], h[i][1], s * 0.806], [h[i + 1][0], h[i + 1][1], s * 0.8], 0.012, NEG, 6));   // el junquillo
      N.push(bar([0.72, 0.95, s * 0.79], [0.3, 1.2, s * 0.68], 0.011, NEG, 6), bar([0.3, 1.2, s * 0.68], [-0.42, 1.322, s * 0.595], 0.011, NEG, 6));
      // retrovisor negro, tirador, moldura y rendijas
      N.push([new T.SphereGeometry(0.1, 16, 10), NEG, [0.56, 1.0, s * 0.95], [0, 0, 0], [0.75, 0.66, 1.05]], [rb(0.1, 0.05, 0.12, 0.015), NEG, [0.6, 0.945, s * 0.84]]); S.push([cil(0.07, 0.006, 16), 0x9fb2bd, [0.483, 1.0, s * 0.95], MX, [0.8, 1, 1.15]]);
      N.push([parche(sX(-0.12), sX(-0.27), 6, 0.775, 0.805, 2, s, 0.02), NEG], [parche(sX(0.98), sX(-0.88), 60, 0.545, 0.565, 2, s, 0.012), s > 0 ? 0x0f1112 : 0x7d0d15]);
      const ren = (x0, y0, y1, fn) => malla(3, 10, (u, v) => { const y = lerp(y0, y1, v); return chapa(sX(x0 + (fn ? fn(y) : 0)) + (u - 0.5) * 0.009, y, 0.002); }, s); N.push([ren(0, FAL + 0.01, 0.92, PTA), 0x0a0b0c], [ren(0.74, FAL + 0.01, 0.895), 0x0a0b0c], [parche(sX(1.0), sX(-0.92), 40, FAL - 0.004, FAL + 0.004, 1, s, 0.003), 0x0a0b0c]);
      // faros rasgados con dos lámparas cada uno, intermitentes y antiniebla
      const a = sZ(0.33, true), b = sX(1.83); N.push([parche(a, b, 24, u => lerp(0.545, 0.625, u ** 1.6), u => lerp(0.638, 0.725, u), 5, s, 0.008), 0x23272b]); G.push([parche(a, b, 24, u => lerp(0.545, 0.625, u ** 1.6), u => lerp(0.638, 0.725, u), 5, s, 0.02), 0xffffff]);
      for (const z of [0.43, 0.6]) { const q = chapa(sZ(z, true), 0.6, 0.012), r = z > 0.5 ? 0.047 : 0.04; S.push([cil(r, 0.012, 20), 0xfff8e4, [q.x, z > 0.5 ? 0.61 : 0.597, s * q.z], [0, 0, Math.PI / 2 - 0.12]], [new T.TorusGeometry(r, 0.007, 6, 22), 0xd5d9db, [q.x + 0.006, z > 0.5 ? 0.61 : 0.597, s * q.z], [0, Math.PI / 2, 0]]); }
      S.push([parche(sX(1.88), sX(1.8), 5, 0.652, 0.71, 2, s, 0.022), 0xf0a030]); { const q = chapa(sZ(0.62, true), 0.3, 0.004); S.push([cil(0.045, 0.012, 16), 0xf2f1e6, [q.x, 0.3, s * q.z], [0, s * -0.25, Math.PI / 2]]); }
      // pilotos en dos piezas: la grande en la aleta, con la punta redondeada hacia el costado, y la pequeña en la tapa, más baja; franja clara arriba y rojo debajo
      const sZf = z => { let a = LL[PL.length - 28], b = TOT; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (en(m)[1] > z) a = m; else b = m; } return a; }, arc = k => Math.sqrt(1 - (1 - clamp(k, 0, 1)) ** 2), pa = sX(-1.87), corteZ = (y, o) => sZf(lerp(0.475, 0.525, clamp((y - 0.675) / 0.195, 0, 1)) + o);
      const pil = (n, m, y0, y1, s0, s1, o) => malla(n, m, (u, v) => { const y = lerp(y0(u), y1(u), v); return chapa(lerp(s0(y), s1(y), u), y, o); }, s);
      const A0 = u => 0.74 - 0.065 * arc(u / 0.16), A1 = u => 0.75 + 0.12 * arc(u / 0.5), AM = u => A1(u) - 0.058 * smooth(0.02, 0.45, u), sA = () => pa, sB = y => corteZ(y, 0.009);
      const B0 = u => 0.675 + 0.03 * (1 - arc((1 - u) / 0.12)), B1 = u => 0.81 - 0.03 * (1 - arc((1 - u) / 0.22)), BM = () => 0.752, sC = y => corteZ(y, -0.009), sD = () => sZf(0.335);
      N.push([pil(26, 6, u => A0(u) - 0.007, u => A1(u) + 0.007, () => pa - 0.008, y => corteZ(y, 0.002), 0.009), 0x120709], [pil(12, 5, u => B0(u) - 0.007, u => B1(u) + 0.007, y => corteZ(y, -0.003), () => sZf(0.327), 0.009), 0x120709]);
      S.push([pil(26, 6, A0, AM, sA, sB, 0.017), 0xc4141b], [pil(26, 3, AM, A1, sA, sB, 0.017), 0xeceae8], [pil(12, 4, B0, BM, sC, sD, 0.017), 0x6d1016], [pil(12, 3, BM, B1, sC, sD, 0.017), 0xe2dfdd]);
      for (let i = 0; i < 6; i++) { const k = 0.42 + i * 0.09, sk = q => y => lerp(pa, corteZ(y, 0.009), k + q); S.push([pil(1, 4, () => 0.69, () => AM(k) - 0.012, sk(0), sk(0.012), 0.0185), 0x7d0a10]); }
      // pasos de rueda y baquets
      for (const x of EJ) N.push([new T.CylinderGeometry(ARC - 0.005, ARC - 0.005, 0.34, 26, 1, false), 0x0b0c0d, [x, RU + 0.01, s * 0.6], MZ]);
      N.push([rb(0.5, 0.12, 0.44, 0.05), 0x1d1f23, [-0.3, 0.42, s * 0.36], [0, 0, 0.12]], [rb(0.12, 0.62, 0.46, 0.05), 0x1d1f23, [-0.6, 0.74, s * 0.36], [0, 0, 0.2]], [rb(0.1, 0.2, 0.28, 0.04), 0x1d1f23, [-0.68, 1.1, s * 0.36], [0, 0, 0.2]]); for (const k of [-1, 1]) N.push([rb(0.16, 0.4, 0.05, 0.02), 0x1d1f23, [-0.53, 0.76, s * 0.36 + k * 0.215], [0, 0, 0.2]], bar([-0.54, 1.0, s * 0.36 + k * 0.07], [-0.4, 0.5, s * 0.36 + k * 0.08], 0.018, 0x9c1f1f, 6));
      // jaula
      const J = 0x8d9296; N.push(bar([-0.78, 0.3, s * 0.68], [-0.76, 1.29, s * 0.5], 0.02, J), bar([-0.76, 1.29, s * 0.5], [0.12, 1.27, s * 0.52], 0.018, J), bar([0.12, 1.27, s * 0.52], [0.72, 0.9, s * 0.7], 0.018, J), bar([-0.76, 1.27, s * 0.5], [-1.5, 0.6, s * 0.5], 0.018, J), bar([-0.77, 0.45, s * 0.66], [-0.77, 1.2, -s * 0.5], 0.016, J));
    }
    N.push(bar([-0.76, 1.29, -0.5], [-0.76, 1.29, 0.5], 0.02, 0x8d9296), bar([0.12, 1.27, -0.52], [0.12, 1.27, 0.52], 0.016, 0x8d9296));
    // ---- morro y cola: calandra lisa, toma de aire y placa en blanco
    for (const s of [-1, 1]) N.push([parche(0, sZ(0.27, true), 8, 0.56, 0.62, 2, s, 0.008), NEG], [parche(0, sZ(0.5, true), 14, 0.235, 0.335, 3, s, 0.006), NEG], [parche(TOT, sZ(0.56, false), 14, 0.275, 0.35, 3, s, 0.004), NEG]);
    S.push([rb(0.012, 0.11, 0.5, 0.004), 0xf3f4f2, [XF + 0.045, 0.43, 0]], [cil(0.04, 0.02, 14), 0xd8322a, [XF + 0.03, 0.27, -0.35], MX]);
    trasera(P, N, S);
    // ---- por dentro y por debajo
    N.push([rb(3.7, 0.08, 1.3, 0.03), 0x0d0e10, [0, 0.21, 0]], [rb(2.3, 0.05, 1.36, 0.02), 0x222428, [-0.35, 0.3, 0]], [rb(0.9, 0.5, 1.2, 0.05), 0x101113, [1.4, 0.45, 0]], [rb(0.05, 0.62, 1.62, 0.02), 0x0b0c0d, [0.99, 0.52, 0]], [rb(0.8, 0.45, 1.2, 0.05), 0x101113, [-1.75, 0.5, 0]], [rb(0.32, 0.2, 1.42, 0.07), 0x202327, [0.62, 0.83, 0]], [rb(0.3, 0.12, 0.42, 0.05), 0x202327, [0.5, 0.93, -0.36]], [rb(0.8, 0.02, 1.4, 0.008), 0x17191b, [-1.3, 0.87, 0]]);
    for (const s of [-1, 1]) N.push([rb(1.12, 0.5, 0.04, 0.015), 0x1c1e21, [0.18, 0.62, s * 0.76]]);
    { const x = 0.26, y = 0.86; N.push([new T.TorusGeometry(0.165, 0.016, 8, 26), NEG, [x, y, -0.36], [0, Math.PI / 2, 0]], [new T.BoxGeometry(0.02, 0.035, 0.31), NEG, [x, y, -0.36]], bar([x, y, -0.36], [x + 0.25, y - 0.06, -0.36], 0.02, NEG), bar([-0.12, 0.34, 0.02], [-0.1, 0.78, 0.0], 0.014, 0x9da2a6), [new T.SphereGeometry(0.03, 10, 8), NEG, [-0.1, 0.79, 0]], bar([-0.02, 0.36, 0.1], [-0.05, 0.76, 0.1], 0.012, 0xc23028)); }
    for (const z of [-0.42, 0.12]) N.push(bar([0.97, 0.945, z], [0.76, 1.055, z + 0.42], 0.008, NEG, 6));
    // ---- la rueda: llanta de diez radios
    const R = [], w = 0.225, q = RU * 0.74, gl = new T.LatheGeometry([[q, -w / 2], [RU * 0.94, -w / 2], [RU, -w * 0.36], [RU, w * 0.36], [RU * 0.94, w / 2], [q, w / 2]].map(p => new T.Vector2(...p)), 34); gl.rotateX(Math.PI / 2); const ga = new T.LatheGeometry([[q * 0.99, -w * 0.49], [q * 0.93, -w * 0.3], [q * 0.93, w * 0.3], [q * 0.99, w * 0.49]].map(p => new T.Vector2(...p)), 34); ga.rotateX(Math.PI / 2); R.push([gl, 0x17181a], [ga, 0x9ba0a4], [cil(q * 0.92, 0.02, 26), 0x26292c, [0, 0, 0], MZ], [cil(0.13, 0.05, 24), 0x6f7478, [0, 0, 0], MZ]);
    for (const s of [-1, 1]) { R.push([new T.TorusGeometry(q, 0.011, 8, 34), PLATA, [0, 0, s * w * 0.47]], [cil(0.052, 0.04, 18), PLATA, [0, 0, s * w * 0.36], MZ], [cil(0.024, 0.044, 14), 0x5a5f63, [0, 0, s * w * 0.37], MZ]); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; for (const d of [-0.2, 0.2]) { const A = V3(Math.cos(a) * 0.045, Math.sin(a) * 0.045, s * w * 0.37), B = V3(Math.cos(a + d) * q, Math.sin(a + d) * q, s * w * 0.42), M = A.clone().lerp(B, 0.5), l = A.distanceTo(B); R.push([new T.BoxGeometry(l, 0.026, 0.024), PLATA, M.toArray(), [0, 0, Math.atan2(B.y - A.y, B.x - A.x)]]); } R.push([cil(0.008, 0.012, 8), 0x2b2e31, [Math.cos(a + 0.63) * 0.036, Math.sin(a + 0.63) * 0.036, s * w * 0.46], MZ]); } }
    return Object.assign(HE, { P: mergeParts(P), N: mergeParts(N), S: mergeParts(S), G: mergeParts(G), R: mergeParts(R) });
  }
  function haz() {
    const M = modelo(), g = new T.Group(), mP = new T.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.38, metalness: 0.1, clearcoat: 0.8, clearcoatRoughness: 0.14, side: T.DoubleSide }), mV = MAT(0x1d272c, 0.06, 0.2, { transparent: true, opacity: 0.4, side: T.DoubleSide, depthWrite: false }), mN = MAT(0xffffff, 0.6, 0.08, { vertexColors: true, side: T.DoubleSide });
    const P = new T.Mesh(M.P, mP), N = new T.Mesh(M.N, mN), S = new T.Mesh(M.S, mS), G = new T.Mesh(M.G, mV); for (const o of [P, N]) o.castShadow = o.receiveShadow = true; g.add(P, N, S, G);
    const wheels = [[EJ[0], -1], [EJ[0], 1], [EJ[1], -1], [EJ[1], 1]].map(([x, s]) => { const p = new T.Group(), m = new T.Mesh(M.R, mB); p.position.set(x, RU, s * (HW - 0.115)); m.castShadow = true; p.add(m); g.add(p); return p; });
    scene.add(g); return { g, wheels, dress(st, spin) { wheels.forEach((w, i) => { w.rotation.y = i < 2 ? -st : 0; w.children[0].rotation.z = -spin; }); } };
  }
  const K = { n: 'CUPÉ', art: 'EL', l: 2.24, w: 0.88, ax: 1.36, tk: 0.75, r: RU, seat: [-0.3, -0.06, -0.36], door: [-0.2, 1.36], vm: [17.5, 5, 10], eng: 'rally', ac: 7.2, pl: 1, rwd: true, dri: true, dft: true };   // dft: lleva la física de verdad (drift-fisica.js)
  const CASA = { x: 446, z: 188, h: 3.28 };   // donde está aparcado
  return { haz, K, modelo, sinLetras, CASA };
})();
