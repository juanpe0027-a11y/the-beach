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
  const q = (1 - smooth(3, 28, e)) * smooth(-84, -66, e), fl = 1, end = lerp(100, -48, (1 - smooth(-2, 15, e)) ** 1.35) * DEG, rx = 0.55 * A, ry = 0.47 * A * fl, cx = 0.1 * A, cy = 0.5 * A * fl, th = 0.05 * A + 0.05;
  const h0 = d => A * k * (d > 0 ? Math.exp(-((d / wf) ** 2)) : Math.exp(-((d / W) ** 2)));
  for (let j = 0; j < NI + NO; j++) {
    let d, y, c; if (j < NI) {
      const u = j / (NI - 1), a = lerp(250 * DEG, end, (j - 4) / (NI - 5)); c = 2.2 * wf * (1 - u);
      if (j < 4) { const v = 1 - j / 4; d = lerp(cx + rx * Math.cos(250 * DEG), 2.2 * wf, v); y = 0.058 * A * (1 - v) ** 2; }   // el pie de la ola sigue recto por delante del tubo: sin esquina
      else { d = cx + rx * Math.cos(a); y = cy + ry * Math.sin(a); }
    }
    else if (j < NI + NO - 3) { const u = (j - NI + 1) / (NO - 3), a = lerp(end, 92 * DEG, u), r = th * Math.min(1, u * 1.6); d = cx + (rx + r) * Math.cos(a); y = cy + (ry + r) * Math.sin(a); c = -0.25 * A * u; }
    else { const b = NI + NO - 1 - j; d = c = [-2.3 * A - 0.9, -1.35 * A - 0.4, -0.55 * A][b]; y = b === 2 ? A * 0.97 : A * k * (0.8 + 0.09 * b) * Math.exp(-((Math.min(0, d + 1.45 * A + 0.5) / W) ** 2)) + 0.03; }   // el lomo baja redondo hasta el agua
    out[j * 2] = lerp(c, d, q); out[j * 2 + 1] = lerp(h0(c) + 0.02 - 0.4 * smooth(34, 38, e) - 0.3 * smooth(1.6, 2.2, c / wf), y - 0.22 * smooth(1.6, 2.2, d / wf), q);   // el borde se mete bajo el agua: que no se note la costura
  }
}
// altura de la pared a «d» metros de la cresta (lo que pisa la tabla)
const secR = new Float32Array(60);
function wallY(A, S, W, d) {
  if (S.e > 36) return -9; tubeSection(A, S.wf, W, S.e, S.k, 20, 10, secR); let y = -9;
  for (let j = 1; j < 17; j++) { const d0 = secR[j * 2 - 2], d1 = secR[j * 2]; if (d1 > d0 + 1e-4) break; y = secR[j * 2 + 1]; if (d >= d1) return d > d0 ? secR[j * 2 - 1] : lerp(y, secR[j * 2 - 1], (d - d1) / Math.max(1e-4, d0 - d1)); } return y;
}
// el sitio de la tabla sobre la pared, siguiendo su curva: p = 0 en el labio, 1 al pie → [metros por delante de la cresta, altura]
function wallAt(A, S, W, p) {
  tubeSection(A, S.wf, W, S.e, S.k, 20, 10, secR); let jt = 0; for (let j = 1; j < 20; j++) if (secR[j * 2 + 1] > secR[jt * 2 + 1]) jt = j;
  const Y = secR[jt * 2 + 1] * (1 - clamp(p, 0, 1)) ** 1.3; let j = 0; while (j < jt - 1 && secR[j * 2 + 3] < Y) j++;
  const a = secR[j * 2 + 1], b = secR[j * 2 + 3], f = clamp((Y - a) / Math.max(1e-4, b - a), 0, 1); return [lerp(secR[j * 2], secR[j * 2 + 2], f), Y];
}
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = ss(x - i), g = ss(y - j), h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }; return lerp(lerp(h(i, j), h(i + 1, j), f), lerp(h(i, j + 1), h(i + 1, j + 1), f), g); };   // ruido suave para los bultos de la espuma
const TUBE = (() => {
  const NC = IS_MOBILE ? 58 : 88, NI = IS_MOBILE ? 14 : 20, NO = 10, NP = NI + NO, S = 4, n = S * NC * NP, g = new T.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), fo = new Float32Array(n), fa = new Float32Array(n), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
  for (let s = 0; s < S; s++) for (let c = 0; c < NC - 1; c++) for (let j = 0; j < NP - 1; j++) { const a = (s * NC + c) * NP + j, b = a + NP; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  for (const [k, a, i] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['aFo', fo, 1], ['aFa', fa, 1], ['uv', uv, 2]]) { const q = new T.BufferAttribute(a, i); q.setUsage(T.DynamicDrawUsage); g.setAttribute(k, q); } g.setIndex(idx);
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0, envMapIntensity: 1, side: T.DoubleSide, transparent: true, alphaTest: 0.02, forceSinglePass: true });
  m.onBeforeCompile = sh => {
    sh.uniforms.tNoise = U.tNoise; sh.uniforms.uTime = U.uTime; sh.uniforms.tNrm = U.tNrm;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aFo; attribute float aFa; varying vec3 vWp; varying float vFa; varying float vFo; varying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = position; vFo = aFo; vFa = aFa; vQ = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tNoise; uniform sampler2D tNrm; uniform float uTime; varying vec3 vWp; varying float vFa; varying float vFo; varying vec2 vQ; float qF;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        // vetas de espuma que suben por la pared, y el blanco del labio
        float s1 = texture2D(tNoise, vec2(vQ.x * 0.16, vQ.y * 0.030 - uTime * 0.055)).r, s2 = texture2D(tNoise, vec2(vQ.x * 0.6, vQ.y * 0.16 - uTime * 0.21)).r;
        qF = clamp(smoothstep(0.64, 0.84, s1 * 0.65 + s2 * 0.4) * 0.42 + smoothstep(0.35, 0.8, vFo + (s2 - 0.5) * 0.9) * step(0.02, vFo), 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb * (0.82 + 0.4 * s2), vec3(0.93, 0.97, 0.98), qF); diffuseColor.a = vFa;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.85, qF);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {   // el mismo rizo que el agua de alrededor, para que el lomo se funda con ella
          vec3 a = texture2D(tNrm, vWp.xz * 0.075 + uTime * vec2(0.020, 0.008)).xyz * 2.0 - 1.0, b = texture2D(tNrm, vWp.xz * 0.29 - uTime * vec2(0.025, 0.045)).xyz * 2.0 - 1.0, c = texture2D(tNrm, vWp.xz * 1.1 + uTime * vec2(0.06, -0.05)).xyz * 2.0 - 1.0;
          vec3 up = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz; float k = 0.12 + 0.36 * smoothstep(0.55, 0.95, abs(dot(normal, up)));
          normal = normalize(normal + (viewMatrix * vec4((a.x * 0.55 + b.x * 0.35 + c.x * 0.22) * k, 0.0, (a.y * 0.55 + b.y * 0.35 + c.y * 0.22) * k, 0.0)).xyz);
        }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * mix(0.24 * smoothstep(0.06, 0.4, diffuseColor.g), 0.12, qF);');   // la luz atraviesa el agua fina
  };
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.visible = false; o.renderOrder = 1; scene.add(o); return { NC, NI, NO, NP, S, g, o, pos, nor, col, fo, fa, uv, sec: new Float32Array(NP * 2) };
})();
// la bruma: el viento arranca agua de la cresta y, donde cae el labio, estalla la espuma. Dos cintas de niebla por ola
const MIST = (() => {
  const NC = IS_MOBILE ? 26 : 40, NR = 4, S = 8, n = S * NC * NR, pos = new Float32Array(n * 3), aA = new Float32Array(n), uv = new Float32Array(n * 2), idx = [], g = new T.BufferGeometry();
  for (let s = 0; s < S; s++) for (let c = 0; c < NC - 1; c++) for (let j = 0; j < NR - 1; j++) { const a = (s * NC + c) * NR + j, b = a + NR; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  for (const [k, a, i] of [['position', pos, 3], ['aA', aA, 1], ['uv', uv, 2]]) { const q = new T.BufferAttribute(a, i); q.setUsage(T.DynamicDrawUsage); g.setAttribute(k, q); } g.setIndex(idx);
  const m = new T.ShaderMaterial({ uniforms: { tNoise: U.tNoise, uTime: U.uTime }, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: 'attribute float aA; varying float vA; varying vec2 vQ; void main(){ vA = aA; vQ = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tNoise; uniform float uTime; varying float vA; varying vec2 vQ; void main(){
      float a = texture2D(tNoise, vec2(vQ.x * 0.045 + uTime * 0.02, vQ.y * 0.22 - uTime * 0.16)).r, b = texture2D(tNoise, vec2(vQ.x * 0.16 - uTime * 0.03, vQ.y * 0.55 - uTime * 0.42)).r;
      float k = vA * smoothstep(0.32 + 0.3 * vQ.y, 0.95, a * 0.62 + b * 0.5 + 0.12); if (k < 0.01) discard; gl_FragColor = vec4(vec3(0.88, 0.93, 0.95), k); 
      #include <colorspace_fragment>
      }` });
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.visible = false; o.renderOrder = 2; scene.add(o); return { NC, NR, g, o, pos, aA, uv };
})();
function mistStrip(m, w, sd, t) {   // m: hueco · la primera cinta sale de la cresta y se va hacia atrás; la segunda, del golpe del labio
  const { NC, NR, pos, aA, uv } = MIST, P = SPOT;
  for (let r = 0; r < 2; r++) for (let c = 0; c < NC; c++) {
    const e = r ? 4 - 62 * (c / (NC - 1)) ** 1.4 : 24 - 74 * c / (NC - 1), l = Math.max(0, w.pp + e), S = swShape(w.amp, w.pp, P.w, l), A = w.amp * S.hh, L = P.l0 + sd * l, up = r ? (0.75 + 0.5 * vn(L * 0.3, t * 1.4)) * smooth(-58, -8, e) + 0.35 : 0.35 + 0.5 * vn(L * 0.22, t * 0.8);
    const al = r ? 1.25 * (1 - smooth(-3, 4, e)) * smooth(-58, -30, e) : 1.05 * (1 - smooth(4, 23, e)) * smooth(-48, -22, e), wet = groundH(P.dx * w.s + P.lx * L, P.dz * w.s + P.lz * L) < -0.5 ? 1 : 0, h0 = r ? 0.1 * A : 0.93 * S.k / S.hh * A;
    for (let j = 0; j < NR; j++) { const v = j / (NR - 1), i = (m * 2 + r) * NC * NR + c * NR + j, d = r ? 0.85 * A + 0.5 * v * (1 - v) * 2 - 0.5 * A * v * v : 0.12 * A - (0.5 * v + 0.9 * v * v) * A; pos[i * 3] = P.dx * (w.s + d) + P.lx * L; pos[i * 3 + 1] = h0 + v * up * A * (r ? 1.15 : 1); pos[i * 3 + 2] = P.dz * (w.s + d) + P.lz * L; aA[i] = al * wet * (r || !CAM.tubo ? 1 : 0) * (1 - v) ** 0.8 * Math.min(1, w.amp); uv[i * 2] = L; uv[i * 2 + 1] = v; }
  }
}
function updateTubes(dt, t) {
  const Q = TUBE, { NC, NP, NI, pos, nor, col, fo, fa, uv, sec } = Q, P = SPOT; let m = 0;   // m: tiras que se ven, todas al principio
  for (let s = 0; s < Q.S; s++) {
    const w = WAVES.list[s], sd = P.sd, o0 = m * NC * NP; let ok = !!w && w.amp > 0.5 && w.pp > -9;
    if (ok) { const l = sd * Math.max(0, w.pp), x = P.dx * w.s + P.lx * (P.l0 + l), z = P.dz * w.s + P.lz * (P.l0 + l); ok = Math.hypot(x - R.x, z - R.z) < 185; }
    if (!ok) continue; m++;
    for (let c = 0; c < NC; c++) {
      const l = Math.max(0, w.pp + (c < NC * 0.36 ? 5 + 33 * (1 - c / (NC * 0.36)) ** 1.25 : 5 - 88.5 * ((c - NC * 0.36) / (NC * 0.64 - 1)) ** 1.6)), e = l - w.pp, S = swShape(w.amp, w.pp, P.w, l), A = w.amp * S.hh, L = P.l0 + sd * l, bx = P.dx * w.s + P.lx * L, bz = P.dz * w.s + P.lz * L;
      const near = smooth(0, 1, (189 - Math.max(Math.abs(bx - U.uNear.value.x), Math.abs(bz - U.uNear.value.y))) / 29), dk = smooth(0.1, 1.3, -groundH(bx, bz)) * near, y0 = chopH(bx, bz, t) * near + 0.03, thr = (1 - smooth(-2, 15, e)) ** 1.35, fm = 1 - smooth(-17, -3, e), rough = 1 - smooth(-15, -4, e);
      const cerca = Math.abs(bx - camera.position.x) + Math.abs(bz - camera.position.z) < 110; tubeSection(A, S.wf, P.w, e, S.k / S.hh, NI, Q.NO, sec); let run = 0;
      const fe = (1 - smooth(32.5, 37.5, e)) * smooth(-83, -62, e);
      for (let j = 0; j < NP; j++) {
        const i = o0 + c * NP + j, d = sec[j * 2], y = sec[j * 2 + 1], wob = j > NI - 5 && j < NP - 3 ? thr * 0.09 * A * Math.sin(L * 1.7 + t * 5) * Math.sin(L * 0.63 - t * 3) : 0; if (j) run += Math.hypot(d - sec[j * 2 - 2], y - sec[j * 2 - 1]);
        const lump = rough && cerca && j >= NI - 4 && j < NP - 1 ? rough * A * 0.5 * (vn(L * 0.55 + t * 0.5, j * 0.6 - t * 2.2) + 0.5 * vn(L * 1.3, j * 1.1 - t * 3.4) - 0.6) : 0;   // la espuma, a bultos que ruedan
        pos[i * 3] = bx + P.dx * (d + wob + lump); pos[i * 3 + 1] = y0 + (y + lump * 0.6) * dk; pos[i * 3 + 2] = bz + P.dz * (d + wob); uv[i * 2] = L; uv[i * 2 + 1] = run * 3;
        const h = clamp(y / Math.max(A, 0.3), 0, 1), back = clamp((j - NI - 3) / 4, 0, 1), lite = h * h * lerp(1, 0.42, back) * lerp(0.75, 1, 1 - smooth(8, 36, e)), tip = Math.max(0, 1 - Math.abs(j - NI + 0.5) / 3.2) * thr; col[i * 3] = lerp(0.008, 0.10, lite); col[i * 3 + 1] = lerp(0.105, 0.46, lite); col[i * 3 + 2] = lerp(0.11, 0.38, lite);
        fa[i] = fe * (j < NI ? 1 - smooth(1.7, 2.15, d / S.wf) : 1) * smooth(0.05, 0.4, dk) * (j === NP - 1 ? 0 : 1);   // se funde con el agua por los bordes
        fo[i] = clamp(Math.max(tip * 0.95, j >= NI - 3 ? fm * 1.9 - h * 0.9 : (1 - smooth(-30, -12, e)) * 0.9) * (dk > 0.1 ? 1 : 0), 0, 1);   // el blanco sube por la cortina poco a poco
      }
    }
    mistStrip(m - 1, w, sd, t);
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
        const hit = Math.random() < 0.6, e = hit ? -40 * Math.random() ** 1.5 : Math.random() * 5 - 2, L = P.l0 + sd * Math.max(0, w.pp + e), d = hit ? 0.65 * A + Math.random() * 0.8 : 0.15 * A, x = P.dx * (w.s + d) + P.lx * L, z = P.dz * (w.s + d) + P.lz * L;
        if (hit) emit(x, 0.15, z, P.dx * (P.c + Math.random() * 2) + (Math.random() - 0.5) * 2, 1.2 + Math.random() * 1.1 * A, P.dz * (P.c + Math.random() * 2) + (Math.random() - 0.5) * 2, 0.4 + Math.random() * 0.3, 0.7); else emit(x, A * 1.02, z, P.dx * P.c * 0.45, 0.8 + Math.random(), P.dz * P.c * 0.45, 0.3, 0.8);
      }
    }
  }
  Q.o.visible = MIST.o.visible = m > 0; if (!m) return; MIST.g.setDrawRange(0, m * 2 * (MIST.NC - 1) * (MIST.NR - 1) * 6); for (const k of ['position', 'aA', 'uv']) MIST.g.attributes[k].needsUpdate = true; Q.g.setDrawRange(0, m * (NC - 1) * (NP - 1) * 6); for (const k of ['position', 'normal', 'color', 'aFo', 'aFa', 'uv']) Q.g.attributes[k].needsUpdate = true;
}

// =====================================================================================
//  SURFEAR, con los mismos trucos y mandos que el otro juego de surf del autor: círculo = hacia dónde apunta la tabla · TRUCO: en la ola,
//  doble 180; en el aire, 1 toque 180 switch, 2 un 360, 3 backflip agarrado, 4 backflip 360, mantener = indy. Se salta subiendo rápido
// =====================================================================================
const surfEnd = () => { R.sw = null; R.hop = 0; R.spin = R.flip = 0; R.noW = 1.3; R.tiltR = R.tiltP = 0; };
function surfWipe(why) { surfEnd(); R.wipe = 2; R.surf = 0; R.surfOn = false; R.waveT = 0; R.v = 0.5; say('¡REVOLCÓN!<small>' + why + '</small>', 'fall', 2); sfxSplash(1.4); for (let i = 0; i < 40; i++) emit(R.x + (Math.random() - 0.5) * 2, R.y + 0.2, R.z + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 5, 1 + Math.random() * 3, (Math.random() - 0.5) * 5, 0.4, 0.9); }
function surfTrick(q, n, pts, spray = 0, up = 0.12) {
  if (q.cd > 0) return; q.cd = 0.4; q.n++; q.last = n; pts = Math.round(pts * q.mult); q.pts += pts; if (GAME.running) R.score += pts; if (pts > (REC.bestTrickPts || 0)) { REC.bestTrickPts = pts; REC.bestTrick = n; }
  say(n + '<small>+' + pts + (q.n > 1 ? ' · x' + q.mult.toFixed(2).replace('.', ',') : '') + '</small>', 'clean', 1.4); q.mult = Math.min(3, q.mult + up); if (spray) { sfxBurst(0.4, 3200, 600, 0.22); const P = SPOT; for (let i = 0; i < 34 * spray; i++) emit(R.x, R.y + 0.15, R.z, -P.dx * (1 + Math.random() * 4) + P.lx * q.D * (Math.random() * 5 - 1), 1.5 + Math.random() * 3.2, -P.dz * (1 + Math.random() * 4) + P.lz * q.D * (Math.random() * 5 - 1), 0.32, 0.8); }
}
// EL MANEJO, como en los juegos de surf de verdad: el mando señala hacia dónde quieres llevar la tabla sobre la pared y ella gira hacia allí.
// Al bajar coges velocidad y al subir la gastas; cerca de la rotura la ola empuja y lejos te quedas sin fuerza hasta que te alcanza.
// q.th: rumbo sobre la pared (0 = a lo largo, hacia la pared limpia · 90° = al labio · −90° = abajo · 180° = hacia la espuma) · q.V: velocidad
function surfStart(wu) {
  // con el pádel (pad) es la misma ola: gira más despacio, no vuela, y el botón clava el remo para girar cerrado
  const P = SPOT, pad = !surfB(); if (pad) R.padS = -P.sd; R.sw = { pad, pala: false, at: wu.w.at, D: P.sd, L: R.x * P.lx + R.z * P.lz - P.l0, d: Math.max(0.1, R.x * P.dx + R.z * P.dz - wu.w.s), V: 5.5, th: -0.5, om: 0, vl: 4, vd: 0, tt: 0, cd: 0.8, n: 0, pts: 0, fl: 0, mult: 1, taps: 0, win: 0, hold: 0, low: 0, re: 0, sw: 0, fs: null, key: '', lo: -9, back: 0, snap: 0, jp: true, foam: false, t: 0, tk: 0, last: '', rep: 0 }; R.surfOn = true; R.waveT = 0; R.surf = 1;
  say('¡OLA COGIDA!<small>' + (pad ? 'círculo: hacia dónde ir · REMO: girar cerrado' : 'señala con el círculo hacia dónde llevar la tabla') + '</small>', 'clean', 1.8);
}
// en el aire, con los trucos de trucos.js: se gira manteniendo el círculo y se suelta para plantarse; el botón es el agarre
function surfAire(q, dt, ix, iy, jump, { y, e, wall }) {
  const a = q.air;
  if (!a.tr) Object.assign(a, { tr: true, flip_: TRUCO.eje(), spin_: TRUCO.eje(), libre: false, gesto: null, bl: false, T: 0 });
  const g = TRUCO.gesto(a, ix, iy), cg = a.g > 0.7, V = TRUCO.VEL.surf;
  const b1 = TRUCO.gira(a.flip_, g.r, dt, TAU, V, cg), b2 = TRUCO.gira(a.spin_, g.s, dt, Math.PI, V, cg);
  if (b1 && a.flip_.limpio || b2 && a.spin_.limpio) TRUCO.brilla();
  if (!jump) a.bl = true; const grab = jump && a.bl;   // el botón que ya venía apretado de la ola no cuenta
  a.g = lerp(a.g, grab ? 1 : 0, clamp(dt * 12, 0, 1)); if (cg) a.gt += dt;
  a.t += dt; a.vy -= 8.2 * dt; a.y += a.vy * dt; a.max = Math.max(a.max, a.y - a.y0);
  const left = Math.max(0, (a.vy + Math.sqrt(Math.max(0, a.vy * a.vy + 16.4 * (a.y - y)))) / 8.2); a.T = Math.max(a.T, left); a.queda = left / a.T;
  if (a.vy >= 0 || a.y > y) { R.spin = a.spin_.a; R.flip = a.flip_.a; return; }
  const f = TRUCO.torcido(a.flip_, TAU), s = TRUCO.torcido(a.spin_, Math.PI), w = f.e > s.e ? f : s; q.air = null; R.spin = R.flip = 0; q.taps = 0;
  if (w.e > 1.1) { surfWipe(w.pasado ? 'te has pasado de vuelta: suelta antes' : 'te faltaba vuelta: aguanta un poco más o sube más rápido'); return; }
  const feo = w.e > 0.4 || cg, nf = Math.abs(f.n), n = Math.floor(Math.abs(s.n) / 2), sw = Math.abs(s.n) % 2 === 1, gr = a.gt > 0.2, N = [];
  if (gr) N.push(a.gt > 0.8 ? 'INDY LARGO' : 'INDY'); if (s.n) N.push(Math.abs(s.n) * 180 + (sw ? ' SWITCH' : ''));
  if (nf) N.push((nf > 1 ? 'DOBLE ' : '') + (f.n > 0 ? 'BACKFLIP' : 'FRONTFLIP')); if (!N.length) N.push('AÉREO');
  if (sw) q.sw = q.sw0 = 1.3; sfxSplash(0.35); q.th = -0.5; q.om = 0; q.d = Math.max(q.d, 0.35 * wall); q.V = clamp(q.V * (feo ? 0.6 : 0.85), feo ? 4 : 6, 9); q.cd = 0;
  const key = N.join(' + '); if (feo) q.mult = 1;
  let pts = (120 + a.max * 80 + n * 450 + (sw ? 350 : 0) + nf * 800 + (gr ? 150 + a.gt * 300 : 0) + (a.flip_.limpias + a.spin_.limpias) * 100) * (1 + 0.3 * (N.length - 1));
  pts *= (key !== q.key ? 1.2 : 1) * (feo ? 0.5 : 1); q.key = key; if (e < 9) pts += 100;   // variar y combinar da más; caer junto al tubo, también
  surfTrick(q, key + (feo ? ' (FEO)' : ''), pts, 0, feo ? 0 : 0.1 + 0.08 * n + 0.15 * nf + (gr ? 0.05 : 0));
}
function surfRide(dt, ix, iy, jump) {
  const q = R.sw, P = SPOT, w = WAVES.list.find(v => v.at === q.at); if (!w || !q.air && (w.amp < 0.55 || groundH(R.x, R.z) > -0.55)) { const n = q.t; surfEnd(); if (n > 8) say('FIN DE LA OLA<small>' + n.toFixed(0) + ' segundos · ' + q.n + ' trucos · ' + q.pts + ' puntos</small>', 'clean', 2.6); return; }
  let press = jump && !q.jp && !q.pad; q.pala = q.pad && jump; q.jp = jump; q.hold = jump ? q.hold + dt : 0; q.t += dt; q.cd = Math.max(0, q.cd - dt); R.waveT += dt; R.surf = 1; R.padK = lerp(R.padK || 0, 0, clamp(dt * 6, 0, 1)); R.power = clamp(q.V / 10, 0.1, 1);
  const u = ix * q.D, al = q.D * q.L, e = al - w.pp, S = swShape(w.amp, w.pp, P.w, al), A = w.amp, big = A > 1.25, hand = Math.hypot(ix, iy) > 0.25;
  if (!q.foam && e < -24.5 && !q.air) { if (q.t > 1.2) { surfWipe('la ola te ha cerrado: corre un poco más'); return; } q.foam = true; say('EN LA ESPUMA<small>corre hacia la pared limpia</small>', 'info', 1.8); }   // cogida ya rota: recto con la espuma
  const tk = q.foam || !big || q.fl > 0 || q.fs || q.re || q.rb || Math.cos(q.th) < -0.2 ? 0 : (1 - smooth(1.2, 4.2, e)) * smooth(-25, -21, e); q.tk = lerp(q.tk, q.air ? 0 : tk, clamp(dt * 5, 0, 1));
  const inn = tk > 0.4, wall = S.wf * (1 + 0.3 * smooth(6, 20, e)), top = q.d < 0.42 * wall; q.snap = Math.max(0, q.snap - dt);
  const dn = iy < -0.45, s0 = Math.sin(q.th); q.sw = Math.max(0, q.sw - dt); if (q.sw0 && !q.sw && !q.air) { q.cd = 0; surfTrick(q, 'REVERT', 250, 0, 0.08); } q.sw0 = q.sw;
  // en la ola, TRUCO: doble 180. Gira en el sitio, va de punta hacia el tubo y vuelve a girar
  // (con los trucos de trucos.js, se va de espaldas mientras se mantiene: cuanto más, más puntos, pero pasarse es caerse)
  if (press && !q.air && !q.foam && !inn && !q.fl && !q.fs && !q.re && !q.rb) { q.fs = { ph: 1, t: 0, v: Math.max(q.V, 6), T: 0 }; press = false; }
  // subiendo cerca del labio y tirando abajo: lejos del tubo, floater; junto a él, re-entry (abajo y atrás) o snap (abajo)
  if (!q.air && !q.foam && !inn && !q.fl && !q.fs && !q.re && !q.rb && q.snap <= 0 && q.d < 0.55 * wall && s0 > 0.2 && dn && q.V > 2.6) {
    if (e > 7 && u > 0.55) { q.fl = 2; q.fr = false; } else if (u < -0.35) q.re = q.r0 = Math.max(0.3, q.th); else { q.snap = 0.5; q.r0 = q.th; ESURF.abanico(q, 1.5); }
  }
  // --- hacia dónde gira
  let tt = 0, stall = 0; if (q.foam) tt = u > 0.3 ? 0 : -1.1; else if (inn) { tt = 0; stall = u < -0.3 ? 1 : 0; }
  else if (q.fl > 0) tt = 0; else if (q.snap > 0) tt = -1.05;
  else if (!hand) tt = clamp((q.d / wall - 0.78) * 1.6, -0.5, 0.5);   // con el mando suelto, recta por media pared
  else if (u < -0.35 && iy < 0.5) { if (e < 11 && Math.abs(iy) < 0.4 && !(q.th < -1.2 || q.th > 1.9)) { tt = 0.12; stall = 1; } else tt = -2.75; }   // atrás: cerca de la rotura frena para el tubo; lejos, vuelve hacia ella
  else tt = clamp(Math.atan2(iy, Math.max(0.28, u)), -1.15, 1.3);
  if (q.th < -1.9 && u > -0.3) tt = 0.25;   // sueltas: el cutback se cierra y sigues la ola
  if (q.fs && !q.air) {
    const f = q.fs; f.t += dt; q.om = 0;
    if (f.ph === 1) { q.th = Math.min(q.th, 1.4) - 10.5 * dt; if (q.th <= -Math.PI) { q.th = Math.PI; f.ph = 2; f.t = 0; } } else if (f.ph === 2) {
      q.th = Math.PI; f.T = f.t;
      if (TRUCO.on && jump && f.t > 1.8) { surfWipe('demasiado rato de espaldas: suelta antes'); return; }
      if (TRUCO.on ? !jump && f.t > 0.12 || e < 6 : f.t > 0.9 || e < 6) { f.ph = 3; q.th = -Math.PI; }
    }
    else { q.th += 10.5 * dt; if (q.th >= 0) { q.th = 0; q.fs = null; q.back = 0; q.cd = 0; surfTrick(q, 'DOBLE 180' + (TRUCO.on && f.T > 1.2 ? ' LARGO' : ''), (TRUCO.on ? 250 + f.T * 350 : 450) + q.V * 30, 1, 0.15); } }
  } else if (q.re && !q.air) {   // re-entry: la tabla pivota por encima del labio hacia el tubo y baja
    q.re += 9 * dt; q.th = q.re > Math.PI ? q.re - TAU : q.re; q.om = 0; if (q.re > 3.95) { const g = Math.round((q.re - q.r0) * 57.3 / 5) * 5; q.re = 0; q.th = -0.75; q.V = Math.max(q.V, 7.5); q.back = 0; q.cd = 0; surfTrick(q, 'RE-ENTRY ' + g + '°', 80 + g * 2.2 + q.V * 7, 2, 0.15); }
  } else if (q.rb && !q.air) {   // el rebote: sube por la espuma, gira arriba y vuelve a bajar hacia la pared limpia
    q.rb -= 5.6 * dt; q.om = -5.6; q.th = q.rb < -Math.PI ? q.rb + TAU : q.rb; q.L += q.D * Math.max(0, 3 - e) * 2.5 * dt;
    if (q.rb < -6.75) { q.rb = 0; q.th = -0.47; q.om = -1; q.V = Math.max(q.V, 8.5); }
  } else if (!q.air) {   // el canto: el giro coge fuerza poco a poco; abajo es largo y arriba, cerrado
    const lim = (q.snap > 0 ? 7 : lerp(4.4, 2.9, smooth(0.25, 0.95, q.d / wall))) * (0.62 + 0.055 * q.V) * (q.pad ? q.pala ? 1.2 : 0.6 : 1);
    q.om = lerp(q.om, clamp((tt - q.th) * (q.snap > 0 || q.pala ? 6 : 4), -lim, lim), clamp(dt * (q.snap > 0 ? 12 : 7.5), 0, 1)); q.th += q.om * dt;
  }
  // --- la velocidad
  const s = Math.sin(q.th), c0 = Math.cos(q.th), push = q.foam ? 5 : lerp(7.8, 3.4, smooth(5, 26, e)) * (q.d > 1.35 * wall ? 0.85 : 1);
  let vT = push * (u > 0.5 ? 1.14 : 1); if (!hand && !inn) vT = SURF_VP + clamp((7.5 - e) * 0.45, -2.4, 2.4); if (inn) vT = stall ? 3.4 : u > 0.3 ? 9 : SURF_VP + clamp((-1.2 - e) * 0.8, -1.8, 1); else if (stall) vT = 1.6; if (q.foam) vT = u > 0.3 ? SURF_VP * 2.6 : 1.5; if (q.pala) vT *= 0.85;
  if (!q.air) { q.V += (vT - q.V) * clamp(dt * (stall ? 2.4 : 1.1), 0, 1) - s * (s > 0 ? 2.6 : 7.4) * dt * (inn || q.foam ? 0 : 1) + Math.abs(q.om) * (q.d > 0.7 * wall ? 0.9 : -0.5) * dt; q.V = clamp(q.V, 1.2, 12.5); if (q.fs) q.V = q.fs.v * (q.fs.ph === 2 ? 0.92 : 0.85); if (q.re || q.rb) q.V = Math.max(q.V, 5); if (q.fl) q.V = SURF_VP + 1.8; } q.vl = q.re || q.rb ? SURF_VP + 1.5 : q.V * c0 * (q.fs && q.fs.ph !== 2 ? 0.55 : 1); q.L += q.D * q.vl * dt;
  if (q.foam && e > 1.5) { q.foam = false; q.V = 7; say('¡YA ESTÁS EN LA PARED!', 'info', 1.2); }   // corriendo se adelanta a la rotura
  // --- arriba y abajo por la pared
  const d0 = q.d; if (!q.air) { if (inn) { ESURF.bombea(q, A, iy, dt); q.sal = 0.7; } else if (q.sal > 0) { q.sal -= dt; q.d += (0.8 * wall - q.d) * clamp(dt * 7, 0, 1); q.th = lerp(q.th, 0, clamp(dt * 6, 0, 1)); q.om = 0; } else if (q.foam) q.d += (S.wf * 0.8 - q.d) * clamp(dt * 2, 0, 1); else if (q.re) q.d = Math.min(q.d, 0.3 * wall); else if (q.rb) q.d = clamp(q.d - q.V * s * 0.6 * (wall / 3) * dt, 0.16 * wall, wall); else if (!q.fs) q.d -= q.V * s * 0.85 * (wall / 3) * dt; } q.d = clamp(q.d, inn || d0 < 0.04 ? -0.5 * A : 0.04, 1.7 * wall); if (q.air) q.d += (0.42 * wall - q.d) * clamp(dt * 1.6, 0, 1); q.vd = lerp(q.vd, (q.d - d0) / Math.max(dt, 1e-3), clamp(dt * 8, 0, 1));
  const free = q.foam ? 0 : q.fl > 0 || q.fs || q.re || q.rb ? 1 : 1 - smooth(0.05, 0.75, q.tk), pw = q.d / (1.7 * wall), [da, ya] = wallAt(A, S, P.w, pw), rim = 1 - smooth(0.04, 0.32, pw), pd = q.fl > 0 ? 0.15 * A : lerp(q.d, da + 0.42 * A * rim + 0.45, free);   // en lo alto, por fuera del labio
  q.ro = lerp(q.ro || 0, q.rb ? 1 : 0, clamp(dt * 6, 0, 1));   // en el rebote va por fuera del labio: que se te vea
  const sW = w.s + pd + q.ro * 0.6 * A; R.x = P.dx * sW + P.lx * (P.l0 + q.L); R.z = P.dz * sW + P.lz * (P.l0 + q.L); const y0 = surfaceH(R.x, R.z, GAME.t), dk = smooth(0.1, 1.3, -groundH(R.x, R.z)), Y = d => wallY(A, S, P.w, d) * dk + chopH(R.x, R.z, GAME.t), y = Math.max(y0, lerp(Y(q.d), (q.fl > 0 ? 1.08 * A * S.k : ya + 0.3 * rim) * dk + chopH(R.x, R.z, GAME.t), free));
  q.A = A; q.e = lerp(q.e === undefined ? e : q.e, e, clamp(dt * 4, 0, 1));
  // el tubo
  if (tk > 0.55 && !q.air) { q.tt += dt; if (q.tt > 0.3 && !q.inT) { q.inT = true; say('¡EN EL TUBO!<small>aguanta y sal hacia la pared limpia</small>', 'clean', 1.3); } }
  else if (q.inT && tk < 0.3) { q.inT = false; const s = q.tt; q.tt = 0; q.cd = 0; if (e > 0) surfTrick(q, s > 3 ? '¡TUBAZO!' : '¡TUBO!', 200 + s * 350); }
  // los giros
  let lift = false;
  if (q.fl > 0 && !q.air) {   // floater: la tabla se queda cruzada encima del labio; abajo otra vez, o a los 2 segundos, baja
    q.fl -= dt; q.d = 0.06 * wall; if (!dn) q.fr = true; if (Math.random() < dt * 50) emit(R.x, y + 0.1, R.z, (Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3, 0.3, 0.8);
    if (q.fl <= 0 || q.fr && dn && q.fl < 1.7) { const T = 2 - Math.max(0, q.fl); q.fl = 0; q.th = -0.6; q.cd = 0; q.d = 0.2 * wall; surfTrick(q, 'FLOATER', 250 + T * 250, 1.2); }
  }
  if (s < 0.15 || q.d > q.low * wall) q.low = q.d / wall;   // desde dónde empezaste a subir: cuanto más abajo, más alto saltas
  if (!q.air && !q.foam && !inn && !q.fl && !q.fs && !q.re && !q.rb) {
    if (q.snap > 0) q.sp = true; else if (q.sp) { q.sp = false; const g = Math.round((q.r0 - q.th) * 57.3 / 5) * 5; if (g > 55) surfTrick(q, 'SNAP ' + g + '°', 80 + g * 2.2 + q.V * 7, 1.4, 0.06); }
    if (q.d < 0.12 * wall && s > 0.1 && q.snap <= 0) { if (s > 0.35 && q.V > 3 && big && !q.pad) lift = true; else q.th = Math.min(q.th, 0.1); }   // al labio con velocidad: sales volando
    if (q.d > 1.6 * wall && s < 0) q.th = Math.cos(q.th) < 0 ? -Math.PI + 0.05 : Math.max(q.th, -0.12);
    if (Math.cos(q.th) < -0.3) { q.back += dt; if (e < 2.2) {   // llegas a la espuma de punta: rebote
      const cb = q.back > 0.35; q.rb = q.th > 0 ? q.th - TAU : Math.min(q.th, -0.1); q.back = 0; q.V = Math.max(q.V * 0.9, 9); ESURF.abanico(q, 2); q.cd = 0; sfxSplash(0.6); surfTrick(q, cb ? 'CUTBACK + REBOTE' : 'REBOTE EN LA ESPUMA', (cb ? 450 : 250) + q.V * 25, 2, 0.24); } }
    else if (Math.cos(q.th) > 0.3) { if (q.back > 0.25) surfTrick(q, 'CUTBACK', 200 + q.V * 25, 1); q.back = 0; }
    const hard = Math.abs(q.om) * q.V; if (hard > 16 && Math.random() < dt * 40) for (let i = 0; i < 4; i++) { const f = Math.random(); emit(R.x, y + 0.1, R.z, P.dx * q.om * (0.6 + f) + P.lx * q.D * c0 * q.V * 0.3, 1.2 + 2.4 * f, P.dz * q.om * (0.6 + f) + P.lz * q.D * c0 * q.V * 0.3, 0.26, 0.7); }   // el abanico de agua del canto
  }
  // SALTAR: subiendo rápido hasta el labio. La altura sale de lo abajo que empezaste a subir
  if (lift) {
    const vy = clamp(0.8 + q.V * s * 0.4 + clamp(q.low / 1.45, 0, 1) * 5, 3.6, 8); q.air = { y, vy, y0: y, t: 0, spin: 0, sT: 0, flip: 0, fT: 0, g: 0, gt: 0, sup: 0, max: 0, sx: Math.abs(ix) > 0.4, sy: Math.abs(iy) > 0.4 }; q.taps = 0;
    sfxThump(120, 0.3, 0.15); sfxBurst(0.3, 3000, 500, 0.16); for (let i = 0; i < 22; i++) emit(R.x, y + 0.1, R.z, (Math.random() - 0.5) * 3, 1 + Math.random() * 2.5, (Math.random() - 0.5) * 3, 0.3, 0.7);
    if (!surfRide.said) { surfRide.said = true; say(TRUCO.on ? 'MANTÉN EL CÍRCULO PARA GIRAR<small>suéltalo en lo verde · el botón es el agarre</small>'
      : 'TRUCO: 1 toque switch · 2 un 360<small>3 backflip agarrado · 4 backflip 360 · mantener = indy</small>', 'info', 2.4); }
  }
  if (q.air) {
    if (TRUCO.on && GAME.running) { surfAire(q, dt, ix, iy, jump, { y, e, wall }); if (!R.sw) return; }
    else {
    const a = q.air, yL = y, left = Math.max(0.22, (a.vy + Math.sqrt(Math.max(0, a.vy * a.vy + 16.4 * (a.y - yL)))) / 8.2 * 0.8), go = (v, T, r) => { v += clamp((T - v) * 10 * dt, -Math.max(r, (T - v) / left) * dt, Math.max(r, (T - v) / left) * dt); return Math.abs(T - v) < 0.02 ? T : v; };
    const trk = n => { if (n === 1) a.sT += Math.PI; else if (n === 2) a.sT += TAU; else { a.fT += TAU; a.sup = 0.9; if (n > 3) a.sT += TAU; } a.sT = Math.min(a.sT, 2 * TAU); a.fT = Math.min(a.fT, 2 * TAU); };
    if (press) { q.taps++; q.win = 0.24; } if (q.taps && (q.win -= dt) <= 0) { if (q.taps > 1 || !jump) trk(Math.min(4, q.taps)); q.taps = 0; }   // las pulsaciones seguidas eligen el truco
    if (Math.abs(ix) < 0.3) a.sx = false; else if (!a.sx && Math.abs(ix) > 0.6) { a.sx = true; if (left > 0.75) trk(2); } if (Math.abs(iy) < 0.3) a.sy = false; else if (!a.sy && iy < -0.6) { a.sy = true; if (left > 0.95) trk(3); }   // también con el círculo: a un lado 360, abajo backflip, arriba agarrar
    a.t += dt; a.vy -= 8.2 * dt; a.y += a.vy * dt; a.max = Math.max(a.max, a.y - a.y0); a.sup = Math.max(0, a.sup - dt); a.spin = go(a.spin, a.sT, 8); a.flip = go(a.flip, a.fT, 7);
    const grab = q.hold > 0.24 || a.sup > 0 || !a.sy && iy > 0.6; a.g = lerp(a.g, grab ? 1 : 0, clamp(dt * 12, 0, 1)); if (grab) a.gt += dt;
    if (a.vy < 0 && a.y <= y) {
      q.air = null; R.spin = R.flip = 0; q.taps = 0; if (a.sT - a.spin > 0.9) { surfWipe('no te ha dado tiempo a acabar el giro'); return; } if (a.fT - a.flip > 0.9) { surfWipe('no has cerrado el mortal'); return; }
      const n = Math.floor(a.sT / TAU + 0.05), f = Math.round(a.fT / TAU), sw = a.sT - n * TAU > 1, gr = a.gt > 0.2, N = []; if (gr) N.push(a.gt > 0.6 ? 'INDY LARGO' : 'INDY'); if (n || sw) N.push(n * 360 + (sw ? 180 : 0) + (sw ? ' SWITCH' : '')); if (f) N.push(f > 1 ? 'DOBLE BACKFLIP' : 'BACKFLIP'); if (!N.length) N.push('AÉREO');
      if (sw) q.sw = q.sw0 = 1.3; sfxSplash(0.35); q.th = -0.5; q.om = 0; q.d = Math.max(q.d, 0.35 * wall); q.V = clamp(q.V * 0.85, 6, 9); q.cd = 0; const key = N.join(' + ');
      let pts = (120 + a.max * 80 + n * 450 + (sw ? 350 : 0) + f * 800 + (gr ? 150 + a.gt * 300 : 0)) * (1 + 0.3 * (N.length - 1)) * (key !== q.key ? 1.2 : 1); q.key = key; if (e < 9) pts += 100;   // variar y combinar da más; caer junto al tubo, también
      surfTrick(q, key, pts, 0, 0.1 + 0.08 * n + 0.15 * f + (gr ? 0.05 : 0));
    } else { R.spin = a.spin; R.flip = a.flip; }
    }
  }
  if (!q.air) { R.flip = 0; R.spin = q.sw > 0 ? Math.PI * smooth(0, 0.35, q.sw) : 0; }   // en switch va con las quillas delante y al final vuelve de punta
  R.pv = lerp(R.pv === undefined ? 0 : R.pv, q.air ? 0.9 : 0, clamp(dt * 9, 0, 1)); R.y = q.air ? q.air.y : y; R.hop = R.y - y0; R.v = Math.hypot(q.vl, P.c + q.vd);
  // hacia dónde apunta la tabla y cómo se apoya en la pared
  const sV = q.fl > 0 ? -0.96 : Math.sin(q.th), cV = q.fl > 0 ? 0.27 : Math.cos(q.th), la = q.D * cV * 5, sh = q.foam ? 3 : lerp(1.1 - sV * 5.4, 0.3, tk), h = Math.atan2(la * P.lz + sh * P.dz, la * P.lx + sh * P.dx), dh = angDiff(R.h, h) * clamp(dt * (q.fs || q.re ? 22 : 12), 0, 1); R.h += dh; R.yr = lerp(R.yr, clamp(dh / Math.max(dt, 1e-3), -3, 3), clamp(dt * 8, 0, 1)); R.turn = R.yr;
  const hd = d => Math.max(swellH(R.x + P.dx * (d - q.d), R.z + P.dz * (d - q.d)), wallY(A, S, P.w, d)), [d1, y1] = wallAt(A, S, P.w, pw - 0.09), [d2, y2] = wallAt(A, S, P.w, pw + 0.09), gd = lerp(clamp((hd(q.d + 0.35) - hd(q.d - 0.35)) / 0.7, -1.1, 1.1), -Math.min(1.1, (y1 - y2) / Math.max(0.05, d2 - d1)), free), gx = gd * P.dx, gz = gd * P.dz, c = Math.cos(R.h), sn = Math.sin(R.h), k = clamp(dt * 7, 0, 1), on = q.air ? 0.15 : 1;
  R.tiltP = lerp(R.tiltP || 0, Math.atan(gx * c + gz * sn) * on + (q.air ? clamp(q.air.vy * 0.07, -0.35, 0.5) : 0), k); R.tiltR = lerp(R.tiltR || 0, -Math.atan(-gx * sn + gz * c) * on * 0.8, k);
  ESURF.sigue(q, dt, y, inn, wall);
  if (!q.air && Math.random() < dt * 12) emit(R.x - c * 0.8, y + 0.06, R.z - sn * 0.8, -P.dx * 1.2 + (Math.random() - 0.5), 0.8 + Math.random() * 1.4 * (1 + Math.abs(R.yr)), -P.dz * 1.2 + (Math.random() - 0.5), 0.22, 0.6);
}
// EL CUERPO Y EL AGUA: cuánto te tumbas, el bombeo dentro del tubo, la estela y los abanicos
const ESURF = {
  bombea(q, A, iy, dt) {   // en el tubo la tabla sube y baja por la pared; con el círculo arriba o abajo lo llevas tú
    q.pf = (q.pf || 0) + dt * 2.7; const f = (34 + 25 * Math.sin(q.pf) * (1 - 0.7 * Math.abs(iy)) + 30 * iy) * DEG, d = A * (0.1 - 0.55 * Math.sin(clamp(f, 0.05, 1.1)));
    const v = (d - q.d) * Math.min(1, dt * 3.4); q.d += v; q.V = clamp(q.V + Math.max(0, v) * 0.35, 1.2, 9.5);   // al bajar, empuja
    q.th = lerp(q.th, clamp(-v / Math.max(dt, 1e-3) * 0.42, -0.55, 0.55), clamp(dt * 8, 0, 1));
  },
  abanico(q, k) {   // el chorro que sale despedido del canto en un giro fuerte
    const P = SPOT, n = Math.round((IS_MOBILE ? 13 : 22) * k), c = Math.cos(R.h), s = Math.sin(R.h);
    for (let i = 0; i < n; i++) {
      const f = Math.random(), b = 0.3 + 0.7 * f;
      ESTELA.pon(R.x - c * 0.7, R.y + 0.1, R.z - s * 0.7, P.dx * (P.c * 0.7 - 2.2 * f) + P.lx * q.D * (1.2 + 3 * Math.random()), (2.2 + 3.6 * b) * (0.6 + 0.3 * k),
        P.dz * (P.c * 0.7 - 2.2 * f) + P.lz * q.D * (1.2 + 3 * Math.random()), 0.34 + 0.4 * f, 0.7 + 0.5 * f, 8, 0.75);
    }
  },
  sigue(q, dt, y, inn, wall) {
    const P = SPOT, yr = R.yr || 0; q.ln = lerp(q.ln || 0, q.air ? 0 : clamp(yr * (0.1 + 0.045 * q.V), -1, 1) * (inn ? 0.45 : 1) * (q.pad ? 0.6 : 1), clamp(dt * 9, 0, 1));
    q.cr = lerp(q.cr || 0, q.air ? 0 : inn ? 0.5 + 0.5 * Math.sin((q.pf || 0) + 2.2) : clamp(Math.abs(q.ln) * 1.15 * smooth(0.3, 0.9, q.d / wall) + 0.25 * Math.abs(q.ln), 0, 1), clamp(dt * 7, 0, 1));
    const c = Math.cos(R.h), s = Math.sin(R.h), x = R.x - c * 0.75, z = R.z - s * 0.75; if (q.air) { q.ex = undefined; return; }
    if (q.ex === undefined || q.eN !== q.at) { q.ex = x; q.ez = z; q.ey = y; q.eN = q.at; return; }
    q.ex += P.dx * P.c * dt; q.ez += P.dz * P.c * dt;   // el último punto también va con la ola
    const D = Math.hypot(x - q.ex, y - q.ey, z - q.ez), paso = IS_MOBILE ? 0.3 : 0.17, n = Math.min(6, Math.floor(D / paso)), f = clamp(Math.abs(q.ln) * 1.25 + 0.12, 0, 1) * clamp(q.V / 6, 0.3, 1.1);
    for (let i = 1; i <= n; i++) {   // un copo cada palmo: apretando el canto, estela gorda; recto, un hilo
      const u = i / n, r = () => (Math.random() - 0.5) * (0.5 + 1.1 * f), al = Math.sign(yr) * f * 1.5;
      ESTELA.pon(lerp(q.ex, x, u), lerp(q.ey, y, u) + 0.07, lerp(q.ez, z, u), P.dx * P.c + r() + s * al, 0.25 + 0.9 * f * Math.random(), P.dz * P.c + r() - c * al,
        0.16 + 0.5 * f + 0.16 * Math.random(), 0.65 + 0.75 * f, 0.9, 0.35 + 0.5 * f);
    }
    if (n) { q.ex = x; q.ey = y; q.ez = z; }
    const duro = Math.abs(q.ln) * q.V; if (duro > 5 && Math.random() < dt * 42) ESTELA.pon(x, y + 0.12, z, P.dx * P.c * 0.6 + s * Math.sign(yr) * 3.4, 1.4 + 2.6 * Math.random(), P.dz * P.c * 0.6 - c * Math.sign(yr) * 3.4, 0.3 + 0.3 * Math.random(), 0.8, 7, 0.7);
  },
};
const surfWord = () => { const q = R.sw; return !q ? '' : q.air ? 'AÉREO' : q.tk > 0.5 ? 'EN EL TUBO' : q.foam ? 'EN LA ESPUMA' : 'SURFEANDO'; };
