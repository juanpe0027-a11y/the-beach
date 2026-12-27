'use strict';
// =====================================================================================
//  LOS COCHES APARCADOS QUE SE PUEDEN COGER: uno de cada cinco de los que hay en las calles (URB.libres, calles.js).
//
//  No caben cientos de coches de verdad, así que hay unos cuantos «huecos» en CARS (LUG), vacíos y escondidos. Al acercarte andando a
//  uno de los que se pueden coger, un hueco toma su sitio, su forma y su color, y el dibujado se quita: a partir de ahí es un coche
//  como los demás (subir, conducir, llevar gente). El que se queda olvidado lejos de todos vuelve a su plaza.
//
//  c.apa = es un hueco · c.pk = la plaza de la que ha salido ({ x, z, h, k: modelo, c: color, us: cuántos lo usan }) o nada si está vacío
//  Por la sala: st.ca = [[número en CARS, n, modelo, color, x, z, rumbo de su plaza]…], solo de los que he usado yo. Con eso los demás
//  sacan el mismo coche en el mismo hueco; dónde está ahora va, como siempre, en st.j y st.cs (compartir.js).
// =====================================================================================
const APARCADOS = (() => {
  const CUANTOS = 14, CERCA = 7, MAR = { x: -2540, z: -370, h: 0 }, LUG = [], POR = new Map(), VISTE = new WeakMap();
  const ficha = (l, w, ax, r, x, y) => ({
    n: 'COCHE', art: 'EL', l, w, ax, tk: w - 0.12, r, seat: [x, y, -0.35], door: [x, w + 0.5], vm: [18, 5, 10], eng: 'coche', ac: 4.4, pl: 3,
  });
  const K = [ficha(2, 0.88, 1.255, 0.315, -0.2, -0.12), ficha(2.25, 0.9, 1.37, 0.325, -0.2, -0.12), ficha(2.18, 0.94, 1.33, 0.36, -0.12, 0.08)];
  // y una bici, la de alguien que se ha caído de ella (PASEANTES.tira): la misma mecánica, pero sin plaza a la que volver
  K.push({ n: 'BICI', art: 'LA', l: 0.85, w: 0.22, ax: 0.52, tk: 0.25, r: 0.33, seat: [0, 0, 0], door: [-0.1, 0.7], vm: [9, 2.5, 5.5], eng: 'patin', muda: true, ac: 2.6,
    bike: true, pie: true, quad: { pose(st, t, c) { PASEANTES.piernas(c.spin * 0.32, 0.43, 0.43); } } });
  const casilla = (x, z) => Math.floor(x / 24) * 10000 + Math.floor(z / 24);
  for (const p of URB.libres) {
    const k = casilla(p.x, p.z);
    p.us = 0;
    if (!POR.has(k)) POR.set(k, []);
    POR.get(k).push(p);
  }
  function busca(x, z, d, si = () => true) {   // la plaza más cercana a menos de d (d < 24)
    let b = null;
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of POR.get(casilla(x + i * 24, z + j * 24)) || []) {
      const e = Math.hypot(p.x - x, p.z - z);
      if (e < d && si(p)) { b = p; d = e; }
    }
    return b;
  }

  // ---- los huecos
  function modelo() {
    const g = new T.Group(), wheels = [0, 1, 2, 3].map(() => { const p = new T.Group(); g.add(p); return p; });
    g.visible = false;
    scene.add(g);
    return { g, wheels, dress(st, spin) {
      if (this.bi) { for (const r of this.bi.ru) r.rotation.z = -spin; this.bi.bi.rotation.z = -spin * 0.32; }
      wheels.forEach((w, i) => { w.rotation.y = i < 2 ? -st : 0; if (w.children[0]) w.children[0].rotation.z = -spin; }); } };
  }
  for (let i = 0; i < CUANTOS; i++) {
    const c = mkCar({ ...MAR }, K[0]);
    Object.assign(c, { m: modelo(), apa: true, hid: true, pk: null, sola: 0, vista: -99 });
    LUG.push(CARS.length);
    CARS.push(c);
  }
  // la carrocería es la misma que la de los aparcados (mejoras/coches.js), con el color ya puesto en la chapa
  function visteBici(c, col) {
    const m = c.m, G = VISTE.get(m) || {}, k = 'b' + col;
    VISTE.set(m, G);
    if (!G[k]) m.g.add((G[k] = { o: PASEANTES.bici(PASEANTES.COLB[col]) }).o);
    for (const j in G) G[j].o.visible = j === k;
    m.wheels.forEach(w => w.clear());
    m.bi = G[k].o;
  }
  function viste(c, k, col) {
    if (k === 3) { visteBici(c, col % 4); return; }
    c.m.bi = null;
    const m = c.m, M = MAQ.autos.modelo(k), G = VISTE.get(m) || {};
    VISTE.set(m, G);
    if (!G[k]) {
      const geo = new T.BufferGeometry(), O = M.cuerpo.attributes;
      for (const a of ['position', 'normal', 'aMat']) geo.setAttribute(a, O[a]);
      geo.setAttribute('color', new T.BufferAttribute(new Float32Array(O.color.array.length), 3));
      const o = new T.Mesh(geo, MAQ.autos.mat);
      o.castShadow = o.receiveShadow = true;
      G[k] = { o, ru: [0, 1, 2, 3].map(i => { const r = new T.Mesh(M.ruedas[i % 2], MAQ.autos.mat); r.castShadow = true; return r; }) };
      m.g.add(o);
    }
    for (const j in G) G[j].o.visible = +j === k;
    const A = G[k].o.geometry.attributes.color, B = M.cuerpo.attributes, t = new T.Color(URB.PC[col]), q = [t.r, t.g, t.b];
    for (let i = 0; i < A.array.length; i++) A.array[i] = B.color.array[i] * lerp(1, q[i % 3], B.aMat.array[i - i % 3]);
    A.needsUpdate = true;
    m.wheels.forEach((w, i) => { w.clear(); w.add(G[k].ru[i]); w.position.set(M.ej[i < 2 ? 0 : 1], M.r, (i % 2 ? 1 : -1) * M.z); });
  }

  // ---- sacar el coche de su plaza y devolverlo
  function pinta(p, fuera) {   // el dibujado, con lo que choca
    if (p.suelto) return;   // en este aparato esa plaza no tiene coche
    MAQ.autos.quita(p.x, p.z, fuera);
    const L = p.au[0], i = L.indexOf(p.au[1]);
    if (fuera && i >= 0) L.splice(i, 1);
    if (!fuera && i < 0) L.push(p.au[1]);
    for (const [x, z] of p.cel) URB.inCell(x, z, fuera ? 1 : 6);
  }
  function pon(c, p) {
    if (c.pk) guarda(c);
    if (!p.us++) pinta(p, true);
    const { x, z, h } = p;
    Object.assign(c, { pk: p, K: K[p.k], hid: false, x, z, h, vh: h, v: 0, st: 0, spin: 0, gas: 0, pit: 0, lean: 0, seat: 0, used: false, who: null, fol: false, tgt: null });
    Object.assign(c, { rx: 0, rzz: 0, dz: 0, dw: 0, sal: null, ap: null, tum: false, bx: 0, bz: 0, bh: 0, off: false, near: [], sola: 0 });
    if (c.n) c.n++;   // lo que cuenten del coche que había antes en este hueco ya no vale
    viste(c, p.k, p.c);
    c.m.g.visible = true;
    const C = CAR;
    CAR = c;
    settleCar(-1);
    CAR = C;
  }
  function guarda(c) {
    const p = c.pk;
    c.pk = null;
    if (p && !--p.us) pinta(p, false);
    Object.assign(c, { ...MAR, hid: true, used: false, who: null, fol: false, tgt: null, v: 0, seat: 0 });
    c.m.g.visible = false;
    if (CAR === c) CAR = JEEP;
  }
  const mio = c => CAR === c && (inCar() || WK.ph === 'steal' || WK.ph === 'pass'), lejos = c => Math.hypot(R.x - c.x, R.z - c.z);
  function hueco() {   // cada uno empieza a buscar por un sitio, para no coincidir con otro jugador
    let s = 0;
    for (const q of String(NET.id || '')) s = (s * 31 + q.charCodeAt(0)) % 9973;
    const L = LUG.map((_, i) => CARS[LUG[(i + s) % CUANTOS]]), nadie = c => !mio(c) && !c.who && GAME.t - c.vista > 6;
    return L.find(c => !c.pk && !c.n) || L.find(c => !c.pk && nadie(c)) || L.find(c => nadie(c) && !c.used && lejos(c) > 14)
      || L.filter(c => nadie(c) && lejos(c) > 60 && SH.solo(c.x, c.z, 60)).sort((a, b) => b.sola - a.sola)[0];
  }

  function bici(x, z, h, col) {   // la de quien se acaba de caer
    const c = hueco();
    if (!c) return null;
    pon(c, { x, z, h, k: 3, c: col, us: 0, suelto: true });
    c.used = true;
    return c;
  }

  // ---- lo que cuentan los demás
  function recibe(id, [i, n, k, col, x, z, h]) {
    const c = CARS[i];
    if (!c || !c.apa || !K[k] || !URB.PC[col] || !(n > 0)) return;
    if (c.pk && Math.hypot(c.pk.x - x, c.pk.z - z) < 0.6) { if (n >= (c.n || 0)) c.vista = GAME.t; return; }
    if (n < (c.n || 0) || n === c.n && c.pk && id > NET.id || WK.ph === 'pass' && CAR === c) return;
    let d = c;
    if (mio(c)) {   // los dos hemos cogido a la vez el mismo hueco con coches distintos: el mío se cambia a otro
      const o = hueco(), a = CARS.indexOf(o);
      if (!o || o === c) return;
      if (o.pk) guarda(o);
      CARS[i] = o;
      CARS[a] = c;
      [c.n, o.n] = [(o.n || 0) + 1, c.n];
      d = o;
    }
    const p = busca(x, z, 0.6, q => q.k === k) || { x, z, h, k, c: col, us: 0, suelto: true };
    for (const j of LUG) { const o = CARS[j]; if (o !== d && o.pk === p && !o.used && !mio(o) && !o.who) guarda(o); }   // ya lo tenía yo sacado, sin tocar
    pon(d, p);
    d.n = Math.min(d.n || 0, n - 1);   // el sitio y quién lo lleva, en SH.tick
    d.vista = GAME.t;
  }
  let espera = 0;
  function tick(dt) {   // antes que SH.tick
    for (const id in NET.peers) { const P = NET.peers[id]; if (SH.live(P) && P.st.ca) for (const e of P.st.ca) recibe(id, e); }
    for (const j of LUG) {   // la bici, tumbada hasta que alguien la levanta
      const c = CARS[j];
      if (!c.pk || !c.K.bike) continue;
      const va = mio(c) || c.who, l = va ? clamp(c.v * c.v * Math.tan(c.st) / (c.K.ax * 2.2) / 9.8, -0.5, 0.5) : c.tum ? 1.25 : -0.13;
      if (va) c.tum = false;
      c.lean = lerp(c.lean, l, clamp(dt * 7, 0, 1));
    }
    if ((espera -= dt) > 0) return;
    const paso = 0.2 - espera;
    espera = 0.2;
    if (GAME.running && R.state === 'walk' && WK.ph === 'free') {
      const p = busca(R.x, R.z, CERCA, q => !q.us), c = p && hueco();
      if (c) pon(c, p);
    }
    for (const j of LUG) {
      const c = CARS[j];
      if (!c.pk) continue;
      if (mio(c) || c.who) { c.sola = 0; continue; }
      c.sola += paso;
      const d = lejos(c), quieto = Math.hypot(c.x - c.pk.x, c.z - c.pk.z) < 1;
      if (c.used ? c.sola > 45 && d > 70 && SH.solo(c.x, c.z, 70) : GAME.t - c.vista > 6 && d > (quieto ? 14 : 60)) guarda(c);
    }
  }
  const r2 = v => Math.round(v * 100) / 100;
  function net() {
    const L = [];
    for (const j of LUG) { const c = CARS[j], p = c.pk; if (p && c.n && !c.who && (c.used || CAR === c && inCar())) L.push([j, c.n, p.k, p.c, r2(p.x), r2(p.z), r2(p.h)]); }
    return L.length ? L : null;
  }
  return { tick, net, busca, pon, guarda, bici, LUG, K };
})();
window.__APA = APARCADOS;
