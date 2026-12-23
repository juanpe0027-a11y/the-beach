'use strict';
// =====================================================================================
//  EL SOCORRISTA DE LA TORRE DEL ESPIGÓN: vigila el mar y, cuando te acercas, viene por el balcón hasta tu lado, se asoma
//  por la barandilla mirándote y te pide mechero a gritos. Personaje inventado: el cuerpo de los riders con otra ropa.
// =====================================================================================
const GRD = { h: null, inn: null, a: -2.25, look: 0, lean: 0, near: false, wait: 0, t: 99, gait: 0, sp: 0, face: 0, bub: null };
const GRD_TXT = ['¡YE, BROOO!', '¿Tienes mechero?', '¡Que el mío se me ha mojado!'], GRD_F = 3.135, GRD_R = 1.42;   // suelo del balcón y por dónde anda
function grdBuild() {
  const src = RIDERS.kai || RIDERS.leo; if (!src || !TOWER1) return; const h = setupHuman({ scene: T.SkeletonUtils.clone(src.sc) }); if (!h) return;
  h.sc.traverse(o => {
    if (!o.isMesh) return; if (/^(arnes|barra_arnes|dilatacion|ceja_|cartilago|casco)/.test(o.name)) o.visible = false;
    if (/short04/.test(o.name)) { const m = o.material = o.material.clone(); m.onBeforeCompile = s => {   // rapado por los lados: solo queda el pelo de arriba, hacia atrás
      s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vHp; void main() { vHp = position;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vHp; void main() { if (vHp.y < 0.42 - 0.25 * smoothstep(0.1, -0.7, vHp.z) && abs(vHp.x) > 0.2 || vHp.y < 0.0) discard;'); }; }
    if (o.name === 'neopreno') { const m = o.material = MAT(0xffffff, 0.85, 0); m.onBeforeCompile = s => {   // camiseta amarilla y bañador rojo
      s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vHy; void main() { vHy = position.y;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vHy; void main() {').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = vHy > -0.1 ? vec3(0.68, 0.84, 0.03) : vec3(0.55, 0.015, 0.012);'); }; }
  });
  faceSkin(h.sc, 'soc');
  const inn = new T.Group(); inn.add(h.root); scene.add(inn); inn.updateMatrixWorld(true);
  // gafas de sol y rastas, colgadas del hueso de la cabeza (medidas en metros desde el hueso, mirando a +Z)
  const hd = new T.Group(), P = h.b.Head.getWorldPosition(V3()), DK = 0x17181b, HR = 0x35241a, parts = [], rod = (a, b, r, c) => { const A = V3(...a), D = V3(...b).sub(A), L = D.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, D.clone().normalize())); return [new T.CapsuleGeometry(r, L, 3, 7), c, A.addScaledVector(D, 0.5).toArray(), [e.x, e.y, e.z]]; };
  const G = GRD_FIT, ls = new T.Shape(); ls.moveTo(-0.027, 0.019); ls.lineTo(0.027, 0.021); ls.quadraticCurveTo(0.031, 0.02, 0.03, 0.008); ls.quadraticCurveTo(0.027, -0.02, 0.008, -0.021); ls.lineTo(-0.01, -0.021); ls.quadraticCurveTo(-0.026, -0.019, -0.028, 0.004); ls.quadraticCurveTo(-0.031, 0.018, -0.027, 0.019);
  for (const s of [-1, 1]) { const g = new T.ExtrudeGeometry(ls, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.0015, bevelSegments: 2, curveSegments: 8 }); if (s < 0) g.rotateY(Math.PI); parts.push([g, DK, [s * 0.034, G.ey, G.ez], [0, s * 0.22, 0]], rod([s * 0.066, G.ey + 0.012, G.ez - 0.006], [s * 0.077, G.ey + 0.016, G.ez - 0.105], 0.0036, 0xc23a3a)); }
  parts.push([new T.BoxGeometry(0.018, 0.007, 0.006), DK, [0, G.ey + 0.01, G.ez + 0.006]]);
  const dr = [], R0 = i => ((i * 37) % 11) / 11; for (let i = 0; i < 13; i++) { const u = (i - 6) / 6, r = R0(i), x = 0.05 * u, z = -0.012 - 0.02 * r, L = 0.2 + 0.1 * r, c = i % 4 ? HR : 0x5a3d28; dr.push(rod([x * 0.4, 0, 0], [x * 0.9, -0.06, z], 0.0075, c), rod([x * 0.9, -0.06, z], [x * 1.25 + 0.012 * (r - 0.5), -0.06 - L * 0.55, z - 0.006], 0.007, c), rod([x * 1.25 + 0.012 * (r - 0.5), -0.06 - L * 0.55, z - 0.006], [x * 1.35 - 0.014 * (r - 0.5), -0.06 - L, z + 0.008 * r], 0.0058, c)); }
  const mh = MAT(0xffffff, 0.45, 0, { vertexColors: true }), m = new T.Mesh(mergeParts(parts), mh), dm = new T.Mesh(mergeParts(dr), MAT(0xffffff, 0.9, 0, { vertexColors: true })); m.castShadow = dm.castShadow = true; dm.position.set(0, G.hy, -0.1); hd.add(m, dm); GRD.dm = dm;
  const mo = new T.Mesh(new T.SphereGeometry(1, 14, 8), MAT(0x3a0d0c, 0.7)); mo.position.set(0, G.my, G.mz); hd.add(mo);
  { const n = h.b.Spine2, N = h.b.Neck.getWorldPosition(V3()), g = new T.Group(), ps = []; for (const [w, d, c, r] of [[0.085, 0.13, 0x17181b, 0.0032], [0.095, 0.17, 0x2a1d14, 0.0028]]) { let q0 = null; for (let i = 0; i <= 22; i++) { const a = i / 22 * TAU, f = Math.max(0, Math.cos(a)), q = [w * Math.sin(a), 0.012 - d * 0.62 * f * f, -0.005 + 0.085 * Math.cos(a) + 0.012 * f]; if (q0) ps.push(rod(q0, q, r, c)); q0 = q; } ps.push([new T.BoxGeometry(0.02, 0.026, 0.005), c === 0x17181b ? 0xd9b23a : 0xb9bec2, [0, -d * 0.62 - 0.008, 0.099]]); }
    const o = new T.Mesh(mergeParts(ps), mh); o.castShadow = true; g.add(o); g.position.copy(N).add(V3(0, GRD_FIT.cy, GRD_FIT.cz)); inn.add(g); inn.updateMatrixWorld(true); n.attach(g); }   // colgantes
  hd.position.copy(P); inn.add(hd); inn.updateMatrixWorld(true); h.b.Head.attach(hd);
  Object.assign(GRD, { h, inn, hd, mo, parts: m });
  // el bocadillo
  const c = document.createElement('canvas'); c.width = 768; c.height = 330; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.strokeStyle = '#15171a'; x.lineWidth = 9;
  x.beginPath(); x.moveTo(44, 10); x.lineTo(724, 10); x.quadraticCurveTo(758, 10, 758, 44); x.lineTo(758, 226); x.quadraticCurveTo(758, 260, 724, 260); x.lineTo(430, 260); x.lineTo(384, 320); x.lineTo(348, 260); x.lineTo(44, 260); x.quadraticCurveTo(10, 260, 10, 226); x.lineTo(10, 44); x.quadraticCurveTo(10, 10, 44, 10); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#15171a'; x.textAlign = 'center'; x.font = '900 74px system-ui, sans-serif'; x.fillText(GRD_TXT[0], 384, 88); x.font = '800 48px system-ui, sans-serif'; x.fillText(GRD_TXT[1], 384, 158); x.fillText(GRD_TXT[2], 384, 222);
  const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; const sp = GRD.bub = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthTest: false, toneMapped: false })); sp.center.set(0.5, 0); sp.renderOrder = 6; sp.visible = false; scene.add(sp);
}
const GRD_FIT = { ey: 0.041, ez: 0.112, hy: 0.1, my: -0.034, mz: 0.105, cy: 0.0, cz: 0.03 };
// la voz: la del propio móvil, en castellano y de hombre si la tiene
function grdVoice() {
  const S = window.speechSynthesis; if (!S || !SFX.on || !window.SpeechSynthesisUtterance) return null;
  const L = S.getVoices().filter(v => /^es([-_]|$)/i.test(v.lang)), es = L.filter(v => /es[-_]ES/i.test(v.lang)), pool = es.length ? es : L, v = pool.find(v => /pablo|jorge|[aá]lvaro|enrique|diego|male\b|hombre/i.test(v.name) && !/female/i.test(v.name)) || pool[0];
  S.cancel(); for (const [t, p, r] of [['¡Yeee, brooo!', 1.15, 0.85], ['¿Tienes mechero?', 1.1, 1], ['¡Que el mío se me ha mojado!', 1.12, 1.02]]) { const u = new SpeechSynthesisUtterance(t); u.lang = 'es-ES'; if (v) u.voice = v; u.pitch = p; u.rate = r; u.volume = 1; S.speak(u); }
  return v ? v.name : 'es-ES';
}
if (window.speechSynthesis) speechSynthesis.getVoices();
function updateTorre(dt, t) {
  const g = GRD, W = TOWER1; if (!W) return; const dx = R.x - W.x, dz = R.z - W.z, d = Math.hypot(dx, dz);
  if (!g.h) { if (d < 260) grdBuild(); if (!g.h) return; }
  g.inn.visible = d < 420; if (!g.inn.visible) { g.near = false; g.bub.visible = false; return; }
  const c = Math.cos(W.ry), s = Math.sin(W.ry), lx = c * dx - s * dz, lz = s * dx + c * dz;   // el jugador, en los ejes de la torre
  if (!g.near && d < 19 && GAME.running) { g.near = true; g.t = -1; } else if (g.near && d > 27) g.near = false;
  g.wait = Math.max(0, g.wait - dt); g.t += g.t < 0 ? 0 : dt;
  // anda por el balcón, que es cuadrado: el ángulo manda y se proyecta al borde (sin pararse en el hueco de la escalera)
  const pt = a => { const x = Math.cos(a), z = Math.sin(a), k = GRD_R / Math.max(Math.abs(x), Math.abs(z)); return [x * k, z * k]; };
  let want = g.near ? Math.atan2(lz, lx) : -2.25 + 0.5 * Math.sin(t * 0.09); if (g.near) want = d < 2.6 ? g.a : want > 0.42 && want < 1.25 ? (want > 0.8 ? 1.25 : 0.42) : want;
  const da = angDiff(g.a, want), mv = Math.abs(da) > (g.sp > 0 ? 0.03 : 0.16), [x0, z0] = pt(g.a), sp = mv ? (g.near ? 2.1 : 0.8) : 0; g.sp = lerp(g.sp, sp, clamp(dt * 7, 0, 1)); if (g.sp < 0.05) g.sp = 0;
  if (g.sp) g.a += Math.sign(da) * Math.min(Math.abs(da), g.sp / Math.hypot(x0, z0) * dt); const [x, z] = pt(g.a); g.gait += gaitRate(g.sp) * dt * (g.sp ? 1 : 0);
  const at = g.near && !mv, out = Math.abs(x) > Math.abs(z) ? Math.atan2(0, x) : Math.atan2(z, 0), toP = Math.atan2(lz - z, lx - x), face = mv && g.sp > 0.3 ? Math.atan2(z - z0, x - x0) : at ? out + clamp(angDiff(out, toP), -0.6, 0.6) : out; g.face += clamp(angDiff(g.face, face), -7 * dt, 7 * dt);
  g.lean = clamp(g.lean + (at && Math.abs(angDiff(g.face, face)) < 0.5 ? dt : -dt * 1.6) / 0.6, 0, 1); const k = ease(g.lean);
  if (at && g.lean > 0.7 && g.t < 0) { g.t = 0; if (g.wait === 0) { g.wait = 14; g.voz = grdVoice(); g.n = (g.n || 0) + 1; } else g.t = 99; }
  const talk = g.t >= 0 && g.t < 5.6 && g.near;
  const wx = W.x + c * x + s * z, wz = W.z - s * x + c * z, wy = W.y + GRD_F; g.inn.position.set(wx, wy, wz); g.inn.rotation.y = W.ry + Math.PI / 2 - g.face;
  poseWalk({ ...STILL, sp: g.sp, gait: g.gait }, g.h, 'kite', t);
  if (k > 0) {   // asomado: caderas atrás, pecho por encima de la barandilla, una mano apoyada y la otra a la boca o haciendo de mechero
    const b = 0.012 * Math.sin(t * 2.1), sh = talk ? 0.02 * Math.abs(Math.sin(t * 9)) : 0, up = talk ? ease(g.t / 0.35) * (1 - ease((g.t - 5) / 0.5)) : 0, li = up * ease((g.t - 1.5) / 0.3); const L = (p, a, y, q) => p.lerp(wkT.a.set(a, y, q), k);
    for (const H of [J.hF, J.hB]) H.z -= 0.1 * k; L(J.ch, 0, 1.27 + b, 0.25 + sh); L(J.hd, 0, 1.47 + b, 0.45 + sh); L(J.sF, 0.19, 1.31 + b, 0.26 + sh); L(J.sB, -0.19, 1.31 + b, 0.26 + sh);
    L(J.aF, 0.3, 1.09, 0.42); L(J.eF, 0.42, 1.16, 0.24);
    const A = wkT.b.set(-0.3, 1.09, 0.42).lerp(V3(-0.15, 1.43, 0.66), up).lerp(V3(-0.34, 1.36 + 0.03 * Math.sin(t * 13), 0.66), li); J.aB.lerp(A, k); L(J.eB, -0.42, 1.16 + 0.02 * up, 0.28 + 0.08 * up); J.gF = lerp(J.gF, 0.8, k); J.gB = lerp(0.8, li > 0.5 ? 0.95 : 0.15, up);
  }
  g.inn.updateMatrixWorld(true); poseHuman(g.h, J);
  // la cabeza te sigue
  const hb = g.h.b.Head, yaw = clamp(angDiff(toP, g.face), -0.9, 0.9) * k, pit = clamp(Math.atan2(GRD_F + 1.45 + W.y - (R.y + 1.5), Math.max(1, Math.hypot(lx - x, lz - z))), -0.2, 1) * k; relQuat(hb, hq.a); hq.b.setFromEuler(new T.Euler(pit - 0.1 * k, yaw, 0, 'YXZ')); setBoneRelQuat(hb, hq.b.multiply(hq.a).clone());
  g.dm.rotation.set(-(pit + 0.25 * k) * 0.85 + 0.05 * Math.sin(t * 2.3), 0, 0.04 * Math.sin(t * 1.7));   // las rastas cuelgan
  const op = talk && g.t < 5.2 ? 0.35 + 0.65 * Math.abs(Math.sin(t * 11) * Math.cos(t * 4.3)) : 0; g.mo.visible = op > 0; g.mo.scale.set(0.021, 0.004 + 0.015 * op, 0.012);
  const B = g.bub; B.visible = talk; if (talk) { const ds = clamp(Math.hypot(wx - camera.position.x, wz - camera.position.z) / 9, 0.75, 2.6) * (0.6 + 0.4 * ease(g.t / 0.25)); B.position.set(wx, wy + 1.95, wz); B.scale.set(3.1 * ds, 1.33 * ds, 1); }
}
