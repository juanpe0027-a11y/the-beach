'use strict';
// FLUIDEZ: lo mismo en pantalla con menos trabajo. Se apaga con MAQ.pon(0), como el resto de las mejoras.
//  1. las piezas sueltas de la ciudad y la playa que nunca se mueven se juntan por material y por zona: cientos de órdenes de dibujo menos
//  2. lo que está quieto o escondido no recalcula su posición en cada imagen
//  3. el tiempo avanza a ritmo parejo aunque las imágenes lleguen con temblor: el coche y la cámara no van a saltitos
//     y la gente que está lejos se dibuja con menos detalle
//  4. el mapa pequeño se repinta 20 veces por segundo, no en cada imagen
const FLU = (() => {
  let si = false; const info = { juntas: 0, bloques: 0, sueltas: 0 };

  // ---- 1. juntar lo quieto
  const LADO = 400, MAXV = 5000, vistas = new WeakSet(), piezas = [], bloques = new T.Group(); bloques.name = 'juntas'; bloques.matrixAutoUpdate = false; scene.add(bloques);
  const veo = o => { for (; o && o !== scene; o = o.parent) if (!o.visible) return false; return o === scene; };
  const firma = g => Object.keys(g.attributes).sort().map(k => { const a = g.attributes[k]; return k + a.itemSize + a.array.constructor.name + (a.normalized ? 'n' : ''); }).join();
  const vale = o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.children.length || o.renderOrder || o.layers.mask !== 1 || !o.frustumCulled || o.customDepthMaterial) return false;
    const m = o.material, g = o.geometry; if (Array.isArray(m) || !m.isMeshStandardMaterial && !m.isMeshLambertMaterial && !m.isMeshBasicMaterial || m.transparent || !m.visible) return false;
    if (o.onBeforeRender !== T.Object3D.prototype.onBeforeRender) return false;
    const p = g.attributes.position; if (!p || p.count > MAXV || g.drawRange.start || g.drawRange.count !== Infinity || Object.keys(g.morphAttributes).length) return false;
    for (const k in g.attributes) { const a = g.attributes[k]; if (a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute || a.usage !== T.StaticDrawUsage) return false; }
    for (let q = o; q !== world; q = q.parent) if (!q || !q.matrixAutoUpdate) return false;   // lo que se puede tirar con el coche lleva su matriz a mano
    return veo(o);
  };
  const v = new T.Vector3(), nm = new T.Matrix3();
  function junta() {
    scene.updateMatrixWorld(); const M = new Map();
    world.traverse(o => {
      if (vistas.has(o) || !vale(o)) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); v.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
      const k = [o.material.uuid, o.castShadow, o.receiveShadow, firma(g), Math.floor(v.x / LADO), Math.floor(v.z / LADO)].join('|'); if (!M.has(k)) M.set(k, []); M.get(k).push(o);
    });
    for (const L of M.values()) {
      if (L.length < 2) continue; let nv = 0, ni = 0; for (const o of L) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
      const g0 = L[0].geometry, G = new T.BufferGeometry(), ix = new (nv > 65535 ? Uint32Array : Uint16Array)(ni); for (const k in g0.attributes) { const a = g0.attributes[k]; G.setAttribute(k, new T.BufferAttribute(new a.array.constructor(nv * a.itemSize), a.itemSize, a.normalized)); }
      const b = new T.Mesh(G, L[0].material); let V = 0, I = 0;
      for (const o of L) {
        const g = o.geometry, n = g.attributes.position.count, W = o.matrixWorld, i0 = I; nm.getNormalMatrix(W);
        for (const k in g.attributes) {
          const a = g.attributes[k], d = G.attributes[k]; if (k !== 'position' && k !== 'normal' && k !== 'tangent') { d.array.set(a.array.subarray(0, n * a.itemSize), V * a.itemSize); continue; }
          for (let i = 0; i < n; i++) { v.fromBufferAttribute(a, i); if (k === 'position') v.applyMatrix4(W); else if (k === 'normal') v.applyMatrix3(nm).normalize(); else v.transformDirection(W); d.setXYZ(V + i, v.x, v.y, v.z); if (k === 'tangent') d.setW(V + i, a.getW(i)); }
        }
        const c = g.index ? g.index.count : n, rev = W.determinant() < 0; for (let i = 0; i < c; i++) { const j = rev && i % 3 ? i + (i % 3 === 1 ? 1 : -1) : i; ix[I++] = V + (g.index ? g.index.getX(j) : j); }
        V += n; vistas.add(o); piezas.push({ o, b, i0, i1: I, m: o.material, P: o.parent, p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), W: o.parent.matrixWorld.clone(), fuera: false });
      }
      G.setIndex(new T.BufferAttribute(ix, 1)); G.computeBoundingSphere(); b.castShadow = L[0].castShadow; b.receiveShadow = L[0].receiveShadow; b.matrixAutoUpdate = false; bloques.add(b); info.bloques++; info.juntas += L.length;
    }
    pon();
  }
  const pon = () => { bloques.visible = si; for (const q of piezas) if (!q.fuera) { q.o.layers.mask = si ? 0 : 1; q.o.matrixAutoUpdate = !si; } if (!si) for (const [o, q] of figuras) suelta1(o, q); };
  // si el juego mueve, esconde o cambia de material una pieza, vuelve a ir por su cuenta para siempre
  const igual = q => { const o = q.o; return o.parent === q.P && o.material === q.m && o.position.equals(q.p) && o.quaternion.equals(q.q) && o.scale.equals(q.s) && q.P.matrixWorld.equals(q.W) && veo(o); };
  let turno = 0; function vigila() {
    const n = Math.ceil(piezas.length / 12); for (let i = 0; i < n; i++) {
      const q = piezas[turno++ % piezas.length]; if (q.fuera || igual(q)) continue;
      q.fuera = true; q.o.layers.mask = 1; q.o.matrixAutoUpdate = true; const x = q.b.geometry.index; x.array.fill(0, q.i0, q.i1); x.needsUpdate = true; info.sueltas++;
    }
  }

  // ---- 2. lo escondido no recalcula su posición hasta que se ve
  const O3 = T.Object3D.prototype, umw = O3.updateMatrixWorld; let pintando = false; const ojo = camera.position;
  O3.updateMatrixWorld = function (f) {
    if (!si || !pintando) return umw.call(this, f);
    if (this.matrixAutoUpdate) this.updateMatrix();
    if (this.matrixWorldNeedsUpdate || f) { if (this.matrixWorldAutoUpdate) { if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); else this.matrixWorld.copy(this.matrix); } this.matrixWorldNeedsUpdate = false; f = true; }
    const H = this.children; for (let i = 0; i < H.length; i++) { const h = H[i]; if (h.visible) { if (h.sinVer === undefined || h.sinVer !== LIG.imagen()) h.updateMatrixWorld(f); } else if (f) h.matrixWorldNeedsUpdate = true; }
  };
  const rr = renderer.render; renderer.render = function (s, c) { pintando = s === scene; try { return rr.call(this, s, c); } finally { pintando = false; } };

  // lo que en pantalla ocuparía 2 o 3 puntos no se dibuja (un pomo a 200 m, por ejemplo)
  const FP = T.Frustum.prototype, io = FP.intersectsObject; FP.intersectsObject = function (o) {
    if (!io.call(this, o)) return false; if (!si || !pintando || o.isInstancedMesh || o.isSkinnedMesh) return true; const b = o.geometry && o.geometry.boundingSphere; if (!b) return true;
    const e = o.matrixWorld.elements, c = b.center, x = e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12] - ojo.x, y = e[1] * c.x + e[5] * c.y + e[9] * c.z + e[13] - ojo.y, z = e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14] - ojo.z;
    const r = b.radius * b.radius * Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10]); return r > (x * x + y * y + z * z) * 2.6e-6;
  };

  // la gente: 40.000 triángulos por persona (piel, ropa, dientes, pestañas…; el pelo ya se aligera solo en pelo.js). De cerca, entera; de lejos, versiones ligeras con los mismos huesos
  // en la pantalla de un móvil, a 5,5 m una persona mide lo que en el ordenador a 9: unos 110 puntos de alto
  const CERCA = IS_MOBILE ? [5.5, 15] : [9, 24], PARTE = [0.3, 0.09], FUERA = { dientes: 4, pestanas: 8, cejas: 22, ojos: 22 }, ligeras = new WeakMap(), figuras = new Map(); let tg = 0, vg = 0, hacer = 0;
  function aligera(g, parte) {   // junta los vértices que caen en la misma casilla y quita los triángulos que se quedan en nada; no copia vértices
    const P = g.attributes.position, N = g.attributes.normal, X = g.index, n = P.count, nt = X.count, c = new Float32Array(n * 3), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], sg = new Uint8Array(n), fino = g.userData.fino ?? 1e9; let L = null;   // fino: de esa altura para arriba (la cara), casillas más pequeñas
    for (let i = 0; i < n; i++) { const q = [P.getX(i), P.getY(i), P.getZ(i)]; for (let k = 0; k < 3; k++) { c[i * 3 + k] = q[k]; lo[k] = Math.min(lo[k], q[k]); hi[k] = Math.max(hi[k], q[k]); } if (N) sg[i] = (N.getX(i) > 0) + (N.getY(i) > 0) * 2 + (N.getZ(i) > 0) * 4; }
    const D = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) || 1;
    for (let e = D / 260; e < D / 12; e *= 1.22) {
      const M = new Map(), r = new Uint32Array(n); for (let i = 0; i < n; i++) { const u = c[i * 3 + 1] > fino ? e * 0.36 : e, k = (((((c[i * 3] - lo[0]) / u | 0) * 1000 + ((c[i * 3 + 1] - lo[1]) / u | 0)) * 1000 + ((c[i * 3 + 2] - lo[2]) / u | 0)) * 8 + sg[i]) * 2 + (u < e ? 1 : 0); const j = M.get(k); if (j === undefined) { M.set(k, i); r[i] = i; } else r[i] = j; }
      L = []; const ya = new Set(); for (let i = 0; i < nt; i += 3) { const a = r[X.getX(i)], b = r[X.getX(i + 1)], d = r[X.getX(i + 2)]; if (a === b || b === d || a === d) continue; const o = [a, b, d].sort((x, y) => x - y), k = (o[0] * n + o[1]) * n + o[2]; if (ya.has(k)) continue; ya.add(k); L.push(a, b, d); } if (L.length <= nt * parte) break;
    }
    const G = new T.BufferGeometry(); for (const k in g.attributes) G.setAttribute(k, g.attributes[k]); G.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(L) : new Uint16Array(L), 1)); G.boundingSphere = g.boundingSphere; G.boundingBox = g.boundingBox; return G;
  }
  const suelta1 = (o, q) => { if (q.lg && o.geometry === q.lg) o.geometry = q.g; q.lg = null; q.n = 0; if (q.oc) { o.layers.mask = 1; q.oc = false; } };
  // quien deja la playa (al Alto Horno, por ejemplo) recupera antes su cuerpo entero: si no, se quedaba con el ligero, y sin ojos, para siempre
  const entera = raiz => raiz.traverse(o => {
    const q = figuras.get(o);
    if (!q) return;
    suelta1(o, q);
    figuras.delete(o);
  });
  function gente() {
    const t = performance.now(); if (t - tg > 3000) { tg = t; scene.traverse(o => { if (o.isSkinnedMesh && o.onBeforeRender === O3.onBeforeRender && !figuras.has(o) && o.layers.mask === 1 && o.geometry.index && o.skeleton) figuras.set(o, { g: o.geometry, n: 0, lg: null, oc: false }); }); for (const [o] of figuras) { let q = o; while (q.parent) q = q.parent; if (q !== scene) { suelta1(o, figuras.get(o)); figuras.delete(o); } } }
    hacer = 1; let i = 0; vg = (vg + 1) % 8; for (const [o, q] of figuras) {
      if (i++ % 8 !== vg) continue; if (o.geometry !== q.g && o.geometry !== q.lg) { q.g = o.geometry; q.n = 0; q.lg = null; } if (!veo(o)) continue;
      const e = o.skeleton.bones[0].matrixWorld.elements, d = Math.hypot(e[12] - ojo.x, e[13] - ojo.y, e[14] - ojo.z), f = FUERA[[].concat(o.material)[0].name];
      if (f) { const oc = d > (q.oc ? f * 0.9 : f); if (oc !== q.oc) { q.oc = oc; o.layers.mask = oc ? 0 : 1; } continue; }
      let n = 0; CERCA.forEach((x, k) => { if (d > (q.n > k ? x * 0.88 : x)) n = k + 1; }); if (n === q.n || q.g.index.count < 1500) continue;
      if (n) { let L = ligeras.get(q.g); if (!L) ligeras.set(q.g, L = []); if (!L[n]) { if (!hacer) continue; hacer = 0; L[n] = aligera(q.g, PARTE[n - 1] * (q.g.userData.fino === undefined ? 1 : 1.6)); } o.geometry = q.lg = L[n]; } else { o.geometry = q.g; q.lg = null; } q.n = n;
    }
  }

  // ---- 3. ritmo parejo: se sigue el reloj de la pantalla, repartiendo el temblor entre varias imágenes
  const gd = clock.getDelta.bind(clock); let sello = 0, ant = 0, med = 0, deuda = 0;
  function paso(real) {
    if (!(real > 0) || real > 0.25) { med = deuda = 0; return real; }
    if (!med) med = real; med += (real - med) * (Math.abs(deuda) > 0.045 ? 0.3 : 0.03); deuda += real - med;
    let d = med; const c = Math.max(-med * 0.08, Math.min(med * 0.08, deuda * 0.04)); d += c; deuda -= c; if (Math.abs(deuda) > 0.1) deuda = 0; return d;
  }
  const f0 = frame; frame = function (ts) { sello = ts || 0; if (si) { vigila(); gente(); prepara1(); } f0(); sello = 0; };
  clock.getDelta = () => { const d = gd(); if (!sello) { ant = 0; return d; } const r = ant ? (sello - ant) / 1000 : d; ant = sello; return si ? paso(r) : d; };

  // ---- 4. el mapa
  const dm = drawMap; let tm = 0; drawMap = function () { const t = performance.now(); if (si && t - tm < (IS_MOBILE ? 95 : 48)) return; tm = t; dm(); };

  // ---- 5. los materiales nuevos se preparan de uno en uno (el juego repasaba la escena entera de golpe cada vez que aparecía uno: un parón)
  const ca = renderer.compileAsync, hechos = new WeakSet(), cola = []; let nc = 0;
  renderer.compileAsync = function (s, c, t) {
    if (!si || s !== scene || !GAME.running) { if (s === scene) scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) if (m) hechos.add(m); }); return ca.call(this, s, c, t); }
    scene.traverse(o => { if (!o.material) return; let n = false; for (const m of [].concat(o.material)) if (m && !hechos.has(m)) { hechos.add(m); n = true; } if (n) cola.push(o); }); return Promise.resolve(s);
  };
  const prepara1 = () => { if (!cola.length || ++nc % 3) return; const o = cola.shift(); if (!o.parent || o.isSkinnedMesh && !o.skeleton) return; const H = o.children; o.children = []; try { renderer.compile(o, camera, scene); } catch (e) {} finally { o.children = H; } };

  // comprobar cada material al prepararlo obliga a esperar a la tarjeta gráfica: solo en las pruebas (?revisa)
  renderer.debug.checkShaderErrors = /[?&]revisa/.test(location.search);

  MAQ.al(n => { si = n > 0; med = deuda = 0; pon(); });
  let veces = 0; const id = setInterval(() => { if (GAME.running && veces) { clearInterval(id); return; } if (document.readyState !== 'complete') return; junta(); if (++veces > 4) clearInterval(id); }, 2500);
  const pronto = () => { junta(); veces = 1; };   // antes de la primera imagen (arranque.js): si no, el parón llegaba ya jugando
  MAQ.info.fluidez = info; return { pronto, info, piezas, bloques, junta, gente, entera, figuras, CERCA, solo: n => { si = n > 0; med = deuda = 0; pon(); } };   // solo(0): apaga esto y deja el resto de las mejoras
})();
