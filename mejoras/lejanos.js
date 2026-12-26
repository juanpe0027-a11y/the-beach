'use strict';
// LEJANOS: en el móvil, una persona a más de 24 m se dibuja de una vez, no en siete piezas (piel, traje, pelo, ojos, zapatos…).
// Se juntan sus mallas ligeras (las de fluidez.js) en una, con los mismos huesos y el color de cada textura pasado a los vértices.
// Lo que lleva su color dibujado por un programa propio (uniformes, tintes) se queda aparte, tal cual. Lo usa ligero.js justo antes de pintar.
const LEJANOS = (() => {
  const DESDE = 24, NADA = /^(dientes|pestanas|cejas|ojos)$/, SIMPLE = 'onBeforeCompile(){}', info = { hechos: 0, usados: 0 };
  const M = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, side: T.DoubleSide }), hechos = new WeakMap(), fotos = new WeakMap();
  const lista = [], c = new T.Color(), p = new T.Vector3(), n3 = new T.Vector3(), ojo = camera.position;
  let turno = 0, buscado = 0, ocupado = 0;

  // ---- el color de una textura en un punto, sin pasar de 256 de lado
  const ESPERA = {};
  function foto(t) {
    let f = fotos.get(t.image);
    if (f !== undefined) return f;
    const im = t.image, cv = document.createElement('canvas'), w = cv.width = Math.min(256, im.width), h = cv.height = Math.min(256, im.height);
    const lee = q => {
      const x = cv.getContext('2d', { willReadFrequently: true });
      try {
        x.drawImage(q, 0, 0, w, h);
        fotos.set(im, { d: x.getImageData(0, 0, w, h).data, w, h });
      } catch { fotos.set(im, null); }
    };
    // encoger la textura entera tarda: lo hace el navegador por su cuenta, y mientras tanto (ESPERA) la persona se sigue viendo con sus piezas
    fotos.set(im, ESPERA);
    createImageBitmap(im, { resizeWidth: w, resizeHeight: h, resizeQuality: 'medium' }).then(q => { lee(q); q.close(); }, () => lee(im));
    return ESPERA;
  }
  const paso = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  function mechon(u, v, l) {   // cuánto pelo hay en ese punto de la cabeza: lo mismo que peM en pelo.js, sin el grano
    const x = u * 1024, a = Math.abs(v * 1024 - 527), y = v * 1024;
    if (x < 640 || x > 935 || y < 170 || y > 890) return 0;
    const lin = 767 + 84 * paso(42, 134, a) ** 1.5 - x, q = paso(180, 215, a);
    return lerp(paso(-3, 12, lin), (1 - paso(0.03, 0.2, l)) * (1 - paso(lerp(836, 868, q), lerp(856, 925, q), x)), paso(150, 172, a));
  }
  const clave = m => m.customProgramCacheKey().replace(/\|maq\w*$/, '');
  const sirve = o => !Array.isArray(o.material) && [SIMPLE, 'cara', SIMPLE + 'pelo', 'carapelo'].includes(clave(o.material));
  const geo = o => FLU.figuras.get(o)?.g || o.geometry;

  // Cada pieza puede venir comprimida a su propia escala (va escondida en las matrices de sus huesos): esto la pasa a la de la primera
  function ajuste(o, base) {
    if (o === base) return null;
    const m = new T.Matrix4().multiplyMatrices(base.skeleton.boneInverses[0], base.bindMatrix).invert();
    return m.multiply(o.skeleton.boneInverses[0]).multiply(o.bindMatrix);
  }

  function junta(P, L, pelo) {
    const pos = [], nor = [], ind = [], pes = [], col = [], ix = [];
    for (const o of L) {
      const D = ajuste(o, L[0]), N = D && new T.Matrix3().getNormalMatrix(D);
      const g = o.geometry, A = g.attributes, m = o.material, f = m.map && m.map.image ? foto(m.map) : null, I = g.index, ya = new Map(), fin = Math.min(I.count, g.drawRange.count);
      for (let i = 0; i < fin; i++) {
        const j = I.getX(i);
        let n = ya.get(j);
        if (n === undefined) {
          ya.set(j, n = pos.length / 3);
          p.fromBufferAttribute(A.position, j);
          n3.fromBufferAttribute(A.normal, j);
          if (D) {
            p.applyMatrix4(D);
            n3.applyMatrix3(N).normalize();
          }
          pos.push(p.x, p.y, p.z);
          nor.push(n3.x, n3.y, n3.z);
          for (const k of ['getX', 'getY', 'getZ', 'getW']) {
            ind.push(A.skinIndex[k](j));
            pes.push(A.skinWeight[k](j));
          }
          c.copy(m.color);
          if (f) {
            const u = A.uv.getX(j), v = A.uv.getY(j), a = u - Math.floor(u), b0 = v - Math.floor(v), b = m.map.flipY ? 1 - b0 : b0;
            const q = (Math.min(f.h - 1, b * f.h | 0) * f.w + Math.min(f.w - 1, a * f.w | 0)) * 4;
            const e = new T.Color().setRGB(f.d[q] / 255, f.d[q + 1] / 255, f.d[q + 2] / 255, T.SRGBColorSpace);
            c.multiply(e);
            if (pelo && m.name === 'piel') {
              const k = mechon(u, v, 0.3 * e.r + 0.6 * e.g + 0.1 * e.b);
              if (k > 0) c.lerp(new T.Color().copy(pelo).multiplyScalar(0.85), k);
            }
          }
          col.push(c.r, c.g, c.b);
        }
        ix.push(n);
      }
    }
    const G = new T.BufferGeometry(), o = L[0];
    G.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    G.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    G.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    G.setAttribute('skinIndex', new T.Uint16BufferAttribute(ind, 4));
    G.setAttribute('skinWeight', new T.Float32BufferAttribute(pes, 4));
    G.setIndex(ix);
    const s = new T.SkinnedMesh(G, M);
    s.name = 'lejano';
    s.position.copy(o.position);
    s.quaternion.copy(o.quaternion);
    s.scale.copy(o.scale);
    s.frustumCulled = o.frustumCulled;
    if (o.boundingSphere) s.boundingSphere = o.boundingSphere;
    s.receiveShadow = true;
    s.castShadow = L.some(q => q.castShadow);
    s.visible = false;
    s.onBeforeRender = () => {};   // así fluidez.js no lo toma por otra persona
    P.add(s);
    s.bind(o.skeleton, o.bindMatrix);
    info.hechos++;
    return s;
  }

  function mira(P) {   // decide si se dibuja entero o junto
    const q = hechos.get(P), piezas = P.children.filter(o => o.isSkinnedMesh && o.name !== 'lejano');
    if (!piezas.length) return;
    const e = piezas[0].skeleton.bones[0].matrixWorld.elements, d = Math.hypot(e[12] - ojo.x, e[13] - ojo.y, e[14] - ojo.z);
    if (d < (q && q.on ? DESDE - 2 : DESDE)) {
      if (q) q.on = false;
      return;
    }
    const ve = piezas.filter(o => o.visible), pelo = ve.find(o => o.name === 'mechones'), L = ve.filter(o => o !== pelo && !NADA.test(o.material.name) && sirve(o));
    const huesos = L[0]?.skeleton.bones, tri = L.reduce((a, o) => a + (o.geometry.index?.count || 1e6) / 3, 0);
    if (L.length < 2 || pelo && !pelo.userData.color || L.some(o => o.skeleton.bones !== huesos && o.skeleton.bones.some((b, i) => b !== huesos[i]))) {
      if (q) q.on = false;
      return;
    }
    const k = L.map(o => geo(o).uuid + o.material.uuid + o.material.color.getHexString() + (o.material.map?.uuid || '')).join() + (pelo ? pelo.uuid : '');
    if (q && q.k === k) {
      q.on = true;
      return;
    }
    if (q) q.on = false;
    if (L.some(o => o.material.map && o.material.map.image && foto(o.material.map) === ESPERA)) return;   // sus texturas aún se están encogiendo
    if (tri > 9000 || ocupado > 0) return;   // aún no tiene las piezas ligeras, o acaba de hacerse otro
    ocupado = 6;
    if (q) {
      P.remove(q.s);
      q.s.geometry.dispose();
    }
    hechos.set(P, { k, on: true, s: junta(P, L, pelo && pelo.userData.color), fuera: [...L, pelo, ...piezas.filter(o => NADA.test(o.material.name))].filter(Boolean) });
  }
  function tick() {
    ocupado--;
    const t = performance.now();
    if (t - buscado > 3000) {
      buscado = t;
      lista.length = 0;
      const S = new Set();
      for (const [o] of FLU.figuras) if (o.parent) S.add(o.parent);
      lista.push(...S);
    }
    for (let i = 0, n = Math.ceil(lista.length / 10); i < n; i++) {
      const P = lista[turno++ % lista.length];
      if (P.parent) mira(P);
    }
  }
  function pon(ocultos) {   // solo mientras se pinta: ligero.js lo deshace después
    info.usados = 0;
    for (const P of lista) {
      const q = hechos.get(P);
      if (!q || !q.on || !P.visible) continue;
      for (const o of q.fuera) if (o.visible) {
        o.visible = false;
        ocultos.push(o);
      }
      q.s.visible = true;
      info.usados++;
    }
  }
  function quita() {
    for (const P of lista) {
      const q = hechos.get(P);
      if (q) q.s.visible = false;
    }
  }
  MAQ.info.lejanos = info;
  return { info, tick, pon, quita, lista, hechos, foto };
})();
