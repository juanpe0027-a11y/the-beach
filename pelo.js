'use strict';
// =====================================================================================
//  EL PELO: capas finas de mechones que salen del cuero cabelludo (con su largo, color y peinado) en vez de la peluca lisa, y
//  la piel arreglada debajo: la línea del pelo en las sienes y el color de la raíz. Sirve para cualquier cuerpo con esta piel.
//  ponPelo(h, { c: color, top: largo arriba en cm, lad: a los lados, atras: peinado hacia atrás (+) o hacia delante (-), pie: lo tieso que va })
// =====================================================================================
const PELO_N = IS_MOBILE ? 11 : 16, PELO_G = new Map();
const PELO_GL = `
  float peH(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
  float peN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(peH(i), peH(i + vec2(1, 0)), f.x), mix(peH(i + vec2(0, 1)), peH(i + 1.0), f.x), f.y); }
  float peLin(vec2 p) { float a = abs(p.y - 527.0); return 767.0 + 84.0 * pow(smoothstep(42.0, 134.0, a), 1.5) + 11.0 * peN(p * 0.17) - 5.5 - p.x; }   // >0: por encima de la línea del pelo (frente, sienes y patillas)
  float peM(vec2 p, float l) { float a = abs(p.y - 527.0), t = 1.0 - smoothstep(0.03, 0.2, l); return mix(smoothstep(-3.0, 12.0, peLin(p)), t * (1.0 - smoothstep(mix(836.0, 868.0, smoothstep(180.0, 215.0, a)), mix(856.0, 925.0, smoothstep(180.0, 215.0, a)), p.x)), smoothstep(150.0, 172.0, a)); }
`;
function peloGeo(m) {
  const g0 = m.geometry; if (PELO_G.has(g0)) return PELO_G.get(g0); const P = g0.attributes.position, N = g0.attributes.normal, U = g0.attributes.uv, SI = g0.attributes.skinIndex, SW = g0.attributes.skinWeight, I = g0.index.array, map = new Map(), src = [], tri = [];
  const ok = i => { const x = U.getX(i) * 1024, y = U.getY(i) * 1024; const a = Math.abs(y - 527); return x > 640 && y > 170 && y < 890 && x < (a < 90 ? 815 : a < 185 ? 872 : 930); };
  for (let k = 0; k < I.length; k += 3) if (ok(I[k]) && ok(I[k + 1]) && ok(I[k + 2])) for (let j = 0; j < 3; j++) { const i = I[k + j]; if (!map.has(i)) { map.set(i, src.length); src.push(i); } tri.push(map.get(i)); }
  let y1 = -1e9; for (const i of src) y1 = Math.max(y1, P.getY(i)); const n = src.length, V = n * PELO_N, p = new Float32Array(V * 3), q = new Float32Array(V * 3), u = new Float32Array(V * 2), s = new Uint16Array(V * 4), w = new Float32Array(V * 4), c = new Float32Array(V * 2), ix = [];
  for (let k = 0; k < PELO_N; k++) { src.forEach((i, j) => { const o = k * n + j; p.set([P.getX(i), P.getY(i), P.getZ(i)], o * 3); q.set([N.getX(i), N.getY(i), N.getZ(i)], o * 3); u.set([U.getX(i), U.getY(i)], o * 2); s.set([SI.getX(i), SI.getY(i), SI.getZ(i), SI.getW(i)], o * 4); w.set([SW.getX(i), SW.getY(i), SW.getZ(i), SW.getW(i)], o * 4); c.set([(k + 0.3) / PELO_N, clamp(1 - (y1 - P.getY(i)) / 0.115, 0, 1)], o * 2); }); } const ord = []; for (const st of [Math.ceil(PELO_N / 3), 2, 1]) for (let k = st > 2 ? 1 : 0; k < PELO_N; k += st) if (!ord.includes(k)) ord.push(k); for (const k of ord) for (const t of tri) ix.push(k * n + t);   // primero unas pocas repartidas: las que quedan de lejos
  const cap = tri.length;
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(q, 3)); g.setAttribute('uv', new T.BufferAttribute(u, 2)); g.setAttribute('skinIndex', new T.BufferAttribute(s, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(w, 4)); g.setAttribute('aC', new T.BufferAttribute(c, 2)); g.setIndex(ix); g.userData.cap = cap; PELO_G.set(g0, g); return g;
}
function ponPelo(h, o) {
  let sk = null; h.sc.traverse(m => { if (!m.isMesh) return; if (m.material.name === 'piel' && m.geometry.attributes.position.count > 5000) sk = m; if (/short04|^mo[ñn]/.test(m.name)) m.visible = false; }); if (!sk) return;
  const C = { value: new T.Color(...o.c) }, K = { value: new T.Vector4(o.top ?? 2.4, o.lad ?? 0.8, o.atras ?? 0.5, o.pie ?? 0.5) }, base = sk.material, m1 = base.clone(), prev = base.onBeforeCompile, key = base.customProgramCacheKey();
  // ---- la piel: fuera el cuadrado oscuro de las sienes, y la raíz del color del pelo
  m1.name = 'piel'; const cara = /tCara/.test(String(prev)); m1.onBeforeCompile = s => { prev.call(base, s); s.uniforms.uPelC = C; s.fragmentShader = 'uniform vec3 uPelC;\n' + PELO_GL + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { vec2 p = vMapUv * 1024.0; float a = abs(p.y - 527.0); if (p.x > 640.0 && p.x < 935.0 && p.y > 170.0 && p.y < 890.0) {
      float l = dot(texture2D(map, vMapUv).rgb, vec3(0.3, 0.6, 0.1)), M = peM(p, l); vec2 q = vec2(806.0 + 8.0 * peN(p * 0.05), 527.0 + clamp((p.y - 527.0) / 16.0, -1.0, 1.0) * (22.0 + a * 0.16)) / 1024.0; vec3 pi = diffuse * texture2D(map, q, 3.0).rgb;
      ${cara ? `{ vec2 f = vec2(1.0 - (q.y * 700.0 - 262.0) / 200.0, (q.x * 700.0 - 480.0) / 220.0); pi = mix(pi, diffuse * texture2D(tCara, vec2(f.x, 1.0 - f.y), 3.0).rgb, kCara); }` : ''}
      pi *= 0.96 + 0.08 * peN(p * 0.8); float osc = 1.0 - smoothstep(0.35, 0.8, dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)) / max(0.001, dot(pi, vec3(0.3, 0.6, 0.1)))), z = 1.0 - smoothstep(150.0, 172.0, a);
      float fr = z * max(smoothstep(0.0, 13.0, a - mix(40.0, 64.0, smoothstep(826.0, 846.0, p.x))) * (1.0 - smoothstep(842.0, 862.0, p.x)), 1.0 - smoothstep(786.0, 812.0, p.x)); diffuseColor.rgb = mix(diffuseColor.rgb, pi, fr);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(pi, uPelC * 0.5, 0.35 + 0.6 * M), max(M, (1.0 - z) * osc * 0.55) * 0.94); } }`); }; m1.customProgramCacheKey = () => key + 'pelo'; h.sc.traverse(m => { if (m.isMesh && m.material === base) m.material = m1; });
  // ---- los mechones
  const mt = new T.MeshStandardMaterial({ map: base.map, roughness: 0.92, metalness: 0, side: T.DoubleSide }); mt.onBeforeCompile = s => {
    s.uniforms.uPelC = C; s.uniforms.uPelK = K; s.vertexShader = 'attribute vec2 aC; varying vec2 vPC; varying float vPL; uniform vec4 uPelK;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float L = mix(uPelK.y, uPelK.x, smoothstep(0.12, 0.72, aC.y)) * 0.0115; vec3 d = normalize(normal); vPC = aC; vPL = L; vec3 t = vec3(0.0, uPelK.w * 0.6, -uPelK.z); t -= d * dot(t, d); transformed += d * L * aC.x * (1.0 - 0.3 * aC.x * length(t)) + t * L * aC.x * aC.x * 0.9; }`);
    s.fragmentShader = 'uniform vec3 uPelC; uniform vec4 uPelK; varying vec2 vPC; varying float vPL;\n' + PELO_GL + s.fragmentShader.replace('#include <map_fragment>', `
      { vec2 p = vMapUv * 1024.0; float a = abs(p.y - 527.0), l = dot(texture2D(map, vMapUv).rgb, vec3(0.3, 0.6, 0.1)), M = peM(p, l);
        vec2 w = vec2(peN(p * 0.09), peN(p * 0.09 + 41.0)) - 0.5; vec2 q = (p + w * 7.0 * vPC.x) / 1.75; q.x += 0.5 * step(1.0, mod(q.y, 2.0)); vec2 id = floor(q), f = fract(q) - 0.5; float h1 = peH(id), h2 = peH(id + 17.3), me = peN(p * 0.13 + 7.0), fw = max(length(dFdx(q)), length(dFdy(q)));
        float alto = (0.45 + 0.35 * h1 + 0.3 * me) * smoothstep(0.0, 0.85, M), k = vPC.x / max(alto, 0.001), r = mix(0.78 * sqrt(max(0.0, 1.0 - k)), 1.0, smoothstep(0.45, 1.3, fw) * 0.85); f += (vec2(h1, h2) - 0.5) * 0.35;
        if (M < 0.06 || k > 1.0 || length(f) > r) discard;
        float br = mix(0.72 + 0.6 * h2, 1.0, smoothstep(0.6, 1.6, fw)) * (0.82 + 0.4 * me); diffuseColor.rgb = uPelC * br * mix(mix(0.34, 0.74, smoothstep(0.3, 1.0, fw)), 1.12, clamp(vPC.x * 1.15, 0.0, 1.0)); }`); }; mt.customProgramCacheKey = () => 'mechones';
  const p = new T.SkinnedMesh(peloGeo(sk), mt); p.name = 'mechones'; p.userData.color = C.value; if (sk.boundingSphere) p.boundingSphere = sk.boundingSphere.clone(); p.frustumCulled = !!p.boundingSphere; p.receiveShadow = true; p.castShadow = false; p.position.copy(sk.position); p.quaternion.copy(sk.quaternion); p.scale.copy(sk.scale); sk.parent.add(p); p.bind(sk.skeleton, sk.bindMatrix); p.onBeforeRender = peloLejos; return p;
}
const PLV = new T.Vector3();
const PELO_D = IS_MOBILE ? [4.9, 14] : [7, 22];   // desde dónde va con menos capas, y con una sola
function peloLejos(r, sc, cam, g) { const d = PLV.setFromMatrixPosition(this.skeleton.bones[0].matrixWorld).distanceTo(cam.position), c = g.userData.cap; g.setDrawRange(0, d > PELO_D[1] ? c * 3 : d > PELO_D[0] ? c * Math.ceil(PELO_N / 2) : c * PELO_N); }
