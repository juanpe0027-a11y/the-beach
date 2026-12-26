'use strict';
// LOS GRÁFICOS NUEVOS. Se cargan después de todo lo demás y cambian el juego en marcha, sin tocar sus archivos.
// MAQ.pon(n) los enciende o los apaga (con ?revisa en la dirección, también la tecla F8):
// Las demás piezas (coches.js, plantas.js) se enganchan con MAQ.al(función).
//   0 = como está · 1 = arena, setos, hojas y sombras de contacto, con la misma luz · 2 = lo mismo con luz de tarde
const MAQ = (() => {
  const uSi = { value: 0 }, uMov = { value: 0 }, est = { n: 0, ao: !IS_MOBILE }, info = {}, avisa = [];

  // ---- 1. LA ARENA: grano, conchas, ondas y pisadas con su relieve, encima de la foto aérea
  const N = 1024, alt = new Float32Array(N * N), tono = new Float32Array(N * N), az = (() => { let s = 7; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
  const ruido = (cel, k) => {   // ruido suave que se repite sin costura
    const g = Float32Array.from({ length: cel * cel }, az), e = cel / N, sm = t => t * t * (3 - 2 * t);
    for (let y = 0; y < N; y++) { const v = y * e, j = v | 0, fy = sm(v - j), j1 = (j + 1) % cel; for (let x = 0; x < N; x++) { const u = x * e, i = u | 0, fx = sm(u - i), i1 = (i + 1) % cel; alt[y * N + x] += k * ((g[j * cel + i] * (1 - fx) + g[j * cel + i1] * fx) * (1 - fy) + (g[j1 * cel + i] * (1 - fx) + g[j1 * cel + i1] * fx) * fy - 0.5); } }
  };
  ruido(6, 2.6); ruido(14, 1.5); ruido(40, 0.7); ruido(120, 0.3); ruido(512, 0.22);
  const hoyo = (cx, cy, a, L, W, h) => { const c = Math.cos(a), s = Math.sin(a), R = Math.ceil(L * 1.8); for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const u = (x * c + y * s) / L, v = (-x * s + y * c) / W, d = Math.hypot(u, v); if (d > 1.7) continue; alt[((cy + y + N) % N) * N + (cx + x + N) % N] += d < 1 ? -h * (1 - d * d) : h * 0.35 * Math.sin((d - 1) / 0.7 * Math.PI); } };
  for (let i = 0; i < 34; i++) hoyo(az() * N | 0, az() * N | 0, az() * 6.3, 34 + az() * 16, 15 + az() * 6, 1.1 + az() * 0.9);
  for (let i = 0; i < N * N; i++) tono[i] = (az() - 0.5) * 0.3;
  for (let i = 0; i < 520; i++) { const x = az() * N | 0, y = az() * N | 0, r = 1 + az() * 2.4, t = az() < 0.6 ? 0.42 : -0.4; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (Math.hypot(a, b * 1.5) < r) { const k = ((y + b + N) % N) * N + (x + a + N) % N; tono[k] = t; alt[k] += 0.3; } }
  const px = new Uint8Array(N * N * 4), H = (x, y) => alt[((y + N) % N) * N + (x + N) % N];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = (H(x + 1, y) - H(x - 1, y)) * 3.2, dy = (H(x, y + 1) - H(x, y - 1)) * 3.2, l = Math.hypot(dx, dy, 1), k = (y * N + x) * 4; px[k] = (-dx / l * 0.5 + 0.5) * 255; px[k + 1] = (-dy / l * 0.5 + 0.5) * 255; px[k + 2] = clamp(0.5 + H(x, y) * 0.16, 0, 1) * 255; px[k + 3] = clamp(0.5 + tono[y * N + x], 0, 1) * 255; }
  const tx = (d, w, h, rep) => { const t = new T.DataTexture(d, w, h, T.RGBAFormat); t.magFilter = T.LinearFilter; t.minFilter = rep ? T.LinearMipmapLinearFilter : T.LinearFilter; t.generateMipmaps = !!rep; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; } t.needsUpdate = true; return t; };
  const tArena = { value: tx(px, N, N, true) };
  const MW = (TERR.x1 - TERR.x0) / 2, MH = (TERR.z1 - TERR.z0) / 2, mk = new Uint8Array(MW * MH * 4);   // dónde hay arena, cada 2 m
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) mk[(j * MW + i) * 4] = groundC(TERR.x0 + i * 2 + 1, TERR.z0 + j * 2 + 1) === G_.SAND ? 255 : 0;
  const tDonde = { value: tx(mk, MW, MH) }, caja = { value: new T.Vector4(TERR.x0, TERR.z0, TERR.x1 - TERR.x0, TERR.z1 - TERR.z0) };
  const suelos = new Set(); world.traverse(o => { if (o.isMesh && TILES.includes(o.material.map) && !o.material.userData.muelle) suelos.add(o.material); });
  for (const m of suelos) {
    const antes = m.onBeforeCompile;
    m.onBeforeCompile = sh => {
      antes(sh); Object.assign(sh.uniforms, { uSi, uMov, tArena, tDonde, uCaja: caja });
      sh.fragmentShader = sh.fragmentShader.replace('varying vec3 vG;', 'varying vec3 vG; uniform float uSi, uMov; uniform sampler2D tArena, tDonde; uniform vec4 uCaja; vec2 mqN; float mqK;')
        .replace('#include <roughnessmap_fragment>', `
          { float d = length(vG - cameraPosition); vec2 p = vG.xz;
            mqK = uSi * smoothstep(0.35, 0.8, texture2D(tDonde, (p - uCaja.xy) / uCaja.zw).r) * (1.0 - gWet);
            vec4 a = texture2D(tArena, p / 2.6, uMov * 1.2), b = texture2D(tArena, mat2(0.80, 0.60, -0.60, 0.80) * p / 9.7 + 0.37, uMov * 1.2);
            float c1 = (1.0 - smoothstep(9.0, 55.0, d)) * (1.0 - 0.6 * uMov), c3 = 1.0 - 0.55 * uMov, c2 = 1.0 - smoothstep(40.0, 220.0, d);
            vec3 suave = texture2D(map, vMapUv, 3.0).rgb;   // cerca, el color de la foto sin sus manchas borrosas
            vec3 col = mix(diffuseColor.rgb, suave * vec3(0.93, 0.89, 0.83), 0.8 * c2);
            col *= 1.0 + c1 * ((a.a - 0.5) * 1.1 + (a.b - 0.5) * 0.55) + c2 * c3 * (b.b - 0.5) * 0.45;
            diffuseColor.rgb = mix(diffuseColor.rgb, col, mqK);
            vec2 nb = b.xy * 2.0 - 1.0; mqN = (a.xy * 2.0 - 1.0) * c1 * 0.95 + vec2(0.80 * nb.x + 0.60 * nb.y, -0.60 * nb.x + 0.80 * nb.y) * c2 * c3 * 0.7; }
          #include <roughnessmap_fragment>`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          normal = normalize(normal + (viewMatrix * vec4(mqN.x, 0.0, mqN.y, 0.0)).xyz * mqK);`);
    };
    m.needsUpdate = true;
  }

  // ---- 2. LAS PLANTAS: los setos de bolas pasan a ser de hojas, y las copas llevan hojas más finas y con volumen
  const hojas = canvasTex(512, 512, (c, w) => {
    c.clearRect(0, 0, w, w);
    for (let i = 0; i < 2600; i++) { const a = az() * TAU, r = Math.sqrt(az()) * 236, x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r, l = 7 + az() * 11, g = 62 + i / 2600 * 118 + az() * 36; c.save(); c.translate(x, y); c.rotate(az() * TAU); c.fillStyle = `rgb(${g * 0.72 | 0},${g * 0.93 | 0},${g * 0.42 | 0})`; c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(0, -l * 0.55, l, 0); c.quadraticCurveTo(0, l * 0.55, -l, 0); c.fill(); c.restore(); }
  });
  const copas = new Set(), bolas = []; scene.traverse(o => { if (!o.isInstancedMesh) return; if (o.material.alphaTest === 0.42 && o.material.map) copas.add(o.material); if (o.geometry.type === 'IcosahedronGeometry' && o.material.color.getHex() === 0x5d7a38) bolas.push(o); });
  const viejas = new Map([...copas].map(m => [m, m.map])), setos = [];
  for (const b of bolas) {
    const G = new Geo(), n = V3(), X = V3(), Y = V3(), v = V3();
    for (let k = 0; k < 26; k++) { const y = 1 - 1.5 * (k + 0.5) / 26, r = Math.sqrt(Math.max(0, 1 - y * y)), a = k * 2.4; n.set(Math.cos(a) * r, y, Math.sin(a) * r); X.crossVectors(Math.abs(n.y) > 0.9 ? V3(1, 0, 0) : UP, n).normalize(); Y.crossVectors(n, X); const i = G.p.length / 3; for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.copy(n).multiplyScalar(0.62).addScaledVector(X, p * 0.42).addScaledVector(Y, q * 0.42); const l = v.length(); G.v(v.x, v.y, v.z, v.x / l, Math.max(0.2, v.y / l + 0.25), v.z / l, (p + 1) / 2, (q + 1) / 2, 0.45 + 0.55 * clamp(v.y * 0.6 + 0.5, 0, 1)); } G.quad(i, i + 1, i + 2, i + 3); }
    const s = new T.InstancedMesh(G.build(), MAT(0xffffff, 0.85, 0, { map: hojas, alphaTest: 0.4, side: T.DoubleSide, vertexColors: true }), b.count); s.instanceMatrix = b.instanceMatrix; s.instanceColor = b.instanceColor; s.castShadow = s.receiveShadow = true; s.visible = false; b.parent.add(s); setos.push(s);
  }

  // ---- 3. LA LUZ DE TARDE (el sol real de Sagunto se pone por tierra: aquí se elige bajo y de lado, solo para ver el efecto)
  const de = { dir: SUN_DIR.clone(), sc: sun.color.clone(), si: sun.intensity, hz: HORIZON.clone(), fn: scene.fog.near, ff: scene.fog.far, he: hemi.intensity, ex: renderer.toneMappingExposure, env: scene.environment, cielo: skyMat.fragmentShader };
  const tarde = s => s.replace('vec3(0.045, 0.16, 0.42), hor = vec3(0.55, 0.68, 0.80)', 'vec3(0.075, 0.19, 0.42), hor = vec3(0.86, 0.66, 0.47)').replace('pow(sd, 6.0) * 0.28', 'pow(sd, 5.0) * 0.55');
  let envT = null; const envTarde = () => { if (envT) return envT; const m = new T.ShaderMaterial({ uniforms: skyMat.uniforms, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: tarde(SKY_GLSL) + 'varying vec3 vD; void main(){ gl_FragColor = vec4(skyColor(normalize(vD)), 1.0); }', side: T.BackSide }), s = new T.Scene(), p = new T.PMREMGenerator(renderer); s.add(new T.Mesh(new T.SphereGeometry(100, 32, 16), m)); return envT = p.fromScene(s, 0, 0.1, 500).texture; };

  // ---- 4. SOMBRAS DE CONTACTO: oscurece rincones y bajos de los objetos, a partir de la profundidad de la imagen
  const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, depthTexture: new T.DepthTexture(4, 4) }), rAO = new T.WebGLRenderTarget(4, 4, { minFilter: T.LinearFilter });
  const plano = new T.PlaneGeometry(2, 2), oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), vs = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const lee = 'uniform sampler2D tD; uniform float n, f; float z(vec2 p){ float d = texture2D(tD, p).r; return n * f / (f - d * (f - n)); }';
  const mAO = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { tD: { value: rt.depthTexture }, n: { value: 1 }, f: { value: 1 }, pr: { value: new T.Vector2() }, px: { value: new T.Vector2() } }, vertexShader: vs, fragmentShader: `varying vec2 u; ${lee} uniform vec2 pr, px;
    vec3 P(vec2 p){ float d = z(p); return vec3((p * 2.0 - 1.0) * pr * d, -d); }
    void main(){ vec3 p = P(u); if (-p.z > 90.0) { gl_FragColor = vec4(1.0); return; }
      vec3 a = P(u + vec2(px.x, 0.0)) - p, b = p - P(u - vec2(px.x, 0.0)), c = P(u + vec2(0.0, px.y)) - p, d = p - P(u - vec2(0.0, px.y));
      vec3 N = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d));
      float r = 0.75, g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831, o = 0.0;
      for (int i = 0; i < 14; i++) { float t = (float(i) + 0.5) / 14.0, k = g + float(i) * 2.39996; vec2 q = u + vec2(cos(k), sin(k)) * sqrt(t) * r / (pr * -p.z * 2.0); vec3 v = P(q) - p; float l = length(v); o += max(0.0, dot(v, N) / max(l, 1e-3) - 0.12) * smoothstep(r * 1.6, r * 0.4, l); }
      gl_FragColor = vec4(vec3(mix(1.0, clamp(1.0 - o / 14.0 * 2.3, 0.0, 1.0), 1.0 - smoothstep(45.0, 90.0, -p.z))), 1.0); }` });
  const mFin = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tC: { value: rt.texture }, tA: { value: rAO.texture }, tD: { value: rt.depthTexture }, n: mAO.uniforms.n, f: mAO.uniforms.f, px: mAO.uniforms.px }, vertexShader: vs, fragmentShader: `varying vec2 u; ${lee} uniform sampler2D tC, tA; uniform vec2 px;
    void main(){ float d = z(u), s = 0.0, w = 0.0; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 q = u + vec2(float(x), float(y)) * px * 1.5; float k = exp(-abs(z(q) - d) * 6.0 / max(1.0, d * 0.1)); s += texture2D(tA, q).r * k; w += k; }
      gl_FragColor = vec4(texture2D(tC, u).rgb * (s / max(w, 1e-3)), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const eA = new T.Scene(), eF = new T.Scene(), qA = new T.Mesh(plano, mAO), qF = new T.Mesh(plano, mFin); qA.frustumCulled = qF.frustumCulled = false; eA.add(qA); eF.add(qF);
  const pinta = renderer.render.bind(renderer), tam = new T.Vector2(); let dentro = false; const cuenta = { calls: 0, triangles: 0 };
  renderer.render = (s, c) => {
    if (dentro || !est.n || !est.ao || s !== scene || c !== camera || renderer.getRenderTarget()) return pinta(s, c);
    dentro = true; renderer.getDrawingBufferSize(tam); if (rt.width !== tam.x || rt.height !== tam.y) { rt.setSize(tam.x, tam.y); rAO.setSize(tam.x >> 1, tam.y >> 1); }
    mAO.uniforms.n.value = c.near; mAO.uniforms.f.value = c.far; const th = Math.tan(c.fov * Math.PI / 360) / c.zoom; mAO.uniforms.pr.value.set(th * c.aspect, th); mAO.uniforms.px.value.set(1 / tam.x, 1 / tam.y);
    try { renderer.setRenderTarget(rt); pinta(s, c); cuenta.calls = renderer.info.render.calls; cuenta.triangles = renderer.info.render.triangles; renderer.setRenderTarget(rAO); pinta(eA, oc); } finally { renderer.setRenderTarget(null); dentro = false; }
    pinta(eF, oc);
  };
  // los materiales se preparan para la imagen intermedia en la que se van a dibujar: si no, se preparaban dos veces y la segunda, con parón
  const compila = renderer.compile; let listas = false; renderer.compile = function (s, c, t) {
    if (!est.n || !est.ao || (t || s) !== scene || renderer.getRenderTarget()) return compila.call(this, s, c, t);
    try {
      if (!listas) { listas = true; renderer.setRenderTarget(rAO); compila.call(this, eA, oc); renderer.setRenderTarget(null); compila.call(this, eF, oc); }
      renderer.setRenderTarget(rt); return compila.call(this, s, c, t);
    } finally { renderer.setRenderTarget(null); }
  };

  function pon(n) {
    est.n = n; const si = n > 0, t = n > 1; uSi.value = si ? 1 : 0; bolas.forEach(b => b.visible = !si); setos.forEach(s => s.visible = si);
    for (const [m, v] of viejas) m.map = si ? hojas : v;
    SUN_DIR.copy(t ? V3(0.86, 0.36, -0.36).normalize() : de.dir); sun.color.copy(t ? new T.Color(0xffc48a) : de.sc); sun.intensity = t ? 3.7 : de.si; hemi.intensity = t ? 0.28 : de.he; renderer.toneMappingExposure = t ? 0.98 : de.ex;
    HORIZON.copy(t ? new T.Color(0xe6cdb2) : de.hz); scene.fog.color.copy(HORIZON); scene.fog.near = t ? 180 : de.fn; scene.fog.far = t ? 7000 : de.ff;
    skyMat.fragmentShader = t ? tarde(de.cielo) : de.cielo; skyMat.needsUpdate = true; scene.environment = t ? envTarde() : de.env;
    const M = si && !IS_MOBILE ? 4096 : IS_MOBILE ? (FLOJO > 1 ? 1024 : 2048) : 2048; if (sun.shadow.mapSize.x !== M) { sun.shadow.mapSize.set(M, M); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    for (const f of avisa) f(n);
  }
  // al volver de otra aplicación, el móvil puede haber borrado la gráfica: lo que se dibuja una sola vez (cielo y reflejos) hay que repetirlo
  const otra = [];
  function rehaz() {
    de.env = scene.userData.entorno();
    envT = null;
    for (const f of otra) f();
    pon(est.n);
  }
  addEventListener('keydown', e => { if (e.code === 'F8' && !e.repeat && /[?&]revisa/.test(location.search)) { pon((est.n + 1) % 3); say(['COMO ESTÁ', 'MAQUETA', 'MAQUETA CON LUZ DE TARDE'][est.n], 'info', 1.6); } });
  return { pon, est, uMov, cuenta, info, copas, al: f => avisa.push(f), rehaz, alRehacer: f => otra.push(f), suelos: suelos.size, setos: setos.length };
})();
