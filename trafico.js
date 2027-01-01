'use strict';
// =====================================================================================
//  EL TRÁFICO Y LA GENTE DEL PASEO
//  Los coches y las motos dan vueltas por las calles (rutas.js) según la hora: todos los de la sala los ven en el mismo sitio.
//  Se les puede quitar el vehículo (pasa a ser uno de los de todos, compartir.js), chocar contra ellos (se desplazan, protestan
//  y siguen) y dar collejas a los que van a pie. Al chocar, el mobiliario sale despedido.
//  c.tra = es de la calle · c.onT = va circulando con su conductor · c.tt = por dónde va de su vuelta, en segundos
// =====================================================================================
const TRA = [], TR = (() => {
  const angDiff = (a, b) => { const d = (b - a) % TAU; return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d; };   // (el de viento.js aún no existe al cargar esto)
  const sel = l => l[Math.random() * l.length | 0], mod = (a, n) => ((a % n) + n) % n, ahora = () => Date.now() / 1000, V1 = V3(), Q1 = new T.Quaternion(), Q2 = new T.Quaternion(), M1 = new T.Matrix4(), S1 = V3();
  const LEJOS = IS_MOBILE ? 300 : 340, r2 = v => Math.round(v * 100) / 100;
  // ---- los pasos de cebra (urbe.js): centro, rumbo de la calle y media anchura. Se llega despacio y, si cruza alguien, se para antes de la línea
  const CRU = URB.D.cru.map(([x, z, d, w]) => ({ x, z, w, c: Math.cos(d), s: Math.sin(d), t: -1, oc: false }));
  const enPaso = (q, x, z, m) => { const dx = x - q.x, dz = z - q.z; return Math.abs(q.c * dx + q.s * dz) < 2.7 && Math.abs(-q.s * dx + q.c * dz) < q.w + m; };
  function ocupado(q) {
    if (q.t === GAME.t) return q.oc; q.t = GAME.t; q.oc = R.state === 'walk' && !inCar() && WK.ph !== 'pass' && WK.ph !== 'pier' && enPaso(q, R.x, R.z, 1.3) || CUERPO.some(f => f && f.w && f.w.cru && enPaso(q, f.x, f.z, 0.9));
    if (!q.oc) for (const id in NET.peers) { const s = NET.peers[id].st; if (s && s.p && s.s === 3 && !s.pa && !(s.j && s.j[14]) && enPaso(q, s.x, s.z, 1.3)) { q.oc = true; break; } } return q.oc;
  }
  // ---- los recorridos: puntos cada 2 m, y el tiempo a cada punto (en las curvas se va más despacio)
  function ruta(P, vm) {
    const n = P.length, v = P.map((p, i) => { const a = P[mod(i - 2, n)], b = P[(i + 2) % n], h1 = Math.atan2(p[1] - a[1], p[0] - a[0]), h2 = Math.atan2(b[1] - p[1], b[0] - p[0]); return Math.min(vm > 4.5 && URB.cls(...p) === 7 ? vm * 1.6 : vm, Math.sqrt(2.4 / Math.max(1e-3, Math.abs(angDiff(h1, h2)) / 4))); });
    const cr = []; for (const q of vm > 4.5 ? CRU : []) { let b = -1, bd = 2.2; P.forEach((p, i) => { const d = Math.abs(q.c * (p[0] - q.x) + q.s * (p[1] - q.z)); if (d < bd && enPaso(q, p[0], p[1], 0)) { const e = P[(i + 1) % n], h = Math.hypot(e[0] - p[0], e[1] - p[1]); if (Math.abs((e[0] - p[0]) * q.c + (e[1] - p[1]) * q.s) > 0.75 * h) cr.push([i, q, d]); } }); }
    for (const [i] of cr) for (let k = -3; k < 2; k++) v[mod(i + k, n)] = Math.min(v[mod(i + k, n)], 5);
    for (let k = 0; k < 2; k++) {
      for (let i = 2 * n; i--;) { const a = i % n, b = (i + 1) % n; v[a] = Math.max(1.6, Math.min(v[a], Math.sqrt(v[b] ** 2 + 2 * 1.8 * 2))); }
      for (let i = 0; i < 2 * n; i++) { const a = i % n, b = (i + 1) % n; v[b] = Math.min(v[b], Math.sqrt(v[a] ** 2 + 2 * 1.5 * 2)); }
    }
    const t = [0]; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; t.push(t[i] + Math.hypot(b[0] - a[0], b[1] - a[1]) / ((v[i] + v[(i + 1) % n]) / 2)); } const cs = cr.filter(([i, q, d]) => !cr.some(([a, b, e]) => b === q && Math.min(mod(a - i, n), mod(i - a, n)) < 5 && (e < d || e === d && a < i))).map(([i, q]) => ({ t: t[i], q, x: P[i][0], z: P[i][1] })); return { P, v, t, n, T: t[n], cs };
  }
  function en(r, tt) {   // dónde se está en el segundo tt de la vuelta: [x, z, rumbo, velocidad, curva]
    tt = mod(tt, r.T); let a = 0, b = r.n; while (b - a > 1) { const m = (a + b) >> 1; if (r.t[m] <= tt) a = m; else b = m; }
    const k = (tt - r.t[a]) / (r.t[a + 1] - r.t[a]), n = r.n, A = r.P[a], B = r.P[(a + 1) % n], h = i => { const p = r.P[mod(i - 1, n)], q = r.P[(i + 1) % n]; return Math.atan2(q[1] - p[1], q[0] - p[0]); }, h0 = h(a), dh = angDiff(h0, h(a + 1));
    return [lerp(A[0], B[0], k), lerp(A[1], B[1], k), h0 + dh * k, lerp(r.v[a], r.v[(a + 1) % n], k), dh / 2];
  }
  const par = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i] / 10, a[i + 1] / 10]); return o; };
  function lazoP(P, xa, xb, o1, o2) {   // ida por un lado del paseo y vuelta por el otro
    const f = o => along(P, 2, o).filter(q => q.x > xa && q.x < xb).map(q => [q.x, q.z]), A = f(o1), B = f(o2).reverse();
    const m = (p, q) => { const l = [], c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], r = Math.hypot(p[0] - c[0], p[1] - c[1]), a = Math.atan2(p[1] - c[1], p[0] - c[0]); for (let i = 1; i < 4; i++) l.push([c[0] + r * Math.cos(a - i * Math.PI / 4), c[1] + r * Math.sin(a - i * Math.PI / 4)]); return l; };
    return [...A, ...m(A[A.length - 1], B[0]), ...B, ...m(B[B.length - 1], A[0])];
  }
  const RT = {}; for (const [k, v] of Object.entries({ paseo: 7, canet: 8.5, centro: 8, pista: 8, puerto: 9, nautico: 5 })) RT[k] = ruta(par(RUTAS[k]), v);
  RT.patC = ruta(lazoP(URB.pc, -1560, -690, 2.7, -0.7), 4.2); RT.patP = ruta(lazoP(URB.pp, 760, 1135, 3, -0.9), 4.2);

  // =====================================================================================
  //  LA GENTE: quien va en moto o en patinete, quien pasea y a quien le quitas el coche
  // =====================================================================================
  const OSC = [0.02, 0.014, 0.01], CAS = [0.09, 0.045, 0.02], NEGR = [0.012, 0.014, 0.018];
  const LOOK = [   // la ropa: como la de los puestos (psViste)
    { top: [0.012, 0.02, 0.075], bot: [0.012, 0.02, 0.075], raya: [0.29, 0.355, [0.55, 0.03, 0.03]], face: 'soc', src: 'kai', hair: OSC, tz: [0.62, 0.5, 0.42], afro: 1, rinon: 1, sz: [0.98, 0.98] },
    { top: [0.6, 0.6, 0.57], bot: [0.02, 0.035, 0.08], face: 'pol2', src: 'leo', hair: CAS, sz: [1.03, 1.01] },
    { top: [0.32, 0.03, 0.03], bot: [0.09, 0.075, 0.05], face: 'nico', src: 'kai', hair: OSC, lad: 1, sz: [0.97, 0.98] },
    { top: [0.03, 0.12, 0.07], bot: NEGR, face: 'pol3', src: 'leo', gorra: 0x23262a, sz: [1.05, 1.03] },
    { top: [0.75, 0.32, 0.02], bot: [0.02, 0.035, 0.08], face: 'kai', src: 'kai', hair: [0.2, 0.11, 0.04], sz: [1, 1] },
    { top: [0.03, 0.09, 0.3], bot: [0.25, 0.22, 0.17], face: 'pol4', src: 'leo', gorra: 0xe9e5da, sz: [0.98, 0.97] },
    { top: [0.04, 0.04, 0.045], bot: [0.03, 0.05, 0.11], face: 'leo', src: 'leo', hair: OSC, lad: 1, tz: [0.7, 0.58, 0.5], sz: [1.02, 1.02] },
    { top: [0.28, 0.4, 0.5], bot: [0.12, 0.1, 0.08], face: 'pol1', src: 'kai', hair: [0.3, 0.29, 0.28], sz: [1.04, 0.99] },
  ];
  function colgar(f, hueso, partes, rug = 1) {   // algo cosido a un hueso, medido con el cuerpo derecho
    const inn = f.h.root, b = f.h.b[hueso]; if (!b) return null; const g = new T.Mesh(mergeParts(partes), MAT(0xffffff, rug, 0, { vertexColors: true }));
    inn.updateMatrixWorld(true); g.castShadow = true; g.position.copy(inn.worldToLocal(b.getWorldPosition(V3()))); inn.add(g); inn.updateMatrixWorld(true); b.attach(g); return g;
  }
  function monta(w, extra) {   // el cuerpo con su ropa, y lo suyo: el pelo a lo afro y la riñonera cruzada
    const f = psBuild({ k: 'bot', ...w, ...extra }); if (!f) return null;
    if (w.afro) {
      const P = [], n = 90; for (let i = 0; i < n; i++) { const y = 1 - 1.55 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996, x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > 0.42 && y < 0.42 || y < -0.3 && z > -0.1) continue; P.push([new T.IcosahedronGeometry(0.04 + 0.012 * ((i * 7) % 5) / 5, 1), i % 3 ? 0x1d1510 : 0x2a1e16, [x * 0.125, 0.088 + y * 0.13, z * 0.13 - 0.012], [i, i * 2, 0]]); }
      P.push([new T.SphereGeometry(0.12, 14, 10, 0, TAU, 0, 1.45), 0x17110d, [0, 0.085, -0.018]]); colgar(f, 'Head', P);
    }
    if (w.rinon) {
      const k = ['Spine2', 'Spine1', 'Spine'].find(q => f.h.b[q]); if (k) colgar(f, k, [[new T.TorusGeometry(0.215, 0.012, 6, 30), 0x15171a, [0, 0.03, 0.015], [Math.PI / 2 - 0.12, 0.72, 0], [0.98, 0.72, 1.6]], [new T.CapsuleGeometry(0.055, 0.13, 4, 12), 0x1b1d21, [0.02, 0.05, 0.185], [0, 0, Math.PI / 2 - 0.55], [1, 1, 0.7]], [new T.BoxGeometry(0.15, 0.006, 0.008), 0x9a9da2, [0.012, 0.066, 0.224], [0, 0, -0.55]]], 0.7);
    }
    return f;
  }
  const habla = (f, l, s = 2.6) => { if (f.lt > 0.6 && f.label) return; psSay(f, Array.isArray(l) ? sel(l) : l, s); };
  const rotulo = (f, x, y, z, dt) => { if (!f.label) return; f.lt -= dt; f.label.visible = f.lt > 0; if (f.lt > 0) { const s = clamp(Math.hypot(camera.position.x - x, camera.position.z - z) / 9, 0.75, 2.4); f.label.position.set(x, y, z); f.label.scale.set(3.6 * s, 0.45 * s, 1); } };
  const AY = ['¡Ay, mi nariz!', '¿Pero tú de qué vas?', '¡Menuda mano tienes!', '¡Eh, que no he hecho nada!', '¡Esa te la guardo!', '¡Quieto, manos largas!', '¡Que llamo a la policía!'], MIO = ['¡EH, QUE ES MÍO!', '¡Vuelve aquí!', '¡Para, para!', '¡Que lo estoy pagando!'];
  const GOLPE = ['¡Mira por dónde vas!', '¡Pero hombre!', '¡El parachoques!', '¿Tienes seguro?', '¡Vaya golpe!'], QUITA = ['¡Cuidado!', '¡Loco!', '¡Que estoy aquí!', '¡Uy, por poco!'];
  // postura del que ha recibido: cabeza adelante y mano al cogote; y la del que protesta, con el puño en alto
  function pose(f, h, t) {
    if (f.man > 0) { VID.manos(clamp(f.man * 2, 0, 1) * clamp((5 - f.man) * 3, 0, 1)); return; }
    if (f.go > 0) {
      const k = clamp(f.go / 0.4, 0, 1) * clamp((1.9 - f.go) / 0.12, 0, 1), a = clamp((f.go - 1.4) / 0.4, 0, 1); for (const v of [J.ch, J.hd, J.sF, J.sB, J.aF, J.eF, J.eB]) { v.z += 0.1 * k * (0.4 + a); v.y -= 0.03 * k; } J.hd.z += 0.07 * k * (0.3 + a); J.hd.y -= 0.05 * k * (0.3 + a);
      J.aB.lerp(V1.set(J.hd.x - 0.05, J.hd.y - 0.09, J.hd.z - 0.13), k); J.eB.lerp(V1.set(J.sB.x - 0.2, J.hd.y - 0.06, J.hd.z + 0.02), k); J.gB = 0.2;
    } else if (f.pro > 0) { const k = clamp(f.pro / 0.3, 0, 1), y = J.sB.y - 1.44; J.aB.lerp(V1.set(-0.33, 1.74 + y + 0.09 * Math.sin(t * 13), J.sB.z + 0.2), k); J.eB.lerp(V1.set(-0.42, 1.42 + y, J.sB.z + 0.05), k); J.gB = lerp(J.gB, 1, k); }
  }
  const pisa = (x, z) => { const c = groundC(x, z); return c !== G_.BUILD && c !== G_.ROCK && c !== G_.BASIN && groundH(x, z) > -0.35 && !urbSolid(x, z); };
  const anda = (f, a, s) => { const x = f.x + Math.cos(a) * s, z = f.z + Math.sin(a) * s; if (!pisa(x, z)) return false; f.x = x; f.z = z; return true; };
  function esquiva(f, dt) {   // tu coche contra f (lo que tenga x, z): lo que se aparta en este fotograma y si va con prisa, o nada
    if (WK.ph !== 'drive' || CAR.K.ski || Math.abs(CAR.x - f.x) > 32 || Math.abs(CAR.z - f.z) > 32) return null;
    const c = CAR, [a, b] = carLocal(f.x, f.z), v = Math.abs(c.v), g = c.v < 0 ? -1 : 1, W = c.K.w + 0.5, L = c.K.l + 0.4, h = Math.cos(c.h), s = Math.sin(c.h);
    f.jig = Math.max(0, (f.jig || 0) - dt);
    if (!f.jig) f.js = b < 0 ? -1 : 1;
    const viene = v > 2.5 && a * g > -c.K.l && a * g < c.K.l + 2 + v * 0.9 && Math.abs(b) < W + 0.8, toca = Math.abs(a) < L && Math.abs(b) < W;
    if (!viene && !toca) return null;
    if (viene && !f.jig) { f.jig = 0.7; if (f.inn) habla(f, QUITA); }
    let m = 0;
    for (const lado of [f.js, -f.js]) {   // si por ese lado hay una pared, por el otro
      m = (viene ? 6.5 : 0) * dt;
      if (toca) m = Math.max(m, Math.min(W - b * lado, (v > 3.4 ? 26 : 9) * dt));
      m *= lado;
      if (pisa(f.x - s * m, f.z + h * m)) { f.js = lado; return [-s * m, h * m, viene]; }
    }
    return null;
  }
  function aparta(f, dt) {   // si se le viene encima un coche, salta a un lado: a nadie se le atropella
    const q = esquiva(f, dt);
    if (!q) return false;
    f.x += q[0];
    f.z += q[1];
    psTurn(f, Math.atan2(q[1], q[0]), dt, 11);
    f.sp = lerp(f.sp, q[2] ? 4.4 : 0.8, clamp(dt * 9, 0, 1));
    return true;
  }
  // ---- los que pasean: uno cada pocos metros por los dos paseos, y de cada tres, uno por la orilla. Cada cuerpo se reutiliza lejos
  const NB = IS_MOBILE ? 5 : 8, PASEO = [], CUERPO = [], VISTO = IS_MOBILE ? 75 : 110;
  for (const [P, xa, xb, off] of [[URB.pc, -1690, -680, 0.9], [URB.pp, 745, 1500, 0.5]]) {
    const L = along(P, 2, off).filter(q => q.x > xa && q.x < xb), n = Math.floor(L.length / 14); for (let i = 0; i < n; i++) { const k = PASEO.length, sea = k % 3 === 2 && Math.abs(L[i * 14].x + 700) > 90; PASEO.push({ k, sp: 0.95 + 0.3 * ((k * 0.618) % 1), f: null, Q: L.slice(Math.max(0, i * 14 - 14), i * 14 + 15).map((q, j) => sea ? [q.x, shoreZ(q.x) + 2.6 + 0.8 * Math.sin(j * 0.7 + k)] : [q.x, q.z + (k % 5) * 0.22]) }); }
  }
  // y los que cruzan por los pasos por donde circulan coches: de una acera a la otra y vuelta
  for (const q of new Set(Object.values(RT).flatMap(r => r.cs.map(c => c.q)))) {
    const en2 = (a, b) => [q.x + q.c * a - q.s * b, q.z + q.s * a + q.c * b], B = q.w + 1.2, ok = p => pisa(...p) && URB.cls(...p) !== 1, L = [], lado = s => { for (const g of [1, -1]) for (let m = 10; m > 1; m -= 2) { let v = true; for (let a = 0; a <= m; a++) if (!ok(en2(a * g, s * B))) { v = false; break; } if (v) return m * g; } return 0; };
    if (!ok(en2(0, B)) || !ok(en2(0, -B))) continue; const a = lado(-1), b = lado(1), V = [en2(a, -B), en2(0, -B), en2(0, B), en2(b, B)]; for (let i = 0; i < 3; i++) { const d = Math.hypot(V[i + 1][0] - V[i][0], V[i + 1][1] - V[i][1]), n = Math.round(d / 2); for (let j = 0; j < n; j++) L.push([lerp(V[i][0], V[i + 1][0], j / n), lerp(V[i][1], V[i + 1][1], j / n)]); } L.push(V[3]);
    if (L.length > 4) PASEO.push({ k: PASEO.length, sp: 1.15, f: null, cru: q, Q: L });
  }
  function deAqui(w) { const L = (w.Q.length - 1) * 2, d = mod(ahora() * w.sp + w.k * 31.7, 2 * L), s = d < L ? d : 2 * L - d, i = Math.min(w.Q.length - 2, Math.floor(s / 2)), u = s / 2 - i, A = w.Q[i], B = w.Q[i + 1]; return [lerp(A[0], B[0], u), lerp(A[1], B[1], u), Math.atan2(B[1] - A[1], B[0] - A[0]) + (d < L ? 0 : Math.PI)]; }
  let esp = 0; const puede = () => { if (esp > 0 || !(RIDERS.kai || RIDERS.leo)) return false; esp = 9; return true; };   // un cuerpo nuevo cada pocos fotogramas, para que no dé tirones
  function gente(dt, t) {
    const cx = camera.position.x, cz = camera.position.z, use = {};
    for (const w of PASEO) { const p = deAqui(w), f = w.f, d = Math.hypot((f ? f.x : p[0]) - cx, (f ? f.z : p[1]) - cz), i = w.k % NB; if (f && d > VISTO + 12) { w.f = null; f.w = null; } else if (!f && d < VISTO && (!use[i] || d < use[i][0])) use[i] = [d, w, p]; }
    for (const i in use) { const [, w, p] = use[i]; let f = CUERPO[i]; if (f && f.w) continue; if (!f) { if (!puede()) continue; f = CUERPO[i] = monta(LOOK[(i * 3 + 1) % LOOK.length], { pose }); if (!f) continue; } w.f = f; f.w = w; VID.limpia(f); PEL.limpia(f); Object.assign(f, { x: p[0], z: p[1], a: p[2], sp: w.sp, go: 0, pro: 0, lt: 0, nc: 0, lad: 0, sl: 0 }); }
    for (const f of CUERPO) if (f) {
      if (!f.w) { f.inn.visible = false; if (f.label) f.label.visible = false; continue; } f.inn.visible = true; f.go = Math.max(0, f.go - dt); f.pro = Math.max(0, f.pro - dt); f.par = Math.max(0, (f.par || 0) - dt);
      const w = f.w, p = deAqui(w), dx = p[0] - f.x, dz = p[1] - f.z, d = Math.hypot(dx, dz), n = Math.hypot(R.x - f.x, R.z - f.z), aTi = Math.atan2(R.z - f.z, R.x - f.x);
      if (PEL.rea(f, dt) || aparta(f, dt)); else if (f.par > 0) f.sp = 0; else if (f.go > 0) {
        if (f.go > 1.45) { anda(f, f.ca, 1.7 * dt); f.sp = 1.7; } else { f.sp = lerp(f.sp, 0, clamp(dt * 8, 0, 1)); if (f.go < 1) psTurn(f, aTi, dt, 6); }
        if (f.go < 0.05) f.pro = 1.6;
      } else if (f.pro > 0 || f.sl > 0) { f.sp = lerp(f.sp, 0, clamp(dt * 8, 0, 1)); psTurn(f, aTi, dt, 6); } else if (d > 45) { f.x = p[0]; f.z = p[1]; }
      else {   // sigue su camino; si se ha quedado atrás aprieta el paso, y rodea lo que haya
        const de = d < 0.6, a = de ? p[2] : Math.atan2(dz, dx); f.ck = (f.ck || 0) - dt; if (f.ck <= 0) { f.ck = 0.5; f.ob = OBST.filter(o => Math.abs(o[0] - f.x) < 6 && Math.abs(o[1] - f.z) < 6 && o[2] > 0 && o[2] < 2.2); }
        let lad = 0; for (const o of [...f.ob, ...(n < 5 && R.state === 'walk' ? [[R.x, R.z, 0.35]] : [])]) { const ox = o[0] - f.x, oz = o[1] - f.z, u = Math.cos(a) * ox + Math.sin(a) * oz, l = -Math.sin(a) * ox + Math.cos(a) * oz, r = o[2] + 0.4; if (u > -r && u < 2 + r && Math.abs(l) < r) lad += (l > 0 ? -1 : 1) * (r - Math.abs(l) + 0.15) * clamp(1.6 - u / 2, 0.3, 1.4); }
        f.lad = lerp(f.lad, clamp(lad, -1.3, 1.3), clamp(dt * 5, 0, 1)); const vel = clamp(w.sp * (de ? clamp(1 + Math.cos(p[2]) * dx + Math.sin(p[2]) * dz, 0, 1.5) : 1.25 + d * 0.12), 0, 3.6);
        f.sp = lerp(f.sp, vel, clamp(dt * 4, 0, 1)); psTurn(f, a + f.lad, dt, 4.5); anda(f, f.a, f.sp * dt); if (de && Math.abs(f.lad) < 0.05) { f.x += dx * dt; f.z += dz * dt; }
        if (n < 7 && !f.hola && R.state === 'walk') { f.hola = true; if (Math.random() < 0.5) habla(f, ['¡Buenas!', '¡Hola!', 'Qué día más bueno', '¿Hay viento hoy?', '¡Vaya playa!'], 2); } else if (n > 40) f.hola = false;
      }
      pinta(f, dt, t);
    }
    for (const f of ECH) if (f.est) echado(f, dt, t); PEL.vivos(dt, t);
  }
  function pinta(f, dt, t) {
    const d = Math.hypot(camera.position.x - f.x, camera.position.z - f.z); f.sk++; if (f.sl > 0) { f.sl += dt * 1.9; if (f.sl > 1) f.sl = 0; }
    if (d > 55 && f.sk % 3) { f.inn.position.x = f.x; f.inn.position.z = f.z; } else psPose(f, d > 55 ? dt * 3 : dt, t); rotulo(f, f.x, f.inn.position.y + 2.1, f.z, dt);
  }

  // ---- a quien le quitas el coche: baja por el otro lado, protesta, corre un poco detrás y se queda allí
  const ECH = [];
  function echa(c) {
    let f = c.rid; const s = c === CAR ? -(CAR.side || 1) : -1, C = CAR; CAR = c; let [x, z] = carPt(c.K.door[0], s * (c.K.door[1] + 0.25)); if (!pisa(x, z)) [x, z] = carPt(-c.K.l - 0.7, 0); CAR = C;
    if (f) c.rid = null; else { f = ECH.find(q => !q.est); if (!f && ECH.length > 2) f = ECH[0]; if (!f) f = monta(LOOK[1 + (c.quien || 0) % 7], { pose }); if (!f) return; }
    if (!ECH.includes(f)) ECH.push(f); VID.limpia(f); PEL.limpia(f); Object.assign(f, { c, est: 'fuera', te: 0, x, z, a: Math.atan2(c.z - z, c.x - x), sp: 0, go: 0, pro: 2.4, lt: 0, nc: 0, sl: 0 }); f.inn.visible = true; habla(f, MIO, 2.8);
  }
  function echado(f, dt, t) {
    f.te += dt; const c = f.c, d = Math.hypot(camera.position.x - f.x, camera.position.z - f.z), n = Math.hypot(c.x - f.x, c.z - f.z), m = Math.hypot(R.x - f.x, R.z - f.z); f.go = Math.max(0, f.go - dt); f.pro = Math.max(0, f.pro - dt);
    if (f.te > 1 && c.onT || f.te > 25 && d > 70 || d > 260) { f.est = null; f.inn.visible = false; if (f.label) f.label.visible = false; return; }
    if (f.zira && !(f.zp > 0 || f.zh > 0) && m < 4.5 && PEL.alcance()) PEL.enfada(f);
    if (PEL.rea(f, dt) || aparta(f, dt)); else if (f.go > 0) { f.sp = f.go > 1.45 ? 1.5 : 0; if (f.go > 1.45) anda(f, f.ca, 1.6 * dt); }
    else if (f.te > 1.4 && f.te < 9 && n > 3.2 && n < 45) { psTurn(f, Math.atan2(c.z - f.z, c.x - f.x), dt, 6); f.sp = lerp(f.sp, 3.9, clamp(dt * 3, 0, 1)); anda(f, f.a, f.sp * dt); f.pro = 0.3; if (Math.random() < dt * 0.5) habla(f, MIO); }
    else { f.sp = lerp(f.sp, 0, clamp(dt * 5, 0, 1)); psTurn(f, Math.atan2((m < n ? R.z : c.z) - f.z, (m < n ? R.x : c.x) - f.x), dt, 5); if (Math.random() < dt * 0.12 && m < 20) { f.pro = 1.5; habla(f, ['¡Devuélvemelo!', 'Llamaré al seguro...', '¡Y ahora me toca andar!', '¡Que tengo prisa!']); } }
    f.inn.visible = d < 160; if (f.inn.visible) pinta(f, dt, t);
  }

  // =====================================================================================
  //  LOS VEHÍCULOS QUE CIRCULAN
  // =====================================================================================
  const K = { rally: COCHES.KC('cinco', 'COCHE DE RALLY', [24, 5, 13], 'rally', 6.4), cinco: COCHES.KC('cincoB', 'COCHE', [18, 5, 10], 'coche', 4.4), quince: COCHES.KC('quince', 'FURGONETA', [16, 5, 9.5], 'coche', 3.6, 'LA'), escolta: COCHES.KC('escolta', 'DEPORTIVO', [23, 5, 11], 'coche', 5.6), trasera: { ...COCHES.KC('trasera', 'BERLINA', [27, 5, 12], 'rally', 6.8, 'LA'), rwd: true }, berli: COCHES.KC('berli', 'FURGONETA', [18, 5, 10], 'coche', 4, 'LA'), cupe: CUPE.K, ...COCHES.K2 };
  const LIS = [   // [modelo, color, recorrido, por dónde empieza (0 a 1), quién]. El orden es su número en la sala: los nuevos, al final
    ['rally', 0xf4f4f1, 'paseo', 0.02, 0], ['vesp', 0xb3262a, 'paseo', 0.36, 4], ['quince', 0xeef0ee, 'paseo', 0.68, 3],
    ['escolta', 0xf1f2f2, 'canet', 0.1, 1], ['berli', 0x5d6b75, 'canet', 0.42, 2], ['moto', 0x1d4f9c, 'canet', 0.74, 6],
    ['cinco', 0x3a77a8, 'centro', 0.2, 2], ['quince', 0xc9b27a, 'centro', 0.7, 0],
    ['moto', 0xb01f1f, 'pista', 0.05, 3], ['berli', 0xe9ebeb, 'pista', 0.38, 0], ['vesp', 0x2f6f4a, 'pista', 0.7, 7],
    ['escolta', 0x9c1b1f, 'puerto', 0.04, 2], ['cinco', 0xd8a823, 'puerto', 0.3, 1], ['vesp', 0x2c4f86, 'puerto', 0.55, 5], ['moto', 0x23262a, 'puerto', 0.8, 1],
    ['mini', 0xd8451f, 'nautico', 0.1, 4], ['mini', 0x2a8f5a, 'nautico', 0.6, 2],
    ['patin', 0x8e9499, 'patC', 0.12, 0], ['patin', 0x2b2e33, 'patC', 0.6, 6], ['patin', 0x8e9499, 'patP', 0.2, 0], ['patin', 0xd9dcde, 'patP', 0.7, 5],
    ['trasera', 0xf4f5f5, 'paseo', 0.52, 6], ['trasera', 0xb3201f, 'canet', 0.58, 1], ['trasera', 0x1a1c20, 'puerto', 0.18, 3],   // las de tracción trasera
    ['cupe', 0, 'paseo', 0, 0, CUPE.CASA],   // el de derrapes: aparcado, para quien lo quiera
    ...URB.cup.map(q => ['cupe', 0, 'paseo', 0, 0, q]),   // y unos cuantos más por las avenidas
  ];
  const MESH = { rally: 'cinco', cinco: 'cincoB' };
  // ficha, modelo, recorrido, por dónde empieza, quién la lleva y, si está aparcada, su sitio
  function mete(K_, m, r, fase, quien, casa) {
    const rt = RT[r], p = en(rt, ahora() + fase * rt.T), c = mkCar({ x: p[0], z: p[1], h: p[2] }, K_); Object.assign(c, { tra: true, onT: true, ruta: rt, fase, quien, i: TRA.length, tt: ahora() + fase * rt.T, fr: 1, ox: 0, oz: 0, oh: 0, bx: 0, bz: 0, bh: 0, bt: 0, dw: 0, wt: 0, lean: 0, m }); c.m.g.visible = false; if (casa) Object.assign(c, { ...casa, vh: casa.h, onT: false, casa }); TRA.push(c); CARS.push(c); if (casa) { const C = CAR; CAR = c; settleCar(-1); CAR = C; }
    return c;
  }
  for (const [k, col, r, fase, quien, casa] of LIS) {
    mete(K[k], k === 'cupe' ? CUPE.haz() : K[k].bike ? COCHES.dos(k, col) : COCHES.haz(MESH[k] || k, col, quien), r, fase, quien, casa);
  }
  function sitio(c) {   // por dónde se vuelve a meter en su ruta uno que han dejado tirado
    const r = c.ruta; let b = null, m = 1e9;
    for (let t = 0; t < r.T; t++) { const p = en(r, t), d = Math.abs(Math.hypot(p[0] - c.x, p[1] - c.z) - 9); if (d < m) { m = d; b = { x: p[0], z: p[1], h: p[2], tt: t }; } }
    return b;
  }
  const masa = k => k.pie ? 0.18 : k.bike ? 0.3 : k.quad ? 0.4 : k.cap ? 1.4 : 1;
  function bocina(d, gr) {
    if (!SFX.ctx || !SFX.on || d > 60) return; const c = SFX.ctx, t = c.currentTime, g = c.createGain(), v = 0.09 * (1 - d / 60) ** 2; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.setValueAtTime(v, t + 0.22); g.gain.linearRampToValueAtTime(0.0001, t + 0.3); g.connect(SFX.master);
    for (const f of gr ? [410, 515] : [690, 820]) { const o = c.createOscillator(), l = c.createBiquadFilter(); o.type = 'square'; o.frequency.value = f; l.type = 'lowpass'; l.frequency.value = 1900; o.connect(l); l.connect(g); o.start(t); o.stop(t + 0.32); }
  }
  const tres = (q, X, Z, H) => { const w = q.K.w, L = Math.max(0, q.K.l - w); return [-1, 0, 1].map(k => [X + Math.cos(H) * L * k, Z + Math.sin(H) * L * k, w, k * L]); };
  function roce(c, x, z, h, o) {   // dos vehículos: cuánto se meten uno en otro, con tres círculos por cada uno → [penetración, nx, nz, palanca]
    let b = null; for (const p of tres(c, x, z, h)) for (const q of tres(o, o.x, o.z, o.h)) { const dx = q[0] - p[0], dz = q[1] - p[1], d = Math.hypot(dx, dz) || 0.01, e = p[2] + q[2] - d; if (e > 0 && (!b || e > b[0])) b = [e, dx / d, dz / d, q[3]]; } return b;
  }
  const cabe = (c, x, z, h) => { const a = Math.cos(h), b = Math.sin(h); for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 0]]) if (!pisa(x + a * u * c.K.l - b * v * c.K.w, z + b * u * c.K.l + a * v * c.K.w)) return false; return true; };
  function golpea(c, vx, vz, w) {   // recibe un golpe: sale desplazado, el conductor protesta y al rato sigue
    c.bx = (c.bx || 0) + vx; c.bz = (c.bz || 0) + vz; c.bh = clamp((c.bh || 0) + w, -3, 3); const v = Math.hypot(vx, vz); if (!c.tra || !c.onT) return; c.bt = 2.4;
    if (v > 1.2) { const d = Math.hypot(c.x - R.x, c.z - R.z); if (d < 45) { habla(c.rid || c, GOLPE); if (c.rid) c.rid.pro = 1.8; bocina(d, !c.K.bike); } }
  }
  function resbala(c, dt, x, z, h) {   // lo que se mueve por el golpe, frenando contra el suelo; no atraviesa nada
    const v = Math.hypot(c.bx, c.bz); if (v < 0.02 && Math.abs(c.bh) < 0.02) { c.bx = c.bz = c.bh = 0; return null; }
    const vx = c.bx * dt, vz = c.bz * dt, k = Math.max(0, v - 6.5 * dt) / Math.max(v, 1e-3); c.bh *= Math.exp(-3.5 * dt); if (!cabe(c, x + vx, z + vz, h + c.bh * dt) && cabe(c, x, z, h)) { c.bx *= -0.25; c.bz *= -0.25; c.bh *= 0.5; return null; }
    c.bx *= k; c.bz *= k; if (v > 2 && Math.random() < dt * 20) emit(x, groundH(x, z) + 0.1, z, Math.random() - 0.5, 0.7, Math.random() - 0.5, 0.35, 0.6); return [vx, vz, c.bh * dt];
  }
  // tú contra los demás vehículos y contra los muebles (lo llama updateJeep antes de moverte)
  function tira(c, vx, vz) {   // quien va en c (moto, patinete o bici) se cae, y ella queda tumbada para quien la quiera
    const v = Math.hypot(vx, vz);
    c.n = (c.n || 0) + 1;
    c.used = true;
    if (c.tra && c.onT) coge(c); else echa(c);
    Object.assign(c, { tum: true, bx: vx * 0.7, bz: vz * 0.7, bh: (Math.random() - 0.5) * 3 });
    const f = ECH.find(q => q.est && q.c === c);
    sfxThump(75, 0.5, 0.2);
    sfxBurst(0.2, 2600, 400, 0.25);
    if (!f) return;
    PEL.limpia(f);
    f.te = 9;
    f.zira = 1;
    VID.tumba(f, Math.atan2(vz, vx), Math.max(3, v), 7);
  }
  const empuja = o => !(o.K.ski || o.pol || o.npc || o.who);
  function choca(dt) {
    const c = CAR, vx = Math.cos(c.vh) * c.v, vz = Math.sin(c.vh) * c.v; c.cg = Math.max(0, (c.cg || 0) - dt);
    for (const o of CARS) {
      if (o === c || !empuja(o) || Math.abs(o.x - c.x) > 7 || Math.abs(o.z - c.z) > 7) continue; const q = roce(c, c.x + vx * dt, c.z + vz * dt, c.h, o); if (!q) continue;
      const [e, nx, nz, pl] = q, mA = masa(c.K), mB = masa(o.K), ov = o.onT && !o.bt ? o.v : 0, rel = (vx - (o.bx || 0) - Math.cos(o.h) * ov) * nx + (vz - (o.bz || 0) - Math.sin(o.h) * ov) * nz;
      if (rel > 4.5 && o.K.bike && o.tra && o.onT) {   // un golpe fuerte a uno que va en moto o en patinete: al suelo, y la moto se queda ahí
        const I = rel * 1.2 / (mA + mB);
        tira(o, nx * I * mA, nz * I * mA);
        c.v *= 1 - 0.3 * mB / (mA + mB);
        continue;
      }
      if (rel > 0.25) {
        const I = rel * 1.2, kb = I * mA / (mA + mB), w = (Math.cos(o.h) * nz - Math.sin(o.h) * nx) * pl * kb * 0.28; golpea(o, nx * kb, nz * kb, w); c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), 0.75 * I * mB / (mA + mB) * Math.abs(Math.cos(c.vh) * nx + Math.sin(c.vh) * nz)); if (rel > 1.5) { const f = rel * 0.5 * mB / (mA + mB); bota(-nx * f, -nz * f, (Math.cos(c.h) * nz - Math.sin(c.h) * nx) * -Math.min(0.7, rel * 0.05)); }
        if (!c.cg) { c.cg = 0.35; const f = clamp(rel / 9, 0.12, 1); sfxThump(62, 0.55 * f, 0.22); sfxBurst(0.16 + 0.2 * f, 2600, 220, 0.3 * f); if (rel > 5) sfxBurst(0.3, 6500, 1800, 0.1 * f); if (o.tra && o.onT) manda('g', CARS.indexOf(o), r2(nx * kb), r2(nz * kb), r2(w)); }
        if (!o.onT) { o.n = (o.n || 0) + 1; o.used = true; o.dejado = 0; }
      }
      const s = e * 0.5 + 0.01; if (o.onT) { o.ox += nx * s; o.oz += nz * s; } else if (cabe(o, o.x + nx * s, o.z + nz * s, o.h)) { o.x += nx * s; o.z += nz * s; } if (cabe(c, c.x - nx * s, c.z - nz * s, c.h)) { c.x -= nx * s; c.z -= nz * s; } else if (e > 0.15) for (const g of [0.6, -0.6, 1.1, -1.1, 1.57, -1.57]) { const X = -(nx * Math.cos(g) - nz * Math.sin(g)), Z = -(nz * Math.cos(g) + nx * Math.sin(g)); if (cabe(c, c.x + X * s, c.z + Z * s, c.h)) { c.x += X * s; c.z += Z * s; break; } }   // encajonado contra algo: por un lado
    }
    muebles(c, vx, vz, dt);
  }
  // ---- cada fotograma, uno que circula
  function circula(c, dt, t) {
    const d = Math.hypot(camera.position.x - c.x, camera.position.z - c.z), r = c.ruta, ob = mod(ahora() + c.fase * r.T, r.T), lej = c.K.bike ? Math.min(LEJOS, 170) : LEJOS;
    if (d > lej + 40 && !c.bt) { c.tt = ob; const p = en(r, ob); Object.assign(c, { x: p[0], z: p[1], h: p[2], vh: p[2], v: p[3], fr: 1, ox: 0, oz: 0, oh: 0, dw: 0, wt: 0 }); c.m.g.visible = false; if (c.rid) c.rid.inn.visible = false; if (c.label) c.label.visible = false; return; }
    c.m.g.visible = d < lej; let dif = mod(ob - c.tt + r.T / 2, r.T) - r.T / 2; if (Math.abs(dif) > 60 && d > 120) { c.tt = ob; dif = 0; }
    const p = en(r, c.tt), cs = Math.cos(p[2]), sn = Math.sin(p[2]); let quiero = 1, dw = 0, blq = null; c.bt = Math.max(0, c.bt - dt);
    // lo que tiene delante: otro vehículo, alguien a pie, o tú aparcado en medio (y entonces, al rato, te rodea)
    const mira = (x, z, l, w, quien, fijo) => {
      const dx = x - c.x, dz = z - c.z, u = cs * dx + sn * dz, q = -sn * dx + cs * dz, ln = c.K.l + l; if (u < 0.2 || u > ln + 7 + c.v * 1.1) return;
      if (Math.abs(q) < c.K.w + w + 0.3) { const k = clamp((u - ln - 1.1) / (2 + c.v * 0.8), 0, 1); if (k < quiero) { quiero = k; blq = quien; } }
      if (fijo && c.wt > 2.6 && Math.abs(q) < c.K.w + w + 1.2) { const g = c.K.w + w + 0.5; dw = q > -0.4 ? c.dw + q - g : c.dw + q + g; }
    };
    for (const o of CARS) if (o !== c && !o.hid && (!o.npc || o.ctl) && Math.abs(o.x - c.x) < 20 && Math.abs(o.z - c.z) < 20) {
      const al = Math.cos(o.h - p[2]), l = Math.abs(al) > 0.7 ? o.K.l : o.K.w * 1.2, w = Math.abs(al) > 0.7 ? o.K.w : o.K.l * 0.9; if (o.tra && o.onT) { if ((c.wt < 5 || o.ced) && !(o.i > c.i && al < 0.5 && c.wt > 1.5)) mira(o.x, o.z, l, w, 0, o.bt > 0); } else mira(o.x, o.z, l, w, o, Math.abs(o.v) < 0.5);
    }
    if (R.state === 'walk' && !inCar() && WK.ph !== 'pass' && WK.ph !== 'pier') {
      mira(R.x, R.z, 0.35, 0.45, R, true); const n = Math.hypot(R.x - c.x, R.z - c.z); c.pa = n < c.K.l + 2.1 && (c.pc || 0) < 7; c.pc = n > 14 ? 0 : (c.pc || 0) + (c.pa ? dt : 0); if (c.pa) quiero = 0;   // si te arrimas, para un momento: puedes quitárselo
      const C = CAR; CAR = c; const [a, b] = carLocal(R.x, R.z), W = c.K.w + 0.28; if (Math.abs(a) < c.K.l + 0.25 && Math.abs(b) < W && WK.ph === 'free') { const [x, z] = carPt(a, (b < 0 ? -1 : 1) * W); if (pisa(x, z)) { R.x = x; R.z = z; } } CAR = C;
    }
    if (c.K.pie) for (const f of CUERPO) if (f && f.w && Math.abs(f.x - c.x) < 9 && Math.abs(f.z - c.z) < 9) mira(f.x, f.z, 0.3, 0.25, 0, true);
    for (const id in NET.peers) { const s = NET.peers[id].st; if (s && s.p && s.s === 3 && !s.pa && !(s.j && s.j[14]) && Math.abs(s.x - c.x) < 14 && Math.abs(s.z - c.z) < 14) mira(s.x, s.z, 0.35, 0.45, R, true); }
    let ced = false, occ = false; for (const q of r.cs) {   // alguien cruzando: se para antes de la línea y espera
      if (mod(q.t - c.tt, r.T) > 9) continue; const u = cs * (q.x - c.x) + sn * (q.z - c.z) - c.K.l; if (u < 1.2 || u > 24 || !ocupado(q.q)) continue; const k = clamp((u - 3.5) / (2 + c.v * 0.8), 0, 1); occ = true; if ((c.tc || 0) < 16) { ced = true; if (k < quiero) { quiero = k; blq = null; } }
    }
    c.ced = ced; c.tc = occ ? (c.v < 0.4 ? (c.tc || 0) + dt : c.tc || 0) : 0; if (dw && !ced) quiero = Math.max(quiero, 0.35); if (c.bt || c.alto > GAME.t) quiero = 0;
    c.wt = quiero < 0.12 && !c.bt ? c.wt + dt : Math.max(0, c.wt - dt * (dw ? 0.1 : 0.7));
    c.bo = (c.bo || 0) - dt; if (blq && c.wt > 1.3 && d < 45 && c.bo <= 0) { c.bo = 5 + Math.random() * 4; if (!c.K.pie) bocina(d, !c.K.bike); if (blq === R) habla(c.rid || c, ['¡Que paso!', '¡Aparta, por favor!', '¿Te quitas?']); }
    c.fr += clamp(quiero - c.fr, -dt * 1.9, dt * 0.7); c.dw += clamp(clamp(dw, -3.4, 3.4) - c.dw, -1.5 * dt, 1.5 * dt) * clamp(c.v / 1.5, 0, 1);
    const re = c.fr * clamp(1 + dif * 0.05, 0.55, 1.5); c.tt = mod(c.tt + dt * re, r.T); const n = en(r, c.tt), v = n[3] * re, g = resbala(c, dt, c.x, c.z, c.h); if (g) { c.ox += g[0]; c.oz += g[1]; c.oh += g[2]; }
    if (!c.bt) { const l = Math.hypot(c.ox, c.oz), k = l > 0.01 ? Math.max(0, l - Math.max(0.05, v * 0.55) * dt) / l : 0; c.ox *= k; c.oz *= k; c.oh = angDiff(0, c.oh) * Math.exp(-dt * clamp(v, 0, 3) * 0.8); }
    const x = n[0] - Math.sin(n[2]) * c.dw + c.ox, z = n[1] + Math.cos(n[2]) * c.dw + c.oz, mx = x - c.x, mz = z - c.z; let a = n[2] + c.oh; if (!c.bt && Math.hypot(mx, mz) > 0.3 * dt && v > 0.5) a += clamp(angDiff(n[2], Math.atan2(mz, mx)), -0.5, 0.5);
    c.h += angDiff(c.h, a) * clamp(dt * (c.bt ? 30 : 7), 0, 1); Object.assign(c, { x, z, v, vh: c.h, gas: c.fr > 0.5 ? 0.4 : 0 }); c.spin += v * dt / c.K.r;
    c.st = lerp(c.st, clamp(Math.atan(n[4] * c.K.ax * 2), -0.55, 0.55), clamp(dt * 6, 0, 1)); c.lean = lerp(c.lean, c.K.bike ? clamp(v * v * n[4] / 9.8, -0.5, 0.5) + (c.bt ? 0.25 * Math.sin(t * 11) * c.bt / 2.4 : 0) : 0, clamp(dt * 7, 0, 1)); c.pit = lerp(c.pit, clamp((quiero - c.fr) * 0.02, -0.03, 0.02), clamp(dt * 4, 0, 1));
    if (c.m.drv) c.m.drv.visible = true; else if (!c.rid && d < 120 && puede()) { const f = monta(LOOK[c.K.pie && c.quien === 0 ? 0 : 1 + (c.quien + 6) % 7], { pose }); if (f) { f.pro = f.go = 0; c.rid = f; } }
    if (!c.rid) rotulo(c, c.x, c.y + 2.2, c.z, dt); if (MU.fuera.length) muebles(c, Math.cos(c.h) * v, Math.sin(c.h) * v, dt);
  }
  function sentado(c, dt, t) {   // quien va montado, cuando la moto ya está en su sitio
    const f = c.rid, d = Math.hypot(camera.position.x - c.x, camera.position.z - c.z); f.inn.visible = c.m.g.visible && d < 145; f.pro = Math.max(0, f.pro - dt); f.go = Math.max(0, f.go - dt); rotulo(f, c.x, c.y + 2.3, c.z, dt); if (!f.inn.visible) return;
    V1.set(...c.K.seat).applyQuaternion(c.q); f.inn.position.set(c.x + V1.x, c.y + V1.y, c.z + V1.z); f.inn.quaternion.copy(c.q); f.x = c.x; f.z = c.z; f.a = c.h; if (d > 45 && ++f.sk % 2) return;
    f.inn.updateMatrixWorld(true); const C = CAR; CAR = c; poseSeat(c.st, t, c.K.quad); CAR = C; pose(f, f.h, t); poseHuman(f.h, J);
  }
  function tick(dt, t) {
    esp--; oye();
    for (const c of TRA) {
      if (c.onT && !c.who) { circula(c, dt, t); continue; }
      const d = Math.hypot(camera.position.x - c.x, camera.position.z - c.z), mio = CAR === c && inCar(), va = mio && WK.ph === 'drive' || c.who; c.m.g.visible = d < LEJOS || mio; if (c.m.drv) c.m.drv.visible = false; if (c.rid) c.rid.inn.visible = false; if (c.label) c.label.visible = false;
      c.lean = lerp(c.lean, c.K.bike ? va ? clamp(c.v * c.v * Math.tan(c.st) / (c.K.ax * 2.2) / 9.8, -0.6, 0.6) : c.tum ? 1.25 : -0.13 : 0, clamp(dt * 7, 0, 1)); if (va || c.onT) c.tum = false; if (mio || c.who || WK.ph === 'pass' && CAR === c) { c.dejado = 0; continue; }
      // abandonado y lejos: vuelve a circular con su dueño
      c.dejado = (c.dejado || 0) + dt; if (c.dejado > (c.used ? 90 : 150) && d > 130 && Math.hypot(R.x - c.x, R.z - c.z) > 130 && SH.solo(c.x, c.z, 130)) { if (c.used) c.n = (c.n || 0) + 1; if (c.casa) { Object.assign(c, { ...c.casa, vh: c.casa.h, v: 0, st: 0, used: false, dejado: 0, bx: 0, bz: 0, bh: 0 }); continue; } const tt = mod(ahora() + c.fase * c.ruta.T, c.ruta.T), p = en(c.ruta, tt); Object.assign(c, { onT: true, tgt: null, dejado: 0, bt: 0, tt, ox: 0, oz: 0, oh: 0, bx: 0, bz: 0, bh: 0, x: p[0], z: p[1], h: p[2] }); }
    }
    for (const c of CARS) if (!(c.tra && c.onT) && !c.who && (c.bx || c.bz || c.bh) && !(CAR === c && inCar())) { const g = resbala(c, dt, c.x, c.z, c.h); if (g) { c.x += g[0]; c.z += g[1]; c.h += g[2]; c.vh = c.h; } }
    tropieza(); mueve(dt); gente(dt, t); playa(dt); CO.t = Math.max(0, CO.t - dt); if (WK.sl > 0) { WK.sl += dt * (WK.hob ? 1.9 : 2.7); if (CO.g) { const b = CO.g.b, d = Math.hypot(b.x - R.x, b.z - R.z); if (d > 0.74) { const s = Math.min(d - 0.74, 2.4 * dt); R.x += (b.x - R.x) / d * s; R.z += (b.z - R.z) / d * s; } if (WK.sl > 0.36) impacta(); } if (WK.sl > 1) WK.sl = 0; } if (WK.gp > 0) WK.gp = Math.max(0, WK.gp - dt * 0.9);
  }
  function tras(dt, t) { for (const c of TRA) if (c.rid && c.onT && !c.who) sentado(c, dt, t); }   // cuando ya están apoyados en el suelo
  function coge(c) { Object.assign(c, { onT: false, v: 0, bt: 0, ox: 0, oz: 0, oh: 0, bx: 0, bz: 0, bh: 0, dejado: 0 }); echa(c); sfxThump(90, 0.3, 0.18); }

  // =====================================================================================
  //  EL MOBILIARIO: bancos, papeleras, sombrillas, hamacas, mesas… (los apunta tierra.js en MUEB)
  // =====================================================================================
  const MU = { fuera: [], act: [], k: 0, pie: [], pon: e => pon(e), blandos: () => blandos() }, EJE = V3();
  function suyo(e) {   // la primera vez que se toca: su sitio, y el círculo con el que se choca
    if (e.ob) return; Object.assign(e, { x0: e.o.x, z0: e.o.z, x: e.o.x, y: e.o.y, z: e.o.z, vx: 0, vy: 0, vz: 0, w: 0, ry: e.o.ry || 0, fa: 0, fq: 0, da: 0, t: 0 }); blandos(); e.ob = e.l || [e.x, e.z, 0]; e.r0 = e.ob[2];
  }
  function blandos() {   // una sola vez: qué círculo tiene cada mueble. Los coches ya no se paran con ellos: los tiran
    if (MU.ok) return; MU.ok = true; const by = new Map(), ce = (x, z) => Math.floor(x) + '_' + Math.floor(z); for (const o of OBST) { const k = ce(o[0], o[1]); by.has(k) ? by.get(k).push(o) : by.set(k, [o]); }
    const junto = (x, z, b) => { let r = null; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const o of by.get(ce(x + i, z + j)) || []) { const d = Math.hypot(o[0] - x, o[1] - z); if (d < b) { b = d; r = o; } } return r; };
    for (const e of MUEB) if (!e.ob) { e.l = junto(e.o.x, e.o.z, 0.35); if (e.l) e.l[3] = 1; if (e.o.la) e.la = GENTE.find(g => g.o === e.o.la); } for (const g of GENTE) { const o = junto(g.o.x, g.o.z, 0.05); if (o && !o[3]) o[3] = 2; } MU.pie = MUEB.filter(e => e.pie);
  }
  function pon(e) {   // a su sitio
    const i = MU.fuera.indexOf(e); if (!e.ob || i < 0) return; Object.assign(e, { x: e.x0, y: e.o.y, z: e.z0, fa: 0, fq: 0, ry: e.o.ry || 0, vx: 0, vy: 0, vz: 0, w: 0 }); e.ob[0] = e.x; e.ob[1] = e.z; e.ob[2] = e.r0; MU.fuera.splice(i, 1); const k = MU.act.indexOf(e); if (k >= 0) MU.act.splice(k, 1); coloca(e); const g = e.la; if (g && g.y0) { g.o.y = g.y0; g.y0 = 0; if (!(g.ko > 0 || g.kk)) planta(g); }
  }
  function planta(g) { const o = g.o, s = o.s ?? 1; Q1.setFromEuler(new T.Euler(0, o.ry || 0, 0)); M1.compose(V1.set(o.x, o.y, o.z), Q1, S1.set(s, s, s)); g.m.setMatrixAt(g.i, M1); g.m.instanceMatrix.needsUpdate = true; }
  function tropieza() {   // a pie: las banderas y las sombrillas tampoco te paran, se caen a tu paso
    if (WK.ph !== 'free' || R.state !== 'walk' || !(WK.sp > 0.35) || !GAME.running) return; blandos(); for (const e of MU.pie) { const o = e.ob ? e : e.o, dx = o.x - R.x, dz = o.z - R.z, d = Math.hypot(dx, dz); if (d > e.r + 0.45 || e.fa > 0.3 || MU.act.includes(e) || (dx * Math.cos(R.h) + dz * Math.sin(R.h)) < d * 0.3) continue; const v = Math.max(2, WK.sp * 0.9); lanza(e, Math.cos(R.h) * v, Math.sin(R.h) * v); sfxThump(150, 0.16, 0.08); manda('m', r2(e.x0), r2(e.z0), r2(e.vx), r2(e.vz)); }
  }
  function lanza(e, vx, vz) {
    suyo(e); if (e.la && !e.la.y0) { const g = e.la; g.y0 = g.o.y; g.o.y = groundH(g.o.x, g.o.z) + 0.03; planta(g); if (Math.hypot(vx, vz) > 2) VID.tumba(g, Math.atan2(vz, vx), 3); } const v = Math.hypot(vx, vz), li = clamp(0.95 - e.ma / 110, 0.4, 0.88); e.vx = vx * li; e.vz = vz * li; e.vy = Math.min(4.2, v * 0.22 * li); e.w = (Math.random() - 0.5) * v * 0.7; e.da = Math.atan2(vz, vx); if (v > (e.tu || 2.2)) e.fq = 1; e.t = 0; e.ob[2] = 0; if (!MU.act.includes(e)) MU.act.push(e); if (!MU.fuera.includes(e)) MU.fuera.push(e);
  }
  function muebles(c, vx, vz, dt) {
    const v = Math.hypot(vx, vz); if (v < 0.3) return; if (c === CAR) blandos(); const cs = Math.cos(c.h), sn = Math.sin(c.h), L = c === CAR ? MUEB : MU.fuera;
    for (const e of L) {
      const dx = (e.ob ? e.x : e.o.x) - c.x - vx * dt * 1.5, dz = (e.ob ? e.z : e.o.z) - c.z - vz * dt * 1.5; if (Math.abs(dx) > 5 || Math.abs(dz) > 5 || e.it && !e.it.g.visible || e.ob && Math.hypot(e.vx, e.vz) > v) continue;
      const a = cs * dx + sn * dz, b = -sn * dx + cs * dz; if (Math.abs(a) > c.K.l + e.r || Math.abs(b) > c.K.w + e.r) continue; const s = b / (c.K.w + e.r); lanza(e, vx * 1.05 - sn * s * v * 0.45, vz * 1.05 + cs * s * v * 0.45); if (c !== CAR || !inCar()) continue;
      c.v *= 1 - clamp(e.ma / (2500 * masa(c.K)), 0.002, 0.05); const f = clamp(v / 10, 0.15, 1); if (!(c.mg > GAME.t)) { c.mg = GAME.t + 0.09; sfxThump(e.ma > 40 ? 85 : 130, 0.4 * f, 0.14); sfxBurst(0.18, 3800, 500, 0.26 * f); } for (let i = 0; i < 5; i++) emit(e.x, e.y + 0.3, e.z, (Math.random() - 0.5) * 3, 1 + Math.random() * 1.5, (Math.random() - 0.5) * 3, 0.3, 0.6); manda('m', r2(e.x0), r2(e.z0), r2(e.vx), r2(e.vz));
    }
  }
  function mueve(dt) {
    for (let i = MU.act.length; i--;) {
      const e = MU.act[i], g = groundH(e.x, e.z), v = Math.hypot(e.vx, e.vz), aire = e.y > g + 0.02; e.t += dt; e.vy -= 9.8 * dt; e.y += e.vy * dt; if (e.y < g) { e.y = g; if (e.vy < -1.5) { e.vy *= -0.25; sfxThump(110, 0.08, 0.08); } else e.vy = 0; }
      const k = Math.max(0, v - (aire ? 0.4 : e.fa > 0.7 ? 4.2 : 6) * dt) / Math.max(v, 1e-3), x = e.x + e.vx * dt, z = e.z + e.vz * dt; if (pisa(x, z)) { e.x = x; e.z = z; } else { e.vx *= -0.3; e.vz *= -0.3; }
      e.vx *= k; e.vz *= k; e.ry += e.w * dt; e.w *= Math.exp(-dt * (aire ? 0.4 : 3)); e.fa += (e.fq - e.fa) * clamp(dt * 6, 0, 1); e.ob[0] = e.x; e.ob[1] = e.z; if (v < 0.05 && e.t > 0.8 && !aire) { e.vx = e.vz = e.w = 0; e.fa = e.fq; e.ob[2] = e.pie && e.fq ? 0 : e.r0; MU.act.splice(i, 1); } coloca(e);
    }
    if (++MU.k % 90 === 0) for (let i = MU.fuera.length; i--;) {   // el ayuntamiento lo recoge cuando no miras
      const e = MU.fuera[i], l = (x, z) => Math.hypot(camera.position.x - x, camera.position.z - z) > 170; e.t += 90 * dt; if (e.t > 150 && l(e.x, e.z) && l(e.x0, e.z0)) pon(e);
    }
  }
  function coloca(e) {
    const o = e.o, s = o.s ?? 1; Q1.setFromEuler(new T.Euler(o.rx || 0, e.ry, o.rz || 0)); if (e.fa > 0.001) { EJE.set(Math.sin(e.da), 0, -Math.cos(e.da)); Q2.setFromAxisAngle(EJE, -e.fa * (e.ang || 1.45)); Q1.premultiply(Q2); }
    V1.set(e.x, e.y + e.fa * (e.al || 0.1), e.z); S1.set(o.sx ?? s, o.sy ?? s, o.sz ?? s); M1.compose(V1, Q1, S1); e.m.setMatrixAt(e.i, M1); e.m.instanceMatrix.needsUpdate = true;
  }

  // =====================================================================================
  //  PUÑETAZOS (Y LO QUE SE LLEVE EN LA MANO)
  // =====================================================================================
  const CO = { t: 0 }, DADOS = [];
  function blanco() {   // a quién tienes a mano: alguien del paseo, uno de la playa, a quien le has quitado el coche o un amigo de la sala
    if (CO.t > 0 || WK.sl > 0) return null; let b = null, bd = 1.55; const ve = (x, z, o) => { if (VID.fuera(o)) return; const d = Math.hypot(x - R.x, z - R.z); if (d < bd && d > 0.05 && Math.abs(angDiff(R.h, Math.atan2(z - R.z, x - R.x))) < 1.15) { bd = d; b = { x, z, ...o }; } };
    for (const f of CUERPO) if (f && f.w && f.inn.visible) ve(f.x, f.z, { f }); for (const f of ECH) if (f.est && f.inn.visible) ve(f.x, f.z, { f }); for (const g of GENTE) if (Math.abs(g.o.x - R.x) < 2 && Math.abs(g.o.z - R.z) < 2) if (!g.no) ve(g.o.x, g.o.z, { g });
    for (const id in NET.peers) { const s = NET.peers[id].st; if (s && s.p && s.s === 3 && !s.pa && !s.sw && !(s.j && s.j[10] > 0.5) && performance.now() - NET.peers[id].seen < 4000) ve(s.x, s.z, { id }); } PEL.mano(ve); VID.conCoche(ve); return VID.verbo(b);
  }
  const plas = v => { sfxBurst(0.07, 7500, 1500, 0.6 * v); sfxBurst(0.13, 2200, 350, 0.3 * v); sfxThump(210, 0.22 * v, 0.07); };
  function colleja(b) {
    CO.t = 0.4; puno(); WK.sp = 0; const a = Math.atan2(b.z - R.z, b.x - R.x); R.h += angDiff(R.h, a); manda('c', b.id || '', r2(b.x), r2(b.z), r2(a), VID.kind());
    CO.g = { b, a, n: NET.id, k: VID.kind() }; if (b.f) b.f.par = 0.45;
  }
  function puno() { WK.sl = 0.02; WK.pz = WK.pz ? 0 : 1; WK.hob = VID.kind(); }   // un puño cada vez
  function pega() {   // a base de toques seguidos: al que tengas delante o al aire
    if (WK.sl > 0) return; CO.t = 0; const b = blanco(); if (b && b.q === 'CURAR' && !b.id) return; if (b) colleja(b); else { CO.g = null; WK.sp = 0; puno(); sfxBurst(0.12, 1400, 500, 0.1); }
  }
  const pum = v => { sfxThump(95, 0.5 * v, 0.09); sfxBurst(0.06, 2600, 700, 0.4 * v); };
  function impacta() {   // cuando la mano llega
    const { b, a, k } = CO.g; CO.g = null; (k ? plas : pum)(1); if (b.c) PEL.coche(b.c, a, k); else if (b.k) PEL.mar(b.k, a, k); else if (b.f) PEL.dale(b.f, a, k, true); else if (b.g) recibeG(b.g, a); else { const v = NET.peers[b.id]; if (v && v.vis && v.vis.h) { PEL.impacto(v.vis.h, a, v.st.h || 0, k ? 1.15 : 0.9); v.vis.gq = 1; } say('¡' + VID.NOM(k) + ' A ' + SH.nom(b.id).toUpperCase() + '!', 'clean', 1.4); } if (b.f && !b.f.cop && !b.f.bar || b.g) VID.golpe(b, k, a, true); for (let i = 0; i < 4; i++) emit(b.x, R.y + 1.6, b.z, (Math.random() - 0.5) * 1.6, 0.6 + Math.random(), (Math.random() - 0.5) * 1.6, 0.12, 0.35);
  }
  function recibeG(g, a) { g.t = 1.1; g.a = a; if (!DADOS.includes(g)) DADOS.push(g); g.lt = 0; habla(g, AY); }
  function playa(dt) {   // los de la playa, que son muñecos fijos, se balancean del golpe
    for (let i = DADOS.length; i--;) {
      const g = DADOS[i], o = g.o, k = Math.sin(clamp(g.t / 1.1, 0, 1) * Math.PI), s = o.s ?? 1; g.t -= dt; rotulo(g, o.x, o.y + 2.1, o.z, dt); if (g.t < -3) { DADOS.splice(i, 1); continue; } if (g.no || g.kk > 0) continue;
      EJE.set(Math.sin(g.a), 0, -Math.cos(g.a)); Q1.setFromEuler(new T.Euler(0, o.ry || 0, 0)); Q2.setFromAxisAngle(EJE, -0.38 * k); Q1.premultiply(Q2); V1.set(o.x + Math.cos(g.a) * 0.16 * k, o.y, o.z + Math.sin(g.a) * 0.16 * k); M1.compose(V1, Q1, S1.set(s, s, s)); g.m.setMatrixAt(g.i, M1); g.m.instanceMatrix.needsUpdate = true;
    }
  }

  // =====================================================================================
  //  LO QUE VEN LOS DEMÁS DE LA SALA: los últimos golpes, collejas y muebles por los aires (st.tv)
  // =====================================================================================
  const EV = [], VI = {}; let ev = Math.floor(Date.now() / 1000) % 1e7 * 100;
  function manda(...e) { EV.push([++ev, Date.now(), ...e]); if (EV.length > 14) EV.shift(); }
  const net = () => { while (EV.length && Date.now() - EV[0][1] > 4000) EV.shift(); return EV.length ? EV.map(e => [e[0], ...e.slice(2)]) : null; };
  const tope = v => clamp(+v || 0, -15, 15);   // nadie lanza nada más fuerte que esto
  function oye() {
    for (const id in NET.peers) {
      const P = NET.peers[id], l = P.st && P.st.tv; if (!l) continue; for (const [n, k, a, b, c, d, e] of l) {
        if (n <= (VI[id] || 0)) continue; VI[id] = n;
        if (k === 'g') { const o = CARS[a]; if (o && o.tra && o.onT) golpea(o, tope(b), tope(c), tope(d)); }
        else if (k === 'm') { const q = MUEB.find(m => Math.abs((m.ob ? m.x0 : m.o.x) - a) < 0.3 && Math.abs((m.ob ? m.z0 : m.o.z) - b) < 0.3); if (q) lanza(q, tope(c), tope(d)); }
        else if (k === 'c') {
          const q = Math.hypot(b - R.x, c - R.z); if (a === NET.id) { if (!GUARDIA.alcanza(id, 'c', 8)) continue; PEL.impacto(HUMAN, d, inCar() ? CAR.h : R.h, e ? 1.15 : 0.9, !inCar()); WK.gp = 1; (e ? plas : pum)(1); VID.mePegan(id, e || 0, d); continue; } if (q < 30) (e ? plas : pum)((1 - q / 30) * 0.8); if (a) { const v = NET.peers[a] && NET.peers[a].vis; if (v && v.h) PEL.impacto(v.h, d, NET.peers[a].st.h || 0, 0.9); continue; }
          const f = [...CUERPO, ...ECH, ...PEL.VIVO].find(f => f && (f.w || f.est) && Math.hypot(f.x - b, f.z - c) < 2.5), g = f ? null : GENTE.find(g => Math.abs(g.o.x - b) < 0.2 && Math.abs(g.o.z - c) < 0.2); if (f) PEL.dale(f, d, e || 0, false); else if (g) recibeG(g, d); if (f || g) VID.golpe({ f, g }, e || 0, d, false);
        } else VID.oye(id, k, a, b, c);
      }
    }
  }
  const solido = (x, z) => PEL.solido(x, z) || [...CUERPO, ...ECH].some(f => f && (f.w || f.est) && f.inn.visible && Math.hypot(f.x - x, f.z - z) < 0.42 && Math.hypot(f.x - R.x, f.z - R.z) > Math.hypot(f.x - x, f.z - z));
  return { mete, tick, tras, sitio, coge, echa, choca, empuja, blanco, colleja, pega, net, solido, RT, PASEO, CUERPO, ECH, MU, en, lanza, golpea, LOOK, monta, pose, sentado, pinta, anda, pisa, habla, coloca, manda, recibeG, rotulo, aparta, esquiva, tira, planta, apunta: g => { g.t = 0; if (!DADOS.includes(g)) DADOS.push(g); } };
})();
window.__TR = TR;
