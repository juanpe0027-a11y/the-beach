'use strict';
// =====================================================================================
//  LA MOTO DE AGUA (blanca, amarillo lima y asiento verde) del puesto de Canet, sobre su remolque de arena. Te acercas, COGER, la empujas hasta el
//  agua, el remolque se queda en la orilla, subes y a correr. Para bajarte, llévala a la arena despacio.
//  Encima lleva la camilla de rescate: al subirte gira hacia atrás y va remolcada; otro jugador se puede tumbar en ella.
//  Fases (WK.ph): geton (ir a la popa) → push (empujarla) → flip (la camilla gira) → sit → drive → off → free.   Ejes: +X proa, +Z estribor
// =====================================================================================
const MOTO_K = { n: 'MOTO', l: 1.7, w: 0.6, ax: 1.2, tk: 0.5, r: 0.24, seat: [-0.22, -0.07, 0], door: [-0.2, 1.15], vm: [24, 24, 24], quad: true, ski: true };
// zone: por dónde salen los que hay que rescatar
const MOTOS = [[MOTO_HOME, [-1740, -820]], [MOTO2_HOME, [560, 1560]]].map(([home, zone]) => { const m = mkCar(home, MOTO_K); return Object.assign(m, { home, zone, onT: true, vy: 0, air: false, lean: 0, say: 0, fold: 1, tr2: { x: m.x, z: m.z, h: m.h } }); });
let MOTO = MOTOS[0]; CARS.push(...MOTOS);
// cambia unos colores por otros en una pieza ya hecha: [[de, a, condición]…]
function recolor(geo, list) { const g = geo.clone(), P = g.attributes.position, C = g.attributes.color, a = new T.Color(), b = new T.Color(); for (let i = 0; i < C.count; i++) for (const [f, t, ok] of list) { a.set(f); if (Math.abs(C.getX(i) - a.r) + Math.abs(C.getY(i) - a.g) + Math.abs(C.getZ(i) - a.b) < 0.004 && (!ok || ok(P.getX(i), P.getY(i), P.getZ(i)))) { b.set(t); C.setXYZ(i, b.r, b.g, b.b); break; } } return g; }
const [makeMoto, makeTrailer, makeMoto2, MOTO_T] = (() => {
  const YEL = 0xd2ea1c, WHT = 0xf0f3f2, SEAT = 0x5fcf2e, BLK = 0x15171a, GRY = 0x3a3e42;
  // sección a sección a lo largo de X; cada una, una línea de puntos [z, y] de babor a estribor
  const loft = secs => {
    const n = secs[0][1].length, p = [], ix = []; for (const [x, L] of secs) for (const [z, y] of L) p.push(x, y, z);
    for (let i = 0; i < secs.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    for (const [i, f] of [[0, 1], [secs.length - 1, 0]]) for (let j = 1; j < n - 1; j++) { const a = i * n; f ? ix.push(a, a + j + 1, a + j) : ix.push(a, a + j, a + j + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  };
  const dome = (list, pw = 0.7) => loft(list.map(([x, b, y0, y1]) => [x, Array.from({ length: 13 }, (_, i) => { const a = Math.PI - i / 12 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.pow(Math.abs(c), pw) * b, y0 + (y1 - y0) * Math.pow(s, pw)]; })]));
  const bar = (a, b, r, c) => { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), L = d.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.normalize())); return [new T.CylinderGeometry(r, r, L, 8), c, A.add(B).multiplyScalar(0.5).toArray(), [e.x, e.y, e.z]]; };
  const hull = [[-1.65, 0.5, 0.06, 0.14, 0.34], [-1.0, 0.58, 0.02, 0.14, 0.38], [0, 0.6, 0, 0.15, 0.43], [0.7, 0.56, 0.02, 0.2, 0.52], [1.2, 0.4, 0.12, 0.32, 0.6], [1.55, 0.18, 0.34, 0.48, 0.66], [1.72, 0.02, 0.58, 0.6, 0.68]];
  const H = q => (x => { let i = 0; while (i < hull.length - 2 && hull[i + 1][0] < x) i++; const A = hull[i], B = hull[i + 1]; return lerp(A[q], B[q], (x - A[0]) / (B[0] - A[0])); });
  const strip = (dy0, dy1, o) => s => { const L = []; for (let x = -1.6; x < 1.66; x += 0.11) { const b = H(1)(x) + o, d = H(4)(x), y0 = lerp(H(3)(x), d, dy0), y1 = lerp(H(3)(x), d, dy1), w = y => b * lerp(0.84, 1, (y - H(3)(x)) / (d - H(3)(x))) + 0.004; L.push([x, s > 0 ? [[w(y1), y1], [w(y0), y0]] : [[-w(y0), y0], [-w(y1), y1]]]); } return loft(L); };
  const paint = [], black = [];
  black.push([loft(hull.map(([x, b, k, c, d]) => [x, [[b, d], [b * 0.84, c], [0, k], [-b * 0.84, c], [-b, d]]])), BLK]);   // casco
  black.push([loft([-1.65, -1, 0, 0.5].map(x => [x, [[-H(1)(x) + 0.01, 0.33], [H(1)(x) - 0.01, 0.33]]])), GRY]);   // el suelo donde van los pies
  for (const s of [-1, 1]) {
    paint.push([strip(0.72, 1, 0.004)(s), WHT]); { const L = [[-1.0, 0.7], [-0.78, 0.7], [-0.6, 0.12], [-0.82, 0.12]].map(([x, q]) => { const c = H(3)(x), d = H(4)(x), y = lerp(c, d, q); return [x, y, s * (H(1)(x) * lerp(0.84, 1, q) + 0.008)]; }), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(L.flat(), 3)); g.setIndex(s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); black.push([g, YEL]); }
    for (let x = -1.62; x < 0.62; x += 0.28) paint.push(bar([x, H(4)(x) + 0.005, s * (H(1)(x) - 0.04)], [x + 0.29, H(4)(x + 0.29) + 0.005, s * (H(1)(x + 0.29) - 0.04)], 0.05, WHT));   // bordas
    black.push(bar([0.42, 1.0, s * 0.34], [0.36, 0.9, s * 0.26], 0.02, BLK), [new T.BoxGeometry(0.06, 0.12, 0.2), BLK, [0.4, 1.02, s * 0.4]], [new T.BoxGeometry(0.02, 0.09, 0.16), 0x9fb6c2, [0.366, 1.02, s * 0.4]]);   // espejos
    black.push([dome([[0.75, 0.02, 0, 0.02], [0.95, 0.09, 0, 0.035], [1.25, 0.07, 0, 0.03], [1.4, 0.01, 0, 0.01]]), 0xf4f6f4, [0, 0.74, s * 0.27], [s * 0.75, s * 0.18, -0.2]]);   // faros
  }
  paint.push([dome([[0.08, 0.2, 0.34, 0.86], [0.35, 0.25, 0.36, 0.95], [0.6, 0.33, 0.48, 0.97], [0.9, 0.34, 0.54, 0.91], [1.25, 0.25, 0.59, 0.82], [1.5, 0.1, 0.63, 0.74]]), YEL], [dome([[0.4, 0.5, 0.34, 0.6], [0.7, 0.55, 0.45, 0.72], [1.0, 0.48, 0.5, 0.76], [1.3, 0.34, 0.56, 0.75], [1.6, 0.13, 0.6, 0.71], [1.72, 0.03, 0.64, 0.69]], 0.55), WHT], [dome([[-1.5, 0.19, 0.33, 0.58], [-1.2, 0.23, 0.33, 0.68], [-0.5, 0.21, 0.33, 0.68], [0.15, 0.2, 0.33, 0.74]], 0.5), WHT]);
  black.push([dome([[-1.36, 0.12, 0.66, 0.78], [-1.2, 0.19, 0.65, 0.89], [-0.85, 0.2, 0.65, 0.89], [-0.74, 0.18, 0.65, 0.82], [-0.2, 0.17, 0.65, 0.81], [0.1, 0.15, 0.68, 0.87], [0.2, 0.1, 0.7, 0.87]], 0.55), SEAT]);   // asiento de dos plazas
  black.push([dome([[0.5, 0.16, 0, 0.03], [0.85, 0.25, 0, 0.04], [1.2, 0.14, 0, 0.03]]), BLK, [0.06, 1.14, 0], [0, 0, -0.24]], [new T.BoxGeometry(0.12, 0.12, 0.3), GRY, [0.3, 0.98, 0], [0, 0, 0.5]], bar([-1.5, 0.62, -0.17], [-1.5, 0.62, 0.17], 0.018, GRY), [new T.CylinderGeometry(0.1, 0.12, 0.16, 14), GRY, [-1.7, 0.16, 0], [0, 0, Math.PI / 2]]);
  const hb = [bar([-0.02, -0.16, 0], [0, 0.04, 0], 0.04, BLK), [new T.BoxGeometry(0.1, 0.07, 0.2), GRY, [0.01, 0.06, 0]]];
  for (const s of [-1, 1]) hb.push(bar([0, 0.05, s * 0.05], [-0.03, 0.14, s * 0.26], 0.017, BLK), bar([-0.03, 0.137, s * 0.26], [-0.052, 0.141, s * 0.44], 0.022, GRY));
  // la camilla: el origen es la bisagra de popa; la tabla cuelga hacia atrás (-X)
  const cs = [[loft([[-1.72, 0.2], [-1.62, 0.33], [-1.2, 0.38], [-0.45, 0.38], [-0.12, 0.3], [-0.04, 0.2]].map(([x, b]) => [x, [[-b, -0.27], [-b - 0.03, -0.32], [-b * 0.8, -0.38], [b * 0.8, -0.38], [b + 0.03, -0.32], [b, -0.27], [-b, -0.27]]])), 0xffd21f], [new T.BoxGeometry(1.25, 0.012, 0.5), 0x24272a, [-0.85, -0.262, 0]]];
  for (const s of [-1, 1]) { cs.push(bar([0, 0, s * 0.12], [-0.12, -0.3, s * 0.18], 0.018, 0xb9bec2)); for (const x of [-0.3, -0.85, -1.4]) cs.push(bar([x - 0.13, -0.24, s * 0.35], [x + 0.13, -0.24, s * 0.35], 0.016, 0xd01c20), bar([x - 0.13, -0.24, s * 0.35], [x - 0.15, -0.28, s * 0.35], 0.014, 0xd01c20), bar([x + 0.13, -0.24, s * 0.35], [x + 0.15, -0.28, s * 0.35], 0.014, 0xd01c20)); }
  cs.push(bar([0, 0, -0.15], [0, 0, 0.15], 0.02, 0xb9bec2)); const gC = mergeParts(cs);
  const gP = mergeParts(paint), gB = mergeParts(black), gH = mergeParts(hb), two = m => { m.side = T.DoubleSide; return m; };
  const mP = two(new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.05, clearcoat: 0.9, clearcoatRoughness: 0.08 })), mB = two(MAT(0xffffff, 0.6, 0.05, { vertexColors: true }));
  const tx = canvasTex(256, 96, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#15171a'; c.font = 'italic 900 84px Arial'; c.textAlign = 'center'; c.fillText('130', w / 2, 78); }), mT = MAT(0xffffff, 0.5, 0, { map: tx, transparent: true, polygonOffset: true, polygonOffsetFactor: -3 });
  const makeMoto = () => {
    const g = new T.Group(); for (const [a, m] of [[gP, mP], [gB, mB]]) { const o = new T.Mesh(a, m); o.castShadow = o.receiveShadow = true; g.add(o); }
    for (const s of [-1, 1]) { const o = new T.Mesh(new T.PlaneGeometry(0.4, 0.15), mT); o.position.set(-0.95, 0.52, s * 0.243); if (s < 0) o.rotation.y = Math.PI; g.add(o); }
    const swm = new T.Mesh(gH, mB); swm.position.set(0.12, 0.93, 0); swm.castShadow = true; g.add(swm); const sled = new T.Mesh(gC, mB); sled.castShadow = sled.receiveShadow = true; sled.position.set(-1.64, 0.6, 0); g.add(sled); scene.add(g); return { g, wheels: [], swm, sled, quad: true };
  };
  // la del Puerto de Sagunto: blanca y turquesa, con la proa negra, S.O.S en rojo y la camilla lima con las asas verdes
  const TUR = 0x22a9b5, gP2 = recolor(gP, [[YEL, TUR]]), gB2 = recolor(gB, [[YEL, TUR], [SEAT, 0xe6e9ea], [BLK, WHT, (x, y) => y < 0.6 && x < 1.1]]), gC2 = recolor(gC, [[0xffd21f, 0xd6e81c], [0xd01c20, 0x2fd68c]]);
  const dec = (w, h, f) => MAT(0xffffff, 0.5, 0, { map: canvasTex(w, h, (c, a, b) => { c.clearRect(0, 0, a, b); c.textAlign = 'center'; c.textBaseline = 'middle'; f(c, a, b); }), transparent: true, polygonOffset: true, polygonOffsetFactor: -3, side: T.DoubleSide });
  const mS = dec(256, 96, (c, w, h) => { c.fillStyle = '#d01c20'; c.font = '900 84px Arial'; c.fillText('S.O.S', w / 2, h / 2 + 4); }), mW = dec(768, 128, (c, w, h) => { c.fillStyle = '#22a9b5'; c.beginPath(); c.moveTo(0, 20); c.lineTo(210, 20); c.lineTo(270, 74); c.lineTo(70, 74); c.closePath(); c.fill(); c.fillStyle = '#15171a'; c.font = 'italic 900 66px Arial'; c.fillText('RESCATE', 510, 66, 440); });
  const makeMoto2 = () => {
    const g = new T.Group(); for (const [a, m] of [[gP2, mP], [gB2, mB]]) { const o = new T.Mesh(a, m); o.castShadow = o.receiveShadow = true; g.add(o); }
    for (const s of [-1, 1]) for (const [m, w, h, x, y, z, tl] of [[mS, 0.42, 0.16, -0.05, 0.56, 0.262, 0], [mW, 1.25, 0.2, -0.45, 0.275, 0.575, 0.36]]) { const o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.position.set(x, y, s * z); o.rotation.order = 'YXZ'; o.rotation.y = s < 0 ? Math.PI : 0; o.rotation.x = tl; g.add(o); }
    const swm = new T.Mesh(gH, mB); swm.position.set(0.12, 0.93, 0); swm.castShadow = true; g.add(swm); const sled = new T.Mesh(gC2, mB); sled.castShadow = sled.receiveShadow = true; sled.position.set(-1.64, 0.6, 0); g.add(sled); scene.add(g); return { g, wheels: [], swm, sled, quad: true };
  };
  // el remolque: dos ejes de ruedas gordas para la arena y las cunas donde apoya el casco
  const wh = []; for (const x of [0.05, -0.6]) { wh.push(bar([x, 0.24, -0.5], [x, 0.24, 0.5], 0.025, 0x8f9498)); for (const s of [-1, 1]) wh.push([new T.TorusGeometry(0.155, 0.095, 10, 22), 0x1c1d1e, [x, 0.245, s * 0.5]], [new T.CylinderGeometry(0.1, 0.1, 0.12, 14), 0xd8dadb, [x, 0.245, s * 0.5], [Math.PI / 2, 0, 0]]); }
  for (const s of [-1, 1]) wh.push(bar([-1.3, 0.32, s * 0.3], [0.7, 0.32, s * 0.3], 0.03, 0x9ea4a8), bar([0.7, 0.32, s * 0.3], [1.45, 0.36, 0], 0.03, 0x9ea4a8), [new T.BoxGeometry(1.7, 0.07, 0.1), 0x24272a, [-0.35, 0.42, s * 0.3], [s * -0.3, 0, 0]]);
  for (const x of [-1.3, -0.3, 0.7]) wh.push(bar([x, 0.32, -0.3], [x, 0.32, 0.3], 0.026, 0x9ea4a8));
  const gT = mergeParts(wh), makeTrailer = () => { const o = new T.Mesh(gT, mB); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  return [makeMoto, makeTrailer, makeMoto2, { loft, dome, bar }];
})();
MOTOS[0].m = makeMoto(); MOTOS[1].m = makeMoto2(); for (const M of MOTOS) M.trl = makeTrailer();
// la camilla: fold 1 = recogida encima de la moto, 0 = remolcada detrás, a ras de agua
const slT = { v: V3(), p: V3(), q: new T.Quaternion(), r: new T.Quaternion().setFromAxisAngle(V3(0, 0, 1), -Math.PI / 2) };
function dressSled(m, fold) { if (!m.sled) return; const pit = Math.asin(clamp(slT.v.set(1, 0, 0).applyQuaternion(m.g.quaternion).y, -1, 1)); m.sled.rotation.z = -Math.PI * ease(fold) - pit * (1 - fold) * 1.05; m.sled.updateMatrixWorld(true); }
function sledPose(m) { m.sled.updateWorldMatrix(true, false); m.sled.localToWorld(slT.p.set(-1.92, -0.12, 0)); m.sled.getWorldQuaternion(slT.q).multiply(slT.r); return slT; }   // dónde van los pies del que va tumbado
// el segundo: se acerca andando a la moto de otro jugador y se tumba en la camilla
function sledHost(id) { const P = NET.peers[id], V = P && P.vis; return V && P.st && P.st.j && (CARS[P.st.j[11]] || JEEP).K.ski && P.st.j[10] > 0.5 && V.jeep && V.jeep.sled ? { P, V, m: V.jeep } : null; }
function nearSled() { for (const id in NET.peers) { const h = sledHost(id); if (!h || Math.abs(h.P.st.j[8]) > 3 || Object.values(NET.peers).some(q => q.st && q.st.sl === id)) continue; const g = h.m.g.position; if (Math.hypot(R.x - g.x, R.z - g.z) < 5) return id; } return null; }
function beginSled(id) { WK.sled = id; WK.sf = [R.x, R.y, R.z]; WK.press = true; WK.camT = 9; setPh('sled'); say('EN LA CAMILLA<small>agárrate: conduce ' + esc(NET.peers[id].st.n || 'el otro') + '</small>', 'clean', 2.4); }
function updateSled(dt) {
  WK.t += dt; WK.near = WK.car = false; WK.item = null; const h = sledHost(WK.sled), k = IN.kb; WK.lost = h ? 0 : (WK.lost || 0) + dt; Object.assign(R, { turn: 0, yr: 0, kiteIn: 0, foil: 0, yaw: Math.PI / 2 }); RIDER.state = 'walk'; RIDER.vel.set(0, 0, 0);
  const leave = () => { const p = nearestSpot(R.x, R.z, canWalk, 1500) || [BASE2.x, BASE2.z + 7]; WK.sled = null; [R.x, R.z] = p; R.y = groundH(...p); R.v = 0; WK.sp = 0; WK.look = null; WK.press = true; setPh('free'); say('A PIE', 'info', 1.2); };
  if (!h) { if (WK.lost > 0.3 && SH.hereda(WK.sc)) return; if (WK.lost > 1.2) leave(); return; }
  const j = h.P.st.j; WK.sc = j[11]; R.v = Math.abs(j[8]); const cx = IN.R.x + (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0); WK.cy += cx * 2.4 * dt; WK.cp = clamp(lerp(WK.cp, 0.25, dt) - IN.R.y * 1.4 * dt, 0, 1.1); WK.camT = Math.abs(cx) > 0.05 ? 0 : WK.camT + dt; if (WK.camT > 1.2) WK.cy += angDiff(WK.cy, R.h) * clamp(dt * Math.min(1, WK.camT - 1.2) * 2, 0, 1);
  const act = IN.btn.jump || IN.btn.exit || k.Enter; if (act && !WK.press && !(window.__SOC && SOCO.boton())) { if (groundH(R.x, R.z) > -1.6) { leave(); return; } say('AQUÍ CUBRE<small>espera a estar cerca de la arena</small>', 'info', 2); } WK.press = act;
}
function placeSled(t) {
  const h = sledHost(WK.sled); if (h) { const s = sledSeat(h.m), k = ease(WK.t / 0.8), v = slT.v.set(1, 0, 0).applyQuaternion(h.m.g.quaternion); if (k < 1) s.p.lerp(wkT.a.set(...WK.sf), 1 - k); riderRoot.position.copy(s.p); riderRoot.quaternion.copy(s.q); R.h = Math.atan2(v.z, v.x); R.x = s.p.x; R.y = s.p.y - 0.4; R.z = s.p.z; }
  inner.position.y = -0.9; trick.rotation.set(0, 0, 0); body.rotation.y = Math.PI / 2; riderRoot.updateMatrixWorld(true); poseSled(WK.sled, t); placeGear(0); if (HUMAN) poseHuman(HUMAN, J);
}
function poseProne(t) {   // tumbado boca abajo, agarrado a las asas y con la cabeza levantada
  poseWalk({ sp: 0, gait: 0, cr: 0, carry: 0, right: 0, kg: 0 }, HUMAN, 'kite', t); const b = 0.01 * Math.sin(t * 13);
  for (const [A, E, S, F, K, To, s] of [[J.aF, J.eF, J.sF, J.fF, J.kF, J.toeF, 1], [J.aB, J.eB, J.sB, J.fB, J.kB, J.toeB, -1]]) { A.set(s * 0.33, 1.66, 0.1); E.lerpVectors(S, A, 0.45); E.x += s * 0.13; E.z -= 0.02; F.z = -0.02; K.z = 0; To.set(F.x + s * 0.03, F.y - 0.15, -0.06); }
  J.hd.z = -0.06 + b; J.hd.y -= 0.02; J.ch.z = -0.02; J.fw.set(0, 0.35, 1).normalize(); J.gF = J.gB = 1;
}
function placeSleds(t) {   // los de la camilla, pegados a su moto cuando ya se ha movido
  for (const id in NET.peers) { const P = NET.peers[id]; if (!P.vis || !P.st || !P.st.sl) continue; const mine = P.st.sl === NET.id && WK.ph === 'drive' && CAR === MOTO, h = mine ? null : sledHost(P.st.sl), m = mine ? MOTO.m : h && h.m; if (!m) continue; const s = sledSeat(m); P.pos.copy(s.p); P.q.copy(s.q); P.vis.inn.position.copy(s.p); P.vis.inn.quaternion.copy(s.q); P.vis.inn.updateMatrixWorld(true); P.vis.label.position.set(s.p.x, s.p.y + 1.6, s.p.z); }
  if (WK.ph === 'sled') placeSled(t); if (window.__SH) SH.coloca(t);
}
function motoHome(L = MOTOS) { for (const M of L) if (!M.npc && !M.who && !(L.length > 1 && M.n && window.__SH && !SH.solo(M.x, M.z, 60))) Object.assign(M, M.agua ? PLAT.casa(M) && M.home : M.home, { ba: null, ep: false, n: M.n ? M.n + 1 : 0, tgt: null, onT: !!M.trl, v: 0, vh: M.home.h, st: 0, vy: 0, air: false, lean: 0, fold: 1, used: false, y: M.agua || M.K.zod ? 0.16 : groundH(M.home.x, M.home.z) + 0.38 }); }
const seaward = (x, z) => inland(x, z) + Math.PI;
// apoyada en el remolque, varada en la orilla o flotando con las olas
function settleMoto(dt, C = MOTO) {
  const c = Math.cos(C.h), s = Math.sin(C.h), at = (a, b) => { const x = C.x + c * a - s * b, z = C.z + s * a + c * b, g = groundH(x, z), e = window.__PLAT ? PLAT.sup(x, z) : -9; return C.onT ? g + 0.38 : Math.max(e > -9 ? e : g + 0.02, surfaceH(x, z, GAME.t) - 0.2); };
  const f = at(1.2, 0), b = at(-1.2, 0), l = at(0, -0.5), r = at(0, 0.5), k = dt < 0 ? 1 : clamp(dt * 9, 0, 1), plane = C.onT ? 0 : smooth(3, 13, Math.abs(C.v)), y = Math.max((f + b + l + r) / 4 + 0.1 * plane, C.onT || window.__PLAT && PLAT.sup(C.x, C.z) > -9 ? -9 : groundH(C.x, C.z) + 0.02);
  if (dt > 0 && !C.onT && WK.ph === 'drive' && CARU === C) {   // salta en las olas si va rápida
    const up = (y - C.ly) / dt; C.vy -= 9.8 * dt; const ny = C.y + C.vy * dt;
    if (ny > y + 0.02) { C.y = ny; C.air = C.y > y + 0.25; C.jt = (C.jt || 0) + dt; C.jm = Math.max(C.jm || 0, C.y - y); } else {
      if (C.jt > 0.7 && C.jm > 0.9 && GAME.running) { const n = Math.round(C.jm * 120 + C.jt * 60); R.score += n; say('' + (C.K.zod ? '¡SALTO CON LA ZODIAC!' : '¡SALTO CON LA MOTO!') + '<small>' + C.jm.toFixed(1).replace('.', ',') + ' m · +' + n + '</small>', 'clean', 1.6); } C.jt = C.jm = 0;
      if (C.air && C.vy < -2) { sfxSplash(C.vy < -5 ? 1.1 : 0.5); if (C.vy < -5) sfxThump(70, 0.5, 0.25); for (let i = 0; i < (C.vy < -5 ? 60 : 24); i++) emit(C.x, C.y + 0.2, C.z, (Math.random() - 0.5) * 6, 1 + Math.random() * 2.5, (Math.random() - 0.5) * 6, 0.3, 0.8); } C.air = false; C.y = lerp(C.y, y, clamp(dt * 14, 0, 1)); C.upk = Math.max(up, (C.upk || 0) - 22 * dt);   // lo rápido que subía hace un momento: al pasar la cresta sale despedida con esa velocidad
      const go = C.upk > 1.7 && up < C.upk * 0.45; C.vy = (go ? clamp(C.upk * 0.9 + 0.8, 2, 7.2) : clamp(up, -2, 3.2)) * plane; if (go) { C.upk = 0; if (plane > 0.5) { C.y = Math.max(C.y, y) + 0.05; sfxThump(110, 0.3, 0.2); } } }
  } else { C.y = lerp(C.y, y, k); C.vy = 0; C.air = false; }
  C.ly = y; const p = (f - b) / 2.4 + C.pit + 0.05 * plane, q = (r - l) - C.lean, X = V3(c, p, s).normalize(), Z = V3(-s, q, c).normalize(), Y = V3().crossVectors(Z, X).normalize(); Z.crossVectors(X, Y);
  C.q.slerp(basisQ(X, Y, Z), C.air ? k * 0.2 : k); C.m.g.position.set(C.x, C.y, C.z); C.m.g.quaternion.copy(C.q); C.m.swm.rotation.y = C.K.zod ? C.st : -C.st; C.m.g.updateMatrixWorld(true);
  { const on = C.npc === 2 || CARU === C && (WK.ph === 'flip' && WK.t > 1 || WK.ph === 'sit' || WK.ph === 'drive' || WK.ph === 'off' || PL.on && PL.moto); if (dt > 0) C.fold = clamp(C.fold + (on ? -dt : dt) / 1.1, 0, 1); dressSled(C.m, C.fold); }
  if (!C.trl) return; const t = C.tr2; if (C.onT && !(t.tug >= 0)) { t.x = C.x; t.z = C.z; t.h = C.h; }
  const tc = Math.cos(t.h), ts = Math.sin(t.h), g0 = groundH(t.x + tc * 0.4, t.z + ts * 0.4), g1 = groundH(t.x - tc * 0.9, t.z - ts * 0.9), TX = V3(tc, (g0 - g1) / 1.3, ts).normalize(), TZ = V3(-ts, 0, tc); C.trl.position.set(t.x, groundH(t.x, t.z), t.z); C.trl.quaternion.copy(basisQ(TX, V3().crossVectors(TZ, TX), TZ));
}
// un sitio firme al lado de la moto cuando está a flote en el puerto
function pantalanJunto(C) { if (!marAt(C.x, C.z)) return null; for (let r = 1.1; r < 3.6; r += 0.3) for (let k = 0; k < 20; k++) { const a = k / 20 * TAU, x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r, m = marAt(x, z); if ((m === 2 || m === 3) && canWalk(x, z)) return [x, z]; } return null; }
function updateMoto(dt) {
  WK.t += dt; const t = WK.t, k = IN.kb, C = MOTO; WK.cr = 0; WK.near = false; R.kiteIn = 0; R.foil = 0; R.turn = 0; R.yr = 0; R.yaw = Math.PI / 2; R.v = 0; RIDER.state = 'walk'; RIDER.vel.set(0, 0, 0); RIDER.edge = 0; WK.pu = 0;
  const sea = PL.keep ? C.h : seaward(C.x, C.z), end = Math.cos(C.h - sea) > 0 ? -1 : 1;   // se empuja por el lado de tierra
  if (WK.ph === 'geton' && !C.onT && (groundH(C.x, C.z) < -1.05 || PLAT.en(C.x, C.z)) && groundH(R.x, R.z) > 0) {   // está a flote al lado de un pantalán: se sube de un salto
    const a = Math.atan2(C.z - R.z, C.x - R.x); R.h += clamp(angDiff(R.h, a), -8 * dt, 8 * dt); WK.sp = 0; if (t > 0.25) { C.p0 = [R.x, R.z]; C.vh = C.h; PL.keep = true; setPh('sit'); if (C.K.nm) say(C.K.nm + '<small>hasta ' + Math.round(C.K.mv * 3.6) + ' km/h · en el puerto, despacio</small>', 'info', 2.4); }
  } else if (WK.ph === 'geton') {
    const [x, z] = carPt(end * (C.K.em || 2.12), 0), d = Math.hypot(x - R.x, z - R.z), a = Math.atan2(z - R.z, x - R.x), look = Math.atan2(C.z - R.z, C.x - R.x);
    if (d > 0.22 && t < 3.5) { R.h += clamp(angDiff(R.h, a), -9 * dt, 9 * dt); WK.sp = lerp(WK.sp, Math.min(3, d * 2.8 + 0.4), clamp(dt * 6, 0, 1)); stepTo(a, Math.min(d, WK.sp * dt)); WK.gait += gaitRate(WK.sp) * dt; }
    else { WK.sp = 0; R.h += clamp(angDiff(R.h, look), -7 * dt, 7 * dt); if (Math.abs(angDiff(R.h, look)) < 0.1 || t > 4.5) { C.pe = end; C.pv = 0; C.px = R.x; C.pz = R.z; setPh('push'); say('¡AL AGUA CON ELLA!', 'info', 1.6); } }
    R.y = groundH(R.x, R.z);
  } else if (WK.ph === 'push') {
    const want = groundH(C.x, C.z), e = C.pe; C.pv = lerp(C.pv, C.onT ? 3 : 1.8, clamp(dt * 1.6, 0, 1)); WK.pu = ease(t / 0.5);
    if (t > 0.5) { C.x += Math.cos(sea) * C.pv * dt; C.z += Math.sin(sea) * C.pv * dt; C.h += clamp(angDiff(C.h, sea + (e > 0 ? Math.PI : 0)), -0.6 * dt, 0.6 * dt); WK.sp = C.pv; } else WK.sp = 0;
    const [x, z] = carPt(e * (C.K.em || 2.12), 0), q = ease(t / 0.5); R.x = lerp(C.px, x, q); R.z = lerp(C.pz, z, q); R.h += angDiff(R.h, C.h + (e > 0 ? Math.PI : 0)) * clamp(dt * 8, 0, 1); R.y = groundH(R.x, R.z);
    const g0 = WK.gait; WK.gait += gaitRate(WK.sp) * dt; if (Math.floor(g0 / Math.PI) !== Math.floor(WK.gait / Math.PI)) footfall(Math.floor(WK.gait / Math.PI) % 2 ? 1 : -1);
    WK.cy += angDiff(WK.cy, sea + 0.5) * clamp(dt * 1.2, 0, 1);
    if (C.onT && want < -0.45) { C.onT = false; sfxSplash(0.4); }   // flota y el remolque se queda en la orilla
    if (want < -0.8 || t > 60) { C.p0 = [R.x, R.z]; C.vh = C.h; WK.pu = 0; setPh(C.K.zod ? 'sit' : 'flip'); }
  } else if (WK.ph === 'flip') {   // se aparta a un lado y la camilla gira hacia atrás
    const q = ease(t / 1.1), a = C.pe * lerp(2.12, 0.1, q), b = -1.15 * Math.sin(Math.PI / 2 * Math.min(1, q * 1.6)), [x, z] = carPt(a, b); if (t < 1.1) { WK.sp = 1.6; R.h += angDiff(R.h, Math.atan2(z - R.z, x - R.x)) * clamp(dt * 8, 0, 1); WK.gait += gaitRate(1.6) * dt; } else { WK.sp = 0; R.h += angDiff(R.h, Math.atan2(C.z - R.z, C.x - R.x)) * clamp(dt * 6, 0, 1); }
    R.x = x; R.z = z; R.y = Math.max(groundH(x, z), -1.05); if (t > 2.15) { C.p0 = [R.x, R.z]; setPh('sit'); }
  } else if (WK.ph === 'sit') {
    C.seat = ease(t / 1.1); C.h += clamp(angDiff(C.h, sea), -2.6 * dt, 2.6 * dt); C.vh = C.h;
    if (t > 1.15 && Math.abs(angDiff(C.h, sea)) < 0.5 || t > 3) { C.seat = 1; PL.keep = false; C.used = true; C.off = false; C.vy = 0; C.ba = null; WK.press = true; WK.camT = 9; setPh('drive'); sfxThump(80, 0.4, 0.3); if (PLAT.en(C.x, C.z)) say('MARCHA ATRÁS<small>mantén ATRÁS y baja sola de la plataforma</small>', 'clean', 3); else say('¡A FONDO!<small>derecha: pulsa para acelerar y arrastra para mirar · izquierda: gira</small>', 'clean', 2.8); }
  } else if (WK.ph === 'drive') {
    const P = pedals(C, dt), ix = P.ix; let iy = P.iy; const bk = P.brake && !C.air && !C.off;
    const [cx, cy] = carLook(dt); WK.cy += cx * 1.25 * dt; WK.cp = clamp(WK.cp - cy * 0.6 * dt, -0.02, 1.1); WK.camT = Math.abs(cx) + Math.abs(cy) > 0.05 ? 0 : WK.camT + dt;
    if (WK.camT > 1.2) { WK.cy += angDiff(WK.cy, C.h) * clamp(dt * Math.min(1, WK.camT - 1.2) * (0.8 + Math.min(2.4, Math.abs(C.v) * 0.3)), 0, 1); WK.cp = lerp(WK.cp, 0.2, clamp(dt * 0.8, 0, 1)); }
    const act = P.exit; C.say = Math.max(0, C.say - dt);
    if (act && !WK.press) { C.off = true; } WK.press = act;
    if (C.off) iy = 0; C.gas = C.air ? 0.4 * iy : iy;
    const v0 = C.v, av = Math.abs(C.v);
    if (!C.air) { if (bk) C.v -= Math.sign(C.v) * Math.min(av, 7.5 * dt); if (iy > 0) C.v += (C.v < 0 ? 9 : (C.K.ma || 8.5) * (1 - (C.v / ((C.K.mv || 24) * (C.brio || 1))) ** 2)) * iy * dt; else if (iy < 0) C.v += (C.v > 0.3 ? 8 : 2.6 * Math.max(0, 1 + C.v / 3.5)) * iy * dt; C.v -= Math.sign(C.v) * Math.min(av, ((iy ? 0.1 : 0.7) + 0.10 * av * (iy ? 0 : 1) + (C.off ? 6 : 0) + Math.abs(ix) * av * 0.05) * dt); }
    C.st = lerp(C.st, ix * 0.45, clamp(dt * 6, 0, 1)); const yr = C.st / 0.45 * (0.25 + 1.25 * smooth(0, 7, av)) * (1 - 0.35 * av / 24) * (iy > 0.1 ? 1 : 0.7) * (C.air ? 0.3 : 1) * (C.v < -0.2 ? -1 : 1) * (bk ? 1.7 : 1);
    if (C.tq) TOQUE.lleva(C, dt, ix); else { C.h += yr * dt; C.vh += angDiff(C.vh, C.h) * clamp(dt * (C.air ? 0 : bk ? 1 : 3.2), 0, 1); }   // si le han dado de lado, va cruzada (toque.js)
    C.lean = lerp(C.lean, C.st / 0.45 * 0.34 * smooth(2, 12, av), clamp(dt * 4, 0, 1)); C.pit = lerp(C.pit, clamp((C.v - v0) / dt * 0.012, -0.05, 0.065), clamp(dt * 4, 0, 1));
    const vx = Math.cos(C.vh) * C.v, vz = Math.sin(C.vh) * C.v, nx = clamp(C.x + vx * dt, -3350, 3350), nz = Math.max(C.z + vz * dt, -3350), nose = (C.v < 0 ? -1 : 1) * (C.K.nz || 1.5), nw = C.K.nw || 0.5; let hit = null; const rl = PLAT.rail(C, dt, iy);
    if (!rl) for (const [a, b] of [[nose, 0], [nose * 0.6, nw], [nose * 0.6, -nw], [0, 0]]) { const h = solidAt(nx + Math.cos(C.h) * a - Math.sin(C.h) * b, nz + Math.sin(C.h) * a + Math.cos(C.h) * b, 'moto') || C.K.zod && platEn(nx + Math.cos(C.h) * a - Math.sin(C.h) * b, nz + Math.sin(C.h) * a + Math.cos(C.h) * b) && 'la plataforma'; if (h && h !== 'playa') { hit = h; break; } if (h) hit = h; }
    if (rl) ; else if (hit && hit !== 'playa') { if (av > 2.5) { sfxThump(60, 0.5, 0.25); sfxSplash(0.5); say('¡CUIDADO!<small>' + hit + '</small>', 'fall', 1.1); } if (solidAt(C.x, C.z, 'moto')) { C.x = nx; C.z = nz; } C.v *= -0.3; }
    else { C.x = nx; C.z = nz; if (hit) { C.off = true; C.v *= Math.exp(-3.5 * dt); if (groundH(C.x, C.z) > 0.05) C.v = 0; } }   // vara en la arena
    R.v = Math.abs(C.v);
    if (bk && C.v > 3 && Math.random() < dt * 40) for (const s of [-1, 1]) { const [x, z] = carPt(-1.2, s * 0.6); emit(x, C.y + 0.2, z, vx * 0.6 + (Math.random() - 0.5) * 3, 1.5 + Math.random() * 2, vz * 0.6 + (Math.random() - 0.5) * 3, 0.36, 0.8); }   // clavada: levanta una cortina de agua
    if (av > 3 && !C.air && Math.random() < dt * (10 + av * 4)) { const [x, z] = carPt(-1.8, 0), f = av * 0.12, j = iy > 0 ? 1.6 : 0.7; emit(x, surfaceH(x, z, GAME.t) + 0.15, z, -Math.cos(C.h) * f + (Math.random() - 0.5) * 2, (1 + Math.random() * 1.6) * j, -Math.sin(C.h) * f + (Math.random() - 0.5) * 2, 0.32, 0.8); for (const s of [-1, 1]) { const [u, w] = carPt(0.5, s * 0.65); emit(u, C.y + 0.3, w, vx * 0.4 - Math.sin(C.h) * s * (1.5 + av * 0.12), 0.8 + Math.random(), vz * 0.4 + Math.cos(C.h) * s * (1.5 + av * 0.12), 0.24, 0.6); } }
    if (C.off && Math.abs(C.v) < 0.35) {
      C.v = 0; C.gas = 0; const b = PLAT.en(C.x, C.z), o = b && canWalk(...b.pie) ? b.pie : (C.K.baja || [[-0.2, -1.15], [-0.2, 1.15], [2.2, 0], [-2.2, 0], [0.8, -1.3], [0.8, 1.3]]).map(p => carPt(...p)).filter(p => canWalk(...p)).sort((a, b) => groundH(...b) - groundH(...a))[0] || pantalanJunto(C);
      if (o) { C.p0 = o; C.nad = false; setPh('off'); } else if (groundH(C.x, C.z) < -0.7) { C.p0 = carPt(-0.3, 1.5); C.nad = true; setPh('off'); }   // donde cubre: al agua, y la moto se queda flotando
      else { C.off = false; if (!C.say) { C.say = 2.5; say('AQUÍ NO PUEDES BAJAR', 'info', 1.6); } }
    }
  } else if (WK.ph === 'off') {
    C.seat = 1 - ease(t / 0.95); if (t > 1) { C.seat = 0; C.lean = C.pit = C.st = 0; [R.x, R.z] = C.p0; R.h = sea + Math.PI; R.y = groundH(R.x, R.z); WK.sp = 0; WK.press = WK.pe = true; if (C.nad && NAD.entra(R.x, R.z, Math.atan2(R.z - C.z, R.x - C.x), 'AL AGUA<small>la ' + (C.K.zod ? 'zodiac' : 'moto') + ' se queda flotando aquí · nada con el círculo izquierdo y vuelve a subirte cuando quieras</small>', 0.5)) return; setPh('free'); const b = PLAT.en(C.x, C.z); C.ba = null; if (b && C.agua) PLAT.casa(C, b); if (!(VIC.on && VIC.s > 2)) say(b ? 'EN SU PLATAFORMA<small>la moto se queda en su sitio</small>' : 'A PIE<small>la ' + (C.K.zod ? 'zodiac' : 'moto') + ' te espera donde la has dejado</small>', 'info', 2.2); return; }
  }
  if (WK.ph === 'sit' || WK.ph === 'drive' || WK.ph === 'off') { const [x, z] = carPt(C.K.seat[0], 0); R.x = x; R.z = z; R.h = C.h; R.y = C.y; }
  if (CAR.load && WK.gear) { WK.gear.x = WK.gear.bx = JEEP.x; WK.gear.z = WK.gear.bz = JEEP.z; }
  RIDER.pos.set(R.x, 0, R.z);
  if (WK.ph === 'drive' && !C.air) { const [x, z] = carPt(-1.2, 0); RIDER.pos.set(x, 0, z); RIDER.vel.set(Math.cos(C.vh) * C.v, 0, Math.sin(C.vh) * C.v); RIDER.edge = 0.4; if (C.v > 1.5) RIDER.state = 'ride'; }
}
motoHome(); for (const M of MOTOS) settleMoto(-1, M);
ACT.sled = {   // la ficha de ir en la camilla (actividades.js)
  paso: updateSled, pon(t) { wkLast = t; placeSled(t); }, cam: () => 6.6 + Math.abs(CAR.v) * 0.12, ojos: () => R.y + 1.85 - WK.cr * 0.4, camAgua: true,
  mando: '', bajar: () => window.__SOC && SOCO.boton() || 'BAJAR', pasajero: true, sinMaterial: true, musica: 'moto',
  marcador() { kmh(R.v); marca('EN LA CAMILLA'); },
};
