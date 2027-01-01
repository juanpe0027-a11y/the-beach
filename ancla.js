'use strict';
// =====================================================================================
//  EL ANCLA DEL VELERO: el botón ECHAR EL ANCLA lo para, arría las velas y baja el ancla con su cadena hasta el fondo (se ve también buceando).
//  Con el barco fondeado, tres de las chicas de la fiesta (fiesta.js) se tiran al agua, nadan y juegan con una pelota. Al levarla, vuelven a bordo.
//  Si vas a bordo, la cámara baja con ella: sale de la proa, entra en el agua, llega a la arena y vuelve arriba (camara); al levarla, al revés.
//  KET.S.anc: null sin ancla · f 0 frenando, 1 fondeado, 2 levando · x, z dónde agarra · t segundos que lleva. A los demás va en st.an
// =====================================================================================
const ANCLA = (() => {
  const S = KET.S, on = KET.on, g = new T.Group(), CAE = 5.2, SUBE = 5, NC = 420; g.visible = false; scene.add(g);
  const VC = { vertexColors: true }, HI = 0x8d9599, cy = (r, l, n = 10, r2 = r) => new T.CylinderGeometry(r2, r, l, n);
  const cadena = new T.InstancedMesh(new T.TorusGeometry(0.055, 0.017, 5, 9), MAT(HI, 0.45, 0.6), NC); cadena.frustumCulled = false; cadena.castShadow = true; g.add(cadena);
  const brazo = new T.TorusGeometry(0.42, 0.045, 8, 20, Math.PI); brazo.rotateZ(Math.PI);
  const pata = e => [new T.ConeGeometry(0.13, 0.26, 4), 0x6f777b, [e * 0.42, 0.06, 0], [0, 0.78, 0], [1, 1, 0.45]];
  const hierro = new T.Mesh(mergeParts([[cy(0.04, 1.15), HI, [0, 0.15, 0]], [brazo, 0x6f777b], pata(1), pata(-1), [cy(0.028, 0.85, 8), HI, [0, 0.6, 0], [Math.PI / 2, 0, 0]], [new T.TorusGeometry(0.08, 0.02, 6, 14), HI, [0, 0.8, 0]]]), MAT(0xffffff, 0.5, 0.5, VC)); hierro.castShadow = true; g.add(hierro);
  const humo = canvasTex(64, 64, c => { const q = c.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,.85)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.clearRect(0, 0, 64, 64); c.fillStyle = q; c.fillRect(0, 0, 64, 64); });
  const POLVO = Array.from({ length: 12 }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: humo, color: 0xf3e3b8, transparent: true, depthWrite: false })); s.a = i * 2.4; s.visible = false; g.add(s); return s; });   // la arena que levanta al llegar
  const fondo = (x, z) => APN.base(x, z), proa = (b, y, o) => o.set(0.23, y, b).applyMatrix4(KET.g.matrixWorld);

  // ---- echarla y levarla
  const seco = () => fondo(S.x, S.z) > -1.9 || !!marAt(S.x, S.z) || Math.hypot(S.x - KET.BERTH[0], S.z - KET.BERTH[1]) < 260;
  function pulsa() {
    const a = S.anc;
    if (a && a.f < 2) { if (!a.f) S.anc = null; else { sube(a); sfxBurst(1.2, 900, 500, 0.07); say('SUBIENDO EL ANCLA', 'info', 2); } return; }
    if (a) return;
    if (seco()) { say('AQUÍ NO SE PUEDE FONDEAR<small>sal del puerto, donde haya más agua</small>', 'info', 2.4); return; }
    if (on.seat && !on.auto) KET.toma();
    S.anc = { f: 0, t: 0, x: 0, z: 0 }; S.moor = false; APN.monta(S.x, S.z); say('A FONDEAR<small>el velero se para y cae el ancla</small>', 'info', 2.4);
  }
  const sube = a => { a.u0 = a.f === 1 ? clamp(a.t / CAE, 0, 1) : 1; a.f = 2; a.r = 0; };
  function quieto(dt) {   // true si está fondeado o parándose: lo mueve esto y no el patrón ni tú
    const a = S.anc; if (!a) return false;
    on.sails = false; on.vT = 0; on.sh = 0; S.k = Math.max(0, S.k - dt / 5); S.steer = lerp(S.steer, 0, clamp(dt * 2, 0, 1));
    if (!a.f) {
      S.v = Math.max(0, S.v - (0.45 + 0.35 * Math.abs(S.v)) * dt); const x = S.x + Math.sin(S.h) * S.v * dt, z = S.z + Math.cos(S.h) * S.v * dt; if (KET.hits(x, z, S.h)) S.v = 0; else { S.x = x; S.z = z; }
      if (S.v < 0.15) { const s = Math.sin(S.h), c = Math.cos(S.h); S.v = 0; Object.assign(a, { f: 1, t: 0, x: S.x + s * 7.5, z: S.z + c * 7.5, h: S.h, at: 0 }); }
    } else { S.v = 0; if (a.h === undefined) a.h = S.h; if (a.f === 1 && a.t > CAE && a.at < 5) { const q = 0.6 * smooth(0, 2, a.t - CAE) * dt, x = S.x - Math.sin(a.h) * q, z = S.z - Math.cos(a.h) * q; if (KET.hits(x, z, a.h)) a.at = 9; else { S.x = x; S.z = z; a.at += q; } } S.h = a.h + 0.05 * Math.sin(a.t * 0.13) * smooth(0, 12, a.t); }
    return true;
  }
  const net = () => S.anc && S.anc.f === 1 && (on.auto || on.v && !on.seat) ? [Math.round(S.anc.x * 10) / 10, Math.round(S.anc.z * 10) / 10] : null;
  function oye(q) {   // lo que manda quien lleva el barco
    if (q && !S.anc) S.anc = { f: 1, t: 0, x: q[0], z: q[1] }; else if (!q && S.anc && S.anc.f === 1) sube(S.anc);
  }

  // ---- la cadena: de la roldana de proa al fondo, con su seno, y tumbada en la arena hasta el ancla
  const A = V3(), B = V3(), C = V3(), P = V3(), D = V3(), M = new T.Matrix4(), Q = new T.Quaternion(), Q2 = new T.Quaternion(), UNO = V3(1, 1, 1), EY = V3(0, 1, 0), EX = V3(1, 0, 0); let oida = 0;
  function pinta(a) {
    const u = a.f === 2 ? a.u0 * (1 - clamp(a.r / SUBE, 0, 1)) : clamp(a.t / CAE, 0, 1), tumba = a.f === 2 ? a.u0 === 1 ? 1 - smooth(0, 0.7, a.r) : 0 : smooth(0, 0.8, a.t - CAE), y1 = fondo(a.x, a.z) + lerp(1.3, 0.34, tumba); proa(7.28, 1.56, A); B.set(lerp(A.x, a.x, u * u), lerp(A.y - 0.3, y1, u), lerp(A.z, a.z, u * u));
    C.set(lerp(A.x, B.x, 0.32), B.y + 0.1, lerp(A.z, B.z, 0.32)); let n = 0, resto = 0; const L = 60, at = k => { const w = 1 - k; return P.set(w * w * A.x + 2 * w * k * C.x + k * k * B.x, Math.max(w * w * A.y + 2 * w * k * C.y + k * k * B.y, Math.min(B.y, y1)), w * w * A.z + 2 * w * k * C.z + k * k * B.z); };
    const p0 = A.clone(); let largo = 0; for (let i = 1; i <= L; i++) { at(i / L); largo += P.distanceTo(p0); p0.copy(P); }
    const paso = Math.max(0.088, largo / (NC - 2)); p0.copy(A); UNO.setScalar(clamp(paso / 0.088, 1, 1.8));   // donde cubre mucho, eslabones más grandes
    for (let i = 1; i <= L && n < NC; i++) {
      at(i / L); D.subVectors(P, p0); const d = D.length(); if (d < 1e-5) continue; D.divideScalar(d); Q.setFromUnitVectors(EX, D);
      while (resto <= d && n < NC) { M.compose(B.copy(p0).addScaledVector(D, resto), Q2.copy(Q).multiply(M_[n % 2]), UNO); cadena.setMatrixAt(n++, M); resto += paso; } resto -= d; p0.copy(P);
    }
    cadena.count = n; cadena.instanceMatrix.needsUpdate = true;
    const y0 = hierro.position.y;   // la cadena va a la argolla; toca con las uñas y se tumba
    hierro.position.copy(p0); hierro.rotation.set(0.06 * Math.sin(a.t * 3) * (1 - tumba), S.h, 0, 'YXZ'); hierro.rotateX(-1.25 * tumba); hierro.position.sub(D.set(0, 0.8, 0).applyQuaternion(hierro.quaternion));
    if (g.visible && y0 * hierro.position.y < 0 && Math.abs(y0) < 1.5 && cerca()) { sfxSplash(0.6); for (let i = 0; i < 40; i++) { const q = Math.random() * TAU, r = 0.5 + Math.random(); emit(p0.x + Math.cos(q) * 0.3, 0.1, p0.z + Math.sin(q) * 0.3, Math.cos(q) * r, 1.5 + 2.6 * Math.random(), Math.sin(q) * r, 0.2, 0.8); } }
    const p = a.f === 2 ? a.r / 2.6 : (a.t - CAE) / 3;
    for (const s of POLVO) { s.visible = p > 0 && p < 1 && (a.f === 1 || a.u0 === 1); if (!s.visible) continue; const r = 0.25 + 1.1 * Math.sqrt(p) * (0.6 + 0.4 * Math.sin(s.a * 5)); s.position.set(a.x + Math.cos(s.a) * r, fondo(a.x, a.z) + 0.2 + 0.8 * p * (0.6 + 0.4 * Math.cos(s.a * 3)), a.z + Math.sin(s.a) * r); s.scale.setScalar(0.5 + 1.3 * p); s.material.opacity = 0.95 * (1 - p) * Math.min(1, p * 8); }
    if (a.f === 1 && a.t >= CAE && !a.toca) { a.toca = 1; if (cerca()) sfxThump(70, 0.5, 0.25); }
    if (Math.floor(u * 14) !== oida && !(u >= 1 || u <= 0)) { oida = Math.floor(u * 14); if (cerca()) sfxBurst(0.09, 2600, 900, 0.09); }
  }
  const M_ = [new T.Quaternion(), new T.Quaternion().setFromAxisAngle(EX, Math.PI / 2)], cerca = () => Math.hypot(R.x - S.x, R.z - S.z) < 60;

  // =====================================================================================
  //  LA CÁMARA que la acompaña, si vas a bordo
  // =====================================================================================
  const C1 = V3(), C2 = V3(), cam = { v: false, ab: false, n: 0 };
  function camara(dt) {   // true si la pone ella
    const a = S.anc, si = !!a && on.v && a.f > 0 && !a.visto && (a.f === 1 ? a.t < CAE + 2.4 : a.r < SUBE + 0.7);
    if (!si) { if (cam.v) { cam.v = cam.ab = false; APN.fuera(); APN.agua(); WK.look = null; CAM.pos.set(1e5, 0, 0); } return false; }
    if (!cam.v) { cam.v = true; cam.corte = true; APN.sitio(a.x, a.z); }
    const y = hierro.position.y, ab = cam.ab ? y < -0.25 : y < -0.75, s = Math.sin(S.h), c = Math.cos(S.h), port = camera.aspect < 1 ? 1.4 : 1;
    if (ab !== cam.ab) { cam.ab = ab; cam.corte = true; APN.agua(); if (ab) sfxBurst(0.5, 700, 180, 0.12); }
    proa(7.28, 1.56, C1); C2.copy(hierro.position);
    if (ab) { const d = 3.6 * port; C1.set(C2.x + c * d + s * 1.8, clamp(y + 1.1, fondo(C2.x, C2.z) + 0.9, -0.75), C2.z - s * d + c * 1.8); AG.choca(C1, 0.4); C1.y = Math.min(C1.y, -0.7); C2.y += 0.25; }
    else { const d = 5.2 * port; C1.set(C1.x + c * d + s * 3.4, 2.1, C1.z - s * d + c * 3.4); C2.y = lerp(1.1, y, 0.5); }
    if (cam.corte || !WK.look) { cam.corte = false; CAM.pos.copy(C1); WK.look = C2.clone(); } else { CAM.pos.lerp(C1, amort(dt, 4)); WK.look.lerp(C2, amort(dt, 6)); }
    camera.position.copy(CAM.pos); camera.lookAt(WK.look); return true;
  }
  const bajo = () => cam.v && cam.ab && !!AG.act();

  // =====================================================================================
  //  LAS CHICAS AL AGUA. Se mueven en las medidas del barco: +z proa, +x babor
  // =====================================================================================
  const VAN = [[1, -1, 0.6], [2, 1, 1.6], [0, 1, -0.9]], FR = ['¡Está buenísima!', '¡Tírate, que está genial!', '¡Aquí, pásamela!', '¡Bomba va!', '¡Mira qué clara se ve!', '¡Menudo baño!'], pel = new T.Mesh(new T.SphereGeometry(0.17, 20, 14), new T.MeshStandardMaterial({ roughness: 0.5, map: canvasTex(96, 48, (c, w, h) => ['#e8412f', '#ffffff', '#f4d03a', '#ffffff', '#1f7fd0', '#ffffff'].forEach((q, i) => { c.fillStyle = q; c.fillRect(i * w / 6, 0, w / 6 + 1, h); })) })); pel.visible = false; KET.g.add(pel);
  let nx = 5, fuera = 0;
  const agua = (x, z) => { P.set(x, 0, z).applyMatrix4(KET.g.matrixWorld); return surfaceH(P.x, P.z, GAME.t); };
  const sitio = (i, t, o) => { const e = VAN[i][1], w = t * 0.16 + i * 2.1; return o.set(e * 5.4 + 1.1 * Math.sin(w), 0, VAN[i][2] * 1.5 + 1.3 * Math.cos(w * 0.8)); };   // por dónde nada cada una
  function pose(h, t, k, br) {   // k 0 de pie · 1 por el aire · 2 a flote, moviendo brazos y piernas; br, los brazos arriba
    poseWalk({ ...STILL }, h, 'kite', t);
    for (const [X, E, S_, K, F, s] of [[J.aF, J.eF, J.sF, J.kF, J.fF, 1], [J.aB, J.eB, J.sB, J.kB, J.fB, -1]]) {
      const w = t * 2.6 + s; if (k === 1) { X.set(s * 0.34, 1.95, 0.1); E.set(s * 0.33, 1.65, 0.05); K.y += 0.16; K.z += 0.24; F.y += 0.3; } else if (k === 2) { X.set(s * (0.5 + 0.12 * Math.sin(w)), 1.2 + 0.06 * Math.cos(w), 0.3 + 0.12 * Math.cos(w)); E.lerpVectors(S_, X, 0.5); E.y -= 0.07; K.z += 0.16 + 0.1 * Math.sin(w * 1.3); F.z += 0.16 * Math.sin(w * 1.3 + 1); }
      if (br && k === 2) { X.lerp(D.set(s * 0.16, 1.92, 0.24), br); E.lerp(D.set(s * 0.3, 1.62, 0.14), br); }
    }
    J.gF = J.gB = 0.3; poseHuman(h, J);
  }
  const salpica = (x, z, k) => { P.set(x, 0, z).applyMatrix4(KET.g.matrixWorld); if (Math.hypot(P.x - R.x, P.z - R.z) < 90) { sfxSplash(k); for (let i = 0; i < 46 * k; i++) { const a = Math.random() * TAU, r = Math.random() * 1.5 * k; emit(P.x + Math.cos(a) * 0.3, 0.1, P.z + Math.sin(a) * 0.3, Math.cos(a) * r, 1.6 + Math.random() * 3.4 * k, Math.sin(a) * r, 0.26, 0.9); } } };
  function chicas(dt, t, a) {
    const Ch = window.__FI ? FIESTA.L : []; fuera = 0; const T_ = a && a.f ? a.t - CAE - 1.2 : -1; let listas = 0; const T0 = GAME.t;
    VAN.forEach(([q, e, zc], i) => {
      const k = Ch.find(c => c.i === q); if (!k) return; const m = k.mar ||= { u: 0, w: 0 };   // u: 0 en cubierta, a 1 tirándose, 1 a flote; w: subiendo
      const quiere = a && a.f === 1 && T_ > i * 2.1; if (quiere) { m.w = 0; m.u = Math.min(1, m.u + dt / 2.3); } else if (m.u > 0) { if (m.u < 1) m.u = Math.max(0, m.u - dt); else { m.w += dt / 4; if (m.w >= 1) { m.u = m.w = 0; k.v.visible = true; k.o.rotation.set(0, k.a, 0); } } }
      k.fuera = m.u > 0; if (!k.fuera) return; fuera++; k.v.visible = false;
      const borde = e * (KET.side(zc) - 0.2), y0 = KET.deck(zc) + 0.02, s = k.o.scale.x; let x, y, z, fase = 0, ry = e * Math.PI / 2;
      if (m.u < 0.48) { const v = ease(m.u / 0.48); x = lerp(k.x, borde, v); z = lerp(k.z, zc, v); y = KET.deck(z) + 0.02 + 0.05 * Math.abs(Math.sin(m.u * 40)); }
      else if (m.u < 1) { const v = (m.u - 0.48) / 0.52; fase = 1; x = lerp(borde, e * 4.4, v); z = zc; const y1 = agua(x, z) - KET.g.position.y - 1.75; y = lerp(y0, y1, v * v) + 1.0 * Math.sin(Math.PI * Math.min(1, v * 1.15)) * (1 - v); if (v > 0.72 && !m.plof) { m.plof = true; salpica(x, z, 1); } }
      else {
        fase = 2; m.plof = false; m.nado = Math.min(1, (m.nado || 0) + dt / 1.6); sitio(i, T0, C); x = lerp(e * 4.4, C.x, m.nado); z = lerp(zc, C.z, m.nado); y = agua(x, z) - KET.g.position.y - 1.4 * s - 0.35 * (1 - m.nado) + 0.03 * Math.sin(T0 * 2.2 + i); listas++;
        const o = i === 0 ? null : sitio(i === 1 ? 2 : 1, T0, D); ry = o ? Math.atan2(o.x - x, o.z - z) : -e * Math.PI / 2 + 0.5 * Math.sin(T0 * 0.4);
        if (m.w > 0) { const v = m.w; ry = -e * Math.PI / 2; x = lerp(x, borde, ease(Math.min(1, v * 1.7))); z = lerp(z, zc, ease(Math.min(1, v * 1.7))); if (v > 0.6) { y = lerp(y, y0, ease((v - 0.6) / 0.4)); fase = v > 0.8 ? 0 : 2; } }
      }
      if (m.u < 1) m.nado = 0;
      k.o.position.set(x, y, z); k.o.rotation.set(0, ry, 0); const br = i && listas && m.w === 0 && m.u === 1 ? toca(i) : 0; pose(k.h, T0 + i, fase, br);
      if (fase === 2 && m.w === 0 && Math.random() < dt * 0.35) salpica(x + (Math.random() - 0.5), z + (Math.random() - 0.5), 0.22);
    });
    // la pelota va de una a otra
    const jug = Ch.filter(c => c.mar && c.mar.u === 1 && c.mar.nado > 0.95 && c.mar.w === 0 && VAN.slice(1).some(q => q[0] === c.i)); pel.visible = jug.length === 2;
    if (pel.visible) { const f = T0 / 2.2, v = f % 1, [p, q] = Math.floor(f) % 2 ? [jug[0], jug[1]] : [jug[1], jug[0]]; pel.position.lerpVectors(p.o.position, q.o.position, v); pel.position.y += 1.85 + 1.7 * Math.sin(Math.PI * v); pel.rotation.set(T0 * 3, T0 * 2, 0); }
    if (fuera && a && a.f === 1 && cerca() && (nx -= dt) < 0) { nx = 6 + Math.random() * 7; const L = Ch.filter(c => c.fuera); psSay(L[Math.random() * L.length | 0].lbl, FR[Math.random() * FR.length | 0], 2.4); }
  }
  const toca = i => { const v = GAME.t / 2.2 % 1, mia = Math.floor(GAME.t / 2.2) % 2 === (i === 1 ? 0 : 1); return mia ? smooth(0.62, 0.9, v) : 1 - smooth(0.05, 0.35, v); };   // sube los brazos cuando le toca

  function tick(dt, t) {
    const a = S.anc; if (a && a.f) { a.t += dt; if (a.f === 2 && (a.r += dt) > SUBE + 0.8) { S.anc = null; if (on.auto && !on.v || on.v && on.seat && on.auto) KET.toma(); } }
    const v = !!(S.anc && S.anc.f) && Math.hypot(camera.position.x - S.x, camera.position.z - S.z) < 400; if (g.visible !== v) g.visible = v; if (v) pinta(S.anc);
    if (cam.v && !on.v) camara(dt); if (bajo()) APN.vista(dt, hierro.position); else if (cam.v) APN.fuera();
    chicas(dt, t, S.anc);
  }
  return { g, tick, camara, bajo, cam, hierro, pulsa, quieto, net, oye, fuera: () => fuera, seco };
})();
window.__ANC = ANCLA;
