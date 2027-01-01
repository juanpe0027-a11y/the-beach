'use strict';
// =====================================================================================
//  LA LUZ DE QUIEN PIDE AYUDA: una columna dorada que sube del agua, como la del ánfora, con su resplandor y unos aros que se abren. Sale en la
//  partida del rescate (rescate-partida.js) y cuando se juega libre (rescate.js). En la partida, si alguien lleva a la víctima, la luz va con ella
//  más baja y del color de su equipo. De lejos se ensancha un poco, para que no se pierda; al llegar encima se apaga y deja ver a la persona.
// =====================================================================================
const RESLUZ = (() => {
  const ORO = 0xffab1f, EQUIPO = [0xff5a4a, 0x4fa3ff], CABEN = 6, ALTA = 34, L = [];
  let G = null;
  const col = canvasTex(64, 256, (c, w, h) => {   // más fuerte abajo y en el centro
    const im = c.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = Math.abs(x / (w - 1) * 2 - 1), v = 1 - y / (h - 1), a = Math.pow(1 - u, 1.6) * Math.pow(1 - v, 0.8) * 0.95 + Math.pow(Math.max(0, 1 - u * 2.4), 1.5) * Math.sqrt(1 - v) * 0.7;
      im.data.set([255, 255, 255, 255 * Math.min(1, a)], (y * w + x) * 4);
    }
    c.putImageData(im, 0, 0);
  });
  const bola = canvasTex(64, 64, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,.95)');
    g.addColorStop(0.3, 'rgba(255,255,255,.4)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, w);
  });
  const mat = (map, blending) => new T.MeshBasicMaterial({ map, color: ORO, transparent: true, depthWrite: false, fog: false, side: T.DoubleSide, blending });
  function nueva() {
    G ||= { p: new T.PlaneGeometry(1, 1).translate(0, 0.5, 0), a: new T.RingGeometry(0.93, 1, 56).rotateX(-Math.PI / 2) };
    const g = new T.Group(), rayo = new T.Mesh(G.p, mat(col, T.NormalBlending)), aros = [0, 1].map(() => new T.Mesh(G.a, mat(null, T.NormalBlending)));
    const luz = new T.Sprite(new T.SpriteMaterial({ map: bola, color: ORO, transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending }));
    for (const o of [rayo, ...aros, luz]) {
      o.renderOrder = 6;
      g.add(o);
    }
    scene.add(g);
    const q = { g, rayo, luz, aros };
    L.push(q);
    return q;
  }
  // a quién hay que alumbrar: [x, z, color, si la lleva alguien]
  const quienes = () => (window.__CAC && CACOS.on ? CACOS.columna() : window.__SOC && SOCO.on ? SOCO.V.filter(v => v && v.s < 2).map(v => (v.s ? [v.x, v.z, EQUIPO[v.e === 1 ? 1 : 0], true] : [v.x, v.z, ORO, false]))
    : vicAll().map(([x, z]) => [x, z, ORO, false]));
  function tick(t) {
    const Q = quienes(), c = camera.position;
    for (let i = 0; i < Math.max(L.length, Math.min(CABEN, Q.length)); i++) {
      const o = L[i] || nueva(), q = Q[i], d = q && Math.hypot(q[0] - c.x, q[1] - c.z);
      o.g.visible = !!q && Number.isFinite(d) && d < 2600;
      if (!o.g.visible) continue;
      const [x, z, color, va] = q, cerca = smooth(5, 26, d), pulso = 0.85 + 0.15 * Math.sin(t * 2.6), alta = va ? 13 : ALTA;
      o.g.position.set(x, 0, z);
      for (const m of [o.rayo, ...o.aros, o.luz]) m.material.color.setHex(color);
      o.rayo.rotation.y = Math.atan2(c.x - x, c.z - z);
      o.rayo.position.y = va ? 2.4 : 0.6;
      o.rayo.scale.set(2.4 + d * 0.026, alta * (1 + d * 0.0012), 1);
      o.rayo.material.opacity = (0.16 + 0.74 * cerca) * pulso;
      o.luz.position.y = va ? 2.6 : 1.5;
      o.luz.scale.setScalar((5 + d * 0.045) * pulso);
      o.luz.material.opacity = 0.25 + 0.55 * cerca;
      o.aros.forEach((a, k) => {
        const f = (t * 0.45 + k / 2) % 1;
        a.visible = !va;
        a.position.y = 0.14;
        a.scale.setScalar(1.2 + f * (5 + d * 0.01));
        a.material.opacity = 0.75 * (1 - f);
      });
    }
  }
  return { tick, get L() { return L; } };
})();
