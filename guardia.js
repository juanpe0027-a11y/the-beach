'use strict';
// =====================================================================================
//  LA GUARDIA: todo lo que llega de otros jugadores pasa por aquí antes de que el juego lo use.
//  Por qué: en la sala escribe cada uno desde su móvil. Si a uno le falla el juego (o hace el gamberro), a los demás no les puede pasar nada.
//
//  1. ficha(st): deja cada dato con la forma que tiene que tener. Lo que no encaja, fuera; los textos, cortos y sin nada que se pueda leer como código.
//  2. culpa(id, e): dibujar a alguien ha fallado. Se le deja de ver un rato y el juego sigue.
//  3. mal(e): ha fallado un fotograma. El juego sigue, y si pasa con gente en la sala se les aparta y van volviendo de uno en uno, para dar con el que lo rompe.
//
//  Al añadir un dato nuevo a la sala, apúntalo en FORMA. Si no está, llega igual, pero solo con la limpieza general. pruebas/sala.mjs avisa si falta alguno
//  y si se ha tocado algo bueno; pruebas/raros.mjs manda datos rotos de todas las clases.
// =====================================================================================
const GUARDIA = (() => {
  // ---- la forma de cada dato. n número · p sitio en el mapa · s texto · m modo · x lo que sea, limpio
  //      lista(mínimo, { posición: forma }, forma de las demás (n si no se dice), qué más tiene que cumplir)
  const n = 'n', p = 'p', s = 's', x = 'x', lista = (min, esp = {}, resto = n, si = null) => [min, esp, resto, si], sitio = min => lista(min, { 0: p, 1: p, 2: p }), en = min => lista(min, { 0: p, 1: p });
  const FORMA = {
    n: s, m: 'm', kb: s, fb: s, sb: s, w: s, kd: s, fi: s, sl: s, fq: s,
    no: n, pd: n, pk: n, ps: n, p: n, sc: n, x: p, y: p, z: p, vx: n, vy: n, vz: n, t: n, yw: n, sf: n, tk: n, ai: n, pw: n, v: n, c: n, s: n, hid: n, vd: n, ob: n, cj: n,
    q: lista(4), k: sitio(3), kq: lista(4), wl: sitio(3), wq: lista(4), b: sitio(7), g: sitio(7), wk: lista(7), j: lista(12, { 0: p, 1: p, 2: p }),
    rc: { w: s, kn: n, o: n, t: n },
    ca: lista(0, {}, lista(7, { 4: p, 5: p })),
    cs: lista(0, {}, lista(5, { 3: p, 4: p })), pa: lista(2, { 0: s }), rg: lista(0), vq: lista(2), mx: lista(2), sw: lista(2), mt: lista(2), kj: lista(7, { 1: p, 2: p }), sk: lista(10), sj: lista(3), sn: n, pm: lista(3), ba: lista(4),
    tw: lista(6, { 1: p, 2: p, 6: p, 7: p, 8: p, 18: s }, n, v => v[0] !== 2 || v.length > 12), tb: lista(3, { 3: p, 4: p }),
    pe: lista(8, { 2: p, 3: p, 8: x }), bu: lista(11, { 3: p, 4: p, 5: p }), vl: lista(2, { 1: p, 2: p }, n, v => v[0] === 2 || v.length > 6),
    pc: lista(3, { 1: lista(0, {}, en(3)), 2: lista(0, {}, en(4)) }), ct: lista(4, { 2: lista(0, {}, en(3)), 3: lista(0, {}, en(4)) }),
    vi: lista(7, { 0: p, 1: p, 7: p, 8: p }),
    tv: lista(0, {}, lista(2, { 1: s, 2: x }, x)), iv: lista(0, {}, lista(3, { 1: s, 2: s, 3: x })), eq: lista(2, { 0: s }),
    bg: lista(4, { 4: s }), mr: lista(5), dr: lista(5), fu: lista(8), fj: lista(20), gb: lista(1), hb: lista(1), gr: lista(6), hr: lista(6), gv: lista(4), hv: lista(4), cr: lista(5), cz: lista(5),
    gs: lista(1), vg: lista(7), vj: en(6), te: lista(5, { 1: s }), vo: lista(3), mg: lista(4, { 3: 'j' }), ho: n,
    an: en(2), ap: sitio(6), rm: lista(0, {}, lista(6, { 3: p, 4: p })), pu: lista(8), tf: lista(3), ra: lista(3),
  };
  const LARGO = { n: 16, fq: 200 }, MODOS = ['kite', 'wing', 'sup'], TOPE = 2000;   // TOPE: cuántas cosas caben en una lista
  const info = { limpias: 0, quitado: {}, vetos: 0, errores: 0, apartes: 0, porque: '' };
  let cambia = false;   // si la ficha que se está mirando traía algo que no debía

  // ---- 1. la limpieza
  function texto(v, max = 60) {
    // sin < > " no se puede colar una etiqueta en lo que se escribe en pantalla, y «constructor» y compañía no son el nombre de nada nuestro
    let t = v.replace(/[\u0000-\u001f\u007f<>"]/g, '').slice(0, max);
    if (t in {}) t = '';
    if (t !== v) cambia = true;
    return t;
  }
  function numero(v, max = 1e13) {
    const q = Number.isFinite(v) ? Math.min(max, Math.max(-max, v)) : 0;
    if (q !== v) cambia = true;
    return q;
  }
  function general(v, hondo = 0) {   // de lo que no se sabe la forma: solo que no haga daño
    if (typeof v === 'number') return numero(v);
    if (typeof v === 'string') return texto(v, 200);
    if (typeof v === 'boolean' || v === null) return v;
    if (hondo > 4 || typeof v !== 'object') { cambia = true; return null; }
    if (Array.isArray(v)) return v.slice(0, TOPE).map(q => general(q, hondo + 1));
    const o = {};
    for (const k of Object.keys(v).slice(0, 80)) if (!(k in {})) o[k] = general(v[k], hondo + 1);
    return o;
  }
  function escrito(v) {   // un texto que lleva datos dentro (minigolf.js): se limpia lo de dentro
    if (typeof v !== 'string' || v.length > 8000) return v === '' ? '' : undefined;
    if (!v) return v;
    try {
      const antes = cambia, dentro = JSON.parse(v);
      cambia = false;
      const q = general(dentro), igual = !cambia;
      cambia ||= antes;
      return igual ? v : JSON.stringify(q);
    } catch { return undefined; }
  }
  // undefined: no vale
  function da(f, v, max) {
    if (f === 'x') return general(v);
    if (f === 'n' || f === 'p') return typeof v === 'number' ? numero(v, f === 'p' ? 1e5 : 1e13) : typeof v === 'boolean' ? v : undefined;
    if (f === 's') return typeof v === 'string' ? texto(v, max) : undefined;
    if (f === 'm') return MODOS.includes(v) ? v : undefined;
    if (f === 'j') return escrito(v);
    if (!v || typeof v !== 'object') return undefined;
    if (!Array.isArray(f)) {   // un objeto con sus casillas
      const o = {};
      for (const k in f) if (v[k] != null) { const q = da(f[k], v[k]); if (q === undefined) return undefined; o[k] = q; }
      return o;
    }
    const [min, esp, resto, si] = f;
    if (!Array.isArray(v) || v.length < min || v.length > TOPE || si && !si(v)) return undefined;
    const L = [];
    for (let i = 0; i < v.length; i++) {
      const g = esp[i] || resto, q = da(g, v[i]);
      if (q !== undefined) L.push(q);
      else {
        cambia = true;
        if (Array.isArray(g) && !esp[i]) continue;   // en una lista de listas, la que está mal sobra
        L.push(Array.isArray(g) ? [] : g === 's' || g === 'j' ? '' : 0);
      }
    }
    return L;
  }
  const apunta = k => { info.quitado[k] = (info.quitado[k] || 0) + 1; };
  function ficha(st) {
    if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
    const o = {};
    for (const k of Object.keys(st).slice(0, 120)) {
      if (k in {} || st[k] == null) continue;
      cambia = false;
      const q = Object.hasOwn(FORMA, k) ? da(FORMA[k], st[k], LARGO[k]) : general(st[k]);
      if (q !== undefined) o[k] = q;
      if (q === undefined || cambia) apunta(k);
    }
    // sin esto no se le puede dibujar: cuenta como si estuviera en el menú
    if (o.p && !('x' in o && 'y' in o && 'z' in o && o.q)) { o.p = 0; apunta('p'); }
    o.m ||= 'kite';
    for (const k of ['vx', 'vy', 'vz', 'yw', 'pw', 'v', 'c', 's']) o[k] ??= 0;
    for (const [a, b] of [['k', 'kq'], ['wl', 'wq']]) if (!o[a] !== !o[b]) { delete o[a]; delete o[b]; }   // van a pares
    info.limpias++;
    return o;
  }

  // ---- 2. quién entra
  const CABEN = 40, veto = new Map(), aparte = new Map();   // aparte: los que esperan a volver, con lo último que han mandado
  const ahora = () => performance.now(), clave = id => /^k[a-z0-9]{0,15}$/.test(id);
  function pasa(id, v) {   // lo que vale de lo que ha mandado, o nada
    if (!clave(id) || !v || !v.st) return null;
    const V = veto.get(id);
    if (V && V.t > ahora()) return null;
    if (aparte.has(id)) { aparte.set(id, v); return null; }
    if (!NET.peers[id] && Object.keys(NET.peers).length >= CABEN) return null;
    const st = ficha(v.st);
    return st && { ch: typeof v.ch === 'string' ? texto(v.ch, 20) : '', st };
  }
  function echa(id) {
    try { peerGone(id); } catch (e) { console.warn(e); }
    delete NET.peers[id];
  }
  function culpa(id, e) {
    const V = veto.get(id) || { n: 0 };
    V.n++;
    V.t = ahora() + Math.min(300, 15 * 2 ** V.n) * 1000;   // medio minuto, uno, dos… hasta cinco
    veto.set(id, V);
    info.vetos++;
    info.porque = String(e && e.stack || e);
    echa(id);
    console.warn('Se deja de ver a un jugador un rato: sus datos no se pueden dibujar.', e);
  }
  const sale = id => { aparte.delete(id); };

  // ---- 3. un fotograma que falla no para el juego
  const dichos = new Set();
  let ult = -1e9, seguidos = 0, turno = null, nuestro = -1e9;
  function mal(e) {
    const t = ahora(), q = String(e && e.message || e);
    info.errores++;
    if (!dichos.has(q) && dichos.size < 8) { dichos.add(q); setTimeout(() => { throw e; }); }   // que se vea, pero una sola vez
    seguidos = t - ult < 400 ? seguidos + 1 : 1;
    ult = t;
    if (turno && t - turno.t < 1400 && NET.peers[turno.id]) { const { id } = turno; turno = null; culpa(id, e); return; }
    const L = Object.keys(NET.peers);
    if (seguidos < 2) return;
    if (!L.length) { nuestro = t; return; }   // falla también a solas: no es de nadie de la sala
    if (t - nuestro < 60000) return;
    info.apartes++;
    for (const id of L) { const P = NET.peers[id]; echa(id); aparte.set(id, { ch: P.ch, st: P.st }); }
  }
  setInterval(() => {
    turno = null;
    if (!aparte.size) return;
    if (ahora() - nuestro < 3000) {   // apartarlos no ha servido: que vuelvan todos
      const L = [...aparte];
      aparte.clear();
      for (const [id, v] of L) peerData(id, v);
      return;
    }
    const [id, v] = aparte.entries().next().value;
    aparte.delete(id);
    turno = { id, t: ahora() };
    peerData(id, v);
  }, 1500);

  // ---- un golpe, una detención o una cura solo valen si quien los manda está al lado, y no veinte por segundo
  const hechos = new Map();
  function alcanza(id, que, m, cada = 0.25) {
    const P = NET.peers[id], s = P && P.st, t = ahora() / 1000, k = id + que;
    if (!s || !s.p || window.__EQ && __EQ.mudo(id) || Math.hypot(s.x - R.x, s.z - R.z) > m + (Math.abs(s.v || 0) + Math.abs(R.v || 0)) * 0.6) return false;
    if (t - (hechos.get(k) || -9) < cada) return false;
    hechos.set(k, t);
    return true;
  }
  // ---- tu sitio, tu rumbo, la cámara y los mandos son siempre números: si uno se rompe, se vuelve al último bueno.
  // Sin esto, un solo NaN deja la pantalla en negro hasta recargar.
  const buenos = [], roto = v => typeof v === 'number' && !Number.isFinite(v);
  let ultimo = null, buceo = false;
  function firme() {
    if (!buenos.length) {
      for (const [o, L] of [[R, 'x y z h v'], [WK, 'cy cp sp'], [CAM.pos, 'x y z'], [CAM.look, 'x y z'], [IN.L, 'x y'], [IN.R, 'x y']]) for (const k of L.split(' ')) buenos.push([o, k]);
    }
    if (!buceo && window.__APN) {
      buceo = true;
      for (const k of 'x y z h p cy cp vx vy vz k up dn'.split(' ')) buenos.push([APN.on, k]);
    }
    if (!buenos.some(([o, k]) => roto(o[k]))) {
      if (!ultimo) ultimo = [];
      for (let i = 0; i < buenos.length; i++) ultimo[i] = buenos[i][0][buenos[i][1]];
      return true;
    }
    info.rotos = (info.rotos || 0) + 1;
    buenos.forEach(([o, k], i) => { if (roto(o[k])) o[k] = o === IN.L || o === IN.R || !ultimo || ultimo[i] === undefined ? 0 : ultimo[i]; });
    WK.look = null;
    return false;
  }
  return { FORMA, firme, ficha, texto, numero, pasa, culpa, sale, mal, alcanza, info };
})();
