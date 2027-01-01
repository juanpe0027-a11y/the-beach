'use strict';
// =====================================================================================
//  TABLAS DE SURF: el puesto de la arena junto al Pantalán. Se rema tumbado y, al coger la ola, se pone de pie de lado.
//  Por dentro es el mismo modo que el pádel surf ('sup'), con una tabla cuyo nombre empieza por «s_» y sin remo.
// =====================================================================================
const BASE3 = { x: 1500, z: 104, out: [1500, 68], lane: 1500, surf: true, ids: ['s_fina', 's_pez', 's_larga', 's_menta', 's_noche'] };   // delante de la torre, con las olas del Pantalán enfrente
const BASE4 = { x: 1633, z: 93, out: [1633, 62], lane: 1633, surf: true, ids: ['s_rayo', 's_coral', 's_tigre', 's_retro', 's_lima', 's_hielo', 's_cana'] };   // el segundo puesto, junto a la escollera (lo marcó el usuario en el mapa)
// [nombre, largo/2, ancho/2, punta (0 afilada, 1 redonda), base, color, raya, dibujo]
const SURFS = {
  s_fina: ['Fina', 0.96, 0.245, 0, '#f6f4ec', '#e2473a', '#1c2b33', 'punta'], s_pez: ['Pez', 0.9, 0.27, 0.35, '#f3c33c', '#1f7f8c', '#fbf6e6', 'bandas'], s_larga: ['Larga', 1.36, 0.285, 1, '#efe2c4', '#8a5a33', '#a8322a', 'madera'],
  s_menta: ['Menta', 1.08, 0.265, 0.55, '#dff1ea', '#2a9d8a', '#f08a4b', 'punta'], s_noche: ['Noche', 1.0, 0.25, 0.1, '#20344a', '#f2b52c', '#e9eef0', 'bandas'],
  s_rayo: ['Rayo', 0.93, 0.24, 0, '#1d2226', '#ffd21a', '#f4f4f0', 'punta'], s_coral: ['Coral', 0.98, 0.255, 0.2, '#fbf3ea', '#ff6b57', '#2f7f93', 'bandas'], s_tigre: ['Tigre', 0.9, 0.265, 0.3, '#f28a1c', '#22201e', '#fdf3dc', 'punta'],
  s_retro: ['Retro', 1.3, 0.285, 1, '#f7ead0', '#2c7a78', '#d9622b', 'bandas'], s_lima: ['Lima', 0.95, 0.25, 0.1, '#c6f432', '#143040', '#ffffff', 'punta'], s_hielo: ['Hielo', 1.04, 0.26, 0.45, '#e3f3fa', '#3b8ec9', '#0f3557', 'punta'], s_cana: ['Caña', 1.42, 0.29, 1, '#e9d3a4', '#6e4526', '#1f5f5b', 'madera'],
};
const isSurf = id => typeof id === 'string' && id.startsWith('s_'), surfB = () => GAME.mode === 'sup' && isSurf(GEAR.sb);
function makeSurf(id) {
  const [, L, W, nose, base, c1, c2, art] = SURFS[id] || SURFS.s_fina, sh = new T.Shape(), n = 0.35 + 0.6 * nose;
  sh.moveTo(-L, -0.075); sh.bezierCurveTo(-L + 0.18, -W * 0.8, -L * 0.45, -W, 0, -W); sh.bezierCurveTo(L * 0.55, -W, L * (0.82 + 0.17 * nose), -W * n, L, 0); sh.bezierCurveTo(L * (0.82 + 0.17 * nose), W * n, L * 0.55, W, 0, W); sh.bezierCurveTo(-L * 0.45, W, -L + 0.18, W * 0.8, -L, 0.075);
  if (id === 's_pez') sh.lineTo(-L + 0.13, 0); sh.closePath();
  const g = new T.Group(), geo = new T.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.022, bevelSegments: 5, curveSegments: 22 }); geo.rotateX(-Math.PI / 2); geo.translate(0, 0.02, 0);
  const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i); uv.setXY(i, x / (2 * L + 0.05) + 0.5, p.getZ(i) / (2 * W + 0.05) + 0.5); p.setY(i, p.getY(i) + 0.14 * Math.max(0, x / L) ** 2.6 + 0.035 * Math.max(0, -x / L) ** 2.4); } geo.computeVertexNormals();
  const tex = canvasTex(1024, 256, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    if (art === 'madera') { for (let k = 0; k < 9; k++) { c.fillStyle = k % 2 ? 'rgba(138,90,51,.16)' : 'rgba(138,90,51,.06)'; c.fillRect(0, k * h / 9, w, h / 9); } c.fillStyle = c1; c.fillRect(0, h / 2 - 7, w, 14); c.fillStyle = c2; c.fillRect(w * 0.76, 0, 26, h); c.fillRect(w * 0.8, 0, 9, h); }
    else if (art === 'bandas') { c.fillStyle = c1; c.fillRect(0, 0, w, h * 0.2); c.fillRect(0, h * 0.8, w, h * 0.2); c.fillStyle = c2; c.fillRect(0, h * 0.2, w, 7); c.fillRect(0, h * 0.8 - 7, w, 7); }
    else { c.fillStyle = c1; c.beginPath(); c.moveTo(w, 0); c.lineTo(w * 0.62, 0); c.quadraticCurveTo(w * 0.78, h / 2, w * 0.62, h); c.lineTo(w, h); c.fill(); c.fillStyle = c2; c.beginPath(); c.moveTo(w * 0.59, 0); c.quadraticCurveTo(w * 0.75, h / 2, w * 0.59, h); c.lineTo(w * 0.605, h); c.quadraticCurveTo(w * 0.765, h / 2, w * 0.605, 0); c.fill(); }
    if (art !== 'madera') { c.strokeStyle = 'rgba(60,50,40,.35)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); }
    c.fillStyle = 'rgba(38,44,48,.9)'; c.beginPath(); c.roundRect(w * 0.07, h * 0.26, w * 0.12, h * 0.48, 14); c.fill();   // la almohadilla del pie de atrás
  });
  const m = new T.Mesh(geo, MAT(0xffffff, 0.22, 0, { map: tex })); m.castShadow = m.receiveShadow = true; g.add(m);
  const fs = new T.Shape(); fs.moveTo(0.06, 0); fs.quadraticCurveTo(-0.02, -0.1, -0.09, -0.12); fs.quadraticCurveTo(-0.06, -0.05, -0.06, 0); fs.closePath(); const fg = new T.ExtrudeGeometry(fs, { depth: 0.006, bevelEnabled: false }), fm = MAT(0x23282b, 0.4);
  for (const [x, z] of id === 's_larga' ? [[-L + 0.24, 0]] : [[-L + 0.14, 0], [-L + 0.32, W * 0.55], [-L + 0.32, -W * 0.55]]) { const f = new T.Mesh(fg, fm); f.position.set(x, 0.035, z); g.add(f); }
  return g;
}

// ---- tumbado (1) o de pie (0): sale de lo cogido que vas en la ola, así los demás te ven igual sin mandar nada más
const surfLie = s => 1 - smooth(0.25, 0.85, s || 0);
function bodyLie(b, k) { b.rotation.order = 'YXZ'; b.rotation.x = Math.PI / 2 * k; b.position.set(-0.98 * k, 0.17 * k, 0); }
const SJ = {}, saveS = () => { for (const k in J) if (J[k].isVector3) (SJ[k] ||= V3()).copy(J[k]); };
function poseSurf(t) {
  const lie = surfLie(R.surf), k = R.padK || 0, p = R.pad || 0, still = { sp: 0, gait: 0, carry: 0, right: 0, kg: 0 };
  // de pie: de lado, rodillas flexionadas, brazos abiertos y mirando hacia donde vas
  const tn = clamp(R.yr || 0, -1.3, 1.3), b = 0.02 * Math.sin(t * 2.6); const q = R.sw, tk = q ? q.tk || 0 : 0, ai = q && q.air ? 1 : 0, gr = ai ? q.air.g || 0 : 0, ln = q && q.ln || 0, cr = q && q.cr || 0, su = ai ? smooth(0, 4, Math.abs(q.air.vy || 0)) : 0; poseWalk({ ...still, cr: 0.52 + 0.42 * tk * (0.6 + 0.4 * cr) + 0.55 * cr * (1 - tk) + 0.3 * ai * (1 - su) }, HUMAN, 'sup', t);
  for (const [F, K, Hp, To, x, z] of [[J.fF, J.kF, J.hF, J.toeF, 0.36, 0.0], [J.fB, J.kB, J.hB, J.toeB, -0.36, -0.03]]) { F.set(x, 0.12, z); kneeIK(Hp, F, 0.43, 0.43, K); To.set(x + (x > 0 ? 0.07 : 0.01), 0.07, z + 0.16); }
  for (const q of [J.ch, J.sF, J.sB, J.hd]) q.z -= 0.08; const y = J.sF.y; J.aF.set(0.66, y - 0.12 + b + 0.1 * tn, 0.3); J.aB.set(-0.46, y - 0.08 - b - 0.1 * tn, 0.32); for (const [A, E, S] of [[J.aF, J.eF, J.sF], [J.aB, J.eB, J.sB]]) { E.lerpVectors(S, A, 0.5); E.y -= 0.07; E.z -= 0.03; }
  // en el canto: los hombros giran antes que la tabla, la mano de dentro baja al agua y la otra abre
  if (Math.abs(ln) > 0.02 || cr > 0.02) {
    const a = Math.abs(ln), de = ln > 0 ? 1 : -1; for (const [S, k] of [[J.sF, 1], [J.sB, -1]]) { S.z += k * 0.13 * ln; S.x -= 0.03 * a; } J.hd.z += 0.05 * ln; J.hd.x += 0.05 * a;
    J.aF.lerp(wkT.a.set(0.62, y - 0.02 + 0.12 * (1 - cr), 0.34 * de), a * 0.8); J.aB.lerp(ln > 0 ? wkT.a.set(-0.3, lerp(y - 0.1, 0.24, cr), 0.62) : wkT.a.set(-0.5, y - 0.1, 0.04), a * 0.9);
  }
  if (tk > 0.01) {
    for (const S of [J.ch, J.sF, J.sB, J.hd]) { S.x += 0.17 * tk; S.z += 0.05 * tk; S.y -= 0.03 * tk; } J.hd.x += 0.09 * tk; J.hd.y += 0.04 * tk;   // el pecho hacia la punta y la vista al frente
    J.aF.lerp(wkT.a.set(0.72, J.ch.y - 0.1 - 0.14 * cr + b, 0.12), tk);
    J.aB.lerp(wkT.a.set(-0.2, J.ch.y - 0.2 - 0.08 * cr - b, 0.42), tk); }   // en el tubo: agachado, los brazos sueltos y bajos, siempre por delante del pecho
  if (ai) { J.aF.lerp(wkT.a.set(0.66 - 0.2 * su, J.ch.y + 0.2 + 0.36 * su, 0.16), 0.85); J.aB.lerp(wkT.a.set(-0.62, J.ch.y + 0.1 + 0.4 * su, 0.05), 0.85); J.aB.lerp(wkT.a.set(-0.06, 0.16, 0.24), gr); if (gr > 0.05) { J.ch.y -= 0.12 * gr; for (const S of [J.sF, J.sB, J.hd]) S.y -= 0.12 * gr; } }   // en el aire: brazo arriba, y el de atrás coge el canto
  if (tk > 0.01 || ai || Math.abs(ln) > 0.02) for (const [A, E, S] of [[J.aF, J.eF, J.sF], [J.aB, J.eB, J.sB]]) { E.lerpVectors(S, A, 0.5); E.y -= 0.06; E.z -= 0.04; }
  const ab = 0.3 * tk; J.fw.set(0.86 - ab, -0.05, 0.5 + ab).normalize(); J.gF = J.gB = 0.3;
  if (!ai) { TABF.codo(J.eF, J.sF, J.aF, 0.3, -0.8, -0.1); TABF.codo(J.eB, J.sB, J.aB, -0.5, -0.8, -0.1); }   // codos doblados hacia abajo, como los de una persona
  if (lie < 0.001) return;
  saveS();
  // tumbado: el cuerpo entero va girado (bodyLie); aquí +Y es hacia la punta y +Z hacia el agua. Un brazo tira mientras el otro vuelve
  poseWalk({ ...still, cr: 0 }, HUMAN, 'sup', t);
  J.ch.z = -0.05; J.sF.z = J.sB.z = -0.05; J.hd.z = -0.14; J.hd.y -= 0.03; J.fw.set(0, 0.8, 0.6).normalize();
  for (const [F, K, To, s] of [[J.fF, J.kF, J.toeF, 1], [J.fB, J.kB, J.toeB, -1]]) { F.x = s * 0.08; F.z = -0.01; K.z = 0.01; To.set(F.x + s * 0.02, F.y - 0.15, 0.0); }
  for (const [A, E, S, s, o] of [[J.aF, J.eF, J.sF, 1, 0], [J.aB, J.eB, J.sB, -1, Math.PI]]) {
    const w = p + o, down = Math.sin(w); A.set(s * 0.26, 1.24, 0.08).lerp(wkT.a.set(s * (0.36 + 0.05 * Math.abs(down)), 1.4 + 0.42 * Math.cos(w), down > 0 ? 0.06 + 0.3 * down : 0.06 + 0.24 * down), k);
    E.lerpVectors(S, A, 0.5); E.x += s * 0.11; E.z -= 0.07;
  }
  J.gF = J.gB = 0.25;
  if (lie < 0.999) for (const q in SJ) J[q].lerp(SJ[q], 1 - lie);
}
