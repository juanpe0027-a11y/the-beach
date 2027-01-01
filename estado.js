'use strict';
// =====================================================================================
//  EL ESTADO DE LA PARTIDA: el jugador (R), la pausa y el reloj (GAME), las olas, la costa con sus obstáculos y los mensajes en pantalla.
// =====================================================================================
const GAME = { running: false, paused: false, t: 0, mode: 'kite' };
try { const m = localStorage.getItem('kite-mode'); if (MODES[m]) GAME.mode = m; } catch (e) {}
const R = {
  x: 900, z: -40, y: 0, vy: 0, h: 0, v: 5, s: 1, yaw: 0, state: 'ride', fallT: 0, charge: 0, power: 0.6, turn: 0, yr: 0,
  foil: 0, foilOn: false, air: null, score: 0, twa: 90, lift: 0,
};
function setMode(m) {
  GAME.mode = m;
  kiteBoard.visible = m === 'kite'; wingBoard.visible = m === 'wing';
  KITE.g.visible = KITE.lines.visible = KITE.bar.visible = m === 'kite';
  WING.g.visible = m === 'wing'; supBoard.visible = PADDLE.visible = m === 'sup'; if (WK.none) nude();
  R.foil = 0; R.foilOn = false;
  document.querySelectorAll('#modes .opt').forEach(b => b.classList.toggle('sel', b.dataset.m === m));
  $('modeLbl').textContent = (surfB() ? 'SURF' : foilE() ? 'ELECTROFOIL' : MODES[m].name) + ' · ' + RNAMES[RIDER_NAME].toUpperCase();
  gearSum();
  $('bJump').textContent = MODES[m].knob;
  const lt = $('stL').querySelectorAll('text'), w = m === 'kite' ? 'COMETA' : 'ALA'; lt[1].textContent = w + ' ▶'; lt[3].textContent = '◀ ' + w;
  for (const t of ['grab', 'loop']) document.querySelector(`#tricks [data-t="${t}"]`).hidden = m !== 'kite';
  try { localStorage.setItem('kite-mode', m); } catch (e) {}
}

// ---- LAS OLAS: rompen por un solo lado, en paralelo a la playa, como en un point break. En el Pantalán las crestas salen de la
//      escollera, casi paralelas a la playa, y entran en serie desde fuera; el tubo corre hacia el norte (lo dibujó el usuario en el mapa); en Canet no hay olas (lo pidió el usuario); en el náutico salen de la escollera y corren hacia el sur.
//      Cuántas, cuándo y de qué altura lo pone el azar, pero sale de la hora (Date.now): todos los de la sala ven las mismas a la vez.
//      (x0, z0): donde empieza a romper · (x1, z1): hacia dónde corre · c: velocidad de la ola
//      life: segundos que dura (menos de 51: solo caben cuatro olas a la vez) · fin: en cuántos segundos se deshace al final
const SPOTS = [
  { n: 'EL NÁUTICO', x0: -392, z0: -195, x1: -216, z1: -47.4, c: 3.4, life: 38, w: 9 },   // junto a la escollera, casi paralelas a la playa: donde las pintó en el mapa
  { n: 'EL PANTALÁN', x0: 1722, z0: -92, x1: 1485, z1: 31, c: 3.2, life: 50, w: 9, fin: 9 },   // cerca de la arena y despacio: que se llegue pronto
];
SPOTS.forEach((P, i) => {
  const n = Math.hypot(P.x1 - P.x0, P.z1 - P.z0), v = Math.hypot(P.c, SURF_VP), a = P.c / v, b = SURF_VP / v; P.i = i; P.ux = (P.x1 - P.x0) / n; P.uz = (P.z1 - P.z0) / n; P.len = v * P.life;
  const k = P.ux > 0 ? 1 : -1; P.dx = P.ux * a - P.uz * k * b; P.dz = P.uz * a + P.ux * k * b; P.lx = P.dz; P.lz = -P.dx; P.sd = P.lx * P.ux + P.lz * P.uz > 0 ? 1 : -1;   // la ola entra de lado: lo que avanza más lo que corre la rotura da justo la línea de la playa
  P.s0 = P.x0 * P.dx + P.z0 * P.dz - P.c * SURF_TB; P.l0 = P.x0 * P.lx + P.z0 * P.lz; P.rot = Math.atan2(P.dz, P.dx) - Math.PI / 2;
});   // (lx, lz): a lo largo de la cresta · sd: hacia qué lado de ella corre la rotura
let SPOT = SPOTS[0];   // el que tienes más cerca: solo se dibujan y se surfean sus olas
const WAVES = { on: true, list: [], cyc: 40, last: '', far: 1e9 };   // far: metros hasta las más cercanas
const spotOf = (x, z) => { let b = null, bd = 1e9; for (const P of SPOTS) { const s = clamp((x - P.x0) * P.ux + (z - P.z0) * P.uz, 0, P.len), d = Math.hypot(x - P.x0 - P.ux * s, z - P.z0 - P.uz * s); if (d < bd) { bd = d; b = P; } } return [b, bd]; };
const waveAl = (x, z) => (x * SPOT.lx + z * SPOT.lz - SPOT.l0) * SPOT.sd;   // metros a lo largo de la ola, desde donde empieza a romper
function waveSet(P, cyc) {   // una ola cada trece segundos, de 2,1 a 3,4 m: todas hacen tubo; de cada tres, una es la buena
  const r = k => windRnd(cyc * 3 + P.i, 20 + k), big = Math.floor(r(9) * 3); return [0, 1, 2].map(k => ({ at: cyc * WAVES.cyc + k * 13.33 + r(k) * 1.4 + P.i * 3, amp: k === big ? 2.8 + 0.6 * r(4 + k) : 2.1 + 0.6 * r(4 + k) }));
}
function updateWaves() {
  const [P, far] = spotOf(R.x, R.z); SPOT = P; WAVES.far = far; WAVES.list.length = 0;
  if (WAVES.on) {
    const now = Date.now() / 1000, cyc = Math.floor(now / WAVES.cyc), set = waveSet(P, cyc);
    for (const v of [...waveSet(P, cyc - 2), ...waveSet(P, cyc - 1), ...set]) { const age = now - v.at; if (age >= 0 && age < P.life) WAVES.list.push({ at: v.at, pp: SURF_VP * (age - SURF_TB), t: age, s: P.s0 + P.c * age, amp: v.amp * smooth(0, 1.5, age) * (1 - 0.22 * age / P.life) * (1 - smooth(P.life - (P.fin || 15), P.life, age)) }); }
    // aviso al empezar cada serie, si estás por la zona
    const id = P.i + '/' + cyc; if (set.length && now > set[0].at && now < set[0].at + 3 && WAVES.last !== id) { WAVES.last = id; if (GAME.running && far < 400 && R.state !== 'walk' && !R.sw) say('¡SERIE EN ' + P.n + '!<small>' + set.length + ' olas de ' + Math.max(...set.map(v => v.amp)).toFixed(1).replace('.', ',') + ' m: ponte delante y cógelas</small>', 'info', 2); }
  }
  for (let i = 0; i < 4; i++) {
    const w = WAVES.list[i], A = U.uSwA.value[i], B = U.uSwB.value[i];
    if (w) { A.set(P.dx, P.dz, w.s, w.amp); B.set(-P.l0, P.w, P.sd, w.pp); } else A.w = 0;
  }
}
function waveRide(k, f) {   // la ola te lleva y te sujeta en su cara (k: lo cogido que vas, f: a qué altura de la cara)
  const P = SPOT, wf = swShape(k.w.amp, k.w.pp, P.w, waveAl(R.x, R.z)).wf, m = P.c * k.dt * R.surf + (k.w.s + f * wf - (R.x * P.dx + R.z * P.dz) - P.c * k.dt * R.surf) * clamp(k.dt * 1.1 * R.surf, 0, 1); R.x += P.dx * m; R.z += P.dz * m;
}
const waveTo = H => H.x * SPOT.dx + H.z * SPOT.dz, waveSide = H => Math.sign(H.x * SPOT.lx + H.z * SPOT.lz);   // si vas hacia la playa · hacia qué lado de la ola
// la ola que tienes debajo (en su cara o a punto de cogerla), si la hay
function waveUnder(x, z) {
  let best = null;
  for (const w of WAVES.list) {
    const d = x * SPOT.dx + z * SPOT.dz - w.s, al = waveAl(x, z), a = d / (d > 0 ? swShape(w.amp, w.pp, SPOT.w, al).wf : SPOT.w);
    if (w.amp < 0.6 || al - w.pp > 42 || al - w.pp < -50 || a < -1.3 || a > 2.2) continue;
    if (!best || Math.abs(a - 0.7) < Math.abs(best.a - 0.7)) best = { w, a };
  }
  return best;
}
const wavesBtn = id => { WAVES.on = id === 'on'; };   // solo para las pruebas

// ---- costa y obstáculos (fuera de eso, todo el mar es navegable)
// lo que hay en un punto, si no es mar navegable: la arena («playa»), una escollera, un muelle, el Pantalán…
function solidAt(x, z, mode) {
  const c = groundC(x, z);
  if (c === G_.ROCK) return x < -300 ? 'la escollera del náutico' : x < 700 ? 'el espigón' : 'la escollera del puerto';
  if (c === G_.BASIN && mode === 'moto') { const m = window.__mov && __mov(x, z); return m || (marAt(x, z) === 4 ? 'un barco amarrado' : null); }   // la moto de agua sí anda por dentro del puerto
  if (c === G_.QUAY || c === G_.BUILD || c === G_.BASIN) return x < 0 ? 'el muelle del náutico' : 'el muelle del puerto';
  if (groundH(x, z) > (mode === 'wing' ? -0.4 : -0.25)) return 'playa';
  if (window.__MUE && x > 1500) { const m = MUELLE.enBarco(x, z, 1); if (m) return m; }   // los mercantes, los pesqueros y los yates (muelle.js)
  if (window.__mov) { const m = __mov(x, z); if (m) return m; }   // el velero y las piraguas (velero.js)
  const dx = x - PIER.x, dz = z - PIER.z, u = dx * PIER.ax + dz * PIER.az, v = Math.abs(dx * PIER.az - dz * PIER.ax);   // a lo largo y a lo ancho del Pantalán
  if (mode !== 'kite' && v < 12 && u > 0 && u < PIER.h1 + 2) {   // por debajo se anda a lo largo y a lo ancho: solo estorba cada pilar
    const w = dz * PIER.ax - dx * PIER.az;
    for (const q of PIER.pies) if (Math.abs(q[0] - u) < 0.85 && Math.hypot(q[0] - u, q[1] - w) < 0.85) return 'un pilar del Pantalán';
  } else if (u > PIER.h0 && u < PIER.h1 && v < 11 && Math.abs(((u - PIER.h0 - 5) % 12 + 18) % 12 - 6) < 1.1) return 'un pilar del Pantalán';   // con la cometa, solo entre fila y fila
  if (u > PIER.h1 && u < PIER.h1 + 115) for (const [s, w, r] of PIER.tip) if (Math.hypot(u - s, dz * PIER.ax - dx * PIER.az - w) < r) return s > PIER.h1 + 60 ? 'el faro del Pantalán' : 'la pasarela del Pantalán';
  if (v < 5.4 && u > 15 && u < 850) {
    if (mode === 'kite') for (const q of PIER.bents) if (Math.abs(u - q) < 1.4) return 'un pilar del Pantalán';
    if (u > PIER.slab[0] && u < PIER.slab[1]) return 'el tramo caído del Pantalán';
  }
  return null;
}
// la tabla de remar que toca un pilar del Pantalán lo rodea en vez de quedarse clavada: adónde la aparta
function rodeaPilar(x, z) {
  const dx = x - PIER.x, dz = z - PIER.z, u = dx * PIER.ax + dz * PIER.az, w = dz * PIER.ax - dx * PIER.az;
  for (const [a, b] of PIER.pies) {
    const d = Math.hypot(u - a, w - b);
    if (d > 0.9) continue;
    const n = d < 0.05 ? [1, 0] : [(u - a) / d, (w - b) / d], U = a + n[0] * 0.92, W = b + n[1] * 0.92;
    return [PIER.x + PIER.ax * U - PIER.az * W, PIER.z + PIER.az * U + PIER.ax * W];
  }
  return null;
}
function zoneName(x, z) {
  const on = R.state === 'walk' && groundC(x, z) >= G_.QUAY, off = Math.min(shoreZ(clamp(x, -2500, 1650)), 300) - z;
  { const e = ESPIGON.nombre(x, z); if (e) return e; }
  if (window.__MON && MONTE.dentro(x, z)) return '';   // la montaña no se anuncia
  if (off > 1500 || x < -3600 || x > 3000) return 'MAR ABIERTO';
  if (off > 560) return 'EN MEDIO DE LA BAHÍA';
  if (enCampo(x, z, 5)) return 'CAMPO DE FÚTBOL';
  if (GOLF.dentro(x, z, 2)) return 'MINIGOLF';
  if (CAMPOV.dentro(x, z)) return 'EXPLANADA DE PARAMOTORES';
  if (TRAZO.libre(x, z, 6)) return 'CIRCUITO DE BUGGYS';
  if (MCIR.libre(x, z, 4)) return 'CIRCUITO DE MINIMOTOS';
  if (window.__MUE) { const n = MUELLE.zona(x, z); if (n) return n; }
  if (x < -1840) return 'PLAYA DE ALMARDÀ';
  if (x < -790) return on ? 'PASEO MARÍTIMO · CANET' : 'PLAYA DE CANET';
  if (Math.hypot(x + 426, z + 48) < 45) return 'PLAYA DE PERROS';
  if (x < -330) return 'NÁUTICO · CANET';
  if (x < 345) return 'DESEMBOCADURA DEL PALANCIA';
  if (x < 520) return 'EL ESPIGÓN';
  if (PASEO.zona(x, z)) return 'PASEO DEL PANTALÁN';
  if (x < 1640) return on ? 'PASEO MARÍTIMO · PUERTO' : 'PLAYA DEL PUERTO';
  if (x < 2350) return 'EL PANTALÁN';
  return 'PUERTO COMERCIAL';
}

// ---- mensajes
function say(html, cls = 'clean', sec = 1.8) { const el = $('trick'); el.innerHTML = html; el.className = cls; el.style.opacity = 1; clearTimeout(say.t); say.t = setTimeout(() => el.style.opacity = 0, sec * 1000); }
function msg(t, sec = 0) { const el = $('msg'); el.textContent = t; el.style.opacity = t ? 1 : 0; clearTimeout(msg.t); if (sec) msg.t = setTimeout(() => el.style.opacity = 0, sec * 1000); }
