'use strict';
// =====================================================================================
//  LAS CHICAS: tres personajes para elegir en el menú (policía, en bañador y con neopreno) y las que juegan al vóley en biquini.
//  Todas adultas e inventadas. El cuerpo sale de modelos que ya están en el juego: fiesta.glb (bañador y biquini, con tres peinados) y
//  kitera.glb (traje largo). Se descargan la primera vez que hacen falta: hasta entonces RIDERS.vera, .marina y .noa valen null.
// =====================================================================================
const CHICAS = (() => {
  let SRC = null, pide = false, mal = 0, quiere = null;
  // el cuerpo en bañador (herramientas/fiesta73.py); lo usa también la fiesta del velero
  function modelo() {
    if (!SRC && !pide) {
      pide = true;
      loader.load('fiesta.glb?v=1', q => { SRC = q.scene; }, undefined, () => {
        mal++;
        setTimeout(() => { pide = false; }, 9000);
      });
    }
    return SRC;
  }
  const VC = { vertexColors: true };
  function gafas(h) {
    const cristal = x => [new T.SphereGeometry(0.027, 12, 8), 0x120f10, [x, 0, 0], [0, 0, 0], [1, 0.8, 0.25]];
    const e = new T.Mesh(mergeParts([cristal(-0.034), cristal(0.034), [new T.BoxGeometry(0.14, 0.006, 0.006), 0x6b4a2a, [0, 0.012, 0]]]), MAT(0xffffff, 0.15, 0.1, VC));
    h.root.updateMatrixWorld(true);
    const q = h.b.Head.getWorldPosition(V3());
    h.root.worldToLocal(q);
    e.position.copy(q).add(V3(0, 0.082, 0.112));
    h.root.add(e);
    h.root.updateMatrixWorld(true);
    h.b.Head.attach(e);
  }
  // w: tr, qué lleva ('banador' o 'biquini'); c, su color; pe y pc, el peinado y su color; tz, la piel; gf, con gafas de sol
  function viste(w) {
    const src = modelo(), h = src && humanoDe(src), quita = [];
    if (!h) return null;
    h.sc.traverse(m => {
      if (!m.isMesh) return;
      const n = m.material.name, pelo = n.startsWith('pelo_');
      if (/^(biquini|banador)$/.test(n) && n !== w.tr || pelo && n !== 'pelo_' + w.pe) {
        quita.push(m);
        return;
      }
      if (n !== 'piel' && n !== w.tr && !pelo) return;
      const M = m.material = m.material.clone();
      if (n === 'piel') M.color.setRGB(...w.tz);
      else if (pelo) {
        M.color.setRGB(...w.pc);
        M.alphaTest = 0.14;
      } else {
        M.color.set(w.c);
        Object.assign(M, { roughness: 0.62, alphaTest: 0.5, side: T.DoubleSide });
      }
    });
    for (const m of quita) m.removeFromParent();
    if (w.gf) gafas(h);
    return h;
  }

  // ---- las tres del menú. La policía va también en RPOLIS (papel.js): hace de policía de verdad
  const TRAJE = { k: 'kitera', sa: 1, t: 'largo', b: [0, 0, 0], b2: [0, 0, 0] }, AZUL = [0.012, 0.02, 0.055], NEGRO = [0.018, 0.02, 0.024];
  const cuerpo = p => (typeof KITERS === 'undefined' ? null : KITERS.cuerpo({ ...TRAJE, ...p }));
  const QUIEN = {
    marina: ['Marina', () => viste({ tr: 'banador', c: 0xd8322a, pe: 'long01', pc: [0.5, 0.28, 0.14], tz: [1, 0.9, 0.82] })],
    noa: ['Noa', () => cuerpo({ l: NEGRO, l2: [0.02, 0.3, 0.32], p: [0.34, 0.19, 0.1] })],
  };
  const agente = () => cuerpo({ l: AZUL, l2: AZUL, p: [0.3, 0.17, 0.09], tz: [0.95, 0.85, 0.78] });
  const es = n => n === 'vera' || n in QUIEN;
  const llega = n => (n === 'marina' ? modelo() : typeof KITERS !== 'undefined' && KITERS.modelo('kitera'));
  // al abrir el juego, si la última vez elegiste a una, su cuerpo se pide con los demás (y si tarda mucho, se sale con otro)
  const antes = n => new Promise(ok => {
    if (!es(n)) return ok();
    const t0 = Date.now(), v = setInterval(() => {
      if (!llega(n) && Date.now() - t0 < 12000) return;
      clearInterval(v);
      ok();
    }, 100);
  });
  // elegida en el menú y todavía descargándose: te la pone en cuanto llega. Con null se deja de esperar
  function espera(n) {
    quiere = n;
    if (!n || espera.v) return;
    espera.v = setInterval(() => {
      if (quiere && !RIDERS[quiere]) return;
      clearInterval(espera.v);
      espera.v = 0;
      if (quiere) setRider(quiere);
    }, 250);
  }
  return { modelo, viste, agente, QUIEN, es, antes, espera, falla: () => mal > 0 };
})();
