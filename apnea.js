'use strict';
// =====================================================================================
//  SNORKEL Y APNEA: nadando en el mar, o parado con la tabla, te pones unas gafas de bucear (con la ropa de tu personaje) y miras el fondo; con BAJAR te hundes a pulmón. Aguantas un minuto.
//  El fondo se monta alrededor de donde estés (rocas, posidonia, peces) y junto al Pantalán salen sus pilares, con mejillones y peces alrededor.
//  Se dibuja en la escena de fondo.js en lugar de la playa, así que no cuesta más que lo de arriba. Los barcos cercanos se ven por debajo.
//  WK.ph === 'apnea'. En on: x, y, z del cuerpo · h rumbo (avanza hacia sin h, cos h) · p cabeceo · cy, cp hacia dónde miras · tab si has venido con la tabla
// =====================================================================================
const APN = (() => {
  const AIRE = 60, SITIO = 2, FLOTA = 0.42, LARGO = 58;
  const on = { v: false, tab: false, x: 0, y: 0, z: 0, h: 0, p: 0, cy: 0, cp: 0, vx: 0, vy: 0, vz: 0, k: 0, air: AIRE, ah: 0, up: false, dn: false, sub: false, press: true, t: 0, lejos: 0 };
  const hz = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return v - Math.floor(v); };

  // =====================================================================================
  //  EL FONDO: el mismo para todos, porque sale de las coordenadas
  // =====================================================================================
  const base = (x, z) => { const g = groundH(x, z); return g - 6 * smooth(70, 520, shoreZ(x) - z) * smooth(-1.9, -2.8, g); };   // hasta 9 m, mar adentro
  const CEL = 25;
  function macizos(x, z, r) {   // los que caen cerca: x, z, radio, altura
    const L = [], a = Math.floor((x - r) / CEL), b = Math.floor((x + r) / CEL), c = Math.floor((z - r) / CEL), d = Math.floor((z + r) / CEL);
    for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) {
      if (hz(i, j) < 0.45) continue;
      const u = (i + 0.2 + 0.6 * hz(i + 7, j)) * CEL, v = (j + 0.2 + 0.6 * hz(i, j + 7)) * CEL, h = -base(u, v);
      if (h > 2.3) L.push([u, v, 4.5 + 6 * hz(i + 3, j + 5), Math.min(h - 1.6, 0.9 + 2.6 * hz(i + 9, j + 2))]);
    }
    return L;
  }
  function terreno(X, Z) {   // x, z desde el centro del sitio
    const M = macizos(X, Z, 100).map(q => [q[0] - X, q[1] - Z, q[2], q[3]]), borde = (x, z) => (AG.fb((x + X) * 0.17, (z + Z) * 0.17) - 0.5) * 0.6;
    const roca = (x, z) => { let k = 0; for (const [a, b, r] of M) if (Math.abs(x - a) < r * 1.6 && Math.abs(z - b) < r * 1.6) k = Math.max(k, smooth(1, 0.72, Math.hypot(x - a, z - b) / r + borde(x, z))); return k; };
    const H = (x, z) => {
      const u = x + X, v = z + Z, b = base(u, v); let y = b + (AG.fb(u / 24, v / 24) - 0.5) * 1.5 * smooth(-1.5, -3.5, b), r = 0;
      for (const [a, c, R_, h] of M) if (Math.abs(x - a) < R_ * 1.6 && Math.abs(z - c) < R_ * 1.6) { const d = Math.hypot(x - a, z - c) / R_ + borde(x, z); r = Math.max(r, h * (smooth(1, 0.5, d) * 0.62 + smooth(0.62, 0.2, d) * 0.38)); }
      return r > 0.02 ? Math.min(-0.9, y + r * (0.72 + 0.5 * AG.vn(u / 3.1, v / 3.1))) : y;
    };
    return { H, roca, M: M.filter(q => Math.hypot(q[0], q[1]) < 52).sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1])) };
  }
  // ---- los pilares del Pantalán: [x, z a flor de agua, cuánto se van por metro que bajan, radio]
  const PILAR = [];
  for (const q of PIER.piles) {
    const e = V3(0, 1, 0).applyEuler(new T.Euler(q.rx || 0, q.ry || 0, q.rz || 0)), en = y => pw(-(q.z + e.z * (y - q.y) / e.y), q.x + e.x * (y - q.y) / e.y), a = en(0), b = en(-1);
    PILAR.push([a[0], a[1], b[0] - a[0], b[1] - a[1], q.sx]);
  }
  for (const L of LADS) if (L.round) PILAR.push([...pw(L.u, L.e + 1.6), 0, 0, 1.3]); else for (const a of [-1.1, 1.1]) for (const b of [-1.1, 1.1]) PILAR.push([...pw(L.u + a, L.e + 1.6 + b), 0, 0, 0.22]);
  for (const [u, v, r] of PIER.tip) PILAR.push([...pw(u, v), 0, 0, r - 0.6]);
  const pilares = (x, z, r) => PILAR.filter(q => Math.hypot(q[0] - x, q[1] - z) < r);

  const pasos = (S, K) => [
    () => {   // cada pilar baja hasta la arena: mejillones negros arriba, algas a media altura y óxido abajo
      const L = pilares(S.X, S.Z, 95), G = []; S.pil = L; if (!L.length) return;
      for (const q of L) {
        const x = q[0] - S.X, z = q[1] - S.Z, y0 = S.H(x, z) - 0.6, P = [], n = 9, f = hz(Math.round(q[0]), Math.round(q[1]));
        for (let i = 0; i <= n; i++) { const y = lerp(0.5, y0, i / n); P.push([x - q[2] * y, y, z - q[3] * y]); }
        const alto = u => lerp(0.5, y0, u), gordo = u => q[4] * (1 + 0.05 * Math.sin(u * 31 + f * 9)) + 0.16 * smooth(-4.2, -0.8, alto(u)) * (0.7 + 0.5 * Math.sin(u * 57 + f * 20));
        const col = (u, v) => { const y = alto(u), m = hz(Math.round(u * 90), Math.round(v * 40) + Math.round(f * 99)); return y > -2.6 - f ? (m > 0.75 ? 0x4a4c58 : m > 0.3 ? 0x1c1d26 : 0x2c2b30) : y > -5 ? (m > 0.55 ? 0x5f6a2c : 0x6b4a34) : m > 0.8 ? 0xb8562a : 0x5d4636; };
        G.push([K.tubo(P, gordo, col, q[4] > 1 ? 22 : 14)]);
      }
      const m = new T.Mesh(K.junta(G), K.LAM({ gr: 2 })); m.frustumCulled = false; S.g.add(m);
    },
    () => {   // los racimos de mejillones, y vigas y trozos de tablero caídos en la arena
      const L = S.pil || []; if (!L.length) return; const uno = K.bola(0.075, 8, 6), T_ = [], V = []; uno.scale(0.55, 1.15, 0.75);
      for (const q of L) for (let i = 0; i < (IS_MOBILE ? 40 : 90); i++) { const a = hz(i, q[0]) * TAU, y = -0.3 - 3.2 * hz(i + 3, q[1]) ** 1.4, r = q[4] * 1.02 + 0.1 * smooth(-4.2, -0.8, y); T_.push({ x: q[0] - S.X - q[2] * y + Math.cos(a) * r, y, z: q[1] - S.Z - q[3] * y + Math.sin(a) * r, s: 0.5 + 0.55 * hz(i, 5), ry: a, rx: hz(i, 8) * 3, rz: hz(i, 9) * 3, c: hz(i, 4) > 0.8 ? 0x6a6470 : 0x23242e }); }
      K.add(uno, K.LAM({}), T_);
      L.forEach((q, i) => { if (i % 5 !== 2) return; const x = q[0] - S.X + 3 * hz(i, 1) - 1.5, z = q[1] - S.Z + 3 * hz(i, 2) + 1.5; V.push({ x, y: S.H(x, z) + 0.12, z, ry: hz(i, 3) * TAU, rz: 0.12 * hz(i, 4), s: [0.5 + 2.4 * hz(i, 5), 0.3, 0.5 + hz(i, 6)], c: hz(i, 7) > 0.5 ? 0x6b4a36 : 0x8a8272 }); });
      if (V.length) K.add(K.tinta(new T.BoxGeometry(1, 1, 1, 3, 1, 2), 0xffffff), K.LAM({ gr: 2 }), V);
    },
  ];
  function peces(S, F) {   // pocos y cerca: alrededor de los pilares, si los hay, y encima de las rocas
    const N = F.N, H = S.H, Q = (S.pil || []).filter((q, i) => i % 3 === 0).map(q => [q[0] - S.X, q[1] - S.Z]).sort((a, b) => Math.hypot(...a) - Math.hypot(...b)), en = (x, z, u) => lerp(H(x, z), 0, u);
    for (const [x, z] of Q.slice(0, 3)) F.ban('cast', F.cast, N(50), 0.1, 0.16, F.quieto(x + 1, en(x, z, 0.6), z + 1), [3, 1, 3], 0.09, { pez: [0.05, 5, 8] });
    for (const [x, z] of Q.slice(0, 2)) F.ban('sarg', F.sarg, N(26), 0.22, 0.36, F.quieto(x, en(x, z, 0.35), z), [2.6, 0.8, 2.6], 0.2);
    for (const q of S.M.slice(0, 2)) { F.ban('cast', F.cast, N(46), 0.1, 0.15, F.quieto(q[0], Math.min(-0.9, H(q[0], q[1]) + 1.3), q[1]), [q[2] * 0.45, 0.8, q[2] * 0.45], 0.09, { pez: [0.05, 5, 8] }); F.ban('fred', F.fred, N(16), 0.13, 0.2, F.quieto(q[0], H(q[0], q[1]) + 0.4, q[1]), [q[2] * 0.6, 0.4, q[2] * 0.6], 0.05); }
    F.ban('salp', F.salp, N(44), 0.2, 0.3, bajito(H, 13, 11, -0.06, 1, 0.3), [2.4, 0.5, 2.4], 0.2);
    F.ban('sard', F.sard, N(170), 0.1, 0.14, bajito(H, 17, 14, 0.07, 3, 0.62), [3, 0.7, 3], 0.42, { pez: [0.06, 5, 14] });
    if (H(0, 0) < -4.5) F.ban('barr', F.barr, N(14), 0.6, 0.85, bajito(H, 20, 18, 0.06, 5, 0.6), [3.4, 0.7, 3.4], 0.18, { pez: [0.035, 4, 5] });
  }
  const bajito = (H, a, b, w, f, u) => (t, o) => { const q = w * t + f; o.x = a * Math.cos(q); o.z = b * Math.sin(q); o.y = lerp(H(o.x, o.z), 0, u); return o; };   // da vueltas a media agua, haya la que haya

  const mar = (x, z) => !marAt(x, z) && !COMPLEJO.piscina(x, z) && groundC(x, z) === G_.SEA;
  function monta(x, z) {   // prepara el sitio alrededor de ese punto; se construye a trozos
    const S = AG.SITES[SITIO];
    if (S && Math.hypot(S.X - x, S.Z - z) < 24) return;
    if (AG.COLA.length) { if (!S || S.listo) return; while (AG.COLA.length) AG.monta(); }
    AG.quita(SITIO); x = Math.round(x); z = Math.round(z); const terr = terreno(x, z);
    AG.crea(SITIO, x, z, { terr, M: terr.M, pasos, peces });
  }

  // =====================================================================================
  //  LOS BOTONES
  // =====================================================================================
  const crea = (id, tag, html = '') => { const e = document.createElement(tag); e.id = id; e.hidden = true; e.innerHTML = html; document.body.append(e); return e; };
  const velo = crea('apVelo', 'div'), btn = crea('bApn', 'button', 'SNORKEL'), gas = crea('apGas', 'div', '<i><u></u></i><div><b>60</b><span></span></div>'), ver = crea('apVer', 'div', '<button data-v="1">▲<small>SUBIR</small></button><button data-v="-1">▼<small>BAJAR</small></button>');
  velo.hidden = false;
  for (const b of ver.children) {
    const k = +b.dataset.v > 0 ? 'up' : 'dn', s = v => e => { e.preventDefault(); e.stopPropagation(); if (v) try { b.setPointerCapture(e.pointerId); } catch (q) {} on[k] = v; b.classList.toggle('on', v); };
    b.addEventListener('pointerdown', s(true)); b.addEventListener('pointerup', s(false)); b.addEventListener('pointercancel', s(false)); b.addEventListener('contextmenu', e => e.preventDefault());
  }
  const TK = { Space: 'up', KeyC: 'dn', ControlLeft: 'dn' };
  addEventListener('keydown', e => {
    if (!GAME.running || e.target.closest('input')) return;
    if (on.v && TK[e.code]) { on[TK[e.code]] = true; e.preventDefault(); } else if (!e.repeat && e.code === 'KeyB' && !btn.hidden) entra();
  });
  addEventListener('keyup', e => { if (TK[e.code]) on[TK[e.code]] = false; });
  btn.onclick = () => { if (!GAME.paused && GAME.running) entra(); };
  let quieto = 0;
  function puede() {   // nadando en el mar o parado con la tabla, y que cubra
    if (on.v || !GAME.running || GAME.paused || BIG.on || PL.on) return false;
    if (!(NAD.on() && !NAD.S.clava || R.state === 'ride' && !R.toShore && quieto > 0.8)) return false;
    return mar(R.x, R.z) && groundH(R.x, R.z) < -1.7;
  }

  // =====================================================================================
  //  AL AGUA Y FUERA
  // =====================================================================================
  function sueltaTabla() {   // como al amarrar en el Pantalán (pantalan.js): el material se queda flotando
    R.air = null; trick.rotation.set(0, 0, 0);
    Object.assign(WK, { mix: 0, sp: 0, cr: 0, carry: 0, right: 0, kg: 0, pu: 0, side: 0, bar: 'hand', gear: null, ks: null, none: false, bd: { to: 'feet' }, wg: { to: 'ride' }, stuck: 0 });
    Object.assign(R, { toShore: false, gybe: 0, charge: 0, surf: 0, surfOn: false, foilOn: false, state: 'walk', v: 0 });
    dropAfloat();
  }
  function entra() {
    if (!puede()) return false;
    const tab = R.state === 'ride', h = Math.PI / 2 - R.h, x = R.x, z = R.z;
    monta(x, z); while (AG.COLA.length) AG.monta();
    if (tab) sueltaTabla();
    Object.assign(on, { v: true, tab, x, z, y: surfaceH(x, z, GAME.t) - FLOTA, h, p: 1.4, cy: h, cp: -0.35, vx: 0, vy: 0, vz: 0, k: 0, air: AIRE, ah: 0, up: false, dn: false, sub: false, press: true, t: 0, lejos: 0 });
    Object.assign(WK, { near: false, car: false, item: null, ns: null, ps: null, press: true, pe: true, look: null, sp: 0, cr: 0, mix: 1 }); setPh('apnea'); AG.sitio(SITIO);
    body.visible = false; document.body.classList.add('buz', 'apn'); ver.hidden = gas.hidden = false; btn.hidden = true; btn.style.display = 'none'; CAM.pos.set(x - Math.sin(h) * 3, -0.9, z - Math.cos(h) * 3); sfxSplash(0.4);
    say('A PULMÓN<small>mantén BAJAR para hundirte · aguantas un minuto</small>', 'info', 3); return true;
  }
  function limpia() {
    if (!on.v) return; on.v = on.up = on.dn = false; body.visible = true; document.body.classList.remove('buz', 'apn'); ver.hidden = gas.hidden = true; velo.style.opacity = 0; if (YO) YO.o.visible = false; WK.look = null; devuelve();
  }
  function sal() {   // a flote; con la tabla, vuelve nadando a ella y se sube (pantalan.js)
    const tab = on.tab; limpia(); R.x = on.x; R.z = on.z; R.h = Math.PI / 2 - on.h; R.y = surfaceH(on.x, on.z, GAME.t) - 1; sfxSplash(0.3); CAM.pos.set(on.x - Math.sin(on.cy) * 5, 1.8, on.z - Math.cos(on.cy) * 5);
    if (!tab) { if (!NAD.entra(on.x, on.z, R.h, '', 0)) landAt(on.x, on.z); WK.cy = Math.PI / 2 - on.cy; return; }
    const [u, v] = pl(WK.gear.x, WK.gear.z), [, w] = pl(R.x, R.z);
    Object.assign(PL, { on: true, L: LADS[0], moto: false, wet: true, near: null, lean: 0, edge: null, th: Math.PI / 2, craft: null, way: [[u + 0.4, v + (w > v ? 0.75 : -0.75)]], left: 0, wt: 0 });
    Object.assign(WK, { press: true, camT: 9, cy: R.h, cp: 0.24 }); setPh('pier'); setPl('back');
  }

  // =====================================================================================
  //  NADAR
  // =====================================================================================
  const nota = (a, b, s) => say(a + (b ? '<small>' + b + '</small>' : ''), 'info', s);
  function choca() {
    AG.choca(on, 0.5);
    for (const q of AG.act().pil || []) { const x = q[0] - q[2] * on.y, z = q[1] - q[3] * on.y, dx = on.x - x, dz = on.z - z, d = Math.hypot(dx, dz), r = q[4] + 0.55; if (d < r && d > 1e-3) { on.x = x + dx / d * r; on.z = z + dz / d * r; } }
    for (const c of CASCO) if (c.g.visible && c.dentro(on.x, on.z) && on.y > -c.cala - 0.4) { on.y = -c.cala - 0.4; if (on.vy > 0) on.vy = 0; }
  }
  function step(dt) {
    on.t += dt; WK.t += dt; const S = AG.act(), k = IN.kb, ys = surfaceH(on.x, on.z, GAME.t), cx = clamp(IN.R.x + (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0), -1, 1), cy = clamp(IN.R.y + (k.KeyR ? 1 : 0) - (k.KeyF ? 1 : 0), -1, 1);
    const ix = clamp(IN.L.x + (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), -1, 1), iy = clamp(IN.L.y + (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), -1, 1), pr = IN.btn.jump || k.ShiftLeft || k.ShiftRight;
    on.cy -= cx * 2 * dt; on.cp = clamp(on.cp + cy * 1.35 * dt, -1.25, 1.2); if (Math.abs(ix) > 0.2 && Math.abs(cx) < 0.05) on.cy -= ix * 0.95 * dt;
    const sin = on.ah > 0, arriba = on.y > ys - 0.85, plano = arriba && !on.dn && on.cp > -0.75, c = Math.cos(on.cp), fx = Math.sin(on.cy), fz = Math.cos(on.cy), q = plano ? 1 : c, rx = -fz, rz = fx;   // a flor de agua se nada en llano aunque mires abajo
    let wx = fx * q * iy + rx * ix * 0.85, wy = (plano ? 0 : Math.sin(on.cp) * iy) + (on.up || sin ? 0.9 : 0) - (on.dn && !sin ? 0.9 : 0), wz = fz * q * iy + rz * ix * 0.85; const l = Math.hypot(wx, wy, wz), V = sin ? 1.9 : pr ? 2.9 : 1.9; if (l > 1) { wx /= l; wy /= l; wz /= l; }
    const flo = plano || arriba && wy > -0.3 ? 1.6 * (ys - FLOTA - on.y) : on.dn || wy < -0.2 ? 0 : 0.12, g = clamp(dt * 1.9, 0, 1); on.vx = lerp(on.vx, wx * V, g); on.vy = lerp(on.vy, wy * V + flo, g); on.vz = lerp(on.vz, wz * V, g); on.x += on.vx * dt; on.y += on.vy * dt; on.z += on.vz * dt;
    if (S) {
      choca(); const dx = on.x - S.X, dz = on.z - S.Z, r = Math.hypot(dx, dz);
      if (r > LARGO && arriba) { AG.quita(SITIO); monta(on.x, on.z); while (AG.COLA.length) AG.monta(); AG.sitio(SITIO); }   // arriba, el fondo se rehace donde estés
      else if (r > LARGO + 6) { const f = (r - LARGO - 6) * dt * 1.2; on.x -= dx / r * f; on.z -= dz / r * f; if ((on.lejos -= dt) < 0) { on.lejos = 9; nota('SUBE A RESPIRAR', 'desde arriba sigues nadando más lejos', 2.6); } }
      if (!mar(on.x, on.z) || groundH(on.x, on.z) > -1.2) { on.x -= on.vx * dt * 1.6; on.z -= on.vz * dt * 1.6; on.vx *= 0.5; on.vz *= 0.5; if (groundH(on.x, on.z) > -0.95) { sal(); return; } }
    }
    if (on.y > ys - FLOTA) { on.y = ys - FLOTA; if (on.vy > 0) on.vy = 0; }
    const hl = Math.hypot(on.vx, on.vz), v = on.k = Math.hypot(hl, on.vy); if (hl > 0.15) on.h += clamp(angDiff(on.h, Math.atan2(on.vx, on.vz)), -3 * dt, 3 * dt); on.p = lerp(on.p, plano ? -0.06 : v > 0.25 ? clamp(Math.atan2(on.vy, hl), -1.45, 1.4) : 0.1, clamp(dt * 2.6, 0, 1));
    // ---- el aire: un minuto a pulmón; arriba se recupera en unos segundos
    const bajo = on.y < ys - 0.95;
    if (bajo !== on.sub) { on.sub = bajo; if (!bajo && on.t > 1) { sfxSplash(0.3); sfxBurst(0.7, 1400, 2600, 0.06); on.ah = 0; if (YO) BUC.boca(YO, 14); } }
    if (!bajo) on.air = Math.min(AIRE, on.air + 16 * dt);
    else if (!sin) {
      const a = on.air; on.air = Math.max(0, a - dt); for (const [n, x] of [[20, 'QUEDAN 20 SEGUNDOS'], [8, '¡SUBE YA!']]) if (a > n && on.air <= n) { nota(x, n > 9 ? 've subiendo a respirar' : '', 1.8); sfxThump(180, 0.3, 0.25); if (navigator.vibrate) try { navigator.vibrate([80, 60, 80]); } catch (e) {} }
      if (!on.air) { on.ah = 0.01; nota('¡SIN AIRE!', 'subes a respirar', 2.4); if (YO) BUC.boca(YO, 40); }
      if (YO && Math.random() < dt * 0.5) BUC.boca(YO, 2);
    } else on.ah += dt;
    velo.style.opacity = !bajo ? 0 : sin ? clamp(0.4 + on.ah / 6, 0, 0.85).toFixed(2) : on.air < 14 ? (0.4 * (1 - on.air / 14)).toFixed(2) : 0;
    if ((step.n = (step.n || 0) + 1) % 6 === 0) { const e = gas.children; e[1].children[0].textContent = Math.ceil(on.air) + ' s'; e[1].children[1].textContent = bajo ? Math.max(1, Math.round(-on.y)) + ' m de fondo' : 'respirando'; e[0].firstChild.style.height = (on.air / AIRE * 100).toFixed(0) + '%'; gas.classList.toggle('rojo', on.air < 20); }
    Object.assign(R, { x: on.x, z: on.z, y: 0, h: Math.PI / 2 - on.h, v, turn: 0, yr: 0 }); RIDER.pos.set(on.x, 0, on.z); RIDER.state = 'walk'; if (WK.ks) WK.ks.p.y = surfaceH(WK.ks.p.x, WK.ks.p.z, GAME.t) - 0.05;
    const b = !!(IN.btn.exit || k.Enter), hit = b && !on.press && on.t > 0.4; on.press = b; if (hit && !bajo) sal();
  }
  function place(t) {   // el cuerpo de a pie no se ve: nada el del traje, en tick()
    const dt = clamp(t - wkLast, 0, 0.05); wkLast = t; riderRoot.position.set(on.x, on.y, on.z); riderRoot.rotation.set(0, -R.h, 0); inner.position.y = 0; trick.rotation.set(0, 0, 0); body.visible = false; riderRoot.updateMatrixWorld(true); placeGear(dt);
  }
  function cam(dt) {
    const port = camera.aspect < 1, want = wkT.a, look = wkT.b, c = Math.cos(on.cp), fx = Math.sin(on.cy) * c, fy = Math.sin(on.cp), fz = Math.cos(on.cy) * c, l = (CAM.mode % 2 ? 1.9 : port ? 3.7 : 3.2) + 0.12 * on.k, fov = port ? 74 : 62;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    const techo = -0.62; look.set(on.x + fx * 1.3, on.y + 0.1 + fy * 1.3, on.z + fz * 1.3); want.set(on.x - fx * l, on.y + 0.35 - fy * l, on.z - fz * l); AG.choca(want, 0.35); if (want.y > techo) want.y = techo; engancha(on.x, on.z, CAM.pos, WK.look);
    if (CAM.pos.distanceTo(want) > 30 || !WK.look) { CAM.pos.copy(want); WK.look = look.clone(); }
    CAM.pos.lerp(want, amort(dt, 5)); WK.look.lerp(look, amort(dt, 7)); if (CAM.pos.y > techo) CAM.pos.y = techo; const y = AG.suelo(CAM.pos.x, CAM.pos.z) + 0.3; if (CAM.pos.y < y) CAM.pos.y = Math.min(y, techo); camera.position.copy(CAM.pos); camera.lookAt(WK.look);
  }

  // =====================================================================================
  //  LO QUE SE VE DESDE ABAJO: los barcos cercanos se cambian de escena mientras buceas y luego vuelven
  // =====================================================================================
  const FUERA = new Map(), CASCO = [];
  const eje = (o, L, W, atan) => (x, z) => { const h = atan ? Math.PI / 2 - o().h : o().h, dx = x - o().x, dz = z - o().z, s = Math.sin(h), c = Math.cos(h); return Math.abs(dx * s + dz * c) < L && Math.abs(dx * c - dz * s) < W; };
  function barcos() {
    if (CASCO.length) return CASCO;
    CASCO.push({ g: KET.g, S: () => KET.S, cala: 1.3, dentro: eje(() => KET.S, 5.5, 1.5) }, { g: PES.g, S: () => PES.S, cala: 0.35, dentro: eje(() => PES.S, 2.4, 0.9) }, { g: __TW.boat, S: () => __TW.TRK, cala: 0.5, dentro: eje(() => __TW.TRK, 3, 1.1) });
    for (const c of CARS) if (c.K.ski && c.m) CASCO.push({ g: c.m.g || c.m, S: () => c, cala: 0.3, dentro: eje(() => c, c.K.l, c.K.w, true) });
    if (window.__ANC) CASCO.push({ g: ANCLA.g, S: () => KET.S, cala: 0, dentro: () => false });
    return CASCO;
  }
  function cambia() {
    for (const c of barcos()) {
      const o = c.S(), cerca = c.g.visible && Math.hypot(o.x - on.x, o.z - on.z) < 80;
      if (cerca && c.g.parent !== AG.sc) { if (!FUERA.has(c.g)) FUERA.set(c.g, c.g.parent); AG.sc.add(c.g); } else if (!cerca && FUERA.has(c.g)) { FUERA.get(c.g).add(c.g); FUERA.delete(c.g); }
    }
  }
  function devuelve() { for (const [g, p] of FUERA) p.add(g); FUERA.clear(); }

  // =====================================================================================
  //  CADA FOTOGRAMA
  // =====================================================================================
  let YO = null, n = 0; const OTROS = {};
  const nada = (D, u, dt, t, abajo) => { D.dt = dt; D.o.visible = true; BUC.flota(D, abajo, u.x, u.y, u.z, u.h, u.p); BUC.pNada(D, t, clamp(u.k / 2.2, 0.1, 1), 0, clamp(1 - u.k * 1.4, 0, 1)); };
  // ---- el cuerpo: tu personaje con la ropa que lleve y unas gafas de bucear; ni botella ni aletas
  const GAFAS = (() => {   // el faldón, el cristal, el marco de color y la cinta
    const caja = (w, h, d, x, y, z, c, r = 0) => [new T.BoxGeometry(w, h, d, 3, 2, 1), c, [x, y, z], [0, r, 0]], cinta = new T.TorusGeometry(0.088, 0.011, 5, 28); cinta.rotateX(Math.PI / 2); cinta.scale(1, 1.5, 1.2);
    return mergeParts([caja(0.142, 0.07, 0.05, 0, 0, -0.012, 0x15171a), caja(0.062, 0.05, 0.012, -0.035, 0.004, 0.018, 0x6fb6cc, -0.1), caja(0.062, 0.05, 0.012, 0.035, 0.004, 0.018, 0x6fb6cc, 0.1),
      caja(0.15, 0.011, 0.018, 0, 0.034, 0.012, 0xf2c21a), caja(0.05, 0.011, 0.018, -0.045, -0.026, 0.012, 0xf2c21a), caja(0.05, 0.011, 0.018, 0.045, -0.026, 0.012, 0xf2c21a), caja(0.011, 0.066, 0.018, -0.073, 0.003, 0.01, 0xf2c21a), caja(0.011, 0.066, 0.018, 0.073, 0.003, 0.01, 0xf2c21a), caja(0.034, 0.034, 0.03, 0, -0.022, 0.014, 0x15171a),
      [cinta, 0x15171a, [0, 0, -0.095]]]);
  })();
  const mGAF = MAT(0xffffff, 0.22, 0.1, { vertexColors: true });
  function nuevo(ch) {
    const src = RIDERS[ch] || RIDERS.kai || RIDERS.leo, h = src && setupHuman({ scene: T.SkeletonUtils.clone(src.sc0 || src.sc) }); if (!h) return null;
    h.sc.traverse(m => { if (m.isMesh && /^(casco|barra_arnes|gafas)/.test(m.name)) m.visible = false; });
    const o = new T.Group(), piv = new T.Group(), m = new T.Mesh(GAFAS, mGAF); o.add(piv); piv.add(h.root); scene.add(o); h.root.updateMatrixWorld(true);
    m.position.copy(h.root.worldToLocal(h.b.Head.getWorldPosition(V3()))).add(V3(0, 0.082, 0.108)); h.root.add(m); h.root.updateMatrixWorld(true); m.scale.setScalar(0.92); h.b.Head.attach(m);
    return { o, piv, h, P: {}, car: [], ph: 0, n: 60, ch, gaf: m };
  }
  const bajo = () => on.v && !!AG.act() && WK.ph === 'apnea';
  function tick(dt, t) {
    n++; quieto = R.state === 'ride' && Math.abs(R.v) < 2 && !R.air ? quieto + dt : 0;
    if (on.v && (WK.ph !== 'apnea' || R.state !== 'walk' || !GAME.running)) limpia();
    if (n % 10 === 0) { const v = puede(); if (btn.hidden !== !v) { btn.hidden = !v; btn.style.display = v ? 'block' : 'none'; } if (v && !BUC.on.v) monta(R.x, R.z); }   // se va preparando mientras decides
    if (on.v) {
      if (YO && YO.ch !== RIDER_NAME) { YO.o.removeFromParent(); YO = null; } if (!YO) YO = nuevo(RIDER_NAME);
      const Z = [[on.x, on.y, on.z]]; for (const id in OTROS) if (OTROS[id].o.visible) Z.push(OTROS[id].o.position.toArray());
      if (YO) nada(YO, on, dt, t, true); cambia(); AG.tick(dt, Date.now() / 1000 % 86400, Z); AG.foco.position.set(on.x, on.y + 0.25, on.z); AG.foco.target.position.set(on.x + Math.sin(on.cy) * 6, on.y + Math.sin(on.cp) * 6, on.z + Math.cos(on.cy) * 6); AG.foco.target.updateMatrixWorld();
    } else if (YO) YO.o.visible = false;
    for (const id in OTROS) { const P = NET.peers[id]; if (!P || !P.st || !P.st.ap || performance.now() - P.seen > 6000) { OTROS[id].o.removeFromParent(); delete OTROS[id]; } }
    for (const id in NET.peers) {   // los demás, a pulmón
      const P = NET.peers[id], q = P.st && P.st.p && P.st.ap; if (!q || performance.now() - P.seen > 6000 || Math.hypot(q[0] - camera.position.x, q[2] - camera.position.z) > 200) continue;
      const D = OTROS[id] ||= nuevo(P.ch); if (!D) { delete OTROS[id]; continue; }
      const u = D.u ||= { x: q[0], y: q[1], z: q[2], h: q[3], p: q[4], k: q[5] }, g = clamp(dt * 6, 0, 1); if (Math.hypot(u.x - q[0], u.z - q[2]) > 9) Object.assign(u, { x: q[0], y: q[1], z: q[2] });
      u.x = lerp(u.x, q[0], g); u.y = lerp(u.y, q[1], g); u.z = lerp(u.z, q[2], g); u.h += angDiff(u.h, q[3]) * g; u.p = lerp(u.p, q[4], g); u.k = q[5]; nada(D, u, dt, t, BUC.bajo());
    }
  }
  const r2 = v => Math.round(v * 100) / 100, net = () => on.v ? [r2(on.x), r2(on.y), r2(on.z), r2(on.h), r2(on.p), r2(on.k)] : null;
  function marcador() { $('spd').innerHTML = on.sub ? `${Math.max(1, Math.round(-on.y))}<em>M DE FONDO</em>` : 'A FLOTE'; puntos(); marca((AG.act() && AG.act().pil || []).some(q => Math.hypot(q[0] - on.x, q[1] - on.z) < 25) ? 'LOS PILARES DEL PANTALÁN' : on.sub ? 'A PULMÓN' : 'SNORKEL'); }
  return { AIRE, on, base, PILAR, puede, entra, sal, step, place, cam, tick, net, bajo, marcador, monta, YO: () => YO };
})();
window.__APN = APN;
// su ficha (actividades.js)
ACT.apnea = {
  paso: APN.step, pon: APN.place, camara: APN.cam, camAgua: true, mando: 'NADAR', accion: 'DEPRISA', musica: 'sup', marcador: APN.marcador,
  bajar: () => APN.on.sub ? '' : APN.on.tab ? 'VOLVER A LA TABLA' : 'SACAR LA CABEZA',
};
