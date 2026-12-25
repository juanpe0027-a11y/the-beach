'use strict';
// =====================================================================================
//  LAS TABLAS DE WAKE: las cuatro, con sus botas. Primero de cajas y, cuando llega equipo.glb, las de Blender.
//  Lo usa solo wake.js, que le pasa lo que necesita: ahí dentro R, IN, CAM… son los del wake, no los del resto del juego.
// =====================================================================================
const WAKE_TABLA = () => {
const BOARD_LEN = 1.41, BOARD_W = 0.43;
function makeBoardMesh(style) {
  const g = new T.Group();
  // contorno: rectángulo con puntas redondeadas
  const sh = new T.Shape(), L = BOARD_LEN / 2, Wd = BOARD_W / 2, r = 0.17;
  sh.moveTo(-L + r, -Wd); sh.lineTo(L - r, -Wd); sh.quadraticCurveTo(L, -Wd, L, -Wd + r); sh.lineTo(L, Wd - r); sh.quadraticCurveTo(L, Wd, L - r, Wd);
  sh.lineTo(-L + r, Wd); sh.quadraticCurveTo(-L, Wd, -L, Wd - r); sh.lineTo(-L, -Wd + r); sh.quadraticCurveTo(-L, -Wd, -L + r, -Wd);
  const geo = new T.ExtrudeGeometry(sh, { depth: 0.028, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 10 });
  geo.rotateX(-Math.PI / 2);   // queda tumbada: x a lo largo, z a lo ancho, y espesor
  { // rocker: puntas levantadas
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) + 0.075 * Math.pow(Math.abs(x) / L, 2.2)); }
    geo.computeVertexNormals();
  }
  // UV de arriba: x,z → textura
  { const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / BOARD_LEN + 0.5, p.getZ(i) / BOARD_W + 0.5); }
  const top = canvasTex(1024, 320, (c, w, h) => {
    if (style === 0) {          // negra con la línea verde lima
      c.fillStyle = '#121314'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#c3f53a'; c.fillRect(0, h * 0.62, w, h * 0.06);
      c.fillStyle = '#1e2022'; for (let k = 0; k < 40; k++) c.fillRect(k * 26, 0, 2, h);
      c.fillStyle = '#c3f53a'; c.font = 'italic 900 46px Segoe UI, sans-serif'; c.fillText('LEVANTE', w * 0.08, h * 0.38);
    } else if (style === 2) {   // puntas rojas y el centro turquesa
      c.fillStyle = '#21b7c9'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#e8343f'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.24, 0); c.quadraticCurveTo(w * 0.3, h * 0.5, w * 0.2, h); c.lineTo(0, h); c.fill();
      c.beginPath(); c.moveTo(w, 0); c.lineTo(w * 0.8, 0); c.quadraticCurveTo(w * 0.72, h * 0.5, w * 0.82, h); c.lineTo(w, h); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4; c.beginPath(); c.arc(w * 0.12, h * 0.5, 34, 0, TAU); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.9)'; c.font = '800 30px Segoe UI, sans-serif'; c.fillText('THE BEACH', w * 0.38, h * 0.56);
    } else if (style === 3) {   // blanca con manchas grises de camuflaje gastado
      c.fillStyle = '#eceae6'; c.fillRect(0, 0, w, h);
      let sd = 7; const rr = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
      for (let k = 0; k < 70; k++) {
        const bx = rr() * w, by = rr() * h, br = 10 + rr() * 34;
        c.fillStyle = `rgba(${90 + rr() * 50 | 0},${92 + rr() * 50 | 0},${96 + rr() * 50 | 0},${0.25 + rr() * 0.35})`;
        c.beginPath(); for (let a = 0; a < 7; a++) { const an = a / 7 * TAU, rd = br * (0.6 + rr() * 0.6); c.lineTo(bx + Math.cos(an) * rd * 1.4, by + Math.sin(an) * rd); } c.fill();
      }
      c.fillStyle = 'rgba(40,40,44,.8)'; c.font = 'italic 800 26px Segoe UI, sans-serif'; c.fillText('THE BEACH', w * 0.72, h * 0.9);
    } else {                    // azul marino con un gran bloque azul eléctrico
      c.fillStyle = '#141b2e'; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(80,110,190,.35)'; c.lineWidth = 2; for (let k = -10; k < 50; k++) { c.beginPath(); c.moveTo(k * 26, 0); c.lineTo(k * 26 + 160, h); c.stroke(); }
      c.fillStyle = '#1f4fd8'; c.beginPath(); c.moveTo(w * 0.48, 0); c.lineTo(w, 0); c.lineTo(w, h); c.lineTo(w * 0.3, h); c.closePath(); c.fill();
      c.fillStyle = '#ffffff'; c.font = '900 84px Arial Black, Segoe UI, sans-serif'; c.save(); c.translate(w * 0.42, h * 0.5); c.rotate(-0.08); c.fillText('THE BEACH', -120, 34); c.restore();
      
    }
  });
  const mTop = MAT(0xffffff, 0.35, 0.05, { map: top }), mBottom = MAT(0x101112, 0.4);
  const mesh = new T.Mesh(geo, [mTop, mBottom]); mesh.castShadow = true; g.add(mesh);
  g.userData.topTex = top;
  // fijaciones (botas)
  const bootM = MAT(style === 2 ? 0x7fd83a : 0x18191b, 0.6), accent = MAT(style === 0 ? 0xc3f53a : style === 2 || style === 3 ? 0x18191b : 0x2a63ff, 0.5);
  for (const sx of [-1, 1]) {
    const b = new T.Group(); b.position.set(sx * 0.27, 0.06, 0); b.rotation.y = sx * -0.2; g.add(b);
    // Bota que envuelve el pie entero (el pie del rider va dentro y no se ve) y caña que gira con la espinilla:
    // la caña cuelga de un pivote en el tobillo y updateRider la orienta hacia la rodilla en cada fotograma.
    const shellM = MAT(style === 2 ? 0x7fd83a : 0xc4c9c4, 0.6), strapM = MAT(0x1b1c1e, 0.5);
    box(0.2, 0.022, 0.4, strapM, 0, -0.012, 0.03, b);                                           // placa de la fijación
    box(0.17, 0.17, 0.37, shellM, 0, 0.082, 0.035, b);                                          // el pie, cubierto hasta el empeine
    box(0.172, 0.07, 0.1, accent, 0, 0.04, 0.2, b);                                             // puntera
    box(0.18, 0.03, 0.06, strapM, 0, 0.14, 0.1, b);                                             // correa del empeine
    const pivot = new T.Group(); pivot.position.set(0, 0.11, -0.01); pivot.rotation.x = 0.6; b.add(pivot);
    const cuff = new T.Mesh(new T.CylinderGeometry(0.082, 0.096, 0.26, 16), shellM); cuff.position.y = 0.1; cuff.castShadow = true; pivot.add(cuff);
    const band = new T.Mesh(new T.CylinderGeometry(0.086, 0.09, 0.035, 16), strapM); band.position.y = 0.06; pivot.add(band);
    const top = new T.Mesh(new T.CylinderGeometry(0.085, 0.085, 0.03, 16), accent); top.position.y = 0.215; pivot.add(top);
    (g.userData.boots || (g.userData.boots = [])).push({ pivot, front: sx > 0, ry: b.rotation.y });
  }
  return g;
}
const BOARDS = [makeBoardMesh(0), makeBoardMesh(1), makeBoardMesh(2), makeBoardMesh(3)];
// ---- TABLA Y BOTAS MODELADAS EN BLENDER (equipo.glb, de herramientas/equipo_modelo.py): tabla con cantos, base cóncava
//      y aletas; botas con suela, lengüeta, correas, hebillas y fijación con aro de talón. Sustituyen a las de cajas
//      de makeBoardMesh en cuanto se descargan (si el archivo falla, se quedan las de cajas).
function equipBoards(gltf) {
  const src = n => gltf.scene.getObjectByName(n), sT = src('tabla'), sP = src('bota_pie'), sC = src('bota_cana');
  if (!sT || !sP || !sC) return;
  const canaAt = sC.position.clone().sub(sP.position);              // el tobillo respecto a la suela
  BOARDS.forEach((g, style) => {
    const shell = style === 2 ? 0x7fd83a : style === 3 ? 0x2b2d30 : 0xc9cdc8, det = style === 0 ? 0xc3f53a : style === 2 ? 0x18191b : style === 3 ? 0xd9432f : 0x2a63ff;
    const mats = {}, own = mt => mats[mt.name] || (mats[mt.name] = (() => {
      const c = mt.clone();
      if (mt.name === 'bota') c.color.set(shell); else if (mt.name === 'bota_det') c.color.set(det);
      else if (mt.name === 'tabla_top' && g.userData.topTex) { c.map = g.userData.topTex; c.color.set(0xffffff); }
      return c;
    })());
    const part = o => { const c = o.clone(true); c.position.set(0, 0, 0); c.traverse(m => { if (m.isMesh) { m.castShadow = true; m.material = own(m.material); } }); return c; };
    for (const c of g.children.slice()) g.remove(c);
    g.add(part(sT)); g.userData.boots = [];
    for (const sx of [-1, 1]) {
      const b = new T.Group(); b.position.set(sx * 0.27, 0.056, 0); b.rotation.y = sx * -0.2; g.add(b);
      const pie = part(sP); pie.scale.set(1.12, 1.08, 1.2); pie.position.z = 0.012; b.add(pie);   // algo más grande que el pie del rider, para que no asomen los dedos
      const pivot = new T.Group(); pivot.position.copy(canaAt); pivot.rotation.x = 0.45; b.add(pivot); const cana = part(sC); cana.scale.set(1.1, 1, 1.1); pivot.add(cana);
      g.userData.boots.push({ pivot, front: sx > 0, ry: b.rotation.y });
    }
  });
}
  return { BOARDS, equipBoards };
};
