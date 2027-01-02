'use strict';
// =====================================================================================
//  LOS COCHES DE LA PERSECUCIÓN NO SE ATRAVIESAN (polis y cacos, cacos.js, y las motos de agua de el mercante). Cada uno es una caja girada, con su largo y su
//  ancho; si dos se meten, se separan por donde menos se hayan metido y se reparten el golpe: el que viene más deprisa pierde y el otro gana. Lo que va a lo
//  largo del coche cambia su velocidad; lo que va de lado lo desplaza un poco (rx, rzz: el rebote de jeep.js). Así se empujan, pero nadie se queda clavado.
//    mete(a, b): metros que se ha metido y hacia dónde sale a        paso(dt): una vez por fotograma, cuando ya se han movido todos
//  Al de otro jugador no lo toca nadie más que él: en su móvil se aparta su mitad. Cruzarlo de un toque sigue siendo cosa de toque.js.
// =====================================================================================
const CACHOQ = (() => {
  const es = c => !!(c.cac || c.mer), MIA = 0.04;
  function mete(a, b) {
    let m = 1e9, r = null;
    const X = a.x - b.x, Z = a.z - b.z, g = b.h - a.h, C = Math.abs(Math.cos(g)), S = Math.abs(Math.sin(g));
    for (const [p, q] of [[a, b], [b, a]]) for (const e of [0, 1]) {   // los cuatro lados por los que se puede separar
      const h = p.h + e * Math.PI / 2, u = Math.cos(h), v = Math.sin(h), d = u * X + v * Z;
      const k = (e ? p.K.w + q.K.l * S + q.K.w * C : p.K.l + q.K.l * C + q.K.w * S) - Math.abs(d);
      if (k <= 0) return null;
      if (k < m) { m = k; const s = d < 0 ? -1 : 1; r = [k, u * s, v * s]; }
    }
    return r;
  }
  const yo = c => c === CAR && WK.ph === 'drive', mueve = c => yo(c) || !!c.npc && !c.who;
  const tapa = (c, x, z) => c.K.ski ? solidAt(x, z, 'moto') : yo(c) ? carHit(x, z, c.h) > carHit(c.x, c.z, c.h) : !CACOBOT.pasa(x, z) && CACOBOT.pasa(c.x, c.z);
  function corre(c, x, z) {   // lo que se ha podido apartar, de 0 a 1
    for (const k of [1, 0.5]) if (!tapa(c, c.x + x * k, c.z + z * k)) { c.x += x * k; c.z += z * k; return k; }
    return 0;
  }
  function empuja(c, ux, uz, dv) {   // dv: lo que cambia su velocidad hacia u
    const a = Math.cos(c.h), b = Math.sin(c.h), f = a * ux + b * uz, l = -b * ux + a * uz, v = c.v + f * dv;
    c.v = c.tq ? Math.max(0, v) : v;
    const L = clamp(l * dv, -4, 4);
    c.rx = (c.rx || 0) - b * L; c.rzz = (c.rzz || 0) + a * L; c.rw = c.rw || 0;
    const q = Math.hypot(c.rx, c.rzz);
    if (q > 5) { c.rx *= 5 / q; c.rzz *= 5 / q; }
  }
  const vel = c => [Math.cos(c.vh) * c.v + (mueve(c) && c.rx || 0), Math.sin(c.vh) * c.v + (mueve(c) && c.rzz || 0)];
  const vacio = c => !c.K.ski && !c.npc && !c.who && !yo(c);   // uno sin nadie lo empuja trafico.js, como a cualquier otro
  function par(a, b) {
    const ma = mueve(a), mb = mueve(b);
    if (!ma && !mb || vacio(a) && yo(b) || vacio(b) && yo(a) || Math.abs(a.x - b.x) > 7 || Math.abs(a.z - b.z) > 7) return;
    const r = mete(a, b);
    if (!r) return;
    const [k, ux, uz] = r, m = Math.max(0, k - MIA);
    if (!ma) corre(b, -ux * m, -uz * m);
    else if (!mb) corre(a, ux * m, uz * m);
    else {   // mitad y mitad, y lo que uno no pueda por una pared, el otro
      const q = corre(a, ux * m / 2, uz * m / 2), w = corre(b, -ux * m * (1 - q / 2), -uz * m * (1 - q / 2));
      if (w < 1) corre(a, ux * m * (1 - q / 2) * (1 - w), uz * m * (1 - q / 2) * (1 - w));
    }
    const [ax, az] = vel(a), [bx, bz] = vel(b), vn = (ax - bx) * ux + (az - bz) * uz;
    if (vn >= 0) return;
    const quieto = c => !mueve(c) && !c.who, J = -vn * (quieto(a) || quieto(b) ? 1 : 0.55);   // contra uno aparcado se lleva todo el golpe
    if (ma) empuja(a, ux, uz, J);
    if (mb) empuja(b, -ux, -uz, J);
    if (vn < -2.5 && (yo(a) || yo(b)) && !(CAR.rz > GAME.t)) { CAR.rz = GAME.t + 0.4; sfxThump(60, 0.3, 0.2); sfxBurst(0.2, 1800, 300, 0.12); }
  }
  function paso(dt) {
    const L = CARS.filter(c => es(c) && Math.abs(c.x - R.x) < 400 && Math.abs(c.z - R.z) < 400 && !(c.onT));
    for (const c of L) if ((c.rx || c.rzz) && (c.npc || c.K.ski && yo(c))) {   // el resbalón de lado; el de mi coche lo lleva jeep.js
      if (!corre(c, c.rx * dt, c.rzz * dt)) c.rx = c.rzz = 0;
      const k = Math.exp(-3.6 * dt);
      c.rx *= k; c.rzz *= k;
      if (Math.hypot(c.rx, c.rzz) < 0.15) c.rx = c.rzz = 0;
    }
    for (let v = 0; v < 2; v++) for (let i = 1; i < L.length; i++) for (let j = 0; j < i; j++) par(L[i], L[j]);
  }
  return { es, mete, paso };
})();
