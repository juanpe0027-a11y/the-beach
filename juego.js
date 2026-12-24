'use strict';
// =====================================================================================
//  THE BEACH — kitesurf y wing foil en mundo libre por la bahía del Puerto de Sagunto.
//  El escenario es el real a escala 1:1 (mapa.js, escenario.js y tierra.js); andar por la arena está en andar.js. Mar en -Z.
//  Rumbos: +X = sur (Pantalán), -X = norte (Puerto Siles, Canet), -Z = este (mar abierto), +Z = oeste (tierra).
// =====================================================================================
SC.left = -34; SC.right = 34; SC.top = 34; SC.bottom = -34; SC.far = 220; SC.updateProjectionMatrix();
const tmp = { a: V3(), b: V3(), c: V3(), d: V3(), H: V3(), n: V3(), m: new T.Matrix4(), q: new T.Quaternion() };
const DEG = Math.PI / 180;
const angDiff = (a, b) => { let d = b - a; d -= TAU * Math.round(d / TAU); return d; };

// =====================================================================================
//  VIENTO: dirección (de dónde viene) e intensidad, con rachas y roles suaves
// =====================================================================================
const compass = b => V3(-Math.cos(b * DEG), 0, -Math.sin(b * DEG));   // rumbo (0 = N, 90 = E) → vector del mundo
const WINDS = [
  ['garbi', 'Garbí', 120, 'SE · la marinada'], ['levante', 'Levante', 25, 'E · desde el náutico'],
  ['gregal', 'Gregal', 45, 'NE · de Canet'], ['poniente', 'Poniente', 270, 'O · terral, saca mar adentro'],
];
const WIND = { id: 'garbi', name: 'Garbí', dir: 120, kn: 16, knNow: 16, ms: 8, F: V3(), D: V3(), E0: V3() };
// el viento lo pone el azar y cambia solo cada 5 minutos. Sale de la hora: en todos los móviles es el mismo sin tener que ponerse de acuerdo
const WCH = { every: 300, turn: 60, b: -1, off: false };   // cada cuánto cambia y lo que tarda en rolar (segundos)
const windRnd = (b, k) => { let h = Math.imul(b ^ 0x5bd1e995, 0x9e3779b1) ^ Math.imul(k + 1, 0x85ebca6b); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
function windOf(b) {   // los cuatro vientos barajados de cuatro en cuatro: salen todos y en otro orden cada vez
  const g = Math.floor(b / 4), L = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const q = Math.floor(windRnd(g, i) * (i + 1)); [L[i], L[q]] = [L[q], L[i]]; }
  return { w: WINDS[L[b - g * 4]], kn: 11 + Math.round(windRnd(b, 9) * 14) };
}
function autoWind(sec) {
  if (WCH.off) return; const b = Math.floor(sec / WCH.every), k = clamp((sec - b * WCH.every) / WCH.turn, 0, 1), e = k * k * (3 - 2 * k), N = windOf(b), P = windOf(b - 1);
  [WIND.id, WIND.name] = N.w; WIND.dir = P.w[2] + (((N.w[2] - P.w[2]) % 360 + 540) % 360 - 180) * e; WIND.kn = P.kn + (N.kn - P.kn) * e; WIND.lay = k < 1 ? b - 0.5 : b;
  if (WCH.b !== b) { if (WCH.b >= 0 && GAME.running) { const e = $('avViento'); e.innerHTML = '🌬️ Cambia el viento<small>' + N.w[1] + ' · ' + N.kn + ' nudos</small>'; e.style.opacity = 1; clearTimeout(WCH.av); WCH.av = setTimeout(() => e.style.opacity = 0, 4500); } WCH.b = b; }
}
function updateWind(t) {
  autoWind(Date.now() / 1000);
  const b = WIND.dir + 5 * Math.sin(t * 0.05) + 2.5 * Math.sin(t * 0.23);
  WIND.F.copy(compass(b));                 // de dónde viene
  WIND.D.copy(WIND.F).negate();            // hacia dónde sopla
  WIND.E0.set(-WIND.D.z, 0, WIND.D.x);     // borde de la ventana de viento
  WIND.knNow = WIND.kn * (1 + 0.1 * Math.sin(t * 0.37) + 0.07 * Math.sin(t * 1.13 + 1) + 0.04 * Math.sin(t * 2.9));
  WIND.ms = WIND.knNow * 0.5144;
  U.uChop.value = 0.55 + WIND.kn / 20; U.uCaps.value = clamp((WIND.kn - 10) / 16, 0, 0.8);
}

// polar: qué parte del viento se aprovecha según el ángulo al viento (0 = proa al viento)
function polar(twa) {
  if (twa < 12) return 0;                                   // ceñida casi hasta el viento
  if (twa < 24) return lerp(0, 0.72, (twa - 12) / 12);
  if (twa < 45) return lerp(0.72, 0.86, (twa - 24) / 21);
  if (twa < 60) return lerp(0.86, 0.88, (twa - 45) / 15);
  if (twa < 100) return lerp(0.88, 1, (twa - 60) / 40);
  if (twa < 150) return lerp(1, 0.8, (twa - 100) / 50);
  return lerp(0.8, 0.55, (twa - 150) / 30);
}
function sailName(twa) { return twa < 12 ? 'PROA AL VIENTO' : twa < 70 ? 'CEÑIDA' : twa < 110 ? 'TRAVÉS' : twa < 150 ? 'LARGO' : 'EMPOPADA'; }

// =====================================================================================
//  MODOS
// =====================================================================================
const MODES = {
  kite: { name: 'KITESURF', k: 1.5, foil: false, knob: 'SALTO' },
  sup: { name: 'PÁDEL SURF', k: 1, foil: false, knob: 'SPRINT' },
  wing: { name: 'WING FOIL', k: 1.4, foil: true, takeoff: 4.4, knob: 'PUMP' },
};
const FOIL_H = 0.55;   // altura de la tabla sobre el agua cuando vuela el foil

// =====================================================================================
//  EL RIDER: riderRoot (posición y rumbo) → trick (giros en el aire) → inner (altura del foil) → tabla y cuerpo
//  riderRoot: +X = hacia donde navega, +Z = su derecha. El cuerpo mira a sotavento (hacia la cometa o el ala)
//  y se da la vuelta (yaw 0 ↔ π) al virar o trasluchar, pasando por mirar hacia delante.
// =====================================================================================
const riderRoot = new T.Group(); scene.add(riderRoot);
const trick = new T.Group(); trick.position.y = 0.9; riderRoot.add(trick);
const inner = new T.Group(); inner.position.y = -0.9; trick.add(inner);
const boardGroup = new T.Group(); inner.add(boardGroup);
const body = new T.Group(); inner.add(body);

// ---- tablas: la de wake (para el kite) y las de foil
// el material elegido (tabla de kite y tabla de foil); el ala del wing la guarda WING
const GEAR = { kb: 'lima', fb: 'turquesa' };
try { Object.assign(GEAR, JSON.parse(localStorage.getItem('kite-gear') || '{}')); } catch (e) {}
const KITE_BOARDS = {
  lima: { name: 'Negra', sub: 'Línea verde lima', sw: 'linear-gradient(90deg,#121314 0 60%,#c3f53a 60% 66%,#121314 66%)' },
  roja: { name: 'Roja', sub: 'Franjas blancas', sw: 'linear-gradient(110deg,#d9302c 0 30%,#fff 30% 34%,#d9302c 34% 38%,#fff 38% 42%,#d9302c 42%)' },
  blanca: { name: 'Blanca', sub: 'Franja turquesa', sw: 'linear-gradient(180deg,#eeeeea 0 40%,#1fb3c8 40% 60%,#eeeeea 60%)' },
};
if (!KITE_BOARDS[GEAR.kb]) GEAR.kb = 'lima';
function makeKiteBoard(id) {
  const g = makeBoardMesh(0);
  if (id === 'roja' || id === 'blanca') {
    const tex = canvasTex(1024, 320, (c, w, h) => {
      const red = id === 'roja';
      c.fillStyle = red ? '#d9302c' : '#eeeeea'; c.fillRect(0, 0, w, h);
      c.fillStyle = red ? '#ffffff' : '#1fb3c8';
      if (red) for (const x0 of [0.18, 0.24, 0.7, 0.76]) { c.beginPath(); c.moveTo(w * x0, 0); c.lineTo(w * (x0 + 0.03), 0); c.lineTo(w * (x0 - 0.04), h); c.lineTo(w * (x0 - 0.07), h); c.fill(); }
      else c.fillRect(0, h * 0.4, w, h * 0.2);
      c.fillStyle = red ? '#ffffff' : '#0d1620'; c.font = 'italic 900 64px Segoe UI, sans-serif'; c.fillText('LEVANTE', w * 0.36, h * (red ? 0.6 : 0.33));
    });
    g.traverse(o => { if (o.isMesh && Array.isArray(o.material)) { o.material[0] = o.material[0].clone(); o.material[0].map = tex; } });
  }
  return g;
}
let kiteBoard = makeKiteBoard(GEAR.kb);
const FOIL_BOARDS = {
  turquesa: { name: 'Turquesa', sub: 'Azules', base: '#143f5c', sp: ['#1f7193', '#2f8fae', '#0f2c42', '#48b3cc', '#1a4d6b'], sw: 'repeating-linear-gradient(35deg,#143f5c 0 4px,#2f8fae 4px 6px,#0f2c42 6px 9px,#48b3cc 9px 10px)' },
  blanca: { name: 'Blanca', sub: 'Jaspeada gris', base: '#dfe3e0', sp: ['#b9c4c4', '#8fb7bf', '#f4f6f4', '#c9d3d2', '#9fc9d0'], sw: 'repeating-linear-gradient(35deg,#dfe3e0 0 4px,#b9c4c4 4px 6px,#f4f6f4 6px 9px,#9fc9d0 9px 10px)' },
};
if (!FOIL_BOARDS[GEAR.fb]) GEAR.fb = 'turquesa';
// la de foil, como las de verdad: corta y ancha, punta redondeada y cola recta, cantos y fondo azul turquesa
// jaspeado, pad negro en toda la cubierta, dos footstraps negros y el foil de carbono negro
function makeFoilBoard(len, wid, thick, design = 'turquesa') {
  const FD = FOIL_BOARDS[design] || FOIL_BOARDS.turquesa;
  const g = new T.Group(), sh = new T.Shape(), L = len / 2, W = wid / 2;
  sh.moveTo(-L, -W * 0.8); sh.quadraticCurveTo(-L, -W, -L + 0.08, -W); sh.lineTo(L * 0.2, -W);
  sh.bezierCurveTo(L * 0.75, -W, L, -W * 0.62, L, 0); sh.bezierCurveTo(L, W * 0.62, L * 0.75, W, L * 0.2, W);
  sh.lineTo(-L + 0.08, W); sh.quadraticCurveTo(-L, W, -L, W * 0.8); sh.lineTo(-L, -W * 0.8);
  const geo = new T.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.03, bevelSegments: 3, curveSegments: 16 });
  geo.rotateX(-Math.PI / 2); geo.translate(0, -thick + 0.02, 0);
  // azul turquesa jaspeado (fibra de vidrio con pintura salpicada)
  const jas = canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = FD.base; c.fillRect(0, 0, w, h);
    let sd = 11; const rr = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
    for (let k = 0; k < 2600; k++) {
      const x = rr() * w, y = rr() * h, l = 2 + rr() * 9, a = rr() * TAU;
      c.strokeStyle = FD.sp[k % 5]; c.globalAlpha = 0.35 + rr() * 0.5; c.lineWidth = 1 + rr() * 1.5;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    }
    c.globalAlpha = 1;
  });
  jas.wrapS = jas.wrapT = T.RepeatWrapping; jas.repeat.set(1.6, 1.6);
  const m = new T.Mesh(geo, MAT(0xffffff, 0.3, 0.05, { map: jas })); m.castShadow = true; g.add(m);
  // pad negro de cubierta (casi toda la tabla)
  const pad = new T.Shape(), pl = L - 0.05, pw = W - 0.04;
  pad.moveTo(-pl, -pw * 0.8); pad.quadraticCurveTo(-pl, -pw, -pl + 0.06, -pw); pad.lineTo(pl * 0.2, -pw);
  pad.bezierCurveTo(pl * 0.62, -pw, pl * 0.82, -pw * 0.62, pl * 0.82, 0); pad.bezierCurveTo(pl * 0.82, pw * 0.62, pl * 0.62, pw, pl * 0.2, pw);
  pad.lineTo(-pl + 0.06, pw); pad.quadraticCurveTo(-pl, pw, -pl, pw * 0.8); pad.lineTo(-pl, -pw * 0.8);
  const pg = new T.ShapeGeometry(pad, 16); pg.rotateX(-Math.PI / 2);
  const pm = new T.Mesh(pg, MAT(0x16181b, 0.95)); pm.position.y = 0.047; pm.receiveShadow = true; g.add(pm);
  // dos footstraps negros, por encima de cada pie
  const strapM = MAT(0x111214, 0.7);
  for (const sx of [-1, 1]) {
    const st = new T.Mesh(new T.TorusGeometry(0.07, 0.02, 6, 16, Math.PI), strapM);
    st.scale.set(1, 0.85, 2.2); st.position.set(sx * 0.28, 0.05, 0.02); g.add(st);
    box(0.05, 0.03, 0.06, strapM, sx * 0.28 - 0.07, 0.06, 0.02, g); box(0.05, 0.03, 0.06, strapM, sx * 0.28 + 0.07, 0.06, 0.02, g);
  }
  // foil: mástil, fuselaje, ala delantera y estabilizador (de carbono negro)
  const carb = MAT(0x15171a, 0.35, 0.4), y0 = -thick;
  box(0.035, 0.85, 0.12, carb, -0.05, y0 - 0.425, 0, g);
  const fus = new T.Mesh(new T.CylinderGeometry(0.022, 0.016, 0.95, 10), carb); fus.rotation.z = Math.PI / 2; fus.position.set(-0.05, y0 - 0.86, 0); g.add(fus);
  const fw = new T.Mesh(new T.SphereGeometry(1, 20, 6), carb); fw.scale.set(0.09, 0.012, 0.45); fw.position.set(0.32, y0 - 0.86, 0); g.add(fw);
  const st = new T.Mesh(new T.SphereGeometry(1, 16, 6), carb); st.scale.set(0.05, 0.01, 0.18); st.position.set(-0.5, y0 - 0.86, 0); g.add(st);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
let wingBoard = makeFoilBoard(1.4, 0.6, 0.1, GEAR.fb);
boardGroup.add(kiteBoard, wingBoard, supBoard);

// ---- el ala de mano (wing): borde de ataque hinchable, tela y botavara central con dos asas
// ---- el ala del wing (como la del usuario): borde de ataque hinchable, strut con asas, dos ventanas a cada lado,
//      tela roja o verde lima con chevrones grandes, la talla en las puntas y remates cian. Se elige en Material
const WING_DESIGNS = {
  roja: { name: 'Roja', sub: '3.5 · la tuya', size: '3.5', cloth: '#e3302c', dark: '#b51f1d', ink: '#ffffff', num: '#e9f25a', dots: 'rgba(255,255,255,.55)', le: 0x24282c, mid: 0x24282c },
  verde: { name: 'Verde', sub: '4.5 · lima', size: '4.5', cloth: '#a6e34a', dark: '#7fbf2b', ink: '#0d1620', num: '#0d1620', dots: 'rgba(13,22,32,.25)', le: 0x3a2f7a, mid: 0xf2c400 },
};
// dibujo de la tela: u a lo largo de la envergadura (0 → 1), v del borde de ataque (0) al de salida (1)
function drawWing(c, w, h, d) {
  c.clearRect(0, 0, w, h);
  c.fillStyle = d.cloth; c.fillRect(0, 0, w, h);
  // degradados de puntos junto al borde de ataque
  c.fillStyle = d.dots;
  for (const u0 of [0.12, 0.3, 0.62, 0.8]) for (let y = 0; y < h * 0.14; y += 7) for (let x = 0; x < w * 0.08; x += 7) { const r = 2.2 * (1 - y / (h * 0.14)); if (r > 0.3) { c.beginPath(); c.arc(w * u0 + x, y + 4, r, 0, TAU); c.fill(); } }
  // costuras de los paneles
  c.strokeStyle = d.dark; c.lineWidth = 3;
  for (const u of [0.1, 0.2, 0.3, 0.4, 0.6, 0.7, 0.8, 0.9]) { c.beginPath(); c.moveTo(w * u, 0); c.lineTo(w * u, h); c.stroke(); }
  for (const v of [0.35, 0.68]) { c.beginPath(); c.moveTo(0, h * v); c.lineTo(w, h * v); c.stroke(); }
  // las dos diagonales grandes desde el centro
  c.strokeStyle = 'rgba(13,22,32,.75)'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(w * 0.36, h * 0.12); c.lineTo(w * 0.22, h * 0.86); c.moveTo(w * 0.64, h * 0.12); c.lineTo(w * 0.78, h * 0.86); c.stroke();
  // ventanas transparentes, dos a cada lado del strut
  const win = (a, b, c2, d2) => { c.beginPath(); c.moveTo(w * a[0], h * a[1]); c.lineTo(w * b[0], h * b[1]); c.lineTo(w * c2[0], h * c2[1]); c.lineTo(w * d2[0], h * d2[1]); c.closePath(); };
  c.save(); c.globalCompositeOperation = 'destination-out';
  for (const s of [-1, 1]) {
    const m = x => 0.5 + s * x;
    win([m(0.015), 0.16], [m(0.13), 0.16], [m(0.1), 0.48], [m(0.015), 0.48]); c.fill();
    win([m(0.015), 0.58], [m(0.08), 0.58], [m(0.065), 0.8], [m(0.015), 0.8]); c.fill();
  }
  c.restore();
  c.save(); c.fillStyle = 'rgba(225,235,240,.28)'; c.strokeStyle = d.dark; c.lineWidth = 3;
  for (const s of [-1, 1]) {
    const m = x => 0.5 + s * x;
    win([m(0.015), 0.16], [m(0.13), 0.16], [m(0.1), 0.48], [m(0.015), 0.48]); c.fill(); c.stroke();
    win([m(0.015), 0.58], [m(0.08), 0.58], [m(0.065), 0.8], [m(0.015), 0.8]); c.fill(); c.stroke();
  }
  c.restore();
  // chevrones grandes (en hueco) a cada lado
  c.strokeStyle = d.ink; c.lineWidth = 7; c.lineJoin = 'round';
  const chev = (cx, cy, s, up) => { const k = up ? -1 : 1; c.beginPath(); c.moveTo(cx - 0.06 * w, cy - k * s); c.lineTo(cx, cy + k * s); c.lineTo(cx + 0.06 * w, cy - k * s); c.stroke();
    c.beginPath(); c.moveTo(cx - 0.035 * w, cy - k * s * 1.9); c.lineTo(cx + 0.035 * w, cy - k * s * 1.9); c.stroke(); };
  chev(w * 0.16, h * 0.5, h * 0.09, false); chev(w * 0.84, h * 0.5, h * 0.09, true);
  // talla junto a las puntas y el nombre en las diagonales
  c.fillStyle = d.num; c.font = `900 ${h * 0.09}px Arial, sans-serif`; c.textAlign = 'center';
  c.fillText(d.size, w * 0.05, h * 0.6); c.fillText(d.size, w * 0.95, h * 0.6);
  c.fillStyle = d.ink; c.font = `900 ${h * 0.055}px Arial, sans-serif`;
  for (const [x, y, a] of [[0.27, 0.62, -1.38], [0.71, 0.38, 1.38]]) { c.save(); c.translate(w * x, h * y); c.rotate(a); c.fillText('LEVANTE', 0, 0); c.restore(); }
  // remates cian en las puntas y en el centro del borde de salida
  c.fillStyle = '#25c4e6';
  for (const s of [0, 1]) { c.beginPath(); c.moveTo(w * s, h * 0.78); c.lineTo(w * s, h); c.lineTo(w * (s ? 0.955 : 0.045), h); c.closePath(); c.fill(); }
  c.fillRect(w * 0.485, h * 0.93, w * 0.03, h * 0.07);
}
const WING = (() => {
  const g = new T.Group(), S = 1.9, NS = 28, NC = 6;
  // planta: borde de ataque en arco, puntas anchas y el de salida en V hacia el centro
  const le = x => 0.75 * (1 - 0.72 * (x / S) ** 2), te = x => -0.88 + 0.6 * Math.abs(x / S), ar = x => -0.5 * (x / S) ** 2;
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= NC; j++) for (let i = 0; i <= NS; i++) {
    const x = (i / NS * 2 - 1) * S, v = j / NC, y = lerp(le(x), te(x), v);
    pos.push(x, y, ar(x) + 0.12 * Math.sin(Math.PI * v) * (1 - (x / S) ** 2)); uv.push(i / NS, 1 - v);
  }
  for (let j = 0; j < NC; j++) for (let i = 0; i < NS; i++) { const a = j * (NS + 1) + i, b = a + 1, c = a + NS + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512;
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  const canopy = new T.Mesh(geo, MAT(0xffffff, 0.6, 0, { map: tex, side: T.DoubleSide, transparent: true, alphaTest: 0.05 })); canopy.castShadow = true; g.add(canopy);
  const lePts = []; for (let i = 0; i <= 20; i++) { const x = (i / 20 * 2 - 1) * S; lePts.push(V3(x, le(x), ar(x))); }
  const leMat = MAT(0x24282c, 0.5), midMat = MAT(0x24282c, 0.5), cyan = MAT(0x25c4e6, 0.5);
  const tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(lePts), 48, 0.09, 8), leMat); tube.castShadow = true; g.add(tube);
  const mid = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.5, 10), midMat); mid.rotation.z = Math.PI / 2; mid.position.set(0, le(0), 0); g.add(mid);   // la parte central (amarilla en la verde)
  for (const x of [-1.5, -1.1, -0.7, 0.7, 1.1, 1.5]) { const r = new T.Mesh(new T.TorusGeometry(0.095, 0.014, 6, 12), cyan); r.position.set(x, le(x), ar(x)); r.rotation.y = Math.PI / 2 + Math.atan(-1.44 * x / S / S * 0.75); g.add(r); }
  const strut = new T.Mesh(new T.TubeGeometry(new T.LineCurve3(V3(0, le(0), 0.02), V3(0, te(0), 0.02)), 4, 0.065, 8), leMat); g.add(strut);
  const handles = [];
  for (const y of [0.3, -0.35]) { const hm = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.22, 8), MAT(0x15171a, 0.5)); hm.position.set(0, y, 0); g.add(hm); handles.push(hm); }
  function setDesign(id) {
    const d = WING_DESIGNS[id] || WING_DESIGNS.roja; W.design = WING_DESIGNS[id] ? id : 'roja';
    drawWing(cv.getContext('2d'), cv.width, cv.height, d); tex.needsUpdate = true;
    leMat.color.setHex(d.le); midMat.color.setHex(d.mid);
    try { localStorage.setItem('kite-wing-design', W.design); } catch (e) {}
  }
  const W = { g, handles, hz: 0.13, setDesign, design: 'roja' };
  let saved = 'roja'; try { saved = localStorage.getItem('kite-wing-design') || 'roja'; } catch (e) {}
  setDesign(saved);
  return W;
})();
body.add(WING.g, PADDLE); GEAR.sb = GEARS();

// ---- la cometa (inventada): de arco, tubo de ataque y costillas, colores de la barca de wake. Líneas de 22 m
const LINE = 22;
const KITE = (() => {
  const g = new T.Group(), Rk = 4.3, A = 1.12, NS = 28, NC = 6;
  const chord = u => lerp(2.5, 0.85, Math.pow(Math.abs(u), 1.6));
  const P = (u, v) => { const ph = u * A, c = chord(u); return V3(Rk * Math.sin(ph), c * 0.42 - v * c, Rk * (Math.cos(ph) - 1) + 0.25 * Math.sin(Math.PI * v) * (1 - Math.abs(u))); };
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= NC; j++) for (let i = 0; i <= NS; i++) { const u = i / NS * 2 - 1, p = P(u, j / NC); pos.push(p.x, p.y, p.z); uv.push(1 - i / NS, 1 - j / NC); }   // el rótulo se lee bien desde el rider
  for (let j = 0; j < NC; j++) for (let i = 0; i < NS; i++) { const a = j * (NS + 1) + i, b = a + 1, c = a + NS + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const tex = canvasTex(1024, 256, (c, w, h) => {
    c.fillStyle = '#c6f432'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#0d1620'; c.fillRect(0, 0, w * 0.14, h); c.fillRect(w * 0.86, 0, w * 0.14, h);
    c.fillStyle = '#ff5a4e'; c.fillRect(w * 0.14, 0, w * 0.08, h); c.fillRect(w * 0.78, 0, w * 0.08, h);
    c.fillStyle = '#0d1620'; c.font = 'italic 900 92px Segoe UI, sans-serif'; c.fillText('LEVANTE', w * 0.29, h * 0.62);
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.22)');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(13,22,32,.35)'; c.lineWidth = 3;
    for (let i = 1; i < 12; i++) { c.beginPath(); c.moveTo(w * i / 12, 0); c.lineTo(w * i / 12, h); c.stroke(); }
    c.strokeStyle = 'rgba(13,22,32,.6)'; c.lineWidth = 8; c.strokeRect(0, 0, w, h);
  });
  const canopy = new T.Mesh(geo, MAT(0xffffff, 0.6, 0, { map: tex, side: T.DoubleSide })); g.add(canopy);
  const lePts = []; for (let i = 0; i <= 24; i++) lePts.push(P(i / 24 * 2 - 1, 0));
  g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(lePts), 48, 0.16, 8), MAT(0x0d1620, 0.5)));
  for (const u of [-0.62, -0.3, 0, 0.3, 0.62]) { const a = P(u, 0), b = P(u, 0.85); g.add(new T.Mesh(new T.TubeGeometry(new T.LineCurve3(a, b), 2, 0.07, 6), MAT(0x0d1620, 0.5))); }
  scene.add(g);
  // puntos de las líneas: delanteras en el borde de ataque, traseras en las puntas
  const at = { fl: P(-0.45, 0.1), fr: P(0.45, 0.1), bl: P(-1, 0.9), br: P(1, 0.9) };
  const SEG = 18, NV = (4 * SEG + 2) * 2, lineGeo = new T.BufferGeometry();
  lineGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(NV * 3), 3));
  lineGeo.setAttribute('color', new T.BufferAttribute(new Float32Array(NV * 3), 3));
  const lines = new T.LineSegments(lineGeo, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9 })); lines.frustumCulled = false; scene.add(lines);
  const COLS = [[0.92, 0.93, 0.9], [1, 0.3, 0.25], [0.2, 0.5, 1]];   // centrales claras, mando izquierdo rojo, derecho azul
  // una línea de a a b que cuelga (y se la lleva un poco el viento) y vibra un poco
  const pt = V3();
  function line(a, b, sag, ph, col) {
    const n = sag ? SEG : 1, P = lineGeo.attributes.position, C = lineGeo.attributes.color, cc = COLS[col];
    for (let k = 0; k < n; k++) for (const s of [k / n, (k + 1) / n]) {
      const bow = 4 * s * (1 - s), vib = 0.03 * Math.sin(ph + s * 9) * bow;
      pt.lerpVectors(a, b, s); pt.y -= sag * bow; pt.addScaledVector(WIND.D, sag * 0.25 * bow); pt.x += vib; pt.z += vib;
      if (WK.kg > 0) pt.y = Math.max(pt.y, groundH(pt.x, pt.z) + 0.03);   // en la playa, las líneas quedan por la arena
      const i = KITE.ln++; P.setXYZ(i, pt.x, pt.y, pt.z); C.setXYZ(i, cc[0], cc[1], cc[2]);
    }
  }
  const bar = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 0.52, 8), MAT(0x15171a, 0.4)); bar.castShadow = true; scene.add(bar);
  return { g, at, lines, lineGeo, bar, line, ln: 0, cgeo: geo, base: Float32Array.from(pos), NS, NC, az: 0.8, el: 0.6, side: 1, loop: 0, pos: V3(), barC: V3() };
})();

// por si el móvil trae un index.html viejo: los botones nuevos se crean aquí y lo que falte no para el juego
const DUMMY = {};
const $el = id => $(id) || DUMMY[id] || (DUMMY[id] = document.createElement('div'));
for (const [id, txt, lbl] of [['bCrew', '👥', 'Ir con los demás'], ['bWaves', '🏄', 'A las olas'], ['bBeach', '🏖️', 'A la playa'], ['bJeep', '🚙', 'Al jeep']]) {
  if (!$(id) && $('bSea')) { const b = document.createElement('button'); b.id = id; b.textContent = txt; b.setAttribute('aria-label', lbl); $('bSea').after(b); }
}
let HUMAN = null;   // el rider elegido cuando ha cargado
const RIDERS = {}, RNAMES = { kai: 'Kai', leo: 'Leo', nico: 'Nico' }; for (const v of VLOOK) RNAMES[v.id] = v.nm;
const RSOCOS = { pau: ['Pau', PS_WHO[0]], nando: ['Nando', PS_WHO.find(w => w.k === 'dentro')], alex: ['Álex', SOC_WHO[1]], rafa: ['Rafa', SOC_WHO[0]], lucas: ['Lucas', SOC_WHO[4]] }; for (const k in RSOCOS) RNAMES[k] = RSOCOS[k][0];   for (const k in RPOLIS) RNAMES[k] = RPOLIS[k][0];   // socorristas y policías de cada playa
let RIDER_NAME = 'kai';
try { const r = localStorage.getItem('kite-rider'); if (RNAMES[r]) RIDER_NAME = r; } catch (e) {}

// =====================================================================================
//  ESTADO DEL JUEGO
// =====================================================================================
const GAME = { running: false, paused: false, t: 0, mode: 'kite' };
try { const m = localStorage.getItem('kite-mode'); if (MODES[m]) GAME.mode = m; } catch (e) {}
const R = {
  x: 900, z: -40, y: 0, vy: 0, h: 0, v: 5, s: 1, yaw: 0, state: 'ride', fallT: 0, charge: 0, power: 0.6, turn: 0, yr: 0,
  foil: 0, foilOn: false, air: null, score: 0, twa: 90, lift: 0,
};
function setMode(m) {
  GAME.mode = m;
  kiteBoard.visible = m === 'kite'; wingBoard.visible = m === 'wing';
  KITE.g.visible = KITE.lines.visible = KITE.bar.visible = m === 'kite';
  WING.g.visible = m === 'wing'; supBoard.visible = PADDLE.visible = m === 'sup'; if (WK.none) nude();
  R.foil = 0; R.foilOn = false;
  document.querySelectorAll('#modes .opt').forEach(b => b.classList.toggle('sel', b.dataset.m === m));
  $('modeLbl').textContent = (surfB() ? 'SURF' : MODES[m].name) + ' · ' + RNAMES[RIDER_NAME].toUpperCase();
  gearSum();
  $('bJump').textContent = MODES[m].knob;
  const lt = $('stL').querySelectorAll('text'), w = m === 'kite' ? 'COMETA' : 'ALA'; lt[1].textContent = w + ' ▶'; lt[3].textContent = '◀ ' + w;
  for (const t of ['grab', 'loop']) document.querySelector(`#tricks [data-t="${t}"]`).hidden = m !== 'kite';
  try { localStorage.setItem('kite-mode', m); } catch (e) {}
}

// ---- LAS OLAS: rompen por un solo lado, en paralelo a la playa, como en un point break. En el Pantalán las crestas salen de la
//      escollera, casi paralelas a la playa, y entran en serie desde fuera; el tubo corre hacia el norte (lo dibujó el usuario en el mapa); en Canet no hay olas (lo pidió el usuario); en el náutico salen de la escollera y corren hacia el sur.
//      Cuántas, cuándo y de qué altura lo pone el azar, pero sale de la hora (Date.now): todos los de la sala ven las mismas a la vez.
//      (x0, z0): donde empieza a romper · (x1, z1): hacia dónde corre · c: velocidad de la ola · life: segundos que dura
const SPOTS = [
  { n: 'EL NÁUTICO', x0: -392, z0: -195, x1: -216, z1: -47.4, c: 3.4, life: 38, w: 9 },   // junto a la escollera, casi paralelas a la playa: donde las pintó en el mapa
  { n: 'EL PANTALÁN', x0: 1768, z0: -175, x1: 1509, z1: 23, c: 4.6, life: 49, w: 9 },
];
SPOTS.forEach((P, i) => {
  const n = Math.hypot(P.x1 - P.x0, P.z1 - P.z0), v = Math.hypot(P.c, SURF_VP), a = P.c / v, b = SURF_VP / v; P.i = i; P.ux = (P.x1 - P.x0) / n; P.uz = (P.z1 - P.z0) / n; P.len = v * P.life;
  const k = P.ux > 0 ? 1 : -1; P.dx = P.ux * a - P.uz * k * b; P.dz = P.uz * a + P.ux * k * b; P.lx = P.dz; P.lz = -P.dx; P.sd = P.lx * P.ux + P.lz * P.uz > 0 ? 1 : -1;   // la ola entra de lado: lo que avanza más lo que corre la rotura da justo la línea de la playa
  P.s0 = P.x0 * P.dx + P.z0 * P.dz - P.c * SURF_TB; P.l0 = P.x0 * P.lx + P.z0 * P.lz; P.rot = Math.atan2(P.dz, P.dx) - Math.PI / 2;
});   // (lx, lz): a lo largo de la cresta · sd: hacia qué lado de ella corre la rotura
let SPOT = SPOTS[0];   // el que tienes más cerca: solo se dibujan y se surfean sus olas
const WAVES = { on: true, list: [], cyc: 40, last: '' };
const spotOf = (x, z) => { let b = null, bd = 1e9; for (const P of SPOTS) { const s = clamp((x - P.x0) * P.ux + (z - P.z0) * P.uz, 0, P.len), d = Math.hypot(x - P.x0 - P.ux * s, z - P.z0 - P.uz * s); if (d < bd) { bd = d; b = P; } } return [b, bd]; };
const waveAl = (x, z) => (x * SPOT.lx + z * SPOT.lz - SPOT.l0) * SPOT.sd;   // metros a lo largo de la ola, desde donde empieza a romper
function waveSet(P, cyc) {   // una ola cada trece segundos, de 2,1 a 3,4 m: todas hacen tubo; de cada tres, una es la buena
  const r = k => windRnd(cyc * 3 + P.i, 20 + k), big = Math.floor(r(9) * 3); return [0, 1, 2].map(k => ({ at: cyc * WAVES.cyc + k * 13.33 + r(k) * 1.4 + P.i * 3, amp: k === big ? 2.8 + 0.6 * r(4 + k) : 2.1 + 0.6 * r(4 + k) }));
}
function updateWaves() {
  const [P, far] = spotOf(R.x, R.z); SPOT = P; WAVES.list.length = 0;
  if (WAVES.on) {
    const now = Date.now() / 1000, cyc = Math.floor(now / WAVES.cyc), set = waveSet(P, cyc);
    for (const v of [...waveSet(P, cyc - 2), ...waveSet(P, cyc - 1), ...set]) { const age = now - v.at; if (age >= 0 && age < P.life) WAVES.list.push({ at: v.at, pp: SURF_VP * (age - SURF_TB), t: age, s: P.s0 + P.c * age, amp: v.amp * smooth(0, 1.5, age) * (1 - 0.22 * age / P.life) * (1 - smooth(P.life - 15, P.life, age)) }); }
    // aviso al empezar cada serie, si estás por la zona
    const id = P.i + '/' + cyc; if (set.length && now > set[0].at && now < set[0].at + 3 && WAVES.last !== id) { WAVES.last = id; if (GAME.running && far < 400 && R.state !== 'walk' && !R.sw) say('¡SERIE EN ' + P.n + '!<small>' + set.length + ' olas de ' + Math.max(...set.map(v => v.amp)).toFixed(1).replace('.', ',') + ' m: ponte delante y cógelas</small>', 'info', 2); }
  }
  for (let i = 0; i < 4; i++) {
    const w = WAVES.list[i], A = U.uSwA.value[i], B = U.uSwB.value[i];
    if (w) { A.set(P.dx, P.dz, w.s, w.amp); B.set(-P.l0, P.w, P.sd, w.pp); } else A.w = 0;
  }
}
function waveRide(k, f) {   // la ola te lleva y te sujeta en su cara (k: lo cogido que vas, f: a qué altura de la cara)
  const P = SPOT, wf = swShape(k.w.amp, k.w.pp, P.w, waveAl(R.x, R.z)).wf, m = P.c * k.dt * R.surf + (k.w.s + f * wf - (R.x * P.dx + R.z * P.dz) - P.c * k.dt * R.surf) * clamp(k.dt * 1.1 * R.surf, 0, 1); R.x += P.dx * m; R.z += P.dz * m;
}
const waveTo = H => H.x * SPOT.dx + H.z * SPOT.dz, waveSide = H => Math.sign(H.x * SPOT.lx + H.z * SPOT.lz);   // si vas hacia la playa · hacia qué lado de la ola
// la ola que tienes debajo (en su cara o a punto de cogerla), si la hay
function waveUnder(x, z) {
  let best = null;
  for (const w of WAVES.list) {
    const d = x * SPOT.dx + z * SPOT.dz - w.s, al = waveAl(x, z), a = d / (d > 0 ? swShape(w.amp, w.pp, SPOT.w, al).wf : SPOT.w);
    if (w.amp < 0.6 || al - w.pp > 42 || al - w.pp < -50 || a < -1.3 || a > 2.2) continue;
    if (!best || Math.abs(a - 0.7) < Math.abs(best.a - 0.7)) best = { w, a };
  }
  return best;
}
const wavesBtn = id => { WAVES.on = id === 'on'; };   // solo para las pruebas

// ---- costa y obstáculos (fuera de eso, todo el mar es navegable)
// lo que hay en un punto, si no es mar navegable: la arena («playa»), una escollera, un muelle, el Pantalán…
function solidAt(x, z, mode) {
  const c = groundC(x, z);
  if (c === G_.ROCK) return x < -300 ? 'la escollera del náutico' : x < 700 ? 'el espigón' : 'la escollera del puerto';
  if (c === G_.BASIN && mode === 'moto') { const m = window.__mov && __mov(x, z); return m || (marAt(x, z) === 4 ? 'un barco amarrado' : null); }   // la moto de agua sí anda por dentro del puerto
  if (c === G_.QUAY || c === G_.BUILD || c === G_.BASIN) return x < 0 ? 'el muelle del náutico' : 'el muelle del puerto';
  if (groundH(x, z) > (mode === 'wing' ? -0.4 : -0.25)) return 'playa';
  if (window.__mov) { const m = __mov(x, z); if (m) return m; }   // el velero y las piraguas (velero.js)
  const dx = x - PIER.x, dz = z - PIER.z, u = dx * PIER.ax + dz * PIER.az, v = Math.abs(dx * PIER.az - dz * PIER.ax);   // a lo largo y a lo ancho del Pantalán
  if (u > PIER.h0 && u < PIER.h1 && v < 11 && Math.abs(((u - PIER.h0 - 5) % 12 + 18) % 12 - 6) < 1.1) return 'un pilar del Pantalán';   // por debajo se pasa, entre fila y fila de pilares
  if (u > PIER.h1 && u < PIER.h1 + 115) for (const [s, w, r] of PIER.tip) if (Math.hypot(u - s, dz * PIER.ax - dx * PIER.az - w) < r) return s > PIER.h1 + 60 ? 'el faro del Pantalán' : 'la pasarela del Pantalán';
  if (v < 5.4 && u > 15 && u < 850) {
    for (const q of PIER.bents) if (Math.abs(u - q) < 1.4) return 'un pilar del Pantalán';
    if (u > PIER.slab[0] && u < PIER.slab[1]) return 'el tramo caído del Pantalán';
  }
  return null;
}
function zoneName(x, z) {
  const on = R.state === 'walk' && groundC(x, z) >= G_.QUAY, off = Math.min(shoreZ(clamp(x, -2500, 1650)), 300) - z;
  if (off > 1500 || x < -3600 || x > 3000) return 'MAR ABIERTO';
  if (off > 560) return 'EN MEDIO DE LA BAHÍA';
  if (x < -1840) return 'PLAYA DE ALMARDÀ';
  if (x < -790) return on ? 'PASEO MARÍTIMO · CANET' : 'PLAYA DE CANET';
  if (x < -330) return 'NÁUTICO · CANET';
  if (x < 345) return 'DESEMBOCADURA DEL PALANCIA';
  if (x < 520) return 'EL ESPIGÓN';
  if (x < 1640) return on ? 'PASEO MARÍTIMO · PUERTO' : 'PLAYA DEL PUERTO';
  if (x < 2350) return 'EL PANTALÁN';
  return 'PUERTO COMERCIAL';
}

// ---- mensajes
function say(html, cls = 'clean', sec = 1.8) { const el = $('trick'); el.innerHTML = html; el.className = cls; el.style.opacity = 1; clearTimeout(say.t); say.t = setTimeout(() => el.style.opacity = 0, sec * 1000); }
function msg(t, sec = 0) { const el = $('msg'); el.textContent = t; el.style.opacity = t ? 1 : 0; clearTimeout(msg.t); if (sec) msg.t = setTimeout(() => el.style.opacity = 0, sec * 1000); }

// =====================================================================================
//  CONTROLES: círculo izquierdo = dirección (x) y potencia (y) · derecho = salto/pump y trucos
// =====================================================================================
const mkStick = () => ({ x: 0, y: 0, on: false, ang: null, turn: 0, circleEv: 0, relEv: false });
const IN = { L: mkStick(), R: mkStick(), kb: {}, btn: {} };
const touches = new Map();
function trackCircle(s) {
  const r = Math.hypot(s.x, s.y);
  if (r > 0.55) {
    const a = Math.atan2(s.y, s.x);
    if (s.ang !== null) { let d = a - s.ang; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; s.turn += d; }
    s.ang = a; if (Math.abs(s.turn) >= TAU * 0.85) { s.circleEv = 1; s.turn = 0; }
  } else if (r < 0.3) { s.ang = null; s.turn = 0; }
}
function moveStick(t, e) {
  if (R.state === 'walk' || GAME.mode === 'sup' && t.side === 'L') { const q = V3((e.clientX - t.x0) / 52, -(e.clientY - t.y0) / 52, 0); if (q.length() > 1) q.normalize(); if (q.length() < 0.15) q.set(0, 0, 0); IN[t.side].x = q.x; IN[t.side].y = q.y; return; }   // andando: círculos normales
  if (t.side === 'L') {   // barra: horizontal = girar (sensible), vertical = potencia (más recorrido)
    const dz = v => Math.sign(v) * Math.max(0, Math.abs(v) - 0.1) / 0.9;
    if (t.end) {   // cogida por un extremo (rojo o azul): tirar de él hacia abajo gira hacia ese lado, como en la barra de verdad
      const dy = e.clientY - t.y0;
      IN.L.x = t.end * clamp(0.35 + Math.max(0, dy) / 45, 0, 1); IN.L.y = clamp(dz(-dy / 80), -1, 1);
      return;
    }
    IN.L.x = clamp(dz((e.clientX - t.x0) / 60), -1, 1); IN.L.y = clamp(dz(-(e.clientY - t.y0) / 80), -1, 1);
    return;
  }
  let dx = (e.clientX - t.x0) / t.rad, dy = -(e.clientY - t.y0) / t.rad;
  const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
  if (l < 0.22) { dx = 0; dy = 0; }
  IN[t.side].x = dx; IN[t.side].y = dy; trackCircle(IN[t.side]);
}
addEventListener('pointerdown', e => {
  if (!GAME.running || GAME.paused || e.target.closest('button')) return;
  const side = e.clientX < innerWidth / 2 ? 'L' : 'R';
  for (const [id, t] of touches) if (t.side === side) touches.delete(id);
  // el dedo va por posición sobre el círculo; si se toca lejos, cuenta desde donde se puso
  const b = $(side === 'L' ? 'stL' : 'stR').getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2, rad = b.width * 0.47;
  const abs = side === 'R' && R.state !== 'walk' && Math.hypot(e.clientX - cx, e.clientY - cy) < rad * 1.5;
  const t = abs ? { side, x0: cx, y0: cy, rad } : { side, x0: e.clientX, y0: e.clientY, rad: 56 };
  // en la barra, tocar en el extremo rojo (izquierda) o azul (derecha) es coger ese lado de la barra
  if (side === 'L' && R.state !== 'walk' && GAME.mode !== 'sup' && e.clientY > b.top - 20 && e.clientY < b.bottom + 20) { const rel = (e.clientX - b.left) / b.width; if (rel < 0.33) t.end = -1; else if (rel > 0.67) t.end = 1; }
  touches.set(e.pointerId, t);
  const s = IN[side]; s.on = true; if (side === 'R') s.gas = R.state === 'walk' && WK.ph === 'drive' && Math.hypot(e.clientX - cx, e.clientY - cy) < rad * 1.25;   // al volante, pulsar el círculo es el gas; fuera de él, solo mirar s.x = s.y = 0; s.ang = null; s.turn = 0;
  $(side === 'L' ? 'stL' : 'stR').classList.add('on');
  if (abs || t.end) moveStick(t, e);
});
addEventListener('pointermove', e => { const t = touches.get(e.pointerId); if (t) moveStick(t, e); });
const endTouch = e => {
  const t = touches.get(e.pointerId); if (!t) return; touches.delete(e.pointerId);
  const s = IN[t.side]; s.on = false; s.x = s.y = 0; s.relEv = true; s.gas = false;
  $(t.side === 'L' ? 'stL' : 'stR').classList.remove('on');
};
addEventListener('pointerup', endTouch); addEventListener('pointercancel', endTouch);
addEventListener('keydown', e => {
  if (e.repeat) return;
  IN.kb[e.code] = true;
  if (e.code === 'KeyC') nextCam();
  if (e.code === 'KeyP') togglePause();
  if (e.code === 'KeyM') toOpenSea();
  if (e.code === 'KeyB') toBeach();
  if (e.code === 'KeyV') toJeep();
  if (e.code === 'KeyL') IN.kbLoop = true;
  if (e.code === 'Enter' && R.state === 'fallen') getUp();
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', e => { IN.kb[e.code] = false; if (e.code === 'Space') IN.kbRel = true; });
function readSticks() {
  const k = IN.kb;
  const b = IN.btn;
  const S = {
    L: { x: IN.L.x, y: -IN.L.y, on: !!b.grab || !!k.KeyG },   // barra: x mueve la cometa, y es la potencia
    C: IN.R.y,                                                  // mando derecho: abajo ceñir más (hacia el viento), arriba ceñir menos
    R: { x: 0, y: 0, hold: !!b.jump || !!k.Space, rel: false, circle: b.loopEv || IN.kbLoop },   // salto y trucos
  };
  if (k.KeyA || k.ArrowLeft) S.L.x = -1; if (k.KeyD || k.ArrowRight) S.L.x = 1; if (k.KeyR) S.L.y = 1; if (k.KeyF) S.L.y = -1;
  if (k.ArrowUp) S.C = 1; if (k.ArrowDown) S.C = -1;
  S.SX = IN.R.x; if (k.ArrowLeft) S.SX = -1; if (k.ArrowRight) S.SX = 1;   // surfeando la ola: izquierda o derecha de la pantalla
  if (b.back || k.KeyW) S.R.y = 1; if (b.front || k.KeyS) S.R.y = -1; if (b.spinL || k.KeyQ) S.R.x = -1; if (b.spinR || k.KeyE) S.R.x = 1;
  S.R.rel = (b.jumpRel || IN.kbRel) && R.charge > 0.06;
  b.jumpRel = b.loopEv = false; IN.R.relEv = IN.L.relEv = false; IN.kbRel = false; IN.R.circleEv = 0; IN.kbLoop = false;
  if (!GAME.running) return { L: { x: 0, y: 0 }, C: 0, R: { x: 0, y: 0 } };
  return S;
}
// en el menú navega solo, a un descuartelar, sin acercarse a la costa
function autopilot() {
  const F = WIND.F, phi = Math.atan2(F.z, F.x);
  if (R.state === 'fallen') { if (R.fallT > 2) getUp(); return { L: { x: 0, y: 0 }, C: 0, R: { x: 0, y: 0 } }; }
  let s = R.s;
  const want = sd => { const h = phi + sd * 100 * DEG; return Math.sin(h); };   // componente z del rumbo
  if (R.x < 560 || R.x > 1600 || R.z < -900 || groundH(R.x, R.z) > -1) { R.x = 900; R.z = -40; }   // siempre frente a la playa del Puerto
  if (R.x > 1350 && Math.cos(phi + s * 100 * DEG) > 0) s = -s;
  if (R.x < 760 && Math.cos(phi + s * 100 * DEG) < 0) s = -s;
  if (R.z > shoreZ(R.x) - 130 && want(s) > 0 && want(-s) < want(s)) s = -s;      // hacia el mar
  if (R.z < shoreZ(R.x) - 520 && want(s) < 0 && want(-s) > want(s)) s = -s;      // hacia la costa
  return { L: { x: 0, y: 0.1 }, C: 0, want: s, R: { x: 0, y: 0 } };
}
// dibujo de los sticks
function stickSVG(words, knob) {
  const chev = rot => `<path d="M-7,-62 L0,-69 L7,-62" transform="rotate(${rot})" />`;
  return `<svg viewBox="-70 -70 140 140" aria-hidden="true"><circle r="66" class="rim"/>${chev(0)}${chev(90)}${chev(180)}${chev(270)}
    <text x="0" y="-41">${words[0]}</text><text x="44" y="-18">${words[1]}</text><text x="0" y="49">${words[2]}</text><text x="-44" y="-18">${words[3]}</text></svg><i class="knob">${knob}</i>`;
}
// la barra de la cometa: puño rojo (izquierda) y azul (derecha), líneas hacia arriba y el chicken loop
$('stL').innerHTML = `<svg viewBox="-110 -62 220 124" aria-hidden="true"><rect class="rim" x="-106" y="-58" width="212" height="116" rx="22"/>
  <text x="0" y="-44">SOLTAR</text><text x="84" y="-26">COMETA ▶</text><text x="0" y="52">TIRAR · POTENCIA</text><text x="-84" y="-26">◀ COMETA</text>
  <g id="barG"><path class="ln" d="M-74,0 L-14,-60 M74,0 L14,-60 M-5,0 L-3,-60 M5,0 L3,-60"/>
  <rect class="bar" x="-80" y="-5" width="160" height="10" rx="5"/><rect x="-80" y="-5" width="30" height="10" rx="5" fill="#ff5a4e"/>
  <rect x="50" y="-5" width="30" height="10" rx="5" fill="#2a8bff"/><circle cx="0" cy="13" r="7" class="loop"/></g></svg><i class="knob"></i>
  <svg class="wkS" viewBox="-70 -70 140 140" aria-hidden="true"><circle r="62" class="rim"/><path d="M-7,-46 L0,-53 L7,-46 M-7,46 L0,53 L7,46 M-46,-7 L-53,0 L-46,7 M46,-7 L53,0 L46,7"/><text id="wkTxt" y="-28">ANDAR</text><circle id="wkKnob" r="20"/></svg>`;
$('stR').innerHTML = stickSVG(['CEÑIR −', '', 'CEÑIR +', ''], '');
// botones: salto (o pump) y, en el aire, los trucos; se mantienen pulsados
for (const el of document.querySelectorAll('#bJump, #bExit, #tricks button')) {
  const t = el.dataset.t, on = e => { e.preventDefault(); IN.btn[t] = true; if (t === 'loop') IN.btn.loopEv = true; el.classList.add('on'); };
  const off = () => { if (IN.btn[t] && t === 'jump') IN.btn.jumpRel = true; IN.btn[t] = false; el.classList.remove('on'); };
  if (t === 'jump') el.addEventListener('pointerdown', () => VID.toque());   // muchos toques seguidos: puñetazos
  el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off);
}
{ const el = $('stR'); let d = null; el.addEventListener('pointerdown', e => { d = [e.clientX, e.clientY, performance.now()]; }); el.addEventListener('pointerup', e => { if (d && performance.now() - d[2] < 260 && Math.hypot(e.clientX - d[0], e.clientY - d[1]) < 14) VID.toque(); d = null; }); }   // también tocando el círculo de mirar
function drawSticks() {
  const dv = R.state === 'walk' && WK.ph === 'drive' && (CAR.K.bike && !CAR.K.pie ? 2 : 1); if (dv !== drawSticks.dv) {
    drawSticks.dv = dv; $('hud').classList.toggle('drive', !!dv); IN.btn.exit = false; if (dv) IN.btn.jump = false; if (!dv) IN.R.gas = false; $('stR').querySelector('.knob').textContent = dv ? 'GAS' : ''; { const tx = $('stR').querySelectorAll('text'); tx[0].textContent = dv ? 'ACELERAR' : R.state === 'walk' ? '' : 'CEÑIR −'; tx[2].textContent = dv === 2 ? 'CABALLITO' : R.state === 'walk' ? 'MIRAR' : 'CEÑIR +'; }
  }
  if (dv) { $('stR').classList.toggle('gas', PED.gas > 0); }
  const wk = R.state === 'walk', sup = !wk && GAME.mode === 'sup'; $('hud').classList.toggle('sup', sup); if (sup) { $('wkKnob').setAttribute('transform', `translate(${(IN.L.x * 34).toFixed(1)} ${(-IN.L.y * 34).toFixed(1)})`); { const a = R.sw ? 'SURFEAR' : 'REMAR', b = R.sw ? 'TRUCO' : 'SPRINT'; if ($('wkTxt').textContent !== a) $('wkTxt').textContent = a; if ($('bJump').textContent !== b) $('bJump').textContent = b; } $('bJump').classList.remove('take'); $('hud').classList.remove('walk', 'auto', 'inAir'); drawSticks.wk = false; return; }
  if (wk !== drawSticks.wk) {
    drawSticks.wk = wk; $('hud').classList.toggle('walk', wk); const tx = $('stR').querySelectorAll('text'); ['CEÑIR −', '', 'CEÑIR +', ''].forEach((w, i) => { tx[i].textContent = wk ? [dv ? 'ACELERAR' : '', '', 'MIRAR', ''][i] : w; });
  }
  if (wk) {
    $('stR').querySelector('.knob').style.transform = `translate(${(IN.R.x * 40).toFixed(1)}px, ${(-IN.R.y * 40).toFixed(1)}px)`;
    $('wkKnob').setAttribute('transform', `translate(${(IN.L.x * 34).toFixed(1)} ${(-IN.L.y * 34).toFixed(1)})`); $('hud').classList.toggle('auto', AUTO() || PL.on && PL.s !== 'top'); const lb = WK.ph === 'pesca' ? PES.on.fish ? 'APUNTAR' : 'TIMÓN' : WK.ph === 'ketch' ? 'TIMÓN' : WK.ph === 'drive' ? 'GIRAR' : WK.ph === 'pass' || WK.ph === 'sled' ? '' : WK.ph === 'nado' || WK.ph === 'buzo' ? 'NADAR' : WK.ph === 'kayak' ? 'REMAR' : 'ANDAR'; { const kt = WK.ph === 'pesca' ? PES.on.seat ? 3 : 1 : WK.ph !== 'ketch' ? 0 : KET.on.seat ? 3 : KET.on.sails ? 2 : 1; if (kt !== (drawSticks.kt || 0)) { drawSticks.kt = kt; $('stR').querySelector('.knob').textContent = ['', 'MOTOR', 'ESCOTA', ''][kt]; const tx = $('stR').querySelectorAll('text'); tx[0].textContent = ['', 'MÁS', 'CAZAR', ''][kt]; tx[2].textContent = ['MIRAR', 'MENOS', 'SOLTAR', 'MIRAR'][kt]; } } if ($('wkTxt').textContent !== lb) $('wkTxt').textContent = lb;
    $('bJump').style.setProperty('--c', 0); const pas = WK.ph === 'sled' || WK.ph === 'pass', sb = pas || dv || WK.ph === 'kayak' ? 'BAJAR' : ANU() ? 'CANCELAR' : NAD.on() ? NAD.S.lab : PL.on || WK.ph !== 'free' ? '' : WK.ps ? SH.letrero(WK.ps) : WK.ns ? 'SUBIR A LA CAMILLA' : WK.car ? CAR.K.ski ? CAR.K.nm ? 'COGER ' + CAR.K.nm : 'COGER LA MOTO' : (VID.rol() !== 'poli' && (polOcc(CAR) || CAR.ctl && !CAR.fuera) ? 'ROBAR EL ' : CAR.tra ? CAR.onT ? 'QUITAR ' + CAR.K.art + ' ' : CAR.K.art === 'LA' ? 'SUBIR A LA ' : 'SUBIR AL ' : VUELCO.tumbado(CAR) ? 'DARLE LA VUELTA AL ' : 'SUBIR AL ') + CAR.K.n : '';
    if (sb !== drawSticks.sb) { if (!sb || !drawSticks.sb) IN.btn.exit = false; drawSticks.sb = sb; if (sb) $('bExit').textContent = sb; $('hud').classList.toggle('sube', !!sb); $('hud').classList.toggle('pasaj', pas); }
    const drv = WK.ph === 'drive' || WK.ph === 'sled' || WK.ph === 'pass', w = PL.on ? PL.edge !== null ? 'SALTAR AL AGUA' : 'CORRER' : dv ? PED.stop && !PED.gas ? 'ATRÁS' : 'FRENAR' : WK.near ? 'COGER MATERIAL' : WK.item ? { kite: 'COGER KITE', wing: 'COGER WING', sup: isSurf(WK.item.id) ? 'COGER TABLA' : 'COGER PÁDEL' }[WK.item.m] : WK.col ? WK.col.q : WK.obj && WK.ph === 'free' ? 'COGER' : WK.ph === 'nado' || WK.ph === 'kayak' || WK.ph === 'buzo' ? 'DEPRISA' : 'CORRER'; if ($('bJump').textContent !== w) $('bJump').textContent = w; $('bJump').classList.toggle('take', !drv && !!(PL.on && PL.edge !== null || WK.near || WK.item || WK.col || WK.obj && WK.ph === 'free')); return;
  }
  $('hud').classList.remove('auto'); $('bJump').classList.remove('take');
  $('stR').querySelector('.knob').style.transform = `translate(${(IN.R.x * 40).toFixed(1)}px, ${(-IN.R.y * 40).toFixed(1)}px)`;
  const bx = IN.L.on ? IN.L.x : IN.kb.KeyA ? -1 : IN.kb.KeyD ? 1 : 0, by = IN.L.on ? IN.L.y : 0;
  $('barG').setAttribute('transform', `translate(0 ${(-by * 22).toFixed(1)}) rotate(${(bx * 26).toFixed(1)})`);
  $('hud').classList.toggle('inAir', R.state === 'air');
  const surfing = (R.surf || 0) > 0.5;
  if (surfing !== drawSticks.surf) {
    drawSticks.surf = surfing; const tx = $('stR').querySelectorAll('text');
    if (tx.length > 3) { tx[1].textContent = surfing ? 'SURF ▶' : ''; tx[3].textContent = surfing ? '◀ SURF' : ''; }
    $('stR').classList.toggle('surf', surfing);
  }
  $('bJump').style.setProperty('--c', R.charge.toFixed(2));
  // en wing el botón es PUMP despacio y SALTO cuando vas volando o planeando rápido
  const kn = GAME.mode === 'wing' && !(R.foilOn || R.v > 5) ? 'PUMP' : 'SALTO';
  if ($('bJump').textContent !== kn) $('bJump').textContent = kn;
}
// ceñir va arriba y abajo en las dos amuras: no hay que recolocar nada
function stickWords() {}

// =====================================================================================
//  FÍSICA
// =====================================================================================
function getUp() {
  const F = WIND.F, phi = Math.atan2(F.z, F.x);
  R.state = 'ride'; R.fallT = 0; R.yr = 0; R.turn = 0; R.gybe = 0; R.gyT = 0; R.v = 2; R.vy = 0; R.charge = 0; R.air = null;
  if (R.twa < 70 || R.twa > 150) R.h = phi + R.s * 100 * DEG;   // sale al través del lado donde está
  trick.rotation.set(0, 0, 0);
}
function fall(why) {
  R.state = 'fallen'; R.fallT = 0; R.v = 0; R.vy = 0; R.charge = 0; R.air = null; R.foil = 0; R.foilOn = false;
  say(why, 'fall', 2.2); sfxSplash(1.2);
}
function maneuver(twa) {
  const gybe = twa > 90;
  if (gybe) say('TRASLUCHADA', 'info', 1.3);
  else if (R.v < 3.2 && GAME.mode !== 'kite') say('VIRADA<small>sin velocidad: casi te quedas</small>', 'info', 1.6);
  else say('VIRADA', 'info', 1.3);
  if (GAME.running) R.score += gybe ? 20 : 40;
}
function updateRider(dt, S) {
  if (R.state === 'walk') { updateWalk(dt, S); return; }
  const M = MODES[GAME.mode], D = WIND.D, F = WIND.F;
  const H = tmp.H.set(Math.cos(R.h), 0, Math.sin(R.h));
  R.twa = Math.acos(clamp(H.dot(F), -1, 1)) / DEG;
  const cr = H.x * D.z - H.z * D.x;
  if (Math.abs(cr) > 0.06) { const ns = Math.sign(cr); if (ns !== R.s) { R.s = ns; if (R.state !== 'fallen' && GAME.mode !== 'sup' && !R.toShore && !(R.leave > 0)) maneuver(R.twa); stickWords(); } }
  // la barra de la cometa tarda más en notarse que el ala, que va en las manos
  R.power = lerp(R.power, clamp(0.6 + 0.4 * S.L.y, 0.15, 1), clamp(dt * (GAME.mode === 'kite' ? 2.2 : 3.5), 0, 1));
  R.kiteIn = GAME.mode === 'kite' && R.state !== 'fallen' ? S.L.x : 0;
  // tirón: tirar de la barra hacia abajo de golpe da un empujón de velocidad, como bombear la cometa o el ala de verdad
  const py = S.L.y || 0; R.tugCd = Math.max(0, (R.tugCd || 0) - dt);
  if (py < 0.25) R.lowT = GAME.t;
  if (py > 0.55 && GAME.t - (R.lowT ?? -9) < 0.3 && R.tugCd === 0 && R.state === 'ride') {
    R.tugCd = 0.45; R.lowT = -9; R.surge = 1;
    R.v += (GAME.mode === 'kite' ? 0.9 : 0.8) * (1 - 0.5 * smooth(6, 14, R.v)); sfxThump(80, 0.2, 0.15);
  }
  R.surge = Math.max(0, (R.surge || 0) - dt * 2.2);
  const surf = Math.max(surfaceH(R.x, R.z, GAME.t), groundH(R.x, R.z) + 0.03);   // sobre la arena también se puede caer

  if (GAME.mode === 'sup') { R.state = 'ride'; updateSup(dt, S, surf, H); if (R.state === 'walk') return; }
  else if (R.state === 'fallen') {
    R.fallT += dt; R.y = surf;
    // en el agua la cometa (o el ala) te arrastra un poco a sotavento
    R.x += D.x * 0.5 * dt; R.z += D.z * 0.5 * dt;
    if (R.fallT > 2.6) getUp();
  } else if (R.state === 'ride') {
    // giro con inercia: la velocidad de giro sube y baja poco a poco; curva suave para el dedo
    const kite = GAME.mode === 'kite';
    const phi = Math.atan2(F.z, F.x);
    // con la cometa manda ella: si pasa al otro lado de la ventana, trasluchada y sales hacia ese lado
    const led = !!(R.toShore || R.leave > 0);   // a la playa o saliendo de ella: va solo
    if (kite && !led && !R.gybe && !((R.surf || 0) > 0.5) && Math.abs(KITE.kx) > 0.15 && Math.sign(KITE.kx) !== sideOfS(R.s)) R.gybe = -R.s;
    // con el wing, la barra mantenida hacia el otro lado de la pantalla hace la trasluchada
    if (!kite && !led && !((R.surf || 0) > 0.5)) { const rdir = H.dot(WIND.E0) >= 0 ? 1 : -1; R.gyT = Math.abs(S.L.x) > 0.5 && Math.sign(S.L.x) !== rdir ? (R.gyT || 0) + dt : 0; if (R.gyT > 0.35 && !R.gybe) R.gybe = -R.s; }
    if (S.want && S.want !== R.s && !R.gybe) R.gybe = S.want;   // el piloto del menú
    // ceñir: el mando derecho fija el rumbo respecto al viento (abajo ceñir más, arriba ceñir menos; suelto, al través)
    const C0 = clamp(S.C || 0, -1, 1), twaT = 100 + (C0 < 0 ? 76 : 45) * C0;   // ceñir a tope: a 24° del viento
    let st;
    if (R.gybe) {   // trasluchada: primero hacia popa, luego al rumbo de la otra amura
      const hd = Math.atan2(D.z, D.x);
      if (R.s !== R.gybe) st = Math.sign(angDiff(R.h, hd)) || 1;
      else { const e = angDiff(R.h, phi + R.s * twaT * DEG); st = clamp(e * 2, -1, 1); if (Math.abs(e) < 0.12) R.gybe = 0; }
    } else st = clamp(angDiff(R.h, phi + R.s * twaT * DEG) * 1.6, -1, 1);
    if (!R.gybe && (R.surf || 0) > 0.5) {   // surfeando: CEÑIR − (arriba) sube por la pared hacia la cresta, CEÑIR + (abajo) baja hacia la playa
      if (!R.surfDir) R.surfDir = waveSide(H) || 1;
      if (Math.abs(S.SX || 0) > 0.3) {   // SURF ◀ / SURF ▶: hacia ese lado de la pantalla
        const cr = tmp.d.setFromMatrixColumn(camera.matrixWorld, 0);
        R.surfDir = waveSide(cr) * Math.sign(S.SX) || R.surfDir;
      }
      const sx = R.surfDir, C = clamp(S.C || 0, -1, 1);
      // al cambiar de lado, el giro baja por la cara de la ola (como un bottom turn), nunca por encima de la cresta
      const goal = SPOT.rot + (Math.cos(R.h - SPOT.rot) * sx < 0.3 ? Math.atan2(0.9, sx * 0.45) : Math.atan2(-C * 0.32, sx));
      st = clamp(angDiff(R.h, goal) * 2.6, -1, 1);
    }
    if (led) { if (R.leave > 0) { R.leave = Math.max(0, R.leave - dt); if (!R.leave) CAM.h = R.h; } R.gybe = 0; R.surf = 0; st = clamp(angDiff(R.h, R.toShore ? R.toShore.a : WK.leaveH) * 2.6, -1, 1); }
    const inp = st;
    const maxRate = kite ? 0.52 + 0.07 * Math.min(R.v, 10) : 0.6 + (R.foilOn ? 0.07 : 0.04) * Math.min(R.v, 10);
    R.turn = lerp(R.turn, inp, clamp(dt * 5, 0, 1));
    R.yr += (R.turn * maxRate * (R.gybe ? 1.6 : 1) * ((R.surf || 0) > 0.5 ? 1.7 : 1) - R.yr) * clamp(dt * (kite ? 3.4 : 2.8), 0, 1);
    R.h += R.yr * dt;
    R.v -= Math.abs(R.yr) * R.v * (kite ? 0.1 : 0.06) * dt;     // trazar curvas cuesta velocidad
    // velocidad objetivo: viento × polar × potencia (con poco viento la cometa o el ala no tira)
    const pf = (0.55 + 0.45 * R.power) * (0.45 + 0.55 * smooth(7, 17, WIND.knNow));
    let vt = WIND.ms * polar(R.twa) * pf * M.k;
    if (M.foil && !R.foilOn) vt *= 0.6;                         // sin volar, el casco frena
    // la cometa tira más metida en la zona de potencia; si la pasas al otro lado, frena
    if (kite) vt *= Math.abs(KITE.kx) > 0.15 && Math.sign(KITE.kx) !== sideOfS(R.s) ? 0.5 : 0.75 + 0.45 * (1 - KITE.e) + 0.45 * KITE.vk / 1.5;   // la cometa corriendo por el centro tira más; aparcada en el borde, menos
    vt = Math.min(vt, 22);
    // inercia: acelera más despacio que frena; volando en el foil se planea y frena poco
    const acc = 0.6, dec = kite ? 0.9 : R.foilOn ? 0.45 : 1.1;
    R.v += (vt - R.v) * (vt > R.v ? acc : dec) * dt;
    if (led) R.v = lerp(R.v, R.toShore ? 8 : 6, clamp(dt * 1.5, 0, 1));
    if (R.twa < 12 && !led && !((R.surf || 0) > 0.5)) { R.v = Math.max(0, R.v - 1.4 * dt); if (R.v < 1.5) R.h += R.s * 0.7 * dt; }   // proa al viento: te para y te hace caer
    if (M.foil) {
      if (!R.foilOn && R.v > M.takeoff + 0.3) { R.foilOn = true; say('¡VOLANDO!', 'clean', 1.2); }
      if (R.foilOn && R.v < M.takeoff - 0.9) { R.foilOn = false; say('AL AGUA', 'info', 1); sfxSplash(0.4); }
    }
    // surfear las olas: en su cara la ola te lleva hacia la playa (y te sujeta ahí, para que sea fácil);
    // tú vas de lado a lado con la dirección. Si giras hacia mar adentro, te sales por detrás de la ola
    const wu = waveUnder(R.x, R.z), can = !!wu && !led && waveTo(H) > ((R.surf || 0) > 0.5 ? -0.5 : -0.2) && (GAME.mode === 'kite' || R.foilOn || R.v > 4);   // te coge salvo que vayas mar adentro: entonces la pasas y, si vas rápido, la saltas
    R.surf = lerp(R.surf || 0, can ? 1 : 0, clamp(dt * (can ? 2.5 : 3), 0, 1));
    if (wu && R.surf > 0.02) {
      const aT = clamp(0.7 + 1.6 * waveTo(H), 0.15, 1.6);                                  // apuntando al mar subes hacia la cresta; a la playa, bajas
      waveRide({ dt, w: wu.w }, aT);                                                // la ola te lleva y te mantiene en su cara
      R.v = lerp(R.v, Math.max(R.v, 9.5), clamp(dt * 1.2 * R.surf, 0, 1));          // la bajada te da velocidad
    }
    R.wave = R.surf;
    if (R.surf > 0.5 && !R.surfOn) { R.surfOn = true; R.surfDir = waveSide(H) || 1; say('¡OLA COGIDA!<small>círculo derecho: ◀ SURF ▶ de lado a lado</small>', 'clean', 1.6); }
    if (R.surf > 0.4) R.waveT = (R.waveT || 0) + dt;
    else if (R.surf < 0.2 && R.surfOn) {
      R.surfOn = false; R.surfDir = 0; const wt = R.waveT || 0; R.waveT = 0;
      if (wt > 1 && GAME.running) { const pts = Math.round(wt * 120); R.score += pts; if (pts > (REC.bestTrickPts || 0)) { REC.bestTrickPts = pts; REC.bestTrick = 'Ola ' + wt.toFixed(0) + ' s'; } say('SURFEANDO LA OLA<small>' + wt.toFixed(1) + ' S · +' + pts + '</small>', 'clean', 1.6); }
    }
    R.foil = lerp(R.foil, R.foilOn ? 1 + 0.45 * R.wave : 0, clamp(dt * 1.6, 0, 1));
    // cargar el salto (o el pump) con el centro del círculo derecho
    if (S.R.hold) R.charge = Math.min(1, R.charge + dt * 1.4);
    if (S.R.rel) {
      const c = R.charge; R.charge = 0;
      if (GAME.mode === 'kite') {
        if (R.v > 3) startAir(2 + c * (1.8 + 0.42 * WIND.ms) + 0.12 * R.v, 0.55);
        else say('MÁS VELOCIDAD PARA SALTAR', 'info', 1.2);
      } else if (R.foilOn || R.v > 5) {   // wing: volando o planeando rápido, salto de verdad; el ala tira hacia arriba en el aire
        startAir(2.4 + c * (2 + 0.3 * WIND.ms) + 0.14 * R.v, 0.45);
        say('¡SALTO!', 'clean', 0.8);
      }
      else {   // pump: los seguidos (menos de 1 s) empujan más; cuanto más rápido, menos aporta
        const chain = GAME.t - (R.pumpT || -9) < 1 ? 1.35 : 1; R.pumpT = GAME.t;
        R.v += (0.5 + 1.0 * c) * chain * (1 - smooth(2, 6, R.v) * 0.5); say('PUMP', 'info', 0.7); sfxThump(90, 0.25, 0.2);
      }
    } else if (!S.R.hold) R.charge = Math.max(0, R.charge - dt * 3);
    const drift = (1 - smooth(1, 5, R.v)) * 0.7;
    R.x += (H.x * R.v + D.x * drift) * dt; R.z += (H.z * R.v + D.z * drift) * dt;
    R.y = surf + FOIL_H * R.foil;
    {   // contra la ola y con velocidad: la cresta te lanza al aire
      const sw = swellH(R.x, R.z) * smooth(0.1, 1.3, -groundH(R.x, R.z)), up = clamp((sw - (R.lsw ?? sw)) / Math.max(dt, 1e-3), -20, 20); R.lsw = sw; R.upk = Math.max(up, (R.upk || 0) - 22 * dt);
      if (!led && R.surf < 0.3 && R.v > 4.5 && R.upk > 1.6 && up < R.upk * 0.45) { startAir(clamp(R.upk * 0.75 + 0.16 * R.v + 0.6, 2.5, 8), kite ? 0.42 : 0.3); R.upk = 0; sfxBurst(0.35, 3000, 500, 0.2); for (let i = 0; i < 26; i++) emit(R.x, surf + 0.1, R.z, (Math.random() - 0.5) * 4, 1.5 + Math.random() * 3, (Math.random() - 0.5) * 4, 0.32, 0.8); say('¡SALTAS LA OLA!', 'clean', 1); }
    }
  } else if (R.state === 'air') {
    R.lsw = undefined; R.upk = 0;
    const A = R.air; A.t += dt;
    const lift = A.lift * Math.exp(-A.t / 1.8);
    R.vy -= 9.8 * (1 - lift) * dt; R.y += R.vy * dt; A.maxY = Math.max(A.maxY, R.y - surf);
    R.v *= 1 - 0.05 * dt;
    const dw = GAME.mode === 'kite' ? WIND.ms * 0.22 : 0;
    R.x += (H.x * R.v + D.x * dw) * dt; R.z += (H.z * R.v + D.z * dw) * dt;
    // giros: mientras se empuja el círculo gira; al soltar acaba la vuelta que lleva
    const turnTo = (o, input, step, speed) => {
      if (Math.abs(input) > 0.45) o.v = Math.sign(input) * speed;
      if (!o.v) return;
      const nx = o.a + o.v * dt;
      if (Math.abs(input) <= 0.45) { const tg = (o.v > 0 ? Math.ceil(o.a / step - 1e-3) : Math.floor(o.a / step + 1e-3)) * step; if ((o.v > 0 && nx >= tg) || (o.v < 0 && nx <= tg)) { o.a = tg; o.v = 0; return; } }
      o.a = nx;
    };
    turnTo(A.roll, S.R.y, TAU, 5.2);
    turnTo(A.spin, -S.R.x, GAME.mode === 'kite' ? Math.PI : TAU, 6.5);
    if (GAME.mode === 'kite') {
      A.grab = lerp(A.grab, S.L.on ? 1 : 0, clamp(dt * 6, 0, 1)); if (A.grab > 0.7) A.grabT += dt;
      if (S.R.circle && !A.loop) { A.loop = true; KITE.loop = 1; R.vy += 2.5; R.v += 3; A.lift += 0.25; say('KITELOOP', 'clean', 1); }
    }
    trick.rotation.set(-R.s * A.roll.a, A.spin.a, 0, 'YXZ');
    if (R.y <= surf && R.vy < 0) land(surf);
  }
  // choques con la costa y los obstáculos
  const hit = R.state !== 'fallen' && solidAt(R.x, R.z, GAME.mode);
  WK.grace = groundH(R.x, R.z) < -0.9 ? 0 : Math.max(0, WK.grace - dt);
  if (hit === 'playa') {
    if (GAME.running && WK.grace === 0) { if (R.state === 'air') land(surf); if (R.state !== 'fallen') { beginBeach(); return; } }
    else if (!GAME.running || H.x * Math.cos(inland(R.x, R.z)) + H.z * Math.sin(inland(R.x, R.z)) > 0) { const a = inland(R.x, R.z); R.x -= Math.cos(a) * 1.5 * dt; R.z -= Math.sin(a) * 1.5 * dt; if (R.state === 'air') land(surf); }
  } else if (hit && GAME.mode === 'sup') { const s = Math.sign(R.v) || 1; R.x -= H.x * 0.5 * s; R.z -= H.z * 0.5 * s; R.v *= -0.3; }
  else if (hit) {
    R.x -= H.x * 8; R.z -= H.z * 8; R.h += Math.PI;
    fall('¡CONTRA ' + hit.toUpperCase() + '!');
  }
  // el cuerpo mira a sotavento: gira media vuelta al cambiar de amura (pasando por mirar hacia delante)
  const yawT = GAME.mode === 'sup' ? surfB() && R.surf > 0.3 ? 0 : Math.PI / 2 : R.s > 0 ? 0 : Math.PI;
  R.yaw += clamp(yawT - R.yaw, -dt * 6, dt * 6);
  // la estela y las salpicaduras leen esto
  RIDER.pos.set(R.x, 0, R.z); RIDER.vel.set(H.x * R.v, 0, H.z * R.v); RIDER.edge = R.foilOn ? 0 : R.turn * 0.4; RIDER.state = R.state === 'air' ? 'air' : R.state;
  if (R.state === 'ride' && R.v > 3 && !R.foilOn && GAME.mode !== 'sup' && Math.random() < dt * (16 + R.v * 3.5)) {
    const sx = -H.z * R.s * -0.25, sz = H.x * R.s * -0.25;   // del canto de barlovento
    emit(R.x - H.x * 0.6 + sx, surf + 0.05, R.z - H.z * 0.6 + sz, -D.x * 1 + (Math.random() - 0.5), 1 + Math.random() * 1.5, -D.z * 1 + (Math.random() - 0.5), 0.3, 0.9);   // espuma blanca abundante, como en el vídeo
  }
  R.top = Math.max(R.top || 0, R.v);
}
function startAir(vy, lift) {
  R.state = 'air'; R.vy = vy; R.foilOn = R.foil > 0.5;
  R.air = { t: 0, lift, maxY: 0, roll: { a: 0, v: 0 }, spin: { a: 0, v: 0 }, grab: 0, grabT: 0, loop: false };
  sfxThump(120, 0.3, 0.15);
}
function land(surf) {
  const A = R.air;
  const rollN = Math.round(A.roll.a / TAU), rr = Math.abs(A.roll.a - rollN * TAU);
  const step = GAME.mode === 'kite' ? Math.PI : TAU, spinN = Math.round(A.spin.a / step), sr = Math.abs(A.spin.a - spinN * step);
  const ok = rr < 0.6 && sr < 0.6 && A.roll.v === 0 && A.spin.v === 0;
  trick.rotation.set(0, 0, 0);
  R.y = surf; R.vy = 0; R.air = null;
  if (!ok) { fall('¡CAÍDA!<small>acaba los giros antes de tocar el agua</small>'); return; }
  R.state = 'ride';
  const parts = [], H = Math.max(A.maxY, 0);
  if (rollN) parts.push((Math.abs(rollN) > 1 ? ['', '', 'Doble ', 'Triple '][Math.min(Math.abs(rollN), 3)] : '') + (rollN > 0 ? 'Back Roll' : 'Front Roll'));
  if (spinN) parts.push(Math.abs(spinN) * (step === Math.PI ? 180 : 360) + '');
  if (A.loop) parts.push('Kiteloop');
  if (A.grabT > 0.3) parts.push('Grab');
  const pts = Math.round(H * 40 + Math.abs(rollN) * 300 + Math.abs(spinN) * (step === Math.PI ? 150 : 300) + (A.loop ? 400 : 0) + (A.grabT > 0.3 ? 150 + A.grabT * 100 : 0));
  if (GAME.running) R.score += pts;
  if (GAME.running && pts > (REC.bestTrickPts || 0)) { REC.bestTrickPts = pts; REC.bestTrick = parts.length ? parts.join(' + ') : 'Salto'; }
  say((parts.length ? parts.join(' + ') : (GAME.mode === 'kite' ? 'Salto' : 'Saltito')) + `<small>${H.toFixed(1)} M · +${pts}</small>`, 'clean', 1.8);
  sfxSplash(0.3 + H * 0.08);
  if (GAME.mode !== 'kite' && R.foilOn) R.foil = 1;
}

// =====================================================================================
//  POSTURA DEL RIDER (en el espacio del cuerpo: mira a +Z, la tabla va a lo largo de X)
// =====================================================================================
const J = {}; for (const k of ['hB', 'hF', 'kB', 'kF', 'fB', 'fF', 'ch', 'hd', 'sB', 'sF', 'eB', 'eF', 'aB', 'aF', 'fw', 'toeB', 'toeF']) J[k] = V3();
const WP = { C: V3(), X: V3(), Y: V3(), Z: V3(), m: new T.Matrix4() };
function computePose(t) {
  if (R.state === 'walk') { poseShore(t); return; }
  if (GAME.mode === 'sup') { poseSup(t); return; }
  J.gF = J.gB = 1;
  const m = GAME.mode, sb = Math.cos(R.yaw) >= 0 ? 1 : -1, pw = R.power;
  const air = R.state === 'air', fallen = R.state === 'fallen';
  const pull = fallen ? 0 : clamp(R.v / 10, 0, 1) * (0.4 + 0.6 * pw);
  const c = clamp(0.25 + 0.35 * R.charge + (air ? 0.35 : 0) + (fallen ? 0.6 : 0) + (R.air ? R.air.grab * 0.3 : 0), 0, 1);
  const leanBack = m === 'wing' ? 0.25 * pull : 0.35 + 0.65 * pull;   // con la cometa se cuelga del arnés hacia barlovento, bien tumbado
  const wide = 0.28;
  J.fF.set(wide, 0.09, 0); J.fB.set(-wide, 0.09, 0);
  J.toeF.set(wide + 0.03, 0.09, J.fF.z + 0.15); J.toeB.set(-wide + 0.05, 0.09, J.fB.z + 0.15);
  const kl = m === 'kite' ? 1 : 0, hy = lerp(0.95, 0.58, c) - (0.06 + 0.16 * kl) * leanBack, hz = -0.05 - (0.28 + 0.12 * kl) * leanBack;
  const kz = 0.1 + 0.25 * c + (0.06 + 0.1 * kl) * leanBack, ky = lerp(0.52, 0.42, c) - 0.05 * kl * leanBack;
  J.kF.set(wide + 0.02, ky, J.fF.z + kz); J.kB.set(-wide + 0.02, ky, J.fB.z + kz);
  J.hF.set(0.11, hy, hz); J.hB.set(-0.11, hy, hz);
  const tw = m === 'wing' ? 0.55 : 0.3;
  J.fw.set(Math.sin(tw) * sb, 0, Math.cos(tw)).normalize();
  J.ch.set(sb * 0.05, hy + 0.46 - 0.06 * kl * leanBack + Math.sin(t * 2.1) * 0.008, hz - (0.14 + 0.2 * kl) * leanBack + 0.06 + (m === 'wing' ? 0.06 : 0));
  const sl = V3(Math.cos(tw), 0, -Math.sin(tw) * sb).multiplyScalar(0.19);
  J.sF.copy(J.ch).add(sl).y += 0.04; J.sB.copy(J.ch).sub(sl).y += 0.04;
  J.hd.copy(J.ch).add(V3(sb * 0.07, 0.27, 0.04));
  // manos según el deporte
  if (m === 'kite') {
    const bz = 0.5 + 0.15 * (1 - pw);   // brazos casi estirados, la barra a la altura del pecho
    J.aF.copy(J.ch).add(V3(0.22, -0.02 + 0.1 * leanBack, bz)); J.aB.copy(J.ch).add(V3(-0.22, -0.02 + 0.1 * leanBack, bz));
    if (R.air && R.air.grab > 0.01) {   // grab: la mano de atrás al canto de los dedos, entre los pies
      riderRoot.updateMatrixWorld(true);
      const g = body.worldToLocal(boardGroup.localToWorld(tmp.a.set(-0.08 * sb, 0.12, 0.2 * R.s)));
      J.aB.lerp(g, R.air.grab); J.ch.y -= 0.12 * R.air.grab; J.hd.y -= 0.1 * R.air.grab;
    }
  } else if (m === 'wing') {
    // el ala delante y por encima, con el borde de ataque hacia proa y la envergadura inclinada
    WP.C.copy(J.ch).add(V3(sb * 0.05, 0.32 - 0.1 * (1 - pw) + 0.1 * (R.surge || 0), 0.62 - 0.2 * (R.surge || 0)));   // con el tirón, el ala hacia el pecho
    WP.Y.set(sb * Math.cos(0.5), Math.sin(0.5), 0).normalize();
    WP.X.set(0, 0.75, -0.66 + 0.4 * (1 - pw)); WP.X.addScaledVector(WP.Y, -WP.X.dot(WP.Y)).normalize();
    WP.Z.crossVectors(WP.X, WP.Y);
    if (WP.Z.z < 0) { WP.X.negate(); WP.Z.negate(); }   // el lado cóncavo (puntas y asas) mira al rider
    WP.m.makeBasis(WP.X, WP.Y, WP.Z); WING.g.quaternion.setFromRotationMatrix(WP.m); WING.g.position.copy(WP.C);
    // surfeando la ola: el ala plana por encima, cogida solo con la mano de atrás, con el borde de ataque hacia delante
    const fk = R.surf || 0;
    if (fk > 0.01) {
      WP.m.makeBasis(V3(-1, 0, 0), V3(0, 0, 1), V3(0, 1, 0));   // plana, con la envergadura a lo largo de los hombros y el borde de ataque pegado a la espalda
      WING.g.quaternion.slerp(new T.Quaternion().setFromRotationMatrix(WP.m), fk);
      WING.g.position.lerp(V3().copy(J.ch).add(V3(-sb * 0.25, -0.2, -1.03)), fk);   // detrás de la espalda, a la altura de la cintura y el pecho (como en la foto)
    }
    const hz2 = -WING.hz;   // las asas por el lado del rider
    for (const hm of WING.handles) hm.position.z = hz2;
    const WC = WING.g.position, hF = V3(0, 0.3, hz2).applyQuaternion(WING.g.quaternion).add(WC), hB = V3(0, -0.35, hz2).applyQuaternion(WING.g.quaternion).add(WC);
    if (sb > 0) { J.aF.copy(hF); J.aB.copy(hB); } else { J.aB.copy(hF); J.aF.copy(hB); }
    if (fk > 0.01) {
      J[sb > 0 ? 'aF' : 'aB'].lerp(V3().copy(J.ch).add(V3(sb * 0.62, -0.06, 0.24)), fk);   // la mano de delante, estirada hacia delante
      const leP = V3(sb * 0.45, 0.7, -0.03).applyQuaternion(WING.g.quaternion).add(WING.g.position);   // el tubo del borde de ataque, junto a la cadera
      J[sb > 0 ? 'aB' : 'aF'].lerp(leP, fk);                                                  // la de atrás lo coge por ahí, como en la foto
    }
  }
  if (fallen) { J.aF.copy(J.sF).add(V3(0.3, 0.1, 0.3)); J.aB.copy(J.sB).add(V3(-0.3, 0.1, 0.3)); }
  J.eF.lerpVectors(J.sF, J.aF, 0.5).add(V3(0.04, -0.07, 0.03)); J.eB.lerpVectors(J.sB, J.aB, 0.5).add(V3(-0.04, -0.07, 0.03));
}
function placeRider(t) {
  if (R.state === 'walk') { placeWalk(t); return; }
  const surfY = R.state === 'air' ? R.y : surfaceH(R.x, R.z, t);
  riderRoot.position.set(R.x, R.state === 'fallen' ? surfY - 0.75 : surfY, R.z);
  riderRoot.rotation.set(0, -R.h, 0);
  inner.position.y = -0.9 + (R.state === 'air' ? (R.foil > 0.5 ? 0 : 0) : FOIL_H * R.foil) + 0.02;
  if (R.state === 'air') inner.position.y = -0.88;
  if (GAME.mode === 'sup') { if (R.wipe > 0) inner.position.y -= 0.75 * Math.sin(Math.PI * clamp(R.wipe / 2, 0, 1)); else riderRoot.position.y += R.hop || 0; } { const pv = GAME.mode === 'sup' && R.sw ? R.pv : 0.9; trick.position.y = pv; inner.position.y += 0.9 - pv; }   // la altura va en la raíz: así los mortales giran sobre la tabla. R.pv: en la pared se inclina desde los pies y en el aire gira por la cintura
  if (R.state === 'fallen') { trick.rotation.set(0, 0, -0.5 * R.s * Math.min(1, R.fallT * 2), 'YXZ'); }
  else if (R.state === 'ride') {   // la tabla se inclina con el canto en los giros y con la tracción
    const ang = GAME.mode === 'sup' ? R.yr * 0.09 + 0.012 * Math.sin(t * 1.3) : -R.s * 0.12 * clamp(R.v / 10, 0, 1) * (GAME.mode === 'kite' ? 1 : 0.5) + R.yr * 0.22;   // se tumba con el giro
    if (GAME.mode === 'sup' && (R.sw || R.wipe > 0)) trick.rotation.set((R.tiltR || 0) + clamp((R.yr || 0) * 0.24, -0.62, 0.62) + (R.wipe > 0 ? 3 * R.wipe : 0), R.spin || 0, (R.tiltP || 0) + (R.flip || 0), 'YXZ'); else trick.rotation.set(ang, 0, 0);
  }
  body.rotation.y = R.yaw; bodyLie(body, surfB() ? surfLie(R.surf) : 0);
  computePose(t);
  riderRoot.updateMatrixWorld(true);
  // al caerse con el wing, el ala cae al agua y se queda flotando plana a sotavento, con las puntas en el agua
  if (GAME.mode === 'wing') {
    const dtp = clamp(t - (WING.tp ?? t), 0, 0.05); WING.tp = t;
    WING.fk = lerp(WING.fk || 0, R.state === 'fallen' ? 1 : 0, clamp(dtp * (R.state === 'fallen' ? 2.5 : 4), 0, 1));
    if (WING.fk > 0.002) {
      const D = WIND.D, wp = V3(R.x + D.x * 1.7, surfaceH(R.x + D.x * 1.7, R.z + D.z * 1.7, t) + 0.38, R.z + D.z * 1.7);
      const Zw = V3(0, 1, 0), Yw = V3(-D.x, 0, -D.z).normalize(), Xw = V3().crossVectors(Yw, Zw);
      const qW = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(Xw, Yw, Zw));
      const qB = body.getWorldQuaternion(new T.Quaternion()).invert();
      WING.g.position.lerp(body.worldToLocal(wp), WING.fk); WING.g.quaternion.slerp(qB.multiply(qW), WING.fk);
    }
  }
  if (HUMAN) poseHuman(HUMAN, J);
}

// ---- la cometa: posición en la ventana de viento, orientación y líneas a la barra
// la cometa ya colocada en su lado de la ventana (al empezar, sin cruzarla)
// ---- la cometa como una de verdad: vuela por la ventana de viento hacia donde apunta su morro.
//      La barra la hace girar (tirar de la izquierda = gira a la izquierda); al soltarla sigue recta,
//      llega al borde de la ventana y se queda ahí aparcada. En el centro corre y tira más.
//      Coordenadas de la ventana vistas con el viento a la espalda: kx = -1 izquierda … +1 derecha, el = altura (rad),
//      psi = hacia dónde apunta el morro (0 arriba, +π/2 a la derecha)
const sideOfS = s => { const F = WIND.F, h = Math.atan2(F.z, F.x) + s * 100 * DEG; return Math.sign(Math.cos(h) * WIND.E0.x + Math.sin(h) * WIND.E0.z) || 1; };
function snapKite() { const sd = sideOfS(R.s); KITE.kx = sd * 0.75; KITE.el = 0.55; KITE.psi = sd * 1.25; KITE.vk = 0; KITE.vx = KITE.vy = 0; KITE.qOk = false; KITE.e = 0.9; KITE.az = KITE.kx; KITE.side = sd; }
function kiteSteer(tx, tel) {   // piloto automático: gira el morro hacia un punto de la ventana
  return clamp(angDiff(KITE.psi, Math.atan2(tx - KITE.kx, (tel - KITE.el) / (Math.PI / 2))) * 2.2, -1, 1);
}
function updateKite(dt) {
  if (GAME.mode !== 'kite') return;
  const D = WIND.D, E0 = WIND.E0, t = GAME.t, wk = R.state === 'walk';
  if (KITE.qSave) { KITE.g.quaternion.copy(KITE.qSave); KITE.qSave = null; }
  // ¿quién lleva la cometa? el jugador con la barra; al cargar el salto, en el aire, caído o en el menú, el piloto automático
  const sd = sideOfS(R.gybe || R.s);
  let tilt = clamp(R.kiteIn || 0, -1, 1);
  if (!GAME.running) tilt = kiteSteer(sd * 0.7, 0.5 + 0.1 * Math.sin(t * 0.4));
  if (R.state === 'ride' && R.charge > 0.05) tilt = lerp(tilt, kiteSteer(KITE.kx * 0.3, 1.3), R.charge);
  if (R.state === 'air') tilt = R.air && R.air.t < 1.1 ? kiteSteer(sd * 0.2, 1.3) : kiteSteer(sd * 0.6, 0.7);
  if (R.state === 'fallen') tilt = kiteSteer(Math.sign(KITE.kx || 1) * 0.95, 0);
  if (wk) tilt = kiteSteer(WK.side ? sideOfS(WK.side) * 0.3 : KITE.kx * 0.4, 1.25);   // andando, arriba y quieta
  else if (R.leave > 0) tilt = kiteSteer(sideOfS(R.s) * 0.65, 0.6);           // al salir de la playa, a su lado
  KITE.tilt = lerp(KITE.tilt || 0, tilt, clamp(dt * 3, 0, 1));   // la barra entra poco a poco: sin tirones
  // giro del morro: progresivo con la barra; en el kiteloop da la vuelta entera
  KITE.psi += KITE.tilt * (1.8 + 0.5 * R.power) * dt;
  if (KITE.loop > 0) { KITE.loop = Math.max(0, KITE.loop - dt / 1.3); KITE.psi += sd * TAU / 1.3 * dt; }
  // velocidad: corre en el centro de la ventana y se para en el borde
  const HP = Math.PI / 2, e0 = Math.hypot(KITE.kx, KITE.el / HP);
  const vmax = 1.5 * clamp(0.5 + 0.5 * WIND.knNow / 16, 0.6, 1.4);
  // en el borde no puede seguir hacia fuera, pero si la giras hacia dentro vuelve a correr
  // con inercia: la velocidad cambia de dirección poco a poco, como una cometa de verdad
  const vT = vmax * (0.3 + 0.7 * R.power) * (1 + 0.9 * (R.surge || 0)), ki = clamp(dt * (2.2 + 4 * (R.surge || 0)), 0, 1);   // con el tirón la cometa acelera
  let vx = lerp(KITE.vx || 0, Math.sin(KITE.psi) * vT, ki), vy = lerp(KITE.vy || 0, Math.cos(KITE.psi) * vT, ki);
  const nx = KITE.kx / (e0 || 1), ny = KITE.el / HP / (e0 || 1), out = vx * nx + vy * ny;
  const outOk = Math.max(0, 0.96 - e0) * 4;   // cuanto más cerca del borde, menos puede seguir hacia fuera: frena sin golpe
  if (out > outOk) { const f = (out - outOk) * clamp(dt * 14, 0, 1); vx -= f * nx; vy -= f * ny; }
  // junto al agua frena la bajada suavemente en vez de chocar
  const up = clamp(((KITE.clr ?? 1) + 0.7) / 1.7, 0, 1), elLo = Math.max(0.12 * up, KITE.elMin || 0) + 0.04 * up;   // tras una caída, el suelo sube poco a poco   // un poco de margen para no tener que corregirla de golpe
  if (vy < 0) vy *= smooth(elLo, elLo + 0.2, KITE.el);
  KITE.vx = vx; KITE.vy = vy;
  KITE.vk = Math.hypot(vx, vy);
  KITE.kx += vx * dt;
  KITE.el += vy * HP * 0.8 * dt;
  if (R.state === 'fallen') KITE.el -= dt * 0.5;   // sin tensión en las líneas pierde sustentación y cae al agua
  // el borde: no lo pasa, y sin tocar la barra el morro se queda mirando hacia fuera (aparcada)
  const e = Math.hypot(KITE.kx, KITE.el / HP);
  if (e > 0.97) { KITE.kx *= 0.97 / e; KITE.el *= 0.97 / e; }
  if (e > 0.8 && Math.abs(KITE.tilt) < 0.3) KITE.psi += angDiff(KITE.psi, Math.atan2(KITE.kx, KITE.el / HP)) * clamp(dt * 2.5 * (e - 0.8) / 0.17, 0, 1);
  // abajo, junto al agua: no baja más; si el morro apunta al agua se endereza y sigue volando en horizontal a un metro
  if (KITE.el <= elLo + 0.1 && Math.cos(KITE.psi) < 0) KITE.psi += angDiff(KITE.psi, (Math.sign(Math.sin(KITE.psi)) || sd) * HP) * clamp(dt * 3 * smooth(elLo + 0.1, elLo, KITE.el), 0, 1);
  if (KITE.el < elLo) KITE.el = elLo;
  KITE.psi = angDiff(0, KITE.psi);
  KITE.az = KITE.kx; if (Math.abs(KITE.kx) > 0.1) KITE.side = Math.sign(KITE.kx);
  KITE.e = Math.min(e, 0.97);
  let az = KITE.kx, el = KITE.el;
  const gust = WIND.knNow - WIND.kn;
  az += 0.012 * Math.sin(t * 1.7 + 1); el = clamp(el + 0.015 * Math.sin(t * 0.9) + 0.006 * gust, 0, 1.56);
  // la barra: entre los nudillos del rider
  if (wk && WK.bar === 'ground') { const G = WK.gear; KITE.barC.set(G.bx, gearH(G.bx, G.bz) + 0.05, G.bz); KITE.barDir = (KITE.barDir || V3()).set(Math.sin(G.a), 0, -Math.cos(G.a)); }
  else if (wk && WK.mix > 0.5 && HUMAN && HUMAN.knuckR) { HUMAN.knuckR.getWorldPosition(KITE.barC); KITE.barDir = (KITE.barDir || V3()).set(-Math.sin(R.h), 0, Math.cos(R.h)); }
  else if (HUMAN && HUMAN.knuckL) { const a = HUMAN.knuckL.getWorldPosition(tmp.a), b = HUMAN.knuckR.getWorldPosition(tmp.b); KITE.barC.addVectors(a, b).multiplyScalar(0.5); KITE.barDir = (KITE.barDir || V3()).subVectors(b, a).normalize(); }
  else { body.localToWorld(KITE.barC.copy(J.aF).add(J.aB).multiplyScalar(0.5)); KITE.barDir = (KITE.barDir || V3()).set(-Math.sin(R.h), 0, Math.cos(R.h)); }
  const a = az * (camera.aspect < 1 ? Math.PI / 4.5 : Math.PI / 3), dir = tmp.c.copy(D).multiplyScalar(Math.cos(a)).addScaledVector(E0, Math.sin(a));
  KITE.pos.copy(KITE.barC).addScaledVector(dir, LINE * Math.cos(el)); KITE.pos.y += LINE * Math.sin(el);
  const Z = tmp.d.subVectors(KITE.pos, KITE.barC).normalize();
  // el morro hacia psi en el plano de la ventana: derecha = E0 (con el viento a la espalda), arriba = hacia el cénit
  const rA = V3().copy(E0).addScaledVector(Z, -E0.dot(Z));
  // la derecha de la ventana nunca degenera (la cometa no pasa de 60° a los lados): una sola referencia, sin saltos
  const eR = rA.normalize(), eU = V3().crossVectors(eR, Z);
  const Y = eU.multiplyScalar(Math.cos(KITE.psi)).addScaledVector(eR, Math.sin(KITE.psi)).normalize();
  const X = V3().crossVectors(Y, Z), Yw = V3().crossVectors(Z, X);
  tmp.m.makeBasis(X, Yw, Z); tmp.q.setFromRotationMatrix(tmp.m);
  if (KITE.qOk) KITE.g.quaternion.slerp(tmp.q, clamp(dt * 6, 0, 1)); else { KITE.g.quaternion.copy(tmp.q); KITE.qOk = true; }   // gira suave, sin golpes
  // nunca toca el agua: el punto más bajo de la tela (una punta al girar) se queda al menos a un metro
  let low = 0; const b0k = KITE.base, q = KITE.g.quaternion;
  for (let i = 0; i < b0k.length; i += 3) low = Math.min(low, tmp.a.set(b0k[i], b0k[i + 1], b0k[i + 2]).applyQuaternion(q).y);
  // navegando, a un metro del agua; si el rider se cae, la cometa cae y toca el agua (y luego vuelve a subir despacio)
  KITE.clr = lerp(KITE.clr ?? 1, R.state === 'fallen' ? -0.7 : 1, clamp(dt * (R.state === 'fallen' ? 3 : 0.7), 0, 1));
  const elReq = Math.asin(clamp((KITE.clr + Math.max(0, groundH(KITE.pos.x, KITE.pos.z)) - low - KITE.barC.y) / LINE, -1, 1));
  KITE.elMin = elReq - (el - KITE.el);
  if (el < elReq) { el = elReq; KITE.pos.copy(KITE.barC).addScaledVector(dir, LINE * Math.cos(el)); KITE.pos.y += LINE * Math.sin(el); Z.subVectors(KITE.pos, KITE.barC).normalize(); }
  KITE.g.position.copy(KITE.pos);
  KITE.g.updateMatrixWorld(true);
  if (wk) { kiteToGround(); Z.subVectors(KITE.pos, KITE.barC).normalize(); }
  // barra y líneas: las delanteras salen del centro, las traseras de los extremos
  const bd = KITE.barDir, c = KITE.barC;
  // tensión: tiran más con potencia, velocidad y en el aire; si no, las líneas cuelgan
  const tens = wk ? 0.35 - 0.5 * WK.kg : R.state === 'fallen' ? 0.15 : clamp(0.3 + 0.4 * R.power + 0.03 * R.v + 0.2 * KITE.vk + (R.state === 'air' ? 0.3 : 0), 0, 1);
  const sag = lerp(1.6, 0.18, tens), split = V3().copy(c).addScaledVector(Z, 1.6);
  KITE.ln = 0;
  KITE.line(c, split, 0, 0, 0);
  if (!wk || WK.bar === 'hand') KITE.line(body.localToWorld(V3().addVectors(J.hF, J.hB).multiplyScalar(0.5).add(V3(0, 0.08, 0.12))), c, 0, 0, 0);   // arnés: le tira de la cintura
  KITE.line(split, KITE.g.localToWorld(V3().copy(KITE.at.fl)), sag, t * 23, 0);
  KITE.line(split, KITE.g.localToWorld(V3().copy(KITE.at.fr)), sag, t * 23 + 2, 0);
  KITE.line(V3().copy(c).addScaledVector(bd, -0.26), KITE.g.localToWorld(V3().copy(KITE.at.bl)), sag * 1.1, t * 19 + 4, 1);
  KITE.line(V3().copy(c).addScaledVector(bd, 0.26), KITE.g.localToWorld(V3().copy(KITE.at.br)), sag * 1.1, t * 19 + 6, 2);
  KITE.lineGeo.setDrawRange(0, KITE.ln);
  KITE.lineGeo.attributes.position.needsUpdate = true; KITE.lineGeo.attributes.color.needsUpdate = true;
  // la tela tiembla en el borde de salida, más con poca tensión
  const fp = KITE.cgeo.attributes.position, b0 = KITE.base, NSv = KITE.NS + 1;
  for (let i = 0; i < fp.count; i++) {
    const v = Math.floor(i / NSv) / KITE.NC, u = (i % NSv) / KITE.NS;
    const f = v * v * (0.05 + 0.1 * (1 - tens)) * (1 - 0.75 * (wk ? WK.kg : 0)) * Math.sin(t * 13 + u * 18 + v * 3);
    fp.setXYZ(i, b0[i * 3], b0[i * 3 + 1], b0[i * 3 + 2] + f);
  }
  fp.needsUpdate = true;
  KITE.bar.position.copy(c); KITE.bar.quaternion.setFromUnitVectors(UP, bd);
}

// =====================================================================================
//  CÁMARAS: detrás por defecto, cerca, lateral, alta y desde la cometa / el ala
// =====================================================================================
const CAM = { mode: 0, names: ['VIENTO', 'DETRÁS', 'CERCA', 'ALTA', 'DESDE ARRIBA'], pos: V3(), look: V3(), h: 0, off: null, lookOff: null };
try { CAM.mode = +(localStorage.getItem('kite-cam2') || 0) % CAM.names.length; } catch (e) {}
function setCam(i) { CAM.mode = i; $('camBtn').textContent = 'Cámara: ' + CAM.names[i].toLowerCase(); try { localStorage.setItem('kite-cam2', i); } catch (e) {} }
function nextCam() { setCam((CAM.mode + 1) % CAM.names.length); msg('CÁMARA: ' + CAM.names[CAM.mode], 1.2); }
// la cámara va enganchada a quien sigue: se mueve lo mismo que él y solo suaviza el encuadre. Así no da tirones aunque los fotogramas lleguen a destiempo
const amort = (dt, k) => 1 - Math.exp(-dt * k), ENG = { x: 0, z: 0, t: -9 };
function engancha(x, z, P, L) {
  const dx = x - ENG.x, dz = z - ENG.z, dt = GAME.t - ENG.t, ok = dt >= 0 && dt < 0.12 && Math.hypot(dx, dz) < 60 * dt + 0.02; ENG.x = x; ENG.z = z; ENG.t = GAME.t; if (!ok) return false;
  P.x += dx; P.z += dz; if (L) { L.x += dx; L.z += dz; } return true;
}
function updateCamera(dt) {
  if (window.__TW && __TW.on.v) { __TW.cam(dt); return; }
  if (window.__KET && KET.on.v) { KET.cam(dt); return; }
  if (window.__PES && PES.on.v) { PES.cam(dt); return; } if (window.__BUC && BUC.on.v) { BUC.cam(dt); return; }
  const portrait = camera.aspect < 1, far = portrait ? 1.4 : 1;
  const fov = portrait ? 72 : 58; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  const rp = tmp.a.set(R.x, R.state === 'air' ? R.y : riderRoot.position.y, R.z), D = WIND.D;
  CAM.h += angDiff(CAM.h, R.h) * amort(dt, 2.4); if (!R.sw) { CAM.ry = CAM.ry === undefined || Math.abs(CAM.ry - rp.y) > 6 || GAME.t - CAM.rt > 0.2 ? rp.y : lerp(CAM.ry, rp.y, amort(dt, 9)); rp.y = CAM.ry; } else CAM.ry = rp.y; CAM.rt = GAME.t;
  const Hc = tmp.b.set(Math.cos(CAM.h), 0, Math.sin(CAM.h)), want = tmp.c, look = tmp.n;
  if (!GAME.running) {   // menú: vuelta lenta alrededor del rider
    const a = GAME.t * 0.06 + 2.2;
    want.set(rp.x + Math.cos(a) * 15, rp.y + 4.5, rp.z + Math.sin(a) * 15); look.copy(rp).add(V3(0, portrait ? -1.2 : 2.5, 0));
    if (GAME.mode === 'kite' && R.state !== 'walk') look.lerp(KITE.pos, 0.18); want.y = Math.max(want.y, groundH(want.x, want.z) + 1);
    camera.position.copy(want); camera.lookAt(look); CAM.off = null; return;
  }
  if (R.state === 'walk') { camWalk(dt); return; }
  const m = GAME.mode === 'sup' && CAM.mode === 0 ? 1 : CAM.mode;
  // VIENTO: con el viento a la espalda, como se ve el kite desde la playa: la cometa delante y el rider cruzando a izquierda o derecha
  if (m === 0) { want.copy(rp).addScaledVector(D, -16 * far).addScaledVector(Hc, 1).add(V3(0, 5.5 * far, 0)); look.copy(rp).addScaledVector(D, 10).add(V3(0, portrait ? 3.5 : 2.2, 0)); }
  else if (m === 1) { want.copy(rp).addScaledVector(Hc, -12 * far).addScaledVector(D, -2.5).add(V3(0, 2.8 * far, 0)); look.copy(rp).addScaledVector(Hc, 8).addScaledVector(D, 3).add(V3(0, 3.2, 0)); }
  else if (m === 2) { want.copy(rp).addScaledVector(Hc, -4.2 * far).addScaledVector(D, -0.8).add(V3(0, 1.9, 0)); look.copy(rp).addScaledVector(Hc, 5).add(V3(0, 1.3, 0)); }
  else if (m === 3) { want.copy(rp).addScaledVector(Hc, -32).add(V3(0, 26, 0)); look.copy(rp).addScaledVector(Hc, 10); }
  else {
    if (GAME.mode === 'kite') { want.copy(KITE.pos).lerp(rp, 0.12).y += 1.5; look.copy(rp).add(V3(0, 0.8, 0)); }
    else { want.copy(rp).addScaledVector(Hc, 4).addScaledVector(D, 3).add(V3(0, 6, 0)); look.copy(rp).add(V3(0, 1, 0)); }
  }
  if (GAME.mode === 'kite' && m < 3) look.lerp(KITE.pos, m === 0 ? 0.12 : m === 1 ? 0.3 : 0.22);   // que se vea también la cometa
  // surfeando la ola: la cámara se pone delante de la ola (por el lado de la playa), de lado y por encima, como en las fotos;
  // así la cresta no tapa al rider y se ve la pared de la ola detrás
  const sk = R.surf || 0;
  if (R.sw && m < 3) {   // surf: por delante y desde la playa; en el tubo, baja y mirando hacia dentro
    const q = R.sw, tk = q.tk, f = q.D * lerp(3.4, clamp(6.4 - 1.25 * (q.e || 0), 2.8, 32), tk), b = lerp(7.4, clamp(3 + 0.6 * (q.e || 0), 1.9, 5.4), tk) * (portrait ? 1.2 : 1) + (q.air ? Math.min(4.5, (R.hop || 0) * 1.1) : 0); want.set(rp.x + SPOT.lx * f + SPOT.dx * b, lerp(Math.max(1.9, rp.y * 0.7 + 1.3), rp.y + 1.0, tk), rp.z + SPOT.lz * f + SPOT.dz * b); { const g = q.D * lerp(1.6, 0.4, tk); look.set(rp.x - SPOT.dx * 0.6 - SPOT.lx * g, rp.y + 0.7, rp.z - SPOT.dz * 0.6 - SPOT.lz * g); }
  } else if (sk > 0.01 && m < 3) {
    want.lerp(V3(rp.x + 11 * SPOT.dx, rp.y + 3.6, rp.z + 11 * SPOT.dz), sk); look.lerp(V3(rp.x - 3 * SPOT.dx, rp.y + 1.3, rp.z - 3 * SPOT.dz), sk);   // siempre desde la playa: izquierda y derecha no cambian
  }
  const k = amort(dt, m === 2 ? 7 : R.sw ? (R.sw.air ? 8 : 3) : 4);
  CAM.off = (CAM.off || want.clone().sub(rp)).lerp(want.sub(rp), k);
  CAM.lookOff = (CAM.lookOff || look.clone().sub(rp)).lerp(look.sub(rp), amort(dt, 6));
  CAM.pos.copy(rp).add(CAM.off); CAM.look.copy(rp).add(CAM.lookOff);
  CAM.pos.y = Math.max(CAM.pos.y, surfaceH(CAM.pos.x, CAM.pos.z, GAME.t) + 0.6, groundH(CAM.pos.x, CAM.pos.z) + 0.8, rp.y + (R.sw ? 0.6 : 2.5 * sk));
  camera.position.copy(CAM.pos); camera.lookAt(CAM.look);
}

// =====================================================================================
//  MINIMAPA: el norte arriba (Canet), la tierra a la izquierda y el mar a la derecha
// =====================================================================================
const mapCv = $('map'), mapCtx = mapCv.getContext('2d');
const MAP = { m: 6.4, x0: -3400, z1: 640, W: 640, H: 1060 };   // metros por punto; el dibujo va de x -3400 a 3384 y de z 640 (tierra) a -3456 (mar)
const mapBg = (() => {
  const c = document.createElement('canvas'); c.width = MAP.W; c.height = MAP.H; const g = c.getContext('2d'), im = g.createImageData(c.width, c.height), d = im.data;
  const col = [[14, 74, 99], [226, 205, 160], [120, 110, 98], [178, 173, 164], [150, 140, 126], [116, 138, 88], [196, 120, 92], [40, 92, 96], [30, 104, 130]];
  for (let v = 0; v < c.height; v++) for (let u = 0; u < c.width; u++) {
    const x = MAP.x0 + (v + 0.5) * MAP.m, z = MAP.z1 - (u + 0.5) * MAP.m, h = groundH(x, z), q = groundC(x, z), k = (v * c.width + u) * 4; let p = col[q];
    if (q === G_.SEA && h > -2.9) p = [34, 124, 140];
    d[k] = p[0]; d[k + 1] = p[1]; d[k + 2] = p[2]; d[k + 3] = 255;
  }
  g.putImageData(im, 0, 0); g.fillStyle = '#e9e2d0';
  for (const s2 of PIER.bents) g.fillRect((MAP.z1 - PIER.z - PIER.az * s2) / MAP.m, (PIER.x + PIER.ax * s2 - MAP.x0) / MAP.m, 1.5, 1.5);
  g.strokeStyle = '#e9e2d0'; for (const [w, a, b] of [[3, PIER.h0, PIER.h1], [1, PIER.h1, PIER.h1 + 106], ...PIER.decks.map(d => [1.6, ...d])]) { g.lineWidth = w; g.beginPath(); for (const s2 of [a, b]) { const o = a === PIER.h1 ? 7.6 : 0; g.lineTo((MAP.z1 - PIER.z - PIER.az * s2 - PIER.ax * o) / MAP.m, (PIER.x + PIER.ax * s2 - PIER.az * o - MAP.x0) / MAP.m); }; g.stroke(); }
  return c;
})();
const mp = (x, z) => [mapCv.width * 0.5 + (R.z - z) / MAP.m + MAP.ox, mapCv.height * 0.5 + (x - R.x) / MAP.m];
function drawMap() {
  const g = mapCtx, W = mapCv.width;
  // cerca de la costa el mapa se corre para que se vea más tierra; mar adentro, el rider en el centro
  MAP.ox = 0; const z0 = (MAP.z1 - R.z) / MAP.m - W / 2; if (z0 < 0) MAP.ox = z0;
  g.fillStyle = '#0e4a63'; g.fillRect(0, 0, W, mapCv.height); g.drawImage(mapBg, Math.round(-z0 + MAP.ox), Math.round(-((R.x - MAP.x0) / MAP.m - mapCv.height / 2)));
  let [u, v] = mp(R.x, R.z); u = clamp(u, 6, W - 6); v = clamp(v, 6, mapCv.height - 6);
  // el rumbo en el mapa: u = -z, v = +x
  const hu = -Math.sin(R.h), hv = Math.cos(R.h);
  g.save(); g.translate(u, v); g.rotate(Math.atan2(hv, hu));
  g.fillStyle = '#c6f432'; g.strokeStyle = '#0d1620'; g.lineWidth = 2; g.beginPath(); g.moveTo(11, 0); g.lineTo(-7, 6); g.lineTo(-4, 0); g.lineTo(-7, -6); g.closePath(); g.fill(); g.stroke(); g.restore();
  g.fillStyle = '#fff'; g.font = 'bold 15px Arial'; g.fillText('N', 6, 18);
  for (const C of CARS) if (C.tra && C.onT) { const [a, b] = mp(C.x, C.z); if (a > 0 && a < W && b > 0 && b < mapCv.height) { g.fillStyle = '#cfd8dc'; g.fillRect(a - 2, b - 2, 4, 4); } } else { const [a, b] = mp(C.x, C.z); if (a > 0 && a < W && b > 0 && b < mapCv.height) { g.fillStyle = C.pol || C.ctl ? '#2563ff' : C.K.ski ? '#ffd100' : C.K.quad ? '#d01c20' : '#e2582a'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); if (C !== JEEP) g.rect(a - 4, b - 4, 8, 8); else g.rect(a - 7, b - 5, 14, 10); g.fill(); g.stroke(); } }   // el jeep
  if (R.state === 'walk' && WK.gear && !CAR.load) { const [a, b] = mp(WK.gear.x, WK.gear.z); g.fillStyle = '#ffc56b'; g.strokeStyle = '#0d1620'; g.lineWidth = 2; g.beginPath(); g.rect(clamp(a, 6, W - 6) - 5, clamp(b, 6, mapCv.height - 6) - 5, 10, 10); g.fill(); g.stroke(); }   // tu material
  // los demás de la sala: puntos naranjas con la inicial
  for (const id in NET.peers) {
    const P = NET.peers[id]; if (!P.st || !P.st.p || performance.now() - P.seen > 6000) continue;
    let [pu, pv] = mp(P.st.x, P.st.z); pu = clamp(pu, 5, W - 5); pv = clamp(pv, 5, mapCv.height - 5);
    g.fillStyle = '#ff9a3c'; g.strokeStyle = '#0d1620'; g.lineWidth = 2; g.beginPath(); g.arc(pu, pv, 5, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.font = '700 10px system-ui'; g.fillText((P.st.n || '?')[0].toUpperCase(), pu + 7, pv + 4);
  }
  for (const L of LADS) { const [a, b] = mp(...pw(L.u, L.e + 3)); if (a > 0 && a < W && b > 0 && b < mapCv.height) { g.fillStyle = '#f2c21a'; g.strokeStyle = '#0d1620'; g.lineWidth = 1.5; g.beginPath(); g.arc(a, b, 4, 0, TAU); g.fill(); g.stroke(); } }   // las escaleras del Pantalán
  if (window.__GEN) __GEN.draw(g, mp, W, mapCv.height, 2.6);
  if (window.__KET && !KET.on.v) KET.draw(g, mp, 7); if (window.__PES && !PES.on.v) PES.draw(g, mp, 6); if (window.__BUC) BUC.draw(g, mp, 6);
  vicDots(g, mp, W, mapCv.height, 7); polDots(g, mp, W, mapCv.height);
  // flecha del viento (hacia dónde sopla)
  const wu = -WIND.D.z, wv = WIND.D.x;
  g.save(); g.translate(W - 26, 26); g.rotate(Math.atan2(wv, wu));
  g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(-14, 0); g.lineTo(12, 0); g.moveTo(5, -6); g.lineTo(12, 0); g.lineTo(5, 6); g.stroke(); g.restore();
}

// =====================================================================================
//  SONIDO (sintetizado): viento, agua bajo la tabla, golpes y salpicaduras
// =====================================================================================
const SFX = { ctx: null, on: true };
try { SFX.on = localStorage.getItem('kite-sound') !== 'off'; } catch (e) {}
function sfxInit() {
  if (SFX.ctx || !window.AudioContext) return;
  const ctx = SFX.ctx = new AudioContext(), n = ctx.sampleRate * 7, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  SFX.buf = buf; SFX.master = ctx.createGain(); SFX.master.connect(ctx.destination);
  const loop = (type, f, q) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; const hp = [0, 1].map(() => { const h = ctx.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 480; return h; }); s.connect(fl).connect(hp[0]).connect(hp[1]).connect(g).connect(SFX.master); s.start(); return { g, fl }; };   // sin graves: que no zumbe
  SFX.wind = loop('bandpass', 900, 0.5); SFX.water = loop('bandpass', 1500, 0.8);
}
function sfxUpdate() {
  if (!SFX.ctx) return;
  SFX.master.gain.value = SFX.on && GAME.running && !GAME.paused && !document.hidden ? 0.6 * (MIC.duck || 1) : 0;   // en el menú, solo la música
  const tt = SFX.ctx.currentTime;
  // parado no zumba: se oye el mar que va y viene; el viento, solo al coger velocidad
  const go = clamp((R.state === 'ride' ? R.v : 0) / 14, 0, 1), sea = Math.max(0, Math.sin(tt * 0.62) * 0.6 + Math.sin(tt * 0.37 + 1) * 0.4) ** 1.6;
  SFX.wind.g.gain.setTargetAtTime(0.022 * sea * (R.state === 'ride' ? 0 : 1) + 0.07 * go * go, tt, 0.4); SFX.wind.fl.frequency.setTargetAtTime(700 + 900 * sea + 500 * go, tt, 0.4);
  const on = R.state === 'ride' ? (R.foilOn ? 0.25 : 1) : 0;
  SFX.water.g.gain.setTargetAtTime(on * clamp(R.v / 12, 0, 1) * 0.16 + (R.sw ? 0.1 + 0.28 * R.sw.tk : 0), tt, 0.15); SFX.water.fl.frequency.setTargetAtTime(900 + R.v * 80, tt, 0.2);
}
function sfxBurst(dur, f0, f1, gain) {
  if (!SFX.ctx || !SFX.on) return;
  const ctx = SFX.ctx, s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
  s.buffer = SFX.buf; fl.type = 'lowpass'; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(fl).connect(g).connect(SFX.master); s.start(t); s.stop(t + dur);
}
function sfxSkid(dur, gain) {   // goma contra el asfalto
  if (!SFX.ctx || !SFX.on) return; const c = SFX.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = SFX.buf; f.type = 'bandpass'; f.frequency.value = 950 + Math.random() * 180; f.Q.value = 9; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain * 3, t + 0.05); g.gain.linearRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(SFX.master); s.start(t, Math.random() * 5); s.stop(t + dur);
}
function sfxThump(f, gain, dur) {
  if (!SFX.ctx || !SFX.on) return;
  const ctx = SFX.ctx, o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.5, t + dur); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(SFX.master); o.start(t); o.stop(t + dur);
}
function sfxSplash(k) { sfxBurst(0.5 + 0.4 * k, 2600, 300, 0.2 + 0.25 * Math.min(k, 1.5)); sfxThump(70, 0.2 * k, 0.25); }
$el('bSnd').onclick = () => { SFX.on = !SFX.on; $('bSnd').textContent = SFX.on ? '🔊' : '🔇'; try { localStorage.setItem('kite-sound', SFX.on ? 'on' : 'off'); } catch (e) {} sfxInit(); };
$('bSnd').textContent = SFX.on ? '🔊' : '🔇';

// =====================================================================================
//  MENÚ
// =====================================================================================
function applyWind(id, kn) { WCH.off = true; const p = WINDS.find(x => x[0] === id); if (p) [WIND.id, WIND.name, WIND.dir] = p; if (kn) WIND.kn = kn; WIND.lay = id; }   // viento fijo: solo para las pruebas
const windLine = () => { const el = $('windNow'), h = `🌬️ Viento ahora: <b>${WIND.name} · ${WIND.kn.toFixed(0)} nudos</b><br>Olas de ${Math.max(0, ...SPOTS.flatMap(P => waveSet(P, Math.floor(Date.now() / 1000 / WAVES.cyc)).map(v => v.amp))).toFixed(1).replace('.', ',')} m en el náutico y el Pantalán<br>Cambia todo solo y es lo mismo para todos`; if (windLine.h !== h) el.innerHTML = windLine.h = h; }; setInterval(() => { if (!GAME.running) windLine(); }, 1000);
document.querySelectorAll('#modes .opt').forEach(b => b.onclick = () => setMode(b.dataset.m));
function showPanel(id) { for (const p of ['pMain', 'pControls', 'pGear', 'pStats']) if ($(p)) $(p).hidden = p !== id; }
// material: diseñador del ala (como el de las caras del wake), con una vista de cada diseño
for (const [id, d] of Object.entries(WING_DESIGNS)) {
  const b = document.createElement('button'); b.className = 'opt card' + (id === WING.design ? ' sel' : ''); b.dataset.w = id;
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 150; cv.className = 'wingPrev';
  const tx = document.createElement('canvas'); tx.width = 512; tx.height = 256; drawWing(tx.getContext('2d'), 512, 256, d);
  const c = cv.getContext('2d'), L = 10, Rr = 310, top = 10, bot = 140;
  c.beginPath(); c.moveTo(L, 70); c.quadraticCurveTo(160, -40, Rr, 70); c.lineTo(Rr, 92); c.lineTo(160, bot); c.lineTo(L, 92); c.closePath();
  c.save(); c.clip(); c.drawImage(tx, L, top, Rr - L, bot - top); c.restore();
  c.lineWidth = 7; c.strokeStyle = '#' + d.le.toString(16).padStart(6, '0'); c.beginPath(); c.moveTo(L, 70); c.quadraticCurveTo(160, -40, Rr, 70); c.stroke();
  c.strokeStyle = '#' + d.mid.toString(16).padStart(6, '0'); c.beginPath(); c.moveTo(140, 16); c.lineTo(180, 16); c.stroke();
  b.appendChild(cv); b.insertAdjacentHTML('beforeend', `<b>${d.name}</b><em>${d.sub}</em>`); $('wings').appendChild(b);
  b.onclick = () => { WING.setDesign(id); document.querySelectorAll('#wings .opt').forEach(x => x.classList.toggle('sel', x === b)); gearSum(); };
}
// las tablas: una tarjeta por diseño con su color
function setBoard(kind, id) {
  if (kind === 'k') { GEAR.kb = id; boardGroup.remove(kiteBoard); kiteBoard = makeKiteBoard(id); boardGroup.add(kiteBoard); }
  else { GEAR.fb = id; boardGroup.remove(wingBoard); wingBoard = makeFoilBoard(1.4, 0.6, 0.1, id); boardGroup.add(wingBoard); }
  kiteBoard.visible = GAME.mode === 'kite'; wingBoard.visible = GAME.mode === 'wing'; if (WK.none) nude();
  try { localStorage.setItem('kite-gear', JSON.stringify(GEAR)); } catch (e) {}
  document.querySelectorAll('#kboards .opt').forEach(x => x.classList.toggle('sel', x.dataset.b === GEAR.kb));
  document.querySelectorAll('#fboards .opt').forEach(x => x.classList.toggle('sel', x.dataset.b === GEAR.fb));
  gearSum();
}
for (const [box, kind, list] of [['kboards', 'k', KITE_BOARDS], ['fboards', 'f', FOIL_BOARDS]]) {
  for (const [id, d] of Object.entries(list)) {
    const b = document.createElement('button'); b.className = 'opt card' + (id === (kind === 'k' ? GEAR.kb : GEAR.fb) ? ' sel' : ''); b.dataset.b = id;
    b.innerHTML = `<span class="swatch" style="background:${d.sw}"></span><b>${d.name}</b><em>${d.sub}</em>`;
    b.onclick = () => setBoard(kind, id); $(box).appendChild(b);
  }
}
// en el menú principal: con quién y con qué material sales
function gearSum() {
  if (!$('riderName')) return;
  $('avatar').style.backgroundImage = `url(rider-${RIDER_NAME}.jpg?v=3)`;
  $('riderName').textContent = RNAMES[RIDER_NAME];
  $('riderSub').textContent = 'El material te espera en la arena'; VID.menu(); return; GAME.mode === 'kite' ? 'Tabla ' + KITE_BOARDS[GEAR.kb].name.toLowerCase() + ' · cometa Levante'
    : 'Foil ' + FOIL_BOARDS[GEAR.fb].name.toLowerCase() + ' · ala ' + WING_DESIGNS[WING.design].name.toLowerCase();
}
$el('toGear').onclick = () => showPanel('pGear'); $el('gearOk').onclick = () => showPanel('pMain');
$el('toControls').onclick = () => showPanel('pControls'); $el('controlsOk').onclick = () => showPanel('pMain');
$el('camBtn').onclick = () => setCam((CAM.mode + 1) % CAM.names.length);
function togglePause() { if (!GAME.running || GAME.menu) return; GAME.paused = !GAME.paused; msg(GAME.paused ? 'PAUSA' : ''); sfxUpdate(); }
$el('bPause').onclick = togglePause; $el('bCam').onclick = nextCam;
// mar adentro: te lleva al punto del mapa más lejos de la costa, navegando al través
function toOpenSea() {
  if (!GAME.running) return;
  walkOff(); const phi = Math.atan2(WIND.F.z, WIND.F.x);
  R.x = 400; R.z = -2350; R.y = 0; R.vy = 0; R.air = null; R.state = 'ride'; R.v = 6; R.charge = 0; R.gybe = 0; R.foil = 0; R.foilOn = false;
  R.h = phi + R.s * 100 * DEG; R.yr = 0; R.turn = 0; trick.rotation.set(0, 0, 0);
  trail.pts.length = 0; CAM.off = CAM.lookOff = null; CAM.h = R.h; snapKite(); KITE.prev = null;
  say('MAR ADENTRO<small>a 2,4 km de la playa</small>', 'info', 1.8);
}
$el('bSea').onclick = toOpenSea;
// ---- A LAS OLAS: te pone en el pico más cercano, justo delante de la ola que viene (o donde nacen, si hay calma)
function toWaves(quiet) {
  walkOff();
  updateWaves();
  const w = WAVES.list.filter(v => v.t > 2 && v.t < SPOT.life - 14).sort((a, b) => a.t - b.t)[0];   // una ola ya formada
  const phi = Math.atan2(WIND.F.z, WIND.F.x);
  { const al = Math.max(0, w ? w.pp : 0) + 10, L = SPOT.l0 + SPOT.sd * al, S = w ? w.s + 0.75 * swShape(w.amp, w.pp, SPOT.w, al).wf : SPOT.s0 + SPOT.c * SURF_TB + 6; R.x = SPOT.dx * S + SPOT.lx * L; R.z = SPOT.dz * S + SPOT.lz * L; R.sw = null; R.wipe = R.noW = 0; }   // ya en su cara: la coges al momento
  R.leave = 0; R.y = 0; R.vy = 0; R.air = null; R.state = 'ride'; R.v = 8; R.charge = 0; R.gybe = 0;
  if (GAME.mode === 'wing') { R.foilOn = true; R.foil = 1; }   // ya volando: así la coges a la primera
  { const to = q => Math.cos(phi + q * 100 * DEG - SPOT.rot - Math.PI / 2); if (to(-R.s) > to(R.s)) R.s = -R.s; }   // de los dos rumbos, el que va hacia la playa
  R.h = phi + R.s * 100 * DEG; R.yr = 0; R.turn = 0; trick.rotation.set(0, 0, 0); if (GAME.mode === 'sup') { R.h = Math.PI / 2 + SPOT.rot; R.v = 3; }
  trail.pts.length = 0; CAM.off = CAM.lookOff = null; CAM.h = R.h; snapKite(); KITE.prev = null;
  if (quiet) return;
  if (w) say('¡A LAS OLAS!<small>círculo derecho: ◀ SURF ▶</small>', 'info', 2);
  else { const now = Date.now() / 1000, c = Math.floor(now / WAVES.cyc), v = [0, 1, 2, 3, 4].flatMap(k => waveSet(SPOT, c + k)).find(q => q.at > now); say('OLAS DE ' + SPOT.n + (v ? '<small>la próxima llega en ' + Math.ceil(v.at - now) + ' s</small>' : ''), 'info', 2.2); }
}
$el('bWaves').onclick = () => { if (GAME.running) toWaves(false); };
addEventListener('keydown', e => { if (e.code === 'KeyO' && GAME.running) toWaves(false); });
$el('bBeach').onclick = () => toBeach(); $el('bJeep').onclick = toJeep;
// el menú es una pausa: la partida se queda donde estaba y con «Continuar» sigues desde ahí
$el('bMenu').onclick = () => { try { recSave(); } catch (e) {} GAME.menu = GAME.paused = true; VID.abre(); $('hud').hidden = true; $('menu').hidden = false; document.body.classList.add('enmenu'); showPanel('pMain'); msg(''); goTxt(); sfxUpdate(); };
function goTxt() { const s = GAME.menu && !VID.nuevo(); $('go').textContent = s ? 'Continuar' : 'A la playa'; $('otra').hidden = !s; }
function sigue() { GAME.menu = GAME.paused = false; $('menu').hidden = true; $('hud').hidden = false; document.body.classList.remove('enmenu'); touches.clear(); IN.kb = {}; clock.getDelta(); if (SFX.ctx && SFX.ctx.state === 'suspended') SFX.ctx.resume(); sfxUpdate(); PANT.entra(); }
$el('otra').onclick = () => { deNuevo(); $('go').onclick(); };
function deNuevo() { GAME.menu = GAME.paused = GAME.running = false; document.body.classList.remove('enmenu'); beginShore(); goTxt(); }
addEventListener('keydown', e => { if (!GAME.menu) return; if (e.code === 'Escape' && !VID.nuevo()) sigue(); if (!/INPUT|TEXTAREA/.test(e.target.tagName || '')) e.stopImmediatePropagation(); }, true);
$el('go').onclick = () => {
  if (!$('nick').value.trim()) {   // sin nombre no se entra: lo ven los demás encima de tu personaje
    const r = $('nick').closest('.nickrow'); r.classList.remove('falta'); void r.offsetWidth; r.classList.add('falta'); $('nick').placeholder = 'Pon tu nombre para entrar'; $('nick').focus(); return;
  }
  if (GAME.menu) { if (!VID.nuevo()) { sigue(); return; } deNuevo(); }
  sfxInit(); if (SFX.ctx && SFX.ctx.state === 'suspended') SFX.ctx.resume();
  $('menu').hidden = true; $('hud').hidden = false; GAME.running = true; GAME.paused = false;
  try { roomJoinOrCreate(); } catch (e) {}
  beginShore(); R.score = 0; CAM.off = null; CAM.h = R.h; setCam(CAM.mode); stickWords(); snapKite();
  REC.lastScore = 0; REC.counted = false; REC.bestTrick = ''; REC.bestTrickPts = 0; REC.saveT = 10;
  say('COGE TU MATERIAL<small>kite · wing foil · pádel surf · jeep · quad</small>', 'clean', 3); VID.sale(); msg('VIENTO ' + WIND.name.toUpperCase() + ' ' + WIND.kn.toFixed(0) + ' KN', 2.2);
  PANT.entra(); if (PANT.ios && !PANT.app() && !PANT.puede && !PANT.visto()) PANT.guia(true);
};
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); sprayMat.uniforms.uScale.value = innerHeight * 0.5; });

// ---- los riders: tres con neopreno, ocho bañistas y cinco socorristas, todos inventados (se elige en el menú). Los bañistas se montan la primera vez que alguien los lleva. Sin
VLOOK.forEach((v, i) => { let h = null; Object.defineProperty(RIDERS, v.id, { get: () => h ||= BANISTA && RIDERS.kai ? banBuild(i) : null }); });
for (const k in RSOCOS) { let h = null; Object.defineProperty(RIDERS, k, { get: () => h ||= RIDERS.kai ? psViste(RSOCOS[k][1]) : null }); }
for (const k in RPOLIS) { let h = null; Object.defineProperty(RIDERS, k, { get: () => h ||= RIDERS.kai ? poliViste(RPOLIS[k][1]) : null }); }
// fotos ni nombres de personas reales
function setRider(n) {
  RIDER_NAME = n; try { localStorage.setItem('kite-rider', n); } catch (e) {}
  document.querySelectorAll('#riders .opt').forEach(b => b.classList.toggle('sel', b.dataset.r === n));
  const h = RIDERS[n]; if (!h) return;
  if (HUMAN && HUMAN !== h) body.remove(HUMAN.root);
  HUMAN = h; body.add(h.root);
  $('modeLbl').textContent = (WK.none ? 'EN LA PLAYA' : MODES[GAME.mode].name) + ' · ' + RNAMES[n].toUpperCase(); if (!WK.none && surfB()) $('modeLbl').textContent = 'SURF · ' + RNAMES[n].toUpperCase();
  gearSum();
}
document.querySelectorAll('#riders .opt').forEach(b => b.onclick = () => setRider(b.dataset.r));
setRider(RIDER_NAME);
// la cara, en alta definición: ocupa muy poco en la textura del cuerpo, así que lleva la suya encima (cara-<id>.jpg)
function faceSkin(sc, id) {
  const kc = { value: 0 }, x = new T.TextureLoader().load('cara-' + id + '.jpg?v=1', () => { kc.value = 1; }); x.colorSpace = T.SRGBColorSpace; x.anisotropy = 8;
  sc.traverse(o => { if (!o.isMesh || o.material.name !== 'piel') return; const m = o.material = o.material.clone(); m.name = 'piel'; m.roughness = 0.62;
    m.onBeforeCompile = s => { s.uniforms.tCara = { value: x }; s.uniforms.kCara = kc; s.fragmentShader = 'uniform sampler2D tCara; uniform float kCara;\n' + s.fragmentShader.replace('#include <map_fragment>', `vec3 dc0 = diffuseColor.rgb;
      #include <map_fragment>
      { vec2 f = vec2(1.0 - (vMapUv.y * 700.0 - 262.0) / 200.0, (vMapUv.x * 700.0 - 480.0) / 220.0), e = smoothstep(vec2(0.0), vec2(0.05), f) * smoothstep(vec2(0.0), vec2(0.05), 1.0 - f); vec3 c = texture2D(tCara, vec2(f.x, 1.0 - f.y)).rgb; diffuseColor.rgb = mix(diffuseColor.rgb, dc0 * c, e.x * e.y * kCara); }`); };
    m.customProgramCacheKey = () => 'cara'; });
}
async function loadModels() {
  const [gj, gd] = await Promise.all([loadGLB('rider1.glb?v=1', 2.8e6), loadGLB('rider2.glb?v=1', 3.5e6), BAN_P]);
  const hj = gj && setupHuman(gj), hd = gd && setupHuman(gd);
  if (hj) { faceSkin(hj.sc, 'kai'); hj.sc.traverse(o => { if (o.isMesh && /^(dilatacion|ceja_|cartilago)/.test(o.name)) o.visible = false; }); }
  if (hj) hj.sc0 = T.SkeletonUtils.clone(hj.sc);   // una copia sin posturas, para vestir a los demás
  if (hj) ponPelo(hj, { c: [0.045, 0.026, 0.015], top: 2.8, lad: 0.9, atras: 0.7 });
  if (hj) RIDERS.kai = hj; if (hd) RIDERS.leo = hd;
  if (hd) {   // el tercero: el mismo cuerpo que el segundo, sin casco, más moreno y con otro neopreno
    const hn = setupHuman({ scene: T.SkeletonUtils.clone(hd.sc) }); if (hn) { hn.sc.traverse(o => { if (!o.isMesh) return; const n = o.material.name; if (n === 'casco') o.visible = false; else if (n === 'piel') { o.material = o.material.clone(); const x = new T.TextureLoader().load('rider3.jpg?v=1'); x.colorSpace = T.SRGBColorSpace; x.flipY = false; o.material.map = x; } else if (n === 'neopreno') o.material = MAT(0xc8412b, 0.6, 0); }); RIDERS.nico = hn; }
    faceSkin(hd.sc, 'leo'); hd.sc0 = T.SkeletonUtils.clone(hd.sc); if (hn) { faceSkin(hn.sc, 'nico'); ponPelo(hn, { c: [0.022, 0.016, 0.012], top: 0.9, lad: 0.4 }); }
  }
  if (!RIDERS[RIDER_NAME]) RIDER_NAME = hj ? 'kai' : 'leo';
  setRider(RIDER_NAME);
  $('go').disabled = !(hj || hd);
  $('loadLine').textContent = hj && hd ? '✅ Personajes listos' : hj || hd ? '⚠️ No han cargado todos los personajes' : '⚠️ No se han podido cargar los riders: recarga la página';
}

// =====================================================================================
//  ONLINE: una sala para todos los que navegan (mundo libre). Cada uno manda su posición, su postura,
//  su cometa o su ala; los demás se ven con su personaje, su material y su nombre encima.
//  (Firebase: el mismo proyecto que los otros juegos, con su propia sala «kite-wing-tatanka»)
// =====================================================================================
const FIREBASE_CONFIG = { apiKey: 'AIzaSyBYEgJnEQxYbgT97giPRuTaRNd5d9vF8tg', authDomain: 'surf-sagunto.firebaseapp.com', databaseURL: 'https://surf-sagunto-default-rtdb.europe-west1.firebasedatabase.app', projectId: 'surf-sagunto', storageBucket: 'surf-sagunto.firebasestorage.app', messagingSenderId: '669179228796', appId: '1:669179228796:web:1e39377632d94fa1c50ff9' };
const NET = { db: null, me: null, id: 'k' + Math.random().toString(36).slice(2, 10), peers: {}, connected: false, sendT: 0 };
try { $('nick').value = localStorage.getItem('kite-nick') || ''; } catch (e) {}
$el('nick').addEventListener('input', () => { try { localStorage.setItem('kite-nick', $('nick').value.trim()); } catch (e) {} });
const myName = () => ($('nick').value.trim() || 'Rider').slice(0, 16);
function loadScript(src) { return new Promise((res, rej) => { const e = document.createElement('script'); e.src = src; e.onload = res; e.onerror = rej; document.head.appendChild(e); }); }
(async function netStart() {
  const mp = $('mpMenu');
  try {
    if (!window.firebase) { await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js'); await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js'); }
    firebase.initializeApp(FIREBASE_CONFIG); NET.db = firebase.database();
    NET.base = NET.db.ref('salas/kite-wing-tatanka'); NET.me = NET.base.child('players/' + NET.id);
    NET.db.ref('.info/connected').on('value', v => { NET.connected = !!v.val(); if (NET.connected) { NET.me.onDisconnect().remove(); NET.sendT = 0; NTX.S.full = true; } netMenu(); });
    const pl = NET.base.child('players');
    // la hora buena es la de la sala: si el reloj del móvil iba adelantado, se perdían las notas de voz
    NET.db.ref('.info/serverTimeOffset').on('value', v => { MIC.off = +v.val() || 0; }); let oye = false; NET.db.ref('.info/connected').on('value', v => { if (!v.val() || oye) return; oye = true; setTimeout(() => NET.base.child('msgs').orderByChild('at').startAt(Date.now() + MIC.off - 8000).on('child_added', q => onVoice(q.val(), q.key)), 400); });
    recLoad();
    pl.on('child_added', v => peerData(v.key, v.val())); pl.on('child_changed', v => peerData(v.key, v.val())); pl.on('child_removed', v => peerGone(v.key));
    addEventListener('pagehide', () => { NTX.S.full = true; try { NET.me.remove(); } catch (e) {} });
    mp.textContent = '🌊 Conectando a la sala…';
  } catch (e) { mp.textContent = '🌊 Sin conexión: navegas solo'; }
})();
function peerData(id, v) {
  if (id === NET.id || !v || !v.st) return;
  const isNew = !NET.peers[id];
  const P = NET.peers[id] || (NET.peers[id] = { id, vis: null, first: true, pos: V3(), vel: V3(), q: new T.Quaternion(), ko: V3(), kq: new T.Quaternion(), wl: V3(), wq: new T.Quaternion() });
  P.st = v.st; P.ch = v.ch; P.seen = performance.now();
  if (isNew || performance.now() - (NET.menuT || 0) > 1000) { NET.menuT = performance.now(); netMenu(); }
}
// LA SALA: el que lleva más rato navegando es el dueño; su viento y sus olas valen para todos.
// (cada uno manda en sus datos «rc»: viento, fuerza, olas y la hora a la que salió a navegar)
function roomHost() {
  let best = null;
  for (const P of Object.values(NET.peers)) {
    if (!P.st || !P.st.p || !P.st.rc || !P.st.rc.w || performance.now() - P.seen > 8000) continue;
    if (!best || P.st.rc.t < best.st.rc.t) best = P;
  }
  if (best && GAME.running && NET.myStart && NET.myStart < best.st.rc.t) return null;   // el dueño soy yo
  return best;
}
function roomOpen() { return !!roomHost(); }
NET.lastIn = Date.now();
for (const e of ['pointerdown', 'pointermove', 'keydown']) addEventListener(e, () => { NET.lastIn = Date.now(); }, { passive: true });
function roomCfg() {   // el viento y las olas son los mismos para todos: ya no hay nada que elegir
  const H = roomHost(), h = H ? `🏠 Ya hay gente en la playa: <b>${esc(H.st.n || 'otro rider')}</b>. Sales con ellos` : ''; if (roomCfg.h !== h) { $el('roomLine').innerHTML = roomCfg.h = h; $el('roomLine').hidden = !h; }
}
function roomJoinOrCreate() { NET.myStart = Date.now(); }
setInterval(() => { try { roomCfg(); } catch (e) {} }, 1500);
function peerGone(id) { const P = NET.peers[id]; if (!P) return; dropPeerVis(P); delete NET.peers[id]; netMenu(); }
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function netMenu() {
  const ps = Object.values(NET.peers).filter(P => P.st);
  const names = ps.map(P => esc(P.st.n || 'Rider') + (P.st.p ? '' : ' (en el menú)'));
  if (NET.connected) $('mpMenu').innerHTML = ps.length ? `🌊 Sala online · ${ps.length + 1} conectados: tú, ${names.join(', ')}` : '🌊 Sala online · de momento solo tú: pasa el enlace a tus amigos y entrad a la vez';
  let box = $('mpList');
  if (!box) { box = document.createElement('div'); box.id = 'mpList'; box.style.cssText = 'position:absolute;right:max(14px,env(safe-area-inset-right));top:168px;text-align:right;font:700 12px/1.45 system-ui,sans-serif;letter-spacing:.04em;text-shadow:0 1px 4px rgba(0,0,0,.7);pointer-events:none'; $('hud').appendChild(box); }
  box.innerHTML = ps.filter(P => P.st.p).map(P => `${esc(P.st.n || 'Rider')} · ${(P.st.sc || 0).toLocaleString('es-ES')}`).join('<br>');
}
const nt = { p: V3(), q: new T.Quaternion(), v: V3() };
function netSend(dt) {
  if (!NET.connected || !NET.me) return;
  if (GAME.running) recTick(dt);
  NET.sendT -= dt; if (NET.sendT > 0) return; NET.sendT = 0.12;
  const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
  inner.getWorldPosition(nt.p); inner.getWorldQuaternion(nt.q);
  const now = performance.now(), el = (now - (NET.lt || 0)) / 1000;
  if (NET.lp && el > 0.03 && el < 1) nt.v.subVectors(nt.p, NET.lp).divideScalar(el); else nt.v.set(0, 0, 0);
  NET.lp = (NET.lp || V3()).copy(nt.p); NET.lt = now;
  const st = {
    n: myName(), m: GAME.mode, kb: GEAR.kb, fb: GEAR.fb, sb: GEAR.sb, w: WING.design, no: WK.none ? 1 : 0, pd: r2((R.pad || 0) % (TAU * 100)), pk: r2(R.padK || 0), ps: R.padS || 1, p: GAME.running ? 1 : 0, sc: R.score,
    x: r2(nt.p.x), y: r2(nt.p.y), z: r2(nt.p.z), vx: r2(nt.v.x), vy: r2(nt.v.y), vz: r2(nt.v.z), q: [r3(nt.q.x), r3(nt.q.y), r3(nt.q.z), r3(nt.q.w)],
    t: Math.round(Date.now() / 500), rc: Date.now() - NET.lastIn > 90000 ? null : { w: WIND.id, kn: Math.round(WIND.kn), o: WAVES.on ? 1 : 0, t: NET.myStart || Date.now() },   // si lleva minuto y medio sin tocar nada, deja de mandar en la sala
      // cambia siempre: así los demás saben que sigues ahí aunque estés quieto
    yw: r2(R.yaw), sf: r2(R.surf || 0), tk: R.sw ? r2(R.sw.tk) : 0, ai: R.sw && R.sw.air ? 1 + r2(R.sw.air.g) : 0, pw: r2(R.power), v: r2(R.v), c: r2(R.charge), s: R.state === 'air' ? 1 : R.state === 'fallen' ? 2 : R.state === 'walk' ? 3 : 0,
  };
  if (R.state === 'walk') {   // a pie: el paso, lo que lleva en las manos y dónde está la tabla
    const w3 = o => { const p = o.getWorldPosition(V3()), q = o.getWorldQuaternion(new T.Quaternion()); return [r2(p.x), r2(p.y), r2(p.z), r3(q.x), r3(q.y), r3(q.z), r3(q.w)]; };
    if (window.__SH && (CAR.used || inCar()) && !CAR.who) { const q = CAR.q; st.j = [r2(CAR.x), r2(CAR.y), r2(CAR.z), r3(q.x), r3(q.y), r3(q.z), r3(q.w), r2(CAR.st), r2(CAR.v), CAR.load ? 1 : 0, r2(WK.ph === 'drive' || PL.on && PL.moto && PL.s === 'moor' ? 1 : inCar() && WK.ph !== 'geton' ? CAR.seat : 0), CARS.indexOf(CAR), r2(CAR.K.ski ? CAR.fold : 1), ...SH.j()]; }
    if (window.__SH) SH.manda(st);
    if (window.__TW) { const q = __TW.net(), b = __TW.base(); if (q) st.tw = q; if (b) st.tb = b; }
    if (window.__PES) { const q = PES.net(); if (q) { st.pe = q; if (q[0]) st.hid = 1; } } if (window.__BUC) { const q = BUC.net(); if (q) { st.bu = q; st.hid = 1; } }
    if (window.__KET) { const q = KET.net(); if (q) { st.vl = q; if (q[0] || q[7]) st.hid = 1; } }
    if (WK.ph === 'sled' && WK.sled) st.sl = WK.sled; { const q = pierNet(); if (q) st.sw = q; else if (NAD.on()) st.sw = [1, 0]; } { const q = KAY.net(); if (q) st.kj = q; } { const q = polNet(); if (q) st.pc = q; } { const q = CTL.net(); if (q) st.ct = q; } { const q = VUELCO.net(); if (q) st.vq = q; }
    if (VIC.on) st.vi = vicData();
    st.wk = [r2(WK.sp), r2(WK.gait % (2 * TAU)), r2(WK.cr), r2(WK.carry), r2(WK.right), r2(WK.mix), r2(WK.kg), r2(WK.pu || 0), r2(WK.sl || 0), r2(WK.gp || 0), WK.ph === 'arrest' && WK.t > 0.9 ? 1 : 0, WK.pz || 0]; st.vd = VID.vista(); if (VID.kind() && WK.ph === 'free') st.ob = VID.kind(); { const q = TR.net(); if (q) st.tv = q; } st.b = w3(boardGroup); if (GAME.mode !== 'kite') st.g = w3(handObj());
  }
  if (GAME.mode === 'kite') { const k = KITE.pos, q = KITE.g.quaternion; st.k = [r2(k.x), r2(k.y), r2(k.z)]; st.kq = [r3(q.x), r3(q.y), r3(q.z), r3(q.w)]; }
  else { const p = handObj().position, q = handObj().quaternion; st.wl = [r3(p.x), r3(p.y), r3(p.z)]; st.wq = [r3(q.x), r3(q.y), r3(q.z), r3(q.w)]; }
  NTX.manda(st, now);
}
// ---- a la sala solo va lo que ha cambiado desde lo último que se mandó. Los demás siguen teniendo la ficha entera (la junta Firebase), así que para ellos no cambia nada.
// Cerca de alguien, al ritmo de siempre; lejos de todos, menos veces: entre mensaje y mensaje cada uno sigue por donde iba. Una acción sale siempre al momento
const NTX = (() => {
  const MOV = new Set('x y z vx vy vz q yw sf tk pd pk pw v c wk b g k kq wl wq j tw bu vl pe kj pc ct'.split(' ')), TOL = { x: 0.015, y: 0.015, z: 0.015, vx: 0.04, vy: 0.04, vz: 0.04, v: 0.1, pw: 0.03, yw: 0.012, pd: 0.03, wl: 0.012, q: 0.004, kq: 0.004, wq: 0.004 }, OCULTO = ['k', 'kq', 'b', 'g', 'wl', 'wq'];
  const S = { L: null, ch: '', full: true, solo: false, tm: -1e9, tf: -1e9, ts: -1e9, tc: -1e9, cs: null };
  // 0 igual · 1 se ha movido · 2 ha pasado algo
  function dif(a, b, t) {
    if (a == null || b == null) return a == b ? 0 : 2; if (typeof a !== typeof b) return 2;
    if (typeof a === 'number') return Math.abs(a - b) <= t ? 0 : Number.isInteger(a) && Number.isInteger(b) ? 2 : 1;
    if (typeof a !== 'object') return a === b ? 0 : 2; const A = Object.keys(a), n = A.length; if (n !== Object.keys(b).length) return 2;
    let m = 0; for (const k of A) { m = Math.max(m, dif(a[k], b[k], t)); if (m === 2) break; } return m;
  }
  function ritmo(st) { let d = 1e9; for (const id in NET.peers) { const P = NET.peers[id], s = P.st; if (s && s.p && performance.now() - P.seen < 6000) d = Math.min(d, Math.hypot(s.x - st.x, s.z - st.z)); } return d < 250 ? 0 : d < 700 ? 230 : d < 1e9 ? 380 : 900; }
  function manda(st, now) {
    const L = S.L; if (L && st.no && L.no) for (const k of OCULTO) if (st[k] && L[k]) st[k] = L[k];   // sin material no se ve: que no gaste
    if (L && !st.p && !L.p && st.rc && L.rc) st.rc.t = L.rc.t;   // en el menú aún no ha salido: esa hora corre sola y no la mira nadie
    if (st.cs) { if (!S.full && !S.solo && now - S.tc < 3000 && !dif(st.cs, S.cs, 0.006)) delete st.cs; else { S.cs = st.cs; S.tc = now; } }   // los coches aparcados, cuando cambian y cada tres segundos para el que acabe de llegar
    if (S.full || S.solo || !L || S.ch !== RIDER_NAME || now - S.tf > 30000) { S.full = false; S.L = st; S.ch = RIDER_NAME; S.tf = S.tm = S.ts = now; NET.me.set({ ch: RIDER_NAME, st }).catch(() => {}); return; }
    const u = {}; let g = 0, hay = 0; for (const k of new Set([...Object.keys(st), ...Object.keys(L)])) {
      if (k === 't' || k === 'sc') continue; const mov = MOV.has(k); if (mov && !st.p && !L.p) continue; const m = dif(st[k], L[k], TOL[k] ?? 0.006); if (!m) continue; u[k] = st[k] ?? null; hay = 1; g = Math.max(g, mov || k === 'cs' && !st.cs ? Math.min(m, mov ? 2 : 0) : 2);
    }
    const late = now - S.tm > (st.p ? 950 : 1900); if (!late && !(hay && (g === 2 || now - S.tm >= ritmo(st) - 20))) return;
    if (late && !hay) u.t = st.t === L.t ? st.t + 1 : st.t; if (st.sc !== L.sc && now - S.ts > 1000) { u.sc = st.sc; S.ts = now; }
    S.L = { ...L, ...u }; S.tm = now; NET.me.child('st').update(u).catch(() => { S.solo = true; });   // si no dejara, como antes
  }
  return { manda, S, dif, ritmo };
})();
function makeLabel(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  x.font = '700 34px system-ui, sans-serif'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,.6)'; x.strokeText(text, 128, 44); x.fillStyle = '#fff'; x.fillText(text, 128, 44);
  const sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false, transparent: true })); sp.scale.set(2.4, 0.6, 1); sp.renderOrder = 5; return sp;
}
// el ala de otro jugador, con su diseño (la tela, el borde de ataque y el centro)
function makeWingFor(id) {
  const d = WING_DESIGNS[id] || WING_DESIGNS.roja, g = WING.g.clone(true), src = WING.g.children;
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; drawWing(cv.getContext('2d'), 1024, 512, d);
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
  const cm = src[0].material.clone(); cm.map = tex;
  const le = src[1].material.clone(); le.color.setHex(d.le); const mid = src[2].material.clone(); mid.color.setHex(d.mid);
  g.traverse(o => { if (!o.isMesh) return; if (o.material === src[0].material) o.material = cm; else if (o.material === src[1].material) o.material = le; else if (o.material === src[2].material) o.material = mid; });
  g.visible = true; return g;
}
function buildPeer(P) {
  const st = P.st, src = RIDERS[P.ch] || RIDERS.kai || RIDERS.leo; if (!src) return null;
  const h = setupHuman({ scene: T.SkeletonUtils.clone(src.sc) }); if (!h) return null;
  const inn = new T.Group(), bodyG = new T.Group(); inn.add(bodyG); bodyG.add(h.root); scene.add(inn);
  const board = st.m === 'kite' ? makeKiteBoard(st.kb) : st.m === 'sup' ? makeSup(st.sb) : makeFoilBoard(1.4, 0.6, 0.1, st.fb); board.visible = true; inn.add(board);
  let kite = null, lines = null, wing = null;
  if (st.m === 'kite') {
    kite = KITE.g.clone(true); kite.visible = true; scene.add(kite);
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(new Float32Array(8 * 3), 3));
    lines = new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0xe9e9e2, transparent: true, opacity: 0.85 })); lines.frustumCulled = false; scene.add(lines);
  } else if (!isSurf(st.sb) || st.m !== 'sup') { wing = st.m === 'sup' ? PADDLE.clone(true) : makeWingFor(st.w); wing.visible = true; bodyG.add(wing); }
  const label = makeLabel(st.n || 'Rider'); scene.add(label);
  return { board, inn, bodyG, h, kite, lines, wing, label, key: [P.ch, st.m, st.kb, st.fb, st.sb, st.w, st.n].join('|') };
}
function dropPeerVis(P) { const V = P.vis; if (!V) return; if (window.__TW) __TW.drop(V); scene.remove(V.inn, V.label); if (V.kite) scene.remove(V.kite, V.lines); P.vis = null; }
// la postura de otro jugador: la misma que la nuestra, calculada con sus datos (y dejando la nuestra como estaba)
function posePeer(V, st, t) {
  const sv = { yaw: R.yaw, power: R.power, v: R.v, charge: R.charge, state: R.state, air: R.air, surge: R.surge, surf: R.surf, pad: R.pad, padK: R.padK, padS: R.padS, sw: R.sw }, pp = PADDLE.position.clone(), pq = PADDLE.quaternion.clone(), sm = GAME.mode, sw = WK.mix;
  const wp = WING.g.position.clone(), wq = WING.g.quaternion.clone(), hz = WING.handles.map(o => o.position.z), gsb = GEAR.sb; GEAR.sb = st.sb;
  R.yaw = st.yw; R.surf = st.sf || 0; R.power = st.pw; R.v = st.v; R.charge = st.c; R.state = ['ride', 'air', 'fallen'][st.s] || 'ride'; R.air = st.s === 1 ? { grab: 0 } : null; R.surge = 0; R.pad = st.pd || 0; R.padK = st.pk || 0; R.padS = st.ps || 1; R.sw = st.tk || st.ai ? { tk: st.tk || 0, air: st.ai ? { g: st.ai - 1 } : null } : null; GAME.mode = st.m;
  try { if (st.kj && st.kj[4] && PIR.L[st.kj[0]]) { PIR.postura(PIR.L[st.kj[0]], J); J.gF = J.gB = 1; } else if (st.pa) SH.postura(st.pa[1], t); else if (st.sl) poseSled(st.sl, t); else if (st.sw && st.sw[0] < 4) posePL(st.sw[0], st.sw[1], V.h, t); else if (st.s === 3 && st.j && st.j[10] > 0.5) poseSeat(st.j[7], t, (CARS[st.j[11]] || JEEP).K.quad); else if (st.s === 3 && st.wk) { const w = st.wk; J.gF = J.gB = 1; if (w[9] > 0.8 && V.h && !V.h.rx && !V.gq) { V.gq = 1; PEL.impacto(V.h, Math.PI, 0, 0.9); } else if (w[9] < 0.5) V.gq = 0; poseWalk({ sp: w[0], gait: V.gait || 0, cr: w[2], carry: w[3], right: w[4], kg: w[6], pu: w[7] || 0, sl: w[8] || 0, hob: st.ob, pz: w[11], gp: w[9] || 0, hu: w[10] || 0 }, V.h, st.m, t); if (st.sw) posePL(4, st.sw[1], V.h, t); } else computePose(t); poseHuman(V.h, J); }
  finally { GEAR.sb = gsb; WK.mix = sw; Object.assign(R, sv); GAME.mode = sm; PADDLE.position.copy(pp); PADDLE.quaternion.copy(pq); WING.g.position.copy(wp); WING.g.quaternion.copy(wq); WING.handles.forEach((o, i) => o.position.z = hz[i]); }
}
const pt2 = { a: V3(), b: V3(), c: V3(), v: V3(), q: new T.Quaternion() };
function updatePeers(dt, t) {
  for (const id in NET.peers) {
    const P = NET.peers[id], st = P.st;
    if (!st || !st.p || performance.now() - P.seen > 6000) { dropPeerVis(P); continue; }
    const key = [P.ch, st.m, st.kb, st.fb, st.sb, st.w, st.n].join('|');
    if (P.vis && P.vis.key !== key) dropPeerVis(P);
    if (!P.vis) { P.vis = buildPeer(P); P.first = true; if (!P.vis) continue; }
    const V = P.vis, k = P.first ? 1 : clamp(dt * 10, 0, 1);
    // dónde estará ahora: el último mensaje más lo que ha avanzado desde entonces (como mucho medio segundo)
    const age = Math.min(0.5, (performance.now() - P.seen) / 1000);
    pt2.v.set(st.vx || 0, st.vy || 0, st.vz || 0); P.vel.lerp(pt2.v, P.first ? 1 : clamp(dt * 6, 0, 1));
    pt2.a.set(st.x, st.y, st.z).addScaledVector(pt2.v, age);
    if (P.first || P.pos.distanceTo(pt2.a) > 30) P.pos.copy(pt2.a);   // al aparecer o si se ha ido lejos (mar adentro): sin arrastrarlo
    else { P.pos.addScaledVector(P.vel, dt); P.pos.lerp(pt2.a, clamp(dt * 3, 0, 1)); }
    P.q.slerp(pt2.q.set(st.q[0], st.q[1], st.q[2], st.q[3]).normalize(), k);
    P.first = false;
    V.inn.position.copy(P.pos); V.inn.quaternion.copy(P.q); V.bodyG.rotation.y = st.yw; bodyLie(V.bodyG, st.m === 'sup' && st.s !== 3 && isSurf(st.sb) ? surfLie(st.sf) : 0);
    V.inn.updateMatrixWorld(true); V.bodyG.visible = !st.hid;   // al timón del velero se le ve allí
    if (st.s === 3 && st.wk) V.gait = (V.gait || 0) + (st.wk[0] > 0.05 ? gaitRate(st.wk[0]) * dt : 0);
    posePeer(V, st, t); if (window.__TW) __TW.peer(V, st, dt, t);
    if (st.s === 3 && st.b) { setWorld(V.board, pt2.b.fromArray(st.b), pt2.q.set(st.b[3], st.b[4], st.b[5], st.b[6]).normalize()); } else { V.board.position.set(0, 0, 0); V.board.quaternion.identity(); }
    if (V.wing && st.s === 3 && st.g) setWorld(V.wing, pt2.b.fromArray(st.g), pt2.q.set(st.g[3], st.g[4], st.g[5], st.g[6]).normalize());
    else if (V.wing && st.wl) { P.wl.lerp(pt2.b.fromArray(st.wl), k); P.wq.slerp(pt2.q.set(st.wq[0], st.wq[1], st.wq[2], st.wq[3]).normalize(), k); V.wing.position.copy(P.wl); V.wing.quaternion.copy(P.wq); }
    // el jeep de los demás, cuando lo usan
    if (window.__SH) SH.sigue(P, V, dt);   // mueve el vehículo de todos con él
    { const ld = !!(st.no || st.s === 3 && st.j && st.j[9]); if (V.kite) { V.kite.visible = !ld; } if (V.wing) V.wing.visible = !ld; V.ld = ld; V.board.visible = !st.no; }
    if (V.kite && st.k) {
      pt2.b.fromArray(st.k).sub(pt2.c.set(st.x, st.y, st.z));
      if (P.ko.lengthSq() === 0) P.ko.copy(pt2.b); else P.ko.lerp(pt2.b, clamp(dt * 5, 0, 1));
      P.kq.slerp(pt2.q.set(st.kq[0], st.kq[1], st.kq[2], st.kq[3]).normalize(), clamp(dt * 6, 0, 1));
      const down = st.s === 3 && st.wk && st.wk[6] > 0.95; V.lines.visible = !down && !V.ld;
      V.kite.position.copy(P.pos).add(P.ko); if (down) V.kite.position.fromArray(st.k); V.kite.quaternion.copy(P.kq); V.kite.updateMatrixWorld(true);
      const hand = pt2.c; if (V.h.knuckL) { V.h.knuckL.getWorldPosition(hand); hand.add(V.h.knuckR.getWorldPosition(pt2.b)).multiplyScalar(0.5); } else hand.copy(P.pos).y += 1.2;
      const arr = V.lines.geometry.attributes.position; let i = 0;
      for (const a of ['fl', 'fr', 'bl', 'br']) { arr.setXYZ(i++, hand.x, hand.y, hand.z); const e = V.kite.localToWorld(pt2.b.copy(KITE.at[a])); arr.setXYZ(i++, e.x, e.y, e.z); }
      arr.needsUpdate = true;
    }
    V.label.position.set(P.pos.x, P.pos.y + 2.6, P.pos.z);
  }
}

// ---- IR CON LOS DEMÁS: el mundo es grande; el botón 👥 (o la J) te pone a navegar junto a alguien de la sala
function crewList() { return Object.values(NET.peers).filter(P => P.st && P.st.p && performance.now() - P.seen < 6000); }
function crewNear() { const l = crewList(); return l.length ? Math.min(...l.map(P => Math.hypot(P.st.x - R.x, P.st.z - R.z))) : 0; }
function toCrew(quiet) {
  const l = crewList();
  if (!l.length) { if (!quiet) say('NO HAY NADIE MÁS<small>pasa el enlace y entrad a la vez</small>', 'info', 2); return; }
  NET.crewI = ((NET.crewI || 0) + 1) % l.length;
  { const Q = l[NET.crewI].st; if (Q.s === 3) { if (WK.ph === 'free') { R.x = Q.x + 1.5; R.z = Q.z + 1.5; for (let k = 0; k < 20 && !canWalk(R.x, R.z); k++) { R.x = Q.x + Math.cos(k) * (1.5 + k * 0.4); R.z = Q.z + Math.sin(k) * (1.5 + k * 0.4); } WK.look = null; } else if (R.state !== 'walk') toBeach(Q.x); say('CON ' + esc(Q.n || 'RIDER').toUpperCase(), 'info', 1.6); return; } }
  walkOff(); const P = l[NET.crewI], F = WIND.F, phi = Math.atan2(F.z, F.x);
  R.x = P.st.x + WIND.D.x * -25 + WIND.E0.x * 12; R.z = P.st.z + WIND.D.z * -25 + WIND.E0.z * 12;
  for (let k = 0; k < 12 && (solidAt(R.x, R.z, GAME.mode) || groundH(R.x, R.z) > -1.2); k++) { R.x = P.st.x; R.z = P.st.z - 25 - k * 15; }
  R.y = 0; R.vy = 0; R.air = null; R.state = 'ride'; R.v = Math.max(R.v, 5); R.charge = 0; R.gybe = 0;
  R.h = phi + R.s * 100 * DEG; R.yr = 0; R.turn = 0; trick.rotation.set(0, 0, 0);
  trail.pts.length = 0; CAM.off = CAM.lookOff = null; CAM.h = R.h; snapKite(); KITE.prev = null;
  say('CON ' + esc(P.st.n || 'RIDER').toUpperCase() + '<small>navegáis juntos</small>', 'info', 1.8);
}
$el('bCrew').onclick = () => toCrew(false);
addEventListener('keydown', e => { if (e.code === 'KeyJ' && GAME.running) toCrew(false); });

// ---- RÉCORDS: se guardan en la sala «kite-wing-records» (uno por móvil, sin cuenta) y salen en el menú
const REC = { dev: (() => { try { let d = localStorage.getItem('kite-dev'); if (!d) { d = 'd' + Math.random().toString(36).slice(2, 12); localStorage.setItem('kite-dev', d); } return d; } catch (e) { return 'd' + Math.random().toString(36).slice(2, 12); } })(),
  data: null, saveT: 10, lastScore: 0, bestTrick: '', bestTrickPts: 0 };
function recLoad() {
  const ref = NET.db.ref('salas/kite-wing-records/players');
  ref.child(REC.dev).once('value', v => { REC.data = (v.val() && v.val().st) || null; recShow(); });
  ref.on('value', v => { REC.all = v.val() || {}; recShow(); });
}
function recSave() {
  if (!NET.db || !GAME.running) return;
  const d = REC.data || { best: 0, total: 0, bt: '', btp: 0, ses: 0 };
  const add = Math.max(0, R.score - REC.lastScore); REC.lastScore = R.score;
  const n = { nm: myName(), best: Math.max(d.best || 0, R.score), total: (d.total || 0) + add, ses: d.ses || 0,
    bt: REC.bestTrickPts > (d.btp || 0) ? REC.bestTrick : (d.bt || ''), btp: Math.max(d.btp || 0, REC.bestTrickPts), r: RIDER_NAME, m: GAME.mode, at: Date.now() };
  if (!REC.counted) { REC.counted = true; n.ses = (d.ses || 0) + 1; }
  REC.data = n;
  NET.db.ref('salas/kite-wing-records/players/' + REC.dev).set({ ch: n.nm.slice(0, 19), st: n }).catch(() => {});
}
function recTick(dt) { REC.saveT -= dt; if (REC.saveT <= 0) { REC.saveT = 10; recSave(); } }
addEventListener('pagehide', () => { try { recSave(); } catch (e) {} });
document.addEventListener('visibilitychange', () => { if (document.hidden) try { recSave(); } catch (e) {} });
$el('toStats').onclick = () => { showPanel('pStats'); recShow(); };
$el('statsOk').onclick = () => showPanel('pMain');
function recShow() {
  const d = REC.data, fmt = v => (v || 0).toLocaleString('es-ES');
  $('recMine').innerHTML = d ? `<b>Mejor sesión</b><span>${fmt(d.best)} puntos</span><b>Puntos en total</b><span>${fmt(d.total)}</span>
    <b>Mejor truco</b><span>${d.bt ? esc(d.bt) + ' · ' + fmt(d.btp) : '—'}</span><b>Sesiones</b><span>${fmt(d.ses)}</span>`
    : '<b>Aún nada</b><span>Sal a navegar: tus récords se guardan solos</span>';
  const list = Object.entries(REC.all || {}).map(([k, v]) => ({ me: k === REC.dev, ...(v.st || {}) })).filter(v => v.best > 0).sort((a, b) => b.best - a.best).slice(0, 10);
  $('recAll').innerHTML = list.length ? list.map((v, i) => `<span><b>${i + 1}. ${esc(RNAMES[v.r] ? v.nm || 'Rider' : /^(juan ?p|david)/i.test(v.nm || '') ? 'Rider' : v.nm || 'Rider')}${v.me ? ' (tú)' : ''}</b>${v.bt ? '<br><small>' + esc(v.bt) + '</small>' : ''}</span><span class="pts">${fmt(v.best)}</span>`).join('') : '<b>Vacío</b><span>Nadie ha puntuado todavía</span>';
}

// ---- NOTAS DE VOZ (como en el wake): mantener pulsado 🎤, hablar y soltar (máx. 8 s). Las oyen todos los de la sala
const voiceEl = document.createElement('audio'); voiceEl.setAttribute('playsinline', ''); document.body.appendChild(voiceEl);
const micBtn = document.createElement('button'); micBtn.id = 'bMic'; micBtn.textContent = '🎤'; micBtn.setAttribute('aria-label', 'Mantén pulsado para grabar una nota de voz');
$('hud').appendChild(micBtn);
const voiceLog = document.createElement('div'); voiceLog.id = 'voiceLog'; $('hud').appendChild(voiceLog);
function logVoice(text) {
  const d = document.createElement('div'); d.textContent = text; voiceLog.prepend(d);
  while (voiceLog.children.length > 3) voiceLog.lastChild.remove();
  setTimeout(() => d.classList.add('old'), 6000); setTimeout(() => d.remove(), 7000);
}
// El micro: MANTÉN pulsado y habla, o un TOQUE para empezar y otro para enviar (así puedes ir conduciendo). Máximo 12 s
const MIC = { st: null, rec: null, quiere: false, toque: false, t0: 0, fin: 0, cierra: 0, off: 0, cola: [], sona: null, vistas: new Set() };   // off = lo que se desvía el reloj de este móvil del de la sala
const RATE = 16000;
function unlockVoice() { try { voiceEl.muted = true; const pr = voiceEl.play(); if (pr && pr.then) pr.then(() => { voiceEl.pause(); voiceEl.muted = false; }).catch(() => { voiceEl.muted = false; }); } catch (e) {} }
addEventListener('pointerdown', unlockVoice, { once: true, capture: true });
const micLook = k => { micBtn.classList.toggle('rec', k === 'rec'); micBtn.classList.toggle('wait', k === 'wait'); };
async function startRec(e) {
  e.preventDefault(); e.stopPropagation(); try { micBtn.setPointerCapture(e.pointerId); } catch (q) {}   // aunque el dedo se mueva, sigue grabando
  if (MIC.quiere) { MIC.t0 = -1e9; return; }   // segundo toque: al soltar, se envía
  if (!NET.base) { logVoice('Sin conexión a la sala'); return; }
  if (!navigator.mediaDevices || !window.MediaRecorder) { logVoice('Este navegador no deja grabar audio'); return; }
  MIC.quiere = true; MIC.toque = false; MIC.t0 = performance.now(); clearTimeout(MIC.cierra); micLook('wait');
  try {
    const vivo = MIC.st && MIC.st.getAudioTracks().some(t => t.readyState === 'live' && !t.muted);
    if (!vivo) MIC.st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
  } catch (err) { MIC.quiere = false; micLook(''); logVoice(err && err.name === 'NotAllowedError' ? 'Da permiso al micrófono en el navegador' : 'No encuentro el micrófono'); return; }
  if (!MIC.quiere) { micLook(''); micOff(); logVoice('Mantén pulsado 🎤 y habla'); return; }   // soltaste antes de que estuviera listo
  const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '', trozos = []; let rec;
  try { rec = new MediaRecorder(MIC.st, mime ? { mimeType: mime, audioBitsPerSecond: 48000 } : undefined); } catch (err) { rec = new MediaRecorder(MIC.st); }
  MIC.rec = rec; const t1 = performance.now(); rec.ondataavailable = ev => { if (ev.data && ev.data.size) trozos.push(ev.data); };
  rec.onerror = () => { MIC.quiere = false; MIC.rec = null; micLook(''); MIC.st = null; logVoice('El micro ha fallado: prueba otra vez'); };
  rec.onstop = () => { MIC.rec = null; MIC.quiere = false; micLook(''); vozBaja(); micOff(); if (performance.now() - t1 < 450) { logVoice('Muy corto: mantén pulsado 🎤 y habla'); return; } enviaVoz(new Blob(trozos, { type: rec.mimeType || mime || 'audio/webm' })); };
  rec.start(250); micLook('rec'); vozBaja(); if (navigator.vibrate) try { navigator.vibrate(30); } catch (q) {}
  clearTimeout(MIC.fin); MIC.fin = setTimeout(stopRec, 12000);
}
function soltar() {
  if (!MIC.quiere) return; if (performance.now() - MIC.t0 < 350 && !MIC.toque && MIC.t0 > 0) { MIC.toque = true; logVoice('🔴 Grabando: toca otra vez para enviar'); return; }
  if (!MIC.rec) { MIC.quiere = false; return; } setTimeout(stopRec, 180);   // un pelín más, para no comerse la última sílaba
}
function stopRec() { clearTimeout(MIC.fin); if (MIC.rec && MIC.rec.state === 'recording') MIC.rec.stop(); }
function micOff() { clearTimeout(MIC.cierra); MIC.cierra = setTimeout(() => { if (MIC.st && !MIC.quiere) { MIC.st.getTracks().forEach(t => t.stop()); MIC.st = null; } }, 2500); }   // con el micro abierto, muchos móviles bajan el volumen del juego
micBtn.addEventListener('pointerdown', startRec); micBtn.addEventListener('pointerup', soltar); micBtn.addEventListener('pointercancel', soltar); micBtn.addEventListener('contextmenu', e => e.preventDefault());

// se manda en un formato que suena igual en Android, iPhone y ordenador, sin silencios al principio y con el volumen subido
const muOut = v => { const s = v < 0 ? 128 : 0, m = Math.min(32635, Math.abs(v) * 32768 | 0) + 132, e = Math.floor(Math.log2(m)) - 7; return ~(s | e << 4 | m >> e + 3 & 15) & 255; };
const muIn = b => { b = ~b & 255; const m = ((b & 15) << 3) + 132 << (b >> 4 & 7); return (b & 128 ? 132 - m : m - 132) / 32768; };
async function abre(buf) { const C = window.OfflineAudioContext || window.webkitOfflineAudioContext; let c; try { c = new C(1, 1, RATE); } catch (e) { c = new C(1, 1, 44100); } return new Promise((ok, no) => { const p = c.decodeAudioData(buf, ok, no); if (p && p.catch) p.catch(no); }); }
// cuánto hay que subir cada trocito (20 ms): lo flojo sube, un golpe de voz no manda sobre el resto, y el ruido entre palabras se queda abajo
function vozNivel(E, top) {
  const h = E.filter(e => e > top * 0.06).sort((a, b) => a - b), med = h[Math.floor(h.length * 0.6)] || top, ru = med * 0.12, G = []; let e = med;
  for (const v of E) { e += (v - e) * (v > e ? 0.6 : 0.07); G.push(Math.min(24, 0.27 / Math.max(e, med * 0.4)) * (v < ru ? 0.35 : 1)); } return G.map((g, i) => (G[Math.max(0, i - 1)] + g * 2 + G[Math.min(G.length - 1, i + 1)]) / 4);
}
async function masa(blob) {
  const a = await abre(await blob.arrayBuffer()), n = Math.floor(a.duration * RATE), x = new Float32Array(n), k = a.sampleRate / RATE;
  for (let c = 0; c < a.numberOfChannels; c++) { const d = a.getChannelData(c); for (let i = 0; i < n; i++) { const p = i * k, j = Math.floor(p); x[i] += ((d[j] || 0) + ((d[j + 1] || 0) - (d[j] || 0)) * (p - j)) / a.numberOfChannels; } }
  let lp = 0; for (let i = 0; i < n; i++) { lp += (x[i] - lp) * 0.045; x[i] -= lp; }   // fuera el retumbar del viento
  const W = 320, E = []; for (let i = 0; i + W <= n; i += W) { let s = 0; for (let j = i; j < i + W; j++) s += x[j] * x[j]; E.push(Math.sqrt(s / W)); } const top = [...E].sort((a, b) => b - a)[Math.min(12, Math.floor(E.length * 0.1))] || 0; /* sin contar un golpe suelto al micro */ if (top < 0.0015) return null;   // no se ha oído nada
  const hay = E.map(e => e > top * 0.06), i0 = Math.max(0, hay.indexOf(true) - 6) * W, i1 = Math.min(n, (hay.lastIndexOf(true) + 10) * W), G = vozNivel(E, top), o = new Uint8Array(44 + i1 - i0), v = new DataView(o.buffer), tx = (p, s) => { for (let i = 0; i < s.length; i++) o[p + i] = s.charCodeAt(i); }, N = i1 - i0;
  tx(0, 'RIFF'); v.setUint32(4, 36 + N, true); tx(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 7, true); v.setUint16(22, 1, true); v.setUint32(24, RATE, true); v.setUint32(28, RATE, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); tx(36, 'data'); v.setUint32(40, N, true);
  for (let i = 0; i < N; i++) { const p = Math.max(0, (i0 + i) / W - 0.5), j = Math.min(G.length - 1, Math.floor(p)), g = G[j] + (G[Math.min(G.length - 1, j + 1)] - G[j]) * (p - j); o[44 + i] = muOut(Math.tanh(x[i0 + i] * g)); } return new Blob([o], { type: 'audio/wav' });
}
async function enviaVoz(blob) {
  try { blob = await masa(blob); if (!blob) { logVoice('No se te oye: acércate al micro'); return; } } catch (e) { if (blob.size < 1500 || blob.size > 280000) { logVoice('No se ha podido grabar'); return; } }
  const fr = new FileReader(); fr.onload = async () => {
    const ref = NET.base.child('msgs').push(), dato = { au: String(fr.result), id: NET.id, nm: myName(), at: firebase.database.ServerValue.TIMESTAMP }; logVoice(NET.connected ? '🎤 Enviando…' : '🎤 Sin cobertura: se enviará al volver');
    for (let i = 0; i < 3; i++) try { await ref.set(dato); logVoice('🎤 Enviada'); setTimeout(() => ref.remove().catch(() => {}), 60000); return; } catch (e) { await new Promise(r => setTimeout(r, 700)); }   // se borra al minuto
    logVoice('No se ha podido enviar');
  }; fr.readAsDataURL(blob);
}
// las que llegan: en fila, una detrás de otra, y mientras suenan bajan la música y los ruidos
function onVoice(m, key) {
  if (!m || m.id === NET.id || typeof m.au !== 'string' || !/^data:audio\/[a-z0-9.+;=-]+;base64,/i.test(m.au)) return;
  if (key) { if (MIC.vistas.has(key)) return; MIC.vistas.add(key); }
  if (typeof m.at === 'number' && Date.now() + MIC.off - m.at > 20000) return;
  MIC.cola.push(m); if (MIC.cola.length > 5) MIC.cola.shift(); suena();
}
function vozBaja() {   // mientras alguien habla, la música y los ruidos se quedan en un hilo; luego vuelven poco a poco
  const d = MIC.sona || MIC.rec ? 0.1 : 1; if (MIC.meta === d) return; MIC.meta = d; clearInterval(MIC.baja);
  MIC.baja = setInterval(() => { const v = MIC.duck ?? 1; MIC.duck = d < v ? Math.max(d, v - 0.2) : Math.min(d, v + 0.06); try { MUS.level(); } catch (e) {} if (MIC.duck === d) clearInterval(MIC.baja); }, 30);
}
// la voz: sin retumbe, con más brillo para que se entiendan las palabras, bien apretada y fuerte sin que rompa
function vozSalida(C) {
  const f = (t, hz, db, q) => { const b = C.createBiquadFilter(); b.type = t; b.frequency.value = hz; b.gain.value = db; b.Q.value = q; return b; }, k = C.createDynamicsCompressor(), g = C.createGain(), w = C.createWaveShaper(), c = new Float32Array(1025);
  k.threshold.value = -26; k.knee.value = 8; k.ratio.value = 6; k.attack.value = 0.004; k.release.value = 0.14; g.gain.value = VOZ_G;
  for (let i = 0; i < 1025; i++) { const x = i / 512 - 1, a = Math.abs(x) * 3; c[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.38 * Math.tanh((a - 0.6) / 0.38)); } w.curve = c; const m = C.createGain(); m.gain.value = 1 / 3;
  const L = [f('highpass', 170, 0, 0.7), f('peaking', 350, -3, 0.9), f('peaking', 2600, 7, 0.8), f('highshelf', 4500, 4, 0.7), k, g, m, w]; L.reduce((a, b) => (a.connect(b), b)); w.connect(C.destination); return L[0];
}
const VOZ_G = 3.6;
async function suena() {
  if (MIC.sona || !MIC.cola.length) return; const m = MIC.sona = MIC.cola.shift(); if (MIC.st && !MIC.quiere) { MIC.st.getTracks().forEach(t => t.stop()); MIC.st = null; } vozBaja(); logVoice('🔊 ' + (m.nm || 'Rider'));
  try {
    const C = SFX.ctx; if (C && C.state !== 'running') await Promise.race([C.resume(), new Promise(r => setTimeout(r, 600))]);
    if (!C || C.state !== 'running') throw 0; const s = atob(m.au.slice(m.au.indexOf(',') + 1)), b = Uint8Array.from(s, c => c.charCodeAt(0)); let buf;
    if (b[0] === 82 && b[20] === 7) { buf = C.createBuffer(1, b.length - 44, new DataView(b.buffer).getUint32(24, true)); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = muIn(b[44 + i]); } else buf = await abre(b.buffer);
    if (!MIC.sal) MIC.sal = vozSalida(C);
    await new Promise(ok => { const o = C.createBufferSource(); o.buffer = buf; o.connect(MIC.sal); o.onended = ok; o.start(); setTimeout(ok, buf.duration * 1000 + 800); });
  } catch (e) {
    await new Promise(ok => { voiceEl.onended = voiceEl.onerror = ok; setTimeout(ok, 14000); try { voiceEl.src = m.au; voiceEl.volume = 1; const p = voiceEl.play(); if (p && p.catch) p.catch(ok); } catch (q) { ok(); } });
  }
  MIC.sona = null; vozBaja(); suena();
}

// ---- pantalla completa. El navegador solo deja entrar cuando tocas la pantalla y se sale solo al cambiar de aplicación: por eso, jugando, se vuelve a pedir en el
// siguiente toque. El iPhone no deja a las páginas: hay que añadirlo a la pantalla de inicio (la guía)
const PANT = {
  t: 0, fuera: false, ev: null, ios: /iPhone|iPad|iPod/i.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1, puede: !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen),
  el: () => document.fullscreenElement || document.webkitFullscreenElement, app: () => navigator.standalone === true || matchMedia('(display-mode: fullscreen)').matches && !PANT.el() || matchMedia('(display-mode: standalone)').matches,
  entra(si) {
    if (!si && (!IS_MOBILE || PANT.ios && innerWidth > 1000 || PANT.fuera) || !PANT.puede || PANT.el() || matchMedia('(display-mode: fullscreen)').matches && !si || performance.now() - PANT.t < 900) return; PANT.t = performance.now(); const d = document.documentElement;
    try { const p = d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : d.webkitRequestFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  },
  visto: () => { try { return localStorage.getItem('kite-guia') === '1'; } catch (e) { return false; } },
  guia(entrando) { if (entrando) GAME.paused = true; PANT.pa = !!entrando; $('guia').hidden = false; $('guiaIos').hidden = !PANT.ios; $('guiaAnd').hidden = PANT.ios; },
  cierra() { $('guia').hidden = true; if (PANT.pa) GAME.paused = false; PANT.pa = false; if ($('guiaNo').checked) try { localStorage.setItem('kite-guia', '1'); } catch (e) {} },
  mide() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); sprayMat.uniforms.uScale.value = innerHeight * 0.5; },
};
for (const n of ['pointerup', 'touchend', 'click']) addEventListener(n, e => { if (GAME.running && !(e.target.closest && e.target.closest('#menu, #guia'))) PANT.entra(); }, true);
for (const n of ['fullscreenchange', 'webkitfullscreenchange', 'orientationchange']) (n[0] === 'o' ? window : document).addEventListener(n, () => { for (const t of [80, 350, 900]) setTimeout(PANT.mide, t); QUAL.z = 2.5; });
const vuelve = () => { if (document.hidden) return; qualVuelve(); for (const t of [80, 500]) setTimeout(PANT.mide, t); for (const s of [IN.L, IN.R]) { s.on = false; s.x = s.y = 0; } touches.clear(); IN.btn = Object.fromEntries(Object.keys(IN.btn).map(k => [k, false])); };
document.addEventListener('visibilitychange', vuelve); addEventListener('pageshow', e => { if (e.persisted) vuelve(); });
$('guiaOk').onclick = PANT.cierra;
// instalarlo como una aplicación: así se abre siempre a pantalla completa
addEventListener('beforeinstallprompt', e => { e.preventDefault(); PANT.ev = e; $('instBtn').hidden = PANT.app(); }); addEventListener('appinstalled', () => { $('instBtn').hidden = true; });
if (PANT.ios && !PANT.app()) $('instBtn').hidden = false; if (PANT.app()) $('fsBtn').hidden = true;
$('instBtn').onclick = async () => { if (!PANT.ev) { PANT.guia(); return; } const e = PANT.ev; PANT.ev = null; $('instBtn').hidden = true; e.prompt(); try { await e.userChoice; } catch (q) {} };
$el('fsBtn').onclick = () => {
  if (!PANT.puede) { PANT.guia(); return; }
  if (PANT.el()) { PANT.fuera = true; (document.exitFullscreen || document.webkitExitFullscreen).call(document); } else { PANT.fuera = false; PANT.t = 0; PANT.entra(true); }
};

// =====================================================================================
//  BUCLE
// =====================================================================================
const clock = new T.Clock();
function hud() {
  $('spd').innerHTML = `${(R.v / 0.5144).toFixed(0)}<em>NUDOS · ${(R.v * 3.6).toFixed(0)} KM/H</em>`;
  $('windLbl').textContent = `VIENTO ${WIND.name.toUpperCase()} ${WIND.knNow.toFixed(0)} KN`;
  if (R.state === 'walk') {
    if (WK.ph === 'pass') { $('spd').innerHTML = `${(R.v * 3.6).toFixed(0)}<em>KM/H</em>`; $('sail').textContent = 'DE PASAJERO · ' + CAR.K.n; $('sail').className = ''; $('place').textContent = zoneName(R.x, R.z); return; }
    if (WK.ph === 'sled') { $('spd').innerHTML = `${(R.v * 3.6).toFixed(0)}<em>KM/H</em>`; $('sail').textContent = 'EN LA CAMILLA'; $('sail').className = ''; $('place').textContent = zoneName(R.x, R.z); return; }
    if (WK.ph === 'drive') { $('spd').innerHTML = `${(Math.abs(CAR.v) * 3.6).toFixed(0)}<em>KM/H</em>`; $('sail').textContent = (CAR.K.ski ? (CAR.K.nm ? 'EN LA ' + CAR.K.nm : 'EN LA MOTO DE AGUA') + vicHud() : (CAR.K.art === 'LA' ? 'EN LA ' : 'EN EL ') + CAR.K.n + polHud() + CTL.hud()) + (CAR.load && CAR.K.cap ? ' · CON EL MATERIAL' : ''); $('sail').className = ''; $('place').textContent = zoneName(R.x, R.z); $('score').textContent = R.score.toLocaleString('es-ES'); return; }
    if (WK.ph === 'bbuc' || WK.ph === 'buzo') { $('sail').textContent = BUC.hud(); $('sail').className = ''; $('place').textContent = BUC.lugar(); return; }
    if (WK.ph === 'pesca') { $('sail').textContent = PES.hud(); $('sail').className = ''; $('place').textContent = zoneName(R.x, R.z); return; }
    if (WK.ph === 'ketch') { $('sail').textContent = KET.hud(); $('sail').className = ''; $('place').textContent = zoneName(R.x, R.z); return; }
    if (WK.ph === 'kayak') { $('spd').innerHTML = `${(R.v * 3.6).toFixed(0)}<em>KM/H</em>`; $('sail').textContent = 'EN EL KAYAK'; $('sail').className = ''; $('place').textContent = zoneName(R.x, R.z); $('score').textContent = R.score.toLocaleString('es-ES'); return; }
    if (WK.ph === 'nado') { $('spd').innerHTML = 'NADANDO'; $('sail').textContent = NAD.S.moto ? 'JUNTO A LA MOTO' : 'EN EL AGUA'; $('sail').className = ''; $('place').textContent = zoneName(R.x, R.z); $('score').textContent = R.score.toLocaleString('es-ES'); return; }
    if (PL.on) { $('spd').innerHTML = PL.s === 'back' ? `${PL.left.toFixed(0)}<em>M</em>` : 'A PIE'; $('sail').textContent = pierHud(); $('sail').className = ''; $('place').textContent = 'EL PANTALÁN'; return; }
    const d = WK.gear ? Math.hypot(R.x - WK.gear.x, R.z - WK.gear.z) : 0; $('spd').innerHTML = WK.gear && !CAR.load ? `${d.toFixed(0)}<em>M HASTA TU MATERIAL</em>` : 'A PIE'; $('sail').textContent = WK.sp > 2.6 ? 'CORRIENDO' : WK.sp > 0.1 ? 'ANDANDO' : groundC(R.x, R.z) === G_.SAND ? 'EN LA ARENA' : 'A PIE'; $('sail').className = '';
    $('place').textContent = zoneName(R.x, R.z); $('score').textContent = R.score.toLocaleString('es-ES'); return;
  }
  if (GAME.mode === 'sup') { $('sail').textContent = R.sw ? surfWord() : R.surf > 0.5 ? 'SURFEANDO' : R.padK > 0.3 ? 'REMANDO' : surfB() ? 'TABLA DE SURF' : 'PÁDEL SURF'; $('sail').className = ''; $('place').textContent = zoneName(R.x, R.z); $('powM').style.width = (R.power * 100).toFixed(0) + '%'; $('score').textContent = R.score.toLocaleString('es-ES'); return; }
  const sn = sailName(R.twa), el = $('sail'); el.textContent = R.state === 'fallen' ? 'EN EL AGUA' : MODES[GAME.mode].foil && R.state === 'ride' ? sn + (R.foilOn ? ' · VOLANDO' : '') : sn; el.className = R.twa < 12 ? 'nogo' : '';
  $('place').textContent = zoneName(R.x, R.z);
  $('powM').style.width = (R.power * 100).toFixed(0) + '%';
  $('score').textContent = R.score.toLocaleString('es-ES');
}
// si el móvil o el ordenador no llega, baja un poco la resolución hasta que vaya fluido
const QUAL = { t: 0, n: 0, pr: renderer.getPixelRatio(), pr0: renderer.getPixelRatio(), z: 0, k: 0 };
function quality(dt) {
  if (document.hidden || dt > 0.25) { QUAL.t = QUAL.n = 0; QUAL.z = 2.5; return; }
  if (QUAL.z > 0) { QUAL.z -= dt; return; }   // recién vuelto o recién cargado: aún no se mide
  QUAL.t += dt; QUAL.n++; if (QUAL.t < 2.5) return;
  const fps = QUAL.n / QUAL.t; QUAL.t = QUAL.n = 0;
  if (fps < 40 && QUAL.pr > 0.8) { QUAL.pr = Math.max(0.8, QUAL.pr - (fps < 25 ? 0.4 : 0.2)); renderer.setPixelRatio(QUAL.pr); }
  else if (fps < 34 && QUAL.k < 2) { QUAL.k++; if (QUAL.k === 1) canvas.style.filter = 'none'; }   // lo último: sin el retoque de color y con las sombras más espaciadas
}
// al volver al juego se empieza de nuevo con la calidad buena: lo lento que fue mientras volvía no cuenta
function qualVuelve() { QUAL.t = QUAL.n = 0; QUAL.z = 3; clock.getDelta(); if (QUAL.pr < QUAL.pr0 || QUAL.k) { QUAL.pr = QUAL.pr0; QUAL.k = 0; canvas.style.filter = ''; renderer.setPixelRatio(QUAL.pr); } }
let somN = 0; function sombras() {   // en el móvil las sombras se recalculan un fotograma sí y otro no
  if (!IS_MOBILE) return; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = ++somN % (QUAL.k > 1 ? 4 : 2) === 0;
}
// lo que aún no se ha dibujado se prepara antes y poco a poco: así no hay parones al llegar a un sitio nuevo
const PREP = { m: new Set(), x: new Set(), q: [], t: 2, i: 0, max: IS_MOBILE ? 512 : 1024 };
function prepara(dt) {
  if ((PREP.t -= dt) < 0) {
    PREP.t = 4; let n = 0; scene.traverse(o => { if (!o.material) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) { if (!m || PREP.m.has(m)) continue; PREP.m.add(m); n++; for (const k in m) { const x = m[k]; if (x && x.isTexture && !x.isRenderTargetTexture && !x.isVideoTexture && !PREP.x.has(x)) { PREP.x.add(x); PREP.q.push(x); } } } });
    if (n && renderer.compileAsync) renderer.compileAsync(scene, camera).catch(() => {});
  }
  if (PREP.q.length && ++PREP.i % (GAME.running ? 3 : 1) === 0) { const x = PREP.q.shift(), im = x.image, w = im && (im.width || im.naturalWidth) || 0; if (w && w <= PREP.max && im.complete !== false && x.version > 0) try { renderer.initTexture(x); } catch (e) {} }
}
function frame() {
  const rawDt = clock.getDelta(), dt = Math.min(rawDt, 0.05); quality(rawDt); prepara(rawDt);
  if (!GAME.paused) {
    GAME.t += dt;
    const t = GAME.t;
    U.uTime.value = t; skyMat.uniforms.uTime.value = t;
    updateWind(Date.now() / 1000 % 100000);   // las rachas van con la hora: las mismas para todos
    updateWaves();
    const S = readSticks();
    if (window.__SH) SH.tick(dt); VUELCO.sala();
    updateRider(dt, S); pierWatch(dt); if (surfB()) WK.right = 0;   // la tabla de surf no lleva remo
    placeRider(t); if (window.__TW) __TW.tick(dt, t); SILMOT.tick(); TERRAZA.tick(dt, t); if (window.__KET) { KET.tick(dt, t); PIR.tick(dt, t); } if (window.__FI) __FI.tick(dt, t); if (window.__PES) PES.tick(dt, t); if (window.__BUC) BUC.tick(dt, t); if (NAUT.near) NAUT.near();
    updateKite(dt);
    netSend(dt); updatePeers(dt, t); if (window.__GEN) __GEN.tick(dt, t);
    updatePolicia(dt); CTL.tick(dt); TR.tick(dt, t); VID.tick(dt, t); if (window.__RCG) RCG.tick(dt, t); settleJeep(dt); TR.tras(dt, t); if (window.__RCG) RCG.tras(dt, t); placeSleds(t); updateRescue(dt, t); updateTorre(dt, t); updatePuesto(dt, t); showPolicia(dt, t); CTL.show(dt, t); VID.show(dt, t); sfxJeep(dt); updateCalles(); updateBase(); updateTubes(dt, t);
    updateSpray(dt);
    updateTrail(dt, t);
    if (GAME.running) { hud(); drawSticks(); drawMap(); }
    sfxUpdate(); VOZ.sigue();
  }
  if (!window.__freeCam) updateCamera(dt);
  const rp = riderRoot.position;
  waterNear.position.set(Math.round(rp.x / 2) * 2, 0, Math.round(rp.z / 2) * 2);
  waterFar.position.set(Math.round(rp.x / 100) * 100, 0, Math.round(rp.z / 100) * 100);
  U.uNear.value.set(waterNear.position.x, waterNear.position.z);
  sun.position.copy(rp).addScaledVector(SUN_DIR, 90); sun.target.position.copy(rp); sun.target.updateMatrixWorld();
  sky.position.copy(camera.position); sombras();
  if (window.__BUC && BUC.bajo()) BUC.pintaTodo(); else renderer.render(scene, camera);   // bajo el agua se dibuja el fondo del mar
  requestAnimationFrame(frame);
}
setMode(GAME.mode); setCam(CAM.mode);
updateWind(0);
R.h = Math.atan2(WIND.F.z, WIND.F.x) + 100 * DEG * R.s; snapKite();
initBase(); layKite(); beginShore();
loadModels();   // el bucle lo pone en marcha arranque.js, cuando ya está todo cargado
window.__game = { WK, R, WIND, KITE, CAM, GAME, setMode, setCam, scene, camera, J, solidAt, getUp };
