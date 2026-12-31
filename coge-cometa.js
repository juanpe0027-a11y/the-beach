'use strict';
// =====================================================================================
//  COGER EL MATERIAL DESDE LA COMETA (o el ala) que está en la arena, y no solo desde su tabla
// =====================================================================================
//  Vale para las cometas y las alas de los puestos (base.js) y para las de los grupos de kiters (kiters.js): te acercas a cualquiera que
//  esté tumbada y sale COGER KITE. La de un kiter te la presta con su tabla, que te espera junto a la barra; mientras la llevas no se ve en
//  la arena, y al coger otra cosa vuelve a su sitio. Lo usan nearItem y takeItem (base.js), andar.js y gente.js.
const PRESTA = (() => {
  const CERCA = 4.4, POCO = 0.55;   // hasta dónde llega una cometa desde su centro, y cuánto cuenta cada metro frente a los de una tabla
  const F = new Map();
  const lejos = p => Math.hypot(R.x - p.x, R.z - p.z);
  // la ficha de la cometa de un kiter, como las de los puestos. k: el kiter (gente.js)
  function ficha(k) {
    const id = k.g + '|' + k.n, g = KITERS.G[k.g], [kx, kz] = g.K[k.n], w = WIND.F, B = KITERS.barra(g, k.n, { d: WIND.dir, F: w, E: V3(w.z, 0, -w.x) });
    let it = F.get(id); if (!it) F.set(id, it = { m: 'kite', id: k.p.tabla, id2: '', kd: k.p.cometa, de: id });
    const a = Math.atan2(kz - B.z, kx - B.x) - 0.5, x = B.x, z = B.z;
    const post = [BASE, BASE2].reduce((p, q) => Math.hypot(q.x - x, q.z - z) < Math.hypot(p.x - x, p.z - z) ? q : p);
    return Object.assign(it, { post, x, z, a, wx: x + 0.75, wz: z + 0.1, bx: x + Math.cos(a) * 0.75, bz: z + Math.sin(a) * 0.75,
      ks: { p: V3(kx, groundH(kx, kz), kz), q: COMETAS.qSuelo(w, new T.Quaternion()) } });
  }
  const llevo = () => !WK.none && GAME.mode === 'kite' && BASE.mine && BASE.mine.de;
  const mia = k => !!k.p && llevo() === k.g + '|' + k.n;
  const libre = k => k.tur && k.m === 'kite' && k.on && k.tie && k.V && k.V.kite && k.mm > 1.98 && !mia(k);
  // b: lo más cercano que ya había ({ it, d }) o null. Devuelve lo mismo, contando también las cometas y las alas
  function cerca(b) {
    let it = b && b.it, d = b ? b.d : 2.6; const ve = (i, p) => { const l = lejos(p), q = l * POCO; if (l < CERCA && q < d) { d = q; it = i; } };
    if (Math.abs(R.x - postNear().x) < 90) for (const i of BASE.items) {
      if (!i.g.visible) continue;
      if (i.kt && i.kt.visible) ve(i, i.ks.p); else if (i.m === 'wing') ve(i, { x: i.wx, z: i.wz });
    }
    for (const P of POSTS) if (P.kite && P.ks && P.kite.visible && !P.km.ob) {   // la de siempre: con la primera de sus tablas que quede
      if (lejos(P.ks.p) > CERCA) continue; const i = BASE.items.find(q => q.post === P && q.m === 'kite' && !q.kd && q.g.visible); if (i) ve(i, P.ks.p);
    }
    let k0 = null; for (const k of GMAR.L) if (libre(k)) { const [x, z] = KITERS.G[k.g].K[k.n], l = lejos({ x, z }); if (l < CERCA && l * POCO < d) { d = l * POCO; k0 = k; } }
    if (k0) it = ficha(k0);
    return it ? { it, d } : null;
  }
  // lo que se tarda en llegar andando a la tabla: antes de esto no la coge
  const plazo = () => 4 + (WK.gear ? lejos(WK.gear) / 2.6 : 0);
  return { cerca, mia, libre, ficha, plazo };
})();
