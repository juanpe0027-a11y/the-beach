'use strict';
// LIGERO: menos órdenes de dibujo, que es lo que frena a los móviles (medido: el procesador, no los puntos de la pantalla).
//  1. en el móvil, una bruma al fondo; lo que queda detrás de ella ya no se dibuja
//     Si el móvil va justo (QUAL.k), la bruma se acerca despacio y se recorta un poco más
//  2. en el móvil, lo que se vería de cuatro o cinco puntos de ancho tampoco, y sus sombras dejan de hacerse antes
//  3. los grupos de cosas repetidas (bancos, coches, árboles…) van en trozos de 512 m: aquí se mira por casillas si hay alguna a la vista
//  4. la gente que tienes lejos cambia de postura una de cada dos o tres veces; si está a la espalda, una de cada ocho
//  5. un coche, un barco o una persona enteros fuera de la vista se saltan de golpe, sin repasar sus piezas tres veces por imagen
// Se apaga con MAQ.pon(0), como el resto de las mejoras.
const LIG = (() => {
  const BRUMA = [260, 1900], JUSTO = [170, 1000], MIN_SOMBRA = IS_MOBILE ? 0.025 : 0, CASILLA = 64, QUIETO = 90;
  const info = { fuera: 0, grupos: 0 }, ojo = camera.position, adelante = V3();
  let MIN = IS_MOBILE ? 0.0065 : 0, cerca = 0, si = false, pintando = false, imagen = 0, lejos = 1e9;

  // ---- 1. la bruma
  function bruma() {
    if (!IS_MOBILE) return;
    if (si) {
      scene.fog.near = lerp(BRUMA[0], JUSTO[0], cerca);
      scene.fog.far = lerp(BRUMA[1], JUSTO[1], cerca);
      MIN = lerp(0.0065, 0.009, cerca);
    }
    lejos = si ? scene.fog.far : 1e9;
  }
  const conBruma = o => (Array.isArray(o.material) ? o.material[0] : o.material)?.fog === true;

  // ---- 3. las casillas de cada grupo: centro, radio y tamaño de la pieza más grande
  const casillas = new WeakMap(), cola = [], v = V3(), e3 = V3(), I = new T.Matrix4(), M = new T.Matrix4();
  function reparte(o) {
    const g = o.geometry, por = new Map();
    if (!g.boundingSphere) g.computeBoundingSphere();
    const { center, radius } = g.boundingSphere;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, M);
      const s = M.getMaxScaleOnAxis();
      if (!s) continue;
      v.copy(center).applyMatrix4(M);
      const k = Math.floor(v.x / CASILLA) + ',' + Math.floor(v.z / CASILLA), r = radius * s;
      let c = por.get(k);
      if (!c) por.set(k, c = { a: e3.copy(v).subScalar(r).clone(), b: e3.copy(v).addScalar(r).clone(), r: 0 });
      c.a.min(e3.copy(v).subScalar(r));
      c.b.max(e3.copy(v).addScalar(r));
      c.r = Math.max(c.r, r);
    }
    return [...por.values()].map(c => ({ x: (c.a.x + c.b.x) / 2, y: (c.a.y + c.b.y) / 2, z: (c.a.z + c.b.z) / 2, R: c.a.distanceTo(c.b) / 2, r: c.r }));
  }
  function deGrupo(o) {   // sus casillas, o nada si se mueve o aún no están hechas
    let q = casillas.get(o);
    const ver = o.instanceMatrix.version;
    if (!q) casillas.set(o, q = { ver, n: o.count, desde: imagen, L: null, pedido: false });
    if (q.ver !== ver || q.n !== o.count) {
      q.ver = ver;
      q.n = o.count;
      q.desde = imagen;
      q.L = null;
    }
    if (!q.L && !q.pedido && imagen - q.desde > QUIETO) {
      q.pedido = true;
      cola.push([o, q]);
    }
    return q.L;
  }
  function seVe(L, planos, som) {
    const min = som ? MIN_SOMBRA : MIN;
    otra: for (let i = 0; i < L.length; i++) {
      const c = L[i], d = Math.hypot(c.x - ojo.x, c.y - ojo.y, c.z - ojo.z) - c.R;
      if (d > 0 && (c.r < d * min || d > lejos)) continue;
      for (let k = 0; k < 6; k++) {
        const n = planos[k].normal;
        if (n.x * c.x + n.y * c.y + n.z * c.z + planos[k].constant < -c.R) continue otra;
      }
      return true;
    }
    return false;
  }

  // ---- 2. qué se dibuja
  const FP = T.Frustum.prototype, antes = FP.intersectsObject, delSol = sun.shadow.getFrustum();
  FP.intersectsObject = function (o) {
    if (!antes.call(this, o)) return false;
    if (!pintando) return true;
    const som = this === delSol;
    if (o.isInstancedMesh) {
      if (!o.matrixWorld.equals(I)) return true;
      const L = deGrupo(o);
      if (!L || seVe(L, this.planes, som)) return true;
      info.fuera++;
      return false;
    }
    if (!MIN) return true;
    const b = o.boundingSphere || o.geometry.boundingSphere;
    if (!b) return true;
    const w = o.matrixWorld, r = b.radius * w.getMaxScaleOnAxis(), d = v.copy(b.center).applyMatrix4(w).distanceTo(ojo);
    if (r >= d * (som ? MIN_SOMBRA : MIN) && (d - r < lejos || !conBruma(o))) return true;
    info.fuera++;
    return false;
  };
  // ---- 5. los conjuntos. Se buscan poco a poco, unos cuantos objetos por imagen, y su tamaño se vuelve a medir cada vez que toca
  const ocultos = [], conjuntos = new Map(), pila = [], cono = new T.Frustum(), bola = new T.Sphere(), p0 = V3();
  function mide(o) {   // radio desde su origen, o 0 si no se puede tratar como un conjunto
    let r = 0, n = 0, letrero = false, mal = false;
    p0.setFromMatrixPosition(o.matrixWorld);
    o.traverse(h => {
      n++;
      if (h.isLight || h.isInstancedMesh || h.isPoints || h.isMesh && !h.isSkinnedMesh && !h.frustumCulled) mal = true;
      if (h.isSprite) letrero = true;
      if (mal || !(h.isMesh || h.isLine || h.isSprite)) return;
      const b = h.isSprite || h.isSkinnedMesh ? null : h.geometry.boundingSphere;
      if (!b && h.geometry && !h.isSprite && !h.isSkinnedMesh) h.geometry.computeBoundingSphere();
      const g = h.isSprite || h.isSkinnedMesh ? null : h.geometry.boundingSphere, w = h.matrixWorld;
      v.copy(g ? g.center : e3.set(0, 0, 0)).applyMatrix4(w);
      r = Math.max(r, v.distanceTo(p0) + (g ? g.radius * w.getMaxScaleOnAxis() : 2.4));
    });
    return mal || n < 6 || !(r < 45) ? null : { r: r * 1.3 + 2, letrero, n: imagen };
  }
  function busca() {
    if (!pila.length) {
      for (const [o] of conjuntos) if (!enEscena(o)) conjuntos.delete(o);
      pila.push(...scene.children);
    }
    for (let i = 0; i < 12 && pila.length; i++) {
      const o = pila.pop();
      if (!o.children.length || !o.visible || o.isBone) continue;
      const q = o.name === 'juntas' ? null : mide(o);
      if (q) conjuntos.set(o, q);
      else {
        conjuntos.delete(o);
        pila.push(...o.children);
      }
    }
  }
  const enEscena = o => {
    while (o.parent) o = o.parent;
    return o === scene;
  };
  function esconde() {
    if (!IS_MOBILE) return;
    camera.updateMatrixWorld();
    cono.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const [o, q] of conjuntos) {
      if (!o.parent) {
        conjuntos.delete(o);
        continue;
      }
      if (!o.visible) continue;
      const w = o.parent.matrixWorld.elements, p = o.position, c = bola.center;   // la matriz del padre es de la imagen anterior: sobra margen
      c.set(w[0] * p.x + w[4] * p.y + w[8] * p.z + w[12], w[1] * p.x + w[5] * p.y + w[9] * p.z + w[13], w[2] * p.x + w[6] * p.y + w[10] * p.z + w[14]);
      const d = c.distanceTo(ojo) - q.r;
      if (d < 75) continue;   // de cerca, su sombra puede verse aunque él no
      bola.radius = q.r;
      if (cono.intersectsSphere(bola) && (q.letrero || d < lejos && q.r > d * MIN)) continue;
      o.visible = false;
      ocultos.push(o);
    }
    LEJANOS.pon(ocultos);
    info.conjuntos = conjuntos.size;
    info.ocultos = ocultos.length;
  }

  const rr = renderer.render;
  renderer.render = function (s, c) {
    if (!si || s !== scene || c !== camera) return rr.call(this, s, c);
    pintando = true;
    info.fuera = 0;
    esconde();
    try { return rr.call(this, s, c); } finally {
      pintando = false;
      if (IS_MOBILE) LEJANOS.quita();
      for (const o of ocultos) o.visible = true;   // el juego no se entera
      ocultos.length = 0;
    }
  };

  // ---- 4. la gente a la espalda. Los huesos no se vuelven a recorrer en esa imagen (fluidez.js mira «sinVer»)
  const turnos = new WeakMap(), pose = poseHuman;
  let reparto = 0;
  poseHuman = function (h, j) {
    if (si && IS_MOBILE) {
      const e = h.root.matrixWorld.elements, x = e[12] - ojo.x, y = e[13] - ojo.y, z = e[14] - ojo.z, d = Math.hypot(x, y, z);
      if (d > 28) {
        const detras = x * adelante.x + y * adelante.y + z * adelante.z < d * 0.45;
        let n = turnos.get(h) ?? reparto++;
        turnos.set(h, ++n);
        if (n % (detras ? 8 : d > 60 ? 3 : 2)) {
          if (detras) h.b.Hips.sinVer = imagen;
          return;
        }
      }
    }
    pose(h, j);
  };

  const f0 = frame;
  frame = function (ts) {
    imagen++;
    camera.getWorldDirection(adelante);
    if (cola.length) {   // de uno en uno, para no dar un parón
      const [o, q] = cola.shift();
      q.pedido = false;
      if (o.parent && q.ver === o.instanceMatrix.version) {
        q.L = reparte(o);
        info.grupos++;
      }
    }
    if (si && IS_MOBILE && GAME.running) {
      busca();
      LEJANOS.tick();
      const meta = QUAL.k ? 1 : 0;
      if (cerca !== meta) {
        cerca = clamp(cerca + Math.sign(meta - cerca) / 240, 0, 1);
        bruma();
      }
    }
    f0(ts);
  };
  MAQ.al(n => {
    si = n > 0;
    bruma();
  });
  MAQ.info.ligero = info;
  return { info, imagen: () => imagen, casillas };
})();
