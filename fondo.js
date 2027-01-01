'use strict';
// =====================================================================================
//  EL FONDO DEL MAR: lo que se ve buceando (buceo.js). Es una escena aparte que se dibuja en lugar de la otra cuando la cámara está bajo el agua:
//  fondo moreno de roca y arena, posidonia, gorgonias, esponjas, bancos de peces, delfines, mantas, caballitos, tortuga, pulpo, morena y medusas.
//  Se monta a trozos (uno por fotograma) mientras vas en la barca, así que ni al cargar el juego ni al tirarte hay parones. Todo va con la hora: lo ven igual los de la sala.
// =====================================================================================
const AG = (() => {
  const sc = new T.Scene(), SITES = [], uT = { value: 0 }, L_ = IS_MOBILE ? 0.62 : 1, COLA = []; let act = null, fr = 0;
  const F0 = [0x4a, 0xab, 0xb4], F1 = [0x23, 0x70, 0x84], F2 = [0x0f, 0x40, 0x5c], uF = { value: new T.Vector3(0.2, 0.5, 0.58) }; sc.fog = new T.FogExp2(0x2f8597, 0.036);
  sc.add(new T.HemisphereLight(0xcdf3f4, 0x7a6848, 2.1)); const sol = new T.DirectionalLight(0xfff3d8, 2.3); sol.position.set(0.35, 1, 0.25); sc.add(sol, sol.target);
  const foco = new T.SpotLight(0xffe9c4, 26, 16, 0.52, 0.75, 1.4); foco.target = new T.Object3D(); sc.add(foco, foco.target);   // la linterna: devuelve los marrones y los rojos
  const cy = (r, l, n = 10, r2 = r) => new T.CylinderGeometry(r2, r, l, n), bola = (r, a = 14, b = 10) => new T.SphereGeometry(r, a, b);
  const azar = s => () => (s = (s * 16807) % 2147483647) / 2147483647, h2 = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
  const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); }, fb = (x, z) => vn(x, z) * 0.55 + vn(x * 2.1 + 7, z * 2.1 + 3) * 0.3 + vn(x * 4.3 + 1, z * 4.3 + 9) * 0.15;

  // ---- la luz que baila en el fondo: una textura que se repite, calculada una vez
  const tC = (() => {
    const N = 256, d = new Uint8Array(N * N * 4);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const px = i / N * TAU - 250, py = j / N * TAU - 250; let a = px, b = py, c = 1;
      for (let n = 0; n < 5; n++) { const t = 3 * (1 - 3.5 / (n + 1)), u = px + Math.cos(t - a) + Math.sin(t + b), v = py + Math.sin(t - b) + Math.cos(t + a); a = u; b = v; c += 1 / Math.hypot(px / (Math.sin(a + t) / 0.005), py / (Math.cos(b + t) / 0.005)); }
      c = 1.17 - Math.pow(c / 5, 1.4); const q = clamp(Math.pow(Math.abs(c), 8), 0, 1) * 255; d.set([q, q, q, 255], (j * N + i) * 4);
    }
    const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  })();
  // ---- el material de aquí abajo: la luz que baila y, según lo que sea, el grano de la roca, el vaivén de las plantas o el coleteo
  // op.gr grano · op.va vaivén de planta (según la altura) · op.pez [amplitud, ondas, rapidez] · op.cab delfín (coletea arriba y abajo) · op.ala manta y tortuga
  const uC = { value: tC }, uN = { value: NOISE.noise };
  function mar(m, op = {}) {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uT, tC: uC, tN: uN });
      s.vertexShader = 'uniform float uT; varying vec3 vWp;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 oI = instanceMatrix[3].xyz; float fI = fract(sin(dot(oI.xz, vec2(12.9, 78.2))) * 437.5) * 6.28;
        #else
          vec3 oI = vec3(0.0); float fI = 0.0;
        #endif
        ${op.va ? `{ float k = pow(max(position.y, 0.0), 1.5) * ${op.va.toFixed(3)}; transformed.x += k * (sin(uT * 0.9 + oI.x * 0.35 + fI * 0.25) + 0.35 * sin(uT * 2.1 + fI)); transformed.z += k * 0.6 * sin(uT * 0.7 + oI.z * 0.3 + fI * 0.3); }` : ''}
        ${op.pez ? `{ float k = ${op.pez[0].toFixed(3)} * smoothstep(0.42, -0.5, position.z); float iS = ${op.uno ? '0.0' : 'float(gl_InstanceID)'}; transformed.x += k * sin(position.z * ${op.pez[1].toFixed(2)} + uT * ${op.pez[2].toFixed(2)} * (0.85 + 0.3 * fract(iS * 0.37)) + iS * 1.7); }` : ''}
        ${op.cab ? `{ float k = smoothstep(0.9, -1.25, position.z); transformed.y += k * k * ${op.cab === 1 ? '0.34 * sin(uT * 5.2' : '0.12 * sin(uT * 1.0'} + position.z * 1.5); }` : ''}
        ${op.ala === 1 ? `{ float a = abs(position.x), w = sin(uT * 1.45 - a * 1.1 + ${(op.f || 0).toFixed(1)}); transformed.y += 0.42 * pow(a, 1.6) * w + 0.05 * sin(uT * 1.45); transformed.x *= 1.0 - 0.08 * a * w * w; }` : ''}
        ${op.ala === 2 ? `{ float a = max(abs(position.x) - 0.3, 0.0); transformed.y += 0.75 * a * sin(uT * 1.5 + (position.z < 0.0 ? 1.6 : 0.0)); transformed.z -= 0.35 * a * cos(uT * 1.5); }` : ''}`)
        .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 q = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          q = instanceMatrix * q;
        #endif
        vWp = (modelMatrix * q).xyz; }`);
      s.fragmentShader = 'uniform float uT; uniform sampler2D tC; uniform sampler2D tN; varying vec3 vWp;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        ${op.gr ? `float roca = ${op.gr === 2 ? '1.0' : 'vRoca'}; vec3 gN = normalize(cross(dFdx(vWp), dFdy(vWp)));
        float pl = smoothstep(0.8, 0.4, abs(gN.y)), n1 = texture2D(tN, vWp.xz * 0.11).r, n2 = mix(texture2D(tN, vWp.xz * 0.62).r, texture2D(tN, vec2(vWp.x + vWp.z, vWp.y * 1.5) * 0.55).r, pl), n3 = mix(texture2D(tN, vWp.zx * 2.6).r, texture2D(tN, vec2(vWp.x - vWp.z, vWp.y * 1.2) * 2.2).r, pl);
        float rz = sin((vWp.x * 0.8 + vWp.z * 0.55 + n1 * 5.0 + n2 * 0.9) * 9.0) * 0.5 + 0.5;
        vec3 are = diffuseColor.rgb * (0.80 + 0.22 * rz * (1.0 - smoothstep(0.0, 26.0, distance(vWp, cameraPosition))) + 0.42 * (n3 - 0.4));
        vec3 roc = diffuseColor.rgb * (0.38 + 0.85 * n2 + 0.62 * (n3 - 0.35)); roc = mix(roc, roc * vec3(0.86, 0.98, 0.52) + vec3(0.012, 0.016, 0.0), smoothstep(0.5, 0.72, n1) * smoothstep(0.1, 0.8, gN.y)); roc = mix(roc, vec3(0.20, 0.055, 0.075) * (0.6 + n3), smoothstep(0.60, 0.72, texture2D(tN, vWp.zx * 0.31 + 0.4).r) * 0.75);
        diffuseColor.rgb = mix(are, roc, roca);` : ''}`)
        .replace('#include <opaque_fragment>', `{ vec2 cu = vWp.xz * 0.19 + vWp.y * vec2(0.07, 0.05); float ca = min(texture2D(tC, cu + uT * vec2(0.021, 0.013)).r, texture2D(tC, cu * 1.27 - uT * vec2(0.017, 0.023) + 0.4).r); float up = smoothstep(-0.15, 0.8, dot(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
        outgoingLight *= 0.72 + up * (0.12 + ca * 3.4 * smoothstep(-34.0, -3.0, vWp.y)); }
        #include <opaque_fragment>`);
      if (op.gr === 1) { s.vertexShader = 'attribute float aR; varying float vRoca;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoca = aR;'); s.fragmentShader = 'varying float vRoca;\n' + s.fragmentShader; }
    };
    m.customProgramCacheKey = () => 'ag' + JSON.stringify(op); return m;
  }
  const LAM = (op, ex = {}) => mar(new T.MeshLambertMaterial({ vertexColors: true, ...ex }), op), PHO = (op, ex = {}) => mar(new T.MeshPhongMaterial({ vertexColors: true, shininess: 38, specular: 0x55707a, ...ex }), op);

  // ---- piezas: un tubo que cambia de grosor y un cuerpo hecho de secciones
  function malla(p, k, I) { const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('color', new T.Float32BufferAttribute(k, 3)); G.setIndex(I); G.computeVertexNormals(); return G; }
  function tubo(P, R_, col, n = 7, sq = 1, sg = 0) {   // P: puntos · R_: grosor(u) · col(u, v)
    const c = new T.CatmullRomCurve3(P.map(p => V3(...p))), N = sg || Math.max(6, P.length * 4), fr = c.computeFrenetFrames(N), p = [], k = [], I = [], C = new T.Color();
    for (let i = 0; i <= N; i++) {
      const u = i / N, q = c.getPointAt(u), r = R_(u), A = fr.normals[i], B = fr.binormals[i];
      for (let j = 0; j < n; j++) { const a = j / n * TAU, x = Math.cos(a) * r, y = Math.sin(a) * r * sq; p.push(q.x + A.x * x + B.x * y, q.y + A.y * x + B.y * y, q.z + A.z * x + B.z * y); C.set(typeof col === 'function' ? col(u, j / n) : col); k.push(C.r, C.g, C.b); }
      if (i) for (let j = 0; j < n; j++) { const a = (i - 1) * n + j, b = (i - 1) * n + (j + 1) % n; I.push(a, b, a + n, b, b + n, a + n); }
    }
    return malla(p, k, I);
  }
  function junta(L) {   // junta geometrías que ya traen su color
    const p = [], n = [], c = [], I = [];
    for (const [G, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1] of L) {
      const g = G.clone(), b = p.length / 3; g.applyMatrix4(new T.Matrix4().compose(V3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), Array.isArray(s) ? V3(...s) : V3(s, s, s)));
      const P = g.attributes; for (const [a, o] of [[P.position, p], [P.normal, n], [P.color, c]]) for (let i = 0; i < a.count * 3; i++) o.push(a.array[i]);
      if (g.index) for (const i of g.index.array) I.push(b + i); else for (let i = 0; i < P.position.count; i++) I.push(b + i);
    }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); G.setAttribute('color', new T.Float32BufferAttribute(c, 3)); G.setIndex(I); return G;
  }
  const tinta = (g, col) => { const C = new T.Color(), P = g.attributes.position, c = []; for (let i = 0; i < P.count; i++) { C.set(typeof col === 'function' ? col(P.getX(i), P.getY(i), P.getZ(i)) : col); c.push(C.r, C.g, C.b); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; };
  function plano(V, I, col) { const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(V.flat(), 3)); G.setIndex(I); G.computeVertexNormals(); return tinta(G, col); }   // una aleta
  function seccs(na, nz, w, h, zf, dy, col) {   // un cuerpo: ancho, alto y altura de cada sección
    const p = [], c = [], I = [], C = new T.Color();
    for (let i = 0; i <= nz; i++) { const u = i / nz; for (let j = 0; j < na; j++) { const t = j / na * TAU, y = Math.sin(t); p.push(Math.cos(t) * w(u), y * h(u, y) + dy(u), zf(u)); C.set(col(u, y)); c.push(C.r, C.g, C.b); } if (i) for (let j = 0; j < na; j++) { const A = (i - 1) * na + j, B = (i - 1) * na + (j + 1) % na; I.push(A, A + na, B, B, A + na, B + na); } }
    return malla(p, c, I);
  }
  function pez({ a = 0.2, g = 0.09, cola = 0.16, hor = 0.6, col, na = 10, nz = 13, dor = 1, ojo = 0.022, morro = 0.8 }) {   // proa +Z, largo 1: alto a, grueso g
    const pr = u => Math.pow(Math.sin(Math.PI * Math.pow(Math.min(u, 0.9999), 0.62)), morro) * (1 - 0.18 * u) + 0.06 * u, ca = col(1, 0.4, 1);
    const L = [[seccs(na, nz, u => Math.max(0.003, g * pr(u) * (1 - 0.35 * u)), (u, y) => Math.max(0.004, a * pr(u)) * (y < 0 ? 0.92 : 1), u => 0.5 - 0.82 * u, () => 0, col)]];
    L.push([plano([[0, 0.02, -0.3], [0, cola, -0.5], [0, cola * (1 - hor), -0.42], [0, -cola * (1 - hor), -0.42], [0, -cola, -0.5], [0, -0.02, -0.3]], [0, 1, 2, 0, 2, 3, 0, 3, 5, 5, 3, 4], ca)]);
    if (dor) { L.push([plano([[0, a * 0.9, 0.2], [0, a * 1.32, 0.1], [0, a * 1.14, -0.12], [0, a * 0.5, -0.22]], [0, 1, 2, 0, 2, 3], ca)], [plano([[0, -a * 0.8, -0.02], [0, -a * 1.15, -0.1], [0, -a * 0.4, -0.22]], [0, 1, 2], ca)]); for (const e of [1, -1]) L.push([plano([[e * g * 0.8, -a * 0.1, 0.2], [e * (g + 0.05), -a * 0.35, 0.08], [e * g * 0.9, -a * 0.4, 0.17]], [0, 1, 2], ca)]); }
    if (ojo) for (const e of [1, -1]) L.push([tinta(new T.OctahedronGeometry(ojo, 0), 0x0b0d0f), e * g * 0.62, a * 0.2, 0.385]);
    return junta(L);
  }

  // =====================================================================================
  //  EL TERRENO DE CADA SITIO
  // =====================================================================================
  // los macizos de roca: x, z, radio, altura
  const MAZ = [[[12, 9, 14, 6.2], [-15, 13, 12, 5], [-9, -17, 16, 8], [19, -15, 11, 4.8], [35, 21, 15, 6.4], [-37, -5, 14, 5.4], [5, 38, 13, 5.2], [-31, 35, 11, 4.4], [41, -30, 13, 6], [-34, -38, 15, 6.5], [6, -44, 13, 5]],
    [[-20, -10, 11, 7], [-11, -13, 11, 8.4], [-1, -13, 11, 9], [9, -10, 11, 8], [18, -4, 11, 6.6], [25, 5, 10, 5], [-6, 17, 8, 4.6], [-22, 20, 12, 5.4], [14, 27, 13, 6], [40, -18, 14, 6.2], [-42, 4, 14, 5], [4, -42, 15, 6.4], [-33, -36, 12, 5]]];
  const KIT = { LAM, PHO, tubo, junta, tinta, bola, cy, vn, fb, h2, mez: (a, b, u) => new T.Color(a).lerp(new T.Color(b), clamp(u, 0, 1)).getHex() };
  function terreno(i) {
    const M = MAZ[i], o = i * 53.7, B = -20.2, borde = (x, z) => (fb(x * 0.16 + o, z * 0.16) - 0.5) * 0.62;
    const roca = (x, z) => { let k = 0; const q = borde(x, z); for (const [a, b, r] of M) k = Math.max(k, smooth(1, 0.72, Math.hypot(x - a, z - b) / r + q)); return k; };
    const H = (x, z) => {
      let y = B + (fb(x / 34 + o, z / 34) - 0.5) * 3.4 + (vn(x / 6 + o, z / 6) - 0.5) * 0.3, r = 0; const q = borde(x, z);
      for (const [a, b, R_, h] of M) { const d = Math.hypot(x - a, z - b) / R_ + q; r = Math.max(r, h * (smooth(1, 0.5, d) * 0.62 + smooth(0.62, 0.2, d) * 0.38)); }
      if (r > 0.02) y += r * (0.72 + 0.5 * vn(x / 3.1 + o, z / 3.1)) + (vn(x * 0.95, z * 0.95 + o) - 0.5) * 0.9 * Math.min(1, r); return y;
    };
    return { H, roca };
  }
  function crea(i, X, Z, P = null) {   // P: otro fondo hecho aparte (apnea.js): su relieve, sus macizos M, sus pasos y sus peces
    if (SITES[i]) return SITES[i];
    const S = { i, X, Z, g: new T.Group(), ...(P ? P.terr : terreno(i)), P, M: P ? P.M : MAZ[i], bol: [], ani: [], listo: false }, rr = azar(977 + i * 4243), en = (a, b) => a + (b - a) * rr(), O = new T.Object3D(), N = n => Math.round(n * L_); S.g.position.set(X, 0, Z); S.g.visible = false; sc.add(S.g); SITES[i] = S;
    const add = (geo, mat, list) => { const m = new T.InstancedMesh(geo, mat, Math.max(1, list.length)), C = new T.Color(); m.count = list.length; list.forEach((q, k) => { O.position.set(q.x, q.y, q.z); O.rotation.set(q.rx || 0, q.ry || 0, q.rz || 0, 'YXZ'); Array.isArray(q.s) ? O.scale.set(...q.s) : O.scale.setScalar(q.s || 1); O.updateMatrix(); m.setMatrixAt(k, O.matrix); if (q.c !== undefined) m.setColorAt(k, C.set(q.c)); }); m.frustumCulled = false; S.g.add(m); return m; };
    const sit = (n, ok, R_ = 62, max = 40) => { const L = []; for (let k = 0; k < n * max && L.length < n; k++) { const a = rr() * TAU, r = R_ * Math.sqrt(rr()), x = Math.cos(a) * r, z = Math.sin(a) * r; if (ok(x, z, S.roca(x, z))) L.push([x, z]); } return L; };
    const E = [
      () => {   // el suelo
        const n = IS_MOBILE ? 130 : 180, p = [], c = [], a = [], I = [], C = new T.Color(), D = new T.Color(), D2 = new T.Color(), q = u => Math.sign(u) * (0.4 * Math.abs(u) + 0.6 * u * u) * 125;
        for (let j = 0; j <= n; j++) for (let k = 0; k <= n; k++) { const x = q(k / n * 2 - 1), z = q(j / n * 2 - 1), r = S.roca(x, z); p.push(x, S.H(x, z), z); a.push(r); C.set(0xc79f6b).lerp(D.set(0x9a7448), fb(x / 9 + 3, z / 9)); D.set(0x7a5836).lerp(D2.set(0x4d3a22), fb(x / 5, z / 5 + 8)); C.lerp(D, r); c.push(C.r, C.g, C.b); }
        for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) { const A = j * (n + 1) + k, B = A + 1, Q = A + n + 1, R_ = Q + 1; I.push(A, Q, B, B, Q, R_); }
        const G = malla(p, c, I); G.setAttribute('aR', new T.Float32BufferAttribute(a, 1)); const m = new T.Mesh(G, LAM({ gr: 1 })); m.frustumCulled = false; S.g.add(m);
      },
      () => {   // los pedruscos
        const gs = [0, 1, 2].map(v => { const g = new T.SphereGeometry(1, 22, 15), P = g.attributes.position, w = V3(); for (let k = 0; k < P.count; k++) { w.fromBufferAttribute(P, k); const f = 0.72 + 0.62 * fb(w.x * 1.5 + v * 9 + w.y, w.z * 1.5 + w.y * 1.3 + v * 4) - 0.1 * Math.abs(w.y); P.setXYZ(k, w.x * f, w.y * f * 0.78, w.z * f); } g.computeVertexNormals(); return tinta(g, 0xffffff); }), L = [[], [], []];
        for (const [x, z] of sit(N(190), (x, z, r) => r > 0.12 && r < 0.95 || r > 0 && rr() < 0.3 || rr() < 0.05, 66)) { const s = 0.35 + 1.75 * Math.pow(rr(), 2.4), y = S.H(x, z) + s * 0.12; L[Math.floor(rr() * 3)].push({ x, y, z, s: [s * en(0.8, 1.3), s * en(0.7, 1.15), s * en(0.8, 1.3)], ry: rr() * TAU, rx: en(-0.3, 0.3), c: new T.Color(0x6e5033).lerp(new T.Color(0x8d6d49), rr()) }); if (s > 0.55) S.bol.push([x, y, z, s * 0.95]); }
        const mt = LAM({ gr: 2 }); gs.forEach((g, k) => add(g, mt, L[k]));
      },
      () => {   // un arco de roca por el que se puede pasar
        const [ax, az, ry] = i ? [-6, 4, 0.5] : [1, -3.5, 0.9], y0 = S.H(ax, az), P = []; for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8; P.push([Math.cos(a) * 3.4, Math.sin(a) * 4.3 - 0.9, Math.sin(a * 3) * 0.35]); }
        const g = tubo(P, u => 1.15 + 0.5 * Math.pow(Math.abs(u - 0.5) * 2, 2) + 0.2 * Math.sin(u * 17), 0x74553a, 14, 0.85), W = g.attributes.position; for (let k = 0; k < W.count; k++) { const x = W.getX(k), y = W.getY(k), z = W.getZ(k), f = (fb(x * 0.9 + y, z * 0.9 + y * 0.7) - 0.5) * 0.75; W.setXYZ(k, x + f, y + f * 0.6, z + f); } g.computeVertexNormals();
        const m = new T.Mesh(g, LAM({ gr: 2 })); m.position.set(ax, y0, az); m.rotation.y = ry; S.g.add(m); S.arco = [ax, y0, az, ry];
        for (const q of P) { const c = Math.cos(ry), s = Math.sin(ry); S.bol.push([ax + q[0] * c + q[2] * s, y0 + q[1], az - q[0] * s + q[2] * c, 1.15]); }
      },
      () => {   // la posidonia, en praderas sobre la arena
        const L = [], cA = new T.Color(), cB = new T.Color(); for (let k = 0; k < 13; k++) { const a = k * 2.4, w = 0.035, h = 0.72 + 0.4 * h2(k, 3), r = 0.05 + 0.15 * h2(k, 5), x = Math.cos(a) * r, z = Math.sin(a) * r, le = 0.22 + 0.3 * h2(k, 7), V = [], I = []; for (let s = 0; s <= 5; s++) { const u = s / 5, b = le * u * u, ww = w * (1 - 0.35 * u); V.push([x + Math.cos(a) * b - Math.sin(a) * ww, h * u, z + Math.sin(a) * b + Math.cos(a) * ww], [x + Math.cos(a) * b + Math.sin(a) * ww, h * u, z + Math.sin(a) * b - Math.cos(a) * ww]); if (s) { const q = s * 2; I.push(q - 2, q - 1, q, q - 1, q + 1, q); } } L.push([plano(V, I, (X, Y) => cA.set(0x3a4a1c).lerp(cB.set(Y > 0.72 ? 0x94884a : 0x7d9a3a), clamp(Y / 0.95, 0, 1)))]); }
        const o = i * 31, q = sit(N(1500), (x, z, r) => r < 0.25 && vn(x / 11 + o, z / 11 + 4) > 0.53, 66); add(junta(L), LAM({ va: 0.16 }, { side: T.DoubleSide }), q.map(([x, z]) => ({ x, y: S.H(x, z) - 0.06, z, s: en(0.85, 1.6), ry: rr() * TAU, c: new T.Color(0xffffff).lerp(new T.Color(0xc8a86a), rr() * 0.6) }))); S.pos = q;
      },
      () => {   // gorgonias: abanicos de ramas, rojas, amarillas y moradas
        const ra = (sd, n) => { const q = azar(sd), L = [], f = (x, y, a, l, w, d) => { const x2 = x + Math.sin(a) * l, y2 = y + Math.cos(a) * l, bx = Math.cos(a) * w, by = -Math.sin(a) * w, ex = bx * 0.72, ey = by * 0.72, z = (q() - 0.5) * 0.05; L.push([plano([[x - bx, y - by, 0], [x + bx, y + by, 0], [x2 + ex, y2 + ey, z], [x2 - ex, y2 - ey, z]], [0, 1, 2, 0, 2, 3], 0xffffff)]); if (d < n) { f(x2, y2, a - 0.16 - q() * 0.42, l * (0.72 + q() * 0.18), w * 0.74, d + 1); f(x2, y2, a + 0.16 + q() * 0.42, l * (0.72 + q() * 0.18), w * 0.74, d + 1); } }; f(0, 0, 0, 0.2, 0.026, 0); return junta(L); };
        const CO = [0xb3251f, 0xc9381e, 0xd98a1a, 0xe2b234, 0x8d2f66, 0xa8431d], q = sit(N(150), (x, z, r) => r > 0.35, 58), mt = LAM({ va: 0.07 }, { side: T.DoubleSide }); [ra(11, 6), ra(77, 6)].forEach((g, v) => add(g, mt, q.filter((_, k) => k % 2 === v).map(([x, z]) => ({ x, y: S.H(x, z) - 0.05, z, s: en(0.8, 1.9), ry: rr() * TAU, rx: en(-0.25, 0.25), c: CO[Math.floor(vn(x / 7, z / 7) * 5.9)] })))); S.gor = q;
      },
      () => {   // esponjas, corales, anémonas, erizos y estrellas
        const es = junta([[0, 0], [0.16, 0.07], [-0.12, 0.12], [0.04, -0.15]].map(([x, z], k) => [tubo([[x, 0, z], [x * 1.25, 0.16 + k * 0.04, z * 1.25], [x * 1.5, 0.34 + k * 0.07, z * 1.5]], u => 0.055 + 0.03 * u - 0.05 * smooth(0.97, 1, u), u => u > 0.96 ? 0x5a4a3a : 0xffffff, 8, 1, 7)]));
        const an = junta(Array.from({ length: 22 }, (_, k) => { const a = k * 2.4, r = 0.03 + 0.09 * Math.sqrt(k / 22); return [tubo([[Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * r * 1.6, 0.1, Math.sin(a) * r * 1.6], [Math.cos(a) * r * 2.3, 0.17, Math.sin(a) * r * 2.3]], u => 0.012 * (1 - 0.4 * u), u => u > 0.85 ? 0xb87fd0 : 0xbfae7a, 3, 1, 5)]; }));
        const er = junta([[tinta(bola(0.055, 8, 6), 0x1c1416)], ...Array.from({ length: 46 }, (_, k) => { const y = 1 - (k + 0.5) / 46 * 1.6, r = Math.sqrt(Math.max(0, 1 - y * y)), a = k * 2.4, d = V3(Math.cos(a) * r, y, Math.sin(a) * r), g = new T.ConeGeometry(0.0055, 0.13, 3); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.clone().normalize())); g.translate(d.x * 0.1, d.y * 0.1, d.z * 0.1); return [tinta(g, 0x2a1b22)]; })]);
        const et = junta(Array.from({ length: 5 }, (_, k) => { const a = k / 5 * TAU; return [tubo([[0, 0.018, 0], [Math.cos(a) * 0.07, 0.022, Math.sin(a) * 0.07], [Math.cos(a) * 0.16, 0.008, Math.sin(a) * 0.16]], u => 0.034 * (1 - u) + 0.005, 0xffffff, 5, 1, 5)]; }));
        const co = junta(Array.from({ length: 16 }, (_, k) => { const a = k * 2.4, r = 0.2 * Math.sqrt(k / 16); return [tubo([[Math.cos(a) * r * 0.5, 0, Math.sin(a) * r * 0.5], [Math.cos(a) * r, 0.1, Math.sin(a) * r], [Math.cos(a) * r * 1.5, 0.19 - r * 0.3, Math.sin(a) * r * 1.5]], u => 0.02 + 0.012 * u, u => u > 0.7 ? 0xfff2d8 : 0xffffff, 5, 1, 4)]; }));
        const pon = (g, n, ok, C, s0, s1, R_, op = {}) => add(g, LAM(op), sit(N(n), ok, R_).map(([x, z]) => ({ x, y: S.H(x, z) - 0.015, z, s: en(s0, s1), ry: rr() * TAU, rx: en(-0.2, 0.2), rz: en(-0.2, 0.2), c: C[Math.floor(rr() * C.length)] }))), ro = (x, z, r) => r > 0.4;
        pon(es, 110, ro, [0xd07a1e, 0xb8562a, 0xd9b04a, 0x8a5fa0, 0xa33a2a], 0.7, 1.7, 56); pon(co, 130, ro, [0xc76a2a, 0xb98a4a, 0xd0563a, 0xa87a4e], 0.7, 1.6, 56); pon(an, 60, ro, [0xffffff], 0.9, 1.7, 52, { va: 0.6 }); pon(er, 130, ro, [0xffffff, 0x9a6a8a, 0x6a4a3a], 0.8, 1.4, 54); pon(et, 46, (x, z, r) => r < 0.8, [0xd5391c, 0xe06a1e, 0xb3231c, 0xc79a4a], 0.9, 1.7, 46);
      },
      () => {   // ánforas y un ancla vieja, medio enterradas
        const an = tinta(new T.LatheGeometry([[0.0, 0], [0.05, 0.02], [0.16, 0.25], [0.21, 0.5], [0.2, 0.72], [0.09, 0.86], [0.07, 1.02], [0.1, 1.06], [0.07, 1.06], [0.05, 0.9]].map(q => new T.Vector2(...q)), 16), 0xa87044), as = [1, -1].map(e => [tubo([[e * 0.07, 1.0, 0], [e * 0.2, 0.98, 0], [e * 0.23, 0.86, 0], [e * 0.18, 0.72, 0]], () => 0.022, 0x9c663c, 6)]), g = junta([[an], ...as]), [cx, cz] = i ? [6, 8] : [-3, 6], L = [];
        for (let k = 0; k < 9; k++) { const x = cx + en(-2.6, 2.6), z = cz + en(-2.6, 2.6); L.push({ x, y: S.H(x, z) + 0.1, z, rx: Math.PI / 2 + en(-0.25, 0.1), ry: rr() * TAU, s: en(0.75, 1.05), c: k % 3 ? 0xffffff : 0xb9a890 }); } add(g, LAM({}, { side: T.DoubleSide }), L);
        const h = 0x5b4636, A = junta([[tinta(cy(0.055, 2.2, 10), h), 0, 1.1, 0], [tinta(cy(0.045, 1.5, 8), h), 0, 1.95, 0, Math.PI / 2], [tubo([[-0.85, 0.55, 0], [-0.55, 0.16, 0], [0, 0, 0], [0.55, 0.16, 0], [0.85, 0.55, 0]], () => 0.06, h, 8)], [tinta(new T.TorusGeometry(0.15, 0.03, 8, 18), h), 0, 2.3, 0]]), m = new T.Mesh(A, LAM({ gr: 2 })), x = cx + (i ? 4 : -4.5), z = cz + 1; m.position.set(x, S.H(x, z) - 0.1, z); m.rotation.set(0.95, 0.7, 0.1); S.g.add(m);
      },
      () => fauna(S, azar(31 + i * 97)),
      () => { S.listo = true; },
    ]; if (P) E.splice(0, E.length, E[0], E[1], E[3], E[5], ...P.pasos(S, { ...KIT, add, sit }), E[7], E[8]);
    COLA.push(...E); return S;
  }

  // =====================================================================================
  //  LOS ANIMALES. Van con la hora; x, z desde el centro del sitio
  // =====================================================================================
  const BIC = {   // los que se apuntan al verlos de cerca: dibujo, nombre, puntos y a qué distancia
    delfin: ['', 'DELFINES', 300, 13], rorcual: ['', 'RORCUAL COMÚN', 500, 26], manta: ['', 'MANTA', 300, 11], caballito: ['', 'CABALLITO DE MAR', 250, 3.2], tortuga: ['', 'TORTUGA', 250, 9], pulpo: ['', 'PULPO', 200, 4.5], morena: ['', 'MORENA', 200, 4.5], mero: ['', 'MERO', 150, 7], medusa: ['', 'MEDUSA', 100, 5] };
  const GEO = {}, geo = (k, f) => GEO[k] ||= f(), MATS = {}, mat_ = (k, f) => MATS[k] ||= f();
  const sA = new T.Color(), sB = new T.Color(), mez = (a, b, u) => sA.set(a).lerp(sB.set(b), clamp(u, 0, 1)).getHex();
  function fauna(S, r) {
    const H = S.H, en = (a, b) => a + (b - a) * r(), top = S.M.map(([x, z, R_]) => [x, H(x, z), z, R_]), N = n => Math.round(n * L_);
    // los bancos: geometría, cuántos, largo, cómo se mueve el centro y lo anchos que van
    const ban = (k, gf, n, L0, L1, cen, an, v, op = {}) => { const m = new T.InstancedMesh(geo(k, gf), mat_(k, () => PHO({ pez: op.pez || [0.05, 5, 9] }, { side: T.DoubleSide })), n), q = []; m.frustumCulled = false; for (let i = 0; i < n; i++) { const a = r() * TAU, R_ = Math.cbrt(r()); q.push({ a, r: R_, y: (r() * 2 - 1) * Math.sqrt(1 - R_ * R_ * 0.8), s: L0 + (L1 - L0) * r(), f: r() * TAU, w: 0.75 + 0.5 * r(), x: NaN, y0: 0, z: 0, ex: 0, ey: 0, ez: 0, h: 0, p: 0 }); } S.g.add(m); S.ani.push({ t: 'ban', m, q, cen, an, v, pz: k }); };
    const ronda = (cx, cz, A, B, w, f, y) => (t, o) => { const a = w * t + f; o.x = cx + A * Math.cos(a); o.z = cz + B * Math.sin(a + 0.4 * Math.sin(a)); o.y = Math.max(y + 1.2 * Math.sin(a * 1.7), H(o.x, o.z) + 2); return o; }, quieto = (x, y, z) => (t, o) => { o.x = x + Math.sin(t * 0.07) * 1.5; o.y = y + Math.sin(t * 0.11) * 0.4; o.z = z + Math.cos(t * 0.06) * 1.5; return o; };
    const cast = () => pez({ a: 0.2, g: 0.075, cola: 0.2, hor: 0.75, na: 8, nz: 9, col: (u, y, f) => f ? 0x2a1c1c : mez(0x3a2620, 0x5d4030, 0.5 - y * 0.5) });
    const sarg = () => pez({ a: 0.24, g: 0.075, cola: 0.17, hor: 0.6, na: 10, nz: 13, col: (u, y, f) => f ? 0x8d8a7a : u > 0.82 && u < 0.93 ? 0x1b1a19 : u > 0.2 && u < 0.26 ? 0x4a4640 : mez(0xcfc9b4, 0x8b8468, 0.5 + y * 0.5) });
    const salp = () => pez({ a: 0.15, g: 0.07, cola: 0.15, hor: 0.6, na: 14, nz: 10, col: (u, y, f) => f ? 0x9b9660 : Math.sin(y * 13) > 0.35 ? 0xd8a92e : mez(0xb9beb0, 0x6f7a62, 0.5 + y * 0.6) });
    const barr = () => pez({ a: 0.075, g: 0.045, cola: 0.13, hor: 0.6, na: 8, nz: 13, morro: 0.55, col: (u, y, f) => f ? 0x7c8480 : y > 0.35 ? 0x5b665f : Math.sin(u * 60) > 0.5 && y > -0.2 ? 0x8d958c : 0xcfd5cf });
    const sard = () => pez({ a: 0.1, g: 0.045, cola: 0.13, na: 6, nz: 7, dor: 0, ojo: 0, col: (u, y, f) => f ? 0x9fb0ae : y > 0.25 ? 0x3f6a78 : 0xe4ecea });
    const fred = () => pez({ a: 0.13, g: 0.055, cola: 0.12, hor: 0.2, na: 10, nz: 12, col: (u, y, f) => f ? 0xd2662a : u < 0.3 ? 0x2f58a8 : y > 0.45 ? 0x3d8a4a : y > -0.1 ? 0xd8552a : 0x5a9a6a });
    const anth = () => pez({ a: 0.19, g: 0.07, cola: 0.24, hor: 0.85, na: 8, nz: 10, col: (u, y, f) => f ? 0xe8743c : y < -0.4 ? 0xe9b05a : mez(0xd9502a, 0xe06a6a, u) });
    // los que se pescan con el fusil (fusil.js), además de los espetones, los sargos y las salpas
    const dora = () => pez({ a: 0.2, g: 0.075, cola: 0.17, hor: 0.62, na: 12, nz: 14, morro: 0.55, col: (u, y, f) => f ? 0x7d8688 : u > 0.13 && u < 0.19 && y > 0.1 ? 0xe8b83a
      : u > 0.24 && u < 0.31 && y > 0.05 && y < 0.7 ? 0x2a2624 : mez(0xe6eaea, 0x6f7d80, 0.42 + y * 0.55) });
    const llam = () => pez({ a: 0.135, g: 0.05, cola: 0.23, hor: 0.88, na: 12, nz: 16, morro: 0.42, col: (u, y, f) => f ? 0x2b86a8 : y > 0.35 ? 0x1c7f9c
      : h2(Math.round(u * 22), Math.round(y * 6)) > 0.86 ? 0x2c6f8c : mez(0xe6e08a, 0x4fae8c, 0.5 + y) });
    const atun = () => pez({ a: 0.15, g: 0.105, cola: 0.21, hor: 0.92, na: 12, nz: 15, ojo: 0.014, morro: 0.8, col: (u, y, f) => f ? 0x2c3742 : y > 0.15 ? 0x14263c : mez(0xdfe6e8, 0x8fa0aa, 0.5 + y) });
    const uno = (g, m, k, f, ex = {}) => { const o = new T.Mesh(g, m); o.frustumCulled = false; S.g.add(o); S.ani.push({ t: 'uno', m: o, k, f, ...ex }); return o; };
    // delfines
    const gd = geo('delf', () => {
      const pr = u => u < 0.09 ? 0.045 + 0.2 * u : u < 0.17 ? lerp(0.063, 0.15, smooth(0.09, 0.17, u)) : 0.15 + 0.085 * Math.sin(Math.PI * clamp((u - 0.17) / 0.5, 0, 1)) - 0.12 * smooth(0.5, 1, u);
      const L = [[seccs(18, 26, u => (u === 0 || u === 1 ? 0.004 : 1) * pr(u) * (1 - 0.55 * smooth(0.6, 1, u)), u => (u === 0 || u === 1 ? 0.004 : 1) * pr(u) * (1 + 0.12 * smooth(0.6, 1, u)), u => 1.15 - 2.3 * u, u => -0.035 * smooth(0.17, 0.08, u), (u, y) => y > 0.2 ? 0x3f4a52 : y > -0.35 ? 0x7d8a90 : 0xd9dedb)]], al = (V, I) => [plano(V, I, 0x3f4a52)];
      L.push(al([[0, 0.2, 0.2], [0, 0.33, 0.0], [0, 0.42, -0.14], [0, 0.32, -0.1], [0, 0.2, -0.14]], [0, 1, 4, 1, 3, 4, 1, 2, 3])); for (const e of [1, -1]) L.push(al([[e * 0.13, -0.06, 0.55], [e * 0.3, -0.16, 0.38], [e * 0.42, -0.22, 0.2], [e * 0.28, -0.17, 0.26], [e * 0.13, -0.09, 0.36]], [0, 1, 4, 1, 3, 4, 1, 2, 3]), al([[0, 0, -1.0], [e * 0.18, 0, -1.16], [e * 0.34, 0, -1.36], [e * 0.14, 0, -1.3], [0, 0, -1.24]], [0, 1, 4, 1, 3, 4, 1, 2, 3]), [tinta(bola(0.018, 6, 5), 0x0a0b0c), e * 0.118, 0.03, 0.79]); return junta(L);
    });
    const md = mat_('delf', () => PHO({ cab: 1 }, { side: T.DoubleSide, shininess: 60 }));
    const mr = mat_('rorc', () => PHO({ cab: 2 }, { side: T.DoubleSide, shininess: 45 })), pasa = { delfin: f => uno(gd, md, 'delfin', f), rorcual: f => uno(CETAMOD.rorcual(), mr, 'rorcual', f) };
    if (S.P) { S.P.peces(S, { pasa, ban, ronda, quieto, N, top, cast, sarg, salp, barr, sard, fred, dora, llam, atun }); return; }
    ban('dora', dora, N(16), 0.36, 0.56, ronda(3, 2, 11, 14, -0.04, 1, -15), [2.8, 0.9, 2.8], 0.14, { pez: [0.045, 5, 6] }); ban('llam', llam, N(12), 0.7, 1.05, ronda(0, 0, 21, 17, 0.08, 2, -5), [3.2, 0.9, 3.2], 0.2, { pez: [0.05, 4.5, 7] });
    ban('atun', atun, N(8), 1.2, 1.7, ronda(0, -2, 27, 25, -0.09, 5, -10), [4, 1.1, 4], 0.16, { pez: [0.03, 4, 8] });
    for (const [k, n] of [[0, 90], [1, 80], [2, 90], [3, 60]]) { const q = top[k]; ban('cast', cast, N(n), 0.11, 0.17, quieto(q[0], q[1] + 2.6, q[2]), [q[3] * 0.42, 1.7, q[3] * 0.42], 0.09, { pez: [0.05, 5, 8] }); }
    { const a = top[1], b = top[2]; ban('anth', anth, N(80), 0.1, 0.16, quieto(a[0] + 3, a[1] + 1.1, a[2] - 2), [3.2, 0.9, 3.2], 0.1); ban('anth', anth, N(70), 0.1, 0.16, quieto(b[0] - 3, b[1] + 1.1, b[2] + 4), [3, 0.8, 3], 0.12); }
    ban('sarg', sarg, N(46), 0.26, 0.4, ronda(0, 0, 13, 11, 0.045, 0, -15), [3.2, 1.3, 3.2], 0.16); ban('salp', salp, N(70), 0.24, 0.34, ronda(4, -3, 19, 15, -0.05, 2, -16.4), [3.4, 0.9, 3.4], 0.2); ban('barr', barr, N(26), 0.7, 1.0, ronda(-2, 4, 20, 20, 0.05, 4, -8.5), [4.2, 1.2, 4.2], 0.18, { pez: [0.035, 4, 5] });
    ban('sard', sard, N(260), 0.11, 0.15, ronda(0, 0, 24, 18, 0.06, 1, -6.5), [3.6, 1.7, 3.6], 0.42, { pez: [0.06, 5, 14] }); ban('fred', fred, N(34), 0.16, 0.24, quieto(top[0][0], top[0][1] + 0.7, top[0][2]), [7, 0.7, 7], 0.05);
    for (let i = 0; i < 4; i++) uno(gd, md, 'delfin', (t, o) => { const a = 0.155 * t + S.i - i * 0.085, e = i * 1.3; o.x = (22 + 3 * Math.sin(a * 0.31)) * Math.cos(a) + 1.2 * Math.sin(e * 2); o.z = (17 + 5 * Math.sin(a * 0.23)) * Math.sin(a) + 1.4 * Math.cos(e * 3); o.y = -7.2 + 3.6 * Math.sin(a * 2.3) + 0.8 * Math.sin(e + t * 0.4); o.s = i === 3 ? 0.72 : 1.05; return o; });
    // el rorcual común, que da la vuelta por lo hondo, alrededor del sitio (cetaceos-modelo.js)
    uno(CETAMOD.rorcual(), mr, 'rorcual', (t, o) => {
      const a = 0.052 * t + S.i * 2 + 1.4;
      o.x = (33 + 4 * Math.sin(a * 0.7)) * Math.cos(a);
      o.z = 31 * Math.sin(a);
      o.y = Math.max(-9 + 2.6 * Math.sin(a * 1.6), H(o.x, o.z) + 3.4);
      o.s = 7.4;
      return o;
    });
    // mantas
    const gm = geo('manta', () => {
      const nx = 26, nz = 14, p = [], c = [], I = [], C = new T.Color(), pt = (s, w, e) => { const a = Math.abs(s), le = 0.52 - 0.5 * Math.pow(a, 1.35), te = -0.52 + 0.38 * Math.pow(a, 0.75), th = 0.13 * Math.pow(1 - a, 1.3) * Math.sin(Math.PI * Math.pow(w, 0.7)); return [s * 1.35, e * th * (e < 0 ? 0.7 : 1), lerp(le, te, w)]; };
      for (const e of [1, -1]) { const b = p.length / 3; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const s = i / nx * 2 - 1, w = j / nz; p.push(...pt(s, w, e)); C.set(e > 0 ? Math.abs(s) > 0.16 && Math.abs(s) < 0.42 && w > 0.12 && w < 0.3 ? 0x9a9c92 : 0x2b2a2a : Math.abs(s) > 0.75 ? 0x6d6a62 : 0xe4e0d2); c.push(C.r, C.g, C.b); } for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const A = b + i * (nz + 1) + j, B = A + nz + 1; e > 0 ? I.push(A, A + 1, B, B, A + 1, B + 1) : I.push(A, B, A + 1, B, B + 1, A + 1); } }
      return junta([[malla(p, c, I)], [tubo([[0, 0.02, -0.45], [0, 0.03, -0.9], [0.02, 0.0, -1.6]], u => 0.022 * (1 - u) + 0.003, 0x2b2a2a, 5)], ...[1, -1].map(e => [tubo([[e * 0.17, 0, 0.48], [e * 0.19, -0.02, 0.66], [e * 0.13, -0.05, 0.78]], u => 0.045 * (1 - 0.6 * u), 0x2b2a2a, 6, 0.5)])]);
    });
    for (let i = 0; i < 2; i++) uno(gm, mat_('manta' + i, () => PHO({ ala: 1, f: i * 2 }, { side: T.DoubleSide, shininess: 20 })), 'manta', (t, o) => { const a = -0.062 * t + i * 2.6 + S.i * 2; o.x = 17 * Math.cos(a) - 2; o.z = 14 * Math.sin(a) + 2; o.y = Math.max(-12.2 + i * 1.6 + 1.6 * Math.sin(a * 2.2), H(o.x, o.z) + 1.6); o.s = 1.25 - i * 0.2; return o; });
    // tortuga
    const gt = geo('tort', () => {
      const sh = bola(0.5, 20, 12); sh.scale(0.82, 0.38, 1); const L = [[tinta(sh, (x, y, z) => y < -0.03 ? 0xd9c48c : Math.abs(Math.sin(x * 9)) < 0.22 || Math.abs(Math.sin(z * 8 + 0.5)) < 0.2 ? 0xb08a4a : 0x5f4526)], [tinta(bola(0.12, 12, 9), 0x7d6238), 0, 0.03, 0.62, 0, 0, 0, [0.9, 0.85, 1.25]]], al = (V, I) => [plano(V, I, (x, y, z) => h2(Math.round(x * 12), Math.round(z * 12)) > 0.5 ? 0x6a5230 : 0x8f7646)];
      for (const e of [1, -1]) L.push(al([[e * 0.3, -0.02, 0.36], [e * 0.52, 0, 0.42], [e * 0.86, 0, 0.2], [e * 0.98, 0, -0.06], [e * 0.66, 0, 0.1], [e * 0.34, -0.02, 0.14]], [0, 1, 5, 1, 4, 5, 1, 2, 4, 2, 3, 4]), al([[e * 0.26, -0.03, -0.34], [e * 0.46, 0, -0.5], [e * 0.4, 0, -0.68], [e * 0.2, -0.03, -0.46]], [0, 1, 3, 1, 2, 3]), [tinta(bola(0.018, 6, 5), 0x0a0a0a), e * 0.09, 0.06, 0.7]); return junta(L);
    });
    uno(gt, mat_('tort', () => PHO({ ala: 2 }, { side: T.DoubleSide, shininess: 14 })), 'tortuga', (t, o) => { const a = 0.048 * t + 1 + S.i * 3; o.x = 11 * Math.cos(a) + 3; o.z = 9 * Math.sin(a * 1.3); o.y = Math.max(-10.5 + 2.6 * Math.sin(a * 1.9), H(o.x, o.z) + 1.3); o.s = 0.95; return o; });
    // meros
    const ge = geo('mero', () => pez({ a: 0.19, g: 0.12, cola: 0.13, hor: 0.05, na: 16, nz: 18, ojo: 0.02, morro: 0.6, col: (u, y, f) => f ? 0x57402a : h2(Math.round(u * 16), Math.round(y * 5)) > 0.72 ? 0xb99a68 : y < -0.55 ? 0xa9824f : 0x5e432b })), me = mat_('mero', () => PHO({ pez: [0.05, 4, 3], uno: 1 }, { side: T.DoubleSide, shininess: 10 }));
    for (let i = 0; i < 2; i++) { const q = top[i * 3 + 1]; uno(ge, me, 'mero', (t, o) => { const a = 0.05 * t + i * 2; o.x = q[0] + Math.cos(a) * (q[3] * 0.75); o.z = q[2] + Math.sin(a) * (q[3] * 0.75); o.y = H(o.x, o.z) + 0.75; o.s = 1.15; return o; }); }
    // caballitos de mar: agarrados por la cola a una gorgonia, balanceándose
    const gc = geo('caba', () => {
      const c1 = u => Math.sin(u * 70) > 0.2 ? 0xffffff : 0xcfae84, L = [[tubo([[0, 0.98, 0.0], [0, 0.93, -0.06], [0, 0.8, -0.07], [0, 0.62, 0.0], [0, 0.44, 0.02], [0, 0.28, -0.04], [0, 0.12, -0.08], [0, 0.03, -0.02], [0, 0.05, 0.05], [0, 0.11, 0.04]], u => 0.03 + 0.075 * Math.exp(-(((u - 0.42) / 0.17) ** 2)) + 0.02 * Math.exp(-(((u - 0.12) / 0.1) ** 2)) - 0.02 * smooth(0.6, 1, u), c1, 9)], [tinta(bola(0.062, 10, 8), 0xffffff), 0, 0.98, 0.035, 0, 0, 0, [0.8, 0.95, 1.2]], [tubo([[0, 0.965, 0.07], [0, 0.93, 0.14], [0, 0.905, 0.205]], u => 0.022 - 0.006 * Math.sin(u * 3), 0xf2dcb8, 7)], [tubo([[0, 1.02, 0.02], [0, 1.09, 0.0]], u => 0.02 * (1 - u) + 0.012, 0xffffff, 5)], [plano([[0, 0.72, -0.1], [0, 0.7, -0.21], [0, 0.56, -0.19], [0, 0.52, -0.07]], [0, 1, 2, 0, 2, 3], 0xf5e2b8)]];
      for (const e of [1, -1]) L.push([tinta(bola(0.016, 7, 6), 0x0c0a08), e * 0.05, 0.99, 0.06], [plano([[e * 0.035, 0.95, 0], [e * 0.1, 0.96, -0.05], [e * 0.035, 0.9, -0.05]], [0, 1, 2], 0xf5e2b8)]); return junta(L);
    });
    const col = [0xe0a02a, 0xc4622a, 0xd9b45a, 0x9a5a32, 0xd8842a, 0xb0482a], ds = [...(S.gor || [])].sort((a, b) => Math.hypot(...a) - Math.hypot(...b)), sg = []; for (const q of ds) { if (sg.length >= 9) break; if (sg.every(p => Math.hypot(p[0] - q[0], p[1] - q[1]) > 4)) sg.push(q); } S.cab = sg;
    sg.forEach(([x, z], i) => { const y = H(x, z) + 0.3 + 0.2 * r(), f = r() * TAU, dx = Math.cos(f) * 0.3, dz = Math.sin(f) * 0.3; uno(gc, mat_('caba' + i % 6, () => PHO({}, { color: col[i % 6], side: T.DoubleSide, shininess: 18 })), 'caballito', (t, o) => { o.x = x + dx + 0.05 * Math.sin(t * 0.8 + f); o.z = z + dz; o.y = y + 0.05 * Math.sin(t * 0.9 + f * 2); o.s = 0.34; o.h = f + 0.5 * Math.sin(t * 0.3 + f); o.rz = 0.16 * Math.sin(t * 0.8 + f); return o; }, { fijo: 1 }); });
    // pulpo
    const gp = geo('pulpo', () => {
      const c1 = (u, v) => Math.sin(u * 40 + v * 9) > 0.3 ? 0xa5623c : 0x7e4327, L = [[tinta(bola(0.2, 16, 12), (x, y, z) => h2(Math.round(x * 30), Math.round((y + z) * 30)) > 0.6 ? 0xb87a50 : 0x8a4a2c), 0, 0.32, -0.2, -0.7, 0, 0, [0.85, 0.8, 1.35]], [tinta(bola(0.12, 12, 9), 0x8a4a2c), 0, 0.17, 0.02]];
      for (const e of [1, -1]) L.push([tinta(bola(0.036, 8, 6), 0xe0c070), e * 0.085, 0.27, 0.05], [tinta(bola(0.02, 6, 5), 0x0a0a0a), e * 0.108, 0.275, 0.065]);
      for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * TAU, b = a + 0.5 * (k % 2 ? 1 : -1), l = 0.62 + 0.18 * h2(k, 9); L.push([tubo([[Math.sin(a) * 0.08, 0.12, Math.cos(a) * 0.08], [Math.sin(a) * l * 0.45, 0.1, Math.cos(a) * l * 0.45], [Math.sin(b) * l * 0.85, 0.03, Math.cos(b) * l * 0.85], [Math.sin(b + 0.5) * l, 0.05, Math.cos(b + 0.5) * l], [Math.sin(b + 0.8) * l * 0.88, 0.07, Math.cos(b + 0.8) * l * 0.88]], u => 0.05 * (1 - u) + 0.008, c1, 7)]); } return junta(L);
    });
    { const q = top[S.i ? 6 : 1], x = q[0] + (S.i ? 2 : 4), z = q[2] - 3; uno(gp, mat_('pulpo', () => LAM({ va: 0.12 })), 'pulpo', (t, o) => { const u = t % 46, w = smooth(20, 30, u) - smooth(38, 46, u); o.x = x + 2.4 * w; o.z = z - 1.2 * w; o.y = H(o.x, o.z) + 0.02 + 0.9 * Math.sin(Math.PI * w); o.s = 1 + 0.03 * Math.sin(t * 1.7); o.h = 0.8 + w; return o; }, { fijo: 1 }); }
    // morenas, asomadas a su agujero
    const go = geo('moren', () => { const c1 = (u, v) => h2(Math.round(u * 44), Math.round(v * 9)) > 0.62 ? 0xd9b64a : 0x4a2f1c; return junta([[tubo([[0, -0.3, -0.5], [0, -0.05, -0.3], [0, 0.16, -0.05], [0, 0.26, 0.22], [0, 0.27, 0.42], [0, 0.25, 0.55]], u => 0.075 - 0.02 * smooth(0.8, 1, u) - 0.035 * smooth(0.96, 1, u), c1, 10)], [tubo([[0, 0.2, 0.36], [0, 0.17, 0.46], [0, 0.18, 0.55]], u => 0.032 - 0.014 * u, 0x5a3a22, 7)], ...[1, -1].map(e => [tinta(bola(0.014, 6, 5), 0xf0efe4), e * 0.05, 0.3, 0.47])]); });
    for (const [k, a] of [[0, 2.2], [3, 0.4]]) { const q = top[k], x = q[0] + Math.sin(a) * q[3] * 0.62, z = q[2] + Math.cos(a) * q[3] * 0.62; uno(go, mat_('moren', () => LAM({})), 'morena', (t, o) => { o.x = x; o.z = z; o.y = H(x, z) + 0.1; o.s = 1.25; o.h = a + 0.35 * Math.sin(t * 0.5 + k); o.rz = 0.08 * Math.sin(t * 0.9); return o; }, { fijo: 1 }); }
    // medusas pardas («huevo frito»), a media agua
    const gj = geo('medu', () => { const L = [[tinta(new T.SphereGeometry(0.2, 20, 8, 0, TAU, 0, 1.35), (x, y, z) => Math.hypot(x, z) < 0.09 ? 0xd98a2e : 0xe6d3a2), 0, 0, 0, 0, 0, 0, [1, 0.55, 1]]]; for (let k = 0; k < 14; k++) { const a = k * 2.4, q = 0.03 + 0.1 * Math.sqrt(k / 14); L.push([tubo([[Math.cos(a) * q, 0.03, Math.sin(a) * q], [Math.cos(a) * q * 1.1, -0.1, Math.sin(a) * q * 1.1], [Math.cos(a + 0.3) * q * 1.2, -0.2 - 0.05 * (k % 3), Math.sin(a + 0.3) * q * 1.2]], () => 0.011, u => u > 0.8 ? 0x8a5ab0 : 0xd9b87a, 5)]); } return junta(L); }), mj = mat_('medu', () => LAM({}, { side: T.DoubleSide, transparent: true, opacity: 0.86 }));
    for (let i = 0; i < 7; i++) { const a = r() * TAU, R_ = en(5, 24), f = r() * 9; uno(gj, mj, 'medusa', (t, o) => { const p = Math.sin(t * 1.9 + f), s = i % 3 ? 1 : 1.6; o.x = Math.cos(a) * R_ + 2 * Math.sin(t * 0.03 + f); o.z = Math.sin(a) * R_ + 2 * Math.cos(t * 0.035 + f); o.y = -7 - 3 * Math.sin(f) + 1.4 * Math.sin(t * 0.09 + f); o.sx = s * (1 + 0.1 * p); o.sy = s * (1 - 0.16 * p); o.s = s; o.rz = 0.2 * Math.sin(f + t * 0.1); o.h = f; return o; }, { fijo: 1 }); }
  }

  // =====================================================================================
  //  EL AGUA: el fondo de color, la superficie vista desde abajo, los rayos de sol, lo que flota y las burbujas
  // =====================================================================================
  const cielo = new T.Mesh(new T.SphereGeometry(150, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: { uF }, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vD; uniform vec3 uF; void main(){ vec3 d = normalize(vD); vec3 c = mix(uF, uF * vec3(0.5, 0.62, 0.72), smoothstep(0.0, -0.9, d.y)); c = mix(c, uF * 1.25 + vec3(0.10, 0.15, 0.13), smoothstep(0.05, 0.95, d.y)); c += vec3(0.30, 0.32, 0.24) * pow(max(dot(d, normalize(vec3(0.35, 1.0, 0.25))), 0.0), 14.0); gl_FragColor = vec4(c, 1.0); }' })); cielo.renderOrder = -10; cielo.frustumCulled = false; sc.add(cielo);
  const sup = new T.Mesh(new T.PlaneGeometry(260, 260), new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uT, uF, tN: U.tNrm, uD: { value: 0.036 } }, vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP; uniform float uT; uniform vec3 uF; uniform float uD; uniform sampler2D tN; void main(){ vec3 V = vP - cameraPosition; float D = length(V); V /= D; vec2 n = texture2D(tN, vP.xz * 0.045 + uT * vec2(0.012, 0.008)).xy + texture2D(tN, vP.xz * 0.13 - uT * vec2(0.016, 0.02)).xy + texture2D(tN, vP.xz * 0.41 + uT * vec2(-0.03, 0.022)).xy * 0.6 - 1.3;
      float c = V.y + dot(n, normalize(V.xz + 1e-4)) * 0.34 + n.x * 0.10; float w = smoothstep(0.60, 0.74, c); vec3 re = uF * (0.72 + 0.5 * n.y); vec3 ci = vec3(0.74, 0.92, 0.95) + 0.35 * pow(max(dot(normalize(vec3(V.x + n.x * 0.3, V.y, V.z + n.y * 0.3)), normalize(vec3(0.35, 1.0, 0.25))), 0.0), 40.0);
      vec3 k = mix(re, ci, w) + smoothstep(0.55, 0.62, c) * (1.0 - smoothstep(0.62, 0.72, c)) * 0.10; float f = 1.0 - exp(-uD * uD * D * D * 0.55); vec3 le = mix(uF, uF * 1.25 + vec3(0.10, 0.15, 0.13), smoothstep(0.05, 0.95, V.y)); gl_FragColor = vec4(mix(k, le, max(f, smoothstep(0.16, 0.0, V.y))), 1.0); }` })); sup.rotation.x = Math.PI / 2; sup.frustumCulled = false; sc.add(sup);
  const rayos = [];
  { const tx = canvasTex(64, 256, (c, w, h) => { const im = c.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / w * 2 - 1, v = j / h, q = (Math.exp(-u * u * 7) * 0.7 + 0.3 * Math.exp(-((u - 0.3) ** 2) * 60)) * (1 - Math.abs(u)) * Math.pow(1 - v, 1.3) * smooth(0, 0.04, v); im.data.set([255, 255, 255, q * 255], (j * w + i) * 4); } c.putImageData(im, 0, 0); });
    for (let i = 0; i < (IS_MOBILE ? 6 : 11); i++) { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: tx, color: 0xcfeee2, transparent: true, opacity: 0.1, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = 4; m.userData = { a: i * 2.4, r: 5 + 15 * h2(i, 2), w: 1.2 + 2.2 * h2(i, 4), f: i * 1.9 }; sc.add(m); rayos.push(m); } }
  const punto = (n, mapa, op) => {
    const g = new T.BufferGeometry(), p = new Float32Array(n * 3), s = new Float32Array(n); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aS', new T.BufferAttribute(s, 1));
    const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uS: { value: 800 }, tM: { value: mapa } }, vertexShader: 'attribute float aS; uniform float uS; varying float vF; void main(){ vec4 v = modelViewMatrix * vec4(position, 1.0); vF = exp(-0.0016 * dot(v.xyz, v.xyz)) * step(0.0001, aS); gl_Position = projectionMatrix * v; gl_PointSize = aS * uS / max(0.3, -v.z); }',
      fragmentShader: `uniform sampler2D tM; varying float vF; void main(){ vec4 c = texture2D(tM, gl_PointCoord); gl_FragColor = vec4(c.rgb, c.a * vF * ${op.toFixed(2)}); if (gl_FragColor.a < 0.01) discard; }` })); m.frustumCulled = false; m.renderOrder = 5; sc.add(m); return { m, p, s, n };
  };
  const halo = (c, x, y, r0, r1, P) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); for (const [u, k] of P) g.addColorStop(u, k); c.fillStyle = g; c.fillRect(0, 0, 64, 64); };
  const NV = IS_MOBILE ? 170 : 340, nieve = punto(NV, canvasTex(32, 32, c => halo(c, 16, 16, 0, 15, [[0, 'rgba(255,250,225,1)'], [1, 'rgba(255,250,225,0)']])), 0.5); for (let i = 0; i < NV; i++) { nieve.p.set([h2(i, 1) * 24, h2(i, 2) * 24, h2(i, 3) * 24], i * 3); nieve.s[i] = 0.012 + 0.022 * h2(i, 4); } nieve.o = nieve.p.slice();
  const NB = IS_MOBILE ? 320 : 640, bur = punto(NB, canvasTex(64, 64, c => { halo(c, 32, 32, 14, 30, [[0, 'rgba(210,245,250,.12)'], [0.75, 'rgba(225,250,252,.42)'], [0.93, 'rgba(255,255,255,.95)'], [1, 'rgba(255,255,255,0)']]); halo(c, 23, 20, 0, 9, [[0, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']]); }), 0.95); bur.v = new Float32Array(NB * 3); let nb = 0;
  function burb(x, y, z, n = 8, k = 1) { for (let i = 0; i < n; i++) { const j = nb = (nb + 1) % NB, s = (0.02 + 0.06 * Math.random() ** 2) * k; bur.p.set([x + (Math.random() - 0.5) * 0.16, y + (Math.random() - 0.5) * 0.14, z + (Math.random() - 0.5) * 0.16], j * 3); bur.s[j] = s; bur.v.set([(Math.random() - 0.5) * 0.5, 0.55 + s * 9 + Math.random() * 0.3, (Math.random() - 0.5) * 0.5], j * 3); } }

  // =====================================================================================
  //  CADA FOTOGRAMA
  // =====================================================================================
  const o1 = {}, o2 = {}, M4 = new T.Matrix4(), Qq = new T.Quaternion(), Eu = new T.Euler(0, 0, 0, 'YXZ'), Vp = V3(), Vs = V3();
  let calma = 1;   // a qué ritmo nadan los bancos: 1 el suyo
  const ritmo = v => { calma = v; };
  function tick(dt, t, BZ) {   // BZ: buzos cerca, [x, y, z] del mundo, para que los peces se aparten
    const S = act; if (!S) return; uT.value = t % 3600; const C = camera.position, cx = C.x - S.X, cz = C.z - S.Z, k = clamp(-C.y / 20, 0, 1); const k2 = clamp((-C.y - 20) / 32, 0, 1);   // de 20 metros para abajo, cada vez más azul y más oscuro
    uF.value.set(...[0, 1, 2].map(i => lerp(lerp(F0[i], F1[i], k), F2[i], k2) / 255)); sc.fog.color.setRGB(uF.value.x, uF.value.y, uF.value.z, T.SRGBColorSpace);
    cielo.position.copy(C); sup.position.set(C.x, 0, C.z); sol.intensity = 2.5 - 0.7 * k - 0.8 * k2; sol.position.set(C.x + 7, C.y + 20, C.z + 5); sol.target.position.copy(C); sol.target.updateMatrixWorld();
    for (const m of rayos) { const u = m.userData, q = 0.5 + 0.5 * Math.sin(t * 0.33 + u.f), x = C.x + Math.cos(u.a + t * 0.01) * u.r, z = C.z + Math.sin(u.a + t * 0.01) * u.r; m.position.set(x - 3.2, -9.5, z - 2.3); m.scale.set(u.w * (0.8 + 0.4 * q), 20, 1); m.rotation.set(0, Math.atan2(C.x - x, C.z - z), 0.33, 'YXZ'); m.material.opacity = (0.05 + 0.13 * q) * (1 - 0.35 * k); }
    { const N = nieve; for (let i = 0; i < N.n; i++) { for (let j = 0; j < 3; j++) { const c = j ? j === 1 ? C.y : C.z : C.x, v = N.o[i * 3 + j] + (j === 1 ? -t % 2400 * 0.05 : 0.12 * Math.sin(t * 0.3 + i)) - c; N.p[i * 3 + j] = c + ((v % 24) + 24) % 24 - 12; } if (N.p[i * 3 + 1] > -0.1) N.p[i * 3 + 1] = -500; } N.m.geometry.attributes.position.needsUpdate = true; N.m.material.uniforms.uS.value = bur.m.material.uniforms.uS.value = renderer.domElement.height / (2 * Math.tan(camera.fov * DEG / 2)); }
    for (let i = 0; i < NB; i++) if (bur.s[i] > 0) { const j = i * 3; bur.p[j] += (bur.v[j] + Math.sin(t * 7 + i) * 0.16) * dt; bur.p[j + 1] += bur.v[j + 1] * dt; bur.p[j + 2] += (bur.v[j + 2] + Math.cos(t * 6 + i) * 0.16) * dt; bur.v[j] *= 1 - dt; bur.v[j + 2] *= 1 - dt; bur.s[i] *= 1 + dt * 0.05; if (bur.p[j + 1] > -0.05) bur.s[i] = 0; } bur.m.geometry.attributes.position.needsUpdate = bur.m.geometry.attributes.aS.needsUpdate = true;
    for (const A of S.ani) {
      if (A.t === 'uno') {
        const o = A.f(t, A.o ||= {}), d = Math.hypot(o.x - cx, o.y - C.y, o.z - cz); A.d = d; if (!(A.m.visible = d < 62)) continue; let h = o.h, p = 0;
        if (!A.fijo) { A.f(t + 0.12, o1); const dx = o1.x - o.x, dy = o1.y - o.y, dz = o1.z - o.z; h = Math.atan2(dx, dz); p = -Math.atan2(dy, Math.hypot(dx, dz)); A.f(t + 0.5, o2); o.rz = clamp(-angDiff(h, Math.atan2(o2.x - o1.x, o2.z - o1.z)) * 2.4, -0.7, 0.7); }
        A.m.position.set(o.x, o.y, o.z); A.m.rotation.set(p, h || 0, o.rz || 0, 'YXZ'); A.m.scale.set(o.sx || o.s, o.sy || o.s, o.sx || o.s); continue;
      }
      A.lag = Math.max(0, (A.lag || 0) + (1 - calma) * dt - (calma > 0.99 ? 0.1 * dt : 0));   // con calma, su reloj se atrasa: van más despacio
      const te = t - A.lag, c = A.cen(te, o1), D = Math.hypot(c.x - cx, c.y - C.y, c.z - cz); if (!(A.m.visible = D < 46)) continue; A.cen(te + 0.4, o2); const vh = Math.atan2(o2.x - c.x, o2.z - c.z), g = clamp(dt * 5, 0, 1); let i = 0;
      for (const q of A.q) {
        const a = q.a + te * A.v * q.w * 2.2 / (0.45 + q.r), w = Math.sin(te * 0.9 * q.w + q.f), x = c.x + Math.cos(a) * q.r * A.an[0] + 0.25 * w, z = c.z + Math.sin(a) * q.r * A.an[2] + 0.25 * Math.cos(te * 0.7 + q.f); let y = c.y + q.y * A.an[1] + 0.12 * w; if (i % 4 === fr || q.fl === undefined) q.fl = S.H(x, z) + 0.3; if (y < q.fl) y = q.fl; if (y > -0.7) y = -0.7;
        q.ex *= 1 - dt * 0.8; q.ey *= 1 - dt * 0.8; q.ez *= 1 - dt * 0.8; if (D < 20) for (const b of BZ) { const dx = x + q.ex - b[0] + S.X, dy = y + q.ey - b[1], dz = z + q.ez - b[2] + S.Z, d2 = dx * dx + dy * dy + dz * dz; if (d2 < 3.2) { const f = (1.8 - Math.sqrt(d2)) * dt * 5 / Math.sqrt(d2 + 0.01); q.ex += dx * f; q.ey += dy * f * 0.6; q.ez += dz * f; } }
        const X = x + q.ex, Y = y + q.ey, Z = z + q.ez; if (q.x === q.x && dt > 0) { const dx = X - q.x, dy = Y - q.y0, dz = Z - q.z, l = Math.hypot(dx, dz); if (l > 1e-5) { q.h += angDiff(q.h, Math.atan2(dx, dz)) * g; q.p = lerp(q.p, clamp(-Math.atan2(dy, l) * 0.8, -0.6, 0.6), g); } } else q.h = vh;
        q.x = X; q.y0 = Y; q.z = Z; Eu.set(q.p, q.h, 0, 'YXZ'); M4.compose(Vp.set(X, Y, Z), Qq.setFromEuler(Eu), Vs.setScalar(q.no > t ? 0 : q.s)); A.m.setMatrixAt(i++, M4);   // q.no: pescado hasta esa hora (fusil.js)
      }
      A.m.instanceMatrix.needsUpdate = true;
    }
    fr = (fr + 1) % 4;
  }
  function monta() { if (COLA.length) { COLA.shift()(); return true; } return false; }   // un trozo por fotograma
  function sitio(i) { act = SITES[i] || null; SITES.forEach((s, k) => { if (s) s.g.visible = k === i; }); return act; }
  function quita(i) {   // borra un sitio, para montarlo en otra parte
    const s = SITES[i]; if (!s) return; if (act === s) act = null; sc.remove(s.g); SITES[i] = null; const G = new Set(Object.values(GEO));
    s.g.traverse(o => { if (!o.isMesh) return; if (!G.has(o.geometry)) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); });
  }
  const suelo = (x, z) => act ? act.H(x - act.X, z - act.Z) : -20;
  function choca(p, r) {   // no atravesar el fondo ni las rocas
    if (!act) return; const X = act.X, Z = act.Z;
    for (const b of act.bol) { const dx = p.x - X - b[0], dy = p.y - b[1], dz = p.z - Z - b[2], q = b[3] + r; if (Math.abs(dx) < q && Math.abs(dz) < q) { const d = Math.hypot(dx, dy, dz); if (d < q && d > 1e-3) { const f = (q - d) / d; p.x += dx * f; p.y += dy * f; p.z += dz * f; } } }
    const y = suelo(p.x, p.z) + r; if (p.y < y) p.y = y;
  }
  const cerca = f => { if (act) for (const A of act.ani) if (A.k && A.m.visible && A.d < BIC[A.k][3]) f(A.k, A); };
  return { sc, crea, quita, vn, fb, sitio, tick, ritmo, monta, burb, suelo, choca, foco, cerca, BIC, SITES, COLA, act: () => act, uF };
})();
window.__AG = AG;
