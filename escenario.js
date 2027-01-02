'use strict';
// =====================================================================================
//  ESCENARIO: cielo, luz, agua y piezas básicas. La tierra (playas, edificios, puertos) está en tierra.js,
//  hecha con el mapa real (mapa.js). Todo en metros, a escala 1:1: la costa corre a lo largo de X, el mar está
//  en -Z y la tierra en +Z. +X = sur (Pantalán), -X = norte (Puerto Siles, Canet, Almardà).
// =====================================================================================
const T = THREE;
T.ColorManagement.enabled = true;   // vendor.js lo apaga para el juego de surf; aquí trabajamos en lineal

const $ = id => document.getElementById(id);
// versión: si el móvil tiene guardado un index.html viejo (de otra versión que juego.js), se recarga sin caché
// (como mucho dos veces seguidas, para no entrar en bucle si la web aún no se ha actualizado)
const KITE_VER = '221';
(() => {
  const m = document.querySelector('meta[name="kite-ver"]');
  try {
    if (m && m.content === KITE_VER) { sessionStorage.removeItem('kite-reload'); return; }
    const n = +(sessionStorage.getItem('kite-reload') || 0);
    if (n < 2) { sessionStorage.setItem('kite-reload', n + 1); location.replace(location.pathname + '?v=' + Date.now()); }
  } catch (e) {}
})();
// y si se publica una versión nueva con el juego abierto (o el móvil enseña la página de ayer), se pone al día solo: en el menú, nunca a media partida
{
  let toca = false, ult = 0;
  const mira = async () => {
    if (document.hidden || !/^https/.test(location.protocol)) return;
    try {
      if (!toca && Date.now() - ult > 12e4) {
        ult = Date.now();
        const v = (await (await fetch(location.pathname + '?mira=' + ult, { cache: 'no-store' })).text()).match(/name="kite-ver" content="(\d+)"/);
        toca = !!v && +v[1] > +KITE_VER && sessionStorage.getItem('kite-nueva') !== v[1];
        if (toca) sessionStorage.setItem('kite-nueva', v[1]);
      }
      if (toca && !GAME.running && document.activeElement?.tagName !== 'INPUT') {
        const u = new URL(location.href);
        u.searchParams.set('v', Date.now());
        location.replace(u);
      }
    } catch (e) {}
  };
  setTimeout(mira, 1500);
  setInterval(mira, 5000);
}
const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;
const UP = V3(0, 1, 0);
let seed = 20261024;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed - 1) / 2147483646; };
const IS_MOBILE = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && innerWidth < 1100);
// FLOJO: móviles con poca memoria, donde el navegador cierra la página si se llena. 0 = no · 1 = iPhone, iPad o 4 GB · 2 = la última vez se cerró solo jugando
// Los dibujos van a la mitad y no se prepara lo que está lejos; con 2, además, menos resolución y sombras más sencillas
const FLOJO = (() => {
  if (!IS_MOBILE) return 0;
  const M = localStorage, dia = 864e5, base = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) || (navigator.deviceMemory || 8) <= 4 ? 1 : 0;
  try {
    if (Date.now() - (+M.getItem('kite-vivo') || 0) < 6e5) M.setItem('kite-flojo', Date.now());   // seguía «vivo»: no se cerró bien
    M.removeItem('kite-vivo');
    const fin = () => { try { M.removeItem('kite-vivo'); } catch (e) { /* sin memoria */ } };
    addEventListener('pagehide', fin);
    document.addEventListener('visibilitychange', () => { if (document.hidden) fin(); });
    setInterval(() => { if (!document.hidden && typeof GAME !== 'undefined' && GAME.running) M.setItem('kite-vivo', Date.now()); }, 4000);
    return Date.now() - (+M.getItem('kite-flojo') || 0) < 7 * dia ? 2 : base;
  } catch (e) {   // en privado no deja guardar
    return base;
  }
})();

// ---------------------------------------------------------------- render
const canvas = $('c');
const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, FLOJO > 1 ? 1 : IS_MOBILE ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;   // la «Soft» ya no existe en three.js: la cambiaba por esta en la primera imagen y había que repetir todos los materiales

const scene = new T.Scene();
const camera = new T.PerspectiveCamera(58, innerWidth / innerHeight, 0.25, 9500);
camera.position.set(0, 4, 10);

const SUN_DIR = V3(0.42, 0.52, -0.74).normalize();   // sol de media mañana sobre el mar
const HORIZON = new T.Color(0xc9dbe6);
scene.fog = new T.Fog(HORIZON, 400, 8200);

// ---------------------------------------------------------------- cielo (con nubes) y entorno para reflejos
const SKY_GLSL = /* glsl */`
  uniform vec3 uSun; uniform float uTime;
  float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<5;i++){ s+=a*vn(p); p*=2.03; a*=0.5; } return s; }
  vec3 skyColor(vec3 d){
    float y = d.y;
    vec3 zen = vec3(0.045, 0.16, 0.42), hor = vec3(0.55, 0.68, 0.80);
    vec3 col = mix(hor, zen, pow(clamp(y,0.0,1.0), 0.42));
    if (y < 0.0) col = mix(hor, vec3(0.30,0.40,0.48), clamp(-y*3.0,0.0,1.0));
    float sd = max(dot(d, uSun), 0.0);
    col += vec3(1.0,0.80,0.55) * pow(sd, 6.0) * 0.28;
    col += vec3(1.0,0.92,0.75) * pow(sd, 90.0) * 0.6;
    col += vec3(1.0,0.97,0.9) * smoothstep(0.9993, 0.9997, sd) * 40.0;
    if (y > 0.0) {
      vec2 uv = d.xz / (y + 0.09) * 0.9 + vec2(uTime*0.003, 0.0);
      float c = fbm(uv*1.6) * 0.65 + fbm(uv*5.0) * 0.35;
      c = smoothstep(0.52, 0.82, c) * smoothstep(0.0, 0.18, y);
      vec3 cc = mix(vec3(0.82,0.86,0.9), vec3(1.0,0.98,0.95), clamp(sd*1.3,0.0,1.0));
      col = mix(col, cc * (0.75 + 0.35*fbm(uv*3.0)), c * 0.85);
    }
    return col;
  }`;
const skyMat = new T.ShaderMaterial({
  uniforms: { uSun: { value: SUN_DIR }, uTime: { value: 0 } },
  vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
  fragmentShader: SKY_GLSL + `varying vec3 vD; void main(){ gl_FragColor = vec4(skyColor(normalize(vD)), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
  side: T.BackSide, depthWrite: false
});
const sky = new T.Mesh(new T.SphereGeometry(4000, 48, 24), skyMat);
sky.frustumCulled = false; sky.renderOrder = -1;
scene.add(sky);
{
  // entorno para los reflejos de metal, cristal y agua (sin tonemapping: valores lineales)
  const envMat = new T.ShaderMaterial({ uniforms: skyMat.uniforms, vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: SKY_GLSL + `varying vec3 vD; void main(){ gl_FragColor = vec4(skyColor(normalize(vD)), 1.0); }`, side: T.BackSide });
  const es = new T.Scene(); es.add(new T.Mesh(new T.SphereGeometry(100, 32, 16), envMat));
  const pm = new T.PMREMGenerator(renderer);
  scene.userData.entorno = () => pm.fromScene(es, 0, 0.1, 500).texture;   // se puede repetir: si el móvil apaga la gráfica, se pierde (memoria.js)
  scene.environment = scene.userData.entorno();
}

const hemi = new T.HemisphereLight(0xcfe6ff, 0x5b5145, 0.35); scene.add(hemi);
const sun = new T.DirectionalLight(0xfff2de, 3.2);
sun.castShadow = true;
sun.shadow.mapSize.set(IS_MOBILE ? 1024 : 2048, IS_MOBILE ? 1024 : 2048);
const SC = sun.shadow.camera; SC.left = -22; SC.right = 22; SC.top = 22; SC.bottom = -22; SC.near = 1; SC.far = 160;
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);

// ---------------------------------------------------------------- texturas procedurales
function canvasTex(w, h, draw, opt = {}) {
  const cv = document.createElement('canvas'), k = FLOJO && w * h > 140000 ? 0.5 : 1, c = (cv.width = Math.ceil(w * k), cv.height = Math.ceil(h * k), cv.getContext('2d'));
  if (k < 1) c.scale(k, k);   // en los móviles justos, a la mitad
  draw(c, w, h);
  const t = new T.CanvasTexture(cv);
  t.colorSpace = opt.data ? T.NoColorSpace : T.SRGBColorSpace;
  t.anisotropy = 8;
  if (opt.repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; }
  return t;
}
// grano de los suelos pintados: n motas blancas o negras, de lado l o entre l y l + v, con opacidad de 0 a «a», en un lienzo de W.
// Los colores se preparan una vez: hacer el texto de cada mota era más de un segundo de espera en el móvil antes de poder jugar
function motas(c, n, a, W = 512, l = 1, v = 3) {
  const TONOS = 24;
  for (let k = 0; k < TONOS * 2; k++) {
    c.fillStyle = `rgba(${k % 2 ? '255,255,255' : '0,0,0'},${(((k >> 1) + 0.5) / TONOS * a).toFixed(4)})`;
    for (let i = k; i < n; i += TONOS * 2) {
      const s = l + Math.random() * v;
      c.fillRect(Math.random() * W, Math.random() * W, s, s);
    }
  }
}
// ¿cae el punto dentro del contorno P = [[x, z]…]? Sin crear nada: al cargar se llama cientos de miles de veces
function enContorno(P, x, z) {
  let d = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const p = P[i], q = P[j], b = p[1], e = q[1];
    if ((b > z) !== (e > z) && x < (q[0] - p[0]) * (z - b) / (e - b) + p[0]) d = !d;
  }
  return d;
}
// ruido periódico (se repite sin costuras) para las ondas finas del agua
function makeNoiseTextures(N = 256) {
  const g = 32, grid = new Float32Array(g * g).map(() => rnd());
  const val = (x, y, f) => {
    const s = g / f; x *= s; y *= s;
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const P = (a, b) => grid[((b % g + g) % g) * g + ((a % g + g) % g)];
    return lerp(lerp(P(xi, yi), P(xi + 1, yi), u), lerp(P(xi, yi + 1), P(xi + 1, yi + 1), u), v);
  };
  const H = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let s = 0, a = 0.5, f = 4;
    for (let o = 0; o < 4; o++) { s += a * val(x / N * f, y / N * f, f); a *= 0.5; f *= 2; }
    H[y * N + x] = s;
  }
  const nrm = new Uint8Array(N * N * 4), noi = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const h = (i, j) => H[((j + N) % N) * N + ((i + N) % N)];
    const dx = (h(x + 1, y) - h(x - 1, y)) * 6, dy = (h(x, y + 1) - h(x, y - 1)) * 6;
    const l = Math.hypot(dx, dy, 1), k = (y * N + x) * 4;
    nrm[k] = (-dx / l * 0.5 + 0.5) * 255; nrm[k + 1] = (-dy / l * 0.5 + 0.5) * 255; nrm[k + 2] = (1 / l * 0.5 + 0.5) * 255; nrm[k + 3] = 255;
    const v = clamp(H[y * N + x] * 255, 0, 255); noi[k] = noi[k + 1] = noi[k + 2] = v; noi[k + 3] = 255;
  }
  const mk = d => { const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
  return { normal: mk(nrm), noise: mk(noi) };
}
const NOISE = makeNoiseTextures();

// ---------------------------------------------------------------- el relieve real (mapa.js): altura cada 4 m y tipo de suelo cada 2 m
const G_ = { SEA: 0, SAND: 1, ROCK: 2, QUAY: 3, TOWN: 4, SCRUB: 5, BUILD: 6, LAG: 7, BASIN: 8 };
const TERR = (() => {
  const D = MAPA_DATA, bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a; };
  const unrle = (s, n) => { const b = bytes(s), o = new Uint8Array(n); let k = 0, i = 0; while (i < b.length) { const v = b[i++]; let c = 0, sh = 0, q; do { q = b[i++]; c |= (q & 127) << sh; sh += 7; } while (q & 128); o.fill(v, k, k + c); k += c; } return o; };
  const NX = (D.x1 - D.x0) / 4 + 1, NZ = (D.z1 - D.z0) / 4 + 1, H = unrle(D.h, NX * NZ), CX = (D.x1 - D.x0) / 2, CZ = (D.z1 - D.z0) / 2, C = unrle(D.c, CX * CZ);
  for (let j = 0; j < NZ; j++) for (let i = 1; i < NX; i++) H[j * NX + i] = (H[j * NX + i] + H[j * NX + i - 1]) & 255;   // venía en diferencias
  const i16 = s => new Int16Array(bytes(s).buffer);
  for (const k of SILES.l) H[k] = 0;   // los muelles de Puerto Siles caen a plomo (siles.js)
  const px = new Uint8Array(NX * NZ * 4); for (let i = 0; i < NX * NZ; i++) { px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = H[i]; px[i * 4 + 3] = 255; }
  const tex = new T.DataTexture(px, NX, NZ, T.RGBAFormat); tex.minFilter = tex.magFilter = T.LinearFilter; tex.needsUpdate = true;
  return { ...D, NX, NZ, H, CX, CZ, C, B: i16(D.b), T: i16(D.t), tex };
})();
// el rectángulo que encierra un contorno: lo de fuera se descarta sin repasar todos sus lados
const cajaDe = P => { const c = [1e9, -1e9, 1e9, -1e9]; for (const [x, z] of P) { c[0] = Math.min(c[0], x); c[1] = Math.max(c[1], x); c[2] = Math.min(c[2], z); c[3] = Math.max(c[3], z); } return c; };
const enCaja = (c, x, z) => x >= c[0] && x <= c[1] && z >= c[2] && z <= c[3];
const FARC = TERR.f.map(cajaDe);
function inFar(x, z) {   // tierra de fuera del mapa detallado (Almardà al norte, los muelles del sur)
  if (z > 640 && z < 4096 && x > TERR.x0 && x < TERR.x1) return !((z - 634) < 0.3525 * (x - 1678.5) && (z - 838) < -2.622 * (x - 2268) && x > 1676);   // menos la dársena del puerto
  let r = false;
  for (let n = 0; n < FARC.length; n++) if (enCaja(FARC[n], x, z)) for (let P = TERR.f[n], i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) r = !r; }
  return r;
}
// ---- Puerto Siles al medio metro: 1 agua, 2 muelle, 3 pantalán, 4 barco amarrado (los barcos los apunta nautico.js)
const MAR = { x0: -748, z0: -266, W: 600, D: 480, H: 2.26, P: 0.78, g: null, pont: [] };
{
  const q = SILES.q, nx = -0.131, nz = -0.9914, dk = [-574, -63.8];   // el pantalán de la barca de wake: sale recto del muelle
  MAR.dock = [[dk[0] + nx * 17, dk[1] + nz * 17], dk]; MAR.n = [nx, nz];
  // [punta, arranque en el muelle, ancho]
  MAR.pont = [...TERR.p.map(P => [P[0], P[P.length - 1], 2.2]), [...MAR.dock, 2.4]];
  for (const x of [-642, -631, -610, -599, -588]) { const z = -218.5 - (x + 642) * 0.1385; MAR.pont.push([[x + 1.2, z + 9], [x, z - 0.6], 1.2]); }   // los dedos cortos del dique
  const g = MAR.g = new Uint8Array(MAR.W * MAR.D), inP = enContorno;
  const cq = cajaDe(q), cs = SILES.s.map(P => [P, cajaDe(P)]);
  for (let j = 0; j < MAR.D; j++) for (let i = 0; i < MAR.W; i++) {
    const x = MAR.x0 + (i + 0.5) / 2, z = MAR.z0 + (j + 0.5) / 2;
    g[j * MAR.W + i] = enCaja(cq, x, z) && inP(q, x, z) ? 1 : cs.some(([P, c]) => enCaja(c, x, z) && inP(P, x, z)) ? 2 : 0;
  }
  MAR.stamp = (x, z, ux, uz, L, w, k) => { for (let a = -L / 2; a <= L / 2; a += 0.25) for (let b = -w / 2; b <= w / 2; b += 0.25) { const i = Math.floor((x + ux * a - uz * b - MAR.x0) * 2), j = Math.floor((z + uz * a + ux * b - MAR.z0) * 2), m = j * MAR.W + i; if (i >= 0 && j >= 0 && i < MAR.W && j < MAR.D && g[m] === 1) g[m] = k; } };
  for (const p of MAR.pont) { const [a, b, w] = p, L = Math.hypot(b[0] - a[0], b[1] - a[1]); p.L = L; p.ux = (a[0] - b[0]) / L; p.uz = (a[1] - b[1]) / L; MAR.stamp((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, p.ux, p.uz, L, w, 3); }
}
// el bar de la esquina (bar.js): a = metros a lo largo de la fachada desde la esquina, d = metros hacia la carretera
const BARF = (() => { const O = [717.2, 287.2], E = [734.3, 293.3], L = Math.hypot(E[0] - O[0], E[1] - O[1]), t = [(E[0] - O[0]) / L, (E[1] - O[1]) / L], n = [t[1], -t[0]]; return { O, L, t, n, W: (a, d) => [O[0] + t[0] * a + n[0] * d, O[1] + t[1] * a + n[1] * d], inv: (x, z) => [(x - O[0]) * t[0] + (z - O[1]) * t[1], (x - O[0]) * n[0] + (z - O[1]) * n[1]] }; })();
// las cuatro plazas de las motos de agua: en la punta de un pantalán de barcos, por el lado que mira al de la barca de wake
MAR.sil4 = (() => { const P = MAR.pont[2], t = P[0], nx = -P.uz, nz = P.ux, s = nz > 0 ? 1 : -1, w = (i, a, d) => { const u = P.L - 3 - i * 2.5 + a, e = P[2] / 2 - 0.12 + d; return [P[1][0] + P.ux * u + nx * s * e, P[1][1] + P.uz * u + nz * s * e]; }; return { w, h: Math.atan2(nz * s, nx * s), p: [0, 1, 2, 3].map(i => w(i, 0, 2.35)), en: (x, z, len) => { const dx = x - P[1][0], dz = z - P[1][1], u = dx * P.ux + dz * P.uz, v = (dx * nx + dz * nz) * s; return v > 0 && v < 9 && u > P.L - 13.6; } }; })();
// el amarre de la barca de pesca (pesca.js): el hueco del costado del varadero que marcó en el mapa, con la popa al muelle
MAR.pes = (() => { const q = SILES.q, a = [q[9][0], q[9][1]], b = [q[10][0], q[10][1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, u = (-510.96 - a[0]) * ux + (-170.57 - a[1]) * uz, x = a[0] + ux * u - uz * 3.5, z = a[1] + uz * u + ux * 3.5; return { x, z, h: Math.atan2(-uz, ux), en: (px, pz) => Math.abs((px - x) * ux + (pz - z) * uz) < 3 && Math.abs((pz - z) * ux - (px - x) * uz) < 9 }; })();
// los dos amarres de las barcas de buceo (buceo.js): abarloadas al muelle de levante, junto a la pasarela del primer pantalán y de proa a él.
// W(s, d): s metros por el borde del muelle (hacia el sur), d metros hacia el agua. La 1 va pegada al muelle y la 0 al costado de la 1
MAR.buc = (() => {
  const a = SILES.q[10], e = SILES.q[11], L = Math.hypot(e[0] - a[0], e[1] - a[1]), t = [(e[0] - a[0]) / L, (e[1] - a[1]) / L], S0 = 81, P = MAR.pont[0];
  const W = (s, d) => [a[0] + t[0] * s - t[1] * d, a[1] + t[1] * s + t[0] * d], n = [P.uz, -P.ux], k = n[1] > 0 ? 1 : -1;
  const en = (x, z) => {   // el hueco para entrar, dar la vuelta y salir: sin otros barcos
    const dx = x - a[0], dz = z - a[1], s = dx * t[0] + dz * t[1], d = dz * t[0] - dx * t[1], u = (x - P[1][0]) * P.ux + (z - P[1][1]) * P.uz, v = ((x - P[1][0]) * n[0] + (z - P[1][1]) * n[1]) * k;
    return d > 0 && d < 14 && s > S0 - 14 && s < S0 + 17 || v > 0 && v < 13 && u > 5.5 && u < 19;
  };
  return { W, S0, t, d: [5.55, 2.53], b: [W(S0, 5.55), W(S0, 2.53)], h: Math.atan2(-t[0], -t[1]), en };
})();
// las plataformas flotantes de las motos de agua (plataformas.js): dos entre los dedos del dique y una junto al pantalán de la barca de wake.
// O, el arranque del dedo del que cuelgan; E, a lo ancho; D, hacia el agua. r: los trozos de cubos [e0, e1, a0, a1]; b: las plazas (centro de la moto, proa a tierra)
MAR.plat = [[TERR.p.length + 3, 0.6, 3.2, 4, 'g', 10.45], [TERR.p.length + 4, 0.6, 3.2, 3, 'g', 10.4], [TERR.p.length, 1.2, 6.2, 3, 'b', 0]].map(([i, e0, a0, n, k, fin]) => {
  const p = MAR.pont[i], D = [p.ux, p.uz], E = p.uz > 0 ? [p.uz, -p.ux] : [-p.uz, p.ux], O = p[1], W = (e, a) => [O[0] + E[0] * e + D[0] * a, O[1] + E[1] * e + D[1] * a], a1 = a0 + 1.5, a2 = a1 + 3.9, c0 = e0 + 1.5, u = c0 + 2.3 * n - 1.15 - 0.45, e1 = fin || u + 0.75, r = [[e0, e1, a0, a1]], h = Math.atan2(-D[1], -D[0]);
  for (let j = 0; j <= n; j++) { const c = c0 + 2.3 * j - 1.15; r.push([j ? c - 0.45 : e0, j < n ? c + 0.45 : e1, a1, a2]); }
  for (const [x0, x1, y0, y1] of r) MAR.stamp(...W((x0 + x1) / 2, (y0 + y1) / 2), E[0], E[1], x1 - x0, y1 - y0, 3);
  const b = Array.from({ length: n }, (_, j) => { const c = c0 + 2.3 * j, [x, z] = W(c, a2 - 1.95); return { x, z, h, pie: W(c, a1 - 0.65), out: W(c, a2 + 6) }; }), [cx, cz] = W((e0 + e1) / 2, (a0 + a2) / 2); return { O, E, D, r, b, k, cx, cz, e0, e1, a0, a2 };
});
// la rampa de botar barcas, al final del dique: baja del muelle al agua. Lo que queda por encima del agua cuenta como muelle
MAR.ra = (() => {
  const a = SILES.q[19], b = SILES.q[20], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-t[1], t[0]];
  const w = 5.8, s = 3.5, l = 9.6, o = [a[0] + t[0] * s, a[1] + t[1] * s], P = d => 2.26 - 0.24 * Math.max(0, d);   // n: hacia el agua
  MAR.stamp(o[0] + n[0] * l / 2, o[1] + n[1] * l / 2, n[0], n[1], l, w, 2);
  return { o, n, t, w, l, y: P };
})();
MAR.ram = (x, z) => {
  if (x < -492 || x > -473 || z < -252 || z > -230) return MAR.H;
  const R_ = MAR.ra, d = (x - R_.o[0]) * R_.n[0] + (z - R_.o[1]) * R_.n[1];
  return d > 0 ? R_.y(d) : MAR.H;
};
function platEn(x, z) { for (const G of MAR.plat) { const dx = x - G.O[0], dz = z - G.O[1], e = dx * G.E[0] + dz * G.E[1], a = dx * G.D[0] + dz * G.D[1]; if (e > G.e0 - 0.1 && e < G.e1 + 0.3 && a > G.a0 - 0.3 && a < G.a2 + 0.3) return true; } return false; }
function marAt(x, z) { const i = Math.floor((x - MAR.x0) * 2), j = Math.floor((z - MAR.z0) * 2); return i < 0 || j < 0 || i >= MAR.W || j >= MAR.D ? 0 : MAR.g[j * MAR.W + i]; }
function marPont(x, z) {   // la altura del pantalán: baja del muelle por la pasarela, en 6 m
  if (platEn(x, z)) return 0.42; for (const p of MAR.pont) { const dx = x - p[1][0], dz = z - p[1][1], u = dx * p.ux + dz * p.uz, v = Math.abs(dz * p.ux - dx * p.uz); if (v < p[2] / 2 + 0.6 && u > -1 && u < p.L + 0.6) return lerp(MAR.H, MAR.P, clamp(u / (p[2] < 1.5 ? 3 : 6), 0, 1)); }
  return MAR.P;
}
// altura del suelo (negativa bajo el agua) y tipo de suelo en un punto
function groundH(x, z) {
  { const m = marAt(x, z); if (m) return m === 2 ? MAR.ram(x, z) : m === 3 ? marPont(x, z) : -3; }
  const u = (x - TERR.x0) / 4, v = (z - TERR.z0) / 4, i = Math.floor(u), j = Math.floor(v);
  if (i < 0 || j < 0 || i >= TERR.NX - 1 || j >= TERR.NZ - 1) return z < TERR.z0 && x > TERR.x0 && x < TERR.x1 ? -3 : inFar(x, z) ? 2.2 : -3;
  const f = u - i, g = v - j, H = TERR.H, k = j * TERR.NX + i;
  return ((H[k] * (1 - f) + H[k + 1] * f) * (1 - g) + (H[k + TERR.NX] * (1 - f) + H[k + TERR.NX + 1] * f) * g) * 0.04 - 3 + TRAZO.alto(x, z);   // los saltos y peraltes del circuito
}
function groundC(x, z) {
  { const m = marAt(x, z); if (m === 1 || m === 4) return G_.BASIN; if (m === 3) return G_.QUAY; if (m === 2) { const c = TERR.C[Math.floor((z - TERR.z0) / 2) * TERR.CX + Math.floor((x - TERR.x0) / 2)]; return c === G_.BUILD ? c : G_.QUAY; } }
  const i = Math.floor((x - TERR.x0) / 2), j = Math.floor((z - TERR.z0) / 2);
  if (i < 0 || j < 0 || i >= TERR.CX || j >= TERR.CZ) return groundH(x, z) > 0 ? G_.QUAY : G_.SEA;
  return TERR.C[j * TERR.CX + i];
}
// la orilla: a qué z empieza la arena en cada x (cada 4 m)
const SHORE = new Float32Array(TERR.NX);
for (let i = 0; i < TERR.NX; i++) { let z = 9999; for (let j = 0; j < TERR.CZ; j++) if (TERR.C[j * TERR.CX + Math.min(i * 2, TERR.CX - 1)] === G_.SAND) { z = TERR.z0 + j * 2; break; } SHORE[i] = z; }
const shoreZ = x => SHORE[clamp(Math.round((x - TERR.x0) / 4), 0, TERR.NX - 1)];

// ---------------------------------------------------------------- agua: olas del viento; clara, transparente y con espuma en la orilla
const U = { uTime: { value: 0 }, uChop: { value: 1 }, uCaps: { value: 0.2 }, tNrm: { value: NOISE.normal }, tNoise: { value: NOISE.noise }, tBed: { value: TERR.tex }, uNear: { value: new T.Vector2() },
  // la estela de la barca de wake (wake.js): por dónde ha pasado, altura, rodillos y zona donde se calcula (centro, radio, fuerza)
  uPath: { value: Array.from({ length: 40 }, () => new T.Vector3()) }, uAmp: { value: 0 }, uRoll: { value: new T.Vector4(-99, -99, -99, 0) }, uWk: { value: new T.Vector4(0, 0, 118, 0) }, tFoam: { value: NOISE.noise },
  // la ola grande (mar de fondo, sin romper): dirección (x, z), posición de la cresta y altura · centro, ancho y largo de la cresta
  uSwA: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, 1, -9999, 0)) }, uSwB: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, 8, 1, -99)) } };   // hasta 3 olas a la vez
// el color del agua y el encaje de la espuma: los comparten el mar y la ola que rompe (olas.js), para que no se note dónde acaba uno y empieza la otra
const AGUA_GLSL = /* glsl */`
  float encaje(sampler2D f, sampler2D t, vec2 p){   // hilos blancos que se cruzan, como los que deja una ola al pasar: a ratos muchos y a ratos nada
    vec2 w = (texture2D(t, p * 0.09).rg - 0.5) * vec2(0.22, 0.3); float a = texture2D(t, p * 0.05).r;
    vec2 g = texture2D(f, p * 0.17 + w).rg; float k = texture2D(f, p.yx * 0.53 - w * 1.6).r;
    return smoothstep(0.30, 0.95, g.r * 0.72 + k * 0.5 + g.g * 0.2) * smoothstep(0.34, 0.60, a + k * 0.06);
  }
  vec3 aguaC(float dep, float racha){   // según el fondo (3 m como mucho): arena clara, verde y azul hondo
    vec3 q = mix(vec3(0.085, 0.33, 0.29), vec3(0.016, 0.150, 0.165), smoothstep(0.2, 1.3, dep));
    return mix(q, mix(vec3(0.006, 0.074, 0.104), vec3(0.004, 0.046, 0.078), racha), smoothstep(1.0, 2.7, dep));
  }`;
const WATER_GLSL = AGUA_GLSL + /* glsl */`
  uniform float uTime; uniform float uChop; uniform vec4 uSwA[4]; uniform vec4 uSwB[4];
  uniform sampler2D tBed; uniform vec2 uNear;
  float bedDepth(vec2 p){   // profundidad: 3 m como mucho; negativa en tierra
    vec2 u = (p - vec2(-2562.0, -386.0)) / vec2(5124.0, 1028.0);
    if (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) return 3.0;
    return 3.0 - texture2D(tBed, u).r * 10.2;
  }
  // la ola que rompe (la misma cuenta que swShape y swellH en JS): e = metros hasta la rotura
  float swU(float a, float b, float x){ return smoothstep(a, b, x); }
  float swOne(vec4 A, vec4 B, float d, float l){
    float e = l * B.z - B.w, st = 1.0 - swU(10.0, 130.0, e), q = (1.0 - swU(23.0, 32.0, e)) * swU(-84.0, -66.0, e), hh = mix(0.3, 1.0, swU(-62.0, -18.0, e)), H = A.w * hh;   // B.z: hacia qué lado corre la rotura
    float wf = mix(B.y, max(1.6, 0.95 * A.w), st), r0 = d / (d > 0.0 ? wf : B.y), d2 = d + 1.45 * H + 0.5, r1 = d2 / (d2 > 0.0 ? 0.13 * H + 0.05 : B.y);
    return H * mix(exp(-r0 * r0), 0.8 * exp(-r1 * r1), q) * swU(-95.0, -62.0, e) * (1.0 - 0.8 * swU(6.0, 72.0, e)) * (1.0 - swU(90.0, 200.0, e));
  }
  vec2 swFoam(vec2 p){
    vec2 f = vec2(0.0);
    for (int i = 0; i < 4; i++) {
      if (uSwA[i].w < 0.3) continue;
      float d = dot(p, uSwA[i].xy) - uSwA[i].z, l = dot(p, vec2(uSwA[i].y, -uSwA[i].x)) + uSwB[i].x, e = l * uSwB[i].z - uSwB[i].w;
      float H = uSwA[i].w * mix(0.3, 1.0, swU(-62.0, -18.0, e)), m = min(1.0, uSwA[i].w);
      f.x = max(f.x, (1.0 - swU(-9.0, -0.5, e)) * swU(-5.5, -1.5, d) * (1.0 - swU(0.75 * H, 0.95 * H + 2.2, d)) * m * swU(-95.0, -55.0, e));
      f.y = max(f.y, (1.0 - swU(-16.0, -2.0, e)) * swU(-34.0, -1.0, d) * (1.0 - swU(1.0, 5.0, d)) * m * swU(-150.0, -40.0, e));
    }
    return f;
  }
  float swellH(vec2 p){
    float h = 0.0;
    for (int i = 0; i < 4; i++) {
      if (uSwA[i].w < 0.001) continue;
      h += swOne(uSwA[i], uSwB[i], dot(p, uSwA[i].xy) - uSwA[i].z, dot(p, vec2(uSwA[i].y, -uSwA[i].x)) + uSwB[i].x);
    }
    return h;
  }
  float abrigo(vec2 p){ return 1.0 - smoothstep(-745.0, -715.0, p.x) * (1.0 - smoothstep(-500.0, -455.0, p.x)) * smoothstep(-252.0, -226.0, p.y) * (1.0 - smoothstep(-48.0, -20.0, p.y)); }   // 0: dentro de Puerto Siles, el agua casi quieta
  float chopH(vec2 p){
    return (0.2 + 0.8 * abrigo(p)) * uChop * (0.075*sin(dot(p, vec2(0.110, 0.046)) + uTime*0.95)
         + 0.050*sin(dot(p, vec2(-0.060, 0.150)) + uTime*1.15)
         + 0.028*sin(dot(p, vec2(0.290, -0.210)) + uTime*1.85)
         + 0.016*sin(dot(p, vec2(-0.420, -0.350)) + uTime*2.60)
         + 0.010*sin(dot(p, vec2(0.700, 0.520)) + uTime*3.40));
  }
  // cerca de la orilla las olitas bajan, y en el borde de la malla de cerca se apagan (casa con el agua de lejos)
  float wavesH(vec2 p){ float d = bedDepth(p); vec2 q = abs(p - uNear);
    return (chopH(p) * mix(0.22, 1.0, smoothstep(0.1, 1.6, d)) + swellH(p) * smoothstep(0.1, 1.3, d)) * smoothstep(189.0, 160.0, max(q.x, q.y)); }
  #ifndef WATER_FAR
  // ---- la estela de la barca de wake: la misma cuenta que en wake.js
  #define NPATH 40
  uniform vec3 uPath[NPATH]; uniform float uAmp; uniform vec4 uRoll; uniform vec4 uWk;
  // (d, s, dirx, dirz): d = metros detrás del espejo de popa, s = distancia lateral con signo
  vec4 wakeFrame(vec2 p){
    float best = 1e9; vec4 res = vec4(-1.0, 0.0, 0.0, 1.0);
    for (int k = 0; k < NPATH - 1; k++) {
      vec2 a = uPath[k].xy, b = uPath[k+1].xy, ab = b - a;
      float l2 = max(dot(ab, ab), 1e-4), t = dot(p - a, ab) / l2;
      float tc = k == 0 ? max(t, -6.0) : clamp(t, 0.0, 1.0);
      vec2 q = a + ab * tc; float dd = distance(p, q);
      if (dd < best) { best = dd; vec2 dir = ab / sqrt(l2);
        float cr = dir.x * (p - a).y - dir.y * (p - a).x;
        res = vec4(mix(uPath[k].z, uPath[k+1].z, tc), cr, dir); }
    }
    return res;
  }
  float wakeProfile(float d, float s, out float foam){
    foam = 0.0;
    if (d < 0.0) return 0.0;
    float A = uAmp * smoothstep(0.0, 8.0, d) * exp(-max(d - 16.0, 0.0) / 42.0) * (1.0 - smoothstep(82.0, 96.0, d));
    float r = 1.05 + d * 0.19, u = abs(s) / r;
    float prof = u < 1.0 ? mix(0.12, 1.0, pow(smoothstep(0.5, 1.0, u), 1.7))
                         : (u < 1.75 ? pow(1.0 - (u - 1.0) / 0.75, 2.0) : 0.0);
    float wash = exp(-u * u * 9.0) * smoothstep(0.0, 1.5, d) * (1.0 - smoothstep(8.0, 34.0, d));
    float lip = smoothstep(0.84, 0.99, u) * (1.0 - smoothstep(1.0, 1.14, u)) * (1.0 - smoothstep(30.0, 85.0, d));
    // espuma: cresta fina en el labio, remolino de la hélice al principio y burbujas sueltas en la mesa
    foam = lip * 0.8 + wash * 1.1 * (1.0 - smoothstep(4.0, 22.0, d))
         + (1.0 - smoothstep(0.0, 0.55, u)) * (1.0 - smoothstep(6.0, 40.0, d)) * 0.35
         + smoothstep(1.0, 1.2, u) * (1.0 - smoothstep(1.2, 1.7, u)) * (1.0 - smoothstep(8.0, 45.0, d)) * 0.2;
    float roll = uRoll.w * (exp(-pow(d - uRoll.x, 2.0) / 3.0) + exp(-pow(d - uRoll.y, 2.0) / 3.0) + exp(-pow(d - uRoll.z, 2.0) / 3.0)) * (1.0 - smoothstep(1.3, 2.4, u));
    foam += roll * 0.9 * smoothstep(0.7, 1.0, u);
    return A * prof + wash * 0.06 + roll;
  }
  #endif`;
const waterMat = new T.MeshStandardMaterial({ color: 0x0d4c5c, roughness: 0.13, metalness: 0.0, envMapIntensity: 1.15, transparent: true });
waterMat.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, U);
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\n' + WATER_GLSL + '\nvarying vec3 vW; varying float vFoam; varying float vSw; varying float vWk;')
    .replace('#include <beginnormal_vertex>', `
      vec3 w0 = (modelMatrix * vec4(position, 1.0)).xyz;
      #ifdef WATER_FAR
      float hC = 0.0;   // el agua de lejos va plana: sus triángulos miden cientos de metros y, con olas, se levantaban y tapaban al rider
      #else
      float hC = wavesH(w0.xz);
      #endif
      const float E = 0.3;
      #ifdef WATER_FAR
      float hX = 0.0, hZ = 0.0;
      #else
      float hX = wavesH(w0.xz + vec2(E, 0.0)), hZ = wavesH(w0.xz + vec2(0.0, E));
      #endif
      vWk = 0.0;
      #ifndef WATER_FAR
      if (uWk.w > 0.01 && distance(w0.xz, uWk.xy) < uWk.z) {
        vec4 fr = wakeFrame(w0.xz); float fo2; vec2 ox = vec2(E, 0.0), oz = vec2(0.0, E);
        hC += wakeProfile(fr.x, fr.y, vWk); vWk *= uWk.w;
        hX += wakeProfile(fr.x + dot(ox, fr.zw), fr.y + (fr.z*ox.y - fr.w*ox.x), fo2);
        hZ += wakeProfile(fr.x + dot(oz, fr.zw), fr.y + (fr.z*oz.y - fr.w*oz.x), fo2);
      }
      #endif
      vec3 objectNormal = normalize(vec3(-(hX - hC) / E, 1.0, -(hZ - hC) / E));
      vFoam = smoothstep(0.08, 0.2, chopH(w0.xz) / max(uChop, 0.01));   // la ola grande no rompe: sin espuma
      #ifdef WATER_FAR
      vSw = 0.0;
      #else
      vSw = swellH(w0.xz);
      #endif
      vW = w0 + vec3(0.0, hC, 0.0);`)
    .replace('#include <begin_vertex>', 'vec3 transformed = position + vec3(0.0, hC, 0.0);');
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\n' + WATER_GLSL + '\nuniform float uCaps; uniform sampler2D tNrm; uniform sampler2D tNoise; uniform sampler2D tFoam;\nvarying vec3 vW; varying float vFoam; varying float vSw; varying float vWk;')
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 qn = abs(vW.xz - uNear);
      #ifdef WATER_FAR
      if (max(qn.x, qn.y) < 186.0) discard;   // ahí ya está el agua de cerca
      #endif
      float dep = bedDepth(vW.xz);
      if (dep < -0.3) discard;
      float n1 = texture2D(tNoise, vW.xz * 0.045 + uTime * vec2(0.008, 0.003)).r;
      float n2 = texture2D(tNoise, vW.xz * 0.23 - uTime * vec2(0.05, 0.035)).r;
      // borreguitos: más espuma en las crestas cuanto más viento
      float fo = smoothstep(0.66, 0.86, n1 * 0.55 + n2 * 0.5 + vFoam * 0.25) * uCaps * abrigo(vW.xz);
      vec3 base = diffuseColor.rgb * (0.85 + 0.3 * n1);
      base = mix(base, mix(vec3(0.010, 0.13, 0.13), vec3(0.035, 0.30, 0.25), clamp(vSw * 0.45, 0.0, 1.0)), clamp(vSw * 0.8, 0.0, 0.88));   // la ola grande, verde y transparente en su cara
      // el color según el fondo: arena clara y agua turquesa en la orilla, azul verdoso hacia dentro
      base = mix(vec3(0.075, 0.40, 0.36), base, smoothstep(0.5, 2.95, dep));
      // rompiente: líneas de espuma que entran hacia la arena, y el borde del agua
      float n3 = texture2D(tNoise, vW.xz * 0.014).r;
      float ph = fract(dep * 1.5 + uTime * 0.16 + n3 * 1.3);
      float n4 = texture2D(tNoise, vW.xz * 1.45 + uTime * 0.03).r;
      float brk = (0.35 + 1.1 * smoothstep(0.35, 0.65, n4)) * smoothstep(0.62, 0.95, ph) * (1.0 - smoothstep(0.95, 1.0, ph)) * smoothstep(1.35, 0.35, dep) * smoothstep(0.28, 0.55, n2 + n1 * 0.4);
      float edge = smoothstep(0.17, 0.02, dep + (n2 - 0.5) * 0.12) * (0.4 + 0.9 * smoothstep(0.38, 0.62, n4));
      #ifdef WATER_FAR
      brk *= smoothstep(2600.0, 900.0, length(vW - cameraPosition));
      #endif
      fo = clamp(max(fo * smoothstep(0.6, 2.0, dep), max(brk * 0.95, edge * 0.8)), 0.0, 1.0);
      fo *= 1.0 - clamp(vSw * 0.9, 0.0, 0.85);
      {   // la espuma de la ola rota: maciza al pie del labio y, detrás, un encaje que se va deshaciendo
        vec2 sf = swFoam(vW.xz); float l1 = texture2D(tNoise, vW.xz * 0.11 + n2 * 0.06).r, l2 = texture2D(tNoise, vW.xz * 0.37 - n1 * 0.05).r;
        float lace = 1.0 - smoothstep(0.02, 0.17, abs(l1 - 0.5) * 0.6 + abs(l2 - 0.5) * 0.55);
        fo = max(fo, max(smoothstep(0.25, 0.7, sf.x * 1.05 + (n4 - 0.5) * 0.7), lace * sf.y * 0.9 + smoothstep(0.55, 1.1, sf.y + (l1 - 0.5) * 0.9) * 0.75));
      }
      #ifndef WATER_FAR
      if (vWk > 0.004) {   // la espuma de la estela: hilos y burbujas, y maciza en la cresta
        float n5 = texture2D(tNoise, vW.xz * 0.9 + uTime * vec2(0.11, -0.07)).r; vec2 fw = (vec2(n2, n5) - 0.5) * 0.22;
        vec2 fA = texture2D(tFoam, vW.xz * 0.34 + fw + uTime * vec2(0.006, -0.004)).rg, fB = texture2D(tFoam, vW.zx * 0.93 - fw * 1.7 - uTime * vec2(0.01, 0.007)).rg;
        float web = (fA.r * 0.55 + fB.r * 0.5) * (0.55 + 0.9 * n2) + fA.g * fB.g * 0.45;
        float wf = smoothstep(0.40, 0.78, clamp(vWk * (0.26 + web * 0.95 + n2 * 0.55 + n5 * 0.3) - 0.42 * n1, 0.0, 1.0));
        base = mix(base, vec3(0.08, 0.34, 0.40), clamp(vWk * 0.9, 0.0, 1.0) * (1.0 - wf) * 0.5); fo = max(fo, wf);
      }
      base = mix(base, vec3(0.04, 0.33, 0.40), smoothstep(0.06, 0.55, vW.y) * uWk.w * 0.3);
      #endif
      diffuseColor.rgb = mix(base, vec3(0.93, 0.96, 0.97), fo);
      diffuseColor.a = max(mix(0.12, 1.0, smoothstep(0.0, 1.25, dep)), fo * 0.95);`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec3 a = texture2D(tNrm, vW.xz * 0.075 + uTime * vec2(0.020, 0.008)).xyz * 2.0 - 1.0;
        vec3 b = texture2D(tNrm, vW.xz * 0.29 - uTime * vec2(0.025, 0.045)).xyz * 2.0 - 1.0;
        vec3 c = texture2D(tNrm, vW.xz * 1.1 + uTime * vec2(0.06, -0.05)).xyz * 2.0 - 1.0;
        float dist = length(vW - cameraPosition);
        float k = mix(0.72, 0.3, smoothstep(40.0, 600.0, dist)) * (1.0 - 0.45 * clamp(vSw, 0.0, 1.0)) * (0.4 + 0.6 * abrigo(vW.xz));   // más lisa: con tanto rizo salían rayas de cebra
        vec3 pert = vec3(a.x * 0.55 + b.x * 0.35 + c.x * 0.22, 0.0, a.y * 0.55 + b.y * 0.35 + c.y * 0.22) * k;
        normal = normalize(normal + (viewMatrix * vec4(pert, 0.0)).xyz);
      }`);
};
// rejilla cerca del rider: celdas de ~0,35 m en el centro que crecen hacia fuera
function makeWaterGrid(R, N) {
  const g = new T.BufferGeometry(), pos = [], idx = [];
  const f = t => Math.sign(t) * R * (0.22 * Math.abs(t) + 0.78 * Math.pow(Math.abs(t), 2.6));
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) pos.push(f(i / N * 2 - 1), 0, f(j / N * 2 - 1));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  return g;
}
const waterNear = new T.Mesh(makeWaterGrid(190, IS_MOBILE ? 150 : 230), waterMat);
waterNear.receiveShadow = true; waterNear.frustumCulled = false;
// el agua de lejos: plana, y con un hueco donde está la de cerca (así nunca asoma por encima del rider)
const farGeo = new T.PlaneGeometry(14000, 14000, 60, 60); farGeo.rotateX(-Math.PI / 2); farGeo.translate(0, -0.02, 0);
const waterFarMat = new T.MeshStandardMaterial({ color: 0x0d4c5c, roughness: 0.13, metalness: 0.0, envMapIntensity: 1.15, transparent: true });
waterFarMat.onBeforeCompile = waterMat.onBeforeCompile; waterFarMat.defines = { WATER_FAR: '' };
const waterFar = new T.Mesh(farGeo, waterFarMat); waterFar.frustumCulled = false;
scene.add(waterNear, waterFar);

// --- la misma ola en JS (altura del agua bajo la tabla)
// forma de la ola a «al» metros del pico: wf = ancho de la pared, q = cuánto hay de tubo, k = altura que le queda al romper
function swShape(H, pp, W, al) {
  const e = al - pp, st = 1 - smooth(10, 130, e), q = (1 - smooth(23, 32, e)) * smooth(-84, -66, e), hh = lerp(0.3, 1, smooth(-62, -18, e));   // hh: detrás del tubo la ola va perdiendo altura poco a poco
  return { e, q, hh, wf: lerp(W, Math.max(1.6, 0.95 * H), st), k: hh * smooth(-95, -62, e) * (1 - 0.8 * smooth(6, 72, e)) * (1 - smooth(90, 200, e)) };
}
function swellH(x, z) {
  let h = 0;
  for (let i = 0; i < 4; i++) {
    const A = U.uSwA.value[i], B = U.uSwB.value[i]; if (A.w < 0.001) continue;
    const d = x * A.x + z * A.y - A.z, al = (x * A.y - z * A.x + B.x) * B.z; if (al - B.w > 200 || al - B.w < -95) continue;
    const S = swShape(A.w, B.w, B.y, al), H = A.w, He = H * S.hh, r0 = d / (d > 0 ? S.wf : B.y), d2 = d + 1.45 * He + 0.5, r1 = d2 / (d2 > 0 ? 0.13 * He + 0.05 : B.y);
    h += H * S.k * lerp(Math.exp(-r0 * r0), 0.8 * Math.exp(-r1 * r1), S.q);
  }
  return h;
}
function wavesH(x, z, t) { return swellH(x, z) * smooth(0.1, 1.3, -groundH(x, z)) + chopH(x, z, t); }
function chopH(x, z, t) {
  const d = -groundH(x, z), abr = 1 - 0.8 * smooth(-745, -715, x) * (1 - smooth(-500, -455, x)) * smooth(-252, -226, z) * (1 - smooth(-48, -20, z));
  return abr * U.uChop.value * lerp(0.22, 1, smooth(0.1, 1.6, d)) * (0.075 * Math.sin(x * 0.110 + z * 0.046 + t * 0.95) + 0.050 * Math.sin(-x * 0.060 + z * 0.150 + t * 1.15)
    + 0.028 * Math.sin(x * 0.290 - z * 0.210 + t * 1.85) + 0.016 * Math.sin(-x * 0.420 - z * 0.350 + t * 2.60)
    + 0.010 * Math.sin(x * 0.700 + z * 0.520 + t * 3.40));
}
const ss = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const smooth = (a, b, x) => ss((x - a) / (b - a));
const surfaceH = wavesH;

// ---------------------------------------------------------------- materiales y piezas básicas
const MAT = (c, r = 0.8, m = 0, extra = {}) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...extra });
function box(w, h, d, mat, x, y, z, parent, cast = true) {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
const CYL = new T.CylinderGeometry(1, 1, 1, 16, 1);
function rod(a, b, r, mat, parent) {
  const m = new T.Mesh(CYL, mat), d = V3().subVectors(b, a), L = d.length();
  m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(r, L, r); m.quaternion.setFromUnitVectors(UP, d.normalize());
  m.castShadow = true; parent.add(m); return m;
}
