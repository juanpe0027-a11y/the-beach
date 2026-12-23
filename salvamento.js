'use strict';
// =====================================================================================
//  LOS RESCATES DE LOS SOCORRISTAS (Puerto y Canet), de vez en cuando: alguien pide socorro; dos corren a la moto de agua y lo
//  sacan en la camilla flotante, otro baja la camilla naranja a la orilla, lo pasan de una a otra y entre dos lo suben al paseo.
//  El cuarto prepara la ambulancia, lo meten dentro y se va por el paseo; luego vuelve y todo queda en su sitio.
//  Cada uno lleva su cola de tareas (f.cola); la moto y el ahogado van aparte. Es de cada jugador: no va por la sala.
// =====================================================================================
const AV = V3(), AQ = new T.Quaternion(), SUP = new T.Quaternion().setFromAxisAngle(V3(0, 0, 1), Math.PI / 2), YQ = new T.Quaternion();
const mkSv = o => ({ ...o, on: false, wait: 16, n: 0, mp: 0, mt: 0, vp: 0, f: {}, V: null });
const SVS = [
  mkSv({ id: 0, G: SOC, M: MOTOS[1], A: AMBS[0], quien: { pil: 2, ayu: 1, cam: 3, amb: 4 }, cx: 907, cz: 243, rest: { x: 910.6, z: 243.7, h: 0.12 }, load: [909.5, 268, -Math.PI / 2], dir: [-1, 0], c1: [901, 261.2], c2: [918, 261.2], lejos: [702, 263],
    blk: (x, z) => z > 251.6 && z < 255.4 && !(x > 919 && x < 928) || x > 900.4 && x < 913.8 && z > 243.6 && z < 251 }),
  mkSv({ id: 1, G: PST, M: MOTOS[0], A: AMBS[1], quien: { pil: 7, ayu: 0, cam: 4, amb: 5, cop: 6 }, cx: -1291, cz: 14, rest: { x: -1296.5, z: 12.4, h: 0 }, load: [-1290, 96, Math.atan2(0.083, -1)], dir: [-1, 0.083], c1: [-1279, 95.1], c2: [-1263.5, 93.9], lejos: [-1470, 111],
    blk: (x, z) => z > 85.5 - 0.055 * (x + 1281) && z < 89.6 - 0.055 * (x + 1281) && !(x > -1283.4 && x < -1279.3) }),
];
for (const S of SVS) {
  const r = S.rest; if (S.id) { const m = new T.Mesh(mergeParts(svCaballetes()), MAT(0xffffff, 0.6, 0.1, { vertexColors: true })); m.castShadow = true; m.position.set(r.x, groundH(r.x, r.z), r.z); world.add(m); for (const u of [-0.6, 0, 0.6]) OBST.push([r.x + u, r.z, 0.34]); }
  S.st = svCamilla(); S.T = { x: r.x, y: 0.82, z: r.z, a: -r.h, roll: 0 };   // la camilla: sitio, altura sobre el suelo y rumbo
  const x = S.M.home.x; S.lx = x + 3.5; S.lz = (() => { let z = shoreZ(S.lx) + 4; while (groundH(S.lx, z) > -0.6 && z > -400) z -= 0.5; return z; })(); S.D = [x + 5, shoreZ(x + 5) + 5];
}

// ---- caminos: rejilla de 1 m que rodea lo que haya, y luego se tiran las cuerdas
function svRuta(S, a, b, r, road) {
  const m = 14, x0 = Math.floor(Math.min(a[0], b[0]) - m), z0 = Math.floor(Math.min(a[1], b[1]) - m), W = Math.ceil(Math.max(a[0], b[0]) + m) - x0, H = Math.ceil(Math.max(a[1], b[1]) + m) - z0, own = road ? S.A.ob : [], ob = OBST.filter(o => o[0] > x0 - 3 && o[0] < x0 + W + 3 && o[1] > z0 - 3 && o[1] < z0 + H + 3 && !own.includes(o));
  for (const c of CARS) if (c !== S.M && !c.pol && !(c.tra && c.onT)) ob.push([c.x, c.z, c.K.l]); if (!road) for (const i of BASE.items) ob.push([i.x, i.z, 1]);
  const C = new Int8Array(W * H).fill(-1), P8 = [0, 1, 2, 3, 4, 5, 6, 7].map(k => [Math.cos(k * TAU / 8), Math.sin(k * TAU / 8)]);
  const libre = (x, z) => { for (const o of ob) { const dx = o[0] - x, dz = o[1] - z, q = o[2] + r; if (dx * dx + dz * dz < q * q) return false; } if (!road && S.blk(x, z)) return false; const c = groundC(x, z); if (c === G_.BUILD || road && c === G_.SAND) return false; return !P8.some(([u, v]) => urbSolid(x + u * r, z + v * r)); };
  const ok = (i, j) => { if (i < 0 || j < 0 || i >= W || j >= H) return false; const k = j * W + i; if (C[k] < 0) C[k] = libre(x0 + i + 0.5, z0 + j + 0.5) ? 1 : 0; return C[k] === 1; };
  const cerca = p => { const i = Math.floor(p[0]) - x0, j = Math.floor(p[1]) - z0; let q = null, d = 1e9; for (let u = -8; u < 9; u++) for (let v = -8; v < 9; v++) { const e = u * u + v * v; if (e < d && ok(i + u, j + v)) { d = e; q = [i + u, j + v]; } } return q; };
  const s = cerca(a), e = cerca(b); if (!s || !e) return [b]; const g = new Float32Array(W * H).fill(1e9), pr = new Int32Array(W * H).fill(-1), hp = [], K = p => p[1] * W + p[0], h = (i, j) => Math.hypot(i - e[0], j - e[1]);
  const push = (f, k) => { let i = hp.length; hp.push([f, k]); while (i) { const p = i - 1 >> 1; if (hp[p][0] <= hp[i][0]) break; [hp[p], hp[i]] = [hp[i], hp[p]]; i = p; } }, pop = () => { const t = hp[0], l = hp.pop(); if (hp.length) { hp[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= hp.length) break; if (c + 1 < hp.length && hp[c + 1][0] < hp[c][0]) c++; if (hp[i][0] <= hp[c][0]) break; [hp[c], hp[i]] = [hp[i], hp[c]]; i = c; } } return t; };
  g[K(s)] = 0; push(h(...s), K(s)); const E = K(e); let hit = false;
  while (hp.length) { const [f, k] = pop(); if (k === E) { hit = true; break; } const i = k % W, j = (k - i) / W; if (f > g[k] + h(i, j) + 0.01) continue; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) if ((u || v) && ok(i + u, j + v)) { const n = (j + v) * W + i + u, c = g[k] + (u && v ? 1.414 : 1); if (c < g[n] - 1e-4) { g[n] = c; pr[n] = k; push(c + h(i + u, j + v), n); } } }
  if (!hit) return [b]; const L = []; for (let k = E; k >= 0; k = pr[k]) L.push([x0 + k % W + 0.5, z0 + Math.floor(k / W) + 0.5]); L.reverse();
  const see = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let t = 0.4; t < d; t += 0.4) if (!libre(p[0] + (q[0] - p[0]) * t / d, p[1] + (q[1] - p[1]) * t / d)) return false; return true; }, o = []; let i = 0;
  while (i < L.length - 1) { let j = Math.min(L.length - 1, i + 60); while (j > i + 1 && !see(L[i], L[j])) j--; o.push(L[j]); i = j; } if (Math.hypot(b[0] - L[L.length - 1][0], b[1] - L[L.length - 1][1]) < 8) o.push(b); return o;
}

// ---- tareas de cada uno: devuelven true al acabar
const svVal = p => typeof p === 'function' ? p() : p;
const T_ir = (S, p, sp, o = {}) => { let L = null, i = 0, wt = 0; return (f, dt) => {
  if (!L) L = o.recto ? [svVal(p)] : svRuta(S, [f.x, f.z], svVal(p), 0.42); const q = L[i], dx = q[0] - f.x, dz = q[1] - f.z, d = Math.hypot(dx, dz), pd = Math.hypot(R.x - f.x, R.z - f.z), cut = pd < 0.9 && (R.x - f.x) * dx + (R.z - f.z) * dz > 0 && wt < 2; wt = cut ? wt + dt : Math.max(0, wt - dt * 0.3);
  if (d > 0.05) psTurn(f, Math.atan2(dz, dx), dt, 6); f.sp = lerp(f.sp, cut ? 0 : i === L.length - 1 ? Math.min(sp, 0.8 + d * 1.6) : sp, clamp(dt * 5, 0, 1)); const s = Math.min(d, f.sp * dt); if (d > 1e-4) { f.x += dx / d * s; f.z += dz / d * s; } if (d < (i < L.length - 1 ? 0.35 : 0.12)) i++; if (i >= L.length) { f.sp = o.sigue ? f.sp : 0; return true; } }; };
const T_mira = a => (f, dt) => { f.sp = 0; const v = svVal(a); psTurn(f, v, dt, 5); return Math.abs(angDiff(f.a, v)) < 0.06; };
const T_haz = fn => f => { fn(f); return true; };
const T_hasta = (c, p) => (f, dt) => { f.sp = lerp(f.sp, 0, clamp(dt * 8, 0, 1)); if (f.sp < 0.05) f.sp = 0; if (p) p(f, dt); return c(); };
const T_dur = (s, fn) => { let t = 0; return (f, dt) => { t += dt; if (fn) fn(f, clamp(t / s, 0, 1), dt); return t >= s; }; };
function svCola(f, dt) { f.t += dt; f.lt -= dt; if (f.cola[0](f, dt)) { f.cola.shift(); if (!f.cola.length) svSuelta(f); } }
const svManos = (f, p) => { f.mp = p; };
function svToma(S, f, cola) {   // deja lo que hacía
  f.antes ||= { k: f.k, pose: f.pose, x: f.x0 ?? f.x, z: f.z0 ?? f.z, a: f.a, alto: f.alto, oculto: !!f.oculto }; f.k = 'stand'; f.alto = 1; f.mp = null; f.pose = (g, h, t) => { if (f.mp) f.mp(h, t); }; for (const n of ['radio', 'boya', 'tel']) if (f[n]) f[n].visible = false; f.sp = 0; f.cola = cola;
}
function svSuelta(f) { const a = f.antes; f.cola = null; f.antes = null; f.ride = null; f.oculto = false; f.pu = 0; f.mp = null; if (!a) return; Object.assign(f, { oculto: a.oculto, k: a.k, pose: a.pose, x: a.x, z: a.z, a: a.a, alto: a.alto, sp: 0 }); for (const n of ['radio', 'boya', 'tel']) if (f[n]) f[n].visible = true; }
// posturas de las manos (cuerpo: mira a +Z, su izquierda es +X)
const brz = (A, E, S, s, x, y, z) => { A.set(x, y, z); psElb(E, S, A, s, 0.07, -0.05, -0.05); };
const MP = {
  solo: () => { brz(J.aB, J.eB, J.sB, -1, -0.33, 0.86, 0.08); J.gB = 1; },
  delante: () => { for (const [A, E, S, s] of PARM) brz(J[A], J[E], J[S], s, s * 0.25, 0.86, -0.1); J.gF = J.gB = 1; }, detras: () => { for (const [A, E, S, s] of PARM) brz(J[A], J[E], J[S], s, s * 0.25, 0.92, 0.32); J.gF = J.gB = 1; },
  izq: () => { brz(J.aB, J.eB, J.sB, -1, -0.38, 0.9, 0.2); brz(J.aF, J.eF, J.sF, 1, -0.12, 0.92, 0.42); J.gF = J.gB = 0.5; }, der: () => { brz(J.aF, J.eF, J.sF, 1, 0.38, 0.9, 0.2); brz(J.aB, J.eB, J.sB, -1, 0.12, 0.92, 0.42); J.gF = J.gB = 0.5; },
  llama: (h, t) => { brz(J.aB, J.eB, J.sB, -1, -0.36 + 0.12 * Math.sin(t * 7), 1.85, 0.1); J.gB = 0.2; },
};

// ---- la ambulancia: ir por un camino girando poco a poco, la curva de salir del sitio y la de volver marcha atrás
const svPaso = (S, A, dt) => { const c = Math.cos(A.h), s = Math.sin(A.h), dir = A.v < 0 ? -1 : 1, bl = [R, ...CARS.filter(c => c !== S.M)].some(p => { const dx = p.x - A.x, dz = p.z - A.z, u = (c * dx + s * dz) * dir; return u > 0 && u < 7 && Math.abs(-s * dx + c * dz) < 1.9; }); S.bl = bl ? (S.bl || 0) + dt : 0; return bl && S.bl < 7; };
const T_coche = (S, ini, fin, vm) => { let L = null, i = 0; return (f, dt) => {
  const A = S.A; if (!L) { L = svRuta(S, ini ? ini() : [A.x, A.z], fin(), 1.45, true); A.sg = 1; } while (i < L.length - 1 && Math.hypot(L[i][0] - A.x, L[i][1] - A.z) < 4.5) i++; const q = L[i], d = Math.hypot(q[0] - A.x, q[1] - A.z), last = i === L.length - 1, e = angDiff(A.h, Math.atan2(q[1] - A.z, q[0] - A.x)), want = svPaso(S, A, dt) ? 0 : Math.min(vm / (1 + Math.abs(e) * 2), last ? 0.5 + d * 0.7 : vm);
  A.v += clamp(want - A.v, -6 * dt, 2.6 * dt); A.h += clamp(e, -Math.abs(A.v) * dt / 5, Math.abs(A.v) * dt / 5); A.x += Math.cos(A.h) * A.v * dt; A.z += Math.sin(A.h) * A.v * dt; if (last && (d < 0.35 || d < 3 && Math.abs(e) > 1.4)) { A.v = 0; return true; } }; };
const T_curva = (S, c, sg, back) => { let B = null, u = 0; return (f, dt) => {   // del aparcamiento (mirando al mar) al paseo, o al revés hacia atrás
  const A = S.A, dx = S.dir[0] * sg, dz = S.dir[1] * sg, k = 4.6; if (!B) { const p = back ? [A.x, A.z] : c; B = [[A.hx, A.hz], [A.hx, A.hz - k], [p[0] - dx * k, p[1] - dz * k], p]; u = back ? 1 : 0; }
  const at = t => [0, 1].map(i => (1 - t) ** 3 * B[0][i] + 3 * (1 - t) ** 2 * t * B[1][i] + 3 * (1 - t) * t * t * B[2][i] + t ** 3 * B[3][i]), dv = t => [0, 1].map(i => 3 * (1 - t) ** 2 * (B[1][i] - B[0][i]) + 6 * (1 - t) * t * (B[2][i] - B[1][i]) + 3 * t * t * (B[3][i] - B[2][i]));
  A.v = lerp(A.v, back ? -1.6 : 2.2, clamp(dt * 2, 0, 1)); if (svPaso(S, A, dt)) A.v = 0; const g = dv(u); u += A.v * dt / Math.max(1, Math.hypot(...g)); u = clamp(u, 0, 1); [A.x, A.z] = at(u); const w = dv(u), a = Math.atan2(w[1], w[0]); A.h += angDiff(A.h, a) * (back ? clamp(dt * 4, 0, 1) : 1); if (back ? u <= 0 : u >= 1) { A.v = 0; if (back) A.h = -Math.PI / 2; return true; } }; };

// ---- empieza un rescate
function svEmpieza(S) {
  const F = S.G.figs, q = S.quien, M = S.M, A = S.A, f = { pil: F[q.pil], ayu: F[q.ayu], cam: F[q.cam], amb: F[q.amb] }; if (S.id) f.cop = F[q.cop]; if (Object.values(f).some(x => !x)) return;
  let v = null; for (let i = 0; i < 40 && !v; i++) { const x = M.home.x + 6 + Math.random() * 34, z = shoreZ(x) - 62 - Math.random() * 34; if (seaOK(x, z)) v = [x, z]; } if (!v) { S.wait = 20; return; }
  S.on = true; S.pw = 0; S.n++; S.F = f; S.f = {}; S.mp = 0; S.mt = 0; S.vp = 0; S.vt = 0; S.hk = 0; M.hid = true; M.npc = 1; S.V = [v[0], v[1], 0, 0, 1, 0, vicQuien(), v[0], v[1]]; const G = S.f, P = (a, b) => { const c = Math.cos(M.h), s = Math.sin(M.h); return [M.x + c * a - s * b, M.z + s * a + c * b]; };
  if (Math.hypot(R.x - S.cx, R.z - S.cz) < 60) psSay(S.id ? f.ayu : f.pil, '¡Alguien se ahoga! ¡Vamos!', 3.2);
  const casa = g => T_ir(S, () => [g.antes.x, g.antes.z], 1.7), gira = g => T_mira(() => g.antes.a), L = S.load, lc = Math.cos(L[2]), ls = Math.sin(L[2]), lp = (a, b) => [L[0] + lc * a - ls * b, L[1] + ls * a + lc * b], ap = (a, b) => () => ambPt(A, a, b);
  // los dos de la moto
  const PX = -1292.28, puerta = v => T_haz(() => { S.pw = v; }), sale = S.id ? [puerta(1), T_dur(0.5), T_haz(g => { g.x = PX; g.z = 20.35; g.a = -Math.PI / 2; g.oculto = false; }), T_ir(S, [PX, 19.2], 2.2, { recto: 1 }), puerta(0)] : [], entraC = S.id ? [T_ir(S, [PX, 19.1], 1.7), T_mira(Math.PI / 2), puerta(1), T_dur(0.6), T_ir(S, [PX, 20.35], 1.2, { recto: 1 }), T_haz(g => { g.oculto = true; S.pw = 0; })] : [casa(f.pil), gira(f.pil)];
  svToma(S, f.pil, [...sale, T_ir(S, () => P(-2.4, -0.42), 5), T_mira(-Math.PI / 2), T_haz(() => { G.pil = 1; }), T_hasta(() => G.orilla), T_ir(S, () => S.brz(-0.52), 1.6, { recto: 1 }), T_haz(g => { G.p1 = 1; svManos(g, MP.izq); }), T_hasta(() => G.enD), T_haz(g => { svManos(g, null); }), T_ir(S, () => S.duo(1.22), 1.6, { recto: 1 }), T_mira(() => S.T.a), T_haz(g => { G.d1 = 1; svManos(g, MP.delante); }), T_hasta(() => G.dentro), T_haz(g => svManos(g, null)), ...entraC, T_haz(() => { G.fp = 1; })]);
  svToma(S, f.ayu, [T_dur(0.4), T_ir(S, () => P(-2.4, 0.42), 5.1), T_mira(-Math.PI / 2), T_haz(() => { G.ayu = 1; }), T_hasta(() => G.orilla), T_ir(S, () => S.brz(0.52), 1.6, { recto: 1 }), T_haz(g => { G.p2 = 1; svManos(g, MP.der); }), T_hasta(() => G.enD), T_haz(g => { svManos(g, null); }), T_ir(S, () => S.duo(-1.34), 1.6, { recto: 1 }), T_mira(() => S.T.a), T_haz(g => { G.d2 = 1; svManos(g, MP.detras); }), T_hasta(() => G.dentro), T_haz(g => svManos(g, null)), casa(f.ayu), gira(f.ayu), T_haz(() => { G.fa = 1; })]);
  // el de la camilla: la coge, la baja y luego devuelve la moto a su remolque
  const D = S.D, sube = g => { S.solo = g; svManos(g, MP.solo); };
  svToma(S, f.cam, [T_ir(S, [S.rest.x + 0.3, S.rest.z - 1.1], 3.4), T_mira(Math.PI / 2), T_dur(0.5), T_haz(sube), T_ir(S, [D[0] - 0.4, D[1] + 0.9], 3.6), T_mira(Math.PI / 2), T_haz(g => { S.solo = null; svManos(g, null); S.T = { x: D[0], y: 0.13, z: D[1], a: Math.PI / 2, roll: 0 }; G.cam = 1; }), T_ir(S, [D[0] - 2.4, D[1] - 0.6], 1.6, { recto: 1 }), T_mira(-Math.PI / 2), T_haz(g => svManos(g, MP.llama)), T_hasta(() => G.enD), T_haz(g => svManos(g, null)), T_ir(S, () => G.libre ? [f.cam.x, f.cam.z] : [M.x, M.z + 2.45], 1.8, { recto: 1 }), T_mira(-Math.PI / 2), T_haz(() => { if (!G.libre) { S.mp = 7; S.mt = 0; } }), T_hasta(() => S.mp === 0), casa(f.cam), gira(f.cam), T_haz(() => { G.fc = 1; })]);
  // el de la ambulancia
  const abre = v => T_haz(() => { A.wantD = v; }), sube1 = (sp, cierra) => [T_ir(S, ap(1.15, -1.55), sp), T_mira(() => A.h + Math.PI / 2), abre(1), T_dur(0.7), T_ir(S, ap(1.15, -1.02), 1.2, { recto: 1 }), T_haz(g => { g.oculto = true; if (cierra) A.wantD = 0; }), T_dur(0.5)];
  const baja = cierra => [T_haz(g => { A.wantD = 1; [g.x, g.z] = ambPt(A, 1.15, -1.05); g.a = A.h - Math.PI / 2; }), T_dur(0.6), T_haz(g => { g.oculto = false; }), T_ir(S, ap(1.15, -1.7), 1.3, { recto: 1 }), T_haz(() => { if (cierra) A.wantD = 0; })];
  const pon = k => T_haz(() => { G[k] = 1; }), si = k => T_hasta(() => G[k]), par = S.id === 1, tras = k => par ? [T_ir(S, ap(1.5, -2.7), 3), si(k)] : [];
  if (par) svToma(S, f.cop, [T_dur(0.3), ...sube1(3, false), pon('c1'), si('s1'), T_dur(0.8), ...baja(true), T_ir(S, ap(-3.1, 1.7), 2), T_mira(() => A.h + Math.PI), si('cerrada'), ...sube1(2.2, false), pon('c2'), si('s2'), T_dur(0.8), ...baja(true), casa(f.cop), gira(f.cop), pon('fd')]);
  svToma(S, f.amb, [T_dur(0.8), ...(S.id ? [...tras('c1'), ...sube1(3, true), T_haz(() => { A.on = true; }), T_curva(S, S.c1, 1), T_coche(S, null, () => [L[0], L[1]], 2.4), T_haz(() => { [A.x, A.z, A.h] = L; A.v = 0; }), ...baja(false), pon('s1')] : [T_ir(S, ap(1.15, -1.55), 3), T_haz(() => { A.on = true; }), T_dur(0.8)]),
    T_ir(S, ap(-3.1, -1.7), 2), T_mira(() => A.h), T_haz(() => { A.wantB = 1; }), T_dur(1), T_mira(() => A.h + Math.PI), T_haz(g => { G.lista = 1; psSay(g, '¡Ambulancia lista!'); }), T_hasta(() => G.dentro), T_dur(1.4), T_haz(() => { A.wantB = 0; }), T_dur(0.9), T_haz(() => { G.cerrada = 1; }), ...tras('c2'), ...sube1(2.2, true),
    ...(S.id ? [] : [T_curva(S, S.c1, 1)]), T_coche(S, null, () => S.lejos, 7.5), T_haz(() => { A.hide = true; }), T_dur(22), T_haz(() => { A.hide = false; A.on = false; A.h += Math.PI; }), T_coche(S, null, () => S.c2, 6), T_haz(() => { A.h = Math.atan2(-S.dir[1], -S.dir[0]); }), T_curva(S, null, -1, true), ...baja(!par), pon('s2'),
    ...(S.id ? [T_ir(S, () => [A.hx - 1.7, A.hz - 1.5], 1.4, { recto: 1 })] : [T_ir(S, ap(-3.1, -1.7), 1.6), T_haz(() => { A.wantB = 1; }), T_dur(1)]), T_haz(g => { sube(g); G.vacia = 1; }), T_dur(0.6), T_haz(() => { A.wantB = 0; }), T_ir(S, [S.rest.x + 0.3, S.rest.z - 1.1], 1.7), T_mira(Math.PI / 2), T_haz(g => { S.solo = null; svManos(g, null); S.T = { x: S.rest.x, y: 0.82, z: S.rest.z, a: -S.rest.h, roll: 0 }; }), casa(f.amb), gira(f.amb), T_haz(() => { G.fb = 1; })]);
  // sitios que cambian: a los lados del ahogado y delante y detrás de la camilla
  S.brz = b => { const g = S.B; return [g.x - Math.sin(g.a) * b, g.z + Math.cos(g.a) * b]; }; S.duo = u => [S.T.x + Math.cos(S.T.a) * u, S.T.z + Math.sin(S.T.a) * u];
}
function svReset(S) {
  if (!S.on) return; S.on = false; S.wait = 30; for (const n in S.F) svSuelta(S.F[n]); vicDrop('sv' + S.id); S.V = null; S.vp = 0; S.solo = null; S.T = { x: S.rest.x, y: 0.82, z: S.rest.z, a: -S.rest.h, roll: 0 }; const A = S.A; Object.assign(A, { x: A.hx, z: A.hz, h: -Math.PI / 2, v: 0, on: false, hide: false, wantB: 0, wantD: 0, back: 0, door: 0 }); const mia = S.f.libre; S.M.npc = 0; S.M.hid = false; S.mp = 0; S.M.m.hk = 0; if (!mia) motoHome([S.M]);
}

// ---- encima de la moto: k = 0 en el suelo, 1 en su sitio
function svMonta(S, who) { return (f, dt, t) => {
  const M = S.M, g = M.m.g, k = ease(clamp(f.mk, 0, 1)), I = f.inn; let p, q; if (who) { const s = sledSeat(M.m); p = s.p; q = s.q; } else { p = AV.set(...M.K.seat).applyQuaternion(g.quaternion).add(g.position); q = g.quaternion; }
  const y = Math.max(groundH(f.x, f.z), -1.05); I.position.set(lerp(f.x, p.x, k), lerp(y, p.y, k) + 0.4 * Math.sin(Math.PI * k), lerp(f.z, p.z, k)); I.quaternion.setFromAxisAngle(UP, -f.a).slerp(AQ.copy(q), k); I.updateMatrixWorld(true);
  poseWalk({ ...STILL }, f.h, 'kite', t); saveJ(); if (who) { poseProne(t); const h = M.m.hk || 0; if (h > 0.001) { const o = {}; for (const n in J) if (J[n].isVector3) o[n] = J[n].clone(); poseHelp(S.V, t); for (const n in o) J[n].lerpVectors(o[n], AV.copy(J[n]), ease(h)); } else mixJ(k); } else { poseSeat(M.st, t, true); mixJ(k); } poseHuman(f.h, J); }; }
const svMar = (M, p, vm, dt) => { const dx = p[0] - M.x, dz = p[1] - M.z, d = Math.hypot(dx, dz), e = angDiff(M.h, Math.atan2(dz, dx)), want = Math.min(vm, 1.4 + d * 0.42) / (1 + Math.abs(e) * 1.3); M.v += clamp(want - M.v, -6 * dt, 5 * dt); const w = clamp(e * 2, -1.5, 1.5); M.h += w * dt; M.vh = M.h; M.st = lerp(M.st, clamp(w * 0.3, -0.45, 0.45), clamp(dt * 6, 0, 1)); M.lean = lerp(M.lean, M.st * 0.7 * smooth(2, 10, M.v), clamp(dt * 4, 0, 1)); M.x += Math.cos(M.h) * M.v * dt; M.z += Math.sin(M.h) * M.v * dt; return d; };
function svEspuma(M, dt) { if (M.v < 3 || Math.hypot(M.x - camera.position.x, M.z - camera.position.z) > 260) return; if (Math.random() < dt * (10 + M.v * 4)) { const c = Math.cos(M.h), s = Math.sin(M.h), x = M.x - c * 1.8, z = M.z - s * 1.8; emit(x, surfaceH(x, z, GAME.t) + 0.15, z, -c * M.v * 0.12 + (Math.random() - 0.5) * 2, 1.4 + Math.random() * 1.6, -s * M.v * 0.12 + (Math.random() - 0.5) * 2, 0.32, 0.8); } }
function svMoto(S, dt, t) {
  if ((CAR === S.M && inCar() || S.M.who) && !S.M.hid && !S.f.libre) { const c = S.F.cam; S.f.libre = 1; S.M.npc = 0; if (!S.M.who) S.M.used = true; S.M.m.hk = 0; S.mp = 0; if (c.pu) { c.pu = 0; c.sp = 0; } psSay(c, '¡Toda tuya! Ten cuidado'); }   // la has cogido del agua: te la dejan
  if (S.f.libre) { svEspuma(S.M, 0); return; }
  const M = S.M, G = S.f, F = S.F, V = S.V, sea = -Math.PI / 2; S.mt += dt; const T0 = S.mt, a = (u, b) => { const c = Math.cos(M.h), s = Math.sin(M.h); return [M.x + c * u - s * b, M.z + s * u + c * b]; }, fase = n => { S.mp = n; S.mt = 0; };
  if (S.mp === 0) { if (G.pil && G.ayu && !G.ida) { G.ida = 1; F.pil.pu = F.ayu.pu = 1; fase(1); } }
  else if (S.mp === 1) {
    M.pv = lerp(M.pv || 0, 2.3, clamp(dt * 1.5, 0, 1)); M.z -= M.pv * dt; if (M.onT && groundH(M.x, M.z) < -0.45) { M.onT = false; sfxSplashLejos(M); } [[F.pil, -0.42], [F.ayu, 0.42]].forEach(([f, b]) => { [f.x, f.z] = a(-2.12, b); f.a = sea; f.sp = M.pv; });
    if (groundH(M.x, M.z) < -0.85) { M.npc = 2; M.pv = 0; for (const f of [F.pil, F.ayu]) { f.pu = 0; f.sp = 0; f.mk = 0; } F.pil.ride = svMonta(S, 0); F.ayu.ride = svMonta(S, 1); fase(2); }
  } else if (S.mp === 2) { F.pil.mk = T0 / 1.2; F.ayu.mk = (T0 - 1.1) / 1.1; if (T0 > 2.5) fase(3); }
  else if (S.mp === 3) { const d = svMar(M, [V[0], V[1]], 14, dt); if (d < 4.4 && M.v < 3.6) { const dx = V[0] - M.x, dz = V[1] - M.z; V[4] = -Math.sin(M.h) * dx + Math.cos(M.h) * dz < 0 ? -1 : 1; V[2] = 1; V[3] = 0; V[7] = V[0]; V[8] = V[1]; fase(4); } }
  else if (S.mp === 4) { M.v *= Math.exp(-2.2 * dt); M.x += Math.cos(M.h) * M.v * dt; M.z += Math.sin(M.h) * M.v * dt; M.st *= Math.exp(-3 * dt); if (T0 > 3.4) { V[2] = 2; V[3] = 0; G.sube = 1; fase(5); } }
  else if (S.mp === 5) { if (!G.enfila) { if (svMar(M, [S.lx, S.lz - 26], 13, dt) < 5) G.enfila = 1; } else if (svMar(M, [S.lx, S.lz], 5, dt) < 0.9 || M.z > S.lz) { M.v = 0; M.st = M.lean = 0; for (const f of [F.pil, F.ayu]) { const [x, z] = a(f === F.pil ? 0.2 : -2.4, f === F.pil ? -1.3 : 1.2); f.x = x; f.z = z; f.a = M.h; } fase(6); } V[0] = M.x; V[1] = M.z; }
  else if (S.mp === 6) { F.pil.mk = 1 - T0 / 1.1; F.ayu.mk = 1 - (T0 - 0.5) / 1.1; if (T0 > 1.7 && !G.orilla && F.pil.ride) { F.pil.ride = F.ayu.ride = null; const I = VV['sv' + S.id] && VV['sv' + S.id].inn, [x, z] = a(-3.2, 0); S.B = { x, z, a: Math.PI / 2, y: 0.85, k: 0 }; if (I) { S.b0 = [I.position.clone(), I.quaternion.clone()]; } S.vp = 1; S.vt = 0; G.orilla = 1; M.hid = false; } }
  else if (S.mp === 7) {   // el tercero la gira hacia el mar y la lleva al remolque
    const f = F.cam, tr = M.tr2; M.npc = 1; f.pu = 1; f.a = sea; if (T0 < 5) { const k = ease(T0 / 5); M.x = lerp(M.x, tr.x, clamp(dt * 1.2, 0, 1)); M.h += clamp(angDiff(M.h, sea), -0.9 * dt, 0.9 * dt); M.z = Math.min(M.z, lerp(S.lz, tr.z - 2.6, k)); f.sp = 0.8; } else { M.h += clamp(angDiff(M.h, sea), -0.9 * dt, 0.9 * dt); M.x = lerp(M.x, tr.x, clamp(dt * 2, 0, 1)); if (!M.onT && Math.abs(angDiff(M.h, sea)) < 0.05) { M.z += 1 * dt; if (M.z >= tr.z) { M.z = tr.z; M.onT = true; } f.sp = 1; } else if (M.onT) { M.z += 1.5 * dt; f.sp = 1.5; } }
    const qx = M.x, qz = M.z + 2.3; f.x = lerp(f.x, qx, clamp(dt * 5, 0, 1)); f.z = lerp(f.z, qz, clamp(dt * 5, 0, 1)); f.gait -= 2 * gaitRate(f.sp) * dt;   // anda de espaldas, tirando de ella
    if (M.onT && M.z >= M.home.z) { M.npc = 0; M.hid = false; motoHome([M]); f.pu = 0; f.sp = 0; S.mp = 0; }
  }
  svEspuma(M, dt); if (S.mp === 4 || S.mp === 5) S.hk = clamp(S.hk + dt / 0.5, 0, 1); else S.hk = clamp(S.hk - dt / 0.5, 0, 1); if (M.npc) M.m.hk = S.hk;
}
const sfxSplashLejos = M => { if (Math.hypot(M.x - R.x, M.z - R.z) < 40) sfxSplash(0.3); };
// ---- el ahogado tumbado boca arriba, con los pies hacia el rumbo a; y la camilla
const svTumba = (x, y, z, a, P, Q, pit = 0) => { P.set(x + Math.cos(a) * 0.86, y, z + Math.sin(a) * 0.86); Q.setFromAxisAngle(UP, -a).multiply(YQ.setFromAxisAngle(V3(0, 0, 1), pit)).multiply(SUP); };
const VP = V3(), VQ = new T.Quaternion();
function svVictima(S, dt, t) {
  const V = S.V, key = 'sv' + S.id, G = S.f, F = S.F, A = S.A; if (!V) return; S.vt += dt;
  if (S.vp === 0) { V[3] += dt; vicShow(key, V, S.M.m, dt, t); return; }
  const W = VV[key], B = S.B, TT = S.T;
  if (S.vp === 1) { if (G.p1 && G.p2) { B.k = clamp(B.k + dt / 1.2, 0, 1); if (B.k >= 1) { S.vp = 2; S.R = [[B.x + 2.1, B.z + 0.6], [S.D[0], S.D[1] - 3], [S.D[0], S.D[1] + 0.001]]; S.ri = 0; B.v = 0; } } }
  else if (S.vp === 2) {   // en brazos, entre los dos, hasta la camilla
    const q = S.R[S.ri], dx = q[0] - B.x, dz = q[1] - B.z, d = Math.hypot(dx, dz), last = S.ri === S.R.length - 1; if (last && !G.cam) B.v = lerp(B.v, 0, clamp(dt * 4, 0, 1)); else B.v = lerp(B.v, 1.5, clamp(dt * 2, 0, 1)); B.a += clamp(angDiff(B.a, last ? Math.PI / 2 : Math.atan2(dz, dx)), -1.4 * dt, 1.4 * dt); const s = Math.min(d, B.v * dt); if (d > 1e-4) { B.x += dx / d * s; B.z += dz / d * s; } if (d < (last ? 0.05 : 0.5)) { if (last) { S.vp = 3; S.vt = 0; } else S.ri++; }
    for (const [f, b] of [[F.pil, -0.52], [F.ayu, 0.52]]) { [f.x, f.z] = S.brz(b); f.a = B.a; f.sp = d < 0.06 ? 0 : B.v; }
  } else if (S.vp === 3) { const k = ease(S.vt / 1.3); B.y = lerp(0.85, 0.3, k); B.a = lerp(B.a, Math.PI / 2, k); for (const f of [F.pil, F.ayu]) { f.sp = 0; f.cr = 0.62 * Math.sin(Math.PI * clamp(S.vt / 2.2, 0, 1)); } if (S.vt > 2.2) { F.pil.cr = F.ayu.cr = 0; S.vp = 4; S.vt = 0; G.enD = 1; } }
  else if (S.vp === 4) { if (G.d1 && G.d2) { TT.y = lerp(TT.y, 0.92, clamp(dt * 3, 0, 1)); F.pil.cr = F.ayu.cr = clamp((0.86 - TT.y) * 0.8, 0, 0.6); if (TT.y > 0.88) { S.vp = 5; F.pil.cr = F.ayu.cr = 0; const L = S.load, c = Math.cos(L[2]), s = Math.sin(L[2]), p = u => [L[0] + c * u, L[1] + s * u]; S.R = [...svRuta(S, S.duo(1.22), p(-8), 0.75), p(-4.6)]; S.ri = 0; B.f = S.duo(1.22); B.r = S.duo(-1.34); B.v = 0; } } }
  else if (S.vp === 5) {   // entre dos: el de delante manda y el de atrás le sigue
    const q = S.R[S.ri], dx = q[0] - B.f[0], dz = q[1] - B.f[1], d = Math.hypot(dx, dz), last = S.ri === S.R.length - 1, bl = Math.hypot(R.x - B.f[0], R.z - B.f[1]) < 1.4 && (S.pb = (S.pb || 0) + dt) < 4; if (!bl) S.pb = Math.max(0, (S.pb || 0) - dt * 0.5); B.v = lerp(B.v, bl || last && d < 1 && !G.lista ? 0 : 2.2, clamp(dt * 2, 0, 1)); const s = Math.min(d, B.v * dt); if (d > 1e-4) { B.f[0] += dx / d * s; B.f[1] += dz / d * s; }
    if (d < (last ? 0.06 : 0.8)) { if (last) { S.vp = 6; S.vt = 0; } else S.ri++; } const ux = B.f[0] - B.r[0], uz = B.f[1] - B.r[1], l = Math.hypot(ux, uz) || 1, a = Math.atan2(uz, ux); B.r = [B.f[0] - ux / l * 2.56, B.f[1] - uz / l * 2.56]; TT.a = a; TT.x = B.f[0] - ux / l * 1.22; TT.z = B.f[1] - uz / l * 1.22;
    [F.pil.x, F.pil.z] = B.f; F.pil.a += angDiff(F.pil.a, d > 0.1 ? Math.atan2(dz, dx) : a) * clamp(dt * 5, 0, 1); [F.ayu.x, F.ayu.z] = B.r; F.ayu.a = a; F.pil.sp = F.ayu.sp = B.v < 0.1 ? 0 : B.v;
  } else if (S.vp === 6) {   // dentro de la ambulancia
    const L = S.load, c = Math.cos(L[2]), s = Math.sin(L[2]), p = (u, b) => [L[0] + c * u - s * b, L[1] + s * u + c * b], k0 = ease(S.vt / 1), k1 = ease((S.vt - 0.9) / 2.6), u = lerp(-5.82, -1.5, k1); TT.a += angDiff(TT.a, L[2]) * clamp(dt * 5, 0, 1); [TT.x, TT.z] = p(u, 0); TT.y = 0.92; [F.pil.x, F.pil.z] = p(-4.6 + 0.5 * k0, 1.15 * k0); F.pil.a = L[2] - 1.3 * k0; F.pil.sp = S.vt < 1 ? 0.9 : 0; if (S.vt > 0.6) F.pil.mp = null;
    [F.ayu.x, F.ayu.z] = p(Math.min(u - 1.34, -3.2), 0); F.ayu.a = L[2]; F.ayu.sp = S.vt > 0.9 && u - 1.34 < -3.2 ? 1.5 : 0; if (S.vt > 3.7) { S.vp = 7; G.dentro = 1; }
  } else if (S.vp === 7) { const p = ambPt(A, -1.5, 0); [TT.x, TT.z] = p; TT.a = A.h; if (G.cerrada) { vicDrop(key); S.V = null; S.vp = 8; S.f.enAmb = 1; return; } }
  if (!W || !W.inn) return; W.label.visible = false; const I = W.inn;
  if (S.vp <= 3) { const y = Math.max(groundH(B.x, B.z), -1.05) + B.y; svTumba(B.x, y + 0.1, B.z, B.a, VP, VQ); if (S.vp === 1 && S.b0) { const k = ease(B.k); if (B.k === 0) { const g = S.M.m.g; const s = sledPose(S.M.m); I.position.copy(s.p); I.quaternion.copy(s.q); S.b0 = [s.p.clone(), s.q.clone()]; } else { I.position.lerpVectors(S.b0[0], VP, k); I.quaternion.slerpQuaternions(S.b0[1], VQ, k); } } else { I.position.copy(VP); I.quaternion.copy(VQ); } }
  else { svTumba(TT.x, S.st.position.y + 0.17, TT.z, TT.a, VP, VQ, S.st.rotation.z); I.position.copy(VP); I.quaternion.copy(VQ); }
  poseWalk(STILL, W.h, 'kite', t); if (S.vp === 1 && B.k < 1) { saveJ(); poseProne(t); mixJ(1 - ease(B.k)); } J.hd.z -= 0.02; for (const n of ['toeF', 'toeB']) J[n].y += 0.05; I.updateMatrixWorld(true); poseHuman(W.h, J);
}
function svCamillaPon(S) {
  const Q = S.T, o = S.st, f = S.solo; if (f) { const c = Math.cos(f.a), s = Math.sin(f.a); Q.a = f.a; Q.x = f.x + c * 0.1 - s * 0.37; Q.z = f.z + s * 0.1 + c * 0.37; Q.y = 0.78; Q.roll = Math.PI / 2; }
  if (S.f.enAmb && !S.f.vacia) { o.visible = false; return; } o.visible = Math.hypot(camera.position.x - Q.x, camera.position.z - Q.z) < 420; const duo = S.vp === 5, gy = (x, z) => Math.max(groundH(x, z), -1.05), h1 = duo ? gy(Q.x + Math.cos(Q.a), Q.z + Math.sin(Q.a)) : gy(Q.x, Q.z), h0 = duo ? gy(Q.x - Math.cos(Q.a), Q.z - Math.sin(Q.a)) : h1; o.position.set(Q.x, (h0 + h1) / 2 + Q.y, Q.z); if (S.vp === 6 || S.vp === 7) o.position.y = Math.max(o.position.y, S.A.g.position.y + 0.86); o.rotation.set(Q.roll || 0, -Q.a, Math.atan2(h1 - h0, 2)); if (!f) Q.roll = 0;
}
const PCA = (() => { const g = new T.Group(), y = groundH(-1291.2, 21.4) - 0.02 + 1.18, o = new T.Mesh(new T.PlaneGeometry(0.9, 2.03), MAT(0x15181b, 0.95, 0)), h = new T.Group(), l = new T.Mesh(mergeParts([[new T.BoxGeometry(0.9, 2.03, 0.045), 0xd3d7d6, [0.45, 0, 0]], [new T.BoxGeometry(0.15, 0.025, 0.09), 0x6d7577, [0.75, -0.03, 0]]]), MAT(0xffffff, 0.6, 0, { vertexColors: true })); o.rotation.y = Math.PI; h.position.set(-0.45, 0, -0.03); h.add(l); g.add(o, h); g.position.set(-1292.28, y, 20.02); g.visible = false; scene.add(g); return { g, h, k: 0 }; })();
function updateSalvamento(dt, t) {
  { const w = SVS[1].on && SVS[1].pw ? 1 : 0; PCA.k = clamp(PCA.k + (w ? dt : -dt) / 0.45, 0, 1); PCA.g.visible = PCA.k > 0; PCA.h.rotation.y = 1.75 * ease(PCA.k); }
  for (const S of SVS) {
    const M = S.M, A = S.A, d = Math.min(Math.hypot(R.x - S.cx, R.z - S.cz), Math.hypot(R.x - M.home.x, R.z - M.home.z)), F = S.G.figs;
    if (S.on) { if (d > 750) svReset(S); else { svMoto(S, dt, t); svVictima(S, dt, t); const G = S.f; if (G.sube && !G.poli && S.vp < 5) G.poli = apPide(S) ? 1 : 0; if (G.fp && G.fa && G.fc && G.fb && (G.fd || !S.id)) { S.on = false; S.vp = 0; S.wait = 70 + Math.random() * 50; S.f = {}; } } }
    else if (GAME.running && F && !S.G.todo.length && d < 170) {
      const libre = M.onT && !M.who && !M.used && !(CAR === M && inCar()) && Math.hypot(M.x - M.home.x, M.z - M.home.z) < 1 && Math.hypot(R.x - M.x, R.z - M.z) > 5; if (libre && !VIC.on) S.wait -= dt; if (S.wait < 0 && libre) svEmpieza(S);
    } else if (!S.on && d > 330 && M.used && Math.hypot(R.x - M.x, R.z - M.z) > 330 && !(CAR === M && WK.ph !== 'free') && !VIC.on && !M.who && SH.solo(M.x, M.z, 60)) motoHome([M]);   // la que dejaste tirada vuelve al remolque cuando te vas lejos
    ambShow(A, dt, t); svCamillaPon(S);
  }
}
