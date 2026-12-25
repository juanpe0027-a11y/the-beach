'use strict';
// =====================================================================================
//  EL MATERIAL QUE SE VE: el esqueleto de grupos del rider, las tablas, el ala de mano y la cometa con sus líneas.
//  Solo los modelos; cómo se mueven está en fisica.js y postura.js.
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

// por si el móvil trae un index.html viejo: lo que falte no para el juego
const DUMMY = {};
const $el = id => $(id) || DUMMY[id] || (DUMMY[id] = document.createElement('div'));
let HUMAN = null;   // el rider elegido cuando ha cargado
const RIDERS = {}, RNAMES = { kai: 'Kai', leo: 'Leo', nico: 'Nico' }; for (const v of VLOOK) RNAMES[v.id] = v.nm;
const RSOCOS = { pau: ['Pau', PS_WHO[0]], nando: ['Nando', PS_WHO.find(w => w.k === 'dentro')], alex: ['Álex', SOC_WHO[1]], rafa: ['Rafa', SOC_WHO[0]], lucas: ['Lucas', SOC_WHO[4]] }; for (const k in RSOCOS) RNAMES[k] = RSOCOS[k][0];   for (const k in RPOLIS) RNAMES[k] = RPOLIS[k][0];   // socorristas y policías de cada playa
const RESTIB = { tono: ['Toño', 'pol2', 0, 0xf2c21a], cuello: ['El Cuello', 'pol3', 1] }; for (const k in RESTIB) RNAMES[k] = RESTIB[k][0];   // los portuarios: nombre, cara, fuerte y casco
let RIDER_NAME = 'kai';
try { const r = localStorage.getItem('kite-rider'); if (RNAMES[r]) RIDER_NAME = r; } catch (e) {}
