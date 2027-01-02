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
// la pared, el labio y el lomo. El dibujo viene de la prueba de surf: agua honda abajo, verde encendida donde es fina, encaje de espuma y cortina de chorros
const TUBE = (() => {
  const NC = IS_MOBILE ? 66 : 92, NI = IS_MOBILE ? 20 : 24, NO = 10, NP = NI + NO, S = 4, n = S * NC * NP, g = new T.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), fo = new Float32Array(n), fa = new Float32Array(n), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
  for (let s = 0; s < S; s++) for (let c = 0; c < NC - 1; c++) for (let j = 0; j < NP - 1; j++) { const a = (s * NC + c) * NP + j, b = a + NP; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  for (const [k, a, i] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['aFo', fo, 1], ['aFa', fa, 1], ['uv', uv, 2]]) { const q = new T.BufferAttribute(a, i); q.setUsage(T.DynamicDrawUsage); g.setAttribute(k, q); } g.setIndex(idx);
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0, envMapIntensity: 1, side: T.DoubleSide, transparent: true, alphaTest: 0.02, forceSinglePass: true });
  m.onBeforeCompile = sh => {
    sh.uniforms.tNoise = U.tNoise; sh.uniforms.uTime = U.uTime; sh.uniforms.tNrm = U.tNrm; sh.uniforms.tBed = U.tBed; sh.uniforms.tFoam = U.tFoam; sh.uniforms.uSol = { value: SUN_DIR };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aFo; attribute float aFa; varying vec3 vWp; varying float vFa; varying float vFo; varying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = position; vFo = aFo; vFa = aFa; vQ = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tNoise, tNrm, tBed, tFoam; uniform vec3 uSol; uniform float uTime; varying vec3 vWp; varying float vFa; varying float vFo; varying vec2 vQ; float qF; vec3 qL;\n' + AGUA_GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
        // vColor no es un color: altura de 0 a 1, cuánto pasa la luz y cercanía de la rotura. vQ: metros a lo largo y metros pared arriba, quietos en el agua
        float h = vColor.r, n3 = texture2D(tNoise, vQ * 0.26).r, c1 = texture2D(tNoise, vec2(vQ.x * 0.09, vQ.y * 0.05 - uTime * 0.05)).r;
        float c2 = texture2D(tNoise, vec2(vQ.x * 0.42, vQ.y * 0.075 - uTime * 0.16)).r, c3 = texture2D(tNoise, vec2(vQ.x * 1.3, vQ.y * 0.21 - uTime * 0.34)).r;
        float vetas = encaje(tFoam, tNoise, vQ * vec2(1.15, 0.55)) * (0.12 + 0.46 * vColor.b) * smoothstep(0.06, 0.45, h);
        float cerq = smoothstep(9.0, 2.5, length(vWp - cameraPosition)); if (cerq > 0.01) vetas = max(vetas, encaje(tFoam, tNoise, vQ * vec2(3.1, 1.7) + 7.0) * 0.36 * cerq * smoothstep(0.2, 0.55, h));
        float cae = smoothstep(0.36, 0.78, vFo + (c2 * 0.55 + c3 * 0.55 - 0.52) * 1.5) * step(0.02, vFo);   // la cortina: chorros finos que caen
        qF = clamp(max(vetas, cae) * (0.74 + 0.5 * n3), 0.0, 1.0);
        vec2 bu = (vWp.xz - vec2(-2562.0, -386.0)) / vec2(5124.0, 1028.0); float fondo = 3.0 - texture2D(tBed, bu).r * 10.2;
        float alto = smoothstep(0.04, 0.4, h), contra = 0.55 + 0.75 * pow(clamp(dot(normalize(vWp - cameraPosition), uSol) * 0.5 + 0.5, 0.0, 1.0), 2.0);
        vec3 agua = mix(vec3(0.006, 0.078, 0.100), vec3(0.022, 0.285, 0.255), clamp(vColor.g * 0.9, 0.0, 1.0)) * (0.84 + 0.32 * n3);
        vec3 blanco = vec3(0.84, 0.91, 0.94) * (0.66 + 0.42 * c2 + 0.14 * c3);
        diffuseColor.rgb = mix(mix(aguaC(fondo, 0.5), agua * 0.6, alto), blanco, qF); diffuseColor.a = vFa;
        qL = mix(agua * contra * alto * 0.85, blanco * vec3(0.17, 0.21, 0.23), qF);   // la luz que atraviesa la ola: más cuanto más fina`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.85, qF);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {   // el mismo rizo que el agua de alrededor, para que el lomo se funda con ella
          vec3 a = texture2D(tNrm, vWp.xz * 0.075 + uTime * vec2(0.020, 0.008)).xyz * 2.0 - 1.0, b = texture2D(tNrm, vWp.xz * 0.29 - uTime * vec2(0.025, 0.045)).xyz * 2.0 - 1.0, c = texture2D(tNrm, vWp.xz * 1.1 + uTime * vec2(0.06, -0.05)).xyz * 2.0 - 1.0;
          vec3 up = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz; float k = 0.12 + 0.36 * smoothstep(0.55, 0.95, abs(dot(normal, up)));
          {   // dentro del tubo la pared está de pie: el rizo va por ella, no por el suelo
            vec3 la = normalize(dFdx(vWp) * dFdy(vQ.y) - dFdy(vWp) * dFdx(vQ.y) + 1e-6), d1 = texture2D(tNrm, vQ * vec2(0.55, 0.3) + uTime * 0.02).xyz * 2.0 - 1.0, d2 = texture2D(tNrm, vQ * vec2(1.7, 1.0)).xyz * 2.0 - 1.0;
            vec3 lv = (viewMatrix * vec4(la, 0.0)).xyz, su = normalize(cross(normal, lv)); normal = normalize(normal + (lv * (d1.x * 0.5 + d2.x * 0.3) + su * (d1.y * 0.5 + d2.y * 0.3)) * 0.55 * smoothstep(0.15, 0.5, vColor.r));
          }
          normal = normalize(normal + (viewMatrix * vec4((a.x * 0.55 + b.x * 0.35 + c.x * 0.22) * k, 0.0, (a.y * 0.55 + b.y * 0.35 + c.y * 0.22) * k, 0.0)).xyz);
        }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += qL;');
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
        const lump = rough && cerca && j >= NI && j < NP - 1 ? rough * A * 0.5 * (vn(L * 0.38 + t * 0.4, j * 0.6 - t * 2.2) + 0.4 * vn(L * 0.8, j * 1.1 - t * 3.4) - 0.6) : 0;   // la espuma, a bultos que ruedan
        pos[i * 3] = bx + P.dx * (d + wob + lump); pos[i * 3 + 1] = y0 + (y + lump * 0.6) * dk; pos[i * 3 + 2] = bz + P.dz * (d + wob); uv[i * 2] = L; uv[i * 2 + 1] = w.s + sec[0] - run;
        const h = clamp(y / Math.max(A, 0.3), 0, 1), back = clamp((j - NI - 3) / 4, 0, 1), lite = h * h * lerp(1, 0.42, back) * lerp(0.75, 1, 1 - smooth(8, 36, e)) * (j < NI ? lerp(0.45, 1, smooth(-14, 4, e)) : 1), tip = Math.max(0, 1 - Math.abs(j - NI + 0.5) / 3.2) * thr; col[i * 3] = h; col[i * 3 + 1] = lite; col[i * 3 + 2] = 1 - smooth(-4, 34, e);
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
