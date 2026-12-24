'use strict';
// =====================================================================================
//  LA FIESTA DEL VELERO: cinco invitadas (inventadas, adultas) en bañador, con su copa, bailando por la cubierta mientras el patrón navega.
//  El cuerpo es fiesta.glb (herramientas/fiesta73.py): dos bañadores y tres peinados. Bailan con la hora, así que todos las ven igual.
// =====================================================================================
const FIESTA = (() => {
  const g = KET.g, dk = KET.deck, set = new T.Group(); g.add(set); let SRC = null, go = false; const L = [];
  // [x, z, mira, baile, bañador, color, peinado, color del pelo, piel, bebida, gafas, altura]
  const Q = [
    [0.78, 2.3, 0.5, 0, 'biquini', 0xe8412f, 'long01', [0.5, 0.28, 0.14], [1, 0.9, 0.82], 0, 0, 1],
    [-0.8, 2.15, -0.6, 1, 'banador', 0x1b2a55, 'ponytail01', [0.14, 0.1, 0.08], [0.78, 0.64, 0.55], 1, 1, 0.98],
    [0.0, 3.95, 0.2, 2, 'biquini', 0xf4d03a, 'bob02', [1.5, 1.1, 0.62], [1, 0.92, 0.86], 2, 0, 1.01],
    [0.98, 0.28, -0.9, 3, 'banador', 0x17906f, 'long01', [0.1, 0.075, 0.06], [0.6, 0.47, 0.39], 2, 1, 1.02],
    [-0.97, -2.75, -1.57, 9, 'biquini', 0xf5f3ee, 'ponytail01', [0.95, 0.5, 0.24], [0.94, 0.82, 0.74], 1, 0, 0.99],
  ];
  const J_ = {}; for (const k of ['hB', 'hF', 'kB', 'kF', 'fB', 'fF', 'ch', 'hd', 'sB', 'sF', 'eB', 'eF', 'aB', 'aF', 'fw', 'toeB', 'toeF']) J_[k] = V3();
  const cy = (a, h, n = 14, b = a) => new T.CylinderGeometry(b, a, h, n), VC = { vertexColors: true };
  // ---- las bebidas: copa de cava, vaso con pajita y cóctel naranja
  const vidrio = new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.38, roughness: 0.05, metalness: 0.1, envMapIntensity: 1.8, side: T.DoubleSide, depthWrite: false });
  const DR = [[[[cy(0.006, 0.09), [0, 0.045, 0]], [cy(0.032, 0.006), [0, 0, 0]], [new T.CylinderGeometry(0.026, 0.014, 0.12, 14, 1, true), [0, 0.15, 0]]], [[cy(0.013, 0.08, 14, 0.021), 0xf3d469, [0, 0.135, 0]]]], [[[new T.CylinderGeometry(0.036, 0.03, 0.13, 16, 1, true), [0, 0.065, 0]]], [[cy(0.029, 0.09, 16, 0.033), 0xd9efe2, [0, 0.05, 0]], [cy(0.004, 0.17, 6), 0xe23b5a, [0.012, 0.1, 0], [0, 0, -0.18]], [new T.SphereGeometry(0.012, 8, 6), 0x7fc74a, [-0.02, 0.1, 0.01]]]], [[[cy(0.007, 0.07), [0, 0.035, 0]], [cy(0.034, 0.006), [0, 0, 0]], [new T.CylinderGeometry(0.044, 0.02, 0.1, 16, 1, true), [0, 0.12, 0]]], [[cy(0.02, 0.07, 16, 0.037), 0xf08a24, [0, 0.112, 0]], [cy(0.03, 0.006, 16), 0xf7b733, [0.035, 0.165, 0], [Math.PI / 2, 0, 0.4]]]]].map(([v, s]) => [mergeParts(v.map(([q, p]) => [q, 0xffffff, p])), mergeParts(s)]), mb = MAT(0xffffff, 0.35, 0, VC);
  const copa = i => { const o = new T.Group(); o.add(new T.Mesh(DR[i][1], mb), new T.Mesh(DR[i][0], vidrio)); return o; };
  // ---- el altavoz, la cubitera con las botellas y las guirnaldas de banderines
  { const bx = (a, b, c) => new T.BoxGeometry(a, b, c), y = dk(-0.6) + 0.02, P = [[bx(0.24, 0.42, 0.22), 0x1a1c1f, [0.32, dk(1.75) + 0.23, 1.78]], [cy(0.085, 0.02, 18), 0x33383c, [0.32, dk(1.75) + 0.15, 1.895], [Math.PI / 2, 0, 0]], [cy(0.05, 0.02, 18), 0x33383c, [0.32, dk(1.75) + 0.33, 1.895], [Math.PI / 2, 0, 0]], [cy(0.095, 0.2, 18, 0.125), 0xcfd5d8, [-0.88, dk(0.05) + 0.36, -0.12]], [cy(0.11, 0.01, 18), 0xeaf4f8, [-0.88, dk(0.05) + 0.45, -0.12]]];
    for (const [dx, dz, c] of [[0.04, 0.02, 0x1f5a34], [-0.04, -0.03, 0x1f5a34], [0, 0.05, 0xd9b24a]]) P.push([cy(0.034, 0.18, 12), c, [-0.88 + dx, dk(0.05) + 0.5, -0.12 + dz], [0.2 * dz * 10, 0, -dx * 5]], [cy(0.013, 0.09, 10), c, [-0.88 + dx * 1.9, dk(0.05) + 0.62, -0.12 + dz * 1.7], [0.2 * dz * 10, 0, -dx * 5]]);
    const m = new T.Mesh(mergeParts(P), MAT(0xffffff, 0.4, 0.1, VC)); m.castShadow = true; set.add(m);
    const pt = [], col = [], K = [0xe8412f, 0xf4d03a, 0x17906f, 0x1f7fd0, 0xf5f3ee], k = new T.Color(), tri = (a, b, c, h) => { k.set(h); for (const v of [a, b, c]) { pt.push(...v); col.push(k.r, k.g, k.b); } }; for (const e of [1, -1]) for (let i = 0; i < 15; i++) { const z = 4.35 - i * 0.6, z2 = z - 0.3, x = q => e * (KET.side(q) - 0.08), h = q => dk(q) + 0.7 - 0.03 * Math.sin(q * 5); if (z2 < -4) break; tri([x(z), h(z), z], [x(z2), h(z2), z2], [x((z + z2) / 2) + e * 0.02, h(z) - 0.2, (z + z2) / 2], K[(i + (e > 0 ? 0 : 2)) % 5]); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pt, 3)); G.setAttribute('color', new T.Float32BufferAttribute(col, 3)); G.computeVertexNormals(); set.add(new T.Mesh(G, MAT(0xffffff, 0.8, 0, { vertexColors: true, side: T.DoubleSide }))); }
  const load = () => { go = true; loader.load('fiesta.glb?v=1', q => { SRC = q.scene; }, undefined, () => { setTimeout(() => { go = false; }, 9000); }); };
  function crea(i) {
    const [x, z, a, b, tr, c, pe, pc, tz, dr, gf, s] = Q[i], h = humanoDe(SRC); if (!h) return; const o = new T.Group(); o.add(h.root); o.scale.setScalar(s * 0.96); o.position.set(x, b === 9 ? KET.techo : dk(z) + 0.012, z); o.rotation.y = a; g.add(o);
    h.sc.traverse(m => { if (!m.isMesh) return; const n = m.material.name; if (n === 'biquini' || n === 'banador') { m.visible = n === tr; if (n === tr) { m.material = m.material.clone(); m.material.color.set(c); m.material.roughness = 0.62; m.material.alphaTest = 0.5; m.material.side = T.DoubleSide; } } else if (n.startsWith('pelo_')) { m.visible = n === 'pelo_' + pe; if (m.visible) { m.material = m.material.clone(); m.material.color.setRGB(...pc); m.material.alphaTest = 0.14; } } else if (n === 'piel') { m.material = m.material.clone(); m.material.color.setRGB(...tz); } });
    if (gf) { h.root.updateMatrixWorld(true); const e = new T.Mesh(mergeParts([[new T.SphereGeometry(0.027, 12, 8), 0x120f10, [-0.034, 0, 0], [0, 0, 0], [1, 0.8, 0.25]], [new T.SphereGeometry(0.027, 12, 8), 0x120f10, [0.034, 0, 0], [0, 0, 0], [1, 0.8, 0.25]], [new T.BoxGeometry(0.14, 0.006, 0.006), 0x6b4a2a, [0, 0.012, 0]]]), MAT(0xffffff, 0.15, 0.1, VC)), q = h.b.Head.getWorldPosition(V3()); h.root.worldToLocal(q); e.position.copy(q).add(V3(0, 0.082, 0.112)); h.root.add(e); h.root.updateMatrixWorld(true); h.b.Head.attach(e); }
    const v = copa(dr); o.add(v); L.push({ h, o, v, b, i, x, z, a, lbl: { label: null, lt: 0, x: 0, z: 0 } });
  }
  const BPM = 116, hv1 = V3(), Sm = Math.sin, Cm = Math.cos;
  function posa(k, T0) {
    const j = J_, p = T0 * BPM / 60 * Math.PI + k.i * 0.7, s = Sm(p), c = Cm(p), h2 = Math.abs(s), b = k.b; j.gF = 1; j.gB = 0.35; let bob = 0.028 * h2, hx = 0, tw = 0, ch = 0, br = 0;
    const brindis = smooth(0.965, 1, Sm(T0 * 0.31 + 0.4));   // de vez en cuando, todas a la vez, brindan
    if (b === 9) {   // sentada en la caseta, siguiendo el ritmo
      const w = s * 0.03; j.hF.set(0.1, 0.09, 0); j.hB.set(-0.1, 0.09, 0); j.kF.set(0.13, 0.12, 0.43); j.kB.set(-0.11, 0.13, 0.43); j.fF.set(0.12, -0.28, 0.46 + 0.05 * s); j.fB.set(-0.1, -0.28, 0.46 - 0.05 * s); j.toeF.set(0.14, -0.33, 0.62 + 0.05 * s); j.toeB.set(-0.12, -0.33, 0.62 - 0.05 * s); j.ch.set(w, 0.55, 0.02); j.fw.set(w * 2, 0, 1).normalize(); j.sF.set(0.18 + w, 0.58 + w * 0.4, 0.02); j.sB.set(-0.18 + w, 0.58 - w * 0.4, 0.02); j.hd.set(w * 1.7, 0.83, 0.04);
      j.aF.set(lerp(0.24, 0.12, brindis) + w, lerp(0.62, 1.12, brindis), lerp(0.34, 0.2, brindis)); j.eF.set(0.33, 0.4, 0.12); j.aB.set(-0.17, 0.2, 0.34); j.eB.set(-0.29, 0.33, 0.1);
    } else {
      const sl = T0 * 0.5 + k.i * 1.9; if (b === 0) { hx = 0.045 * s; tw = 0.16 * s; ch = -0.02 * s; } else if (b === 1) { hx = 0.03 * Sm(p * 2) * 0.6; tw = 0.28 * Sm(p * 0.5); bob = 0.04 * h2; } else if (b === 2) { hx = 0.05 * Sm(p * 0.5); tw = 0.1 * c; bob = 0.022 * (1 + s); } else { hx = 0.035 * s; tw = 0.22 * Sm(p * 0.5 + 1); }
      const paso = 0.05 * Math.max(0, Sm(p * 0.5)), paso2 = 0.05 * Math.max(0, -Sm(p * 0.5)); k.o.position.x = k.x + 0.05 * Sm(sl); k.o.position.z = k.z + 0.05 * Cm(sl * 0.8); k.o.rotation.y = k.a + 0.5 * Sm(sl * 0.6);
      const y = 0.88 - bob, ct = Cm(tw), st = Sm(tw); j.hF.set(0.1 + hx, y + 0.012 * s, 0); j.hB.set(-0.1 + hx, y - 0.012 * s, 0); j.kF.set(0.13 + hx * 0.6, 0.48 + paso * 0.5, 0.07 + bob * 1.8); j.kB.set(-0.13 + hx * 0.6, 0.48 + paso2 * 0.5, 0.07 + bob * 1.8); j.fF.set(0.13, 0.08 + paso, 0); j.fB.set(-0.13, 0.08 + paso2, -0.02); j.toeF.set(0.16, 0.03 + paso * 0.6, 0.16); j.toeB.set(-0.16, 0.03 + paso2 * 0.6, 0.14);
      const Y = y + 0.46; j.ch.set(ch, Y, 0.02); j.fw.set(st, 0, ct); j.sF.set(0.18 * ct + ch, Y + 0.04 - 0.02 * s, 0.02 - 0.18 * st); j.sB.set(-0.18 * ct + ch, Y + 0.04 + 0.02 * s, 0.02 + 0.18 * st); j.hd.set(ch * 1.4 + 0.012 * s, Y + 0.29, 0.05 + 0.012 * h2);
      // F lleva la copa; la otra mano, según el baile
      const cx = b === 1 ? 0.3 : 0.26, cyy = Y + (b === 2 ? 0.34 : 0.08) + 0.03 * h2; j.aF.set(lerp(cx, 0.12, brindis) + ch, lerp(cyy, Y + 0.62, brindis), lerp(0.3, 0.16, brindis)); j.eF.set(0.36, Y - 0.18 + 0.2 * brindis, 0.14);
      if (b === 0) { j.aB.set(-0.3, Y + 0.42 + 0.06 * s, 0.1 + 0.05 * c); j.eB.set(-0.42, Y + 0.16, 0.08); } else if (b === 1) { j.aB.set(-0.34 + 0.06 * s, Y + 0.02 + 0.08 * h2, 0.28); j.eB.set(-0.38, Y - 0.18, 0.06); } else if (b === 2) { j.aB.set(-0.26 - 0.08 * s, Y + 0.5, 0.06); j.eB.set(-0.4, Y + 0.22, 0.06); } else { j.aB.set(-0.24, Y - 0.38, 0.06); j.eB.set(-0.42, Y - 0.2, -0.04); }
    }
    poseHuman(k.h, j); const kn = k.h.LF === false ? k.h.knuckR : k.h.knuckL; if (kn) { kn.getWorldPosition(hv1); k.o.worldToLocal(hv1); k.v.position.copy(hv1); k.v.position.y -= 0.045; k.v.rotation.set(0.12 * s * 0.4, 0, 0.1 * c * 0.4); }
  }
  const FR = ['¡Salud!', '¡Esta canción me encanta!', '¡Qué día más bueno!', '¡Otra, otra!', '¡Sube el volumen!', '¡Viva el verano!', '¡Capitán, a toda vela!'], ALO = ['¡Ven, súbete!', '¡Eh, salta a bordo!', '¡Hola, guapo! ¡Vente a la fiesta!'.replace(', guapo', '')]; let nx = 6, seg = null, st = null;
  function tick(dt, t) {
    const S = KET.S, d = Math.hypot(camera.position.x - S.x, camera.position.z - S.z); if (!go && d < 700 && RIDERS.kai) load(); set.visible = d < 700; const v = d < 170 && !!SRC; if (SRC && d < 260 && L.length < Q.length && (tick.n = (tick.n || 0) + 1) % 10 === 0) crea(L.length);
    const T0 = (Date.now() / 1000) % 86400, s = d < 70; for (const k of L) { if (k.o.visible !== v) k.o.visible = v; if (!v) continue; if (k.sh !== s) { k.sh = s; k.o.traverse(o => { if (o.isMesh) o.castShadow = s && o.material !== vidrio; }); } if (d < 90 || (tick.f = (tick.f || 0) + 1) % 2) posa(k, T0); }
    // de vez en cuando dicen algo
    if (v && L.length === Q.length && d < 45 && GAME.running) { nx -= dt; if (nx < 0) { nx = 7 + Math.random() * 9; seg = L[Math.random() * L.length | 0]; const A = KET.on.v ? FR : Math.random() < 0.5 ? ALO : FR; psSay(seg.lbl, A[Math.random() * A.length | 0], 2.6); } }
    for (const k of L) { const l = k.lbl; if (!l.label) continue; l.lt -= dt; hv1.set(0, k.b === 9 ? 1.15 : 1.95, 0); k.o.localToWorld(hv1); l.label.position.copy(hv1); const e = clamp(camera.position.distanceTo(hv1) / 9, 0.6, 3); l.label.scale.set(3.4 * e, 0.42 * e, 1); l.label.visible = l.lt > 0 && v; }
  }
  return { L, tick, Q, g: set };
})();
window.__FI = FIESTA;
