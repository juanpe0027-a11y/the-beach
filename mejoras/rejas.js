'use strict';
// LAS REJAS Y LAS REDES. Pieza de los gráficos nuevos: se carga detrás de plantas.js.
// Las barandillas, las verjas y las redes (tenis, vóley, básquet, porterías) son un dibujo con agujeros. De lejos, cada alambre es más fino que un punto de
// la pantalla: unos puntos lo cogían y otros no, y al moverse parpadeaba o desaparecía a trozos. Aquí, cuanto más lejos, menos se recorta: se ve como un
// velo, igual que en una foto. Solo si la pantalla suaviza los bordes (si no, el velo sería una pared).
const REJAS = (() => {
  const hechas = new Set(), suaviza = renderer.getContext().getContextAttributes().antialias, uSi = { value: 0 };
  // ni hojas, ni pelo, ni ropa, ni banderas: esas tienen su propio arreglo o cambian de dibujo
  const vale = m => m && m.isMeshStandardMaterial && m.map && m.map.isCanvasTexture && m.alphaTest >= 0.3 && !m.transparent && !m.alphaToCoverage && !m.vertexColors &&
    !Object.hasOwn(m, 'onBeforeCompile');
  function arregla(m) {
    hechas.add(m);
    m.alphaToCoverage = true;
    m.onBeforeCompile = s => {
      s.uniforms.uVelo = uSi;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uVelo;').replace('#include <alphatest_fragment>', `
        vec2 pR = vMapUv * vec2(textureSize(map, 0)), xR = dFdx(pR), yR = dFdy(pR);
        float nR = 0.5 * log2(max(1e-6, max(dot(xR, xR), dot(yR, yR)))), aR = diffuseColor.a, wR = max(0.7 * fwidth(aR), 1e-3);
        diffuseColor.a = mix(smoothstep(alphaTest - wR, alphaTest + wR, aR), aR, uVelo * smoothstep(0.8, 2.4, nR));
        if (diffuseColor.a < 0.02) discard;`);
    };
    m.customProgramCacheKey = () => 'reja';
    m.needsUpdate = true;
  }
  function busca() {   // al empezar y de vez en cuando: hay sitios que se montan al acercarse
    if (!suaviza) return;
    scene.traverse(o => {
      if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh) return;   // las repetidas son hojas
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (!hechas.has(m) && vale(m)) arregla(m);
    });
  }
  MAQ.al(n => {
    uSi.value = n > 0 ? 1 : 0;
    if (n > 0) busca();
  });
  setInterval(() => { if (uSi.value && !document.hidden) busca(); }, 9000);
  return { hechas, busca };
})();
