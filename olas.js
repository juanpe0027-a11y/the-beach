'use strict';
// =====================================================================================
//  LAS OLAS QUE ROMPEN Y EL SURF. Cada ola empieza a romper en un sitio y la rotura corre por un solo lado, en paralelo a la
//  playa: delante, la pared limpia; donde rompe, el labio que cae y hace el tubo; detrás, la espuma.
//  El cuerpo de la ola es el del agua (swellH, igual en escenario.js para la tarjeta gráfica); aquí se dibujan pared y labio.
//  e = metros que faltan para que llegue la rotura (negativo: ya ha roto) · d = metros por delante de la cresta
// =====================================================================================
const SURF_VP = 5, SURF_TB = 2;   // a qué velocidad corre la rotura y cuánto tarda en empezar
const W_ = [];                       // columnas del tubo
function tubeSection(A, wf, W, e, k, NI, NO, out) {   // la sección de la ola a esa altura de la rotura: suelo, pared, techo, labio y lomo
  const q = (1 - smooth(3.5, 8, e)) * smooth(-18, -12, e), fl = 1 - 0.55 * (1 - smooth(-16, -11, e)), end = lerp(105, -48, 1 - smooth(-0.5, 6.5, e)) * DEG, rx = 0.55 * A, ry = 0.47 * A * fl, cx = 0.1 * A, cy = 0.5 * A * fl, th = 0.05 * A + 0.05;
  const h0 = d => A * k * (d > 0 ? Math.exp(-((d / wf) ** 2)) : Math.exp(-((d / W) ** 2)));
  for (let j = 0; j < NI + NO; j++) {
    let d, y, c; if (j < NI) { const u = j / (NI - 1), a = lerp(250 * DEG, end, u); d = cx + rx * Math.cos(a); y = cy + ry * Math.sin(a); c = 2.2 * wf * (1 - u); }
    else if (j < NI + NO - 2) { const u = (j - NI + 1) / (NO - 2), a = lerp(end, 92 * DEG, u), r = th * Math.min(1, u * 1.6); d = cx + (rx + r) * Math.cos(a); y = cy + (ry + r) * Math.sin(a); c = -0.25 * A * u; }
    else { const last = j === NI + NO - 1; d = last ? -1.7 * A : -0.62 * A; y = A * k * (last ? Math.exp(-((0.75 * A / W) ** 2)) - 0.02 : 1); c = last ? -1.7 * A : -0.7 * A; }
    out[j * 2] = lerp(c, d, q); out[j * 2 + 1] = lerp(h0(c) + 0.02 - 0.5 * smooth(8.6, 10.5, e) - 0.35 * smooth(1.3, 2.2, c / wf) * smooth(4, 8, e), y, q);   // el borde se mete bajo el agua: que no se note la costura
  }
}
// altura de la pared a «d» metros de la cresta (lo que pisa la tabla)
const secR = new Float32Array(60);
function wallY(A, S, W, d) {
  if (S.e > 10.5) return -9; tubeSection(A, S.wf, W, S.e, S.k, 20, 8, secR); let y = -9;
  for (let j = 1; j < 13; j++) { const d0 = secR[j * 2 - 2], d1 = secR[j * 2]; if (d1 > d0 + 1e-4) break; y = secR[j * 2 + 1]; if (d >= d1) return d > d0 ? secR[j * 2 - 1] : lerp(y, secR[j * 2 - 1], (d - d1) / Math.max(1e-4, d0 - d1)); } return y;
}
const TUBE = (() => {
  const NC = IS_MOBILE ? 32 : 46, NI = IS_MOBILE ? 14 : 20, NO = 8, NP = NI + NO, S = 4, n = S * NC * NP, g = new T.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), fo = new Float32Array(n), fa = new Float32Array(n), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
  for (let s = 0; s < S; s++) for (let c = 0; c < NC - 1; c++) for (let j = 0; j < NP - 1; j++) { const a = (s * NC + c) * NP + j, b = a + NP; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  for (const [k, a, i] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['aFo', fo, 1], ['aFa', fa, 1], ['uv', uv, 2]]) { const q = new T.BufferAttribute(a, i); q.setUsage(T.DynamicDrawUsage); g.setAttribute(k, q); } g.setIndex(idx);
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, metalness: 0, envMapIntensity: 1.1, side: T.DoubleSide, transparent: true, alphaTest: 0.02, forceSinglePass: true });
  m.onBeforeCompile = sh => {
    sh.uniforms.tNoise = U.tNoise; sh.uniforms.uTime = U.uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aFo; attribute float aFa; varying float vFa; varying float vFo; varying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFo = aFo; vFa = aFa; vQ = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tNoise; uniform float uTime; varying float vFa; varying float vFo; varying vec2 vQ; float qF;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        // vetas de espuma que suben por la pared, y el blanco del labio
        float s1 = texture2D(tNoise, vec2(vQ.x * 0.16, vQ.y * 0.030 - uTime * 0.055)).r, s2 = texture2D(tNoise, vec2(vQ.x * 0.6, vQ.y * 0.16 - uTime * 0.21)).r;
        qF = clamp(smoothstep(0.64, 0.84, s1 * 0.65 + s2 * 0.4) * 0.42 + smoothstep(0.35, 0.8, vFo + (s2 - 0.5) * 0.9) * step(0.02, vFo), 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb * (0.82 + 0.4 * s2), vec3(0.93, 0.97, 0.98), qF); diffuseColor.a = vFa;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.85, qF);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * mix(0.36 * smoothstep(0.06, 0.4, diffuseColor.g), 0.12, qF);');   // la luz atraviesa el agua fina
  };
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.visible = false; o.renderOrder = 1; scene.add(o); return { NC, NI, NO, NP, S, g, o, pos, nor, col, fo, fa, uv, sec: new Float32Array(NP * 2) };
})();
function updateTubes(dt, t) {
  const Q = TUBE, { NC, NP, NI, pos, nor, col, fo, fa, uv, sec } = Q, P = SPOT; let m = 0;   // m: tiras que se ven, todas al principio
  for (let s = 0; s < Q.S; s++) {
    const w = WAVES.list[s], sd = P.sd, o0 = m * NC * NP; let ok = !!w && w.amp > 0.5 && w.pp > -9;
    if (ok) { const l = sd * Math.max(0, w.pp), x = P.dx * w.s + P.lx * (P.l0 + l), z = P.dz * w.s + P.lz * (P.l0 + l); ok = Math.hypot(x - R.x, z - R.z) < 185; }
    if (!ok) continue; m++;
    for (let c = 0; c < NC; c++) {
      const l = Math.max(0, w.pp + lerp(10.5, -18.8, c / (NC - 1))), e = l - w.pp, S = swShape(w.amp, w.pp, P.w, l), A = w.amp, L = P.l0 + sd * l, bx = P.dx * w.s + P.lx * L, bz = P.dz * w.s + P.lz * L;
      const near = smooth(0, 1, (189 - Math.max(Math.abs(bx - U.uNear.value.x), Math.abs(bz - U.uNear.value.y))) / 29), dk = smooth(0.1, 1.3, -groundH(bx, bz)) * near, y0 = chopH(bx, bz, t) * near + 0.03, thr = 1 - smooth(-0.5, 6.5, e), fm = 1 - smooth(-13, -5, e);
      tubeSection(A, S.wf, P.w, e, S.k, NI, Q.NO, sec); let run = 0;
      const fe = (1 - smooth(6.6, 10.3, e)) * smooth(-18.7, -15.5, e), fq = smooth(2, 5.5, e);
      for (let j = 0; j < NP; j++) {
        const i = o0 + c * NP + j, d = sec[j * 2], y = sec[j * 2 + 1], wob = j > NI - 5 && j < NP - 3 ? thr * 0.09 * A * Math.sin(L * 1.7 + t * 5) * Math.sin(L * 0.63 - t * 3) : 0; if (j) run += Math.hypot(d - sec[j * 2 - 2], y - sec[j * 2 - 1]);
        pos[i * 3] = bx + P.dx * (d + wob); pos[i * 3 + 1] = y0 + y * dk; pos[i * 3 + 2] = bz + P.dz * (d + wob); uv[i * 2] = L; uv[i * 2 + 1] = run * 3;
        const h = clamp(y / Math.max(A, 0.3), 0, 1), lite = h * h * lerp(0.45, 1, 1 - smooth(3, 9.5, e)), tip = Math.max(0, 1 - Math.abs(j - NI + 0.5) / 3.2) * thr; col[i * 3] = lerp(0.007, 0.15, lite); col[i * 3 + 1] = lerp(0.085, 0.54, lite); col[i * 3 + 2] = lerp(0.12, 0.52, lite);
        fa[i] = fe * (1 - fq * (j < NI ? smooth(0.9, 1.9, 2.2 * (1 - j / (NI - 1))) : 0)) * smooth(0.05, 0.4, dk);   // se funde con el agua por los bordes
        fo[i] = clamp(Math.max(tip * 0.95, fm * (j >= NI - 3 ? 1 : 0.55), e < -13 ? 1 : 0) * (dk > 0.1 ? 1 : 0), 0, 1);
      }
    }
    for (let c = 0; c < NC; c++) for (let j = 0; j < NP; j++) {   // normales: con los vecinos de la rejilla, más barato que por triángulos
      const i = o0 + c * NP + j, a = (j < NP - 1 ? i + 1 : i) * 3, b = (j ? i - 1 : i) * 3, u = (c < NC - 1 ? i + NP : i) * 3, v = (c ? i - NP : i) * 3, ax = pos[u] - pos[v], ay = pos[u + 1] - pos[v + 1], az = pos[u + 2] - pos[v + 2], bx = pos[a] - pos[b], by = pos[a + 1] - pos[b + 1], bz = pos[a + 2] - pos[b + 2];
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, k = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nor[i * 3] = nx * k; nor[i * 3 + 1] = ny * k; nor[i * 3 + 2] = nz * k;
    }
    // contra la escollera, el golpe de mar
    for (let k = 0; k < 3; k++) { const L = P.l0 + sd * (w.pp + 8 - Math.random() * 80), x = P.dx * (w.s + 1) + P.lx * L, z = P.dz * (w.s + 1) + P.lz * L; if (groundC(x, z) === G_.ROCK && groundC(x - P.dx * 5, z - P.dz * 5) === G_.SEA && Math.random() < dt * 30 && Math.hypot(x - camera.position.x, z - camera.position.z) < 220) for (let i = 0; i < 14; i++) emit(x + Math.random() * 3 - 1.5, 0.6, z + Math.random() * 3 - 1.5, (Math.random() - 0.5) * 3 - P.dx, 3 + Math.random() * 5, (Math.random() - 0.5) * 3 - P.dz, 0.7 + Math.random() * 0.5, 1.1); }
    // la espuma que salta: el labio al golpear y la bruma que se va por detrás
    const l = Math.max(0, w.pp), cx = P.dx * w.s + P.lx * (P.l0 + sd * l), cz = P.dz * w.s + P.lz * (P.l0 + sd * l), cd = Math.hypot(camera.position.x - cx, camera.position.z - cz);
    if (cd < 130 && w.pp > 0 && groundH(cx, cz) < -0.9) {
      const n = dt * (IS_MOBILE ? 26 : 60) * (cd < 60 ? 1 : 0.5), A = w.amp; for (let k = Math.floor(n + Math.random()); k > 0; k--) {
        const hit = Math.random() < 0.6, e = hit ? -Math.random() * 13 : Math.random() * 5 - 2, L = P.l0 + sd * Math.max(0, w.pp + e), d = hit ? 0.65 * A + Math.random() * 0.8 : 0.15 * A, x = P.dx * (w.s + d) + P.lx * L, z = P.dz * (w.s + d) + P.lz * L;
        if (hit) emit(x, 0.15, z, P.dx * (P.c + Math.random() * 2) + (Math.random() - 0.5) * 2, 1.2 + Math.random() * 1.1 * A, P.dz * (P.c + Math.random() * 2) + (Math.random() - 0.5) * 2, 0.4 + Math.random() * 0.3, 0.7); else emit(x, A * 1.02, z, P.dx * P.c * 0.45, 0.8 + Math.random(), P.dz * P.c * 0.45, 0.3, 0.8);
      }
    }
  }
  Q.o.visible = m > 0; if (!m) return; Q.g.setDrawRange(0, m * (NC - 1) * (NP - 1) * 6); for (const k of ['position', 'normal', 'color', 'aFo', 'aFa', 'uv']) Q.g.attributes[k].needsUpdate = true;
}

// =====================================================================================
//  SURFEAR: lados = correr la ola o frenar hacia el tubo · arriba = subir al labio · abajo = bajar la pared · botón = saltar
// =====================================================================================
const surfEnd = () => { R.sw = null; R.hop = 0; R.spin = R.flip = 0; R.noW = 1.3; R.tiltR = R.tiltP = 0; };
function surfWipe(why) { surfEnd(); R.wipe = 2; R.surf = 0; R.surfOn = false; R.waveT = 0; R.v = 0.5; say('¡REVOLCÓN!<small>' + why + '</small>', 'fall', 2); sfxSplash(1.4); for (let i = 0; i < 40; i++) emit(R.x + (Math.random() - 0.5) * 2, R.y + 0.2, R.z + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 5, 1 + Math.random() * 3, (Math.random() - 0.5) * 5, 0.4, 0.9); }
function surfTrick(q, n, pts, spray = 0) {
  if (q.cd > 0) return; q.cd = 0.7; q.n++; q.rep = n === q.last ? q.rep + 1 : 0; q.last = n; pts *= Math.max(0.25, 0.7 ** q.rep);   // repetir siempre lo mismo vale cada vez menos
  pts = Math.round(pts * (1 + 0.15 * Math.min(6, q.n - 1))); q.pts += pts; if (GAME.running) R.score += pts; if (pts > (REC.bestTrickPts || 0)) { REC.bestTrickPts = pts; REC.bestTrick = n; }
  say(n + '<small>+' + pts + (q.n > 1 ? ' · ' + q.n + ' TRUCOS SEGUIDOS' : '') + '</small>', 'clean', 1.4); if (spray) { sfxBurst(0.4, 3200, 600, 0.22); const P = SPOT; for (let i = 0; i < 34 * spray; i++) emit(R.x, R.y + 0.15, R.z, -P.dx * (1 + Math.random() * 4) + P.lx * q.D * (Math.random() * 5 - 1), 1.5 + Math.random() * 3.2, -P.dz * (1 + Math.random() * 4) + P.lz * q.D * (Math.random() * 5 - 1), 0.32, 0.8); }
}
// EL MANEJO, como en los juegos de surf de verdad: el mando señala hacia dónde quieres llevar la tabla sobre la pared y ella gira hacia allí.
// Al bajar coges velocidad y al subir la gastas; cerca de la rotura la ola empuja y lejos te quedas sin fuerza hasta que te alcanza.
// q.th: rumbo sobre la pared (0 = a lo largo, hacia la pared limpia · 90° = al labio · −90° = abajo · 180° = hacia la espuma) · q.V: velocidad
function surfStart(wu) {
  const P = SPOT; R.sw = { at: wu.w.at, D: P.sd, L: R.x * P.lx + R.z * P.lz - P.l0, d: Math.max(0.1, R.x * P.dx + R.z * P.dz - wu.w.s), V: 5.5, th: -0.5, om: 0, vl: 4, vd: 0, tt: 0, cd: 0.8, n: 0, pts: 0, lo: -9, back: 0, snap: 0, jp: true, foam: false, t: 0, tk: 0, last: '', rep: 0 }; R.surfOn = true; R.waveT = 0; R.surf = 1;
  say('¡OLA COGIDA!<small>señala con el círculo hacia dónde llevar la tabla</small>', 'clean', 1.8);
}
function surfRide(dt, ix, iy, jump) {
  const q = R.sw, P = SPOT, w = WAVES.list.find(v => v.at === q.at); if (!w || !q.air && (w.amp < 0.55 || groundH(R.x, R.z) > -0.55)) { const n = q.t; surfEnd(); if (n > 8) say('FIN DE LA OLA<small>' + n.toFixed(0) + ' segundos · ' + q.n + ' trucos · ' + q.pts + ' puntos</small>', 'clean', 2.6); return; }
  let press = jump && !q.jp; q.jp = jump; q.t += dt; q.cd = Math.max(0, q.cd - dt); R.waveT += dt; R.surf = 1; R.padK = lerp(R.padK || 0, 0, clamp(dt * 6, 0, 1)); R.power = clamp(q.V / 10, 0.1, 1);
  const u = ix * q.D, al = q.D * q.L, e = al - w.pp, S = swShape(w.amp, w.pp, P.w, al), A = w.amp, big = A > 1.25, hand = Math.hypot(ix, iy) > 0.25;
  if (!q.foam && e < -12.5 && !q.air) { if (q.t > 1.2) { surfWipe('la ola te ha cerrado: corre un poco más'); return; } q.foam = true; say('EN LA ESPUMA<small>corre hacia la pared limpia</small>', 'info', 1.8); }   // cogida ya rota: recto con la espuma
  const tk = q.foam || !big ? 0 : (1 - smooth(1.2, 4.2, e)) * smooth(-12.8, -10.8, e); q.tk = lerp(q.tk, q.air ? 0 : tk, clamp(dt * 5, 0, 1));
  const inn = tk > 0.4, wall = S.wf * (1 + 0.3 * smooth(6, 20, e)), top = q.d < 0.42 * wall; q.snap = Math.max(0, q.snap - dt);
  // SALTAR desde cualquier sitio de la pared: sube él hasta el labio y despega justo allí
  if (press && !q.air && !q.foam && !inn && !top) { q.load = 1.6; press = false; } if (q.load > 0) { q.load -= dt; q.V = Math.max(q.V, 6); if (inn) q.load = 0; else if (q.d < 0.3 * wall) { press = true; q.load = 0; } }
  // --- hacia dónde gira
  let tt = 0, stall = 0; if (q.foam) tt = u > 0.3 ? 0 : -1.1; else if (inn) { tt = 0; stall = u < -0.3 ? 1 : 0; }
  else if (q.load > 0) tt = 1.15; else if (q.snap > 0) tt = -1.05;
  else if (!hand) tt = clamp((q.d / wall - 0.6) * 1.6, -0.5, 0.5);   // con el mando suelto, recta por media pared
  else if (u < -0.35 && Math.abs(iy) < 0.75) { if (e < 11 && !(q.th < -1.2 || q.th > 1.9)) { tt = 0.12; stall = 1; } else tt = -2.75; }   // atrás: cerca de la rotura frena para el tubo; lejos, vuelve hacia ella
  else tt = clamp(Math.atan2(iy, Math.max(0.28, u)), -1.15, 1.3);
  if (q.th < -1.9 && (e < 5 || u > -0.3)) tt = 0.25;   // el cutback se cierra al llegar a la espuma
  if (!q.air) { const om = clamp((tt - q.th) * 6, -1, 1) * (q.snap > 0 ? 8.5 : 2.3 + 0.32 * q.V); q.om = lerp(q.om, Math.abs(tt - q.th) < 0.16 ? (tt - q.th) * 6 : om, clamp(dt * 11, 0, 1)); q.th += q.om * dt; }
  // --- la velocidad
  const s = Math.sin(q.th), c0 = Math.cos(q.th), push = q.foam ? 5 : lerp(7.8, 3.4, smooth(5, 26, e)) * (q.d > 1.35 * wall ? 0.85 : 1);
  let vT = push * (u > 0.5 ? 1.14 : 1); if (!hand && !inn) vT = SURF_VP + clamp((7.5 - e) * 0.45, -2.4, 2.4); if (inn) vT = stall ? 3.6 : u > 0.3 ? 9 : SURF_VP - 0.3; else if (stall) vT = 1.6; if (q.foam) vT = u > 0.3 ? SURF_VP * 2.6 : 1.5;
  if (!q.air) { q.V += (vT - q.V) * clamp(dt * (stall ? 2.4 : 1.1), 0, 1) - s * 6.5 * dt * (inn || q.foam ? 0 : 1) - Math.abs(q.om) * 0.45 * dt; q.V = clamp(q.V, 1.2, 11.5); } q.vl = q.V * c0; q.L += q.D * q.vl * dt;
  if (q.foam && e > 1.5) { q.foam = false; q.V = 7; say('¡YA ESTÁS EN LA PARED!', 'info', 1.2); }   // corriendo se adelanta a la rotura
  // --- arriba y abajo por la pared
  const d0 = q.d; if (!q.air) { if (inn) q.d += (0.12 * A - q.d) * clamp(dt * 3, 0, 1); else if (q.foam) q.d += (S.wf * 0.8 - q.d) * clamp(dt * 2, 0, 1); else q.d -= q.V * s * 0.85 * (wall / 3) * dt; } q.d = clamp(q.d, 0.04, 1.7 * wall); q.vd = lerp(q.vd, (q.d - d0) / Math.max(dt, 1e-3), clamp(dt * 8, 0, 1));
  const sW = w.s + q.d; R.x = P.dx * sW + P.lx * (P.l0 + q.L); R.z = P.dz * sW + P.lz * (P.l0 + q.L); const y0 = surfaceH(R.x, R.z, GAME.t), dk = smooth(0.1, 1.3, -groundH(R.x, R.z)), Y = d => wallY(A, S, P.w, d) * dk + chopH(R.x, R.z, GAME.t), y = Math.max(y0, Y(q.d));
  q.e = lerp(q.e === undefined ? e : q.e, e, clamp(dt * 4, 0, 1));
  // el tubo
  if (tk > 0.55 && !q.air) { q.tt += dt; if (q.tt > 0.3 && !q.inT) { q.inT = true; say('¡EN EL TUBO!<small>aguanta y sal hacia la pared limpia</small>', 'clean', 1.3); } }
  else if (q.inT && tk < 0.3) { q.inT = false; const s = q.tt; q.tt = 0; q.cd = 0; if (e > 0) surfTrick(q, s > 3 ? '¡TUBAZO!' : '¡TUBO!', 200 + s * 350); }
  // los giros
  if (!q.air && !q.foam && !inn) {
    if (q.d < 0.12 * wall && s > 0 && !press) { const hit = q.V * s; if (hit > 2.6 && q.snap <= 0) { q.snap = 0.42; surfTrick(q, e < 7 ? 'GOLPE AL LABIO' : hit > 5 ? 'REENTRY' : 'GIRO ARRIBA', Math.round((e < 7 ? 160 : 90) + hit * 14), 1.4); } else if (q.snap <= 0) q.th = Math.min(q.th, 0.1); }   // llegas al labio con velocidad: golpe y otra vez abajo
    if (q.d > 1.6 * wall && s < 0) q.th = Math.max(q.th, -0.12);
    if (q.th < -0.55 && q.V > 6) q.lo = q.t; if (q.th > 0.5 && q.t - q.lo < 0.7) { q.lo = -9; surfTrick(q, 'BOTTOM TURN', 70, 0.7); }
    if (q.th < -2) q.back = 1; else if (q.back && q.th > -0.6) { q.back = 0; surfTrick(q, 'CUTBACK', 220, 1); }
    const hard = Math.abs(q.om) * q.V; if (hard > 9 && Math.random() < dt * 40) for (let i = 0; i < 4; i++) { const f = Math.random(); emit(R.x, y + 0.1, R.z, P.dx * q.om * (0.6 + f) + P.lx * q.D * c0 * q.V * 0.3, 1.2 + 2.4 * f, P.dz * q.om * (0.6 + f) + P.lz * q.D * c0 * q.V * 0.3, 0.26, 0.7); }   // el abanico de agua del canto
  }
  // saltos: desde lo alto de la pared, un aéreo de verdad; más abajo, un saltito
  if (press && !q.air && !q.foam && tk < 0.5) { q.air = { y, vy: top ? 3.6 + 0.6 * A + 0.16 * q.V + 0.22 * q.V * Math.max(0, s) : 2.8, y0: y, t: 0, spin: 0, sv: 0, flip: 0, fv: 0, g: 0, gt: 0, top, max: 0 }; sfxThump(120, 0.3, 0.15); sfxBurst(0.3, 3000, 500, 0.16); for (let i = 0; i < 16; i++) emit(R.x, y + 0.1, R.z, (Math.random() - 0.5) * 3, 1 + Math.random() * 2.5, (Math.random() - 0.5) * 3, 0.3, 0.7); }
  if (q.air) {
    const a = q.air, turn = (k, v, inp, sp) => { if (inp) a[v] = inp * sp; if (!a[v]) return; const n = a[k] + a[v] * dt; if (!inp) { const g = (a[v] > 0 ? Math.ceil(a[k] / TAU - 1e-3) : Math.floor(a[k] / TAU + 1e-3)) * TAU; if ((n - g) * a[v] >= 0) { a[k] = g; a[v] = 0; return; } } a[k] = n; };
    a.t += dt; a.vy -= 8.2 * dt; a.y += a.vy * dt; a.max = Math.max(a.max, a.y - y); turn('spin', 'sv', Math.abs(ix) > 0.4 ? -Math.sign(ix) : 0, 7.4); turn('flip', 'fv', iy < -0.5 ? 1 : 0, 6.6); a.g = lerp(a.g, iy > 0.4 ? 1 : 0, clamp(dt * 7, 0, 1)); if (a.g > 0.6) a.gt += dt;
    if (a.vy < 0 && a.y <= y) {
      const n = Math.round(a.spin / TAU), f = Math.round(a.flip / TAU); q.air = null; R.spin = R.flip = 0; if (Math.abs(a.spin - n * TAU) > 0.75 || Math.abs(a.flip - f * TAU) > 0.75) { surfWipe('acaba el giro antes de caer'); return; }
      sfxSplash(0.35); q.th = -0.6; q.om = 0; q.d = Math.max(q.d, 0.3 * wall); const N = [f ? 'BACKFLIP' : '', n ? 360 * Math.abs(n) + '' : '', a.gt > 0.25 ? 'GRAB' : ''].filter(Boolean); q.cd = 0; if (a.top || N.length) surfTrick(q, (a.top ? 'AÉREO ' : 'SALTO ') + N.join(' + '), (a.top ? 150 : 40) + a.max * 90 + Math.abs(n) * 350 + f * 450 + (a.gt > 0.25 ? 150 : 0));
    } else { R.spin = a.spin; R.flip = a.flip; }
  }
  R.y = q.air ? q.air.y : y; R.hop = R.y - y0; R.v = Math.hypot(q.vl, P.c + q.vd);
  // hacia dónde apunta la tabla y cómo se apoya en la pared
  const la = q.D * c0 * 5, sh = q.foam ? 3 : lerp(1.1 - s * 5.4, 0.3, tk), h = Math.atan2(la * P.lz + sh * P.dz, la * P.lx + sh * P.dx), dh = angDiff(R.h, h) * clamp(dt * 12, 0, 1); R.h += dh; R.yr = lerp(R.yr, clamp(dh / Math.max(dt, 1e-3), -3, 3), clamp(dt * 8, 0, 1)); R.turn = R.yr;
  const hd = d => Math.max(swellH(R.x + P.dx * (d - q.d), R.z + P.dz * (d - q.d)), wallY(A, S, P.w, d)), gd = clamp((hd(q.d + 0.35) - hd(q.d - 0.35)) / 0.7, -1.1, 1.1), gx = gd * P.dx, gz = gd * P.dz, c = Math.cos(R.h), sn = Math.sin(R.h), k = clamp(dt * 7, 0, 1), on = q.air ? 0.15 : 1;
  R.tiltP = lerp(R.tiltP || 0, Math.atan(gx * c + gz * sn) * on + (q.air ? clamp(q.air.vy * 0.07, -0.35, 0.5) : 0), k); R.tiltR = lerp(R.tiltR || 0, -Math.atan(-gx * sn + gz * c) * on * 0.8, k);
  // el rastro de la tabla en la pared
  if (!q.air && Math.random() < dt * (18 + 26 * Math.min(1.5, Math.abs(R.yr)))) emit(R.x - c * 0.8, y + 0.06, R.z - sn * 0.8, -P.dx * 1.2 + (Math.random() - 0.5), 0.8 + Math.random() * 1.4 * (1 + Math.abs(R.yr)), -P.dz * 1.2 + (Math.random() - 0.5), 0.22, 0.6);
}
const surfWord = () => { const q = R.sw; return !q ? '' : q.air ? 'AÉREO' : q.tk > 0.5 ? 'EN EL TUBO' : q.foam ? 'EN LA ESPUMA' : 'SURFEANDO'; };
