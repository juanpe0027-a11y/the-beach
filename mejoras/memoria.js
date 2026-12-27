'use strict';
// =====================================================================================
//  MEMORIA: que la tarjeta gráfica de los móviles justos (un iPhone X, por ejemplo) no se llene y apague el dibujo.
//   1. MEMO.suelta() borra de la gráfica las piezas y los dibujos que no están al lado: lo que se ve se vuelve a mandar solo, y lo de la otra punta del mapa ya no ocupa.
//      Se llama al llegar a un sitio donde se pasa un buen rato, como el campo de fútbol.
//   2. MEMO.quieta(true) deja de preparar por adelantado lo que hay lejos (previa.js), que es lo que la iba llenando.
//      En los móviles justos (FLOJO, en escenario.js) también se llama al irse lejos.
//   3. si aun así el móvil apaga el dibujo, el juego espera a que vuelva y sigue más ligero; si no vuelve, sale un botón para recargar.
//   5. en los justos, las piezas del mapa guardan la luz y el color en números pequeños: ocupan menos de la mitad y se ven igual
//   4. al salir de Chrome y volver, Android también apaga el dibujo, pero no es por falta de memoria: se repite lo que se había borrado
//      (cielo, nubes, reflejos) y se sigue con la misma calidad.
// =====================================================================================
const MEMO = (() => {
  const info = { sueltas: 0, caidas: 0 }, gl = renderer.getContext();
  let aviso = null, reloj = 0, fuera = -1e9, salida = false;
  // el aviso de que se ha apagado puede llegar al volver; y mientras se está fuera no corre el tiempo para dar por perdido el dibujo
  document.addEventListener('visibilitychange', () => {
    fuera = Date.now();
    if (!document.hidden && gl.isContextLost()) vigila(9000);
  });
  function suelta() {
    if (!IS_MOBILE) return;
    const G = new Set(), X = new Set(), SI = new Set(), v = V3();
    const mete = (o, GG, XX) => {
      if (!o.isMesh || !o.geometry) return;
      GG.add(o.geometry);
      for (const m of [].concat(o.material || [])) for (const k in m) if (m[k] && m[k].isTexture && !m[k].isRenderTargetTexture) XX.add(m[k]);
    };
    // lo que se tiene al lado y todos los vehículos no se sueltan: en algún móvil no volvían a verse
    for (const c of CARS) if (c.m && c.m.g) c.m.g.traverse(o => mete(o, SI, SI));
    riderRoot.traverse(o => mete(o, SI, SI));
    scene.traverse(o => {
      if (!o.isMesh || !o.geometry) return;
      const lejos = o.isInstancedMesh || v.setFromMatrixPosition(o.matrixWorld).distanceTo(riderRoot.position) > 150;
      if (lejos) mete(o, G, X);
      else mete(o, SI, SI);
    });
    for (const q of [...G, ...X]) if (!SI.has(q)) q.dispose();
    info.sueltas++;
  }
  const quieta = v => { PREVIA.para = IS_MOBILE && (v || info.caidas > 0); };
  const quita = () => {
    clearTimeout(reloj);
    if (aviso) aviso.remove();
    aviso = null;
  };
  canvas.addEventListener('webglcontextlost', () => {
    salida = document.hidden || Date.now() - fuera < 6000;
    if (!salida) {
      info.caidas++;
      try { localStorage.setItem('kite-flojo', Date.now()); } catch (e) { /* en privado no deja */ }
      quieta(true);
    }
    quita();
    vigila(salida ? 9000 : 4000);
  });
  function vigila(ms) {
    clearTimeout(reloj);
    reloj = setTimeout(() => {
      if (document.hidden || aviso) return;
      aviso = document.createElement('div');
      aviso.className = 'capa';
      aviso.innerHTML = '<div class="caja"><h2>El móvil se ha quedado sin memoria</h2><p>Cierra otras pestañas o aplicaciones y vuelve a cargar el juego.</p>'
        + '<footer><button class="btn si">Recargar</button></footer></div>';
      aviso.querySelector('button').onclick = () => location.reload();
      document.body.append(aviso);
    }, ms);
  }
  canvas.addEventListener('webglcontextrestored', () => {
    quita();
    if (!salida) {
      QUAL.pr0 = Math.min(QUAL.pr0, 1);   // al volver, con menos resolución
      QUAL.pr = Math.min(QUAL.pr, 1);
      renderer.setPixelRatio(QUAL.pr);
    }
    PREP.m.clear();
    PREP.x.clear();
    PREP.q.length = 0;
    PREVIA.olvida();
    MAQ.rehaz();
    document.getElementById('err').style.display = 'none';
  });
  // las normales, en 1 byte por eje; los colores también, salvo si hay alguno muy oscuro, que cambiaría de tono (2 bytes)
  function aprieta(raiz) {
    const V = new Set();
    let antes = 0, ahora = 0;
    raiz.traverse(o => {
      const g = o.geometry;
      if (!o.isMesh || !g || V.has(g)) return;
      V.add(g);
      if (g.attributes.aMat || g.attributes.position?.count < 200 ||   // los coches (aMat) se repintan: aparcados.js
         Object.keys(g.morphAttributes).length || g.drawRange.count !== Infinity) return;
      for (const k of ['normal', 'color']) {
        const a = g.attributes[k];
        if (!a || a.isInterleavedBufferAttribute || a.itemSize !== 3 || !(a.array instanceof Float32Array) || a.usage !== T.StaticDrawUsage) continue;
        const F = a.array, n = a.count;
        let mal = false, oscuro = false;
        if (k === 'color') for (let i = 0; i < F.length; i++) {
          if (!(F[i] >= 0 && F[i] <= 1)) { mal = true; break; }
          if (F[i] < 0.06 && F[i] > 0.0005) oscuro = true;
        }
        if (mal) continue;
        const N = k === 'normal' ? new Int8Array(n * 4) : oscuro ? new Uint16Array(n * 4) : new Uint8Array(n * 4);
        const e = k === 'normal' ? 127 : oscuro ? 65535 : 255;
        for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) N[i * 4 + j] = Math.round(F[i * 3 + j] * e);
        antes += F.byteLength;
        ahora += N.byteLength;
        g.setAttribute(k, new T.InterleavedBufferAttribute(new T.InterleavedBuffer(N, 4), 3, 0, true));
      }
    });
    info.apretado = [antes, ahora];
  }
  if (FLOJO) aprieta(world);   // antes de la primera imagen: aún no hay nada en la gráfica
  // en los justos, al irse lejos se suelta lo del sitio anterior si ya hay mucho acumulado
  let sx = 0, sz = 0;
  if (FLOJO) setInterval(() => {
    if (!GAME.running || document.hidden || Math.hypot(R.x - sx, R.z - sz) < 500 || renderer.info.memory.geometries < 500) return;
    sx = R.x;
    sz = R.z;
    suelta();
  }, 3000);
  return { suelta, quieta, info, perdida: () => gl.isContextLost() };
})();
