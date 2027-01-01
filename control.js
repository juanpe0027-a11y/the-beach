'use strict';
// =====================================================================================
//  LOS CONTROLES DE POLICÍA: uno en una rotonda de Canet (39.672587, -0.203898) y otro en una del Puerto (39.659158, -0.213584).
//  Dos coches y cuatro agentes de uniforme largo en cada uno: uno alto, uno gordo, uno flaco y uno bajo. Si llegas conduciendo te dan
//  el alto; paras, das la documentación, la miran y sigues. Si te vas, corren a los coches y te persiguen por donde has pasado.
//  S.f: 'libre' · 'alto' · 'pide' · 'mira' · 'caza' · 'preso' · 'vuelve'. Es de cada jugador; a los demás de la sala se les enseña (net)
// =====================================================================================
const CTL = (() => {
  const F = ['libre', 'alto', 'pide', 'mira', 'caza', 'preso', 'vuelve'], ST = ['seat', 'out', 'step', 'run', 'board', 'hold'], AC = ['nada', 'jarras', 'para', 'mano', 'lee', 'pase', 'mira'], A1 = V3(), A2 = V3(), r2 = v => Math.round(v * 100) / 100;
  const KP = (n, e, vm) => ({ n, art: 'EL', l: (e.l[1] - e.l[0]) / 2 + 0.06, w: e.w / 2 + 0.02, ax: (e.ax[1] - e.ax[0]) / 2, tk: e.w / 2 - 0.12, r: e.r, seat: [e.sx, e.sy, -0.35], door: [e.sx, e.w / 2 + 0.5], vm, eng: 'coche', ac: 5, pl: 3 });
  const K1 = KP('COCHE PATRULLA', COCHES.PAT, [24, 5, 12]), K2 = KP('TODOTERRENO', COCHES.TOD, [24, 5, 12]);

  // =====================================================================================
  //  LOS COCHES: blancos, con la banda oscura en las puertas, damero, el arco amarillo de detrás, emblema inventado y puente azul
  // =====================================================================================
  const star = (c, x, y, r) => { c.fillStyle = '#d8ec1a'; c.beginPath(); for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, q = i % 2 ? r * 0.82 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); c.strokeStyle = '#15171a'; c.lineWidth = r * 0.06; c.stroke(); c.fillStyle = '#18233f'; c.beginPath(); c.arc(x, y, r * 0.55, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.font = `900 ${r * 0.6}px Arial`; c.fillText('P', x, y + r * 0.04); };
  const dam = (c, x, y, n, m, s, col) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { c.fillStyle = (i + j) % 2 ? '#f4f6f7' : col; c.fillRect(x + i * s, y + j * s, s + 0.6, s + 0.6); } };
  function costado(e, s, suv, city) {   // el dibujo de un lado, a 250 puntos por metro, recortado por el contorno del coche y los pasos de rueda
    const Q = 250, [xr, xf] = e.l, y0 = e.yb + 0.13, y1 = e.h[0] - 0.02, W = Math.round((xf - xr) * Q), H = Math.round((y1 - y0) * Q), X = x => s > 0 ? (x - xr) * Q : (xf - x) * Q, Y = y => (y1 - y) * Q, col = suv ? '#15171a' : '#18233f';
    const m = COCHES.dec(W, H, c => {
      c.save(); c.beginPath(); c.moveTo(X(xr + 0.05), Y(y0)); c.lineTo(X(xf - 0.07), Y(y0)); for (const [x, y] of e.cap) c.lineTo(X(clamp(x, xr + 0.06, xf - 0.08)), Y(y - 0.045)); c.closePath(); c.clip();
      const caja = (a, b, p, q, k) => { c.fillStyle = k; c.fillRect(Math.min(X(a), X(b)), Y(q), Math.abs(X(a) - X(b)), Y(p) - Y(q)); }, a = e.ax[0] + 0.42, b = e.ax[1] - 0.36, sq = 0.075, n = Math.floor((b - a) / sq);
      const z0 = suv ? xr : a - 0.05; caja(z0, xf, y1 - 0.31, y1 - 0.05, col); caja(z0, xf, y1 - 0.345, y1 - 0.325, '#d8ec1a');
      dam(c, Math.min(X(a), X(a + n * sq)), Y(y0 + 0.02 + 2 * sq), n, 2, sq * Q, col);
      c.strokeStyle = '#d8ec1a'; c.lineWidth = 0.1 * Q; c.beginPath(); c.arc(X(e.ax[0]), Y(e.r), 0.58 * Q, s > 0 ? -1.15 : Math.PI + 0.1, s > 0 ? -0.1 : Math.PI + 1.15); c.stroke();   // el arco amarillo, detrás de la puerta
      c.fillStyle = '#fff'; c.font = `italic 900 ${0.2 * Q}px Arial`; c.fillText('POLICÍA', X(0.34), Y(y1 - 0.178), 0.95 * Q); c.font = `italic 900 ${0.11 * Q}px Arial`; c.fillText(city, X(-0.52), Y(y1 - 0.178), 0.68 * Q);
      star(c, X(e.ax[1] - 0.14), Y(y1 - 0.17), 0.1 * Q); c.fillStyle = suv ? '#fff' : col; c.font = `900 ${0.13 * Q}px Arial`; c.fillText('112', X(xr + 0.3), Y(y1 - 0.178), 0.32 * Q); c.restore();
      c.globalCompositeOperation = 'destination-out'; for (const x of e.ax) { c.beginPath(); c.arc(X(x), Y(e.r), (e.r + 0.12) * Q, 0, TAU); c.fill(); } c.globalCompositeOperation = 'source-over';
    });
    const o = new T.Mesh(new T.PlaneGeometry(xf - xr, y1 - y0), m); o.position.set((xr + xf) / 2, (y0 + y1) / 2, s * (e.w / 2 + 0.004)); if (s < 0) o.rotation.y = Math.PI; return o;
  }
  const lamp = () => MAT(0x1d4fff, 0.15, 0.1, { transparent: true, opacity: 0.92, emissive: 0x1f55ff, emissiveIntensity: 0.15 });
  function haz(suv, pto) {
    const e = suv ? COCHES.TOD : COCHES.PAT, city = pto ? 'PUERTO CITY' : 'CANET CITY', m = COCHES.haz(suv ? 'todo' : 'patrulla', 0xf4f6f7), g = m.g; g.remove(m.drv); m.drv = null; for (const s of [-1, 1]) g.add(costado(e, s, suv, city));
    const col = suv ? '#15171a' : '#18233f', [p, q] = [e.cap[1], e.cap[2]], L = Math.hypot(p[0] - q[0], p[1] - q[1]) - 0.1, an = Math.atan2(q[1] - p[1], p[0] - q[0]);
    const cap = new T.Mesh(new T.PlaneGeometry(e.w - 0.26, L), COCHES.dec(512, 288, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = '#d8ec1a'; c.fillRect(w / 2 - 42, 0, 84, h); dam(c, w / 2 - 114, 0, 3, 12, 24, col); dam(c, w / 2 + 42, 0, 3, 12, 24, col); c.fillStyle = '#fff'; c.font = '900 44px Arial'; const [a, b] = city.split(' '); c.fillText(a, 72, h / 2 - 6, 130); c.fillText(b, w - 72, h / 2 - 6, 130); star(c, w / 2, h / 2, 54); }));
    cap.rotation.order = 'YXZ'; cap.rotation.set(-Math.PI / 2 + an, Math.PI / 2, 0); cap.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 0.045, 0); g.add(cap);   // el capó: franja amarilla en medio y damero a los lados
    { const o = new T.Mesh(new T.PlaneGeometry(0.86, 0.17), COCHES.dec(512, 100, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 74px Arial'; c.fillText('POLICÍA', w / 2, h / 2 + 5, 480); })); o.rotation.y = -Math.PI / 2; o.position.set(e.l[0] - 0.03, e.h[0] - 0.14, 0); g.add(o); }
    const y = e.h[1] + 0.02, x = -0.28, b = new T.Mesh(mergeParts([[COCHES.rb(0.24, 0.05, 1.06, 0.015), 0x15171a, [x, y + 0.03, 0]], [COCHES.rb(0.22, 0.1, 0.2, 0.02), 0xe9ecee, [x, y + 0.1, 0]]]), COCHES.mB); b.castShadow = true; g.add(b);
    m.lamps = [-1, 1].map(s => { const M = lamp(), o = new T.Mesh(COCHES.rb(0.22, 0.11, 0.4, 0.03), M); o.position.set(x, y + 0.105, s * 0.31); g.add(o); return M; }); return m;
  }

  // =====================================================================================
  //  LOS AGENTES: camisa de manga larga, pantalón largo con bolsillos y botas, cada uno con su cuerpo
  // =====================================================================================
  const TIPO = [   // ancho, alto, barriga y a qué corre
    { n: 'alto', w: 1.0, h: 1.1, b: 0, v: 5.1 }, { n: 'gordo', w: 1.16, h: 0.98, b: 1, v: 3.7 }, { n: 'flaco', w: 0.87, h: 1.03, b: -1, v: 5.5 }, { n: 'bajo', w: 0.99, h: 0.86, b: 0.25, v: 4.6 },
  ];
  // las mangas y las perneras, colgadas de sus huesos: sirve para cualquier figura (h, cuerpo B sin girar)
  function largo(h, B, SH, TR, G = 1) {
    const DK = 0x0c0d10, mt = MAT(0xffffff, 0.88, 0, { vertexColors: true }), une = (bone, parts) => { const m = new T.Mesh(mergeParts(parts), mt); m.castShadow = true; B.add(m); B.updateMatrixWorld(true); h.b[bone].attach(m); return m; }, loc = n => B.worldToLocal(h.b[n].getWorldPosition(V3()));
    const tubo = (a, b, r0, r1, c, u0 = 0, u1 = 1) => { const d = b.clone().sub(a), L = d.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.clone().normalize())), m = a.clone().addScaledVector(d, (u0 + u1) / 2); return [new T.CylinderGeometry(r1, r0, L * (u1 - u0), 14, 1, false), c, m.toArray(), [e.x, e.y, e.z]]; };
    const bola = (v, r, c) => [new T.SphereGeometry(r, 14, 10), c, v.toArray()]; B.updateMatrixWorld(true);
    for (const s of ['Left', 'Right']) {
      const sg = s === 'Left' ? 1 : -1, H = loc(s + 'UpLeg'), K = loc(s + 'Leg'), A = loc(s + 'Foot'), S = loc(s + 'Arm'), E = loc(s + 'ForeArm'), M = loc(s + 'Hand'), mu = H.clone().lerp(K, 0.6);
      une(s + 'UpLeg', [tubo(H, K, 0.102 * G, 0.077 * G, TR, 0.02, 1), bola(H, 0.104 * G, TR), bola(K, 0.077 * G, TR), [new T.BoxGeometry(0.035, 0.15, 0.12), TR, [mu.x + sg * 0.085 * G, mu.y, mu.z]], [new T.BoxGeometry(0.04, 0.035, 0.125), DK, [mu.x + sg * 0.085 * G, mu.y + 0.07, mu.z]]]);
      une(s + 'Leg', [tubo(K, A, 0.077 * G, 0.068, TR, 0, 0.92), tubo(K, A, 0.066, 0.064, DK, 0.86, 1)]);
      une(s + 'Arm', [tubo(S, E, 0.066 * G, 0.051 * G, SH, 0.1, 1), bola(E, 0.051 * G, SH)]); une(s + 'ForeArm', [tubo(E, M, 0.051 * G, 0.038, SH, 0, 0.93), tubo(E, M, 0.041, 0.041, DK, 0.86, 0.95)]);
    }
    h.sc.traverse(o => {   // la piel que queda debajo no se dibuja: así no asoma por codos ni pantorrillas
      if (!o.isMesh || o.material.name !== 'piel') return; const m = o.material, a = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { a.call(m, s, r); s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vPi; void main() { vPi = position;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vPi; void main() { if (vPi.y < -0.1 || abs(vPi.x) > 0.17 && vPi.y > 0.27) discard;'); }; m.customProgramCacheKey = () => 'cara-largo'; m.needsUpdate = true;
    });
    return { une, loc, mt };
  }
  function viste(p) {
    const f = copBuild(p); if (!f) return null; const q = p.tipo, h = f.h, B = f.body, pto = p.look > 1, SH = pto ? 0x15171a : 0x141d38, G = q.b > 0.5 ? 1.12 : q.b < 0 ? 0.94 : 1; B.rotation.y = 0; B.scale.set(1, 1, 1); f.inn.updateMatrixWorld(true);
    const { une, loc, mt } = largo(h, B, SH, pto ? 0x121316 : 0x10172c, G);
    if (q.b > 0) { const C = loc('Spine'), g = 0.6 + 0.4 * q.b; une('Spine', [[new T.SphereGeometry(1, 22, 16), SH, [C.x, C.y + 0.03, C.z + 0.075 * g], [0, 0, 0], [0.185 * g, 0.17 * g, 0.17 * g]]]); }   // la barriga, por debajo del chaleco
    B.rotation.y = Math.PI / 2; B.scale.set(q.w, q.h, q.w * (q.b > 0.5 ? 1.08 : 1)); h.b.Head.scale.set(1 / q.w ** 0.7, q.h > 1.05 ? 0.94 : q.h < 0.9 ? 1.1 : 1, 1 / q.w ** 0.7);
    const D = f.doc = new T.Mesh(mergeParts([[new T.BoxGeometry(0.1, 0.066, 0.004), 0xf3b9c4, [0, 0, 0]], [new T.BoxGeometry(0.026, 0.034, 0.005), 0x6d7f8c, [-0.03, 0, 0]], [new T.BoxGeometry(0.044, 0.006, 0.005), 0x55595d, [0.02, 0.012, 0]], [new T.BoxGeometry(0.044, 0.006, 0.005), 0x55595d, [0.02, -0.004, 0]], [new T.BoxGeometry(0.14, 0.1, 0.004), 0xf1efe4, [0.01, -0.01, -0.012], [0, 0, 0.12]]]), mt); D.visible = false; B.add(D); return f;
  }
  // las posturas, encima de la de andar: brazos en jarras, alto con la palma, leyendo los papeles y «pase, pase»
  function pose(p, t) {
    const D = p.fig.doc, a = p.ac || 'nada', k = p.ak = lerp(p.ak || 0, a === 'nada' ? 0 : 1, 0.14); D.visible = false; if (a !== 'nada') p.al = a; const q = p.al; if (!q || k < 0.01 || p.sp > 3 && q !== 'para') return;
    const pon = (A, E, S, x, y, z, s, ex = 0.1, ey = -0.08, ez = -0.04) => { A.lerp(A1.set(x, y, z), k); E.lerp(A2.set((S.x + x) / 2 + s * ex, (S.y + y) / 2 + ey, (S.z + z) / 2 + ez), k); }, gor = p.tipo.b > 0.5;
    if (q === 'jarras') { const r = gor ? 0.25 : 0.2; pon(J.aF, J.eF, J.sF, r, 1.0, 0.09, 1, 0.17, 0, -0.08); pon(J.aB, J.eB, J.sB, -r, 1.0, 0.09, -1, 0.17, 0, -0.08); J.gF = J.gB = 0.8; }
    else if (q === 'para') { pon(J.aB, J.eB, J.sB, -0.2, 1.5, 0.5, -1, 0.05, -0.05, 0); J.gB = 0; if (p.sp < 0.5) { pon(J.aF, J.eF, J.sF, 0.46, 1.32 + 0.05 * Math.sin(t * 5), 0.24, 1, 0.05, -0.1, 0); J.gF = 0.1; } }
    else if (q === 'mano') { pon(J.aB, J.eB, J.sB, -0.12, 1.13 + 0.015 * Math.sin(t * 3), 0.42, -1); J.gB = 0.15; J.hd.z += 0.03 * k; J.hd.y -= 0.02 * k; }
    else if (q === 'lee') { const y = 1.16 + 0.012 * Math.sin(t * 2.4), z = gor ? 0.4 : 0.34; pon(J.aF, J.eF, J.sF, 0.08, y, z, 1, 0.13, -0.1); pon(J.aB, J.eB, J.sB, -0.08, y, z, -1, 0.13, -0.1); J.gF = J.gB = 0.85; J.hd.z += 0.05 * k; J.hd.y -= 0.035 * k; J.hd.x += 0.012 * Math.sin(t * 1.3); D.visible = k > 0.6; D.position.set(0, y + 0.045, z + 0.045); D.rotation.set(-0.75, 0, 0); }
    else if (q === 'pase') { pon(J.aB, J.eB, J.sB, -0.42 + 0.26 * Math.sin(t * 6.5), 1.3, 0.38, -1, 0.05, -0.12, 0); J.gB = 0.1; }
    else if (q === 'mira') { pon(J.aF, J.eF, J.sF, 0.05, J.hd.y - 0.02, J.hd.z + 0.14, 1, 0.2, 0, 0); J.gF = 0.3; J.hd.z += 0.05 * k; J.ch.z += 0.04 * k; }   // con la mano en la frente, mirando dentro
  }

  // =====================================================================================
  //  LOS DOS SITIOS: centro de la rotonda, coches [x, z, rumbo], puestos de los agentes [x, z, rumbo] y conos
  // =====================================================================================
  const SITIOS = [
    { id: 0, pto: false, at: 'CANET', x: -420, z: -2, r: 25, cars: [[-409.7, -18.3, 0.56], [-424.7, -20.7, -0.24]], post: [[-404, -18.6, 0.7], [-417, -20, 1.4], [-442.5, 0.6, 2.4], [-420, 18.6, 1.5]], cara: ['pol1', 'pol2', 'leo', 'nico'], cono: [[-405.6, -16.6], [-413.6, -20.2], [-420, -21], [-429.6, -19.4], [-433, -17.4]] },
    { id: 1, pto: true, at: 'PUERTO', x: 1215, z: 530, r: 21, cars: [[1208, 514.2, 0], [1200, 531, Math.PI / 2]], post: [[1213.6, 514.6, 1.2], [1199.7, 526.2, -0.2], [1231, 526.6, 2.7], [1212, 546.2, -1.4]], cara: ['pol3', 'pol4', 'soc', 'kai'], cono: [[1204.6, 515.2], [1211.4, 515.4], [1199.8, 534.6], [1200, 536.4], [1229, 524.6]] },
  ];
  const conoG = mergeParts([[new T.ConeGeometry(0.14, 0.6, 16), 0xf2641c, [0, 0.33, 0]], [new T.CylinderGeometry(0.075, 0.098, 0.11, 16), 0xf4f6f7, [0, 0.36, 0]], [new T.BoxGeometry(0.36, 0.04, 0.36), 0x1b1c1e, [0, 0.02, 0]]]);
  for (const S of SITIOS) {
    Object.assign(S, { f: 'libre', t: 0, imm: 0, tr: [], host: null, m: 'x', v: 0, wait: S.id * 6, dm: 99, far: 0, pg: 0, cor: 0, ch: 0 }); S.home = S.cars;
    S.cars = S.home.map(([x, z, h], i) => { const c = mkCar({ x, z, h }, i ? K2 : K1); c.m = haz(i === 1, S.pto); c.npc = 1; c.ctl = S; c.i = 0; c.ob = [-1, 0, 1].map(k => [x + Math.cos(h) * k * 1.2, z + Math.sin(h) * k * 1.2, 0.86]); OBST.push(...c.ob); CARS.push(c); const C = CAR; CAR = c; settleCar(-1); CAR = C; return c; });
    S.cops = S.post.map(([x, z, h], i) => ({ ...mkCop(S.cars[i >> 1], i % 2 ? 1 : -1, (S.pto ? 2 : 0) + i % 2), x, z, h, s: 'run', tipo: TIPO[i], cara: S.cara[i], i, ac: 'jarras', pose, em: 0 }));
    const cn = S.cono.map(([x, z]) => ({ x, y: groundH(x, z), z })); cn.mv = { r: 0.2, ma: 3, tu: 1, al: 0.14 }; inst(conoG, MAT(0xffffff, 0.7, 0, { vertexColors: true }), cn, world, true);
  }

  // =====================================================================================
  //  LO QUE PASA
  // =====================================================================================
  const alVolante = () => WK.ph === 'drive' && !CAR.K.ski && !CAR.K.para, montado = () => (WK.ph === 'drive' || WK.ph === 'sit' || WK.ph === 'off') && !CAR.K.ski && !CAR.K.para, vel = () => montado() ? Math.abs(CAR.v) : WK.sp || 0, dJ = q => Math.hypot(R.x - q.x, R.z - q.z), pie = p => p.s === 'run' || p.s === 'hold';
  const cerca = (S, no) => S.cops.filter(p => p !== no && p.s === 'run').sort((a, b) => dJ(a) - dJ(b))[0] || S.cops[0], letra = p => 'ab'[p.i % 2];
  const di = (p, txt, voz, sec = 3) => { apSay(p, txt, sec); if (voz) VOZ.di(/^pol/.test(voz) ? voz.replace('pol', 'pol-' + letra(p)) : 'ctl-' + letra(p) + '-' + voz, p.s === 'seat' ? p.car : p); };
  const fase = (S, f) => { S.f = f; S.t = 0; S.sop = 0; }, LEJOS = 420, MAXCAZA = 60, cam = q => Math.hypot(camera.position.x - q.x, camera.position.z - q.z);
  const ido = c => !!(c.fuera || c.who), hay = S => S.cars.filter(c => !ido(c)), otro = (S, k) => ido(S.cars[k]) && !ido(S.cars[1 - k]) ? S.cars[1 - k] : S.cars[k];
  function coloca(S) {   // todo a su sitio, sin que se vea
    fase(S, 'libre'); S.tr.length = 0; S.p = S.b = null; S.pg = S.cor = S.far = S.rob = 0; S.cars.forEach((c, i) => { if (ido(c)) return; const [x, z, h] = S.home[i]; Object.assign(c, { x, z, h, vh: h, v: 0, st: 0, i: 0 }); const C = CAR; CAR = c; settleCar(-1); CAR = C; }); S.cops.forEach((p, i) => { const [x, z, h] = S.post[i]; Object.assign(p, { x, z, h, s: 'run', t: 0, sp: 0, ac: 'jarras', stuck: 0, bk: 0, tr: 0, car: otro(S, i >> 1), seat: i % 2 ? 1 : -1 }); });
  }
  const enSala = S => { for (const id of Object.keys(NET.peers).sort()) { const P = NET.peers[id], q = P.st && P.st.p && performance.now() - P.seen < 4000 && P.st.ct; if (q && q[0] === S.id) return P; } return null; };
  const ventana = p => { const c = CAR; if (c.K.bike || c.K.quad) return [carPt(0.1, -(c.K.w + 0.75)), carPt(0.1, c.K.w + 0.75)].sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.z) - Math.hypot(b[0] - p.x, b[1] - p.z))[0]; return carPt(c.K.seat[0] + 0.15, -(c.K.w + 0.5)); };
  // ---- fuga: cada uno al coche que le toca, y el que conduce arranca
  function fuga(S, txt) {
    if (PARTIDA.juega) return;   // en una partida no persiguen a nadie
    fase(S, 'caza'); S.tq = 4; S.far = S.pg = S.cor = S.ch = 0; S.p = S.b = null; S.rob = CAR.ctl && montado() ? 1 : 0; const L = hay(S); if (!L.length) L.push(S.cars[0]); for (const c of S.cars) if (!ido(c)) { c.i = -1; c.v = 0; } const A = L[0], d = p => Math.hypot(p.x - A.x, p.z - A.z);
    const pl = L.flatMap(c => [[c, -1, 0], [c, 1, 0]]); if (L.length < 2) pl.push([A, -1, 1], [A, 1, 1]);   // si solo queda un coche, van los cuatro en él
    const sen = S.cops.filter(p => p.s === 'seat' && L.includes(p.car)); for (const p of sen) { const k = pl.findIndex(q => q[0] === p.car && q[1] === p.seat && q[2] === (p.tr || 0)); if (k >= 0) pl.splice(k, 1); }
    S.cops.filter(p => !sen.includes(p)).sort((a, b) => d(a) - d(b)).forEach(p => { [p.car, p.seat, p.tr] = pl.shift() || [A, 1, 1]; p.stuck = 0; if (p.s !== 'run') setCop(p, 'run'); }); for (const p of S.cops) p.ac = 'nada';
    di(cerca(S), '¡Oye, que se va! ¡Que se nos escapa!', 'fuga'); say('¡FUGA!<small>' + txt + ' · piérdelos de vista</small>', 'fall', 3); sfxThump(80, 0.35, 0.25);
  }
  function detiene(S, p) {
    const en = montado(); if (en) { CAR.v = 0; CAR.gas = 0; CAR.st = 0; if (WK.ph !== 'drive') CAR.seat = Math.max(CAR.seat, 0.01); const s = carLocal(p.x, p.z)[1] < 0 ? -1 : 1, d = [s, -s].map(q => copDoor(CAR, q)).find(q => canWalk(...q)) || copDoor(CAR, s); CAR.p0 = d; } else CAR.seat = 0;
    for (const q of S.cops) if (q.s === 'run') setCop(q, q === p ? 'hold' : 'run'); p.at = en ? CAR.p0 : [R.x, R.z]; for (const c of S.cars) c.v = 0; CTL.preso = { cops: S.cops, imm: 0, free: false, fin: 'MULTA PUESTA<small>la próxima vez, para y enseña los papeles</small>' }; WK.mix = 1; WK.press = true; setPh('arrest'); fase(S, 'preso'); di(p, 'Bueno, pues ya está. Quedas detenido.', 'pol-preso'); say('¡DETENIDO!<small>te han cogido los del control</small>', 'fall', 3.4); sfxThump(80, 0.4, 0.25);
  }
  function reparte(S) {   // tras detenerte: dos se llevan el coche robado y los otros dos, el suyo
    const D = S.cars.find(c => c.fuera && !c.who && dJ(c) < 45 && !(CAR === c && montado())); if (D) {
      D.fuera = 0; D.v = 0; D.i = Math.max(1, S.tr.length - 1); const O = S.cars.find(c => c !== D), w = p => (p.s === 'seat' ? 1e3 : 0) + Math.hypot(p.x - D.x, p.z - D.z); [...S.cops].sort((a, b) => w(a) - w(b)).forEach((p, i) => { const c = i < 2 ? D : O; if (p.s === 'seat' && p.car !== c) { [p.x, p.z] = copDoor(p.car, p.seat); setCop(p, 'run'); } p.car = c; p.seat = i % 2 ? 1 : -1; p.tr = 0; }); }
    for (const p of S.cops) if (ido(p.car)) { p.car = otro(S, S.cars.indexOf(p.car)); if (p.s === 'seat' || p.s === 'board') setCop(p, 'run'); }
  }
  function vuelve(S, imm) { fase(S, 'vuelve'); S.imm = imm; S.cor = 0; reparte(S); for (const c of S.cars) { c.j = c.i > 0 ? Math.min(c.i, S.tr.length - 1) : -1; c.v = 0; } for (const p of S.cops) { p.ac = 'nada'; if (p.s === 'hold') setCop(p, 'run'); p.stuck = 0; } }
  const enCasa = (S, c) => { const [x, z] = S.home[S.cars.indexOf(c)]; return Math.hypot(c.x - x, c.z - z) < 0.4; };
  // un coche hacia un punto: se mueve derecho a él y va girando el morro
  function rueda(c, x, z, want, dt) {
    c.v += clamp(want - c.v, -9 * dt, 5.5 * dt); const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), s = Math.min(d, c.v * dt);
    if (d > 0.02 && c.v > 0.05) { const a = Math.atan2(dz, dx), g = clamp(angDiff(c.h, a), -3.2 * dt, 3.2 * dt) * clamp(c.v / 2, 0, 1); c.h += g; c.st = lerp(c.st, clamp(g / Math.max(dt, 1e-3) / Math.max(2, c.v) * 2.4, -0.5, 0.5), clamp(dt * 6, 0, 1)); c.x += dx / d * s; c.z += dz / d * s; }
    c.vh = c.h; c.gas = want > c.v ? 0.6 : 0.2; c.spin += c.v * dt / c.K.r; if (c.v > 6 && Math.random() < dt * 6 && groundC(c.x, c.z) === G_.SAND) emit(c.x - Math.cos(c.h) * 2, groundH(c.x, c.z) + 0.15, c.z - Math.sin(c.h) * 2, Math.random() - 0.5, 0.8, Math.random() - 0.5, 0.4, 0.6); return d - s;
  }
  function monta(p, dt, sp) { const [x, z] = copDoor(p.car, p.seat, p.tr ? -0.92 : 0); if (copGo(p, x, z, sp, dt) || Math.hypot(x - p.x, z - p.z) < 0.9) { p.f0 = [p.x, p.z]; setCop(p, 'board'); } }   // corre a su puerta y se sube
  const baja = p => { p.quick = true; setCop(p, 'step'); copOut(p, p.seat); };
  function anda(p, dt) {   // lo que es igual en todas las fases: subirse, bajarse y sujetar
    if (p.s === 'step') { copPull(p); if (p.t > OUT_T(p)) { p.stuck = 0; p.bk = 0; setCop(p, 'run'); } return true; }
    if (p.s === 'board') { if (p.t > 1) { setCop(p, 'seat'); if (cam(p.car) < 40) sfxThump(110, 0.2, 0.1); } return true; }
    if (p.s === 'hold') { const [ax, az] = p.at, a = Math.atan2(p.z - az, p.x - ax); if (copGo(p, ax + Math.cos(a) * 0.62, az + Math.sin(a) * 0.62, 3, dt) || p.t > 1.6) copFace(p, R.x, R.z, dt); return true; }
    return p.s === 'seat';
  }
  function rastro(S) { const L = S.tr, e = L[L.length - 1], d = e ? Math.hypot(R.x - e[0], R.z - e[1]) : 9; if (e && d > 40) return false; if (d > 1.5) L.push([R.x, R.z]); return true; }
  // cada pocos segundos, el primer coche te busca la esquina de atrás para que se te cruce el coche (toque.js)
  function toque(S, c, dt, v) {
    S.tq = (S.tq ?? 4) - dt;
    const d = dJ(c);
    if (S.tq > 0 || !alVolante() || !TOQUE.puede(CAR) || v < 5 || d > 24 || S.cor > 0) return false;
    if (S.tq < -6) { S.tq = 3; return false; }   // no ha podido: sigue detrás y lo intenta luego
    S.ld = TOQUE.lado(c, CAR, S.ld);
    const [x, z] = TOQUE.cola(c, CAR, S.ld);
    if (!polWalk(x, z)) return false;
    rueda(c, x, z, Math.min(27, v + 3 + d * 0.35), dt);
    c.i = -1;   // luego, a tu rastro por donde le pille más cerca
    if (!TOQUE.toca(c, CAR)) return true;
    TOQUE.da(c, CAR);
    const mas = CAR.tq && CAR.tq.n < 3 && Math.random() < 0.5;   // a veces te remata cuando ya vas cruzado
    S.tq = mas ? 0.6 : 8;
    TOQUE.suena(c, CAR);
    c.v *= mas ? 0.9 : 0.6;
    if (CAR.tq && CAR.tq.n < 2) say('¡TE HAN DADO!<small>no te pares</small>', 'fall', 1.2);
    return true;
  }
  function caza(S, dt) {
    const v = vel(), libre = R.state === 'walk' && (montado() || WK.ph === 'free'), sigue = rastro(S), L = hay(S), dm = Math.min(...L.map(dJ), ...S.cops.filter(pie).map(dJ)); S.sh = (S.sh || 0) - dt;
    // ---- los coches: por donde has pasado tú
    L.forEach((c, k) => {
      const D = S.cops.filter(p => p.car === c), dr = D.find(p => p.seat < 0 && !p.tr); if (!dr) return; const listo = dr.s === 'seat' && (D.every(p => p.s === 'seat') || dr.t > 3.5 && D.every(p => p.s !== 'board' && p.s !== 'step')); if (!listo || S.tr.length < 2) { c.v = Math.max(0, c.v - 9 * dt); return; }
      if (c.i < 0) { let b = 1e9; S.tr.forEach((q, i) => { const d = Math.hypot(q[0] - c.x, q[1] - c.z); if (d < b) { b = d; c.i = i; } }); }
      if (S.cor > 0 && k === 0 && montado()) { const [x, z] = carPt(CAR.K.l + 3.6, -1.6); if (polWalk(x, z)) { rueda(c, x, z, Math.min(20, v + 9), dt); return; } }   // te adelanta y te cierra
      if (k === 0 && toque(S, c, dt, v)) return;
      while (c.i < S.tr.length - 1 && Math.hypot(S.tr[c.i][0] - c.x, S.tr[c.i][1] - c.z) < 2.6) c.i++;
      const gap = (S.tr.length - 1 - c.i) * 1.5 + Math.hypot(S.tr[c.i][0] - c.x, S.tr[c.i][1] - c.z), hueco = 7.5 + k * 7, want = gap < hueco ? Math.min(v * 0.9, (gap - hueco + 4) * 2) : Math.min(19.5, v + (gap - hueco) * 0.9), o = L[1 - k], tapa = k && Math.hypot(o.x - c.x, o.z - c.z) < 6 && o.v < 1 && Math.cos(c.h) * (o.x - c.x) + Math.sin(c.h) * (o.z - c.z) > 0;
      rueda(c, S.tr[c.i][0], S.tr[c.i][1], tapa ? 0 : Math.max(0, want), dt);
    });
    const ld = Math.min(...L.filter(c => S.cops.some(p => p.car === c && p.s === 'seat')).map(dJ), 1e9), quieto = v < 2.4 || !montado();
    if (libre && quieto && ld < 15) S.ch += dt; else S.ch = Math.max(0, S.ch - dt * 2); if (libre && montado() && ld < 13 && v > 2.4) S.pg += dt; else S.pg = Math.max(0, S.pg - dt * 0.6);
    if (S.pg > 15) { S.pg = 0; S.cor = 6; say('¡TE CIERRAN EL PASO!', 'fall', 1.8); } if (S.cor > 0) { S.cor -= dt; if (montado()) CAR.v *= Math.exp(-2.2 * dt); }
    // ---- los agentes
    for (const p of S.cops) {
      p.ac = 'nada'; if (p.s === 'seat') { if (S.ch > 0.7 && p.car.v < 2.5 && dJ(p.car) < 26 && S.cor < 5) { p.car.v = 0; baja(p); } continue; } if (anda(p, dt)) continue;
      const d = dJ(p); if (montado() && copDodge(p, dt)) continue;
      if (libre && S.t > (S.rob ? 5.5 : 2) && (montado() ? v < 2.4 && Math.hypot(...carLocal(p.x, p.z).map((q, i) => Math.max(0, Math.abs(q) - (i ? CAR.K.w : CAR.K.l)))) < 1.1 : d < 1.4)) { detiene(S, p); return; }
      if (libre && (quieto && d < 24 || !montado() && d < 40)) copGo(p, R.x, R.z, p.tipo.v, dt); else { if (Math.hypot(p.x - p.car.x, p.z - p.car.z) > 60 && cam(p) > 70) [p.x, p.z] = copDoor(p.car, p.seat); monta(p, dt, p.tipo.v); }
    }
    if (S.sh < 0 && dm < 45) { S.sh = 5.5; const L = S.cops.filter(p => dJ(p.s === 'seat' ? p.car : p) < 45), g = L.find(p => p.tipo.b > 0.5 && p.s === 'run' && p.t > 4), p = g && !S.uf ? g : L[Math.random() * L.length | 0]; if (p) { S.uf = p === g; if (p === g) di(p, ['¡Uf... esperadme... uf!', '¡Que me va a dar algo!'][Math.random() * 2 | 0]); else if (S.k = !S.k) di(p, '¡Alto, policía!', 'pol-alto'); else di(p, '¡Que te pares!', 'pol-baja'); } }
    if (dm > 130 || !libre && dm > 45 || !sigue) S.far += dt; else S.far = Math.max(0, S.far - dt); if (S.far > (dm > 400 || !libre ? 3 : 7) || S.t > MAXCAZA || !montado() && !libre && WK.ph !== 'arrest' && S.t > 3) { say('¡LOS HAS DESPISTADO!<small>+' + (S.rob ? 500 : 300) + ' · se vuelven al control</small>', 'clean', 3); R.score += S.rob ? 500 : 300; vuelve(S, 60); }
  }
  function regresa(S, dt) {
    if ([...hay(S), ...S.cops].every(q => cam(q) > 170) && cam(S) > 170) { const i = S.imm; coloca(S); S.imm = i; return; } let ya = true;
    S.cars.forEach((c, k) => {
      const D = S.cops.filter(p => p.car === c); if (ido(c) || !D.length && !enCasa(S, c)) return; if (enCasa(S, c)) { const h = S.home[k][2]; c.v = 0; c.st = 0; c.h += angDiff(c.h, h) * clamp(dt * 2.5, 0, 1); c.vh = c.h; return; } ya = false; if (!D.every(p => p.s === 'seat')) { c.v = 0; return; }
      if (c.j < 0) c.j = 0; const o = S.cars[1 - k], tapa = !ido(o) && !enCasa(S, o) && Math.hypot(o.x - c.x, o.z - c.z) < 7 && Math.cos(c.h) * (o.x - c.x) + Math.sin(c.h) * (o.z - c.z) > 1 && (k || o.v > 0.5); while (c.j > 0 && (Math.hypot(S.tr[c.j][0] - c.x, S.tr[c.j][1] - c.z) < 2.6 || c.j < 60 && Math.hypot(c.x - S.home[k][0], c.z - S.home[k][1]) < 9)) c.j--;
      const [x, z] = c.j > 0 && S.tr[c.j] ? S.tr[c.j] : S.home[k], d = Math.hypot(x - c.x, z - c.z); if (rueda(c, x, z, tapa ? 0 : c.j > 0 ? 12 : Math.min(7, 0.8 + d * 1.2), dt) < 0.05 && c.j <= 0) [c.x, c.z] = S.home[k];
    });
    S.cops.forEach((p, i) => {
      p.ac = 'nada'; if (p.s === 'seat') { ya = false; if (enCasa(S, p.car)) baja(p); return; } if (anda(p, dt)) { ya = false; return; } if (alVolante() && copDodge(p, dt)) { ya = false; return; } const [x, z, h] = S.post[i];
      if (enCasa(S, p.car)) { if (Math.hypot(x - p.x, z - p.z) > 0.6 && p.stuck < 3) { ya = false; copGo(p, x, z, 1.8, dt); } else copFace(p, p.x + Math.cos(h), p.z + Math.sin(h), dt); }
      else { ya = false; if (Math.hypot(p.x - p.car.x, p.z - p.car.z) > 90) [p.x, p.z] = copDoor(p.car, p.seat); monta(p, dt, 3); }
      if (ido(p.car)) p.car = otro(S, S.cars.indexOf(p.car));
    });
    if (ya) { const i = S.imm; coloca(S); S.imm = i; }
  }
  // si otro de la sala los tiene ocupados, aquí se ve lo que hacen con él
  function ajeno(S, H, dt) {
    const q = H.st.ct, k = S.host ? clamp(dt * 7, 0, 1) : 1; S.host = H; S.rf = F[q[1]];
    S.cars.forEach((c, i) => { if (c.who || CAR === c && inCar() || !q[2][i]) return; const [x, z, h, fu] = q[2][i]; c.fuera = fu ? 1 : 0; const w = Math.hypot(x - c.x, z - c.z) > 25 ? 1 : k, ox = c.x, oz = c.z; c.x = lerp(c.x, x, w); c.z = lerp(c.z, z, w); c.h += angDiff(c.h, h) * w; c.vh = c.h; c.v = w < 1 ? Math.hypot(c.x - ox, c.z - oz) / Math.max(dt, 1e-3) : 0; c.spin += c.v * dt / c.K.r; });
    S.cops.forEach((p, i) => { if (!q[3][i]) return; const [x, z, h, s, sp, ci, se, ac] = q[3][i], st = ST[s]; p.car = S.cars[ci]; p.seat = Math.sign(se) || 1; p.tr = Math.abs(se) > 1 ? 1 : 0; p.ac = AC[ac]; if (p.s !== st) { setCop(p, st); if (st === 'step') { p.quick = true; copOut(p, p.seat); } if (st === 'board') p.f0 = [p.x, p.z]; } if (st === 'step') copPull(p); else if (st === 'run' || st === 'hold') { if (Math.hypot(x - p.x, z - p.z) > 12) { p.x = x; p.z = z; } p.x = lerp(p.x, x, k); p.z = lerp(p.z, z, k); p.h += angDiff(p.h, h) * k; p.sp = sp; } });
  }
  // ---- el control, contigo: si eres policía y estás allí a pie, también paras coches, pides los papeles y dejas pasar o multas
  let Y = null; const FALTA = ['ITV CADUCADA', 'SIN SEGURO', 'CARNÉ CADUCADO', 'UNA LUZ FUNDIDA', 'SIN CINTURÓN'], voz = n => VOZ.di('ctl-a-' + n, { x: R.x, z: R.z });
  function turno() {
    if (VID.rol() !== 'poli' || WK.ph !== 'free' || R.state !== 'walk' || !GAME.running) return null; const S = SITIOS.find(q => dJ(q) < q.r + 14); if (!S) return null;
    if (Y) { const c = Y.c, d = dJ(c) - c.K.l; if (d > 2.4) return null; const q = Y.f === 0 ? c.v < 0.4 ? 'PEDIR PAPELES' : '' : Y.f === 2 ? Y.mal ? 'PONER MULTA' : 'DEJAR PASAR' : ''; return q ? { ctl: S, c, q, x: c.x, z: c.z } : null; }
    let b = null, bd = 1e9; for (const c of TRA) { if (!c.onT || c.who || c.K.pie || c.cpS || c.bt || c.v < 1) continue; const cs = Math.cos(c.h), sn = Math.sin(c.h), u = cs * (R.x - c.x) + sn * (R.z - c.z), w = Math.abs(-sn * (R.x - c.x) + cs * (R.z - c.z)); if (u > 2 + c.v * 0.3 && u < 28 && w < 11 && u + w < bd) { bd = u + w; b = c; } } return b ? { ctl: S, c: b, q: 'DAR EL ALTO', x: b.x, z: b.z } : null;
  }
  function manda(b) {
    const c = b.c; R.h += angDiff(R.h, Math.atan2(c.z - R.z, c.x - R.x)); WK.sp = 0;
    if (b.q === 'DAR EL ALTO') { Y = { S: b.ctl, c, f: 0, t: 0, mal: null }; c.cpS = b.ctl; VID.V.alto = GAME.t + 1.8; voz('para'); say('ALTO<small>acércate y pídele los papeles</small>', 'info', 2); }
    else if (b.q === 'PEDIR PAPELES') { Y.f = 1; Y.t = 0; VID.V.alto = GAME.t + 1; voz('doc'); if (c.rid) c.rid.go = c.rid.pro = 0; }
    else { const m = Y.mal; R.score += m ? 150 : 100; VID.V.alto = GAME.t + 1; voz('ok'); say(m ? 'MULTA PUESTA<small>+150</small>' : 'CIRCULE<small>+100</small>', 'clean', 1.8); quita(c); Y = null; }
  }
  function turnos(dt) {
    if (!Y) return; const c = Y.c; Y.t += dt; if (!c.onT || c.who || VID.rol() !== 'poli' || !GAME.running || dJ(c) > 38 || Y.t > 45) { quita(c); Y = null; return; } c.alto = GAME.t + 0.3;
    if (Y.f === 1 && Y.t > 2.2) { Y.f = 2; Y.t = 0; Y.mal = Math.random() < 0.4 ? sel1(FALTA) : null; say(Y.mal ? Y.mal + '<small>ponle la multa</small>' : 'TODO EN ORDEN<small>déjale pasar</small>', Y.mal ? 'fall' : 'clean', 2.2); }
  }
  // ---- cada fotograma, un control
  function paso(S, dt) {
    if (VID.rol() === 'poli' && ['alto', 'pide', 'mira', 'caza'].includes(S.f)) vuelve(S, 0);   // a un compañero, ni pararlo ni perseguirlo
    S.t += dt; S.imm = Math.max(0, S.imm - dt); for (const p of S.cops) p.t += dt; const d = Math.hypot(R.x - S.x, R.z - S.z), v = vel(); if (!GAME.running && S.f !== 'libre') { coloca(S); return; }
    if (S.imm && d > S.r + 20 && (S.f === 'libre' || S.f === 'vuelve')) S.imm = 0;   // te has ido: si vuelves, te vuelven a parar
    const H = S.f === 'libre' ? enSala(S) : null; if (H) { ajeno(S, H, dt); return; } if (S.host) { S.host = null; fase(S, 'vuelve'); S.tr.length = 0; for (const c of S.cars) c.j = -1; for (const p of S.cops) if (p.s === 'hold') setCop(p, 'run'); return; }
    if (S.f === 'libre') {
      if (cam(S) > LEJOS || PARTIDA.juega) return; const u = !S.imm && alVolante() && !CAR.pol && VID.rol() !== 'poli' && GAME.running && R.state === 'walk' && !CTL.preso, g = Math.sign(CAR.v), viene = v > 0.5 && Math.cos(CAR.vh) * g * (S.x - R.x) + Math.sin(CAR.vh) * g * (S.z - R.z) > 0;
      if (CAR.ctl && alVolante() && GAME.running && R.state === 'walk' && VID.rol() !== 'poli' && !CTL.preso && !S.imm && d < S.r + 14) { S.tr.length = 0; fuga(S, 'es el coche que les robaste'); return; }
      bots(S, dt);
      S.cops.forEach((p, i) => { if (S.b && S.b.p === p) return; const q = S.post[i], n = dJ(p), a = q[2] + 0.5 * Math.sin(S.t * 0.4 + i); p.ac = 'jarras'; if (Math.hypot(q[0] - p.x, q[1] - p.z) > 0.6 && p.stuck < 3) { p.ac = 'nada'; copGo(p, q[0], q[1], 1.6, dt); } else copFace(p, n < 16 ? R.x : p.x + Math.cos(a), n < 16 ? R.z : p.z + Math.sin(a), dt); if (alVolante()) copDodge(p, dt); else if (n < 6 && !p.hola && WK.ph === 'free' && GAME.running) { p.hola = true; di(p, MAREO.t > 0 ? 'Uy... ¿Cuántas llevamos? No coja el coche, ¿eh?' : (VID.rol() === 'poli' ? ['¡Hombre, compañero!', '¿Te quedas al control?', 'Hoy hay faena', 'Échanos una mano'] : ['¡Buenas!', '¿Todo bien?', 'Circule, circule', 'Vaya sol, ¿eh?'])[i], i % 2 || MAREO.t > 0 ? null : 'pol-hola', 2.4); } if (n > 30) p.hola = false; });
      if (u && (d < S.r + 14 && viene || d < S.r - 3)) { fase(S, 'alto'); S.b = null; S.tr.length = 0; S.dm = d; S.dq = S.q = 0; S.p = cerca(S); di(S.p, 'Buenas... Pare aquí, por favor', 'para', 4.2); say('CONTROL DE POLICÍA<small>frena y para al lado del agente</small>', 'info', 3.2); } return;
    }
    const p = S.p, en = montado();
    if (S.f === 'preso') { for (const q of S.cops) if (!anda(q, dt)) { if (dJ(q) > 3) copGo(q, R.x + Math.cos(q.i * 1.6) * 2.4, R.z + Math.sin(q.i * 1.6) * 2.4, q.tipo.v, dt); else copFace(q, R.x, R.z, dt); q.ac = q.sp < 0.4 ? 'jarras' : 'nada'; } if (WK.ph !== 'arrest') { CTL.preso = null; vuelve(S, 60); } return; }
    if (S.f === 'caza') { caza(S, dt); return; } if (S.f === 'vuelve') { regresa(S, dt); return; }
    // ---- te han dado el alto: 'alto' (aún no has parado), 'pide' (parado, esperando los papeles) y 'mira'
    if (d > 230 || R.state !== 'walk' || WK.ph === 'pass') { vuelve(S, 20); return; } rastro(S); S.dm = Math.min(S.dm, d);
    for (const q of S.cops) if (q !== p) {
      q.ac = 'jarras'; if (en && copDodge(q, dt)) { q.ac = 'nada'; continue; }
      if (S.f === 'mira' && q === S.otro) { const a = 2.3 - clamp(S.t / 4.6, 0, 1) * 4.6, [x, z] = carPt(-Math.cos(a) * (CAR.K.l + 0.9), Math.sin(a) * (CAR.K.w + 1.1)); q.ac = copGo(q, x, z, 2.2, dt) || q.sp < 0.5 ? 'mira' : 'nada'; if (q.ac === 'mira') copFace(q, R.x, R.z, dt); } else copFace(q, R.x, R.z, dt);
    }
    if (S.f === 'alto') {
      p.ac = 'para'; const quieto = v < 0.7 && d < S.r + 12;
      if (!en || !copDodge(p, dt)) { const [x, z] = quieto ? ventana(p) : carPt(CAR.K.l + 4 + v * 0.9, carLocal(p.x, p.z)[1] < 0 ? -2.6 : 2.6), n = Math.hypot(x - p.x, z - p.z); if (n > (quieto ? 0.4 : 3) && n < 60 && Math.hypot(x - S.x, z - S.z) < S.r + 12) copGo(p, x, z, quieto ? 3.2 : p.tipo.v, dt); else copFace(p, R.x, R.z, dt); }
      if (!quieto) { const q = cerca(S); if (q !== p && dJ(q) < dJ(p) - 6) { p.ac = 'jarras'; S.p = q; if (S.t > 3) di(q, '¡Alto! ¡Pare aquí!', 'para'); } }
      S.dq = quieto ? S.dq + dt : 0; if (S.dq > 9) [p.x, p.z] = ventana(p); if (S.dq > 0.35 && dJ(p) < CAR.K.w + 2.2) { fase(S, 'pide'); S.a = [R.x, R.z]; S.q = 0; S.otro = cerca(S, p); return; }
      if (S.dm < S.r - 3 && d > S.r + 8 && d > S.dm + 12) fuga(S, 'te has saltado el control'); else if (S.dm < S.r - 3 && S.t > 20 && v > 2) fuga(S, 'no has parado'); else if (S.dm >= S.r - 3 && d > S.r + 24 || S.t > 45) vuelve(S, 8); return;
    }
    // si te mueves con el agente en la ventanilla, es una fuga
    if (Math.hypot(R.x - S.a[0], R.z - S.a[1]) > (en ? 4.5 : 9) || en && v > 4) { fuga(S, S.f === 'mira' ? 'te has dejado los papeles' : 'sin enseñar los papeles'); return; }
    const [x, z] = en ? ventana(p) : [R.x + Math.cos(R.h) * 1.1, R.z + Math.sin(R.h) * 1.1], ok = Math.hypot(x - p.x, z - p.z) < 0.5 || S.t > 5; if (ok) copFace(p, R.x, R.z, dt); else copGo(p, x, z, 2.4, dt);
    if (S.f === 'pide') {
      p.ac = ok ? 'mano' : 'nada'; if (ok && !S.q) { S.q = 1; S.t2 = 0; di(p, 'Hola, buenas. ¿Me deja la documentación?', 'doc', 4.2); say('DOCUMENTACIÓN<small>dásela, o acelera y date a la fuga</small>', 'info', 3.4); }
      if (S.q) { S.t2 += dt; if (S.t2 > 9) { S.t2 = 0; di(p, ['¿Me deja la documentación?', 'Los papeles, por favor'][Math.random() * 2 | 0]); } } return;
    }
    p.ac = S.t < 0.7 ? 'mano' : S.t < 5.2 ? 'lee' : 'pase'; if (S.q === 2 && S.t > 1) { S.q = 3; if (MAREO.t > 0) { S.sop = 1; di(p, 'Uy, uy, uy... Huele a cerveza. Sople aquí', 'sopla', 5.5); } else if (en && CAR.K.bug) di(p, 'Uy, uy, uy... ¿Y este buggy de dónde sale?', 'buggy', 4); else di(p, 'El carné, el seguro... Vale. ¿Y la ITV?', 'mira', 4.2); }
    if (S.sop) {   // alcoholemia: positivo, multa y de aquí no te mueves hasta que se te pase (mareo.js)
      p.ac = S.t < 7.6 ? 'mano' : 'jarras';
      if (S.sop === 1 && S.t > 8) {
        S.sop = 2;
        S.ts = S.t;
        di(p, 'Ha dado positivo. De aquí no se mueve', 'posi', 4.6);
        say('POSITIVO EN ALCOHOL<small>300 € de multa · espera a que se te pase</small>', 'fall', 3.6);
        R.score = Math.max(0, R.score - 300);
        sfxThump(90, 0.3, 0.2);
      } else if (S.sop === 2 && S.t > S.ts + 5.5 && !(MAREO.t > 0)) {
        S.sop = 0;
        di(p, 'Venga, ya puede seguir. Si bebe, no conduzca', 'libre', 5);
        say('PUEDES PASAR<small>ya se te ha pasado</small>', 'clean', 2.4);
        vuelve(S, 90);
        S.pase = { p, t: 3 };
      }
      return;
    }
    if (S.t > 5.4 && en && CAR.K.bug) {   // los buggys del circuito llevan el escape sin homologar: denuncia y a seguir
      di(p, 'Hombre... ese escape no está homologado, ¿eh? Pues nada, denuncia', 'tubo', 5);
      say('¡DENUNCIA!<small>200 € de multa · puedes seguir</small>', 'fall', 3.6);
      R.score = Math.max(0, R.score - 200);
      sfxThump(90, 0.3, 0.2);
      CAR.den = (CAR.den || 0) + 1;
      vuelve(S, 90);
      S.pase = { p, t: 3 };
      return;
    }
    if (S.t > 5.4) { di(p, 'Pues nada, todo en orden. ¡Buen viaje!', 'ok', 3.4); say('PUEDES PASAR<small>todo en orden</small>', 'clean', 2.4); vuelve(S, 90); S.pase = { p, t: 3 }; }
  }
  // ---- también paran a los que circulan: uno detrás de otro, los papeles y a seguir
  const quita = c => { c.alto = 0; };
  function bots(S, dt) {
    for (const c of TRA) if (c.cpS === S && Math.hypot(c.x - S.x, c.z - S.z) > S.r + 22) c.cpS = null; const B = S.b;
    if (!B) {
      if (cam(S) > 190 || (S.bw = (S.bw || 0) - dt) > 0) return; let b = null, bd = 1e9;
      for (const c of TRA) { if (!c.onT || c.who || c.K.pie || c.cpS === S || c.bt || c.v < 1 || Math.hypot(c.x - S.x, c.z - S.z) > S.r + 8) continue; const cs = Math.cos(c.h), sn = Math.sin(c.h);
        for (const p of S.cops) { if (p.s !== 'run') continue; const u = cs * (p.x - c.x) + sn * (p.z - c.z), w = Math.abs(-sn * (p.x - c.x) + cs * (p.z - c.z)); if (u > 3 + c.v * 0.4 && u < 17 && w < 11 && u + w < bd) { bd = u + w; b = { c, p, t: 0, f: 0 }; } } }
      if (b) { S.b = b; b.c.cpS = S; di(b.p, sel1(['¡Alto! Pare aquí', 'Control de policía', 'Pare un momento, por favor']), null, 2.4); } return;
    }
    const { c, p } = B; B.t += dt; if (!c.onT || c.who || B.t > 24 || Math.hypot(c.x - R.x, c.z - R.z) > 420) { quita(c); S.b = null; S.bw = 1; return; }
    c.alto = GAME.t + 0.3; const C = CAR; CAR = c; const [x, z] = ventana(p); CAR = C; const lib = c.v < 0.4, n = Math.hypot(x - p.x, z - p.z);
    if (B.f === 0) { p.ac = 'para'; if (lib) { p.ac = n > 1 ? 'nada' : 'mano'; if (copGo(p, x, z, 3.4, dt) || n < 0.55 || p.stuck > 3) { B.f = 1; B.t = 0; di(p, 'Documentación, por favor', dJ(p) < 18 ? 'doc' : null, 2.6); if (c.rid) c.rid.go = c.rid.pro = 0; } } else copFace(p, c.x, c.z, dt); return; }
    copFace(p, c.x, c.z, dt); p.ac = B.t < 1.8 ? 'mano' : B.t < 4.6 ? 'lee' : 'pase'; if (B.f === 1 && B.t > 4.6) { B.f = 2; di(p, sel1(['Todo en orden, circule', 'Puede seguir. ¡Buen viaje!', 'Gracias. Adelante']), null, 2.4); } if (B.t > 5.6) { quita(c); S.b = null; S.bw = VID.rol() === 'poli' && WK.ph === 'free' && dJ(S) < S.r + 14 ? 14 : 0.6; }
  }
  const sel1 = l => l[Math.random() * l.length | 0];
  // ---- robarles un coche: el que esté vacío y parado. Vuelve a su sitio cuando lo dejas y te alejas
  const deja = c => { const S = c.ctl; if (c.fuera) return true; return !S.host && !ido(S.cars[1 - S.cars.indexOf(c)]) && Math.abs(c.v) < 0.3 && (S.f === 'libre' || S.f === 'caza' || S.f === 'vuelve' && enCasa(S, c)) && !S.cops.some(p => p.car === c && (p.s === 'seat' || p.s === 'board' || p.s === 'step')); };
  function roba(c) {
    const S = c.ctl; if (!S) return; const ya = c.fuera; c.fuera = 1; c.ti = 0; if (VID.rol() === 'poli') { for (const p of S.cops) if (p.car === c) p.car = otro(S, S.cars.indexOf(c)); return; } if (ya && S.f !== 'caza' && dJ(S) > S.r + 30) return;
    if (S.f !== 'caza') S.tr.length = 0; fuga(S, 'les has robado el ' + c.K.n.toLowerCase());
  }
  function recupera(S, c) { if (c.who || CAR === c && (inCar() || WK.ph === 'pass') || S.f === 'caza' || S.f === 'preso') return; if (cam(c) < 150 || cam({ x: S.home[S.cars.indexOf(c)][0], z: S.home[S.cars.indexOf(c)][1] }) < 60 || !SH.solo(c.x, c.z, 130)) return; const [x, z, h] = S.home[S.cars.indexOf(c)]; Object.assign(c, { x, z, h, vh: h, v: 0, st: 0, i: 0, fuera: 0, used: false, seat: 0 }); const C = CAR; CAR = c; settleCar(-1); CAR = C; }
  function da() { const S = SITIOS.find(q => q.f === 'pide' && q.q); if (!S) return false; fase(S, 'mira'); S.q = 2; sfxBurst(0.08, 3200, 900, 0.12); return true; }
  // ---- el botón de dar los papeles
  const bt = document.getElementById('bDoc'); bt.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); da(); }); addEventListener('keydown', e => { if (e.code === 'KeyK' && !e.repeat && GAME.running && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) da(); });
  let precarga = false, bv = false;
  function tick(dt) {
    turnos(dt); let bot = false; for (const S of SITIOS) {
      if (S.pase) { S.pase.t -= dt; if (S.pase.t < 0) S.pase = null; } const w = S.pase && S.f === 'vuelve' ? S.pase.p : null; paso(S, dt); if (w) { w.ac = 'pase'; } bot ||= S.f === 'pide' && !!S.q && GAME.running;
      for (const c of S.cars) { if (c.who) c.fuera = 1; if (c.fuera) recupera(S, c); const suelto = c.fuera || S.f === 'caza' || S.f === 'preso' || S.host || S.f === 'vuelve' && !enCasa(S, c); [-1, 0, 1].forEach((k, i) => { c.ob[i][0] = c.x + Math.cos(c.h) * k * 1.2; c.ob[i][1] = c.z + Math.sin(c.h) * k * 1.2; c.ob[i][2] = suelto ? 0 : 0.86; }); }
      if (!precarga && GAME.running && SFX.ctx && Math.hypot(R.x - S.x, R.z - S.z) < 160) { precarga = true; VOZ.pre(['a', 'b'].flatMap(k => ['para', 'doc', 'mira', 'ok', 'fuga', 'buggy', 'tubo'].map(n => 'ctl-' + k + '-' + n))); VOZ.pre(POL_V); }
    }
    if (bot !== bv) { bv = bot; bt.style.display = bot ? 'block' : 'none'; }
  }
  function show(dt, t) {   // después de apoyar los coches en el suelo
    for (const S of SITIOS) {
      const d = Math.min(...S.cars.map(cam), ...S.cops.filter(p => p.s !== 'seat').map(cam)), f = S.host ? S.rf : S.f, al0 = f === 'caza' || f === 'preso', av = f === 'alto' || f === 'pide' || f === 'mira';
      S.cars.forEach((c, i) => { const al = al0 || CAR === c && !!VID.sir(); c.m.g.visible = cam(c) < 520; c.m.lamps.forEach((L, k) => { L.emissiveIntensity = al ? Math.sin(t * 17 + i * 2 + k * Math.PI) > 0 ? 3.4 : 0.15 : av ? 0.5 + 1.4 * Math.max(0, Math.sin(t * 6 + k * Math.PI)) : 0.25 + 0.5 * Math.max(0, Math.sin(t * 2.4 + k * Math.PI)); }); });
      for (const p of S.cops) {
        if (!p.fig) { if (d < 230 && --S.wait < 0) { S.wait = 12; p.fig = viste(p); } if (!p.fig) continue; } const q = p.s === 'seat' ? cam(p.car) : cam(p), I = p.fig.inn, on = I.visible = q < 300; p.fig.label.visible = false; if (!on) continue; p.sk = (p.sk || 0) + 1; if (q > 80 && p.sk % 3 && p.s === 'run') { I.position.x = p.x; I.position.z = p.z; continue; } p.fig.doc.visible = false; p.fig.body.scale.y = p.s === 'seat' ? Math.min(0.96, p.tipo.h) : p.tipo.h; copShow(p, S, q > 80 && p.s === 'run' ? dt * 3 : dt, t);
      }
      apLetreros(S, dt);
    }
  }
  const act = () => SITIOS.find(S => S.f !== 'libre' && S.f !== 'vuelve');
  function net() { const S = act() || SITIOS.find(q => q.f === 'vuelve' && q.cars.some(c => !ido(c) && !enCasa(q, c))); if (!S) return null; return [S.id, F.indexOf(S.f), S.cars.map(c => [r2(c.x), r2(c.z), r2(c.h % TAU), c.fuera ? 1 : 0]), S.cops.map(p => { const o = p.s === 'step'; return [r2(o ? p.tx : p.x), r2(o ? p.tz : p.z), r2(p.h % TAU), ST.indexOf(p.s), r2(p.sp), S.cars.indexOf(p.car), p.seat * (p.tr ? 2 : 1), Math.max(0, AC.indexOf(p.ac))]; })]; }
  const sir = () => { const S = SITIOS.find(q => (q.host ? q.rf : q.f) === 'caza' && hay(q).some(c => c.v > 1)); return S ? { cars: hay(S).sort((a, b) => dJ(a) - dJ(b)) } : null; };
  const hud = () => { const S = SITIOS.find(q => q.f === 'caza'); return S ? ' · POLICÍA A ' + Math.min(...hay(S).map(dJ), ...S.cops.filter(pie).map(dJ)).toFixed(0) + ' M' : ''; };
  return { turno, manda, rueda, SITIOS, TIPO, K1, haz, largo, viste, deja, roba, tick, show, net, sir, hud, da, coloca, fuga, act, preso: null, caza: () => SITIOS.some(q => q.f === 'caza') };
})();
window.__CTL = CTL;
