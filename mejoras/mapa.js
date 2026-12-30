'use strict';
// EL MAPA GRANDE, MÁS CLARO: una lista con cada actividad (nombre, dónde está y a qué distancia) y marcadores con nombre en el mapa.
// Se toca una actividad, en la lista o en el mapa, y sale el botón IR. Tocar cualquier otro punto del mapa te lleva allí, como siempre.
// Los sitios salen de PLACES (viaje.js): si se añade uno nuevo aparece solo; para darle nombre, icono y grupo, una línea en FICHAS.
const MAPA = (() => {
  // [cómo empieza en PLACES, icono, nombre, dónde, qué se hace, grupo]
  const FICHAS = [
    ['Material Puerto', 'kite', 'Kite, wing y electrofoil', 'Playa del Puerto', 'Coge el material en la arena y sal a navegar', 'Agua'],
    ['Material Canet', 'kite', 'Kite, wing y electrofoil', 'Playa de Canet', 'Coge el material en la arena y sal a navegar', 'Agua'],
    ['Tablas de surf', 'surf', 'Surf', 'Playa sur del Puerto', 'Coge una tabla y entra a las olas', 'Agua'],
    ['Tablas Pantalán', 'surf', 'Surf', 'Pantalán', 'Coge una tabla y entra a las olas', 'Agua'],
    ['Olas Pantalán', 'ripple', 'Directo a las olas', 'Pantalán', 'Apareces ya en el agua', 'Agua'],
    ['Olas Náutico', 'ripple', 'Directo a las olas', 'Náutico', 'Apareces ya en el agua', 'Agua'],
    ['Buceo', 'scuba-mask', 'Buceo', 'Náutico', 'Sube a la barca y baja al fondo', 'Agua'],
    ['Motos de agua Náutico', 'jetski', 'Motos de agua', 'Náutico', 'Varios modelos en el muelle', 'Motor'],
    ['Moto de agua Canet', 'jetski', 'Moto de rescate', 'Playa de Canet', 'La moto amarilla de los socorristas', 'Motor'],
    ['Moto de agua Puerto', 'jetski', 'Moto de rescate', 'Playa del Puerto', 'La moto amarilla de los socorristas', 'Motor'],
    ['Barca de wake', 'wake', 'Wakeboard', 'Náutico', 'Llévala tú o haz wake detrás', 'Motor'],
    ['El velero', 'sailboat', 'Velero', 'Náutico', 'Sube a bordo y navega', 'Barcos'],
    ['Zodiac de rescate', 'jetski', 'Zodiac de rescate', 'Náutico', 'Te sube y sales a rescatar', 'Barcos'],
    ['La barca de pesca', 'fish-hook', 'Barca de pesca', 'Náutico', 'Lleva la barca o echa la caña', 'Barcos'],
    ['Vóley Pantalán', 'ball-volleyball', 'Vóley', 'Paseo del Pantalán', 'Dos contra dos, solo o con amigos', 'Tierra'],
    ['Vóley Puerto', 'ball-volleyball', 'Vóley', 'Playa del Puerto', 'Dos contra dos, solo o con amigos', 'Tierra'],
    ['Vóley Canet', 'ball-volleyball', 'Vóley', 'Playa de Canet', 'Dos contra dos, solo o con amigos', 'Tierra'],
    ['Playa de perros', 'dog', 'Playa de perros', 'Junto al Náutico', 'Perros bañándose con su gente', 'Tierra'],
    ['Paseo del Pantalán', 'walk', 'Paseo del Pantalán', 'Puerto', 'Pérgolas, chiringuito y mirador', 'Tierra'],
    ['Campo de fútbol', 'ball-football', 'Fútbol', 'Puerto, junto a la rotonda', 'Elige jugadora: once contra once', 'Tierra'],
    ['Circuito de buggys', 'car-4wd', 'Buggys', 'Desembocadura del Palancia', 'Saltos, barro y crono a tres vueltas', 'Tierra'],
    ['Motos de motocross', 'motorbike', 'Motocross', 'Circuito de buggys', 'Saltos con mortales, whips y trucos', 'Tierra'],
    ['Remolques de Canet', 'trailer', 'Remolques', 'Parking de Canet', 'Zodiac y moto de agua: engánchalas y al mar', 'Motor'],
    ['Varadero', 'crane', 'Grúa del varadero', 'Náutico', 'Llévala tú: saca lanchas del agua y bájalas', 'Tierra'],
    ['Paramotores', 'parachute', 'Paramotores', 'Explanada, detrás del minigolf', 'Sube al carro, da potencia y vuela por todo el mapa', 'Tierra'],
    ['Minigolf', 'golf', 'Minigolf', 'Junto a la playa', 'Nueve hoyos, solo o por turnos', 'Tierra'],
    ['Grúas del puerto', 'crane', 'Grúas del puerto', 'Muelle de carga', 'Descarga el barco y carga los camiones', 'Tierra'],
    ['Puerto pesquero', 'fish', 'Puerto pesquero', 'Dársena pequeña', '', 'Sitios'],
    ['Carpas del puerto', 'crane', 'Carpas del puerto', 'En el muelle del sur', 'La del gancho para bobinas y la de contenedores', 'Sitios'],
    ['Astillero', 'anchor', 'Astillero', 'Junto al puerto pesquero', 'Megayates en seco y el elevador', 'Sitios'],
    ['Escaleras Pantalán', 'ladder', 'Escaleras del Pantalán', 'Pantalán', 'Sube y camina por encima del mar', 'Sitios'],
    ['Playa del Puerto', 'beach', 'Playa del Puerto', '', '', 'Sitios'], ['Playa sur', 'beach', 'Playa sur', 'Puerto', '', 'Sitios'], ['Desembocadura', 'ripple', 'Desembocadura', 'Río Palancia', '', 'Sitios'], ['Náutico', 'anchor', 'Náutico', 'Canet', '', 'Sitios'],
    ['Canet · torre 1', 'beach', 'Canet, torre 1', '', '', 'Sitios'], ['Canet · torre 2', 'beach', 'Canet, torre 2', '', '', 'Sitios'], ['Canet · torre 3', 'beach', 'Canet, torre 3', '', '', 'Sitios'], ['Almardà', 'beach', 'Almardà', '', '', 'Sitios'], ['Mar adentro', 'ripple', 'Mar adentro', '', '', 'Sitios'],
  ], GRUPOS = [['Agua', 'En el agua', '#19b5d8'], ['Motor', 'A motor', '#ff8a2b'], ['Barcos', 'Barcos', '#7b6cf0'], ['Tierra', 'Por tierra', '#e2582a'], ['Sitios', 'Sitios', '#5f7a86']], COLOR = Object.fromEntries(GRUPOS.map(g => [g[0], g[2]]));
  const junto = c => () => { if (PARTIDA.quieto()) return; const d = (c.K.door ? c.K.door[1] : 0.8) + 0.9, q = [1, -1].map(s => [c.x + Math.sin(c.h) * d * s, c.z - Math.cos(c.h) * d * s]).find(p => footOK(...p)) || nearestSpot(c.x + 1.5, c.z + 1.5, footOK, 40); if (!q) return; BIG.was = false; closeMap(); landAt(...q); WK.cy = R.h = Math.atan2(c.z - q[1], c.x - q[0]); };
  function lista() {   // todo lo que hay ahora, con su ficha
    const L = PLACES.map((p, i) => { const f = FICHAS.find(f => p[0].startsWith(f[0])), m = p[0].match(/^(\P{L}+?)\s+(.*)$/u); return { id: 'p' + i, x: p[1], z: p[2], ic: f ? f[1] : 'map-pin', n: f ? f[2] : m ? m[2] : p[0], d: f ? f[3] : '', q: f ? f[4] : '', g: f ? f[5] : m ? 'Agua' : 'Sitios', ir: () => irSitio(i) }; });
    for (const [id, c, ic, n] of [['jeep', JEEP, 'car-4wd', '4x4'], ['quad', CARS.find(c => c.K === QUAD.K), 'quad', 'Quad']]) if (c && !c.who && !(c === CAR && inCar())) L.push({ id, x: c.x, z: c.z, ic, n, d: 'Donde esté aparcado', q: 'Apareces al lado: súbete con el botón naranja', g: 'Tierra', ir: junto(c) });
    return L;
  }

  // ---- la lista
  const css = document.createElement('style'); css.textContent = `
  #bigmap .bmP { display: none; } #bigmap .bmT { display: none; }
  #bigmap .mpL { position: absolute; left: 0; top: 0; bottom: 0; width: calc(270px + env(safe-area-inset-left)); box-sizing: border-box; padding: 0 8px 10px max(10px, env(safe-area-inset-left)); overflow-y: auto; overscroll-behavior: contain; touch-action: pan-y; background: rgba(8,20,30,.93); color: #fff; font: 14px/1.25 system-ui, Arial; scrollbar-width: thin; scrollbar-color: #48606e transparent; }
  .mpL h2 { position: sticky; top: 0; z-index: 1; margin: 0 -8px 0 -10px; padding: calc(12px + env(safe-area-inset-top)) 10px 8px; background: #08141e; font-size: 18px; font-weight: 800; } .mpL h2 small { display: block; font-size: 12px; font-weight: 500; color: #a9bfca; }
  .mpL h3 { margin: 12px 4px 5px; font-size: 13px; font-weight: 700; color: #a9bfca; }
  #bigmap .mpL button { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 48px; margin: 0 0 4px; padding: 5px 8px; text-align: left; white-space: normal; background: rgba(255,255,255,.06); font: inherit; color: #fff; }
  #bigmap .mpL button.si { background: #fff; color: #0d1f2a; } .mpL .ic { flex: none; width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; font-size: 18px; } .mpL .tx { flex: 1; min-width: 0; } .mpL b { display: block; font-size: 15px; font-weight: 700; } .mpL i { font-style: normal; font-size: 12.5px; color: #a9bfca; } .mpL button.si i { color: #46606e; } .mpL .km { flex: none; font-size: 12px; font-variant-numeric: tabular-nums; color: #a9bfca; } .mpL button.si .km { color: #46606e; }
  #bigmap .mpF { position: absolute; bottom: calc(14px + env(safe-area-inset-bottom)); left: calc(282px + env(safe-area-inset-left)); right: max(12px, env(safe-area-inset-right)); max-width: 440px; margin: 0 auto; box-sizing: border-box; display: flex; align-items: center; gap: 12px; padding: 10px 10px 10px 14px; border-radius: 14px; background: #fff; color: #0d1f2a; font: 14px/1.3 system-ui, Arial; box-shadow: 0 6px 24px rgba(0,0,0,.4); } #bigmap .mpF[hidden] { display: none; } .mpF div { flex: 1; min-width: 0; } .mpF b { display: block; font-size: 17px; } .mpF span { color: #46606e; }
  #bigmap .mpF button { flex: none; min-width: 84px; min-height: 50px; border-radius: 10px; background: #ff7a1a; color: #1c0d00; font: 800 19px system-ui, Arial; }
  @media (orientation: portrait) { #bigmap .mpL { top: auto; right: 0; width: auto; height: 42%; border-radius: 16px 16px 0 0; } .mpL h2 { padding-top: 12px; } #bigmap .mpF { left: 12px; bottom: calc(42% + 10px); } }`; document.head.appendChild(css);
  const pan = document.createElement('div'), fic = document.createElement('div'); pan.className = 'mpL'; fic.className = 'mpF'; fic.hidden = true; bigEl.append(pan, fic); pan.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
  let L = [], sel = null, PIN = [], ini = false; const vert = () => innerHeight > innerWidth, dist = o => { const d = Math.hypot(o.x - R.x, o.z - R.z); return d < 30 ? 'Aquí' : d < 995 ? Math.round(d / 10) * 10 + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km'; };
  const libre = () => vert() ? [0, 0, innerWidth, innerHeight * 0.58] : [270, 0, innerWidth - 66, innerHeight];   // el trozo de mapa que no tapa la lista
  const centra = (x, z, k = 1) => { const [a, b, c, d] = libre(); BIG.z = z + ((a + c) / 2 - innerWidth / 2) * BIG.m; BIG.x = x - ((b + d) / 2 - innerHeight / 2) * BIG.m * k; bigClamp(); };
  function pinta() {
    L = lista(); pan.innerHTML = '<h2>¿Adónde vas?<small>Elige aquí o toca el mapa</small></h2>'; for (const [g, t] of GRUPOS) { const F = L.filter(o => o.g === g); if (!F.length) continue; const h = document.createElement('h3'); h.textContent = t; pan.append(h);
      for (const o of F) { const b = document.createElement('button'); b.dataset.id = o.id; b.innerHTML = `<span class="ic" style="background:${COLOR[g]}"></span><span class="tx"><b></b><i></i></span><span class="km"></span>`; b.querySelector('.ic').innerHTML = ICO.svg(o.ic); b.querySelector('b').textContent = o.n; b.querySelector('i').textContent = o.d; b.querySelector('.km').textContent = dist(o); b.onclick = () => elige(o.id, true); pan.append(b); } }
  }
  function elige(id, mueve) {
    sel = id; const o = L.find(o => o.id === id); for (const b of pan.querySelectorAll('button')) { const s = b.dataset.id === id; b.classList.toggle('si', s); if (s && !mueve) b.scrollIntoView({ block: 'nearest' }); }
    fic.hidden = !o; if (!o) { drawBig(); return; } fic.innerHTML = '<div><b></b><span></span></div><button>IR</button>'; fic.querySelector('b').textContent = o.n; fic.querySelector('span').textContent = [o.d, o.q].filter(Boolean).join(' · ') || 'A ' + dist(o); fic.querySelector('button').onclick = () => { if (GAME.running) o.ir(); };
    if (mueve) { BIG.m = Math.min(BIG.m, 1.6); centra(o.x, o.z); } drawBig();
  }

  // ---- los marcadores: los que se pisan se juntan en uno con el número, y al tocarlo se acerca
  const caja = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  function marcas() {
    const g = bigG, W = innerWidth, H = innerHeight, G = []; const orden = [...L].sort((a, b) => (b.id === sel) - (a.id === sel) || (a.g === 'Sitios') - (b.g === 'Sitios'));
    for (const o of orden) { const [u, v] = bigXY(o.x, o.z); if (u < -30 || v < -30 || u > W + 30 || v > H + 30) continue; const q = G.find(q => Math.hypot(q.u - u, q.v - v) < 33); if (q) { if (o.g !== 'Sitios') q.L.push(o); } else G.push({ u, v, L: [o] }); }
    const oc = G.map(q => [q.u - 17, q.v - 17, 34, 34]), choca = c => oc.some(o => c[0] < o[0] + o[2] && c[0] + c[2] > o[0] && c[1] < o[1] + o[3] && c[1] + c[3] > o[1]); PIN = [];
    g.textBaseline = 'middle'; for (const q of G) {
      const o = q.L[0], n = q.L.length, s = q.L.some(o => o.id === sel), r = s ? 20 : 15, sit = o.g === 'Sitios' && n === 1; g.lineWidth = s ? 4 : 2.5; g.strokeStyle = s ? '#c6f432' : '#fff'; g.fillStyle = COLOR[o.g]; g.beginPath(); g.arc(q.u, q.v, sit && !s ? 11 : r, 0, TAU); g.fill(); g.stroke();
      g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = (n > 1 && !s ? '800 15px' : (sit && !s ? 12 : r + 2) + 'px') + ' system-ui, Arial'; if (n > 1 && !s) g.fillText(n, q.u, q.v + 1); else ICO.pinta(g, o.ic, q.u, q.v, sit && !s ? 14 : r + 5);
      const e = s ? L.find(o => o.id === sel) : o, t = n > 1 && !s ? (new Set(q.L.map(o => o.d)).size === 1 && o.d ? o.d : o.n) + ' +' + (n - 1) : e.n; g.font = '700 13px system-ui, Arial'; const w = g.measureText(n > 1 && !s && t.startsWith(o.d || '\0') ? (q.t = o.d + ': ' + n + ' actividades') : (q.t = t)).width + 14;
      const p = [[q.u + r + 4, q.v - 11], [q.u - r - 4 - w, q.v - 11], [q.u - w / 2, q.v + r + 4], [q.u - w / 2, q.v - r - 26]].map(([x, y]) => [x, y, w, 22]).find(c => !choca(c)) || (s ? [q.u + r + 4, q.v - 11, w, 22] : null);
      if (p) { oc.push(p); g.fillStyle = s ? '#c6f432' : 'rgba(8,20,30,.88)'; caja(g, ...p, 6); g.fill(); g.textAlign = 'left'; g.fillStyle = s ? '#0d1f2a' : '#fff'; g.fillText(q.t, p[0] + 7, p[1] + 11.5); } PIN.push({ u: q.u, v: q.v, L: q.L, p });
    } g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  }
  // se engancha a vicDots, lo último que pinta el mapa grande antes de la flecha del jugador: así vale para cualquiera que lo repinte
  const vd = vicDots, sl = Array.prototype.slice; PLACES.slice = function (...a) { return BIG.on && a[0] === 6 ? [] : sl.apply(this, a); };   // los nombres de los sitios los pone este archivo
  vicDots = function (g, ...a) {
    vd(g, ...a); if (g !== bigG || !BIG.on) return;
    if (!ini) { ini = true; sel = null; fic.hidden = true; pinta(); pan.scrollTop = 0; centra(BIG.x, vert() ? BIG.z : Math.min(BIG.z, 40)); setTimeout(drawBig, 0); return; }
    const v = L.find(o => o.id === 'jeep'), w = L.find(o => o.id === 'quad'); if (v) { v.x = JEEP.x; v.z = JEEP.z; } if (w) { const c = CARS.find(c => c.K === QUAD.K); w.x = c.x; w.z = c.z; } marcas();
  };
  new MutationObserver(() => { if (bigEl.hidden) ini = false; }).observe(bigEl, { attributes: true, attributeFilter: ['hidden'] });
  // tocar un marcador o su nombre lo elige; lo demás del mapa sigue llevando directamente
  bigEl.addEventListener('pointerup', e => {
    if (e.target !== bigCv || BIG.pts.size !== 1 || BIG.mv > 9) return; const x = e.clientX, y = e.clientY, q = PIN.find(q => Math.hypot(q.u - x, q.v - y) < 24) || PIN.find(q => q.p && x > q.p[0] && x < q.p[0] + q.p[2] && y > q.p[1] - 6 && y < q.p[1] + q.p[3] + 6); if (!q) return;
    e.stopImmediatePropagation(); BIG.pts.delete(e.pointerId);
    if (q.L.length > 1) { const X = q.L.map(o => o.x), Z = q.L.map(o => o.z), a = Math.max(Math.max(...X) - Math.min(...X), Math.max(...Z) - Math.min(...Z)); if (BIG.m > 0.4 && a > 3) { BIG.m = clamp(Math.min(BIG.m / 2, a / 180), 0.35, 9); centra((Math.max(...X) + Math.min(...X)) / 2, (Math.max(...Z) + Math.min(...Z)) / 2); drawBig(); return; } const k = q.L.findIndex(o => o.id === sel); elige(q.L[(k + 1) % q.L.length].id, false); return; }
    elige(q.L[0].id, false);
  }, true);
  return { lista, elige, get PIN() { return PIN; } };
})();
