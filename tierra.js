'use strict';
// =====================================================================================
//  LA TIERRA: el Puerto de Sagunto y Canet d'En Berenguer con sus datos reales (mapa.js, a escala 1:1)
//  · suelo: ortofoto del IGN sobre el relieve de la playa · edificios: contorno y plantas del Catastro
//  · árboles: las manchas verdes de la foto · paseos, dársena y espigones: OpenStreetMap
// =====================================================================================
const world = new T.Group(); scene.add(world);
const BASE_AT = { x: 456.7, z: 146.2, out: [488, 104], lane: 505 };   // la base: 39.6652013, -0.2076546 (lo pidió el usuario). out: por dónde se entra al agua
const QUAD_HOME = { x: 494, z: 163, h: -0.35 };   // el quad de socorrismo, al lado del jeep
const JEEP_HOME = { x: 483, z: 156, h: -0.35 };   // el jeep, aparcado en la arena junto al espigón (jeep.js)
// torres de vigilancia [x, z]. Puerto: las que da el usuario con Google Maps (39.6647646, -0.2078269 · 39.6612301, -0.2090011 · 39.6561899, -0.2094721). Canet: 39.6766694, -0.2022593 · 39.6805162, -0.2019029 · 39.6844999, -0.2015187
const TOWERS = [[507.0, 151.8], [911.4, 178.6], [1469.1, 115.2], [-880.5, -74.2], [-1306.1, -25.5], [-1747.0, 23.6]];
const inLane = x => x > 415 && x < 525 || x > -1345 && x < -1262 || ((x - 30) % 180 + 180) % 180 < 60, laneX = x => 60 + Math.round((x - 60) / 180) * 180;   // canales para el kite: x = 60 + 180·n
const BASE2_AT = { x: -1284, z: shoreZ(-1284) + 28, out: [-1284, shoreZ(-1284)], lane: -1284 };   // el puesto de Canet, junto a la torre del medio
const MOTO_HOME = { x: -1322, z: shoreZ(-1322) + 13, h: -Math.PI / 2 };   // la moto de agua, en su remolque
const MOTO2_HOME = { x: 936, z: shoreZ(936) + 13, h: -Math.PI / 2 };   // la del Puerto, junto a la torre 2
let TOWER1 = null;
const MUEB = [], GENTE = [];   // lo que sale despedido si le das con un coche, y la gente fija de la playa: {m, i, o} (trafico.js)
// una pieza suelta (un grupo) que también se puede tirar: se mueve igual que las repetidas. o = su sitio en el suelo
function suelto(g, o, mv) {
  g.updateMatrix(); const B = g.matrix.clone(), I = new T.Matrix4(); g.matrixAutoUpdate = false; const m = { instanceMatrix: {}, setMatrixAt(i, M) { g.matrix.copy(M).multiply(I.makeTranslation(-o.x, -o.y, -o.z)).multiply(B); g.matrixWorldNeedsUpdate = true; } }, e = { m, i: 0, o, ...mv }; MUEB.push(e); return e;
}
const OBST = [];   // cosas de la playa con las que se choca andando: [x, z, radio, blando]; blando 1 = los coches pasan, 2 = pasan si van deprisa
const PIER = { x: 1841, z: -241, ax: 0.3537, az: -0.9353, h0: 852, h1: 1112 };   // el Pantalán: base, dirección y plataforma del final

// ---- utilidades de geometría: acumular triángulos y juntar piezas en una sola malla
class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  v(x, y, z, nx, ny, nz, u, v, c = 1, g = c, b = c) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(c, g, b); return this.p.length / 3 - 1; }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  build() {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g;
  }
}
// piezas = [[geometría, color, posición, giro, escala]…] → una geometría con colores por vértice
// el solar del campo de fútbol (futbol-campo.js): centro, giro y media medida. enCampo dice si un punto cae dentro, con m metros de margen
const SOLAR = { x: 1326, z: 470, a: 0.434, l: 44, w: 28 };
function enCampo(x, z, m = 0) {
  const c = Math.cos(SOLAR.a), s = Math.sin(SOLAR.a), dx = x - SOLAR.x, dz = z - SOLAR.z;
  return Math.abs(dx * c + dz * s) < SOLAR.l + m && Math.abs(dz * c - dx * s) < SOLAR.w + m;
}
function mergeParts(parts) {
  // se sabe de antemano cuánto ocupa: se escribe directamente en su sitio, sin listas que crecen (era de lo que más tardaba al cargar)
  const m = new T.Matrix4(), nm = new T.Matrix3(), v = V3(), q = new T.Quaternion(), col = new T.Color();
  let nv = 0, ni = 0, base = 0, k = 0;
  for (const [g] of parts) { const n = g.attributes.position.count; nv += n; ni += g.index ? g.index.count : n; }
  const p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), u = new Float32Array(nv * 2), c3 = new Float32Array(nv * 3);
  const ix = new (nv > 65535 ? Uint32Array : Uint16Array)(ni);
  for (const [g, c, pos = [0, 0, 0], rot = [0, 0, 0], sc = [1, 1, 1]] of parts) {
    m.compose(V3(...pos), q.setFromEuler(new T.Euler(...rot)), V3(...sc)); nm.getNormalMatrix(m); col.set(c);
    const P = g.attributes.position, N = g.attributes.normal, U0 = g.attributes.uv, I = g.index;
    for (let i = 0; i < P.count; i++) {
      const a = (base + i) * 3, b = (base + i) * 2;
      v.fromBufferAttribute(P, i).applyMatrix4(m);
      p[a] = v.x; p[a + 1] = v.y; p[a + 2] = v.z;   // a mano: toArray, con tantos puntos, tarda más de un segundo
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
      n[a] = v.x; n[a + 1] = v.y; n[a + 2] = v.z;
      if (U0) { u[b] = U0.getX(i); u[b + 1] = U0.getY(i); }
      c3[a] = col.r; c3[a + 1] = col.g; c3[a + 2] = col.b;
    }
    if (I) for (let i = 0; i < I.count; i++) ix[k++] = base + I.getX(i); else for (let i = 0; i < P.count; i++) ix[k++] = base + i;
    base += P.count;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3));
  g.setAttribute('uv', new T.BufferAttribute(u, 2)); g.setAttribute('color', new T.BufferAttribute(c3, 3)); g.setIndex(new T.BufferAttribute(ix, 1));
  return g;
}
const Obj = new T.Object3D();
// malla repetida: list = [{x, y, z, ry, rx, rz, s | sx, sy, sz, c}]
function inst(geo, mat, list, parent = world, shadow = false) {
  const m = new T.InstancedMesh(geo, mat, Math.max(1, list.length)), col = new T.Color(); m.count = list.length;
  list.forEach((o, i) => {
    Obj.position.set(o.x, o.y, o.z); Obj.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); Obj.scale.set(o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1); Obj.updateMatrix(); m.setMatrixAt(i, Obj.matrix);
    if (o.c !== undefined) m.setColorAt(i, col.set(o.c));
  });
  if (list.mv) list.forEach((o, i) => (list.mv.ge ? GENTE : MUEB).push({ m, i, o, ...list.mv }));
  m.castShadow = shadow; m.receiveShadow = shadow; parent.add(m); return m;
}
// lo mismo, partido en trozos de 512 m a lo largo de la costa para que solo se dibuje lo que se ve
function instChunks(geo, mat, list, shadow = false) {
  const by = {}; for (const o of list) (by[Math.floor(o.x / 512)] ||= []).push(o);
  return Object.values(by).map(l => { l.mv = list.mv; return inst(geo, mat, l, world, shadow); });
}
// puntos cada «paso» metros a lo largo de una línea, con el rumbo del tramo
function along(pts, step, off = 0) {
  const out = []; let left = step / 2;
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = pts[i], [c, d] = pts[i + 1], L = Math.hypot(c - a, d - b), ux = (c - a) / L, uz = (d - b) / L;
    for (; left < L; left += step) out.push({ x: a + ux * left - uz * off, z: b + uz * left + ux * off, a: Math.atan2(uz, ux) });
    left -= L;
  }
  return out;
}

// =====================================================================================
//  SUELO: la foto aérea sobre el relieve; de cerca, grano y ondas de arena; en la orilla, arena mojada y espuma
// =====================================================================================
const TILE = 1024;
const texLoader = new T.TextureLoader();
const TILES = [0, 1, 2, 3, 4].map(i => { const t = texLoader.load(`suelo_${IS_MOBILE ? 'm' : ''}${i}.jpg?v=3`); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; });
const LEJOS_T = texLoader.load('lejos.jpg?v=3'); LEJOS_T.colorSpace = T.SRGBColorSpace; LEJOS_T.anisotropy = 8;   // lo de más lejos (y mapa-lejos.js)
function landMat(map) {
  const m = new T.MeshStandardMaterial({ map, roughness: 0.96, envMapIntensity: 0.55 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uTime: U.uTime, tNrm: U.tNrm, tNoise: U.tNoise }, FINCAS.U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vG = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vG; uniform float uTime; uniform sampler2D tNrm; uniform sampler2D tNoise, tFinca; uniform vec4 uFinca; float gWet, gFin;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float gd = length(vG - cameraPosition), gk = 1.0 - smoothstep(20.0, 150.0, gd);
        float g1 = texture2D(tNoise, vG.xz * 0.043).r, g2 = texture2D(tNoise, vG.xz * 0.37).r, g3 = texture2D(tNoise, vG.xz * 2.9).r;
        // dentro de las fincas (fincas.js), césped o baldosa: el tono sale de la foto muy suavizada; el dibujo se hace aquí
        vec2 fu = (vG.xz - uFinca.xy) / uFinca.zw; gFin = 0.0;
        if (fu.x > 0.0 && fu.x < 1.0 && fu.y > 0.0 && fu.y < 1.0) {
          float fm = texture2D(tFinca, fu).r, cesped = 1.0 - smoothstep(0.24, 0.34, fm), losa = smoothstep(0.62, 0.72, fm);
          vec3 fo = textureLod(map, vMapUv, 3.5).rgb; float fl = max(dot(fo, vec3(0.3, 0.59, 0.11)), 0.02);
          vec3 tinte = clamp(mix(vec3(1.06, 1.0, 0.88), fo / fl, 0.75), 0.6, 1.5);
          vec2 b = vG.xz / 0.6, e = abs(fract(b) - 0.5), ce = floor(b); float df = max(fwidth(b.x), fwidth(b.y));
          float junta = smoothstep(0.47 - df, 0.49, max(e.x, e.y)) * (1.0 - smoothstep(0.15, 0.6, df));
          float pieza = (fract(sin(dot(ce, vec2(12.99, 78.23))) * 43758.5) - 0.5) * (1.0 - smoothstep(0.3, 1.0, df));
          vec3 cb = tinte * clamp(0.27 + fl * 0.45, 0.28, 0.52) * (1.0 + pieza * 0.16 - junta * 0.24 + (g1 - 0.5) * 0.16);
          vec3 cc = mix(vec3(0.075, 0.135, 0.030), vec3(0.135, 0.195, 0.050), g1) * (1.0 + gk * (g3 - 0.5) * 1.1 + (g2 - 0.5) * 0.35);
          diffuseColor.rgb = mix(mix(diffuseColor.rgb, cb, losa), cc, cesped); gFin = max(losa, cesped * 0.35);
        }
        diffuseColor.rgb *= 1.0 + gk * (1.0 - 0.8 * gFin) * ((g2 - 0.5) * 0.24 + (g3 - 0.5) * 0.36);
        // la lengua de agua sube y baja por la arena
        float sw = 0.13 + 0.09 * sin(uTime * 0.7 + vG.x * 0.05 + texture2D(tNoise, vG.xz * 0.012).r * 7.0);
        gWet = 1.0 - smoothstep(0.24, 0.52, vG.y + (g1 - 0.5) * 0.22);
        float film = step(0.0, vG.y) * (1.0 - smoothstep(sw - 0.015, sw, vG.y));
        float lip = smoothstep(0.05, 0.0, abs(vG.y - sw + 0.02 - (g2 - 0.5) * 0.04)) * step(-0.05, vG.y);
        diffuseColor.rgb *= mix(1.0, 0.58, gWet);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.90, 0.94, 0.95), clamp(lip * (0.45 + 0.6 * g3) + film * smoothstep(0.52, 0.72, g2) * 0.5, 0.0, 0.85));
        gWet = max(gWet * 0.75, film);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.16, gWet);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 a = texture2D(tNrm, vG.xz * 0.33).xyz * 2.0 - 1.0, b = texture2D(tNrm, vG.xz * vec2(1.9, 1.3)).xyz * 2.0 - 1.0;
          normal = normalize(normal + (viewMatrix * vec4(vec3(a.x * 0.20 + b.x * 0.17, 0.0, a.y * 0.20 + b.y * 0.17) * gk * (1.0 - 0.8 * gWet) * (1.0 - 0.85 * gFin), 0.0)).xyz); }`);
  };
  return m;
}
{
  const { NX, x0, z0, H } = TERR, S = 32;   // trozos de 32 × 32 celdas de 4 m
  const hAt = (i, j) => H[j * NX + i] * 0.04 - 3;
  for (let t = 0; t < 5; t++) for (const [ja, jb] of [[0, 4], [4, 8]]) {
    const G = new Geo();
    for (let cj = ja; cj < jb; cj++) for (let ci = t * 8; ci < t * 8 + 8; ci++) {
      const i0 = ci * S, j0 = cj * S; let lo = 99, hi = -99;
      for (let j = 0; j <= S; j++) for (let i = 0; i <= S; i++) { const h = hAt(i0 + i, j0 + j); if (h < lo) lo = h; if (h > hi) hi = h; }
      if (hi < -1.7) continue;                       // todo mar hondo
      const st = hi - lo < 0.03 ? S : 1, base = G.p.length / 3, n = S / st;   // los trozos llanos, con dos triángulos
      for (let j = 0; j <= S; j += st) for (let i = 0; i <= S; i += st) {
        const a = i0 + i, b = j0 + j, x = x0 + a * 4, z = z0 + b * 4;
        const dx = hAt(Math.min(a + 1, NX - 1), b) - hAt(Math.max(a - 1, 0), b), dz = hAt(a, Math.min(b + 1, TERR.NZ - 1)) - hAt(a, Math.max(b - 1, 0)), l = Math.hypot(dx, 8, dz);
        G.v(x, hAt(a, b), z, -dx / l, 8 / l, -dz / l, (x - x0 - t * TILE) / TILE, 1 - (z - z0) / TILE);
      }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const a = base + j * (n + 1) + i, c = a + n + 1;
        if (st === 1 && hAt(i0 + i, j0 + j) < -1.7 && hAt(i0 + i + 1, j0 + j + 1) < -1.7) continue;
        G.i.push(a, c, a + 1, a + 1, c, c + 1);
      }
    }
    if (!G.i.length) continue;
    const m = new T.Mesh(G.build(), landMat(TILES[t])); m.receiveShadow = true; world.add(m);
  }
  // lo de más lejos: huerta de Canet y Sagunto, Almardà y los muelles del sur, con la foto a menos detalle
  const fm = new T.MeshStandardMaterial({ map: LEJOS_T, roughness: 0.96, envMapIntensity: 0.55 });
  for (const P of TERR.f) {
    if (P === TERR.f[1]) continue;   // el espigón largo lo dibuja espigon-dibujo.js
    const G = new Geo(), c = P.map(p => new T.Vector2(p[0], p[1])); if (T.ShapeUtils.area(c) < 0) c.reverse();
    for (const p of c) G.v(p.x, 2.2, p.y, 0, 1, 0, (p.x + 5120) / 10240, 1 - (p.y + 1024) / 5120);
    for (const f of T.ShapeUtils.triangulateShape(c, [])) G.i.push(f[0], f[2], f[1]);
    c.forEach((p, i) => {   // el canto
      const q = c[(i + 1) % c.length], k = G.p.length / 3, u = (p.x + 5120) / 10240, v = 1 - (p.y + 1024) / 5120, l = Math.hypot(q.x - p.x, q.y - p.y) || 1, nx = (q.y - p.y) / l, nz = -(q.x - p.x) / l;
      for (const [a, y] of [[q, -1], [p, -1], [p, 2.2], [q, 2.2]]) G.v(a.x, y, a.y, nx, 0, nz, u, v); G.quad(k, k + 1, k + 2, k + 3);
    });
    world.add(new T.Mesh(G.build(), fm));
  }
}

// =====================================================================================
//  EDIFICIOS: cada uno en su sitio, con su forma y su número de plantas
// =====================================================================================
{
  const FAC = {   // color de la pared y tipo de ventanas o balcones (cada textura son 4 plantas y 3 vanos)
    crema: ['#ece0c4', 'recessed'], ocre: ['#dcbf92', 'glass'], salmon: ['#d8a283', 'shutters'], blanco: ['#f1efe9', 'recessed'],
    ladrillo: ['#b9694a', 'recessed'], torre: ['#f4f3ef', 'bands'], gris: ['#d3cec4', 'shutters'], rosa: ['#efdfc6', 'rosa'], villa: ['#f0e9da', 'villa'], nave: ['#d9dcdc', 'nave'],
    // las de las calles de las minimotos (minimotos-calles.js): con las persianas blancas de verdad
    caravista: ['#c4875f', 'persiana'], tostado: ['#a96f52', 'persiana'], atico: ['#5d6965', 'persiana'], arena: ['#e2d3b6', 'persiana'], hormigon: ['#d2cabd', 'persiana'],
    gresite: ['#dcd7cb', 'persiana'], pilastra: ['#e9dcc0', 'persiana'], granate: ['#e3bfa2', 'persiana'],
    casa: ['#ffffff', 'casa'], casaL: ['#ffffff', 'casa'],   // las de pueblo: el color lo pone cada una (fachadas.js)
    ladC: ['#dccba4', 'recessed'], ladO: ['#7a4a38', 'shutters'], kios: ['#8f3d33', 'villa'], finca: ['#d8c7ab', 'finca'],   // los de la avenida (avenida.js)
  };
  function persianas(c, kind, glass) {   // ventanas altas con la persiana a medio bajar, el marco claro y el forjado marcado
    const roja = kind === 'granate', verde = kind === 'pilastra', PER = roja ? '#7c2220' : verde ? '#6b4f3c' : '#efeee8';
    for (let fl = 0; fl < 4; fl++) {
      const y = fl * 128;
      c.fillStyle = verde || roja ? 'rgba(255,255,255,.75)' : 'rgba(60,40,28,.22)';   // el canto del forjado
      c.fillRect(0, y + 122, 512, 6);
      for (let k = 0; k < 3; k++) {
        const x = k * 170.67, gr = (k + fl * 2) % 3 === 0, azul = kind === 'hormigon' && k === 1, a = azul ? 112 : gr ? 96 : 66, b = gr ? 98 : 70;
        const x2 = x + 85 - a / 2, y2 = y + 18, dn = (b - 6) * [0.92, 0.45, 0.7, 1, 0.3, 0.8, 0.55][(k * 5 + fl * 3) % 7];
        if (verde) {   // las pilastras verdes de arriba abajo
          c.fillStyle = '#4f7f68';
          c.fillRect(x - 9, y, 18, 128);
          c.fillRect(x + 161, y, 18, 128);
        }
        c.fillStyle = 'rgba(0,0,0,.2)';
        c.fillRect(x2 - 4, y2 - 3, a + 9, b + 9);
        c.fillStyle = '#f3f1ea';
        c.fillRect(x2 - 2, y2 - 2, a + 4, b + 4);
        glass(x2 + 3, y2 + 3, a - 6, b - 6);
        c.fillStyle = '#f3f1ea';
        c.fillRect(x2 + a / 2 - 2, y2, 4, b);
        c.fillStyle = azul ? '#4f6f92' : PER;
        c.fillRect(x2 + 3, y2 + 3, a - 6, dn);
        c.fillStyle = 'rgba(0,0,0,.13)';
        for (let r = y2 + 7; r < y2 + 3 + dn; r += 4) c.fillRect(x2 + 3, r, a - 6, 1);
        c.fillStyle = kind === 'atico' ? '#8b9894' : '#d9d2c4';   // el alféizar
        c.fillRect(x2 - 6, y2 + b + 2, a + 12, 5);
        if ((k * 3 + fl) % 5 !== 2) continue;
        c.fillStyle = '#dfe0dc';   // el aire acondicionado
        c.fillRect(x + 142, y + 84, 26, 20);
        c.fillStyle = 'rgba(40,44,48,.55)';
        c.beginPath();
        c.arc(x + 152, y + 94, 7, 0, 7);
        c.fill();
      }
    }
  }
  // la casa de pueblo: abajo, zócalo, puerta, ventana con reja y garaje; arriba, ventanas de persiana y un balcón de barrotes
  function casaPueblo(c, kind, glass) {
    const W = 512, hueco = (x, y, a, b, p) => {
      c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x - 3, y - 3, a + 9, b + 8);
      c.fillStyle = '#f3efe6'; c.fillRect(x - 4, y - 5, a + 8, b + 9);
      glass(x, y, a, b);
      c.fillStyle = p; c.fillRect(x, y, a, b * 0.46);
      c.fillStyle = 'rgba(0,0,0,.25)'; for (let r = y + 3; r < y + b * 0.46; r += 4) c.fillRect(x, r, a, 1.2);
    };
    const PER = ['#5b3a26', '#e9e5da', '#6b4a33', '#8a8f8c'];
    for (let fl = 0; fl < 3; fl++) {
      const y = fl * 128;
      c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, y + 124, W, 4);
      c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(0, y + 117, W, 7);
      for (let k = 0; k < 3; k++) {
        const x = k * 170.67 + 42, bal = (k + fl) % 3 === 1;
        hueco(x, y + 24, 84, bal ? 86 : 62, PER[(k * 2 + fl) % 4]);
        if (!bal) { c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(x - 8, y + 88, 100, 4); continue; }
        c.fillStyle = '#d9d2c4'; c.fillRect(x - 20, y + 108, 124, 9);
        c.fillStyle = '#26262a'; c.fillRect(x - 20, y + 68, 124, 3.5);
        for (let r = x - 20; r < x + 104; r += 7) c.fillRect(r, y + 70, 1.8, 39);
      }
    }
    const y = 384;
    c.fillStyle = kind === 'casaL' ? 'rgba(120,92,70,.55)' : 'rgba(128,108,90,.5)'; c.fillRect(0, y + 94, W, 34);   // zócalo
    for (let x = 0; x < W; x += 24) { c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(x, y + 94, 1, 34); }
    c.fillStyle = '#e9e3d6'; c.fillRect(34, y + 20, 112, 108);   // garaje
    c.fillStyle = '#8d8578'; c.fillRect(42, y + 28, 96, 100);
    for (let r = y + 32; r < y + 128; r += 8) { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(42, r, 96, 1.6); }
    c.fillStyle = '#eee8db'; c.fillRect(212, y + 24, 62, 104);   // puerta
    c.fillStyle = '#5a3823'; c.fillRect(219, y + 31, 48, 97);
    c.fillStyle = 'rgba(0,0,0,.25)'; for (const [a, b] of [[224, 38], [245, 38], [224, 82], [245, 82]]) c.strokeRect(a, y + b, 17, 36);
    hueco(384, y + 30, 82, 56, '#cfc9bb');   // ventana con reja
    c.fillStyle = '#2a2a2e'; for (let r = 384; r < 468; r += 9) c.fillRect(r, y + 28, 2, 60);
    for (const r of [34, 58, 82]) c.fillRect(382, y + r, 86, 2);
  }
  function facade(kind) {
    const [wall, type] = FAC[kind], W = 512, cv = document.createElement('canvas'); cv.width = cv.height = IS_MOBILE ? 512 : 1024;
    const c = cv.getContext('2d', { willReadFrequently: true }), w = W, h = W; c.scale(cv.width / W, cv.width / W);
    const glass = (x, y, a, b) => { const g = c.createLinearGradient(x, y, x + a * 0.4, y + b); g.addColorStop(0, '#41576a'); g.addColorStop(0.45, '#22303b'); g.addColorStop(1, '#2f414e'); c.fillStyle = g; c.fillRect(x, y, a, b); };
    c.fillStyle = wall; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${(Math.random() * 0.045).toFixed(3)})`; const a = 1 + Math.random() * 5; c.fillRect(Math.random() * w, Math.random() * h, a, a * 2); }
    if (kind === 'casaL' || kind.startsWith('lad') || kind === 'caravista' || kind === 'tostado') { c.fillStyle = 'rgba(255,235,215,.16)'; for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 0.8); }
    if (type === 'nave') { for (let x = 0; x < w; x += 8) { c.fillStyle = 'rgba(0,0,0,.10)'; c.fillRect(x, 0, 2, h); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(x + 3, 0, 2, h); } }
    else if (type === 'finca') FINCA.pinta(c, glass);
    else if (type === 'persiana') persianas(c, kind, glass);
    else if (type === 'casa') casaPueblo(c, kind, glass);
    else for (let fl = 0; fl < 4; fl++) {
      const y = fl * 128;
      if (type !== 'villa') { c.fillStyle = 'rgba(0,0,0,.13)'; c.fillRect(0, y + 125, w, 3); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(0, y + 121, w, 4); }   // canto del forjado
      if (type === 'bands') {   // terraza corrida: cristalera, barandilla de vidrio y losa blanca
        glass(0, y + 16, w, 86); for (let k = 0; k < 9; k++) { c.fillStyle = '#d9d6cf'; c.fillRect(k * 57, y + 16, 3, 86); }
        const g = c.createLinearGradient(0, y + 16, 0, y + 46); g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, y + 16, w, 30);
        c.fillStyle = 'rgba(190,214,220,.55)'; c.fillRect(0, y + 70, w, 32); c.fillStyle = '#c6cbcf'; c.fillRect(0, y + 68, w, 3); c.fillStyle = '#fbfaf7'; c.fillRect(0, y + 102, w, 24); continue;
      }
      if (type === 'rosa') {   // la finca de la esquina: franjas rosas y crema de arriba abajo y ventanas con persiana blanca
        for (let k = 0; k < 3; k++) { const x = k * 170.67; c.fillStyle = k === 1 ? '#e9bfa9' : '#f0dfc2'; c.fillRect(x, y, 171, 128); c.fillStyle = 'rgba(0,0,0,.10)'; c.fillRect(x, y, 2, 128); c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(x, y + 124, 171, 3); const w2 = 92, x2 = x + 39, dn = [70, 26, 44, 12, 58][(k * 2 + fl * 3) % 5]; c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x2 - 3, y + 24, w2 + 8, 82); c.fillStyle = '#fbfaf6'; c.fillRect(x2 - 2, y + 24, w2 + 4, 78); glass(x2 + 4, y + 30, w2 - 8, 68); c.fillStyle = '#fbfaf6'; c.fillRect(x2 + w2 / 2 - 2, y + 28, 4, 70); c.fillRect(x2 + 3, y + 28, w2 - 6, dn); c.fillStyle = 'rgba(0,0,0,.09)'; for (let r = y + 32; r < y + 28 + dn; r += 5) c.fillRect(x2 + 3, r, w2 - 6, 1); c.fillStyle = '#e4d3b8'; c.fillRect(x2 - 6, y + 102, w2 + 12, 6); }
        continue;
      }
      for (let k = 0; k < 3; k++) {
        const x = k * 170 + 22;
        if (type === 'recessed') {   // balcón metido: hueco en sombra, puerta corredera y barandilla
          c.fillStyle = 'rgba(0,0,0,.34)'; c.fillRect(x - 8, y + 10, 142, 104); glass(x + 16, y + 22, 94, 84);
          c.fillStyle = '#eceae4'; for (const q of [x + 14, x + 61, x + 108]) c.fillRect(q, y + 20, 4, 88); c.fillRect(x + 14, y + 20, 98, 4);
          const g = c.createLinearGradient(0, y + 10, 0, y + 44); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - 8, y + 10, 142, 34);
          c.fillStyle = '#f7f6f2'; c.fillRect(x - 8, y + 68, 142, 4); c.fillRect(x - 8, y + 108, 142, 6); for (let r = x - 5; r < x + 132; r += 7) c.fillRect(r, y + 70, 1.6, 40);
        } else if (type === 'glass') {   // ventanal con barandilla de cristal
          glass(x + 6, y + 14, 114, 92); c.fillStyle = '#f2f1ec'; for (const q of [x + 4, x + 60, x + 118]) c.fillRect(q, y + 12, 4, 96); c.fillRect(x + 4, y + 12, 118, 4);
          c.fillStyle = 'rgba(150,190,186,.5)'; c.fillRect(x - 10, y + 70, 146, 40); c.fillStyle = '#efece6'; c.fillRect(x - 12, y + 108, 150, 8);
        } else {   // ventana con persiana a medio bajar (y la de las casas bajas)
          const a = type === 'villa' ? 84 : 104, x2 = x + (126 - a) / 2, y2 = y + (type === 'villa' ? 34 : 16), b = type === 'villa' ? 58 : 84;
          c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x2 - 3, y2 - 3, a + 8, b + 9); c.fillStyle = '#f5f3ee'; c.fillRect(x2, y2, a, b); glass(x2 + 6, y2 + 6, a - 12, b - 12);
          c.fillStyle = '#f5f3ee'; c.fillRect(x2 + a / 2 - 2, y2, 4, b);
          const dn = 12 + ((k * 7 + fl * 5) % 5) * 10; c.fillStyle = ['#8a6a4a', '#5d7a5a', '#cfcabd'][(k + fl) % 3]; c.fillRect(x2 + 6, y2 + 6, a - 12, dn);
          for (let r = y2 + 8; r < y2 + 6 + dn; r += 4) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x2 + 6, r, a - 12, 1); }
          c.fillStyle = '#e8e4dc'; c.fillRect(x2 - 5, y2 + b, a + 10, 6);
        }
        if (type !== 'villa' && (k + fl * 2) % 5 === 0) { c.fillStyle = ['#2f6b8a', '#b33a2f', '#3e7a4a', '#e3c34a'][(k + fl) % 4]; c.fillRect(x - 6, y + 9, 138, 14); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x - 6, y + 23, 138, 5); }   // toldo
      }
    }
    // el cristal refleja el cielo: rugosidad baja donde la pintura es oscura y azulada
    const id = c.getImageData(0, 0, cv.width, cv.height), d = id.data; for (let i = 0; i < d.length; i += 4) { const g = d[i + 2] > d[i] + 6 && d[i] < 95; d[i] = 0; d[i + 1] = g ? 28 : 225; d[i + 2] = 0; }
    const rc = document.createElement('canvas'); rc.width = rc.height = cv.width; rc.getContext('2d').putImageData(id, 0, 0);
    const mk = (q, cs) => { const t = new T.CanvasTexture(q); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.colorSpace = cs; return t; };
    return new T.MeshStandardMaterial({ map: mk(cv, T.SRGBColorSpace), roughnessMap: mk(rc, T.NoColorSpace), roughness: 1, vertexColors: true });
  }
  const shopTex = canvasTex(1024, 256, c => {   // bajos comerciales: escaparates, toldos y rótulos
    c.fillStyle = '#e2dccf'; c.fillRect(0, 0, 1024, 256);
    const signs = ['BAR', 'CAFÉ', 'HELADOS', 'FARMACIA', 'TAPAS', 'ARROCES'];
    for (let k = 0; k < 3; k++) {
      const x = k * 341 + 18, col = ['#b8332c', '#2f6f4f', '#25587a'][k], g = c.createLinearGradient(0, 80, 0, 256);
      g.addColorStop(0, '#0f161b'); g.addColorStop(0.5, '#33444f'); g.addColorStop(1, '#1d262c'); c.fillStyle = g; c.fillRect(x, 74, 305, 182);
      c.fillStyle = '#d8d5cd'; for (const q of [0, 100, 203, 300]) c.fillRect(x + q, 74, 5, 182); c.fillStyle = 'rgba(255,214,150,.18)'; c.fillRect(x + 8, 110, 92, 120);
      c.fillStyle = col; c.fillRect(x - 6, 52, 317, 34); for (let r = x - 6; r < x + 311; r += 30) { c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(r, 52, 15, 34); } c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x, 86, 305, 10);
      c.fillStyle = '#1d2226'; c.fillRect(x + 40, 10, 225, 34); c.fillStyle = '#f2efe8'; c.font = 'bold 26px Arial'; c.textAlign = 'center'; c.fillText(signs[k * 2 % 6], x + 152, 36);
    }
  }, { repeat: true });
  const persTex = canvasTex(1024, 256, c => {   // los bajos de un barrio: persianas metálicas, un portal y un vado
    c.fillStyle = '#b9ab97';
    c.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = `rgba(${i % 2 ? '0,0,0' : '255,255,255'},.05)`;
      c.fillRect(Math.random() * 1024, Math.random() * 256, 2 + Math.random() * 9, 2 + Math.random() * 9);
    }
    c.fillStyle = '#8c7d6b';
    c.fillRect(0, 214, 1024, 42);
    for (const [x, w, col] of [[24, 280, '#4b5250'], [560, 150, '#a9adad'], [742, 256, '#5f7a68']]) {
      c.fillStyle = 'rgba(0,0,0,.35)';
      c.fillRect(x - 5, 43, w + 10, 213);
      c.fillStyle = col;
      c.fillRect(x, 48, w, 208);
      for (let r = 48; r < 256; r += 8) {
        c.fillStyle = 'rgba(0,0,0,.2)';
        c.fillRect(x, r, w, 2);
        c.fillStyle = 'rgba(255,255,255,.16)';
        c.fillRect(x, r + 3, w, 2);
      }
    }
    c.fillStyle = '#17191c';   // el portal, con su cristal y sus barras doradas
    c.fillRect(356, 40, 142, 216);
    const g = c.createLinearGradient(356, 40, 498, 256);
    g.addColorStop(0, '#5a6f7c');
    g.addColorStop(0.5, '#26323a');
    g.addColorStop(1, '#43545e');
    c.fillStyle = g;
    c.fillRect(366, 50, 122, 206);
    c.fillStyle = '#c9a24a';
    for (const x of [366, 425, 484]) c.fillRect(x, 50, 4, 206);
    c.fillRect(366, 96, 122, 4);
    c.fillStyle = '#e9e6dc';
    c.fillRect(516, 120, 20, 30);
  }, { repeat: true });
  const tejaT = canvasTex(128, 128, (c, w, h) => { for (let x = 0; x < 6; x++) { const g = c.createLinearGradient(x * w / 6, 0, (x + 1) * w / 6, 0); g.addColorStop(0, '#6d6d6d'); g.addColorStop(0.45, '#ffffff'); g.addColorStop(1, '#7a7a7a'); c.fillStyle = g; c.fillRect(x * w / 6, 0, w / 6 + 1, h); } c.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 0; y < h; y += 32) c.fillRect(0, y, w, 4); }, { repeat: true });
  const mats = { bajoP: MAT(0xffffff, 0.75, 0, { map: persTex, vertexColors: true }), bajoF: MAT(0xffffff, 0.8, 0, { map: FINCA.bajos(), vertexColors: true }), teja: MAT(0xffffff, 0.9, 0, { map: tejaT, vertexColors: true }), bajo: MAT(0xffffff, 0.7, 0, { map: shopTex, vertexColors: true }), liso: MAT(0xffffff, 0.9, 0, { vertexColors: true }), vidrio: MAT(0xffffff, 0.12, 0.1, { vertexColors: true, side: T.DoubleSide }) };
  const groups = new Map(), grp = (k, t) => { const id = k + '|' + t; let g = groups.get(id); if (!g) groups.set(id, g = new Geo()); return g; };
  const tileOf = x => clamp(Math.floor((x - TERR.x0) / TILE), 0, 4), hex = c => { const k = new T.Color(c); return [k.r, k.g, k.b]; };
  const kinds = ['crema', 'ocre', 'salmon', 'blanco', 'gris', 'ladrillo', 'ladrillo'], B = CASAS.B, WHITE = [0.9, 0.89, 0.86];
  const face = (g, p, r, ya, yb, nx, nz, c) => { const s = g.p.length / 3; g.v(r[0], ya, r[1], nx, 0, nz, 0, 0, ...c); g.v(p[0], ya, p[1], nx, 0, nz, 0, 0, ...c); g.v(p[0], yb, p[1], nx, 0, nz, 0, 0, ...c); g.v(r[0], yb, r[1], nx, 0, nz, 0, 0, ...c); g.quad(s, s + 1, s + 2, s + 3); };
  let bi = -1; const { TV, TI } = CASAS, street = (x, z, nx, nz) => { for (let k = 2; k < 11; k += 2) { const c = URB.cls(x + nx * k, z + nz * k); if (c === 1 || c === 2) return true; } return false; };
  const RAIL = [null, [0.66, 0.2, 0.15], [0.95, 0.94, 0.91], [0.8, 0.62, 0.45], null, [0.9, 0.87, 0.8]], AWN = [[0.1, 0.42, 0.27], [0.12, 0.45, 0.3], [0.15, 0.3, 0.5], [0.85, 0.8, 0.68], [0.7, 0.32, 0.15]];
  for (let q = 0; q < B.length;) {
    bi++; const n = B[q++], ESQ = bi === 236 || bi === 237, fl = ESQ ? bi === 236 ? 8 : 7 : B[q] & 255, sd = (B[q++] >> 8) & 63, P = []; for (let i = 0; i < n; i++) P.push([B[q++] / 10, B[q++] / 10]);
    if (bi === PLAZAS.FALSO || CASASP.SOBRAN.has(bi)) continue;
    let ax = 0, zc = 0; for (const [x, z] of P) { ax += x / n; zc += z / n; }
    if (CANET.suyo(ax, zc) || CENTRO.suyo(ax, zc) || FINCAS.suyo(ax, zc)) continue;   // los de la plaza de Canet, en canet.js
    const AV = AVENIDA.FIN[bi], nave = sd === 39 && ax > 1500 || !!(AV && AV.kind === 'nave'), t = tileOf(ax), y0 = Math.max(0.4, groundH(ax, zc)) - 0.5, seaD = zc - Math.min(shoreZ(ax), 300);
    const sh = AV && AV.sh, kind = AV && !(FLOJO && /lad[CO]|kios|atico|arena|hormigon|granate|pilastra|gresite/.test(AV.kind)) ? AV.kind : ESQ ? 'rosa' : nave ? 'nave' : fl >= 11 ? 'torre' : fl <= 2 ? 'villa' : kinds[sd % (ax < -400 ? 7 : 6)], tej = URB.roof.get(bi), hb = fl >= 4 && !nave && !(AV && AV.sinBajos) && (ax > 300 || zc < 135) ? 4.2 : 0, hf = nave ? AV && AV.baja ? ax > 1700 ? 6.5 : 3 : 9 : fl * 3.05, top = y0 + 0.5 + hb + (hb ? (fl - 1) * 3.05 : hf);
    const k0 = 0.74 + (sd % 9) * 0.02, warm = 1 - ((sd >> 2) % 5) * 0.012, G = grp(kind, t), Gb = hb ? grp(kind === 'finca' ? 'bajoF' : AV && AV.pers ? 'bajoP' : 'bajo', t) : null, GL = grp('liso', t), floors = hb ? fl - 1 : fl;
    // el color de esa finca, si se sabe: cuánto hay que teñir la pared de su tipo
    const w0 = hex(FAC[kind][0]), col = AV && AV.col, tn = col ? col.map((v, i) => v / w0[i]) : [1, warm, warm], wc = col || w0, clear = kind === 'ocre' || kind === 'torre';
    for (let i = 0; i < n; i++) {
      const [ax_, az] = P[i], [bx, bz] = P[(i + 1) % n], dx = bx - ax_, dz = bz - az, L = Math.hypot(dx, dz); if (L < 0.15) continue;
      const nx = dz / L, nz = -dx / L, bays = L < 2.4 ? 0 : Math.max(1, Math.round(L / 3.9)), u1 = bays ? bays / 3 : 0.012;
      if (AV && AV.ciega === i) { AV.muro = [ax_, az, bx, bz, nx, nz]; face(GL, [ax_, az], [bx, bz], y0, top + 1, nx, nz, [0.84, 0.82, 0.78]); continue; }
      const wall = (g, ya, yb, v, ca, cb, uu = u1) => { const s = g.p.length / 3; const q = g === Gb ? [1, warm, warm] : tn, A_ = q.map(w => w * ca), B_ = q.map(w => w * cb); g.v(bx, ya, bz, nx, 0, nz, 0, 0, ...A_); g.v(ax_, ya, az, nx, 0, nz, uu, 0, ...A_); g.v(ax_, yb, az, nx, 0, nz, uu, v, ...B_); g.v(bx, yb, bz, nx, 0, nz, 0, v, ...B_); g.quad(s, s + 1, s + 2, s + 3); };
      if (hb) { const s0 = Gb.c.length; wall(Gb, y0, y0 + 0.5 + hb, 1, k0 * 0.72, k0, L < 2.4 ? 0.01 : Math.max(1, Math.round(L / 4)) / 3); if (sh) for (let q = s0; q < Gb.c.length; q++) Gb.c[q] *= sh[(q - s0) % 3]; const at = AV && AV.ati && !FLOJO && floors > 3 ? 2 : 0;   // las dos plantas de arriba pueden ir de otro color
        wall(G, y0 + 0.5 + hb, top - at * 3.05, (floors - at) / 4, k0 * 0.93, k0 * 1.04); if (at) wall(grp(AV.ati, t), top - at * 3.05, top, at / 4, k0, k0 * 1.04); }
      else wall(G, y0, top, nave ? 1 : fl / 4, k0 * 0.75, k0);
      if ((fl >= 3 || kind === 'casa' || kind === 'casaL') && !nave && !tej) { const c = wc.map(v => v * k0 * 1.03); face(GL, [ax_, az], [bx, bz], top, top + 1, nx, nz, c); face(GL, [bx, bz], [ax_, az], top, top + 1, -nx, -nz, c); }   // pretil de la azotea
      if (kind === 'finca') {   // sus balcones y sus toldos, en finca.js: aquí solo se apunta qué paredes dan a la calle
        if (fl === 5 && bays && street((ax_ + bx) / 2, (az + bz) / 2, nx, nz))
          FINCA.LADOS.push({ o: [bx, bz], t: [-dx / L, -dz / L], n: [nx, nz], L, bays, floors, y: y0 + 0.5 + hb });
        continue;
      }
      // balcones de verdad en las fachadas que miran al mar, en las primeras líneas
      if (fl >= 3 && !nave && !ESQ && L > (IS_MOBILE ? 8 : 5) && (seaD < (IS_MOBILE ? 200 : 330) || AV && AV.bal && !FLOJO) && (nz < -0.5 || street((ax_ + bx) / 2, (az + bz) / 2, nx, nz))) {
        const m = 0.7, e = 1.25, tx = dx / L, tz = dz / L, solid = AV && AV.rail || RAIL[(sd + (ax > 300 ? 1 : 0)) % 6], RG = clear && !solid ? grp('vidrio', t) : GL, rc = solid || (clear ? [0.45, 0.6, 0.62] : wc.map(v => Math.min(1, v * 1.02))), aw0 = AWN[sd % 5];
        // corrido de lado a lado o, donde son sueltos (fachadas.js), uno por vivienda
        const su = AV && AV.sueltos && L > 9 ? Math.round(L / AV.sueltos) : 1, w = L / su, mg = su > 1 ? w * 0.19 : m;
        for (let j = 0; j < su; j++) {
        const m0 = j * w + mg, m1 = (j + 1) * w - mg, a = [ax_ + tx * m0, az + tz * m0], b = [ax_ + tx * m1, az + tz * m1];
        const A = [a[0] + nx * e, a[1] + nz * e], C = [b[0] + nx * e, b[1] + nz * e];
        for (let f = hb ? 0 : 1; f < floors; f++) {
          const y = y0 + 0.5 + hb + f * 3.05;
          for (const [p, sg, cc] of [[y + 0.08, 1, 0.8], [y - 0.12, -1, 0.45]]) { const s = GL.p.length / 3; for (const r of [a, b, C, A]) GL.v(r[0], p, r[1], 0, sg, 0, 0, 0, cc, cc, cc * 0.97); if (sg > 0) GL.i.push(s, s + 1, s + 2, s, s + 2, s + 3); else GL.i.push(s, s + 2, s + 1, s, s + 3, s + 2); }
          face(GL, A, C, y - 0.12, y + 0.08, nx, nz, WHITE); face(GL, a, A, y - 0.12, y + 0.08, -tx, -tz, WHITE); face(GL, C, b, y - 0.12, y + 0.08, tx, tz, WHITE);
          face(RG, A, C, y + 0.14, y + 1.05, nx, nz, rc); face(RG, a, A, y + 0.14, y + 1.05, -tx, -tz, rc); face(RG, C, b, y + 0.14, y + 1.05, tx, tz, rc);
          if (!IS_MOBILE || seaD < 130) for (let u = m0, k = j; u < m1 - 2.6; u += 3.9, k++) if ((sd * 7 + f * 5 + k * 3) % 7 < (AV && AV.ad || 2)) { const aw = AV && AV.aw ? AV.aw[(k + f) % 2] : aw0;   // algún toldo echado
            const p1 = [ax_ + tx * u, az + tz * u], p2 = [p1[0] + tx * 2.7, p1[1] + tz * 2.7], yo = y + 1.75 + ((k + f) % 3) * 0.18, s = GL.p.length / 3;
            for (const sg of [1, -1]) for (const [r, o, h] of [[p2, 0.05, y + 2.65], [p1, 0.05, y + 2.65], [p1, e + 0.12, yo], [p2, e + 0.12, yo]]) GL.v(r[0] + nx * o, h, r[1] + nz * o, nx * 0.6 * sg, 0.8 * sg, nz * 0.6 * sg, 0, 0, ...aw.map(v => v * (sg > 0 ? 1 : 0.6)));
            GL.quad(s + 3, s + 2, s + 1, s); GL.quad(s + 4, s + 5, s + 6, s + 7);
          }
        }
        }
      }
    }
    if (tej) {   // tejado de teja a varias aguas
      const GT = grp('teja', t), e = V3(), f = V3(), c = tej.c.map((v, k) => Math.pow(clamp((v * 0.5 + [0.62, 0.36, 0.25][k] * 0.5) * 1.12, 0, 1), 1.8));
      for (let i = tej.a; i < tej.b; i += 3) {
        const p = [0, 1, 2].map(k => { const j = TI[i + k] * 3; return V3(TV[j] / 10, top + 0.02 + TV[j + 2] / 100, TV[j + 1] / 10); }); e.subVectors(p[1], p[0]); f.subVectors(p[2], p[0]); f.crossVectors(e, f.clone()).normalize(); if (f.y < 0) { f.negate(); [p[1], p[2]] = [p[2], p[1]]; }
        const s = GT.p.length / 3, sx = Math.abs(f.x) > Math.abs(f.z); for (const w of p) GT.v(w.x, w.y, w.z, f.x, f.y, f.z, (sx ? w.z : w.x) / 1.2, (sx ? w.x : w.z) / 1.2, ...c); GT.i.push(s, s + 1, s + 2);
      }
      for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 0.3) { const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L; face(GL, [a[0] + nx * 0.36, a[1] + nz * 0.36], [b[0] + nx * 0.36, b[1] + nz * 0.36], top - 0.12, top + 0.05, nx, nz, [0.8, 0.76, 0.7]); } }
    }
    // la azotea o el tejado, con la propia foto aérea
    const near = zc < 640, Rf = grp(near ? 'azotea' : 'liso', t), s = Rf.p.length / 3, contour = P.map(p => new T.Vector2(p[0], p[1]));
    for (const [x, z] of P) Rf.v(x, top, z, 0, 1, 0, near ? (x - TERR.x0 - t * TILE) / TILE : 0, near ? 1 - (z - TERR.z0) / TILE : 0, ...(near ? [1, 1, 1] : [0.62, 0.45, 0.36]));
    for (const f of T.ShapeUtils.triangulateShape(contour, [])) Rf.i.push(s + f[0], s + f[2], s + f[1]);
  }
  const roofM = TILES.map(map => MAT(0xffffff, 0.95, 0, { map }));
  for (const [id, g] of groups) {
    const [k, t] = id.split('|'); if (!g.i.length) continue;
    const m = new T.Mesh(g.build(), k === 'azotea' ? roofM[+t] : mats[k] || (mats[k] = facade(k))); m.receiveShadow = true; world.add(m);
  }
}

// =====================================================================================
//  VEGETACIÓN: cada árbol y cada mata donde la foto aérea tiene verde; palmeras en los paseos
// =====================================================================================
const PROMS = [URB.pc, URB.pp];   // los paseos marítimos: Nou d'Octubre en Canet y el del Puerto
{
  // copas de hojas: planos con racimos pintados repartidos por una esfera, con las normales hacia fuera
  const leafT = canvasTex(256, 256, (c, w) => {
    c.clearRect(0, 0, w, w);
    for (let i = 0; i < 900; i++) {
      const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 112, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, l = 8 + Math.random() * 12, g = 118 + Math.random() * 90 | 0;
      c.save(); c.translate(x, y); c.rotate(Math.random() * TAU); c.fillStyle = `rgb(${g * 0.8 | 0},${g * 0.95 | 0},${g * 0.55 | 0})`; c.beginPath(); c.ellipse(0, 0, l, l * 0.36, 0, 0, TAU); c.fill(); c.restore();
    }
  });
  function canopy(nq, flat) {
    const G = new Geo(), v = V3(), X = V3(), Y = V3(), N = V3();
    for (let k = 0; k < nq; k++) {
      const y = 1 - 2 * (k + 0.5) / nq, r = Math.sqrt(1 - y * y), a = k * 2.4; N.set(Math.cos(a) * r, y, Math.sin(a) * r);
      X.crossVectors(Math.abs(N.y) > 0.9 ? V3(1, 0, 0) : UP, N).normalize(); Y.crossVectors(N, X); const s = 0.78, ce = V3().copy(N).multiplyScalar(0.42), b = G.p.length / 3;
      for (const [u, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        v.copy(ce).addScaledVector(X, u * s).addScaledVector(Y, w * s); const l = v.length() || 1, sh = 0.55 + 0.45 * clamp(v.y * 0.7 + 0.5, 0, 1);
        G.v(v.x, v.y * flat, v.z, v.x / l, Math.max(0.15, v.y / l + 0.3), v.z / l, (u + 1) / 2, (w + 1) / 2, sh);
      }
      G.quad(b, b + 1, b + 2, b + 3);
    }
    return G.build();
  }
  const leafM = MAT(0xffffff, 0.9, 0, { map: leafT, alphaTest: 0.42, side: T.DoubleSide, vertexColors: true });
  // (dentro del campo de fútbol no crece nada)
  // ni en el paseo de Canet: ahí solo están las palmeras, las adelfas y los setos que se plantan aposta (canet.js)
  const enPaseo = (x, z) => URB.pc.some((a, i, P) => { const b = P[i + 1]; if (!b) return false; const dx = b[0] - a[0], dz = b[1] - a[1], u = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u) < 6; });
  const trees = [], trunks = [], bushes = [], greens = [0xe2ecc2, 0xd2e0b0, 0xc4d8b4, 0xf0f0cc, 0xd8dcaa], Q = TERR.T;
  for (let i = 0; i < Q.length; i += 3) {
    if (IS_MOBILE && (i / 3) % 5 > 2) continue; { const c = URB.cls(Q[i] / 4, Q[i + 1] / 4); if (c === 1 || c === 4 || c === 2 && Q[i + 2] >> 8) continue; const x = Q[i] / 4, z = Q[i + 1] / 4, r = (Q[i + 2] & 255) / 20 * 1.15 + 0.3; if (x > -420 && x < 345 && [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]].some(([a, b]) => URB.cls(x + a, z + b) === 7)) continue; }   // la pista, despejada
    if (AVENIDA.libre(Q[i] / 4, Q[i + 1] / 4) || CANET.libre(Q[i] / 4, Q[i + 1] / 4)) continue;
    if (enPaseo(Q[i] / 4, Q[i + 1] / 4) || CAMINOS.libre(Q[i] / 4, Q[i + 1] / 4)) continue;
    if (Q[i] < -1680 && groundC(Q[i] / 4, Q[i + 1] / 4) === G_.BUILD) continue;   // en Canet, ninguno sale de un tejado
    if (enCampo(Q[i] / 4, Q[i + 1] / 4, 5 + (Q[i + 2] & 255) / 20)) continue;
    if (CLUB.campo(Q[i] / 4, Q[i + 1] / 4)) continue;   // ni en el césped del Náutico
    if (CAMPOV.libre(Q[i] / 4, Q[i + 1] / 4) || ROCAM.libre(Q[i] / 4, Q[i + 1] / 4)) continue;   // ni en la explanada de los paramotores, ni en las rocas
    if (MCIR.libre(Q[i] / 4, Q[i + 1] / 4, (Q[i + 2] & 255) / 40)) continue;   // ni en las calles de las minimotos
    if (VIAS.libre(Q[i] / 4, Q[i + 1] / 4, (Q[i + 2] & 255) / 20)) continue;   // ni en la carretera de dos alturas, que lleva los suyos
    if (TRAZO.libre(Q[i] / 4, Q[i + 1] / 4, 5 + (Q[i + 2] & 255) / 16)) continue;   // ni en el circuito de buggys
    const x = Q[i] / 4, z = Q[i + 1] / 4, r = (Q[i + 2] & 255) / 20, bush = Q[i + 2] >> 8, y = groundH(x, z), k = (i * 7 % 13) / 13;
    if (bush) bushes.push({ x, y: y + r * 0.35, z, ry: k * 6, sx: r * 1.25, sy: r * (0.7 + 0.3 * k), sz: r * 1.25, c: greens[(i / 3) % 5] });
    else { const h = r * 1.5 + 1.6 + k * 1.5; trees.push({ x, y: y + h, z, ry: k * 6, sx: r * 1.15, sy: r * (0.85 + 0.35 * k), sz: r * 1.15, c: greens[(i / 3) % 5] }); trunks.push({ x, y, z, sx: 0.12 + r * 0.05, sy: h, sz: 0.12 + r * 0.05 }); if (z < 420) OBST.push([x, z, 0.3]); }
  }
  for (const [i, { x, z, r }] of CALLEMOTO.ARBOLES.entries()) {   // los de la plaza de las minimotos
    const y = groundH(x, z), h = r * 0.8 + 2.2;
    trees.push({ x, y: y + h, z, ry: i, sx: r * 1.1, sy: r * 0.85, sz: r * 1.1, c: greens[i % 5] });
    trunks.push({ x, y, z, sx: 0.1 + r * 0.05, sy: h, sz: 0.1 + r * 0.05 });
    if (r < 3) OBST.push([x, z, 0.3]);
  }
  for (const [i, [x, z, r, duro]] of VIAS.ARBOLES.entries()) {   // los de la carretera de dos alturas y su bosque
    const y = groundH(x, z), k = (i * 7 % 13) / 13, h = VIAS.talud(x, z) ? r * 0.5 + 1.5 + 0.5 * k : r * 0.85 + 1.9 + k;
    trees.push({ x, y: y + h, z, ry: k * 6, sx: r * 1.15, sy: r * (0.9 + 0.25 * k), sz: r * 1.15, c: greens[i % 5] });
    trunks.push({ x, y: y - 0.1, z, sx: 0.12 + r * 0.05, sy: h, sz: 0.12 + r * 0.05 });
    if (duro) OBST.push([x, z, 0.3]);
  }
  for (const [x, z, r] of PLANOM.ARBOLES) {   // los del muelle de tierra adentro (muelle-plano.js)
    const h = r * 0.8 + 1.6, i = Math.round(x + z);
    trees.push({ x, y: 2.2 + h, z, ry: i, sx: r * 1.1, sy: r * 0.85, sz: r * 1.1, c: greens[i % 5] });
    trunks.push({ x, y: 2.2, z, sx: 0.1 + r * 0.05, sy: h, sz: 0.1 + r * 0.05 });
    OBST.push([x, z, 0.3]);
  }
  const trG = new T.CylinderGeometry(0.75, 1, 1, 6, 1, true); trG.translate(0, 0.5, 0);
  instChunks(canopy(IS_MOBILE ? 9 : 14, 1), leafM, trees, true); instChunks(trG, MAT(0x6b5641, 0.95), trunks); instChunks(canopy(IS_MOBILE ? 6 : 8, 0.8), leafM, bushes);

  // ---- palmeras: datileras y alguna washingtonia
  const frondTex = canvasTex(128, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.strokeStyle = '#6b7f3a'; c.lineWidth = 4; c.beginPath(); c.moveTo(w / 2, h); c.lineTo(w / 2, 0); c.stroke();
    for (let y = 12; y < h - 10; y += 5) { const len = (w / 2 - 6) * Math.sin(Math.PI * (1 - y / h)) + 8; c.strokeStyle = ['#54823a', '#668f42', '#7aa24e'][y % 3]; c.lineWidth = 2.6; c.beginPath(); c.moveTo(w / 2, y); c.lineTo(w / 2 - len, y - 18); c.moveTo(w / 2, y); c.lineTo(w / 2 + len, y - 18); c.stroke(); }
  });
  const crown = (() => {   // las 30 hojas de la copa en una sola geometría, arqueadas
    const G = new Geo(), NF = 30, SG = 5;
    for (let f = 0; f < NF; f++) {
      const a = f * 2.4, up = 1.15 - 1.75 * (f / NF), ca = Math.cos(a), sa = Math.sin(a), b0 = G.p.length / 3; let r = 0.15, y = 0, e = up;
      for (let k = 0; k <= SG; k++) {
        const w = 0.4 * Math.sin(Math.PI * (0.18 + 0.78 * k / SG)) + 0.05; for (const s of [-1, 1]) G.v(ca * r - sa * w * s, y - w * 0.25, sa * r + ca * w * s, ca * 0.3, 0.95, sa * 0.3, (s + 1) / 2, k / SG, 0.6 + 0.4 * (up + 0.6) / 1.75);
        if (k < SG) { r += Math.cos(e) * 0.82; y += Math.sin(e) * 0.82; e -= 0.36; }
      }
      for (let k = 0; k < SG; k++) { const p = b0 + k * 2; G.quad(p, p + 1, p + 3, p + 2); }
    }
    return G.build();
  })();
  const HG = buildCalles(); instChunks(canopy(IS_MOBILE ? 5 : 8, 0.8), leafM, HG); instChunks(canopy(IS_MOBILE ? 7 : 10, 1), leafM, [...AVENIDA.pon(), ...CENTRO.SETOS], true);   // calles, paseos, tapias, coches… (calles.js) y el seto del paseo
  const palms = []; for (const [P, off, st] of [[PROMS[1], 8, 11], [PROMS[1], 13, 11]]) for (const q of along(P, st, off)) if (URB.cls(q.x, q.z) === 2 && groundC(q.x, q.z) !== G_.BUILD && !nearAcc(q.x, q.z, 1.6) && Math.hypot(q.x - 601, q.z - 247.6) > 12 && !OBST.some(o => Math.hypot(o[0] - q.x, o[1] - q.z) < o[2] + 0.9)) palms.push({ ...q, wash: (Math.abs(q.x) * 7 | 0) % 5 === 0 });
  for (const q of along([[-690, -14], [-440, -8]], 12)) if (![[0, 0], [1.6, 0], [-1.6, 0]].some(([a, b]) => URB.cls(q.x + a, q.z + b) === 1)) palms.push({ ...q, wash: true });
  for (const [x, z] of [[-1333, 21], [-1335.6, 17.5], [-1338, 21.6], [-1339.4, 16.4], [-1342, 19.5], [-1336.8, 12.8], [-1341.6, 13.6]]) palms.push({ x, z, wash: true });   // el grupo de palmeras altas del Racó de Mar
  for (const [x, z] of PASEO.PALMAS) palms.push({ x, z, wash: true });   // las del paseo del Pantalán (paseo.js)
  for (const [x, z] of [[1214.3, 529.2], [1213.9, 531.3], [1549, 341], [1555, 335.5], [1562, 333], [1551, 332]]) palms.push({ x, z, wash: false });   // la rotonda del control y el parking de la travesía
  CANET.siembra();
  for (const q of [...CANET.PALMAS, ...GOLFD.PALMAS]) palms.push({ ...q, wash: false });
  palms.push(...CENTRO.PALMAS, ...CALLEMOTO.PALMAS, ...PLANOM.PALMAS);
  const pt = [], pc = [];
  for (const q of palms) { const k = Math.abs((q.x * 13.7) % 1), h = q.h || (q.wash ? 9 + 5 * k : 5 + 3 * k), g = q.baja ? 0.2 : q.fina ? 0.16 : q.wash ? 0.19 : q.h ? 0.26 : 0.32, y = groundH(q.x, q.z); pt.push({ x: q.x, y: y - 0.1, z: q.z, sx: g, sy: h, sz: g, rz: 0.05 * (k - 0.5) }); pc.push({ x: q.x, y: y + h - 0.1, z: q.z, ry: k * 6, s: q.s || (q.wash ? 0.62 : 1.05) }); OBST.push([q.x, q.z, 0.55]); }
  const barkT = canvasTex(64, 256, (c, w, h) => { c.fillStyle = '#8a745a'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 9) { c.fillStyle = y % 2 ? '#6d5a44' : '#9c866a'; for (let x = -8; x < w; x += 16) { c.beginPath(); c.moveTo(x + (y % 18 ? 8 : 0), y); c.lineTo(x + 8 + (y % 18 ? 8 : 0), y + 8); c.lineTo(x + 16 + (y % 18 ? 8 : 0), y); c.fill(); } } }, { repeat: true }); barkT.repeat.set(2, 5);
  const ptG = new T.CylinderGeometry(0.85, 1.15, 1, 9, 1, true); ptG.translate(0, 0.5, 0);
  instChunks(ptG, MAT(0xffffff, 0.95, 0, { map: barkT }), pt, true); instChunks(crown, MAT(0xffffff, 0.8, 0, { map: frondTex, alphaTest: 0.35, side: T.DoubleSide, vertexColors: true }), pc, true);

  // ---- farolas y bancos de los paseos
  const lampG = mergeParts([[new T.CylinderGeometry(0.06, 0.1, 7, 8), 0x3b3f44, [0, 3.5, 0]], [new T.BoxGeometry(1.5, 0.1, 0.24), 0x3b3f44, [0.6, 7, 0]], [new T.BoxGeometry(0.5, 0.05, 0.2), 0xf4f1df, [1.05, 6.93, 0]]]);
  const benchG = mergeParts([[new T.BoxGeometry(1.8, 0.07, 0.45), 0xa77a4b, [0, 0.45, 0]], [new T.BoxGeometry(1.8, 0.4, 0.06), 0xa77a4b, [0, 0.78, 0.24], [0.15, 0, 0]], [new T.BoxGeometry(0.08, 0.45, 0.45), 0x55585c, [-0.75, 0.22, 0]], [new T.BoxGeometry(0.08, 0.45, 0.45), 0x55585c, [0.75, 0.22, 0]]]);
  const lamps = [], benches = [], vcM = MAT(0xffffff, 0.7, 0.1, { vertexColors: true });
  CANET.pon(canopy, leafM);
  GOLFD.pon(canopy, leafM);
  const tapado = q => OBST.some(o => Math.hypot(o[0] - q.x, o[1] - q.z) < o[2] + 0.9);
  for (const P of PROMS) { for (const q of along(P, 30, P === URB.pc ? 6 : -2.6)) if (P !== URB.pc || URB.cls(q.x, q.z) === 2 && !tapado(q)) lamps.push({ x: q.x, y: groundH(q.x, q.z), z: q.z, ry: -q.a + (P === URB.pc ? 1 : -1) * Math.PI / 2 }); for (const q of along(P, 42, P === URB.pc ? -4.9 : -3.9)) if (P !== URB.pc || !tapado(q)) benches.push({ x: q.x, y: groundH(q.x, q.z), z: q.z, ry: -q.a }); }
  benches.mv = { r: 0.75, ma: 60, tu: 5.5, al: 0.28 }; lamps.mv = { r: 0.2, ma: 70, tu: 4, al: 0.12 }; instChunks(lampG, vcM, lamps, true); instChunks(benchG, vcM, benches, true); for (const b of benches) OBST.push([b.x, b.z, 0.9]); for (const l of lamps) OBST.push([l.x, l.z, 0.2]);
  PASEO.pon();
}

// =====================================================================================
//  LA PLAYA: pasarelas de madera, sombrillas, hamacas, toallas, torres de vigilancia, chiringuitos, redes y gente
// =====================================================================================
{
  const woodT = canvasTex(128, 128, (c, w, h) => { for (let y = 0; y < h; y += 16) { const g = 150 + Math.random() * 40 | 0; c.fillStyle = `rgb(${g},${g * 0.8 | 0},${g * 0.58 | 0})`; c.fillRect(0, y, w, 15); c.fillStyle = '#4b3a28'; c.fillRect(0, y + 15, w, 1.5); for (let i = 0; i < 8; i++) { c.fillStyle = 'rgba(60,40,20,.18)'; c.fillRect(0, y + Math.random() * 14, w, 1); } } }, { repeat: true });
  const woodM = MAT(0xffffff, 0.9, 0, { map: woodT, side: T.DoubleSide }), vcM = MAT(0xffffff, 0.8, 0, { vertexColors: true, side: T.DoubleSide });
  const walks = URB.acc.map(l => l[0][1] > l[l.length - 1][1] ? l[0] : l[l.length - 1]);   // las pasarelas de verdad (calles.js): su extremo de arriba
  // pasillos de 60 m cada 180 sin sombrillas, para entrar y salir con la cometa (como los canales náuticos)
  const inPost = (x, z) => x > -1306 && x < -1264 && z > -29 && z < 32 || x > -1300 && x < -1280 && z > -62 && z < 0;   // el puesto de Canet y el camino de su gente (puesto.js)
  const free = (x, z, r = 3) => groundC(x, z) === G_.SAND && !inPost(x, z) && !inLane(x) && Math.hypot(x - JEEP_HOME.x, z - JEEP_HOME.z) > 9 && !TOWERS.some(t => Math.hypot(x - t[0], z - t[1]) < 6) && !nearAcc(x, z, r) && OBST.every(o => (o[0] - x) ** 2 + (o[1] - z) ** 2 > (o[2] + 1.6) ** 2);
  // sombrillas: gajos de dos colores y palo
  const umb = (a, b) => {
    const g = new T.ConeGeometry(1.15, 0.55, 12, 1, true).toNonIndexed(), n = g.attributes.position.count, A = new T.Color(a), B = new T.Color(b);
    const G = mergeParts([[g, 0xffffff, [0, 2.05, 0]], [new T.CylinderGeometry(0.025, 0.025, 2.3, 6), 0xe8e8e8, [0, 1.12, 0]]]), col = G.attributes.color;
    for (let i = 0; i < n; i++) { const k = Math.floor(i / 6) % 2 ? A : B; col.setXYZ(i, k.r, k.g, k.b); } return G;
  };
  const umbG = [umb('#d93a35', '#f6f3ea'), umb('#2676b8', '#f6f3ea'), umb('#efb42c', '#f6f3ea'), umb('#2f9a74', '#e9f0dc')];
  const straw = mergeParts([[new T.ConeGeometry(1.5, 0.75, 14, 2, true), 0xc7a565, [0, 2.35, 0]], [new T.ConeGeometry(1.0, 0.5, 14, 1, true), 0xb48f52, [0, 2.62, 0]], [new T.CylinderGeometry(0.05, 0.05, 2.4, 6), 0x8a6a45, [0, 1.2, 0]]]);
  const lounger = mergeParts([[new T.BoxGeometry(0.62, 0.05, 1.3), 0x2d7fae, [0, 0.32, 0.25]], [new T.BoxGeometry(0.62, 0.05, 0.75), 0x2d7fae, [0, 0.5, -0.72], [0.55, 0, 0]], [new T.BoxGeometry(0.66, 0.04, 0.05), 0xf0f0ec, [0, 0.3, 0.88]], ...[[-0.28, -0.4], [0.28, -0.4], [-0.28, 0.8], [0.28, 0.8]].map(([x, z]) => [new T.BoxGeometry(0.04, 0.32, 0.04), 0xf0f0ec, [x, 0.16, z]])]);
  const towel = new T.BoxGeometry(0.85, 0.03, 1.8), umbs = [[], [], [], []], straws = [], beds = [], towels = [], TC = [0xe0554a, 0x3f86c4, 0xf2c14e, 0x5cb38a, 0xf4f1ea, 0xd77fb0];
  // gente (de pie, sentada, tumbada), hecha con cápsulas suaves
  const cap = (r, l) => new T.CapsuleGeometry(r, l, 3, 8), sph = r => new T.SphereGeometry(r, 10, 8);
  const person = (skin, hair, suit, fem) => ({
    stand: mergeParts([[cap(0.075, 0.68), skin, [-0.1, 0.46, 0], [0, 0, 0.03]], [cap(0.075, 0.68), skin, [0.1, 0.46, 0.04], [-0.05, 0, -0.03]], [cap(0.135, 0.16), suit, [0, 0.93, 0], [0, 0, 1.57], [1, 1, 0.85]], [cap(0.15, 0.3), skin, [0, 1.2, 0], [0, 0, 0], [1.05, 1, 0.7]], ...(fem ? [[cap(0.156, 0.02), suit, [0, 1.3, 0.005], [0, 0, 1.57], [0.6, 1.05, 0.75]]] : []),
      [cap(0.045, 0.5), skin, [-0.25, 1.13, 0.02], [0.1, 0, -0.14]], [cap(0.045, 0.5), skin, [0.25, 1.13, 0.05], [-0.25, 0, 0.14]], [cap(0.05, 0.06), skin, [0, 1.48, 0]], [sph(0.105), skin, [0, 1.62, 0.01], [0, 0, 0], [0.9, 1.1, 1]], [sph(0.115), hair, [0, 1.655, -0.02], [0, 0, 0], [0.95, 0.95, 1]], ...(fem ? [[cap(0.06, 0.16), hair, [0, 1.5, -0.09]]] : [])]),
    sit: mergeParts([[cap(0.075, 0.36), skin, [-0.11, 0.3, 0.3], [0.7, 0, 0]], [cap(0.075, 0.36), skin, [0.11, 0.3, 0.3], [0.7, 0, 0]], [cap(0.06, 0.36), skin, [-0.11, 0.25, 0.62], [-0.45, 0, 0]], [cap(0.06, 0.36), skin, [0.11, 0.25, 0.62], [-0.45, 0, 0]], [cap(0.14, 0.14), suit, [0, 0.13, 0], [0, 0, 1.57]], [cap(0.15, 0.3), skin, [0, 0.42, -0.03], [-0.15, 0, 0], [1.05, 1, 0.7]],
      [cap(0.045, 0.5), skin, [-0.26, 0.36, -0.12], [0.35, 0, -0.1]], [cap(0.045, 0.5), skin, [0.26, 0.36, -0.12], [0.35, 0, 0.1]], [sph(0.105), skin, [0, 0.85, -0.03], [0, 0, 0], [0.9, 1.1, 1]], [sph(0.115), hair, [0, 0.885, -0.055]]]),
    lie: mergeParts([[cap(0.075, 0.68), skin, [-0.1, 0.12, 0.5], [1.57, 0, 0.05]], [cap(0.075, 0.68), skin, [0.1, 0.12, 0.5], [1.57, 0, -0.05]], [cap(0.13, 0.16), suit, [0, 0.14, 0], [0, 0, 1.57]], [cap(0.15, 0.32), skin, [0, 0.14, -0.3], [1.57, 0, 0], [1.05, 1, 0.75]], [cap(0.045, 0.5), skin, [-0.27, 0.1, -0.2], [1.57, 0, 0.1]], [cap(0.045, 0.5), skin, [0.27, 0.1, -0.2], [1.57, 0, -0.1]], [sph(0.105), skin, [0, 0.17, -0.7]], [sph(0.112), hair, [0, 0.17, -0.74]]]),
  });
  const ppl = [person(0xc98f68, 0x2a1c14, 0x244a86, false), person(0xd6a27c, 0x6a4526, 0xd6453f, true), person(0xb67a54, 0x18120e, 0x1c1f24, true), person(0xdcae8a, 0x9a7440, 0x2f8f68, false)].map(p => ({ g: p, stand: [], sit: [], lie: [] }));
  const R1 = (() => { let s = 777; return (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (b - a) * s / 2147483647; }; })();
  // zonas de hamacas y grupos sueltos por toda la playa
  for (const [xa, xb] of [[-1010, -930], [640, 730], [1010, 1070]]) for (let x = xa; x < xb; x += 5.2) for (let r = 0; r < 4; r++) {
    const z = shoreZ(x) + 24 + r * 5; if (!free(x, z)) continue; const y = groundH(x, z); straws.push({ x, y, z }); OBST.push([x, z, 0.35]);
    for (const s of [-0.9, 0.9]) OBST.push([x + s, z + 0.2, 0.7]), beds.push({ x: x + s, y: groundH(x + s, z), z: z + 0.2, ry: Math.PI + R1(-0.05, 0.05) });
    if (R1() < 0.3) { const q = { x: x + 0.9, y: y + 0.28, z: z + 0.1, ry: Math.PI }; ppl[R1(0, 4) | 0].lie.push(q); beds[beds.length - 1].la = q; }
  }
  const NG = IS_MOBILE ? 150 : 260;
  for (let i = 0; i < NG; i++) {
    const x = i % 3 ? R1(460, 1500) : R1(-1700, -790), z = shoreZ(x) + 9 + Math.pow(R1(), 1.6) * 46; if (!free(x, z)) continue;
    const y = groundH(x, z), a = R1(0, TAU); umbs[R1(0, 4) | 0].push({ x, y: y - 0.05, z, ry: a, rx: R1(-0.12, 0.12), rz: R1(-0.12, 0.12) }); OBST.push([x, z, 0.3]);
    for (let k = 0, nk = 1 + R1(0, 3); k < nk; k++) {
      const b = a + k * 1.3 + R1(-0.2, 0.2), tx = x + Math.cos(b) * 1.5, tz = z + Math.sin(b) * 1.5, ty = groundH(tx, tz); towels.push({ x: tx, y: ty + 0.03, z: tz, ry: -b, c: TC[R1(0, 6) | 0] });
      if (R1() < 0.7) { const P = ppl[R1(0, 4) | 0]; (R1() < 0.5 ? P.lie : P.sit).push({ x: tx, y: ty + 0.03, z: tz, ry: -b + Math.PI, s: R1(0.92, 1.06) }); OBST.push([tx, tz, 0.6]); }
    }
    if (R1() < 0.35) { ppl[R1(0, 4) | 0].stand.push({ x: x + 2.4, y: groundH(x + 2.4, z), z, ry: R1(0, TAU), s: R1(0.92, 1.08) }); OBST.push([x + 2.4, z, 0.35]); }
  }
  for (let i = 0; i < 70; i++) { const x = i % 3 ? R1(470, 1500) : R1(-1700, -790), z = shoreZ(x) + R1(-4, 5); if (groundH(x, z) < -0.6 || inLane(x)) continue; ppl[i % 4].stand.push({ x, y: groundH(x, z), z, ry: R1(0, TAU), s: R1(0.9, 1.08) }); OBST.push([x, z, 0.35]); }   // paseando por la orilla y mojándose los pies
  for (let i = 0; i < 60; i++) { const q = along(PROMS[i % 2], 11, -3.1 + R1(-0.3, 0.3)), o = q[R1(0, q.length) | 0]; if (i % 5 > 1) continue; ppl[i % 4].stand.push({ x: o.x, y: groundH(o.x, o.z), z: o.z, ry: -o.a + (i % 4 < 2 ? 1 : -1) * Math.PI / 2, s: R1(0.92, 1.06) }); OBST.push([o.x, o.z, 0.35]); }
  for (const l of umbs) l.mv = { r: 0.35, ma: 8, tu: 1.2, al: 0.15, pie: 1 }; straws.mv = { r: 0.4, ma: 26, tu: 2.5, al: 0.2 }; beds.mv = { r: 0.6, ma: 14, tu: 6, al: 0.35, ang: 3 }; for (const p of ppl) { p.stand.mv = { ge: true }; p.sit.mv = { ge: true, no: 1 }; p.lie.mv = { ge: true, no: 1, la: 1 }; }
  umbs.forEach((l, i) => instChunks(umbG[i], vcM, l, true)); instChunks(straw, vcM, straws, true); instChunks(lounger, vcM, beds, true); instChunks(towel, MAT(0xffffff, 0.95), towels);
  for (const p of ppl) for (const k of ['stand', 'sit', 'lie']) instChunks(p.g[k], vcM, p[k], true);

  // torres de vigilancia, banderas, redes de vóley, duchas y papeleras
  const C4 = [[-1, -1], [1, -1], [-1, 1], [1, 1]], W1 = 0x7a4a30, W2 = 0x8d5a3b, W3 = 0x63392a, W4 = 0x9a6a47, ROOF = 0x7d4038;
  // las torres de madera de verdad: patas cruzadas, balcón con barandilla, caseta con las trampillas levantadas, escalera y socorrista
  const beam = (p, q, w, d, c) => { const A = V3(...p), D = V3(...q).sub(A), L = D.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, D.clone().normalize())); return [new T.BoxGeometry(w, L, d), c, A.addScaledVector(D, 0.5).toArray(), [e.x, e.y, e.z]]; };
  const H = 3, F1 = H + 0.12, tw = [];
  for (const [i, k] of C4) { tw.push(beam([i * 1.15, -0.4, k * 1.15], [i * 0.85, H, k * 0.85], 0.2, 0.2, W3), beam([i * 0.9, H - 0.7, k * 0.9], [i * 1.55, H - 0.05, k * 1.55], 0.11, 0.11, W3)); }
  for (const s of [-1, 1]) { tw.push(beam([-1.1, 0.35, s * 1.1], [0.88, H - 0.5, s * 0.88], 0.13, 0.07, W1), beam([1.1, 0.35, s * 1.1], [-0.88, H - 0.5, s * 0.88], 0.13, 0.07, W1), beam([s * 1.1, 0.35, -1.1], [s * 0.88, H - 0.5, 0.88], 0.07, 0.13, W1), beam([s * 1.1, 0.35, 1.1], [s * 0.88, H - 0.5, -0.88], 0.07, 0.13, W1), [new T.BoxGeometry(3.3, 0.2, 0.12), W3, [0, H - 0.05, s * 0.86]], [new T.BoxGeometry(3.4, 0.22, 0.07), W1, [0, H + 0.02, s * 1.7]], [new T.BoxGeometry(0.07, 0.22, 3.4), W1, [s * 1.7, H + 0.02, 0]]); }
  for (let i = 0; i < 17; i++) tw.push([new T.BoxGeometry(0.19, 0.05, 3.4), i % 3 ? W2 : W4, [-1.6 + i * 0.2, H + 0.1, 0]]);   // tarima
  for (const y of [0.32, 0.6, 0.88]) { for (const s of [-1, 1]) tw.push([new T.BoxGeometry(0.05, 0.13, 3.4), W2, [s * 1.68, F1 + y, 0]]); tw.push([new T.BoxGeometry(3.4, 0.13, 0.05), W2, [0, F1 + y, -1.68]], [new T.BoxGeometry(2.3, 0.13, 0.05), W2, [-0.55, F1 + y, 1.68]]); }   // barandilla, con el hueco de la escalera detrás
  for (const s of [-1, 1]) tw.push([new T.BoxGeometry(0.16, 0.05, 3.5), W4, [s * 1.68, F1 + 1.0, 0]]); tw.push([new T.BoxGeometry(3.5, 0.05, 0.16), W4, [0, F1 + 1.0, -1.68]]);
  for (const [x, z] of [...C4.map(([i, k]) => [i * 1.62, k * 1.62]), [0, -1.62], [-1.62, 0], [1.62, 0], [0.62, 1.62]]) tw.push([new T.BoxGeometry(0.11, 1.02, 0.11), W1, [x, F1 + 0.5, z]]);
  for (const [i, k] of C4) tw.push([new T.BoxGeometry(0.12, 2.25, 0.12), W3, [i * 0.76, F1 + 1.12, k * 0.76]]);   // caseta
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const u = -0.68 + i * 0.17, c = i % 2 ? W1 : W2; tw.push([new T.BoxGeometry(0.16, 1.0, 0.05), c, [u, F1 + 0.5, s * 0.78]], [new T.BoxGeometry(0.05, 1.0, 0.16), c, [s * 0.78, F1 + 0.5, u]]); }
  tw.push([new T.BoxGeometry(1.7, 0.12, 1.7), W3, [0, F1 + 2.25, 0]], [new T.ConeGeometry(1.5, 0.5, 4), ROOF, [0, F1 + 2.55, 0], [0, Math.PI / 4, 0]], [new T.BoxGeometry(1.45, 0.05, 1.45), W3, [0, F1 + 1.0, 0]]);
  for (let k = 0; k < 4; k++) { const an = k * Math.PI / 2, c = Math.cos(an), n = Math.sin(an), al = 0.16, o = 0.86 + 0.5 * Math.cos(al), g = new T.BoxGeometry(1.5, 0.05, 1.0); g.rotateX(-al); g.rotateY(an); tw.push([g, ROOF, [n * o, F1 + 2.2 + 0.5 * Math.sin(al), c * o]]); for (const s of [-1, 1]) tw.push(beam([n * 0.8 + c * s * 0.66, F1 + 1.45, c * 0.8 - n * s * 0.66], [n * 1.55 + c * s * 0.66, F1 + 2.24, c * 1.55 - n * s * 0.66], 0.035, 0.035, W3)); }   // trampillas levantadas
  for (const s of [-1, 1]) tw.push(beam([1.17 + s * 0.32, -0.3, 2.95], [1.17 + s * 0.32, F1 + 0.95, 1.55], 0.07, 0.11, W1)); for (let i = 0; i < 10; i++) { const y = 0.12 + i * 0.31; tw.push([new T.BoxGeometry(0.62, 0.05, 0.13), W4, [1.17, y, 2.95 - (y + 0.3) * 0.32]]); }   // escalera
  tw.push([new T.CylinderGeometry(0.03, 0.035, 4.4, 8), W4, [-1.72, F1 + 2.1, 1.72]]); { const f = new T.PlaneGeometry(1.15, 0.75, 8, 3), p = f.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.09 * Math.sin(p.getX(i) * 6) * (p.getX(i) + 0.57)); f.computeVertexNormals(); const f2 = f.clone(); f2.index.array.reverse(); f2.attributes.normal.array.forEach((v, i, q) => { q[i] = -v; }); for (const q of [f, f2]) tw.push([q, 0x1f9a58, [-1.13, F1 + 3.85, 1.72]]); }
  // el socorrista, asomado mirando al mar
  const gd = [];   // el de la torre del espigón va aparte (torre.js): se mueve y habla
  { const X = -1.05, Z = -1.3, SK = 0xb87850; for (const s of [-1, 1]) gd.push([new T.CapsuleGeometry(0.065, 0.62, 4, 10), SK, [X + s * 0.1, F1 + 0.4, Z]], [new T.CapsuleGeometry(0.095, 0.24, 4, 10), 0xc4211f, [X + s * 0.1, F1 + 0.74, Z]], beam([X + s * 0.22, F1 + 1.36, Z], [X + s * 0.27, F1 + 1.08, Z - 0.14], 0.09, 0.09, 0xd8ec2e), beam([X + s * 0.27, F1 + 1.1, Z - 0.13], [X + s * 0.2, F1 + 1.05, Z - 0.36], 0.065, 0.065, SK)); gd.push([new T.CapsuleGeometry(0.165, 0.32, 5, 12), 0xd8ec2e, [X, F1 + 1.17, Z], [0, 0, 0], [1.1, 1, 0.75]], [new T.CylinderGeometry(0.05, 0.05, 0.12, 8), SK, [X, F1 + 1.5, Z]], [new T.SphereGeometry(0.115, 14, 10), SK, [X, F1 + 1.63, Z - 0.01]], [new T.SphereGeometry(0.122, 14, 8, 0, TAU, 0, 1.5), 0xc4211f, [X, F1 + 1.66, Z]], [new T.CylinderGeometry(0.1, 0.1, 0.015, 12), 0xc4211f, [X, F1 + 1.68, Z - 0.11]]); }
  const T3 = TOWERS.slice(0, 3).map(([x, z]) => { const n = shoreZ(x + 25) - shoreZ(x - 25); for (const [i, k] of C4) OBST.push([x + i, z + k, 0.35]); return { x, y: groundH(x, z), z, ry: -Math.atan2(n, 50) }; }); inst(mergeParts(tw), vcM, T3, world, true); inst(mergeParts(gd), vcM, T3.slice(1), world, true); TOWER1 = T3[0];
  // Canet: la silla alta de madera, con los escalones delante, el techo inclinado y el socorrista sentado, de rosa
  const tc = [];
  for (const s of [-1, 1]) {
    tc.push(beam([s * 0.78, -0.3, -1.3], [s * 0.42, 2.62, -0.2], 0.09, 0.15, W1), beam([s * 0.78, -0.3, 1.55], [s * 0.42, 2.75, 0.12], 0.09, 0.15, W1), beam([s * 0.42, 1.9, 0.36], [s * 0.42, 3.95, 0.36], 0.09, 0.11, W3));   // patas y pies derechos
    tc.push(beam([s * 0.72, 0.62, -0.98], [s * 0.7, 0.62, 1.15], 0.06, 0.13, W2), beam([s * 0.56, 1.55, -0.6], [s * 0.56, 1.55, 0.72], 0.05, 0.11, W2), beam([s * 0.68, 0.66, 1.1], [s * 0.5, 2.1, -0.36], 0.05, 0.1, W2));   // largueros y riostras
    tc.push(beam([s * 0.42, 3.05, 0.36], [s * 0.5, 3.72, -0.42], 0.06, 0.08, W2), beam([s * 0.46, 2.72, 0.42], [s * 0.46, 2.72, -0.42], 0.1, 0.05, W4), beam([s * 0.46, 2.4, -0.34], [s * 0.46, 2.72, -0.38], 0.06, 0.06, W2), beam([s * 0.5, 4.02, 0.52], [s * 0.5, 3.6, -0.8], 0.06, 0.1, W3));   // jabalcones, reposabrazos y cabios
  }
  for (const y of [0.35, 0.8, 1.25, 1.7, 2.1]) { const k = (y + 0.3) / 2.92; tc.push([new T.BoxGeometry(2 * (0.78 - 0.36 * k) + 0.12, 0.06, 0.24), W4, [0, y, -1.3 + 1.1 * k - 0.05]]); }   // escalones
  tc.push([new T.BoxGeometry(1.45, 0.13, 0.06), W2, [0, 0.62, 1.12]], [new T.BoxGeometry(1.0, 0.11, 0.05), W2, [0, 1.9, 0.5]], [new T.BoxGeometry(1.0, 0.1, 0.05), W2, [0, 3.35, 0.36]], [new T.BoxGeometry(0.98, 0.06, 0.62), W4, [0, 2.42, -0.02]], ...[2.62, 2.8, 2.98].map(y => [new T.BoxGeometry(0.86, 0.13, 0.04), W4, [0, y, 0.29]]));
  for (let i = 0; i < 9; i++) { const u = (i - 4) / 4; tc.push([new T.BoxGeometry(1.6, 0.035, 0.172), i % 2 ? W2 : W4, [0, 3.86 + u * 0.21, -0.14 + u * 0.66], [-0.308, 0, 0]]); }   // techo de tablas, caído hacia el mar
  tc.push([new T.CylinderGeometry(0.018, 0.022, 3, 8), 0xe9e6de, [0.5, 4.4, 0.46]], [new T.BoxGeometry(0.02, 0.5, 0.75), 0x1f9a58, [0.5, 5.6, 0.85]]);
  { const SK = 0xc08a62, PK = 0xff4f7d, Z = 0.06, Y = 2.45; for (const s of [-1, 1]) tc.push(beam([s * 0.09, Y + 0.1, Z], [s * 0.13, Y + 0.1, Z - 0.42], 0.15, 0.14, 0x1d2330), beam([s * 0.13, Y + 0.08, Z - 0.42], [s * 0.12, Y - 0.33, Z - 0.5], 0.085, 0.085, SK), [new T.BoxGeometry(0.08, 0.06, 0.22), SK, [s * 0.12, Y - 0.35, Z - 0.57]], beam([s * 0.21, Y + 0.56, Z + 0.02], [s * 0.25, Y + 0.32, Z - 0.08], 0.09, 0.09, PK), beam([s * 0.25, Y + 0.32, Z - 0.08], [s * 0.07, Y + 0.3, Z - 0.3], 0.065, 0.065, SK));
    tc.push([new T.CapsuleGeometry(0.16, 0.3, 5, 12), PK, [0, Y + 0.36, Z + 0.04], [0, 0, 0], [1.1, 1, 0.75]], [new T.CylinderGeometry(0.05, 0.05, 0.12, 8), SK, [0, Y + 0.7, Z + 0.02]], [new T.SphereGeometry(0.115, 14, 10), SK, [0, Y + 0.83, Z]], [new T.SphereGeometry(0.123, 14, 8, 0, TAU, 0, 1.6), 0x2a1c14, [0, Y + 0.86, Z + 0.015]], [new T.BoxGeometry(0.12, 0.06, 0.09), 0x14171a, [0, Y + 0.34, Z - 0.34]]); }
  tc.push([new T.TorusGeometry(0.27, 0.075, 8, 22, 4.4), 0xd3222a, [-0.35, 0.36, -1.42], [-0.25, 0, 2.5]], [new T.CapsuleGeometry(0.1, 0.42, 5, 12), 0xf2641c, [0.86, 0.45, -1.12], [-0.35, 0, 0.12]], [new T.BoxGeometry(0.3, 0.42, 0.14), 0xc4211f, [-0.74, 1.0, -0.62], [0, 0.3, 0]]);   // boyas de rescate y botiquín
  inst(mergeParts(tc), vcM, TOWERS.slice(3).map(([x, z]) => { const n = shoreZ(x + 25) - shoreZ(x - 25); for (const [i, k] of C4) OBST.push([x + i, z + k, 0.35]); return { x, y: groundH(x, z), z, ry: -Math.atan2(n, 50) }; }), world, true);
  const net = mergeParts([[new T.CylinderGeometry(0.05, 0.05, 2.5, 8), 0xe8e8e4, [-4.6, 1.25, 0]], [new T.CylinderGeometry(0.05, 0.05, 2.5, 8), 0xe8e8e4, [4.6, 1.25, 0]], [new T.BoxGeometry(9.2, 0.06, 0.02), 0xffffff, [0, 2.4, 0]], [new T.BoxGeometry(9.2, 0.04, 0.02), 0xffffff, [0, 1.5, 0]],
    ...Array.from({ length: 5 }, (_, i) => [new T.BoxGeometry(9.2, 0.012, 0.01), 0x33363a, [0, 1.65 + i * 0.15, 0]]), ...Array.from({ length: 40 }, (_, i) => [new T.BoxGeometry(0.012, 0.9, 0.01), 0x33363a, [-4.5 + i * 0.23, 1.95, 0]])]);
  inst(net, vcM, [[1070, 172], [1121, 187], [1086, 178], [-1120, -20], [-1100, -20]].map(([x, z]) => ({ x, y: groundH(x, z), z, ry: 1.45 })), world, true);
  const shower = mergeParts([[new T.CylinderGeometry(0.06, 0.06, 2.3, 8), 0xb9bdc0, [0, 1.15, 0]], [new T.BoxGeometry(0.5, 0.05, 0.05), 0xb9bdc0, [0.22, 2.25, 0]], [new T.BoxGeometry(1.5, 0.08, 1.5), 0x9c9a94, [0.3, 0.04, 0]]]);
  const bin = mergeParts([[new T.CylinderGeometry(0.28, 0.24, 0.8, 12), 0x2f6fb0, [0, 0.45, 0]], [new T.CylinderGeometry(0.3, 0.3, 0.06, 12), 0xe9c23a, [0, 0.87, 0]]]);
  { const l = walks.slice(2).map(([x, z]) => ({ x: x + 2.6, y: groundH(x + 2.6, z - 9), z: z - 9 })); l.mv = { r: 0.3, ma: 45, tu: 4, al: 0.2 }; inst(shower, vcM, l, world, true); }
  const bins = []; for (let x = -1700; x < 1500; x += 48) { if (x > -790 && x < 470) continue; const z = shoreZ(x) + 42; if (free(x, z)) { bins.push({ x, y: groundH(x, z), z }); OBST.push([x, z, 0.4]); } } bins.mv = { r: 0.4, ma: 14, tu: 1.8, al: 0.24 }; instChunks(bin, vcM, bins, true);
  // chiringuitos de madera con techo de brezo y terraza
  for (const [x, dz] of [[-1160, 52], [770, 70], [1000, 74]]) {
    const z = shoreZ(x) + dz, y = groundH(x, z), g = new T.Group(); g.position.set(x, y, z); world.add(g); OBST.push([x, z + 1.5, 4]);
    box(14, 0.25, 11, woodM, 0, 0.12, -1.5, g); box(7, 2.6, 4, MAT(0xe8dcc2, 0.9), 0, 1.5, 2, g); box(6.4, 1.1, 0.12, MAT(0x20282d, 0.4), 0, 2.05, -0.03, g); box(7.2, 0.1, 0.7, woodM, 0, 1.3, -0.3, g);
    const rf = new T.Mesh(new T.ConeGeometry(6.6, 1.7, 4, 1), MAT(0xb7965c, 1)); rf.rotation.y = Math.PI / 4; const rg = new T.Group(); rg.add(rf); rg.scale.set(1.1, 1, 0.8); rg.position.set(0, 3.7, 1.6); rf.castShadow = true; g.add(rg);
    const sg = new T.Mesh(new T.PlaneGeometry(4.6, 0.8), MAT(0xffffff, 0.7, 0, { map: canvasTex(512, 90, (c, w, h) => { c.fillStyle = '#17485c'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff5da'; c.font = '900 56px Arial'; c.textAlign = 'center'; c.fillText('CHIRINGUITO', w / 2, 64); }) })); sg.position.set(0, 2.98, -0.12); sg.rotation.y = Math.PI; g.add(sg);
    for (const [tx, tz] of [[-4.6, -4], [0, -5], [4.6, -4]]) {
      const tb = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.05, 14), MAT(0xf2efe6, 0.5)); tb.position.set(tx, 0.98, tz); tb.castShadow = true; g.add(tb); rod(V3(tx, 0.2, tz), V3(tx, 0.98, tz), 0.04, MAT(0x666a6e, 0.5, 0.5), g);
      for (const a of [0, 2.1, 4.2]) box(0.42, 0.45, 0.42, MAT(0xf5f2ea, 0.6), tx + Math.cos(a) * 0.95, 0.47, tz + Math.sin(a) * 0.95, g);
    }
  }
}

// =====================================================================================
//  ESPIGONES, PUERTO SILES, EL PANTALÁN, EL PUERTO Y LO DEL FONDO
// =====================================================================================
{
  // las piedras de las escolleras, en escolleras.js
  // Puerto Siles por dentro (muelles, pantalanes y barcos), en nautico.js
  // luces de la bocana de Puerto Siles (el espigón del medio no tiene faro)
  const light = (x, z, c, y = 3) => { const t = new T.Mesh(new T.CylinderGeometry(0.7, 1, 6, 14), MAT(c, 0.5)); t.position.set(x, y + 3, z); t.castShadow = true; world.add(t); const l = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 1.1, 10), MAT(0xffffff, 0.3, 0, { emissive: c, emissiveIntensity: 0.8 })); l.position.set(x, y + 6.6, z); world.add(l); };
  light(-413, -275, 0xc7302c); light(-386, -134, 0x2e8b45, 1.8);

  FARO.pon();   // el Faro de Canet (faro.js)

  // ---- el Pantalán, mezcla del viejo y el de hoy (lo pidió el usuario): los pilares viejos de tres en tres con su viga, falta alguno,
  //      trozos de tablero a mitad y la plataforma del final, separada en el mar
  {
    const g = new T.Group(); g.position.set(PIER.x, 0, PIER.z); g.rotation.y = -Math.asin(PIER.ax); world.add(g);
    const pile = MAT(0x5a4538, 0.85, 0.2), rust = MAT(0x8a4a2a, 0.85, 0.3), conc = MAT(0xc4bdaa, 0.92), dark = MAT(0x8f887a, 0.95), piles = [];
    const pl = (x0, z, top, x1 = x0) => { const d = V3(x0 - x1, top + 5, 0), L = d.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.normalize())); piles.push({ x: (x0 + x1) / 2, y: (top - 5) / 2, z, rx: e.x, ry: e.y, rz: e.z, sx: 0.5, sy: L, sz: 0.5 }); };
    const DY = 7, deck = MAT(0xc9bea8, 0.9), gone = [4, 5, 9, 18, 22, 23], bare = [2, 7, 20, 25], S = i => 24 + 30 * i; PIER.bents = []; PIER.decks = []; PIER.slab = [S(15) + 4, S(15) + 27];
    for (let i = 0; i < 28; i++) {
      if (gone.includes(i)) continue; const s = S(i), h = bare.includes(i) ? 3 + (i * 7 % 5) * 0.6 : DY - 0.8; PIER.bents.push(s);
      if (!(i === 7)) pl(0, -s, h); pl(-2.6, -s, h, -4.9); if (i !== 25) pl(2.6, -s, h, 4.9); if (h > 6) box(8.8, 0.9, 1.2, dark, 0, DY - 0.9, -s, g);
    }
    const post = [];
    for (const [a, b] of [[11, 15], [20.9, 21.25], [0, 1.45]]) {   // los trozos de tablero que quedan, con restos de barandilla y de la cinta del mineral
      const s0 = S(a), s1 = S(b), len = s1 - s0, zc = -(s0 + s1) / 2; if (a === 20.9) { box(8, 1, 7, deck, 0, DY, -S(21), g); PIER.decks.push([S(21) - 4, S(21) + 4]); continue; }
      PIER.decks.push([s0, s1]); box(8, 1, len, deck, 0, DY, zc, g); box(8.3, 0.35, len + 0.5, dark, 0, DY - 0.55, zc, g, false);
      for (const sx of [-1, 1]) for (let s = s0; s + 15 <= s1 + 0.1; s += 15) { if ((s * 3 + (sx > 0 ? 7 : 0)) % 4 < 1) continue; box(0.07, 0.07, 15, rust, sx * 3.9, DY + 1.55, -s - 7.5, g, false); for (let k = 0; k <= 15; k += 2.5) post.push({ x: sx * 3.9, y: DY + 1, z: -s - k }); }
      if (a > 5) box(1.4, 0.9, len * 0.62, rust, 2.2, DY + 0.95, zc + len * 0.12, g);
    }
    inst(new T.BoxGeometry(0.06, 1.1, 0.06), rust, post, g);
    { const m = box(8, 1, 25, deck, 0, 2.6, -(PIER.slab[0] + PIER.slab[1]) / 2, g); m.rotation.x = -0.36; }   // el tramo caído: apoyado en el último pilar y con la otra punta en el agua
    const L = PIER.h1 - PIER.h0, zc = -(PIER.h0 + L / 2); box(20, 1.4, L, conc, 0, 7, zc, g); box(20.8, 0.5, L + 0.8, dark, 0, 6.2, zc, g);
    for (let s = PIER.h0 + 5; s < PIER.h1; s += 12) { for (const x of [-9, -3.2, 3.2, 9]) pl(x, -s, 6.4, x + (x < 0 ? -1.4 : 1.4)); box(20.6, 0.8, 1.2, dark, 0, 5.7, -s, g, false); for (const x of [-9.2, 9.2]) { const b = new T.Mesh(new T.CylinderGeometry(0.28, 0.35, 0.7, 10), rust); b.position.set(x, 8, -s - 4); g.add(b); } }
    for (const x of [-6, 6]) box(0.18, 0.16, L - 10, rust, x, 7.76, zc, g, false);   // los carriles de las cargadoras
    // ---- la punta, como en la foto aérea que mandó el usuario: la pasarela blanca de celosía en dos tramos,
    //      los pilares de hormigón y el faro, un mástil fino a franjas (tres destellos blancos cada 10 s). Sin la caseta ni la barcaza: no las quiere
    const WX = 7.6, WY = 7.5, W1 = PIER.h1 + 40, W2 = PIER.h1 + 104, white = MAT(0xeef1f2, 0.45, 0.2), grey = MAT(0x8d9092, 0.8, 0.2), red = MAT(0xb23a2c, 0.6), blk = MAT(0x1b1d20, 0.55), cem = MAT(0xa39c8e, 0.95), lat = [];
    PIER.tip = [[W1, WX, 2.1], [W2 + 1, WX, 2.6]];
    const bar = (a, b, r) => { const d = V3().subVectors(b, a), L = d.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.normalize())); lat.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, rx: e.x, ry: e.y, rz: e.z, sx: r, sy: L, sz: r }); };
    for (const [a, b] of [[PIER.h1 - 1, W1 - 0.6], [W1 + 0.6, W2 - 1.4]]) {
      const len = b - a, n = Math.round(len / 2.4), st = len / n; box(1.8, 0.12, len, grey, WX, WY, -(a + b) / 2, g);
      for (const sx of [-0.95, 0.95]) { for (const y of [0, 2.1]) bar(V3(WX + sx, WY + y, -a), V3(WX + sx, WY + y, -b), 0.17); bar(V3(WX + sx, WY + 1.05, -a), V3(WX + sx, WY + 1.05, -b), 0.07);
        for (let k = 0; k <= n; k++) { const s = a + k * st; bar(V3(WX + sx, WY, -s), V3(WX + sx, WY + 2.1, -s), 0.12); if (k < n) bar(V3(WX + sx, WY, -s), V3(WX + sx, WY + 2.1, -s - st), 0.09); } }
      for (let k = 0; k < n; k++) { const s = a + k * st, q = k % 2 ? 0.95 : -0.95; bar(V3(WX + q, WY + 2.1, -s), V3(WX - q, WY + 2.1, -s - st), 0.08); }
    }
    inst(new T.BoxGeometry(1, 1, 1), white, lat, g, true);
    const cyl = (r0, r1, h, m, x, y, z, n = 24) => { const c = new T.Mesh(new T.CylinderGeometry(r0, r1, h, n), m); c.position.set(x, y, z); c.castShadow = c.receiveShadow = true; g.add(c); return c; };
    const ring = (x, y, z, r, n, h) => { for (let k = 0; k < n; k++) { const a = k * TAU / n; rod(V3(x + r * Math.cos(a), y, z + r * Math.sin(a)), V3(x + r * Math.cos(a), y + h, z + r * Math.sin(a)), 0.04, white, g); } for (const q of [0.5, 1]) { const t = new T.Mesh(new T.TorusGeometry(r, 0.04, 6, 32), white); t.rotation.x = Math.PI / 2; t.position.set(x, y + h * q, z); g.add(t); } };
    cyl(1.45, 1.45, 11, cem, WX, 1.6, -W1); cyl(1.48, 1.48, 1.6, pile, WX, 0.2, -W1); box(3, 0.3, 2.6, grey, WX, WY - 0.2, -W1, g);
    const TZ = -W2 - 1; cyl(1.95, 1.95, 11, cem, WX, 1.3, TZ); cyl(1.98, 1.98, 1.8, pile, WX, 0.2, TZ); cyl(2.9, 2.6, 0.45, grey, WX, WY - 0.35, TZ, 32); ring(WX, WY - 0.12, TZ, 2.8, 14, 1.1);
    const LZ = TZ + 0.2, LY = WY - 0.1; cyl(0.5, 0.6, 0.5, grey, WX, LY + 0.25, LZ); [white, blk, white, blk, white, blk, red].forEach((m, k) => cyl(0.24 - k * 0.012, 0.25 - k * 0.012, 1.15, m, WX, LY + 1.05 + k * 1.15, LZ, 14));
    const HY = LY + 8.75; cyl(0.45, 0.45, 0.08, blk, WX, HY, LZ, 16); const lamp = cyl(0.2, 0.24, 0.5, MAT(0xffffff, 0.15, 0, { emissive: 0xfff6d8, emissiveIntensity: 0.4 }), WX, HY + 0.3, LZ, 14); rod(V3(WX, HY + 0.5, LZ), V3(WX, HY + 1.3, LZ), 0.025, blk, g);
    const halo = new T.Sprite(new T.SpriteMaterial({ map: canvasTex(64, 64, (c, w) => { const q = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.25, 'rgba(255,246,205,.6)'); q.addColorStop(1, 'rgba(255,240,180,0)'); c.fillStyle = q; c.fillRect(0, 0, w, w); }), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0, fog: false }));
    halo.position.set(WX, HY + 0.3, LZ); g.add(halo);
    halo.onBeforeRender = (r, sc, cam) => { const t = Date.now() / 1000 % 10, on = t < 3 && t % 1 < 0.45 ? Math.sin(Math.PI * (t % 1) / 0.45) : 0, d = Math.min(cam.position.distanceTo(tipW), 2500); halo.material.opacity = on; lamp.material.emissiveIntensity = 0.4 + 3 * on; halo.scale.setScalar(2.5 + d * 0.03); };
    g.updateMatrixWorld(true); const tipW = halo.getWorldPosition(V3());
    PIER.pies = piles.map(q => { const e = V3(0, 1, 0).applyEuler(new T.Euler(q.rx, q.ry, q.rz)); return [-q.z, q.x - e.x * q.y / e.y]; });   // [u, v] a flor de agua, para pasar entre ellos (estado.js)
    PIER.piles = piles;   // por debajo del agua los sigue apnea.js
    inst(new T.CylinderGeometry(1, 1, 1, 10), pile, piles, g, true);
  }

  // ---- el puerto comercial: grúas y contenedores del muelle sur y los tanques de gas. Los barcos y las grúas que se manejan, en muelle.js y gruas.js
  {
    const crane = MAT(0x2c5f9e, 0.6, 0.3); for (const [x, z] of [[2440, 430], [2398, 520]]) { const c = new T.Group(); c.position.set(x, 2.2, z); c.rotation.y = 1.3; world.add(c); for (const [a, b] of [[-7, -7], [7, -7], [-7, 7], [7, 7]]) box(1.2, 26, 1.2, crane, a, 13, b, c); box(16, 2, 16, crane, 0, 26, 0, c); box(3, 16, 3, crane, 0, 35, 0, c); const ar = box(3, 2, 52, crane, 0, 42, -14, c); ar.rotation.x = -0.18; }
    const cc = [0xa2433a, 0x2d6688, 0xc89b3b, 0x3b7a4e, 0xd9d5cc, 0x7a2f2a], con = []; for (let i = 0; i < 150; i++) { const col = Math.floor(i / 3); con.push({ x: 2520 + (col % 10) * 13, y: 3.5 + 2.6 * (i % 3), z: 560 + Math.floor(col / 10) * 6, c: cc[(i * 7) % 6] }); } inst(new T.BoxGeometry(12.2, 2.5, 2.4), MAT(0xffffff, 0.7, 0.2), con);
    const tk = MAT(0xf3f2ee, 0.5); for (const [x, z] of [[3890, 15], [3968, 10], [3905, 128], [3985, 108]]) { const t = new T.Mesh(new T.CylinderGeometry(38, 38, 38, 40), tk); t.position.set(x, 21, z); world.add(t); const d = new T.Mesh(new T.SphereGeometry(58, 40, 10, 0, TAU, 0, 0.715), tk); d.position.set(x, -3.8, z); world.add(d); }
  }

  // ---- las montañas (el Alto Horno nº 2 está en muelle-nuevo.js)
  for (const [z, amp, hh, col, f] of [[4500, 230, 170, 0x4d5a38, 1], [6900, 300, 400, 0x3f4c44, 0.6]]) {   // la Calderona y, detrás, la sierra de Espadán
    const g = new T.PlaneGeometry(19000, 2800, IS_MOBILE ? 130 : 260, IS_MOBILE ? 16 : 36); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) * f, zz = p.getZ(i), k = (zz + 1400) / 2800, n = Math.sin(x * 0.0021 + z) * 0.5 + Math.sin(x * 0.0057 + 1.3) * 0.3 + Math.sin(x * 0.013 + zz * 0.006) * 0.2 + Math.sin(x * 0.031 + zz * 0.017) * 0.07; p.setY(i, Math.max(0, (hh + amp * n) * Math.sin(Math.PI * k) * smooth(0, 0.5, k))); }
    g.computeVertexNormals(); const m = new T.Mesh(g, MAT(col, 1)); m.position.set(0, -4, z); world.add(m);
  }
}
