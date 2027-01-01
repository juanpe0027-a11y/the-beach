'use strict';
// =====================================================================================
//  EL MERCANTE, como partida entre dos equipos (partida.js). Desde un portacontenedores, mar adentro, les tiran unos sacos de dinero a los cacos, que esperan
//  en motos de agua (mercante-cine.js). Tienen que llegar al muelle del Náutico, saltar a tierra, coger el 4x4 y llevarlo a un sitio de Puerto City, que les
//  cambian cuando ya están llegando. Los polis van detrás en sus motos y en el Náutico les esperan los coches patrulla.
//
//  Es la misma persecución que polis y cacos, y la lleva cacos.js (quién gana, a quién detienen, la brújula, los mapas). Aquí está lo que cambia: de dónde se
//  sale, por dónde se va en cada tramo, el salto al muelle y los golpes en el agua. El primero cruza la moto; si le vuelven a dar mientras va cruzada, o le dan
//  muy fuerte, vuelca y hay que nadar hasta ella y volver a subirse.
//  Las ocho motos van al final de CARS y solo existen en la página de una partida, como los coches (cacos.js).
// =====================================================================================
const MERC = (() => {
  const INTRO = 20, CINE = 16.6, TOPE = 660, FUERA = 6200, VUELTA = 2.1;
  const K = [{ ...MOTO_K, mv: 29, ma: 9.5, cruza: true }, { ...MOTO_K, mv: 27, ma: 9, cruza: true }];
  const DES = { x0: -595, x1: -581, z: -70, px: -588, pz: -66, pie: -57 };   // el hueco del muelle: donde se para la moto y donde se pisa
  const L = [], vol = new Map();
  if (SALA_P) for (const e of [0, 1]) for (let n = 0; n < 4; n++) {
    const c = mkCar({ x: -900 + L.length * 9, z: FUERA, h: 0 }, K[e]);
    Object.assign(c, { home: { x: c.x, z: c.z, h: 0 }, vy: 0, air: false, lean: 0, say: 0, fold: 0, onT: false, tr2: { x: c.x, z: c.z, h: 0 }, num: n, mer: e ? 'caco' : 'poli',
      m: { g: new T.Group(), wheels: [], swm: new T.Group(), quad: true, dress() {} } });
    L.push(c);
    CARS.push(c);
  }
  const moto = (e, n) => L[e * 4 + n % 4];
  function dibuja1(c) {
    if (c.ya) return c;
    c.ya = true;
    c.m = MERBAR.moto(c.mer === 'caco' ? 1 : 0);
    if (c.mer === 'caco') c.sac = MERBAR.sacos(c.m);
    return c;
  }
  function pon(c, x, z, h) {
    dibuja1(c);
    Object.assign(c, { x, z, h, vh: h, v: 0, st: 0, gas: 0, pit: 0, lean: 0, seat: 0, vy: 0, air: false, off: false, onT: false, tgt: null, tq: null, npc: 0 });
    c.m.g.visible = true;
    settleMoto(-1, c);
    return c;
  }

  // =====================================================================================
  //  EL BARCO: va solo, con el reloj de la partida, y todos lo ven en el mismo sitio. De él cuelga la salida
  // =====================================================================================
  const NAV = 3.2, LX = [9, 4, 14, -1];   // lo que corre, y a qué altura del barco espera cada caco
  const sitio = u => [Math.max(1700, 2962 - NAV * Math.max(0, u)), -1827];
  function salida(e, n, u) {   // u: segundos desde que empieza la escena
    const [x, z] = sitio(u), b = z + MERBAR.P.B / 2;
    if (e) return [x - LX[n % 4] + 26 * (1 - smooth(0, 4.4, u)), b + 7 + 30 * (1 - smooth(0, 4.4, u)) + (n > 1 ? 2.5 : 0), Math.PI];
    return [x + 46 + n * 5 + 240 * (1 - smooth(7.5, 12.4, u)), b + 13 + n * 4, Math.PI + 0.06];
  }
  let caja = null;
  function barco(u) {
    const g = MERBAR.barco(), [x, z] = sitio(u);
    if (!caja) MUELLE.BAR.push(caja = [0, 0, MERBAR.P.L / 2 + 2, MERBAR.P.B / 2 + 0.6, 0, 'el barco mercante']);
    g.visible = true;
    g.position.set(x, 0.12 * Math.sin(GAME.t * 0.5), z);
    g.rotation.x = 0.008 * Math.sin(GAME.t * 0.42);
    [caja[0], caja[1]] = [x, z];
    if (Math.hypot(camera.position.x - x, camera.position.z - z) < 260) for (let i = 0; i < 2; i++) {   // la espuma de la proa y de la popa
      const s = Math.random() < 0.5 ? 1 : -1, pr = Math.random() < 0.6, a = Math.random() * 14;
      emit(x + (pr ? -74 + a : 77), 0.2, z + s * (pr ? 1.5 + a * 0.6 : Math.random() * 8), 1 + Math.random(), 0.6 + Math.random(), s * 1.6, 0.7, 1.3);
    }
  }

  // =====================================================================================
  //  EMPEZAR: todas las motos al lado del barco y los coches esperando en el muelle
  // =====================================================================================
  const PARK = [[[-577, -54], [-577, -49], [-570, -54], [-570, -49]], [[-601, -48], [-605, -48], [-609, -48], [-613, -48]]];   // los 4x4, de cara a la salida
  const aparca = (e, n) => CACOS.pon(CACOS.coche(e, n, e ? 't' : 'p'), ...PARK[e][n % 4], e ? Math.PI / 2 : Math.PI);
  function prepara(D) {
    for (const e of [0, 1]) for (let n = 0; n < Math.max(D.lista(e).length, D.bot && e !== D.mio ? 2 - e : 0); n++) {
      const c = pon(moto(e, n), ...salida(e, n, 0));
      if (c.sac) c.sac.visible = false;
      aparca(e, n);
    }
    barco(0);
  }
  function monta(c) {   // ya sentado en la moto
    MOTO = CAR = c;
    PL.keep = false;
    Object.assign(c, { n: (c.n || 0) + 1, seat: 1, used: true, off: false, ba: null, vy: 0, vh: c.h, p0: [c.x, c.z] });
    [R.x, R.z] = [c.x, c.z];
    Object.assign(WK, { look: null, cy: c.h, camT: 9, press: true });
    setPh('drive');
  }
  function quita() {
    vol.clear();
    if (MERBAR.g) MERBAR.g.visible = false;
    if (caja) { MUELLE.BAR.splice(MUELLE.BAR.indexOf(caja), 1); caja = null; }
    L.forEach((c, i) => {
      if (c.who || c === CAR && inCar()) return;
      Object.assign(c, { x: -900 + i * 9, z: FUERA, v: 0, npc: 0, used: false, tgt: null, tq: null });
      c.m.g.visible = false;
    });
    MERCINE.quita();
  }

  // =====================================================================================
  //  POR DÓNDE SE VA
  // =====================================================================================
  const AGUA = [[-330, -420], [-352, -398], [-356, -294], [-412, -238], [-456, -234], [-484, -222], [-545, -217], [-572, -213], [-590, -196], [-590, -166], [-586, -140],
    [-586, -96], [-588, -68]];
  const TIERRA = [[-601, -36], [-601, -13], [-599, -8], [-594, -5], [-526, -5], [-412, -6]];
  function fino(P, d) {   // un punto cada d metros
    const o = [];
    for (let i = 1; i < P.length; i++) {
      const [a, b] = [P[i - 1], P[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / d));
      for (let j = 0; j < n; j++) o.push([lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n)]);
    }
    o.push(P[P.length - 1]);
    return o;
  }
  const mar = (x, z) => fino([[x, z], ...AGUA], 4);
  function tierra(x, z, k) {   // del aparcamiento del Náutico al sitio k de Puerto City, por la calzada
    const P = CACORUT.ruta(0, k + 1);
    let m = 1e9, i = 0;
    P.forEach((p, j) => { const d = Math.hypot(p[0] + 403.5, p[1] + 10); if (d < m) { m = d; i = j; } });
    return [...fino([[x, z], ...TIERRA, P[i]], 2), ...P.slice(i + 1)];
  }
  // en qué tramo voy: 'mar' en la moto, 'agua' nadando, 'pie' en el muelle y 'tierra' en el coche
  const tramo = () => inCar() ? CAR.K.ski ? WK.ph === 'off' && !CAR.nad ? 'pie' : 'mar' : 'tierra' : WK.ph === 'nado' || groundH(R.x, R.z) < -0.6 ? 'agua' : 'pie';
  const libre = c => !c.who && !c.npc && c.z < 5000, cerca = Q => Q.filter(libre).sort((a, b) => Math.hypot(a.x - R.x, a.z - R.z) - Math.hypot(b.x - R.x, b.z - R.z))[0];
  function miMoto(D, n) {
    const c = moto(D.mio, n);
    return (libre(c) || vol.has(c)) && Math.hypot(c.x - R.x, c.z - R.z) < 60 ? c : cerca(L) || c;
  }
  const miCoche = (D, n) => { const c = CACOS.coche(D.mio, n, D.mio ? 't' : 'p'); return libre(c) ? c : cerca(CACOS.L.filter(q => q.cac === c.cac)) || c; };
  function meta(D, yo) {
    const t = tramo(), c = t === 'agua' ? miMoto(D, yo.n) : t === 'pie' ? miCoche(D, yo.n) : null;
    return c ? [c.x, c.z] : t === 'mar' ? [DES.px, DES.pz] : CACORUT.SITIOS[yo.metas[yo.i]];
  }
  function guia(D, yo, q) {   // la brújula del poli: al caco; si él ya está en tierra, primero al muelle y al coche
    const t = tramo(), enMar = q.c ? q.c.K.ski : groundH(q.x, q.z) < -0.6;
    if (t === 'agua' || !enMar && t !== 'tierra') { const [x, z] = meta(D, yo); return { x, z }; }
    return q;
  }
  const LET = { mar: 'al Náutico', agua: 'sube a la moto', pie: 'coge tu coche', tierra: '' };

  // =====================================================================================
  //  LOS GOLPES EN EL AGUA
  // =====================================================================================
  const cerCam = c => Math.hypot(c.x - camera.position.x, c.z - camera.position.z) < 140;
  function salpica(c, n = 50, f = 1) {
    if (!cerCam(c)) return;
    sfxThump(60, 0.6, 0.35); sfxSplash(0.9 * f);
    const r = a => (Math.random() - 0.5) * a;
    for (let k = 0; k < n; k++) emit(c.x + r(2), 0.4, c.z + r(2), r(8), 2 + Math.random() * 5 * f, r(8), 0.4, 0.9);
  }
  function vuelca(c, lado) {   // la moto se pone boca abajo y se endereza sola
    vol.set(c, { t: 0, s: lado });
    Object.assign(c, { v: 0, tq: null, st: 0, lean: 0, pit: 0, gas: 0, vh: c.h });
    salpica(c, 90, 1.3);
  }
  // me han dado: c, la moto del poli. Devuelve true si me ha volcado
  function dado(c) {
    const f = CACOS.choque(CAR, c), q = CAR.tq, M = CAR, s = Math.sign(-Math.sin(M.h) * (c.x - M.x) + Math.cos(M.h) * (c.z - M.z)) || 1;
    if (!(q && q.t > 0.15) && f < 17) {
      if (!TOQUE.da(c, M)) M.v *= 0.5;
      salpica(M);
      say('¡TE HAN DADO!<small>si te dan otra vez, vuelcas</small>', 'fall', 1.2);
      return false;
    }
    vuelca(M, -s);
    M.npc = 1;   // mientras está boca abajo no se puede subir nadie
    M.seat = 0;
    M.n = (M.n || 0) + 1;
    const x = M.x + Math.sin(M.h) * 1.9 * s, z = M.z - Math.cos(M.h) * 1.9 * s;
    WK.look = null;
    NAD.entra(x, z, Math.atan2(M.z - z, M.x - x), 'HAS VOLCADO<small>súbete a la moto y sigue</small>', 0);
    return true;
  }
  function empuja() {   // que no se metan una dentro de otra
    for (const c of L) {
      if (c === CAR || c.z > 5000) continue;
      const dx = CAR.x - c.x, dz = CAR.z - c.z, d = Math.hypot(dx, dz);
      if (d > 2.1 || d < 0.01) continue;
      const x = CAR.x + dx / d * (2.1 - d) * 0.35, z = CAR.z + dz / d * (2.1 - d) * 0.35;
      if (!solidAt(x, z, 'moto')) { CAR.x = x; CAR.z = z; }
    }
  }
  const enMuelle = (x, z) => x > DES.x0 && x < DES.x1 && z > DES.z && z < -58;
  function salta() {   // al llegar al hueco del muelle, de un salto a tierra
    if (WK.ph !== 'drive' || !CAR.K.ski || !enMuelle(CAR.x, CAR.z) || CAR.air) return;
    CAR.v *= 0.9;
    if (Math.abs(CAR.v) > 7) return;
    Object.assign(CAR, { v: 0, gas: 0, tq: null, off: true, nad: false, p0: [clamp(CAR.x, -594, -582), DES.pie] });
    setPh('off');
    sfxSplash(0.4);
    say(CAR.mer === 'caco' ? '¡AL 4X4!<small>corre: los polis también tienen coche</small>' : '¡AL COCHE PATRULLA!<small>que se te escapa</small>', 'clean', 2.2);
  }

  // =====================================================================================
  //  CADA FOTOGRAMA
  // =====================================================================================
  const ant = new Map();
  function tick(dt, t, u, D, yo) {
    barco(u);
    L.forEach(c => {
      if (!c.ya && (c.who || c.npc)) dibuja1(c);
      if (!c.ya) return;
      const lleva = c.who || c.npc || c === CAR && inCar();
      if (c.m.lamps) c.m.lamps.forEach((m, k) => { m.emissiveIntensity = lleva ? Math.sin(t * 17 + k * Math.PI + c.num) > 0 ? 3.4 : 0.2 : 0.15; });
      // a otro lo han tirado: yo también veo volcar su moto
      const a = ant.get(c);
      if (a && !c.who && !c.npc && a.v > 3 && !enMuelle(c.x, c.z) && !vol.has(c) && c !== CAR && u > INTRO) vuelca(c, 1);
      ant.set(c, c.who ? { v: Math.abs(c.v) } : null);
    });
    if (u < INTRO) return;
    if (inCar() && CAR.K.ski) { empuja(); salta(); }
    const tr = tramo();
    if (tr !== yo.tr) { yo.tr = tr; yo.sin = 0; }   // en cada tramo se empieza a contar de nuevo
    if (!D.mio && !yo.sirena && tramo() === 'tierra') { yo.sirena = true; VID.V.sir = true; }
  }
  function tras(dt) {   // con las motos ya apoyadas en el agua: la vuelta de campana de las que han volcado
    for (const [c, q] of vol) {
      q.t += dt;
      const a = Math.PI * (ease(clamp(q.t / 0.55, 0, 1)) + ease(clamp((q.t - 1.35) / 0.7, 0, 1)));
      c.m.g.quaternion.multiply(AQ.setFromAxisAngle(V3(1, 0, 0), a * q.s));
      c.m.g.position.y -= 0.1 * Math.sin(clamp(q.t / VUELTA, 0, 1) * Math.PI);
      c.m.g.updateMatrixWorld(true);
      if (q.t < VUELTA) continue;
      vol.delete(c);
      if (c.npc === 1 && !CACOBOT.L.some(b => b.c === c)) c.npc = 0;
      salpica(c, 20, 0.5);
    }
  }
  const sir = D => !D.mio && inCar() && CAR.K.ski ? { cars: [CAR] } : null;
  const seco = ([x, z]) => groundH(x, z) > 0.2 ? [x, z] : [DES.px, -47];   // la escena del final, siempre en tierra
  // lo que aguantas parado con un poli al lado: en el agua hay que dar tiempo a volver a subirse
  const aguante = () => ({ mar: 3.2, agua: 7.5, pie: 1.4, tierra: 1 })[tramo()];
  const alcance = () => ({ mar: 8, agua: 8, pie: 3.2, tierra: 9 })[tramo()];
  return { INTRO, CINE, TOPE, DES, L, LX, moto, pon, salida, sitio, prepara, monta, quita, mar, tierra, tramo, meta, guia, dado, vuelca, vol, enMuelle, tick, tras, sir,
    seco, aguante, alcance, aparca, salpica, letra: yo => LET[tramo()] };
})();
