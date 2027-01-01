'use strict';
// =====================================================================================
//  LOS GRUPOS DE KITERS, donde está el material: descansan en la arena, cogen su tabla, uno les sujeta la cometa por el borde de ataque
//  y la suelta cuando le hacen la señal, entran al agua, navegan y saltan, salen, les recogen la cometa y vuelven a sentarse.
//  Todo sale de la hora: en todos los móviles hacen lo mismo a la vez. Los dibuja gente.js. Aquí está también quien te ayuda a ti con la tuya.
//  Todos los personajes son inventados.
// =====================================================================================
const KITERS = (() => {
  const N = 4, P = 264, OF = P / N, NAV = 100;
  // las etapas de cada vuelta y lo que duran (segundos)
  const ET = [['des', 58.6], ['aTabla', 12], ['coge', 1.6], ['aBarra', 10], ['sube', 6], ['alAgua', 22], ['monta', 1.6], ['nav', NAV], ['pisa', 1.6], ['aTierra', 22], ['baja', 5], ['aDejar', 10], ['deja', 1.6], ['aSentar', 12]];
  const T0 = {}; { let s = 0; for (const [n, d] of ET) { T0[n] = s; s += d; } }
  // quiénes son: ropa, cometa, tabla, tamaño [ancho, alto] y cuánto salta. La pareja es «el» y «ella»
  // k: qué cuerpo (kitera.glb, kitero.glb…). t: qué lleva → licra (manga larga y bañador), corta (manga corta y bañador), torso (solo bañador), corto y largo (neopreno).
  // l y l2: licra o neopreno y sus costados; r: rayas del pecho; b y b2: bañador y su cinturilla; z: estampado; a: vivos del arnés; p: pelo; c: peinado; tz: piel
  const AZ = [0.03, 0.09, 0.27], NG = [0.018, 0.02, 0.024], BL = [0.6, 0.61, 0.6], GR = [0.13, 0.14, 0.15], AR = [0.45, 0.35, 0.22];
  const EL = { k: 'kitero', t: 'licra', l: [0.04, 0.1, 0.27], l2: [0.015, 0.025, 0.06], b: [0.022, 0.04, 0.1], b2: [0.05, 0.06, 0.08], a: GR, p: [0.42, 0.24, 0.12], c: 'short02', sz: [0.95, 1.03], sal: 2, cometa: 'noche', tabla: 'aurora' };
  const ELLA = { k: 'kitera', t: 'licra', l: [0.014, 0.022, 0.055], l2: [0.03, 0.05, 0.1], b: NG, b2: [0.02, 0.022, 0.03], z: [0.8, 0.8, 0.78], a: [0.02, 0.3, 0.32], p: [1.5, 0.85, 0.42], sz: [0.97, 0.97], sal: 1.1, cometa: 'mandarina', tabla: 'marea' };
  const GORDITO = { k: 'kitero2', t: 'corta', l: [0.42, 0.045, 0.03], l2: GR, b: NG, b2: [0.42, 0.045, 0.03], a: [0.42, 0.06, 0.04], p: [0.3, 0.2, 0.13], c: 'short01', sz: [1, 0.95], sal: 0.7, cometa: 'naranja', tabla: 'roja' };
  const ALTO = { k: 'kitero3', t: 'torso', l: NG, l2: NG, b: [0.02, 0.2, 0.2], b2: [0.02, 0.05, 0.06], z: [0.04, 0.34, 0.32], a: [0.05, 0.4, 0.36], p: [0.1, 0.08, 0.07], c: 'afro01', sz: [0.95, 1.07], sal: 1.2, cometa: 'violeta', tabla: 'picos' };
  const AYUDA = { k: 'kitero', t: 'corta', l: BL, l2: [0.05, 0.17, 0.2], r: [0.05, 0.17, 0.2], b: AR, b2: [0.3, 0.22, 0.14], a: [0.1, 0.25, 0.5], p: [0.2, 0.12, 0.07], c: 'short01', gorra: 0x23506a, tz: [0.86, 0.76, 0.68], sz: [0.97, 0.99] };
  const AMIGO = { k: 'kitero', t: 'corto', l: NG, l2: [0.35, 0.45, 0.05], b: NG, b2: NG, a: [0.4, 0.5, 0.05], p: [0.55, 0.34, 0.18], c: 'short02', sz: [0.98, 1] };
  // los cuatro de la playa de Canet
  const C1 = { k: 'kitero', t: 'largo', l: NG, l2: [0.03, 0.12, 0.3], b: NG, b2: NG, a: [0.03, 0.2, 0.5], p: [1.5, 0.95, 0.45], c: 'short01', tz: [1.04, 0.94, 0.87], sz: [0.94, 1.07], sal: 1.8, cometa: 'rayo', tabla: 'lima' };
  const C2 = { k: 'kitero2', t: 'torso', l: NG, l2: NG, b: [0.4, 0.13, 0.02], b2: NG, z: [0.55, 0.3, 0.04], a: [0.5, 0.2, 0.03], p: [0.45, 0.4, 0.36], c: 'short02', sz: [1.02, 0.94], sal: 0.7, cometa: 'turquesa', tabla: 'blanca' };
  const C3 = { k: 'kitero3', t: 'licra', l: [0.5, 0.38, 0.03], l2: GR, b: GR, b2: [0.5, 0.38, 0.03], a: [0.5, 0.38, 0.03], p: [0.1, 0.08, 0.07], c: 'afro01', sz: [0.97, 1.01], sal: 1.1, cometa: 'negra', tabla: 'picos' };
  const C4 = { k: 'kitera2', t: 'corto', l: [0.02, 0.16, 0.18], l2: [0.4, 0.08, 0.12], b: NG, b2: NG, a: [0.4, 0.08, 0.12], p: [0.24, 0.15, 0.09], sz: [0.97, 0.95], sal: 1, cometa: 'marina', tabla: 'marea' };
  const AYUDA2 = { k: 'kitero3', t: 'corta', l: [0.05, 0.22, 0.09], l2: NG, b: [0.03, 0.04, 0.09], b2: BL, a: GR, p: [0.1, 0.08, 0.07], c: 'nada', gorra: 0xd8d4c8, sz: [0.98, 1] };
  // los que están de tertulia en la arena
  const T1 = { k: 'kitera2', t: 'licra', l: [0.36, 0.07, 0.13], l2: BL, r: BL, b: NG, b2: NG, sa: 1, p: [0.3, 0.17, 0.09], sz: [0.96, 0.97] }, T2 = { k: 'kitero', t: 'torso', l: NG, l2: NG, b: [0.3, 0.035, 0.05], b2: BL, sa: 1, p: [0.95, 0.6, 0.3], c: 'short02', tz: [0.95, 0.83, 0.74], sz: [0.96, 1] };
  const T3 = { k: 'kitero2', t: 'corto', l: NG, l2: [0.35, 0.05, 0.03], b: NG, b2: NG, sa: 1, p: [0.62, 0.58, 0.55], c: 'short02', gorra: 0x8c2a22, sz: [0.98, 0.98] }, T4 = { k: 'kitera', t: 'largo', l: NG, l2: [0.25, 0.1, 0.35], b: NG, b2: NG, sa: 1, p: [0.55, 0.32, 0.18], tz: [0.92, 0.82, 0.74], sz: [0.98, 1] };
  const U1 = { k: 'kitero', t: 'corta', l: GR, l2: NG, r: [0.45, 0.3, 0.03], b: [0.04, 0.12, 0.2], b2: BL, z: [0.1, 0.3, 0.4], sa: 1, p: [0.18, 0.11, 0.07], c: 'short01', tz: [0.84, 0.72, 0.62], sz: [0.96, 0.98] }, U2 = { k: 'kitera', t: 'corta', l: BL, l2: AZ, b: AZ, b2: BL, sa: 1, p: [2, 1.35, 0.75], sz: [0.96, 0.96] };
  const U3 = { k: 'kitero3', t: 'torso', l: NG, l2: NG, b: NG, b2: [0.4, 0.3, 0.04], sa: 1, p: [0.1, 0.08, 0.07], c: 'afro01', sz: [0.97, 1.03] }, U4 = { k: 'kitero2', t: 'licra', l: AZ, l2: NG, r: BL, b: AR, b2: NG, sa: 1, p: [0.25, 0.16, 0.1], c: 'short01', sz: [0.97, 0.97] };
  const G = [
    { K: [[418, 116], [434, 108], [452, 100], [464, 116]], C: [441, 124], desde: [462, 108], out: [0.75, -0.66], mar: [112, -58] },
    { K: [[-1376, -36], [-1360, -46], [-1344, -32], [-1362, -22]], C: [-1343, -48], desde: [-1350, -58], out: [0, -1], mar: [0, -92] },
  ];
  G.forEach((g, n) => {
    g.n = n; g.off = n * 31; let [x, z] = g.desde; for (let i = 0; i < 160 && groundH(x, z) > -0.45; i++) { x += g.out[0] * 0.5; z += g.out[1] * 0.5; } g.E = [x, z];   // por donde entran: donde cubre hasta la rodilla
    g.D = g.K.map(([a, b]) => [a + (g.C[0] - a) * 0.24 + 1.2, b + (g.C[1] - b) * 0.24 + 2.2]); g.A = [0, 1, 2, 3, 4, 5].map(i => { const a = i * TAU / 6 + 0.4, r = 2.9; return [g.C[0] + Math.cos(a) * r, g.C[1] + Math.sin(a) * r, a + Math.PI]; });
  });
  const viento = T => { const d = WCH.off ? WIND.dir : windOf(Math.floor(T / WCH.every)).w[2], F = compass(d); return { d, F, E: V3(F.z, 0, -F.x) }; };
  function barra(g, i, w) {   // dónde se pone con la barra: a un lado del viento, a 15 m de su cometa y sobre arena
    const id = i + '|' + w.d; g.B ||= {}; if (g.B[id]) return g.B[id]; let b = null, bs = 1e9; const [kx, kz] = g.K[i];
    for (const s of [1, -1]) for (const L of [15, 13]) {
      const x = kx + w.E.x * s * L, z = kz + w.E.z * s * L; let c = Math.hypot(x - g.C[0], z - g.C[1]) + (15 - L); if (groundH(x, z) < 0.5) c += 90; if (groundC(x, z) !== G_.SAND) c += 90;
      for (const o of OBST) if ((o[0] - x) ** 2 + (o[1] - z) ** 2 < (o[2] + 1) ** 2) c += 60;
      if (c < bs) { bs = c; b = V3(x, groundH(x, z) + 1.1, z); }
    }
    return g.B[id] = b;
  }
  function vuelta(k, T) {   // lo de esta vuelta: con qué viento sale y con cuál llega. Se calcula una vez
    const g = G[k.g], a = T - g.off - k.n * OF, n = Math.floor(a / P), c0 = g.off + k.n * OF + n * P, u = T - c0; let c = k.cc;
    if (!c || c.n !== n || c.w !== WCH.off) { const w1 = viento(c0 + T0.sube), w2 = viento(c0 + T0.baja), i = k.n; c = k.cc = { n, w: WCH.off, w1, w2, B1: barra(g, i, w1), B2: barra(g, i, w2) }; }
    return [c, u];
  }
  const va = (o, a, b, q) => { const k = clamp(q, 0, 1); o.x = lerp(a[0], b[0], k); o.z = lerp(a[1], b[1], k); }, xz = v => [v.x, v.z];
  // dónde está un kiter a una hora y qué hace. o.tie: en tierra
  function lugar(k, T, o) {
    if (k.m === 'ayuda') return ayuda(k, T, o); if (k.m === 'grupo') return tertulia(k, T, o); const g = G[k.g], [c, u] = vuelta(k, T); let i = ET.length - 1; while (u < T0[ET[i][0]]) i--; const e = ET[i][0], q = u - T0[e], d = ET[i][1], f = q / d, i0 = k.n, D = g.D[i0], A = g.A[i0], E = g.E;
    o.et = e; o.q = q; o.tie = e !== 'nav'; o.sen = 0; o.tb = 1; o.mira = null; o.m = 2; o.pul = 0; o.F = u < T0.nav ? c.w1.F : c.w2.F; o.B = u < T0.nav ? c.B1 : c.B2; o.ay = null; o.w = null; o.sf = 0; o.rema = 1;
    if (e === 'nav') { o.m = 0; return null; }
    if (e === 'des') { va(o, A, A, 0); o.sen = i0 === 3 ? 0 : 1; o.mira = A[2]; o.tb = 2; }
    else if (e === 'aTabla') { va(o, A, D, f); o.tb = 2; } else if (e === 'coge') { va(o, D, D, 0); o.cr = Math.sin(Math.PI * f); o.tb = f > 0.5 ? 1 : 2; }
    else if (e === 'aBarra') { va(o, D, xz(c.B1), f); }
    else if (e === 'sube') { va(o, xz(c.B1), xz(c.B1), 0); o.m = COMETAS.sube(q); o.tb = q < 5.2 ? 3 : 1; o.cr = q < 0.6 ? Math.sin(Math.PI * q / 0.6) * 0.8 : q > 4.8 ? Math.sin(Math.PI * clamp((q - 4.8) / 1.1, 0, 1)) * 0.8 : 0; o.pul = smooth(2, 2.4, q) * (1 - smooth(3.4, 3.8, q)); o.mira = hacia(c.B1, g.K[i0]); }
    else if (e === 'alAgua') { va(o, xz(c.B1), E, f); o.m = 0; } else if (e === 'monta') { va(o, E, E, 0); o.m = 0; o.mira = Math.atan2(g.out[1], g.out[0]); o.pie = ease(f); }
    else if (e === 'pisa') { va(o, E, E, 0); o.m = 0; o.pie = 1 - ease(f); } else if (e === 'aTierra') { va(o, E, xz(c.B2), f); o.m = 0; }
    else if (e === 'baja') { va(o, xz(c.B2), xz(c.B2), 0); o.m = COMETAS.baja(q); o.tb = 3; o.mira = hacia(c.B2, g.K[i0]); }
    else if (e === 'aDejar') { va(o, xz(c.B2), D, f); } else if (e === 'deja') { va(o, D, D, 0); o.cr = Math.sin(Math.PI * f); o.tb = f < 0.5 ? 1 : 2; } else { va(o, D, A, f); o.tb = 2; }
    if (e !== 'monta' && e !== 'pisa') o.pie = 0; if (!/^(coge|deja|sube)$/.test(e)) o.cr = 0; return o;
  }
  const hacia = (b, k) => Math.atan2(k[1] - b.z, k[0] - b.x);
  // quien ayuda en cada grupo: va de cometa en cometa y, si hay rato, se sienta con los demás
  const evento = (g, m, baja) => {
    const t0 = g.off + m * OF + (baja ? T0.baja : T0.sube), i = ((m % N) + N) % N, id = m + (baja ? 'b' : 's') + WCH.off; g.V ||= {}; let e = g.V[id]; if (e) return e;
    const w = viento(t0), B = barra(g, i, w), s = V3(g.K[i][0], 0, g.K[i][1]); e = { t0, t1: t0 + (baja ? 5 : 4), i, baja, o: COMETAS.agarre(B, s, w.F, {}) }; if (Object.keys(g.V).length > 24) g.V = {}; return g.V[id] = e;
  };
  function ayuda(k, T, o) {
    const g = G[k.g], S = g.A[4], L = []; for (const b of [0, 1]) { const m = Math.floor((T - g.off - (b ? T0.baja : T0.sube)) / OF); for (let q = m - 1; q <= m + 1; q++) L.push(evento(g, q, b)); } L.sort((a, b) => a.t0 - b.t0);
    let p = L[0], n = L[1]; for (let i = 0; i < L.length - 1; i++) if (L[i].t0 - 1 <= T) { p = L[i]; n = L[i + 1]; }
    Object.assign(o, { et: 'ayuda', q: T - p.t0, tie: true, sen: 0, tb: 0, mira: null, m: 2, pul: 0, cr: 0, pie: 0, ay: null, w: null, sf: 0, rema: 1 }); const a = [p.o.x, p.o.z], b = [n.o.x, n.o.z];
    if (T <= p.t1) {
      va(o, a, a, 0); o.mira = p.o.h; const q = T - p.t0; o.ay = p; o.ag = p.baja ? smooth(1.5, 2.3, q) * (1 - smooth(4.8, 5, q)) : smooth(-0.4, 0.2, q) * (1 - smooth(3.45, 3.7, q)); o.pul = p.baja ? 0 : smooth(1.7, 2.1, q) * (1 - smooth(3.2, 3.5, q)); return o;
    }
    const t1 = p.t1, t2 = n.t0 - 1, gap = t2 - t1; if (gap < 27) { va(o, a, b, (T - t1) / gap); return o; }
    if (T < t1 + 12) va(o, a, S, (T - t1) / 12); else if (T > t2 - 12) va(o, S, b, (T - t2 + 12) / 12); else { va(o, S, S, 0); o.sen = 1; o.mira = S[2]; } return o;
  }
  // ---- los que no navegan en ese rato: dos charlan de pie, otro está sentado con los demás y otro pasea; cada poco se cambian
  const DT = 46;
  function sitio(g) {   // dónde se charla y por dónde se pasea: arena libre, lejos de las cometas
    if (g.Q) return g.Q; const [cx, cz] = g.C, KK = [...g.K, ...(BASE.items || []).filter(i => i.kt).map(i => [i.x, i.z])];
    const seg = (a, b, p) => { const dx = b[0] - a[0], dz = b[1] - a[1], q = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(a[0] + dx * q - p[0], a[1] + dz * q - p[1]); };
    const busca = (de, r0, evita) => {
      let b = null, bs = 1e9; for (let i = 0; i < 32; i++) for (const r of [r0, r0 - 2, r0 + 3]) {
        const a = i * TAU / 32, p = [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; let c = Math.abs(r - r0); if (groundH(...p) < 0.6 || groundC(...p) !== G_.SAND) c += 90;
        for (const q of KK) { c += Math.max(0, 6 - Math.hypot(q[0] - p[0], q[1] - p[1])) * 6; for (const d of de) c += Math.max(0, 4.5 - seg(d, p, q)) * 5; } for (const o of OBST) { const d = Math.hypot(o[0] - p[0], o[1] - p[1]) - o[2]; if (d < 2) c += 40; }
        for (const q of g.D) c += Math.max(0, 2.5 - Math.hypot(q[0] - p[0], q[1] - p[1])) * 8; for (const e of evita) c += Math.max(0, 9 - Math.hypot(e[0] - p[0], e[1] - p[1])) * 2; if (c < bs) { bs = c; b = p; }
      } return b;
    };
    const q = busca([g.C], 8, []), w1 = busca([q], 17, [q]), w2 = busca([w1, q], 20, [q, w1]), a = Math.atan2(q[1] - cz, q[0] - cx) + Math.PI / 2, u = [Math.cos(a) * 0.68, Math.sin(a) * 0.68]; return g.Q = { a: [q[0] + u[0], q[1] + u[1]], b: [q[0] - u[0], q[1] - u[1]], w1, w2, h: a };
  }
  function tertulia(k, T, o) {
    const g = G[k.g], S = sitio(g), j = k.n - 5, a = T - g.off - (3 - j) * 3, n = Math.floor(a / DT), q = a - n * DT, r = (((n + j) % 4) + 4) % 4, A = g.A[5], fin = [S.a, A, S.b, S.w2], de = fin[(r + 3) % 4], v = 1.15;
    Object.assign(o, { et: 'grupo', q, tie: true, sen: 0, tb: 0, mira: null, m: 2, pul: 0, cr: 0, pie: 0, ay: null, w: null, sf: 0, rema: 1, ha: 0, jarra: 0 }); const L = r === 3 ? [de, S.w1, S.w2] : [de, fin[r]]; let s = q * v, i = 0;
    for (; i < L.length - 1; i++) { const d = Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]); if (s < d) { va(o, L[i], L[i + 1], s / d); return o; } s -= d; if (r === 3 && i === 0) { if (s < 5 * v) { va(o, L[1], L[1], 0); o.mira = Math.atan2(g.out[1], g.out[0]); o.jarra = 1; return o; } s -= 5 * v; } }
    const F = fin[r]; va(o, F, F, 0); if (r === 1) { o.sen = 1; o.mira = A[2]; o.ha = habla(T, 1, g.n); } else if (r === 3) { o.mira = Math.atan2(g.out[1], g.out[0]); o.jarra = 1; } else { o.mira = r === 0 ? S.h + Math.PI : S.h; o.ha = habla(T, r / 2, g.n); o.jarra = 1 - o.ha; } return o;
  }
  // a quién le toca hablar: se van turnando cada pocos segundos
  const habla = (T, q, n) => { const u = T / 5.2 + n * 0.4, i = Math.floor(u), f = u - i; return (i + q) % 2 === 0 ? smooth(0, 0.12, f) * (1 - smooth(0.85, 1, f)) : 0; };
  const lista = []; G.forEach((g, n) => { [[EL, ELLA, GORDITO, ALTO], [C1, C2, C3, C4]][n].forEach((p, i) => lista.push({ m: 'kite', g: n, n: i, p })); lista.push({ m: 'ayuda', g: n, n: 4, p: n ? AYUDA2 : AYUDA }); (FLOJO ? [] : n ? [U1, U2, U3, U4] : [T1, T2, T3, T4]).forEach((p, j) => lista.push({ m: 'grupo', g: n, n: 5 + j, p })); });

  // ---- los cuerpos (herramientas/kiters119.py): la ropa y el arnés llevan en el dibujo la luz (rojo), la parte de otro color (verde) y el estampado (azul)
  const GLB = { kitera: 'kitera.glb', kitera2: FLOJO ? 'kitera.glb' : 'kitera2.glb', kitero: 'kitero.glb', kitero2: 'kitero2.glb', kitero3: FLOJO ? 'kitero.glb' : 'kitero3.glb' }, MOD = {}, TELAS = {};
  function modelo(n) {   // se descargla primera vez que hace falta
    if (MOD[n]) return MOD[n].s; for (const q in MOD) if (!MOD[q].s) return null; const m = MOD[n] = { s: null };
    loader.load(GLB[n] + '?v=1', q => {
      q.scene.traverse(o => { if (o.name === 'piel_base') { const g = o.geometry; g.computeBoundingBox(); const { min, max } = g.boundingBox; g.userData.fino = max.y - (max.y - min.y) * 0.155; } if (o.isMesh && /^(licra|banador|arnes|neo)$/.test(o.material.name)) { o.material.map.colorSpace = T.NoColorSpace; o.material.map.needsUpdate = true; } }); m.s = q.scene;
    }, undefined, () => setTimeout(() => { delete MOD[n]; }, 9000)); return null;
  }
  const v3 = c => `vec3(${c.map(q => q.toFixed(3)).join(', ')})`;
  function tela(k, m, c1, c2, c3) {
    const id = [k, m.name, c1, c2, c3].join('|'); if (TELAS[id]) return TELAS[id]; const M = TELAS[id] = m.clone();
    M.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `vec3 tl = texture2D(map, vMapUv).rgb; diffuseColor.rgb = mix(mix(${v3(c1)}, ${v3(c3)}, tl.b), ${v3(c2)}, tl.g) * tl.r;`); };
    M.customProgramCacheKey = () => 'tela' + id; return M;
  }
  const CAPAS = { licra: 'licra manga banador', corta: 'licra banador piel_brazo', torso: 'banador piel_brazo piel_torso', corto: 'licra neo piel_brazo', largo: 'licra manga neo neo_l' };
  function cuerpo(p) {
    const src = modelo(p.k); if (!src) return null; const h = humanoDe(src), quita = [], pone = ('piel_base ' + CAPAS[p.t || 'licra'] + (p.sa ? '' : ' arnes herrajes')).split(' '); if (!h) return null; let pe = 0; h.sc.traverse(o => { if (o.isMesh && o.material.name === 'pelo_' + p.c) pe = 1; });
    h.sc.traverse(o => {
      if (!o.isMesh) return; const m = o.material, n = m.name, neo = /^(corto|largo)$/.test(p.t);
      if (/^(licra|manga|banador|neo|neo_l|piel_brazo|piel_torso|arnes|herrajes)$/.test(o.name) && !pone.includes(o.name)) { quita.push(o); return; }
      if (n === 'licra') o.material = tela(p.k, m, p.l, p.l2, p.r || p.l); else if (n === 'neo') o.material = tela(p.k, m, p.l, p.l2, p.l); else if (n === 'banador') o.material = tela(p.k, m, p.b, p.b2, p.z || p.b); else if (n === 'arnes') o.material = tela(p.k, m, [0.022, 0.024, 0.028], p.a, [0.035, 0.038, 0.044]);
      else if (n.startsWith('pelo_')) { if (p.c === 'nada' || pe && n !== 'pelo_' + p.c) { quita.push(o); return; } o.material = m.clone(); o.material.color.setRGB(...p.p); o.material.alphaTest = 0.2; } else if (n === 'piel' && p.tz) { o.material = m.clone(); o.material.color.setRGB(...p.tz); }
      if (neo && n === 'licra') o.material.roughness = 0.75;
    });
    for (const o of quita) o.removeFromParent(); if (p.gorra !== undefined) ponGorra(h, p.gorra, 1.06, -0.022); return h;
  }

  // ---- la postura en tierra: de pie, andando o sentado en la arena; con la señal del pulgar o sujetando la cometa
  const a1 = V3(), a2 = V3(), a3 = V3();
  function brazo(A, E, S, s, p, k, cod = -0.1) { A.lerp(p, k); a3.lerpVectors(S, A, 0.5); a3.x += s * 0.08; a3.y += cod; E.lerp(a3, k); }
  function pose(h, body, W, g, t) {
    poseWalk(W, h, 'kite', t);
    if (g.sen > 0.01) {
      const k = ease(g.sen), S = Math.sin(t * 0.7 + (g.i || 0)), to = (v, x, y, z) => v.lerp(a1.set(x, y, z), k), r = (g.i || 0) % 2;
      to(J.hF, 0.1, 0.13, 0); to(J.hB, -0.1, 0.13, 0); to(J.kF, 0.17, 0.5, 0.3); to(J.kB, -0.17, r ? 0.48 : 0.2, r ? 0.3 : 0.42); to(J.fF, 0.13, 0.09, 0.58); to(J.fB, -0.12, 0.09, r ? 0.6 : 0.32); to(J.toeF, 0.15, 0.05, 0.75); to(J.toeB, r ? -0.14 : 0.03, 0.06, r ? 0.77 : 0.4);
      to(J.ch, 0.01 * S, 0.59, -0.05); to(J.hd, 0.02 * S, 0.87, 0.02); to(J.sF, 0.19, 0.63, -0.05); to(J.sB, -0.19, 0.63, -0.05); to(J.aF, 0.15, 0.5, 0.36); to(J.aB, r ? -0.15 : -0.32, r ? 0.48 : 0.08, r ? 0.36 : -0.22); to(J.eF, 0.29, 0.42, 0.14); to(J.eB, -0.31, r ? 0.4 : 0.34, r ? 0.14 : -0.16); J.fw.lerp(a1.set(0.12 * S, 0, 1), k).normalize();
    }
    if (g.ja > 0.01) { a2.set(-0.215, J.hB.y + 0.1, -0.02); brazo(J.aB, J.eB, J.sB, -1, a2, ease(g.ja) * ((g.i || 0) % 3 ? 1 : 0), -0.03); if ((g.i || 0) % 2) { a2.set(0.215, J.hF.y + 0.1, -0.02); brazo(J.aF, J.eF, J.sF, 1, a2, ease(g.ja), -0.03); } }   // en jarras, escuchando
    if (g.ha > 0.01) {   // hablando con las manos
      const i = (g.i || 0) * 1.7, q = ease(g.ha), w1 = Math.sin(t * 3.3 + i), w2 = Math.sin(t * 2.1 + i * 2); a2.set(0.2 + 0.09 * w1, J.sF.y - 0.2 + 0.1 * w2, J.sF.z + 0.34 + 0.05 * w1); brazo(J.aF, J.eF, J.sF, 1, a2, q); a2.set(-0.19 - 0.07 * w2, J.sB.y - 0.27 + 0.08 * w1, J.sB.z + 0.3); brazo(J.aB, J.eB, J.sB, -1, a2, q * (0.35 + 0.35 * Math.sin(t * 0.8 + i)));
      J.hd.y -= 0.006 * q * (1 + Math.sin(t * 5 + i)); J.hd.x += 0.012 * q * w2; J.gF = J.gB = 0.25;
    }
    if (g.ag > 0.01 && g.kite) {   // las manos en el borde de ataque, donde esté la tela
      body.updateWorldMatrix(true, false); for (const [A, E, S, s] of [[J.aF, J.eF, J.sF, 1], [J.aB, J.eB, J.sB, -1]]) {
        body.worldToLocal(COMETAS.mano(g.kite, g.idx, a2)); a2.x += s * 0.17; a2.y -= 0.02; a2.sub(S); const l = a2.length(); if (l > 0.54) a2.multiplyScalar(0.54 / l); a2.add(S); brazo(A, E, S, s, a2, g.ag * (s < 0 ? 1 - (g.pul || 0) : 1));
      }
      J.gF = lerp(J.gF, 0.75, g.ag); J.gB = lerp(J.gB, 0.75, g.ag);
    }
    if (g.pul > 0.01) { const z = g.ag !== undefined && g.kite ? -1 : 1, [A, E, S] = z > 0 ? [J.aF, J.eF, J.sF] : [J.aB, J.eB, J.sB]; brazo(A, E, S, z, a2.set(z * 0.36, 1.62 + 0.015 * Math.sin(t * 7), 0.4), g.pul, -0.13); if (z > 0) J.gF = lerp(J.gF, 1, g.pul); else J.gB = lerp(J.gB, 1, g.pul); }
    if (g.alza) { J.fw.y += g.alza; J.fw.normalize(); }   // mirando hacia arriba
    if (g.pie) {   // un pie haciendo círculos en la arena, con el peso en el otro
      const x = g.pie[0] - J.fF.x, z = g.pie[1] - J.fF.z;
      for (const [q, k] of [[J.fF, 1], [J.toeF, 1], [J.kF, 0.55]]) { q.x += x * k; q.z += z * k; }
      J.fF.y += 0.035;
    }
    poseHuman(h, J); if (g.pul > 0.3) pulgar(h, g.ag !== undefined && g.kite ? 'r' : 'l');
  }
  const pulgar = (h, l) => { for (const f of h.fingers) if (f.thumb && f.bone.name.endsWith('_' + l)) f.bone.quaternion.copy(f.rest); };

  // ---- quien te ayuda a ti: viene corriendo, la sujeta, te hace la señal, la suelta y se va
  const Y = { st: '', x: 0, z: 0, a: 0, sp: 0, gait: 0, cr: 0, t: 0, o: {}, f: null }, W = { sp: 0, gait: 0, cr: 0, carry: 0, right: 0, kg: 0 };
  function llama(s) {   // s: dónde está (o estará) la cometa
    if (GAME.mode !== 'kite' || !s) return; const o = COMETAS.agarre(KITE.barC.lengthSq() ? V3(R.x, 0, R.z) : R, s, WIND.F, Y.o);
    if (Y.st === '' || Math.hypot(Y.x - o.x, Y.z - o.z) > 45) { const a = Math.atan2(o.z - R.z, o.x - R.x) + 0.9; Y.x = o.x + Math.cos(a) * 13; Y.z = o.z + Math.sin(a) * 13; if (groundH(Y.x, Y.z) < 0.2 || groundC(Y.x, Y.z) !== G_.SAND) { Y.x = o.x + (R.x - o.x) * 0.6; Y.z = o.z + (R.z - o.z) * 0.6; } Y.sp = 0; Y.a = o.h; }
    Y.st = 'va'; Y.t = 0;
  }
  const listo = () => Y.st === 'va' && Math.hypot(Y.x - Y.o.x, Y.z - Y.o.z) < 0.35 || !Y.f && !RIDERS.kai && !RIDERS.leo;
  const suelta = () => { if (Y.st) { Y.st = 'vuelve'; Y.t = 0; } };
  function tick(dt, t) {
    if (dt <= 0) return; if (!Y.st) return;
    if (!Y.f) { const h = cuerpo(AMIGO); if (!h) return; const inn = new T.Group(), body = new T.Group(); inn.add(body); body.add(h.root); body.rotation.y = Math.PI / 2; scene.add(inn); Y.f = { h, inn, body, label: null, lt: 0 }; }
    const f = Y.f, fase = WK.ph === 'launch' || WK.ph === 'kite', m = WK.kg * 2; Y.t += dt; let tx = Y.o.x, tz = Y.o.z;
    if (Y.st === 'va' && (R.state !== 'walk' || GAME.mode !== 'kite' || !/^(go|pick|launch|up|kite)$/.test(WK.ph) && Y.t > 1)) suelta();
    if (Y.st === 'vuelve') { const P = postNear(); tx = P.x; tz = P.z + 6; if (Math.hypot(P.x - Y.x, P.z - Y.z) > 90) { tx = Y.x + Math.cos(inland(Y.x, Y.z)) * 9; tz = Y.z + Math.sin(inland(Y.x, Y.z)) * 9; } if (Y.t < 1.2) { tx = Y.x; tz = Y.z; } if (Y.t > 25 || Math.hypot(tx - Y.x, tz - Y.z) < 0.6 && Y.t > 2 || Math.hypot(R.x - Y.x, R.z - Y.z) > 70) { Y.st = ''; f.inn.visible = false; if (f.label) f.label.visible = false; return; } }
    const dx = tx - Y.x, dz = tz - Y.z, d = Math.hypot(dx, dz), v = d < 0.05 ? 0 : Math.min(Y.st === 'va' ? 4.2 : 1.6, d * 3 + 0.3), s = Math.min(d, (Y.sp = lerp(Y.sp, v, clamp(dt * 7, 0, 1))) * dt); if (d > 1e-3) { Y.x += dx / d * s; Y.z += dz / d * s; }
    const ha = d > 0.3 ? Math.atan2(dz, dx) : Y.st === 'va' ? Y.o.h : Math.atan2(R.z - Y.z, R.x - Y.x); Y.a += clamp(angDiff(Y.a, ha), -7 * dt, 7 * dt); Y.gait += gaitRate(Y.sp) * dt * (Y.sp > 0.05 ? 1 : 0);
    const cog = fase && Y.st === 'va' && d < 0.5 && m > 0.02 ? WK.ph === 'launch' ? 1 : smooth(0.55, 0.95, m) : 0; Y.ag = lerp(Y.ag || 0, cog, clamp(dt * 9, 0, 1)); Y.cr = lerp(Y.cr, cog ? 0.62 * clamp(m - 1, 0, 1) : 0, clamp(dt * 7, 0, 1));
    f.inn.visible = true; f.inn.position.set(Y.x, groundH(Y.x, Y.z), Y.z); f.inn.rotation.y = -Y.a; Object.assign(W, { sp: Y.sp, gait: Y.gait, cr: Y.cr }); f.inn.updateMatrixWorld(true); pose(f.h, f.body, W, { sen: 0, ag: Y.ag, kite: KITE.g, idx: Y.o.i || 0, pul: Y.pul || 0 }, t);
    if (f.label) TR.rotulo(f, Y.x, f.inn.position.y + 2.1, Y.z, dt);
  }
  const dice = l => { if (Y.f) TR.habla(Y.f, l); }, senal = v => { Y.pul = v; };
  return { G, barra, ET, T0, P, OF, NAV, lista, lugar, vuelta, viento, cuerpo, EL, ELLA, GORDITO, ALTO, AMIGO, sitio, modelo, pose, pulgar, llama, listo, suelta, dice, senal, tick, Y, sitios: () => G.flatMap(g => g.K.map(([x, z]) => ({ x, z }))) };
})();
window.__KTR = KITERS;
