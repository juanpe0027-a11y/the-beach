'use strict';
// PREVIA: manda a la tarjeta gráfica, poco a poco y antes de que las mires, las piezas que aún no se han dibujado nunca.
// Al llegar a un sitio con muchas cosas (Puerto Siles) se mandaban todas de golpe al girarte: el juego se paraba varias veces.
//  1. se piden los programas de su material. Un mismo material necesita uno distinto si la pieza recibe sombra, se repite, tiene huesos…
//  2. cuando la tarjeta avisa de que están listos (sin quedarse esperando), se dibuja una vez en una imagen diminuta que no se ve
// En el menú de inicio va más deprisa. Se apaga con MAQ.pon(0).
const PREVIA = (() => {
  const CERCA = FLOJO ? 220 : 900, info = { hechas: 0, faltan: 0 }, c = new T.Vector3();
  const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType }), corte = new T.Vector4();
  const intermedia = () => MAQ.est.n > 0 && MAQ.est.ao;   // el móvil dibuja directo en pantalla: sus programas son otros
  let hechas = new WeakMap(), si = false, cola = [], pedidas = [], nuevas = [], espera = 0;
  const clave = o => [].concat(o.material).map(m => m.uuid).join() + o.geometry.uuid;
  const vale = o => {
    if (!o.isMesh || !o.geometry || !o.material || !o.frustumCulled || !o.layers.mask || !o.geometry.attributes.position) return false;
    return !(o.isSkinnedMesh && !o.skeleton) && hechas.get(o) !== clave(o);
  };
  function busca() {   // lo más cercano, al final: se saca de ahí
    // los programas, de todo: la gente y los barcos escondidos hasta que te acercas son los que más paraban el juego
    scene.traverse(o => { if (o.isMesh && o.geometry && o.material && !vistas.has(o)) { vistas.add(o); if (!pedidos.has(tipo(o))) nuevas.push(o); } });
    const L = [], p = riderRoot.position;
    scene.traverseVisible(o => {
      if (!vale(o)) return; const g = o.geometry; let r = 0;
      if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); c.copy(o.boundingSphere.center); r = o.boundingSphere.radius; }
      else { if (!g.boundingSphere) g.computeBoundingSphere(); c.copy(g.boundingSphere.center); r = g.boundingSphere.radius; }
      const d = c.applyMatrix4(o.matrixWorld).distanceTo(p) - r; if (d < CERCA) L.push([d, o]);
    });
    cola = L.sort((a, b) => b[0] - a[0]).map(q => q[1]); info.faltan = cola.length;
  }
  const pedidos = new Set(); let vistas = new WeakSet();
  const tipo = o => [[].concat(o.material).map(m => m.uuid), o.receiveShadow, !!o.isInstancedMesh, !!o.instanceColor, !!o.isSkinnedMesh,
    Object.keys(o.geometry.attributes), !!o.geometry.morphAttributes.position].join();
  function pide(o) {   // devuelve si ha habido que pedir algo
    const k = tipo(o); if (pedidos.has(k)) return false; pedidos.add(k); const H = o.children; o.children = [];
    try { renderer.compile(o, camera, scene); } catch (e) { /* se preparará al dibujar */ } finally { o.children = H; } return true;
  }
  const lista = o => [].concat(o.material).every(m => {
    const P = renderer.properties.get(m).programs; if (!P) return true;
    for (const p of P.values()) if (p.isReady && !p.isReady()) return false;
    return true;
  });
  const luces = [], ojo = camera.clone();   // con otra cámara, las demás mejoras saben que no es la imagen del juego
  function dibuja(L) {
    const hijos = scene.children, cc = L.map(o => o.children), som = renderer.shadowMap.enabled, au = renderer.shadowMap.autoUpdate;
    const nu = renderer.shadowMap.needsUpdate, fondo = scene.background, limpia = renderer.autoClear, antes = renderer.getRenderTarget();
    luces.length = 0; for (const o of hijos) if (o.isLight) luces.push(o);
    try {
      for (const o of L) { o.children = []; o.frustumCulled = false; }
      scene.children = [...luces, ...L]; scene.matrixWorldAutoUpdate = false; scene.background = null;
      renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false; ojo.copy(camera, false); ojo.matrixWorldAutoUpdate = false;
      if (intermedia()) renderer.setRenderTarget(rt);
      else { renderer.getScissor(corte); renderer.autoClear = false; renderer.setScissorTest(true); renderer.setScissor(0, 0, 0, 0); }   // no pinta nada
      renderer.render(scene, ojo);
    } catch (e) { /* ya se dibujará cuando toque */ } finally {
      L.forEach((o, i) => { o.children = cc[i]; o.frustumCulled = true; hechas.set(o, clave(o)); }); info.hechas += L.length;
      scene.children = hijos; scene.matrixWorldAutoUpdate = true; scene.background = fondo;
      if (!intermedia()) { renderer.autoClear = limpia; renderer.setScissorTest(false); renderer.setScissor(corte); }
      renderer.shadowMap.enabled = som; renderer.shadowMap.autoUpdate = au; renderer.shadowMap.needsUpdate = nu; renderer.setRenderTarget(antes);
    }
  }
  function tick() {
    if (!si || document.hidden || PREVIA.para || FLOJO > 1 || !HUMAN) return;   // mientras cargan los personajes, no estorba
    const t0 = performance.now(), jugando = GAME.running && !GAME.paused;
    if (!cola.length && !pedidas.length && !nuevas.length) { if (t0 < espera) return; busca(); espera = t0 + 2500; return; }
    const tope = TELON.puesto() ? 40 : jugando ? 2.5 : 12, queda = () => performance.now() - t0 < tope;
    while (nuevas.length && queda()) { const o = nuevas.shift(); if (o.parent && !(o.isSkinnedMesh && !o.skeleton)) pide(o); }
    while (cola.length && pedidas.length < 400 && queda()) { const o = cola.pop(); if (o.parent && vale(o)) { pedidas.push(o); pide(o); } }
    for (let n = pedidas.length; n > 0 && queda(); n--) {
      const o = pedidas.shift(); if (!o.parent || !vale(o)) continue;
      if (lista(o)) dibuja([o]); else pedidas.push(o);
    }
    info.faltan = cola.length + pedidas.length;
  }
  const f0 = frame; frame = function (ts) {
    const n = renderer.info.render.frame;
    f0(ts);
    if (renderer.info.render.frame !== n) tick();   // si nitidez.js se ha saltado esta imagen, no se toca la pantalla: ya está borrada y saldría en negro
  };
  function olvida() { hechas = new WeakMap(); vistas = new WeakSet(); pedidos.clear(); cola = []; pedidas = []; nuevas = []; espera = 0; }   // la gráfica se ha vaciado: a empezar
  MAQ.al(n => { si = n > 0; }); MAQ.info.previa = info;
  const quedan = () => si && !PREVIA.para && FLOJO < 2 ? cola.length + pedidas.length + nuevas.length : 0;
  return { info, busca, tick, olvida, quedan, para: false };
})();
