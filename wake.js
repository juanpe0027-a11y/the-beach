'use strict';
// =====================================================================================
//  LA BARCA Y EL WAKE: la barca amarrada en el náutico. Te subes, y o la conduces o haces wake detrás de ella.
//  La física de la estela, la cuerda, los saltos y los trucos es la del juego de wakeboard, tal cual (este archivo lo
//  monta trabajo/mapa/wake.py a partir de aquel). Va todo dentro de TW para no mezclarse con el kite.
// =====================================================================================
const TW_OUT = { U, surfaceH, WK, R, HUMAN: () => HUMAN, SFX, sfxThump, sfxBurst, sfxSplash, nextCam, say, CAM, setPh, body, NET };
const TW = (() => {
  const U = TW_OUT.U, wavesH = TW_OUT.surfaceH, OR = TW_OUT.R, OSFX = TW_OUT.SFX;
  const sfxThump = TW_OUT.sfxThump, sfxBurst = (d, a, b, g) => TW_OUT.sfxBurst(d, a, b, g), sfxSplash = k => TW_OUT.sfxSplash(clamp(k, 0.2, 1.6) * 0.8);
  const $ = id => document.getElementById('w_' + id);
  const on = { bot: 1, v: false, mode: '', idle: true, helm: null, n: 0, last: false };          // mode: '' | 'menu' | 'pilot' | 'wake' | 'pass' (sentado) · helm: quién de la sala manda en la barca (null: tú o nadie) · n: cuántas veces ha cambiado de manos
  const SALA = TW_OUT.NET.peers, NET = { pendingFall: null, pushTarget: null, peers: {} }, ROPES = {}, REC = {}, SESSION = { tricks: 0, bestPts: 0, best: '' }, READY = { on: true }, doPush = () => {};
  const waking = () => on.v && on.mode === 'wake' && GAME.running && !GAME.paused;

  // ---- los mandos y los marcadores, con el mismo aspecto que en el juego de wake
  const root = document.createElement('div'); root.id = 'wkHud'; root.hidden = true;
  root.innerHTML = `<div class="wtl"><b>LEVANTE · WAKE</b><small id="w_speed"></small><div class="meter wm"><span>BANGER</span><i><em id="w_banger"></em></i></div><div class="meter wm"><span>2UP</span><i><em id="w_twoup" class="blue"></em></i></div><div class="wsc wm"><b id="w_score">0</b><small>PUNTOS</small></div></div>
  <div id="w_trick"></div>
  <div id="w_pop"><div class="bar"><div class="mk" id="w_popMk"></div><div class="rk" id="w_popRoll"></div></div><div class="lb"><span>PRONTO</span><span>A TIEMPO</span><span>TARDE</span></div></div>
  <div id="w_landTxt"></div><div id="w_msg"></div><div class="stick" id="w_stL"></div><div class="stick" id="w_stR"></div><div id="w_stance" role="button" aria-label="Cambiar de pie">REG · HS</div>
  <button id="w_bRaley" hidden>RALEY</button>
  <div class="wbt"><button id="w_bSwap">HACER WAKE</button><button id="w_bHelp">TRUCOS</button><button id="w_bPort">AL PUERTO</button><button id="w_bOff" hidden>BAJAR</button></div>`;
  document.getElementById('hud').after(root); const HUD = root;
  { const st = document.createElement('style'); st.textContent = `
  #wkHud { position: fixed; inset: 0; pointer-events: none; z-index: 2; } #wkHud[hidden] { display: none; }
  body.tw #hud .tl, body.tw #hud .stick, body.tw #bJump, body.tw #bExit, body.tw #tricks, body.tw #trick, body.tw #msg, body.tw #bLad, body.tw #bSea, body.tw #bWaves, body.tw #bBeach, body.tw #bJeep, body.tw #bCrew, body.tw #hud .tr > div:not(.mapw), body.tw #bWake { display: none !important; }
  .wtl { position: absolute; left: max(14px, env(safe-area-inset-left)); top: 12px; text-shadow: 0 1px 3px rgba(0,0,0,.55); } .wtl > b { display: block; font-size: 13px; letter-spacing: .08em; font-weight: 800; } .wtl small { display: block; font-size: 11px; letter-spacing: .06em; margin-top: 2px; }
  .wtl em.blue { background: #47b6ff; } .wtl em.on { background: #ff9d2e; box-shadow: 0 0 8px #ff9d2e; } .wsc { margin-top: 8px; } .wsc b { font-size: 25px; font-weight: 900; line-height: 1; } #wkHud.pilot .wm { display: none; } #wkHud.pasa .stick { display: none; }
  #w_trick { position: absolute; left: 50%; top: 21%; transform: translateX(-50%); text-align: center; white-space: nowrap; font-weight: 900; font-style: italic; font-size: clamp(20px, 4.6vw, 38px); text-shadow: 0 2px 8px rgba(0,0,0,.6); opacity: 0; transition: opacity .25s; }
  #w_trick small { display: block; font-size: .42em; font-style: normal; letter-spacing: .16em; margin-top: 4px; } #w_trick .fall { color: #ff6a5a; } #w_trick.du { color: #47b6ff; }
  #w_msg { position: absolute; left: 50%; top: 46%; transform: translate(-50%,-50%); font-weight: 800; letter-spacing: .1em; font-size: 15px; text-align: center; text-shadow: 0 2px 6px rgba(0,0,0,.7); opacity: 0; transition: opacity .3s; }
  #w_pop { position: absolute; left: 50%; top: 36%; transform: translateX(-50%); width: 220px; opacity: 0; transition: opacity .3s; } #w_pop .bar { position: relative; height: 8px; border-radius: 5px; background: linear-gradient(90deg, #ff6a5a 0%, #ffd24a 30%, var(--lima) 50%, #ffd24a 70%, #ff6a5a 100%); }
  #w_pop .mk { position: absolute; top: -5px; width: 4px; height: 18px; background: #fff; border-radius: 2px; } #w_pop .rk { position: absolute; top: -3px; width: 10px; height: 14px; border-radius: 4px; background: #47b6ff; display: none; } #w_pop .lb { display: flex; justify-content: space-between; font-size: 9px; letter-spacing: .14em; font-weight: 800; margin-top: 4px; text-shadow: 0 1px 3px rgba(0,0,0,.7); }
  #w_landTxt { position: absolute; left: 50%; bottom: calc(176px + env(safe-area-inset-bottom)); transform: translateX(-50%); font: 700 11px Arial, sans-serif; letter-spacing: 1.2px; color: var(--lima); text-shadow: 0 1px 3px rgba(0,0,0,.6); opacity: 0; transition: opacity .25s; white-space: nowrap; } #w_landTxt.sketchy { color: #ffd24a; } #w_landTxt.fall { color: #ff6a5a; }
  #w_stance { position: absolute; left: 50%; bottom: calc(60px + env(safe-area-inset-bottom)); transform: translateX(-50%); font-size: 11px; font-weight: 800; letter-spacing: .16em; text-shadow: 0 1px 3px rgba(0,0,0,.6); pointer-events: auto; cursor: pointer; padding: 8px 14px; } #wkHud.pilot #w_stance, #wkHud.pilot #w_pop, #wkHud.pilot #w_landTxt { display: none; }
  #wkHud .stick { width: 140px !important; height: 140px !important; } #w_stL { left: max(18px, env(safe-area-inset-left)); } #w_stR { right: max(18px, env(safe-area-inset-right)); } #w_stR .knob { font-size: 10px; letter-spacing: .04em; }
  #wkHud .stick svg .land { fill: none; stroke-width: 4; transform: rotate(-90deg); opacity: 0; transition: opacity .2s; stroke-linecap: round; } #wkHud .stick.armed svg .rim { stroke: #58dfff; fill: rgba(23,106,186,.22); } #wkHud .stick.armed .knob { background: rgba(53,159,255,.45); border-color: #9edcff; } #w_stL.armed svg .rim { stroke: #ffd24a !important; fill: rgba(255,210,74,.15) !important; }
  #w_stR.grind .knob { background: rgba(255,153,0,.85) !important; border-color: #fff !important; color: #fff; } #w_stR.grab .knob { background: rgba(195,245,58,.55) !important; border-color: #f4ffd8 !important; color: #10220a; }
  #w_bRaley { position: absolute; z-index: 6; right: calc(max(18px, env(safe-area-inset-right)) + 146px); bottom: calc(110px + env(safe-area-inset-bottom)); width: 64px; height: 64px; border-radius: 50%; pointer-events: auto; touch-action: none; font: 900 11px system-ui, sans-serif; letter-spacing: .06em; color: #fff; background: rgba(40,140,255,.5); border: 2px solid #e6f2ff; } #w_bRaley.on { background: rgba(40,140,255,.95); } #w_bRaley[hidden] { display: none; }
  .wbt { position: absolute; left: 50%; top: calc(10px + env(safe-area-inset-top)); transform: translateX(-50%); display: flex; gap: 8px; pointer-events: auto; } .wbt button { border: 1.5px solid #fff; background: rgba(10,25,36,.6); color: #fff; font: 800 11px system-ui, sans-serif; letter-spacing: .05em; padding: 10px 12px; border-radius: 20px; white-space: nowrap; } #w_bSwap { background: rgba(255,90,78,.85); } #w_bOff { background: rgba(242,194,26,.92); color: #15171a; } .wbt button[hidden] { display: none; }
  #w_balBar { position: absolute; left: 50%; top: calc(76px + env(safe-area-inset-top)); transform: translateX(-50%); width: 210px; height: 16px; border-radius: 9px; background: linear-gradient(90deg, #ff5a4e 0 14%, #ffc56b 14% 32%, #c3f53a 32% 68%, #ffc56b 68% 86%, #ff5a4e 86%); border: 2px solid #fff; display: none; } #w_balBar i { position: absolute; top: -6px; width: 4px; height: 24px; margin-left: -2px; background: #fff; border-radius: 2px; box-shadow: 0 0 4px #000; left: 50%; } #w_balBar b { position: absolute; top: -20px; left: 0; right: 0; text-align: center; font: 800 11px system-ui, sans-serif; letter-spacing: .14em; text-shadow: 0 1px 3px #000; }
  #wkMenu { position: fixed; inset: 0; z-index: 7; display: flex; align-items: flex-end; background: linear-gradient(to top, rgba(6,20,32,.82), rgba(6,20,32,.1) 80%); padding: 14px max(16px, env(safe-area-inset-right)) calc(14px + env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left)); color: var(--paper); font-family: var(--mbody); } #wkMenu[hidden] { display: none; } #wkMenu .ctl { font-size: 14px; } #wkMenu .row { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; } #wkMenu canvas { display: block; width: 100%; border-radius: 4px; margin-bottom: 4px; }
  @media (max-width: 520px) and (orientation: portrait) { .wbt { top: auto; bottom: calc(246px + env(safe-area-inset-bottom)); } #w_stance { bottom: calc(196px + env(safe-area-inset-bottom)); } #w_landTxt { bottom: calc(300px + env(safe-area-inset-bottom)); } #w_bRaley { right: 40px; bottom: calc(312px + env(safe-area-inset-bottom)); } #wkHud .stick { width: 124px !important; height: 124px !important; } }
  @media (max-height: 520px) { #wkMenu .ptitle { font-size: 26px; } #w_landTxt { bottom: 110px; } }`; document.head.appendChild(st); }
  const MOVX = -410, MOVZ = -210, MODG = new T.Group(); MODG.visible = false; scene.add(MODG);   // el circuito: mar abierto, frente a la bocana de Puerto Siles
function makeFoamTexture(N = 256, g = 9) {
  const px = new Float32Array(g * g).map(() => rnd()), py = new Float32Array(g * g).map(() => rnd());
  const d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N * g, v = y / N * g, ci = Math.floor(u), cj = Math.floor(v); let f1 = 9, f2 = 9;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const k = ((cj + dj + g) % g) * g + ((ci + di + g) % g), dd = Math.hypot(u - (ci + di + px[k]), v - (cj + dj + py[k]));
      if (dd < f1) { f2 = f1; f1 = dd; } else if (dd < f2) f2 = dd;
    }
    const k = (y * N + x) * 4;
    d[k] = 255 * (1 - smooth(0.02, 0.26, f2 - f1)); d[k + 1] = 255 * (1 - smooth(0.05, 0.42, f1)); d[k + 2] = 255 * clamp(f1, 0, 1); d[k + 3] = 255;
  }
  const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
const PATH = (() => {
  const pts = [];
  const line = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0)); for (let i = 0; i < n; i++) pts.push([lerp(x0, x1, i / n), lerp(z0, z1, i / n)]); };
  const arc = (cx, cz, R, a0, a1) => { const n = Math.ceil(Math.abs(a1 - a0) * R); for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n); pts.push([cx + R * Math.cos(a), cz + R * Math.sin(a)]); } };
  // Rumbo sur, paralelo a la costa: el Pantalán de frente, la playa del espigón a la derecha y la bocana de
  // Puerto Siles detrás. Al llegar cerca del Pantalán gira mar adentro y vuelve hacia Puerto Siles.
  const XS = 80 + MOVX, XE = 640 + MOVX, ZA = -120 + MOVZ, ZB = -310 + MOVZ, R = (ZA - ZB) / 2;
  line(XS, ZA, XE, ZA);                                   // hacia el Pantalán (costa a la derecha)
  arc(XE, (ZA + ZB) / 2, R, Math.PI / 2, -Math.PI / 2);   // giro mar adentro
  line(XE, ZB, XS, ZB);                                   // de vuelta hacia Puerto Siles
  arc(XS, (ZA + ZB) / 2, R, -Math.PI / 2, -Math.PI * 1.5);
  const cum = [0];
  for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  return { pts, cum, len: cum[cum.length - 1] };
})();
function pathAt(s, out) {
  const L = PATH.len; s = ((s % L) + L) % L;
  let lo = 0, hi = PATH.pts.length;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (PATH.cum[m] <= s) lo = m; else hi = m; }
  const a = PATH.pts[lo], b = PATH.pts[(lo + 1) % PATH.pts.length];
  const t = (s - PATH.cum[lo]) / Math.max(1e-6, PATH.cum[lo + 1] - PATH.cum[lo]);
  out.x = lerp(a[0], b[0], t); out.z = lerp(a[1], b[1], t);
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; out.hx = (b[0] - a[0]) / l; out.hz = (b[1] - a[1]) / l;
  return out;
}
const NPATH = 40, PSTEP = 2.5;
const WAKE = { amp: 0.62, k: 0 };   // k: cuánta estela hay (parada, ninguna)
U.tFoam.value = makeFoamTexture();
const PATHJS = new Float32Array(NPATH * 3);
const WF = { d: -1, s: 0, dx: 0, dz: 1 };
function wakeFrame(x, z) {
  let best = 1e9;
  for (let k = 0; k < NPATH - 1; k++) {
    const ax = PATHJS[k * 3], az = PATHJS[k * 3 + 1], bx = PATHJS[k * 3 + 3], bz = PATHJS[k * 3 + 4];
    const abx = bx - ax, abz = bz - az, l2 = Math.max(abx * abx + abz * abz, 1e-4);
    const t = ((x - ax) * abx + (z - az) * abz) / l2, tc = k === 0 ? Math.max(t, -6) : clamp(t, 0, 1);
    const qx = ax + abx * tc, qz = az + abz * tc, dd = Math.hypot(x - qx, z - qz);
    if (dd < best) {
      best = dd; const l = Math.sqrt(l2), dx = abx / l, dz = abz / l;
      WF.d = lerp(PATHJS[k * 3 + 2], PATHJS[k * 3 + 5], tc); WF.s = dx * (z - az) - dz * (x - ax); WF.dx = dx; WF.dz = dz;
    }
  }
  return WF;
}
const wakeR = d => 1.05 + d * 0.19;
function wakeAmp(d) { if (d < 0) return 0; return WAKE.amp * WAKE.k * smooth(0, 8, d) * Math.exp(-Math.max(d - 16, 0) / 42) * (1 - smooth(82, 96, d)); }
function wakeProfile(d, s) {
  if (d < 0) return 0;
  const A = wakeAmp(d), u = Math.abs(s) / wakeR(d);
  const prof = u < 1 ? lerp(0.12, 1, Math.pow(smooth(0.5, 1, u), 1.7)) : (u < 1.75 ? Math.pow(1 - (u - 1) / 0.75, 2) : 0);
  const wash = Math.exp(-u * u * 9) * smooth(0, 1.5, d) * (1 - smooth(8, 34, d));
  const R4 = U.uRoll.value, g = x => Math.exp(-((d - x) ** 2) / 3);
  const roll = R4.w * (g(R4.x) + g(R4.y) + g(R4.z)) * (1 - smooth(1.3, 2.4, u));
  return A * prof + (wash * 0.06 + roll) * WAKE.k;
}
function surfaceH(x, z, t) { const f = wakeFrame(x, z); return wavesH(x, z, t) + wakeProfile(f.d, f.s); }
function surfaceNormal(x, z, t, out) {
  const e = 0.3, h = surfaceH(x, z, t);
  return out.set(-(surfaceH(x + e, z, t) - h) / e, 1, -(surfaceH(x, z + e, t) - h) / e).normalize();
}
const boat = new T.Group(); scene.add(boat);
const BOAT = { s: 120, speed: 0, towLocal: V3(0, 2.32, -0.62), transom: 2.65, model: null, bob: 0 };
const riderRoot = new T.Group(); scene.add(riderRoot);   // origen: centro de la tabla; +X = punta, +Y arriba, +Z = lado de los dedos
const boardGroup = new T.Group(); riderRoot.add(boardGroup);
const BOARD_LEN = 1.41, BOARD_W = 0.43;
function makeBoardMesh(style) {
  const g = new T.Group();
  // contorno: rectángulo con puntas redondeadas
  const sh = new T.Shape(), L = BOARD_LEN / 2, Wd = BOARD_W / 2, r = 0.17;
  sh.moveTo(-L + r, -Wd); sh.lineTo(L - r, -Wd); sh.quadraticCurveTo(L, -Wd, L, -Wd + r); sh.lineTo(L, Wd - r); sh.quadraticCurveTo(L, Wd, L - r, Wd);
  sh.lineTo(-L + r, Wd); sh.quadraticCurveTo(-L, Wd, -L, Wd - r); sh.lineTo(-L, -Wd + r); sh.quadraticCurveTo(-L, -Wd, -L + r, -Wd);
  const geo = new T.ExtrudeGeometry(sh, { depth: 0.028, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 10 });
  geo.rotateX(-Math.PI / 2);   // queda tumbada: x a lo largo, z a lo ancho, y espesor
  { // rocker: puntas levantadas
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) + 0.075 * Math.pow(Math.abs(x) / L, 2.2)); }
    geo.computeVertexNormals();
  }
  // UV de arriba: x,z → textura
  { const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / BOARD_LEN + 0.5, p.getZ(i) / BOARD_W + 0.5); }
  const top = canvasTex(1024, 320, (c, w, h) => {
    if (style === 0) {          // negra con la línea verde lima
      c.fillStyle = '#121314'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#c3f53a'; c.fillRect(0, h * 0.62, w, h * 0.06);
      c.fillStyle = '#1e2022'; for (let k = 0; k < 40; k++) c.fillRect(k * 26, 0, 2, h);
      c.fillStyle = '#c3f53a'; c.font = 'italic 900 46px Segoe UI, sans-serif'; c.fillText('LEVANTE', w * 0.08, h * 0.38);
    } else if (style === 2) {   // puntas rojas y el centro turquesa
      c.fillStyle = '#21b7c9'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#e8343f'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.24, 0); c.quadraticCurveTo(w * 0.3, h * 0.5, w * 0.2, h); c.lineTo(0, h); c.fill();
      c.beginPath(); c.moveTo(w, 0); c.lineTo(w * 0.8, 0); c.quadraticCurveTo(w * 0.72, h * 0.5, w * 0.82, h); c.lineTo(w, h); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4; c.beginPath(); c.arc(w * 0.12, h * 0.5, 34, 0, TAU); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.9)'; c.font = '800 30px Segoe UI, sans-serif'; c.fillText('THE BEACH', w * 0.38, h * 0.56);
    } else if (style === 3) {   // blanca con manchas grises de camuflaje gastado
      c.fillStyle = '#eceae6'; c.fillRect(0, 0, w, h);
      let sd = 7; const rr = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
      for (let k = 0; k < 70; k++) {
        const bx = rr() * w, by = rr() * h, br = 10 + rr() * 34;
        c.fillStyle = `rgba(${90 + rr() * 50 | 0},${92 + rr() * 50 | 0},${96 + rr() * 50 | 0},${0.25 + rr() * 0.35})`;
        c.beginPath(); for (let a = 0; a < 7; a++) { const an = a / 7 * TAU, rd = br * (0.6 + rr() * 0.6); c.lineTo(bx + Math.cos(an) * rd * 1.4, by + Math.sin(an) * rd); } c.fill();
      }
      c.fillStyle = 'rgba(40,40,44,.8)'; c.font = 'italic 800 26px Segoe UI, sans-serif'; c.fillText('THE BEACH', w * 0.72, h * 0.9);
    } else {                    // azul marino con un gran bloque azul eléctrico
      c.fillStyle = '#141b2e'; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(80,110,190,.35)'; c.lineWidth = 2; for (let k = -10; k < 50; k++) { c.beginPath(); c.moveTo(k * 26, 0); c.lineTo(k * 26 + 160, h); c.stroke(); }
      c.fillStyle = '#1f4fd8'; c.beginPath(); c.moveTo(w * 0.48, 0); c.lineTo(w, 0); c.lineTo(w, h); c.lineTo(w * 0.3, h); c.closePath(); c.fill();
      c.fillStyle = '#ffffff'; c.font = '900 84px Arial Black, Segoe UI, sans-serif'; c.save(); c.translate(w * 0.42, h * 0.5); c.rotate(-0.08); c.fillText('THE BEACH', -120, 34); c.restore();
      
    }
  });
  const mTop = MAT(0xffffff, 0.35, 0.05, { map: top }), mBottom = MAT(0x101112, 0.4);
  const mesh = new T.Mesh(geo, [mTop, mBottom]); mesh.castShadow = true; g.add(mesh);
  g.userData.topTex = top;
  // fijaciones (botas)
  const bootM = MAT(style === 2 ? 0x7fd83a : 0x18191b, 0.6), accent = MAT(style === 0 ? 0xc3f53a : style === 2 || style === 3 ? 0x18191b : 0x2a63ff, 0.5);
  for (const sx of [-1, 1]) {
    const b = new T.Group(); b.position.set(sx * 0.27, 0.06, 0); b.rotation.y = sx * -0.2; g.add(b);
    // Bota que envuelve el pie entero (el pie del rider va dentro y no se ve) y caña que gira con la espinilla:
    // la caña cuelga de un pivote en el tobillo y updateRider la orienta hacia la rodilla en cada fotograma.
    const shellM = MAT(style === 2 ? 0x7fd83a : 0xc4c9c4, 0.6), strapM = MAT(0x1b1c1e, 0.5);
    box(0.2, 0.022, 0.4, strapM, 0, -0.012, 0.03, b);                                           // placa de la fijación
    box(0.17, 0.17, 0.37, shellM, 0, 0.082, 0.035, b);                                          // el pie, cubierto hasta el empeine
    box(0.172, 0.07, 0.1, accent, 0, 0.04, 0.2, b);                                             // puntera
    box(0.18, 0.03, 0.06, strapM, 0, 0.14, 0.1, b);                                             // correa del empeine
    const pivot = new T.Group(); pivot.position.set(0, 0.11, -0.01); pivot.rotation.x = 0.6; b.add(pivot);
    const cuff = new T.Mesh(new T.CylinderGeometry(0.082, 0.096, 0.26, 16), shellM); cuff.position.y = 0.1; cuff.castShadow = true; pivot.add(cuff);
    const band = new T.Mesh(new T.CylinderGeometry(0.086, 0.09, 0.035, 16), strapM); band.position.y = 0.06; pivot.add(band);
    const top = new T.Mesh(new T.CylinderGeometry(0.085, 0.085, 0.03, 16), accent); top.position.y = 0.215; pivot.add(top);
    (g.userData.boots || (g.userData.boots = [])).push({ pivot, front: sx > 0, ry: b.rotation.y });
  }
  return g;
}
const BOARDS = [makeBoardMesh(0), makeBoardMesh(1), makeBoardMesh(2), makeBoardMesh(3)];
// ---- TABLA Y BOTAS MODELADAS EN BLENDER (equipo.glb, de herramientas/equipo_modelo.py): tabla con cantos, base cóncava
//      y aletas; botas con suela, lengüeta, correas, hebillas y fijación con aro de talón. Sustituyen a las de cajas
//      de makeBoardMesh en cuanto se descargan (si el archivo falla, se quedan las de cajas).
function equipBoards(gltf) {
  const src = n => gltf.scene.getObjectByName(n), sT = src('tabla'), sP = src('bota_pie'), sC = src('bota_cana');
  if (!sT || !sP || !sC) return;
  const canaAt = sC.position.clone().sub(sP.position);              // el tobillo respecto a la suela
  BOARDS.forEach((g, style) => {
    const shell = style === 2 ? 0x7fd83a : style === 3 ? 0x2b2d30 : 0xc9cdc8, det = style === 0 ? 0xc3f53a : style === 2 ? 0x18191b : style === 3 ? 0xd9432f : 0x2a63ff;
    const mats = {}, own = mt => mats[mt.name] || (mats[mt.name] = (() => {
      const c = mt.clone();
      if (mt.name === 'bota') c.color.set(shell); else if (mt.name === 'bota_det') c.color.set(det);
      else if (mt.name === 'tabla_top' && g.userData.topTex) { c.map = g.userData.topTex; c.color.set(0xffffff); }
      return c;
    })());
    const part = o => { const c = o.clone(true); c.position.set(0, 0, 0); c.traverse(m => { if (m.isMesh) { m.castShadow = true; m.material = own(m.material); } }); return c; };
    for (const c of g.children.slice()) g.remove(c);
    g.add(part(sT)); g.userData.boots = [];
    for (const sx of [-1, 1]) {
      const b = new T.Group(); b.position.set(sx * 0.27, 0.056, 0); b.rotation.y = sx * -0.2; g.add(b);
      const pie = part(sP); pie.scale.set(1.12, 1.08, 1.2); pie.position.z = 0.012; b.add(pie);   // algo más grande que el pie del rider, para que no asomen los dedos
      const pivot = new T.Group(); pivot.position.copy(canaAt); pivot.rotation.x = 0.45; b.add(pivot); const cana = part(sC); cana.scale.set(1.1, 1, 1.1); pivot.add(cana);
      g.userData.boots.push({ pivot, front: sx > 0, ry: b.rotation.y });
    }
  });
}
let boardIdx = 0;
boardGroup.add(BOARDS[0]);
function setBoard(i) { boardGroup.remove(BOARDS[boardIdx]); boardIdx = i; boardGroup.add(BOARDS[i]); }

const body = new T.Group(); riderRoot.add(body);   // aquí va el personaje
function setRod(m, r, a, b) { const d = V3().subVectors(b, a), L = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(r, Math.max(L, 1e-3), r); if (L > 1e-6) m.quaternion.setFromUnitVectors(UP, d.normalize()); }
let poseBody = () => {};
const J = {}; for (const k of ['hB', 'hF', 'kB', 'kF', 'fB', 'fF', 'ch', 'hd', 'sB', 'sF', 'eB', 'eF', 'aB', 'aF', 'fw', 'handle', 'toeB', 'toeF']) J[k] = V3();
// c: flexión (0 de pie .. 1 encogido) · lean: + hacia los dedos, - hacia los talones · grab: tipo y fuerza
// movimiento vivo del cuerpo: amortiguación de las piernas (muelle), tensión de la cuerda, giro y respiración
const DYN = { t: 0, absorb: 0, absVel: 0, tension: 0, spin: 0, air: 0, prevSH: 0, prevVs: 0, ropeL: null, bAngRel: null, raley: 0, hold: null, manual: 0, manualOne: 0 };
// sb: hacia qué lado de la tabla está la barca (+1 en regular, la punta; -1 en switch, la cola)
// manos: a ratos (al azar) va con una sola mano y la otra abierta para equilibrarse; y algunas veces, al aterrizar
// un giro, cae con la maneta por la espalda, la otra mano la coge por detrás y la vuelve a traer delante
const HANDS = { one: 0, target: 0, side: 'F', next: 9, back: null };
function updateHands(dt) {
  const R = RIDER, H = HANDS;
  const busy = R.state !== 'ride' || R.charging || R.grind || R.manualT || !GAME.running;
  if (H.back) { H.back.t += dt; if (H.back.t > 2.5 || R.state !== 'ride') H.back = null; H.target = 0; }
  else if (busy) H.target = 0;
  else if ((H.next -= dt) <= 0) {
    if (H.target) { H.target = 0; H.next = rnd(3, 7); }
    else if (rnd() < 0.8) { H.target = 1; H.side = rnd() < 0.85 ? 'F' : 'B'; H.next = rnd(4, 9); }
    else H.next = rnd(3, 6);
  }
  H.one = lerp(H.one, H.target, clamp(dt * 3, 0, 1));
}
function holdingHand() {   // qué mano lleva la maneta ahora: 'F', 'B' o null (las dos)
  const H = HANDS;
  if (H.back) { const t = H.back.t; return t < 1.1 ? H.back.hold : t < 2.15 ? (H.back.hold === 'F' ? 'B' : 'F') : null; }
  return H.one > 0.5 ? H.side : null;
}
// dónde va la mano en cada grab (en la tabla: +x punta, +z canto de los dedos, y arriba) y con qué mano (F delante, B detrás)
// Indy: mano de atrás, canto de los dedos entre los pies · Mute: mano de delante, dedos · Melon: delante, talones
// Stalefish: atrás, talones · Nose y Tail: las puntas
const GRAB_POS = {
  indy: [V3(0.02, 0.13, 0.21), 'B'], mute: [V3(0.1, 0.13, 0.21), 'F'], melon: [V3(0.06, 0.13, -0.21), 'F'], stale: [V3(-0.05, 0.13, -0.21), 'B'],
  nose: [V3(0.55, 0.14, 0.0), 'F'], tail: [V3(-0.55, 0.15, 0.0), 'B'],
};
// tabla tirada en el grab: se sube hacia la mano y se tuerce (punta arriba y de canto), aparte del cuerpo
const BOARD_TW = { on: false, q: new T.Quaternion(), off: V3() };
const twv = v => v.applyQuaternion(BOARD_TW.q).add(BOARD_TW.off);
function computePose(c, lean, grab, grabK, handleOn, raley = 0, sb = 1) {
  const D = DYN, ride = 1 - D.air;
  c = clamp(c + D.absorb + 0.1 * D.tension * ride, 0, 1);   // al cortar fuerte baja el culo y carga las piernas
  const tens = D.tension * ride, breathe = Math.sin(D.t * 2.1) * 0.008, chop = Math.sin(D.t * 3.3) * 0.012 * ride;
  const hy = lerp(0.93, 0.5, c) - Math.abs(lean) * 0.05;
  const hz = -0.06 - 0.1 * c + lean * 0.22;
  J.fF.set(0.27, 0.09, 0); J.fB.set(-0.27, 0.09, 0);
  J.toeF.set(0.3, 0.09, 0.16); J.toeB.set(-0.24, 0.09, 0.16);
  const kz = 0.1 + 0.25 * c + Math.max(0, lean) * 0.1, ky = lerp(0.5, 0.42, c);
  // la pierna de atrás lleva más peso: va algo más doblada y con la rodilla metida hacia dentro
  J.kF.set(0.29 + 0.07 * c * ride, ky + 0.015 * ride, kz + chop); J.kB.set(-0.26 - 0.09 * c * ride, ky - 0.02 * ride, kz + 0.03 * ride - chop);
  if (BOARD_TW.on) {   // pies con la tabla; rodillas arriba y abiertas (la pierna que se queda lejos sale estirada)
    for (const v of [J.fF, J.fB, J.toeF, J.toeB]) twv(v);
    const L = BOARD_TW.off.y;
    J.kF.set(J.fF.x * 0.85 + 0.04, J.fF.y + 0.34 - L * 0.35, J.fF.z + 0.2 + L * 0.25);
    J.kB.set(J.fB.x * 0.85 - 0.02, J.fB.y + 0.32 - L * 0.3, J.fB.z + 0.22 + L * 0.3);
  }
  // cadera algo atrasada respecto a la barca (+X): el rider se cuelga de la cuerda
  const hipBack = (0.07 + 0.08 * tens) * sb;
  const sway = (Math.sin(D.t * 0.83) * 0.018 + Math.sin(D.t * 1.9) * 0.008) * ride;
  J.hF.set(-hipBack + 0.11 + sway, hy, hz); J.hB.set(-hipBack - 0.11 + sway, hy, hz);
  // hombros abiertos hacia la barca al remolcar (los dos brazos a la vista); en el aire y en el grab, de lado, de cara a la ola
  const tw = lerp(0.85, 0.18, D.air * (grab && grabK > 0 ? 1 : 0.55));
  const fwd = lerp(0.04, 0.3, c) + Math.max(0, lean) * 0.12;
  J.ch.set((-0.16 - 0.06 * (1 - c) - 0.14 * tens) * sb, hy + lerp(0.45, 0.36, c) + breathe, hz + fwd);
  // grab: el pecho baja hacia la tabla y las rodillas suben (si no, la mano no llega y se queda en la rodilla)
  const GPi = grab && grabK > 0 ? GRAB_POS[grab] : null;
  if (GPi) {
    const sd = Math.sign(GPi[0].z), k = grabK;
    J.ch.y -= 0.12 * k; J.ch.z += 0.1 * sd * k; J.ch.x += GPi[0].x * 0.2 * k;
    J.hF.y -= 0.04 * k; J.hB.y -= 0.04 * k;
  }
  J.fw.set(Math.sin(tw) * sb, 0, Math.cos(tw)).normalize();
  const sl = V3(Math.cos(tw), 0, -Math.sin(tw) * sb).multiplyScalar(0.19);
  J.sF.copy(J.ch).add(sl).add(V3(0, 0.04, 0)); J.sB.copy(J.ch).sub(sl).add(V3(0, 0.04, 0));
  J.hd.copy(J.ch).add(V3((0.05 + 0.04 * tens) * sb + Math.sin(D.t * 0.7) * 0.02, 0.27, 0.03 + fwd * 0.2 + Math.sin(D.t * 0.43) * 0.015));
  // la maneta a la altura de la cadera delantera, hacia la barca
  // brazos: relajados y algo doblados con la maneta en la cadera; estirados al tirar la cuerda en el corte;
  // al despegar recoge la maneta hacia la cadera (pullIn) y en el aire la lleva baja y pegada
  const pull = 0.44 + 0.16 * tens - 0.25 * D.spin - 0.14 * (D.pullIn || 0) - 0.06 * D.air * (1 - D.spin);
  J.handle.set(pull * sb, hy - 0.05 + 0.1 * D.spin, hz + 0.22 + fwd * 0.4 - 0.08 * D.spin);
  J.aF.copy(J.handle).add(V3(0, 0, -0.1)); J.aB.copy(J.handle).add(V3(0, 0, 0.1));
  if (grab && grabK > 0) {
    const GP = GRAB_POS[grab];
    if (GP) {
      const hand = GP[1] === 'F' ? J.aF : J.aB, tgt = GP[0].clone(); if (BOARD_TW.on) twv(tgt);
      hand.lerp(tgt, grabK);
      J.handle.lerp(V3(0.68 * sb, J.ch.y - 0.04, J.ch.z + 0.05), grabK);   // brazo de la cuerda estirado, a la altura del hombro
      if (GP[1] === 'F') J.aB.copy(J.handle); else J.aF.copy(J.handle);
    }
  }
  if (handleOn && !(grab && grabK > 0) && D.air < 0.5) {
    // brazo libre: estirado y hacia atrás, lejos de la barca (como en el vídeo), con un leve balanceo
    // suelto y algo doblado, colgando junto al cuerpo y balanceándose (al cortar se abre para equilibrarse)
    const H = HANDS, open = 0.2 * tens, free = k => k === 'F' ? V3().copy(J.sF).add(V3(0.14 * sb, -0.36 + open + Math.sin(D.t * 1.3) * 0.03, 0.3))
                                           : V3().copy(J.sB).add(V3((-0.26 - open) * sb, -0.4 + open * 1.2 + Math.sin(D.t * 1.1) * 0.04, 0.12 + Math.sin(D.t * 0.9) * 0.03));
    if (H.back) {
      const t = H.back.t, A = H.back.hold, O = A === 'F' ? 'B' : 'F', aA = 'a' + A, aO = 'a' + O;
      const back = V3(0.04 * sb, hy + 0.04, hz - 0.2), front = J.handle.clone();
      const toFront = ss(clamp((t - 1.6) / 0.7, 0, 1));
      J.handle.lerpVectors(back, front, toFront);
      // A: la lleva por detrás hasta que la coge la otra; se abre y al final vuelve a la maneta
      const relA = ss(clamp((t - 1.15) / 0.35, 0, 1)), backA = ss(clamp((t - 2.0) / 0.4, 0, 1));
      J[aA].lerpVectors(J.handle, free(A), relA * (1 - backA));
      if (t > 2.0) J[aA].lerpVectors(free(A), V3().copy(J.handle).add(V3(0, 0, A === 'F' ? -0.1 : 0.1)), backA);
      // O: abierta para equilibrarse, va a buscarla por la espalda y se la trae delante
      const grabO = ss(clamp((t - 0.85) / 0.35, 0, 1));
      J[aO].lerpVectors(free(O), V3().copy(J.handle).add(V3(0, 0, t > 2.0 ? (O === 'F' ? -0.1 : 0.1) * backA : 0)), grabO);
      // codos hacia fuera y hacia atrás cuando la mano va por la espalda
      H.backElbow = 1 - toFront;
    } else if (H.one > 0.01) {
      const hold = 'a' + H.side, fr = H.side === 'F' ? 'B' : 'F';
      J.handle.lerp(V3(J.hF.x + 0.14 * sb, hy + 0.03, hz + 0.15), 0.45 * H.one);   // con una mano, la maneta pegada a la cadera de delante
      J[hold].lerp(J.handle, H.one);
      J['a' + fr].lerp(free(fr), H.one);
      H.backElbow = 0;
    } else H.backElbow = 0;
  } else HANDS.backElbow = 0;
  if (!handleOn) { J.aF.copy(J.sF).add(V3(0.1, -0.45, 0.25)); J.aB.copy(J.sB).add(V3(-0.15, -0.4, 0.3)); }
  // ---- en el aire la maneta apunta siempre a la barca (la cuerda tira de ella). Al girar, en el cuerpo da la vuelta
  //      a la cintura: con el pecho hacia la barca va delante con las dos manos; con la espalda hacia la barca va pegada
  //      a la espalda, las dos manos se juntan detrás y una se la pasa a la otra (el paso de maneta de los 360)
  D.hold = null;
  const RL = D.ropeL;
  if (RL && handleOn && D.air > 0.01 && !(grab && grabK > 0)) {
    const k = ss(D.air), rk = ss(clamp(D.raley, 0, 1));
    // ángulo de la cuerda por el lado de la espalda (0 = hacia la punta de delante, 90° = la espalda justo hacia la barca)
    //  (medido desde cómo salió: de talones la cuerda ya va algo por detrás y eso no es un paso de maneta)
    const bAng = D.bAngRel !== null ? D.bAngRel : Math.atan2(-RL.z, RL.x * sb);
    // la cuerda «como si hubiera salido recto»: las manos y la maneta siguen el giro del cuerpo desde el despegue
    const hz0 = Math.hypot(RL.x, RL.z), RV = V3(hz0 * Math.cos(bAng) * sb, RL.y, -hz0 * Math.sin(bAng));
    const behind = ss(clamp((bAng - 0.72) / 0.45, 0, 1)) * ss(clamp((2.42 - bAng) / 0.45, 0, 1)), vert = clamp(Math.abs(RV.y) * 1.4, 0, 1);
    const cx0 = (J.hF.x + J.hB.x) / 2, r = lerp(lerp(clamp(pull, 0.3, 0.5), 0.26, behind), 0.24, vert);
    const hp = V3(cx0, hy - 0.02, hz).addScaledVector(RV, r);
    hp.z += 0.18 * (1 - behind) * (1 - vert); hp.y += 0.04 * behind;
    if (rk > 0) {   // raley: los brazos estirados hacia la barca desde los hombros
      const shc = V3().addVectors(J.sF, J.sB).multiplyScalar(0.5).addScaledVector(RL, 0.62);
      hp.lerp(shc, rk);
    }
    J.handle.lerp(hp, k);
    const bar = V3(-RV.z, 0, RV.x).multiplyScalar(sb); if (bar.lengthSq() < 1e-4) bar.set(0, 0, 1); bar.normalize();
    const gF = V3().copy(J.handle).addScaledVector(bar, -0.1 * (1 - 0.6 * behind)), gB = V3().copy(J.handle).addScaledVector(bar, 0.1 * (1 - 0.6 * behind));
    // la mano del lado de la maneta la lleva; en medio (justo con la espalda a la barca) la llevan las dos: ahí se pasa
    const hF = lerp(1, clamp((RV.x + 0.15) / 0.3, 0, 1), behind * (1 - rk)), hB = lerp(1, clamp((0.15 - RV.x) / 0.3, 0, 1), behind * (1 - rk));
    const freeF = V3().copy(J.sF).add(V3(0.42, -0.3, 0.18)), freeB = V3().copy(J.sB).add(V3(-0.42, -0.3, 0.18));   // la libre, abierta para equilibrarse
    J.aF.lerp(V3().lerpVectors(freeF, gF, ss(hF)), k); J.aB.lerp(V3().lerpVectors(freeB, gB, ss(hB)), k);
    D.hold = hF > 0.5 && hB < 0.5 ? 'F' : hB > 0.5 && hF < 0.5 ? 'B' : null;
    HANDS.backElbow = Math.max(HANDS.backElbow || 0, behind * k);
  }
  // ---- raley: piernas estiradas hacia atrás (rodillas en línea con cadera y pies) y el cuerpo arqueado, la cabeza alta
  if (D.raley > 0.01 && handleOn) {
    const k = ss(clamp(D.raley, 0, 1));
    J.kF.lerp(V3().lerpVectors(J.hF, J.fF, 0.5).add(V3(0, 0, 0.02)), k); J.kB.lerp(V3().lerpVectors(J.hB, J.fB, 0.5).add(V3(0, 0, 0.02)), k);
    J.hF.y += 0.08 * k; J.hB.y += 0.08 * k;                       // cadera lejos de los pies: las piernas rectas
    J.hd.y += 0.02 * k;                                          // la cabeza levantada, mirando a la barca
  }
  // ---- manual: la cadera atrás sobre la cola y el pecho hacia delante (la tabla sube, el cuerpo no se tumba);
  //      a fondo, suelta la mano de atrás y la lleva estirada hacia atrás
  if (D.manual > 0.01 && handleOn) {
    const m = D.manual, fw = sb;
    J.hF.x -= 0.1 * fw * m; J.hB.x -= 0.1 * fw * m; J.hF.y -= 0.05 * m; J.hB.y -= 0.05 * m;
    J.ch.x += 0.36 * fw * m; J.hd.x += 0.46 * fw * m; J.sF.x += 0.36 * fw * m; J.sB.x += 0.36 * fw * m;
    J.kF.x += 0.06 * fw * m; J.kB.x += 0.03 * fw * m;
    J.handle.x += 0.3 * fw * m; J.aF.x += 0.3 * fw * m; J.aB.x += 0.3 * fw * m;
    if (D.manualOne > 0.01) {
      const o = D.manualOne, lead = fw > 0 ? 'F' : 'B', back = lead === 'F' ? 'B' : 'F';
      J['a' + lead].lerp(J.handle, o);
      const sh = J['s' + back];
      // el brazo libre, abierto hacia atrás a la altura del hombro para equilibrarse. El cuerpo está inclinado con la
      // tabla (la punta arriba), así que «atrás en horizontal» es hacia la cola y hacia arriba
      const ang = 0.62 * m;
      J['a' + back].lerp(V3(sh.x - 0.56 * Math.cos(ang) * fw, sh.y + 0.56 * Math.sin(ang) + 0.06, sh.z - 0.2), o);
      D.hold = lead;
    }
  }
  // codos: casi rectos cuando tira la cuerda, más doblados cuando está suelta o en los giros
  const bend = 0.04 - 0.03 * tens + 0.08 * D.spin;
  J.eF.lerpVectors(J.sF, J.aF, 0.5).add(V3(0, -bend, 0.05 + bend * 0.4)); J.eB.lerpVectors(J.sB, J.aB, 0.5).add(V3(0, -bend, 0.05 + bend * 0.4));
  if (HANDS.backElbow > 0.01) {   // mano por detrás: el codo sale hacia fuera y atrás (si no, el brazo atraviesa el cuerpo)
    const be = HANDS.backElbow;
    for (const k of ['F', 'B']) { if (J['a' + k].z < hz - 0.08) J['e' + k].add(V3((k === 'F' ? 0.12 : -0.12) * sb * be, 0.02 * be, -0.06 * be)); }
  }
}

// cuerda y maneta
const ropeMat = MAT(0xf2e9c8, 0.7);
const rope = new T.Mesh(CYL, ropeMat); rope.castShadow = true; scene.add(rope);
const handleMesh = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 0.36, 10), MAT(0x1a1a1a, 0.5)); handleMesh.castShadow = true; scene.add(handleMesh);
// ---- CORTINAS DE AGUA: láminas de agua pulverizada que se estiran según vuelan (el abanico que levanta el canto,
//      el chorro de la hélice, el salpicón al caer). Son cuadrados instanciados que miran a la cámara.
const SH_N = 400;
const shGeo = new T.InstancedBufferGeometry();
shGeo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
shGeo.setIndex([0, 1, 2, 0, 2, 3]);
const shPos = new Float32Array(SH_N * 3), shVel = new Float32Array(SH_N * 3), shLS = new Float32Array(SH_N * 3), shMax = new Float32Array(SH_N);
shGeo.setAttribute('iPos', new T.InstancedBufferAttribute(shPos, 3));
shGeo.setAttribute('iVel', new T.InstancedBufferAttribute(shVel, 3));
shGeo.setAttribute('iLS', new T.InstancedBufferAttribute(shLS, 3));   // (vida 1→0, tamaño, semilla)
shGeo.instanceCount = SH_N;
const shMat = new T.ShaderMaterial({
  uniforms: { tNoise: U.tNoise },
  vertexShader: `attribute vec3 iPos; attribute vec3 iVel; attribute vec3 iLS; varying vec2 vC; varying vec3 vLS;
    void main(){ vC = position.xy; vLS = iLS; float age = 1.0 - iLS.x;
      vec3 ax = normalize(iVel + vec3(0.0, 0.001, 0.0)), side = normalize(cross(ax, cameraPosition - iPos));
      float s = iLS.x > 0.0 ? iLS.y * (0.4 + 1.25 * age) : 0.0;
      vec3 p = iPos + ax * position.y * s * 2.1 + side * position.x * s * 0.8;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  fragmentShader: `uniform sampler2D tNoise; varying vec2 vC; varying vec3 vLS;
    void main(){ float r = length(vC); if (r > 1.0) discard;
      float n = texture2D(tNoise, vC * 0.23 + vLS.z * vec2(7.3, 3.1)).r, n2 = texture2D(tNoise, vC * 0.9 + vLS.z * vec2(1.7, 9.2)).r;
      float puff = smoothstep(1.0, 0.25, r), age = 1.0 - vLS.x;
      // al principio es una lámina casi entera; según envejece se rompe en gotas y se deshace
      float a = puff * smoothstep(0.40 + age * 0.33, 0.82 + age * 0.14, n * 0.65 + n2 * 0.5 + puff * 0.22) * smoothstep(0.0, 0.12, age) * smoothstep(0.0, 0.5, vLS.x);
      if (a < 0.01) discard;
      gl_FragColor = vec4(mix(vec3(0.60, 0.75, 0.84), vec3(0.93), n2 * 0.6 + puff * 0.4), a * 0.6); }`,
  transparent: true, depthWrite: false, side: T.DoubleSide
});
const sheets = new T.Mesh(shGeo, shMat); sheets.frustumCulled = false; sheets.renderOrder = 3; scene.add(sheets);
let shHead = 0;
function emitSheet(x, y, z, vx, vy, vz, size = 0.5, life = 0.7) {
  const i = shHead; shHead = (shHead + 1) % SH_N;
  shPos[i * 3] = x; shPos[i * 3 + 1] = y; shPos[i * 3 + 2] = z; shVel[i * 3] = vx; shVel[i * 3 + 1] = vy; shVel[i * 3 + 2] = vz;
  shLS[i * 3] = 1; shLS[i * 3 + 1] = size; shLS[i * 3 + 2] = rnd(); shMax[i] = life;
}
function updateSheets(dt) {
  for (let i = 0; i < SH_N; i++) {
    if (shLS[i * 3] <= 0) continue;
    shLS[i * 3] -= dt / shMax[i];
    shVel[i * 3 + 1] -= 7.5 * dt; shVel[i * 3] *= 1 - 1.6 * dt; shVel[i * 3 + 2] *= 1 - 1.6 * dt;
    shPos[i * 3] += shVel[i * 3] * dt; shPos[i * 3 + 1] += shVel[i * 3 + 1] * dt; shPos[i * 3 + 2] += shVel[i * 3 + 2] * dt;
    if (shPos[i * 3 + 1] < -0.3) shLS[i * 3] = 0;
  }
  shGeo.attributes.iPos.needsUpdate = true; shGeo.attributes.iVel.needsUpdate = true; shGeo.attributes.iLS.needsUpdate = true;
}
// salpicón redondo (al caer al agua o al despegar de la estela): k = fuerza
function splashSheets(x, z, k) {
  const n = Math.round(6 + k * 9);
  for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(1.2, 3.2) * k; emitSheet(x + Math.cos(a) * 0.3, 0.1, z + Math.sin(a) * 0.3, Math.cos(a) * v, rnd(2.2, 4.6) * Math.sqrt(k), Math.sin(a) * v, rnd(0.3, 0.6) * (0.7 + 0.5 * k), rnd(0.5, 0.95)); }
}

// =====================================================================================
//  ESTELA DE LA TABLA: franja de espuma que deja el canto al cortar el agua
// =====================================================================================
const TRAIL_N = 110, TRAIL_LIFE = 4.0;
const trail = { pts: [], acc: 0 };
const trailGeo = new T.BufferGeometry();
const trPos = new Float32Array(TRAIL_N * 2 * 3), trA = new Float32Array(TRAIL_N * 2), trU = new Float32Array(TRAIL_N * 2);
trailGeo.setAttribute('position', new T.BufferAttribute(trPos, 3));
trailGeo.setAttribute('aA', new T.BufferAttribute(trA, 1));
trailGeo.setAttribute('aU', new T.BufferAttribute(trU, 1));
{ const idx = []; for (let i = 0; i < TRAIL_N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } trailGeo.setIndex(idx); }
const trailMat = new T.ShaderMaterial({
  uniforms: { tNoise: U.tNoise, uTime: U.uTime },
  vertexShader: `attribute float aA; attribute float aU; varying float vA; varying float vU; varying vec2 vW;
    void main(){ vA = aA; vU = aU; vW = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform sampler2D tNoise; uniform float uTime; varying float vA; varying float vU; varying vec2 vW;
    void main(){ float edge = 1.0 - abs(vU * 2.0 - 1.0); float n = texture2D(tNoise, vW * 0.35 + uTime * 0.02).r;
      float n2 = texture2D(tNoise, vW * 1.3 - uTime * 0.03).r;
      // espuma rota en hilos y burbujas, no una raya lisa
      float a = vA * smoothstep(0.0, 0.6, edge) * smoothstep(0.28, 0.72, n * 0.7 + n2 * 0.5); if (a < 0.02) discard;
      gl_FragColor = vec4(vec3(0.80, 0.86, 0.88), clamp(a, 0.0, 0.8)); }`,
  transparent: true, depthWrite: false, side: T.DoubleSide,
});
const trailMesh = new T.Mesh(trailGeo, trailMat); trailMesh.frustumCulled = false; trailMesh.renderOrder = 2; scene.add(trailMesh);
function updateTrail(dt, t) {
  const R = RIDER, riding = R.state === 'ride' || R.state === 'start';
  for (const q of trail.pts) q.age += dt;
  trail.acc += dt;
  if (trail.acc > 0.03) {
    trail.acc = 0;
    // el punto sale de la cola de la tabla (lo que va detrás según hacia dónde se mueve)
    const v = R.vel, sp = Math.hypot(v.x, v.z) || 1;
    trail.pts.unshift({ x: R.pos.x - v.x / sp * 0.55, z: R.pos.z - v.z / sp * 0.55, age: 0, on: riding, k: clamp(Math.abs(R.edge) * 2.2 + 0.35, 0.35, 1) });
    if (trail.pts.length > TRAIL_N) trail.pts.length = TRAIL_N;
  }
  const P = trail.pts;
  for (let i = 0; i < TRAIL_N; i++) {
    const q = P[Math.min(i, P.length - 1)];
    if (!q) continue;
    const q2 = P[Math.min(i + 1, P.length - 1)], q0 = P[Math.min(Math.max(i - 1, 0), P.length - 1)];
    let dx = q0.x - q2.x, dz = q0.z - q2.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const life = clamp(1 - q.age / TRAIL_LIFE, 0, 1), w = (0.2 + 0.95 * (1 - life)) * q.k;   // la espuma se abre según queda atrás
    const y = surfaceH(q.x, q.z, t) + 0.04;
    trPos.set([q.x - dz * w, y, q.z + dx * w, q.x + dz * w, y, q.z - dx * w], i * 6);
    const a = i < P.length && q.on ? life * life * 0.5 * q.k : 0;
    trA[i * 2] = trA[i * 2 + 1] = a; trU[i * 2] = 0; trU[i * 2 + 1] = 1;
  }
  trailGeo.attributes.position.needsUpdate = true; trailGeo.attributes.aA.needsUpdate = true; trailGeo.attributes.aU.needsUpdate = true;
}
const mkStick = () => ({ x: 0, y: 0, on: false, t0: 0, maxR: 0, ang: null, turn: 0, tapEv: false, circleEv: 0 });
const IN = { L: mkStick(), R: mkStick(), kb: {}, seq: [] };
const STICK_R = 56;
const touches = new Map();
function stickTouchStart(side, x, y) {
  const s = IN[side];
  s.on = true; s.x = 0; s.y = 0; s.t0 = performance.now(); s.maxR = 0; s.ang = null; s.turn = 0; s.circled = false;
  $(side === 'L' ? 'stL' : 'stR').classList.add('on');
}
function stickTouchEnd(side) {
  const s = IN[side];
  if (performance.now() - s.t0 < 240 && s.maxR < 0.45) s.tapEv = true;   // toque corto = «tap»
  s.relEv = { x: s.x, y: s.y, circled: s.circled };                       // al soltar (el pop con el stick derecho)
  s.on = false; s.x = 0; s.y = 0; s.ang = null; s.turn = 0;
  $(side === 'L' ? 'stL' : 'stR').classList.remove('on');
}
// cada vuelta: el ángulo acumulado con el stick fuera; media vuelta = evento de círculo
function trackCircle(s) {
  const r = Math.hypot(s.x, s.y); s.maxR = Math.max(s.maxR, r);
  if (r > 0.55) {
    const a = Math.atan2(s.y, s.x);
    if (s.ang !== null) { let d = a - s.ang; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; s.turn += d; }
    s.ang = a;
    if (Math.abs(s.turn) >= Math.PI * 0.92) { s.circleEv = Math.sign(s.turn); s.turn = 0; s.circled = true; }
  } else if (r < 0.3) { s.ang = null; s.turn = 0; }
}
function moveStick(t, e) {
  let dx = (e.clientX - t.x0) / t.rad, dy = -(e.clientY - t.y0) / t.rad;
  const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
  if (l < 0.3) { dx = 0; dy = 0; }                       // el centro (OLLIE) no apunta a ningún truco
  IN[t.side].x = dx; IN[t.side].y = dy; trackCircle(IN[t.side]);
}
function readSticks() {
  if (!waking()) return { L: { x: 0, y: 0, tap: false, circle: 0 }, R: { x: 0, y: 0, tap: false, circle: 0, hold: false, rel: null } };
  if (false) {   // intro: carvea solo, suave, sin saltar
    if (RIDER.state === 'fallen' && RIDER.fallT > 2) getUp();
    return { L: { x: Math.sin(GAME.t * 0.32) > 0.2 ? 0.75 : Math.sin(GAME.t * 0.32) < -0.2 ? -0.75 : 0, y: 0, tap: false, circle: 0 }, R: { x: 0, y: 0, tap: false, circle: 0, hold: false, rel: null } };
  }
  const k = IN.kb, air = RIDER.state === 'air';
  const L = { x: IN.L.x, y: IN.L.y, tap: IN.L.tapEv, circle: IN.L.circleEv };
  const R = { x: IN.R.x, y: IN.R.y, tap: IN.R.tapEv, circle: IN.R.circleEv, hold: IN.R.on || !!k.Space, rel: IN.R.relEv || null };
  IN.L.tapEv = IN.R.tapEv = false; IN.L.circleEv = IN.R.circleEv = 0; IN.L.relEv = IN.R.relEv = null;
  // Espacio = el centro del stick derecho: mantener agacha, soltar salta
  if (k.Space) prevSpace = true; else if (prevSpace) { prevSpace = false; R.rel = { x: 0, y: k.KeyR ? -1 : 0, circled: false }; }
  // Riding: ← → carvean (soltar la flecha = pop) · Espacio ollie. Grabs: G (+ flechas para el tweak), O la otra mano
  if (!air) { if (k.ArrowLeft) L.x = -1; if (k.ArrowRight) L.x = 1; if (k.ArrowUp) L.y = 1; if (k.ArrowDown) L.y = -1; }
  if (air && k.KeyG) {
    L.y = 1; L.x = 0;                                   // G solo = Indy
    if (k.ArrowUp) { L.y = 1; L.x = 0; } if (k.ArrowDown) { L.y = -1; L.x = 0; }
    if (k.ArrowLeft) { L.x = -1; L.y = 0; } if (k.ArrowRight) { L.x = 1; L.y = 0; }
  }
  if (k.KeyW) R.y = 1; if (k.KeyS) R.y = -1; if (k.KeyA) R.x = -1; if (k.KeyD) R.x = 1;
  if (k.KeyR) { R.y = -1; R.x = 0; R.raleyKey = true; }
  if (IN.raleyBtn) R.raleyBtn = true;
  if (IN.kbSBend) { R.circle = 1; IN.kbSBend = false; }
  return { L, R };
}
let prevSpace = false;

// ---- dibujo de los sticks: aro con flechas y palabras, bola que sigue al dedo, aro de aterrizaje
function stickSVG(words) {
  const chev = (rot) => `<path d="M-7,-62 L0,-69 L7,-62" transform="rotate(${rot})" />`;
  return `<svg class="dirs" viewBox="-70 -70 140 140" aria-hidden="true">
    <circle r="66" class="rim"/><circle r="66" class="land" id="__land"/>
    ${chev(0)}${chev(90)}${chev(180)}${chev(270)}
    <text x="0" y="-41">${words[0]}</text><text x="44" y="4">${words[1]}</text><text x="0" y="49">${words[2]}</text><text x="-44" y="4">${words[3]}</text></svg>
    <i class="knob">${''}</i>`;
}
$('stL').innerHTML = stickSVG(['180', 'CARVE', 'MANUAL', 'CARVE']).replace('id="__land"', 'id="w_landL"');
$('stR').innerHTML = stickSVG(['SPIN', 'ROLL', 'SPIN', 'ROLL']).replace('id="__land"', 'id="w_landR"');
function drawSticks(S) {
  for (const [id, s] of [['stL', S.L], ['stR', S.R]]) {
    const k = $(id).querySelector('.knob'); k.style.transform = `translate(${(s.x * 40).toFixed(1)}px, ${(-s.y * 40).toFixed(1)}px)`;
  }
  $('stR').classList.toggle('armed', RIDER.armed);
  $('stL').classList.toggle('armed', RIDER.otherHand);
}
function setLandRing(frac, ok) {
  const c = $('landR'); if (!c) return;
  const L = 2 * Math.PI * 66;
  c.style.strokeDasharray = `${(L * clamp(frac, 0, 1)).toFixed(1)} ${L.toFixed(1)}`;
  c.style.stroke = ok ? 'var(--lima)' : 'rgba(255,255,255,.75)';
  c.style.opacity = frac > 0 ? 1 : 0;
}
function sfxPop(q) { sfxThump(140, 0.18 + 0.12 * q, 0.12); sfxBurst(0.28, 900, 2600, 0.12 + 0.1 * q, 'bandpass', 1.2); }   // el canto suelta el agua y sale volando
const MODULES = [
  { type: 'kicker', x: 260 + MOVX, z: -120 + MOVZ + 9, dir: 1, L: 5, W: 3, H: 1.4 },
  { type: 'rail', x: 470 + MOVX, z: -120 + MOVZ - 9, dir: 1, L: 12, H: 0.8 },
  { type: 'kicker', x: 470 + MOVX, z: -310 + MOVZ - 9, dir: -1, L: 5, W: 3, H: 1.4 },
  { type: 'rail', x: 240 + MOVX, z: -310 + MOVZ + 9, dir: -1, L: 12, H: 0.8 },
];
function modLocal(m, p) { return { u: (p.x - m.x) * m.dir, v: p.z - m.z }; }
{
  const floatM = MAT(0x1f6fb5, 0.55), topM = MAT(0x26292d, 0.6), sideM = MAT(0xf2f2ee, 0.6), pipeM = MAT(0xf2c21b, 0.35, 0.6), legM = MAT(0xd8dadc, 0.4, 0.6);
  const logo = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#f2f2ee'; c.fillRect(0, 0, w, h); c.fillStyle = '#c8202a'; c.font = 'italic 900 70px Arial Black, sans-serif'; c.fillText('LEVANTE', 40, 92); });
  for (const m of MODULES) {
    const g = new T.Group(); g.position.set(m.x, 0, m.z); g.rotation.y = m.dir > 0 ? 0 : Math.PI; MODG.add(g);
    if (m.type === 'kicker') {
      // perfil curvo de la rampa (sube hacia +x) extruido a lo ancho
      const sh = new T.Shape(); sh.moveTo(-m.L / 2, -0.25);
      for (let i = 0; i <= 16; i++) { const k = i / 16; sh.lineTo(-m.L / 2 + k * m.L, Math.pow(k, 1.7) * m.H); }
      sh.lineTo(m.L / 2, -0.25); sh.lineTo(-m.L / 2, -0.25);
      const geo = new T.ExtrudeGeometry(sh, { depth: m.W, bevelEnabled: false }); geo.translate(0, 0, -m.W / 2);
      const k = new T.Mesh(geo, [topM, sideM]); k.castShadow = true; k.receiveShadow = true; g.add(k);
      const lg = new T.Mesh(new T.PlaneGeometry(2.4, 0.6), MAT(0xffffff, 0.6, 0, { map: logo })); lg.position.set(m.L * 0.18, 0.45, m.W / 2 + 0.01); g.add(lg);
      const lg2 = lg.clone(); lg2.rotation.y = Math.PI; lg2.position.z = -m.W / 2 - 0.01; g.add(lg2);
      for (const zz of [-m.W / 2 + 0.4, m.W / 2 - 0.4]) box(m.L + 0.4, 0.5, 0.7, floatM, 0, -0.1, zz, g);   // flotadores azules
    } else {
      const pipe = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, m.L, 14), pipeM); pipe.rotation.z = Math.PI / 2; pipe.position.y = m.H; pipe.castShadow = true; g.add(pipe);
      for (let x = -m.L / 2 + 0.6; x <= m.L / 2 - 0.5; x += 2.7) {
        rod(V3(x, 0.15, 0), V3(x, m.H - 0.05, 0), 0.05, legM, g);
        box(1.2, 0.45, 1.2, floatM, x, -0.05, 0, g);
      }
      box(m.L, 0.12, 0.5, MAT(0x2a2d31, 0.6), 0, 0.15, 0, g);    // la viga que une los flotadores
    }
  }
}
const balBar = document.createElement('div'); balBar.id = 'w_balBar'; balBar.innerHTML = '<b>EQUILIBRIO</b><i></i>'; HUD.appendChild(balBar);
function startRail(m) {
  const R = RIDER; R.state = 'rail'; R.air = null; R.vy = 0; R.omega = 0; setLandRing(0, false);
  R.rail = { m, t: 0, t0: performance.now(), bal: rnd(-0.12, 0.12), bv: rnd(-0.3, 0.3) };
  balBar.style.display = 'block'; say('BOARDSLIDE', '', 1);
  sfxThump(160, 0.25, 0.1); sfxBurst(0.25, 2600, 1800, 0.08, 'bandpass', 2);   // el golpe metálico al caer en el tubo
}
function endRail(ollie) {
  const R = RIDER, rl = R.rail; R.rail = null; balBar.style.display = 'none';
  const rep = R.history.Rail || 0; R.history.Rail = rep + 1;
  const pts = Math.round((150 + 350 * Math.min(rl.t, 2.5) + (ollie ? 200 : 0)) * Math.pow(0.8, rep) / 10) * 10;
  R.score += pts; $('score').textContent = R.score.toLocaleString('es-ES');
  REC.bestTrickPts < pts && (REC.bestTrickPts = pts, REC.bestTrick = 'Boardslide');
  R.state = 'ride'; pop(ollie ? 0.8 : 0.1, ollie ? 'ollie' : 'hop');
  say(`Boardslide${ollie ? ' to Ollie' : ''}<small>+${pts.toLocaleString('es-ES')}</small>`, '', 1.8);
}
function updateRail(dt, S) {
  const R = RIDER, rl = R.rail, m = rl.m; rl.t += dt;
  R.y = m.H + 0.04; R.vy = 0; R.omega = 0;
  // equilibrio: se va solo hacia un lado (cada vez más) y se corrige con el círculo izquierdo
  rl.bv += (rnd(-1, 1) * 2.4 + rl.bal * 2.2 - S.L.x * 4.2 * (CAM.mode === 2 ? -1 : 1)) * dt; rl.bv *= 1 - 1.2 * dt; rl.bal += rl.bv * dt;
  balBar.querySelector('i').style.left = (50 + clamp(rl.bal, -1, 1) * 50) + '%';
  R.lean = lerp(R.lean, rl.bal * 0.8, clamp(dt * 8, 0, 1)); R.crouch = lerp(R.crouch, 0.5, clamp(dt * 6, 0, 1));
  const { u, v } = modLocal(m, R.pos);
  if (Math.abs(rl.bal) > 1) { R.rail = null; balBar.style.display = 'none'; fall('¡TE HAS CAÍDO DEL RAIL!'); return; }
  // ollie para salir: una pulsación NUEVA (soltar el GRIND con el que entraste no cuenta)
  if (S.R.rel && !S.R.rel.circled && Math.hypot(S.R.rel.x, S.R.rel.y) < 0.35 && IN.R.t0 > rl.t0) { endRail(true); return; }
  if (u > m.L / 2 || Math.abs(v) > 1.4) endRail(false);
}
// en el aire: ¿hay una barandilla debajo para entrar en grind?
function railBelow() {
  const R = RIDER;
  for (const m of MODULES) {
    if (m.type !== 'rail') continue;
    const { u, v } = modLocal(m, R.pos);
    if (u > -m.L / 2 + 0.3 && u < m.L / 2 - 1.2 && Math.abs(v) < 0.9 && R.y > m.H - 0.3 && R.y < m.H + 2.2) return m;
  }
  return null;
}
// en el agua: ¿estamos subiendo una rampa?
function kickerUnder() {
  const R = RIDER;
  for (const m of MODULES) {
    if (m.type !== 'kicker') continue;
    const { u, v } = modLocal(m, R.pos);
    if (u > -m.L / 2 && u < m.L / 2 + 0.3 && Math.abs(v) < m.W / 2 + 0.2) return { m, u, h: u >= m.L / 2 ? m.H : Math.pow((u + m.L / 2) / m.L, 1.7) * m.H };
  }
  return null;
}
let ROPE = 22.9;   // 75 pies, como en Pocket Shredders (online: cada uno con un largo distinto)
const RIDER = {
  state: 'ride', theta: 0.05, omega: 0, y: 0, vy: 0, pos: V3(), prevPos: V3(), vel: V3(),
  sw: false, yaw: 0, yawAnim: 0, edge: 0, crouch: 0.35, lean: 0,
  charging: false, prevS: 0, prevU: 2, lateWin: 0, lateQ: 0,
  air: null, spaceFlick: 0, ollieArm: 0, fallT: 0, startT: 0,
  armed: false, wrapped: 0, otherHand: false,
  banger: 0, bangerOn: false, twoUp: 0, rollers: null, score: 0, history: {},
};
const tmp = { a: V3(), b: V3(), c: V3(), n: V3(), q: new T.Quaternion(), q2: new T.Quaternion(), m: new T.Matrix4(), e: new T.Euler(), p: {} };
const boatPose = { x: 0, z: 0, hx: 0, hz: 1 };
const towW = V3(), boatVel = V3();

function trailDir(out) {
  // dirección desde el punto de remolque hacia donde estaba la barca hace ~20 m (la cuerda sigue la estela)
  trackBack(BOAT.transom + 19, tmp.p);
  out.set(tmp.p.x - towW.x, 0, tmp.p.z - towW.z).normalize();
  return out;
}
function riderFromTheta(theta, out) {
  const d = trailDir(tmp.a), px = -d.z, pz = d.x;
  const Lh = Math.sqrt(Math.max(1, ROPE * ROPE - 1.4 * 1.4));
  return out.set(towW.x + Lh * (Math.cos(theta) * d.x + Math.sin(theta) * px), 0, towW.z + Lh * (Math.cos(theta) * d.z + Math.sin(theta) * pz));
}
function say(html, cls = '', sec = 1.6) { const el = $('trick'); el.innerHTML = html; el.className = cls; el.style.opacity = 1; clearTimeout(say.t); say.t = setTimeout(() => el.style.opacity = 0, sec * 1000); }
function msg(t, sec = 0) { const el = $('msg'); el.textContent = t; el.style.opacity = t ? 1 : 0; clearTimeout(msg.t); if (sec) msg.t = setTimeout(() => el.style.opacity = 0, sec * 1000); }
function landLabel(text, cls) { const el = $('landTxt'); el.textContent = text; el.className = cls; el.style.opacity = 1; clearTimeout(landLabel.t); landLabel.t = setTimeout(() => el.style.opacity = 0, 1500); }
function showPop(pos01, rollerPos) {
  $('popMk').style.left = `calc(${(clamp(pos01, 0, 1) * 100).toFixed(1)}% - 2px)`;
  const rm = $('popRoll'); rm.style.display = rollerPos === undefined ? 'none' : 'block';
  if (rollerPos !== undefined) rm.style.left = `calc(${(clamp(rollerPos, 0, 1) * 100).toFixed(1)}% - 5px)`;
  const el = $('pop'); el.style.opacity = 1; clearTimeout(showPop.t); showPop.t = setTimeout(() => el.style.opacity = 0, 1700);
}
function chestWorld(out) { return out.set(0, 0, 1).applyQuaternion(riderRoot.quaternion).setY(0).normalize(); }
// lado de la pantalla hacia el que viaja el rider (para «hacia donde vas / al contrario»)
function travelScreenSign() {
  // como si se mirara desde detrás (en la lateral la derecha de la pantalla no sirve), y al revés desde la barca
  const d = trailDir(tmp.n), px = -d.z, pz = d.x, lat = RIDER.vel.x * px + RIDER.vel.z * pz;
  return (Math.sign(lat) || 1) * (CAM.mode === 2 ? -1 : 1);
}

// cambio de pie en el agua (surface 180): la tabla gira sobre el agua
function surface180() {
  const R = RIDER; if (R.state !== 'ride') return;
  R.sw = !R.sw; R.yawAnim += Math.PI; say('Surface 180', '', 0.9);
}

// grind en la cresta de la estela: la tabla se cruza y resbala por el labio; cuanto más dura, más puntos
function startGrind() {
  const R = RIDER; if (R.state !== 'ride') return;
  R.grind = { t: 0, dir: Math.sign(R.omega || 1) * (R.sw ? -1 : 1) };
  say('WAKE GRIND', '', 0.9);
}
function endGrind() {
  const R = RIDER, g = R.grind; if (!g) return; R.grind = null;
  if (g.t < 0.25) return;
  const rep = R.history['Wake Grind'] || 0; R.history['Wake Grind'] = rep + 1;
  const pts = Math.round((120 + 320 * Math.min(g.t, 2.2)) * Math.pow(0.75, rep) / 10) * 10;
  R.score += pts; $('score').textContent = R.score.toLocaleString('es-ES');
  say(`Wake Grind<small>+${pts.toLocaleString('es-ES')}</small>`, '', 1.6);
}

function endManual() {
  const R = RIDER, t = R.manualT || 0; R.manualT = 0; R.manualSaid = false;
  if (t < 0.5) return;
  const rep = R.history.Manual || 0; R.history.Manual = rep + 1;
  const pts = Math.round((80 + 180 * Math.min(t, 4)) * Math.pow(0.75, rep) / 10) * 10;
  R.score += pts; $('score').textContent = R.score.toLocaleString('es-ES');
  say(`Manual<small>+${pts.toLocaleString('es-ES')}</small>`, '', 1.5);
}
function pop(q, kind, popPos) {
  sfxPop(kind === 'hop' ? 0.1 : q);
  if (RIDER.manualT) endManual();   // manual to ollie
  const R = RIDER, f = wakeFrame(R.pos.x, R.pos.z), A = wakeAmp(f.d) / WAKE.amp, S = R.lastS;
  const vlat = Math.abs(R.omega) * ROPE;
  const big = R.bangerOn ? 1.15 : 1;
  // Double Up: soltar justo en la cresta de uno de los rodillos grandes
  let du = false, rollerPos;
  if (R.rollers && kind === 'wake') {
    let best = 99; for (const d of R.rollers.d) best = Math.min(best, Math.abs(d - f.d) < Math.abs(best) ? d - f.d : best);
    rollerPos = clamp(0.5 + best / 6, 0, 1);
    if (Math.abs(best) < 1.6) du = true;
  }
  R.vy = (1.7 + 5.0 * q * clamp(A, 0.25, 1.2) * clamp(vlat / 6, 0.3, 1.2)) * big * (du ? 1.5 : 1);
  if (kind === 'ollie') R.vy = 2.4 + 1.3 * q + (R.rollers ? 1 : 0);
  if (kind === 'hop') R.vy = 1.2;
  if (kind === 'kicker') {   // la rampa lanza según la velocidad con la que se llega (inercia), más el OLLIE en la rampa
    const m = RIDER.onKicker || (kickerUnder() || {}).m, along = m ? Math.max(0, R.vel.x * m.dir) : 10;
    R.vy = clamp(6 + 0.45 * along, 8.5, 12.5) + 2.2 * (R.kickBonus || 0) + (R.bangerOn ? 1 : 0);
  }
  R.state = 'air';
  chestWorld(tmp.c);
  // de puntas si se va hacia el lado al que mira el pecho (respecto a la estela; la tabla apunta donde va, así que se mira de lado)
  const dTr = trailDir(tmp.trd || (tmp.trd = V3())), lpx = -dTr.z, lpz = dTr.x;
  const toe = Math.sign(tmp.c.x * lpx + tmp.c.z * lpz) === Math.sign(R.vel.x * lpx + R.vel.z * lpz);
  const heel = !toe;
  const air = {
    t: 0, t0: performance.now(), spin: 0, spinDir: 0, spinning: false, maxSpinAbs: 0, rewound: false,
    flip: 0, flipAxis: 'x', flipDir: 0, flipping: false, flipDone: false, flipName: '', flipKind: '',
    grab: null, grabFirst: null, grabT: 0, grabs: [], tweak: null, tweakT: 0, other: R.otherHand,
    baseQ: riderRoot.quaternion.clone(), toe, kind, quality: q, du, wrapped: R.wrapped, autoSpin: 0,
    raley: 0, raleyOn: false, sbend: 0, sbendOn: false, whirly: false, maxFlips: 1 + (R.bangerOn ? 1 : 0) + (du ? 1 : 0),
  };
  if (kind === 'wake') {
    if (R.armed && S && S.R.y < -0.5) { air.raleyOn = true; R.armed = false; }
    else if (R.armed && S && S.R.y > 0.5 && heel) { air.whirly = true; air.flipName = 'Tantrum'; air.flipAxis = 'z'; air.flipDir = 1; air.flipping = true; air.spinDir = 1; air.autoSpin = TAU; R.armed = false; }
    if (R.wrapped) { air.autoSpin = TAU * R.wrapped; air.spinDir = R.wrapped; R.wrapped = 0; }
  }
  R.otherHand = false;
  R.air = air;
  if (popPos !== undefined) showPop(popPos, rollerPos);
  if (du) say('DOUBLE UP', 'du', 1.2);
  if (kind === 'wake') { emitBurst(R.pos.x, R.pos.z, 26, 2.2); splashSheets(R.pos.x, R.pos.z, 0.6); }
  DYN.absorb = Math.min(DYN.absorb, -0.08); DYN.absVel = -1.2; DYN.pullIn = 1;   // empuja con las piernas (se estiran) y recoge la maneta
}
function emitBurst(x, z, n, up) {
  for (let i = 0; i < n; i++) emit(x + rnd(-0.4, 0.4), 0.1, z + rnd(-0.4, 0.4), rnd(-2, 2), rnd(1, up * 1.6), rnd(-2, 2), rnd(0.18, 0.4), rnd(0.6, 1.1));
}
function getUp() {
  const R = RIDER; R.state = 'start'; R.startT = 0; R.theta = 0.05; R.omega = 0; R.y = 0; R.vy = 0; R.armed = false; R.wrapped = 0; msg('');
}
function fall(reason) {
  sfxSplash(1.5); splashSheets(RIDER.pos.x, RIDER.pos.z, 1.5);
  const R = RIDER; R.state = 'fallen'; R.fallT = 0; R.banger = 0; R.bangerOn = false; R.twoUp = 0; updateMeters();
  R.fallVel = R.vel.clone(); R.fallSpin = rnd(-3, 3);
  say(`<span class="fall">${reason || '¡AL AGUA!'}</span>`, '', 1.8);
  landLabel('FALL', 'fall');
  emitBurst(R.pos.x, R.pos.z, 60, 3);
  setTimeout(() => { if (RIDER.state === 'fallen') msg(IS_MOBILE ? 'TOCA PARA VOLVER' : 'ENTER O TOCA PARA VOLVER'); }, 1100);
}
addEventListener('pointerdown', e => { if (waking() && !e.target.closest('button') && RIDER.state === 'fallen' && RIDER.fallT > 1.0) getUp(); });

// ---- grabs: dirección del stick → grab (mostrado heelside con el pie izquierdo delante; toeside y switch los cambian)
function grabFor(x, y, swap) {
  if (Math.hypot(x, y) < 0.5) return null;
  let g = Math.abs(y) > Math.abs(x) ? (y > 0 ? 'indy' : 'stale') : (x < 0 ? 'nose' : 'tail');
  if (swap) g = { indy: 'stale', stale: 'indy', nose: 'tail', tail: 'nose' }[g];
  return g;
}
const GRAB_NAME = { indy: 'Indy', mute: 'Mute', melon: 'Melon', nose: 'Nose', tail: 'Tail', stale: 'Stalefish', japan: 'Japan Air', method: 'Method', fashion: 'Fashion Air' };
const OTHER_NAME = { indy: 'Canadian Bacon', nose: 'Crail', tail: 'Seatbelt', stale: 'Roast Beef' };
// el botón GRAB (el de OLLIE en el aire) elige uno de estos cada salto, al azar
const BTN_GRABS = ['indy', 'mute', 'melon', 'stale', 'nose', 'tail', 'method', 'japan', 'indy', 'method'];
function grabLabel(a) {
  const g = a.grabFirst; if (!g) return '';
  let n = a.other && OTHER_NAME[g] ? OTHER_NAME[g] : GRAB_NAME[g];
  if (a.tweak) n += ' ' + a.tweak;
  return n;
}
// dificultad de cada cosa (para los puntos y para llenar el Banger)
function trickValue(a, halfTurns, flips) {
  let v = a.kind === 'kicker' ? 180 : a.kind === 'wake' ? 100 : (a.kind === 'ollie' ? 30 : 15);
  v += Math.abs(halfTurns) * 120;
  if (flips) v += (a.flipKind === 'tip' ? 600 : 480) * (Math.abs(flips) === 1 ? 1 : Math.abs(flips) === 2 ? 1.9 : 2.8);
  if (a.didRaley) v += 380;
  if (a.sbend) v += 900;
  if (a.whirly) v += 500;
  if (flips && halfTurns) v += 280;                 // mobe: spin e invert a la vez
  if (a.rewound) v += 200;
  if (a.grabFirst) v += 100 + Math.min(a.grabT, 1.5) * 120 + (a.tweak ? 80 : 0);
  if (a.other) v *= 1.12;
  if (a.wrapped) v *= 0.94;                         // un wrapped start resta un 6 %
  if (a.du) v *= 1.3;
  return v;
}
function trickName(a, halfTurns, flips, deg) {
  const edge = a.toe ? 'TS' : 'HS', g = grabLabel(a);
  let n = '';
  if (a.sbend) n = 'S-Bend' + (deg === 180 ? ' to Blind' : deg === 360 ? ' Back 3' : '');
  else if (a.whirly) n = deg > 360 ? `Whirly ${deg}` : 'Whirlybird';
  else if (a.didRaley) n = 'Raley' + (deg ? ` ${deg}` : '');
  else if (flips) {
    const mult = Math.abs(flips) === 2 ? 'Double ' : Math.abs(flips) === 3 ? 'Triple ' : '';
    if (halfTurns && a.flipName === 'Backroll' && deg === 360) n = mult + 'Back Mobe';
    else if (halfTurns && a.flipName === 'Front Roll' && deg === 360) n = mult + 'Front Mobe';
    else n = mult + a.flipName + (deg ? (deg === 180 ? ' to Blind' : ` ${deg}`) : '');
  } else if (a.rewound) n = `${edge} Rewind`;
  else if (deg) n = `${edge} ${a.spinDir > 0 ? 'FS' : 'BS'} ${deg}`;
  else if (g) n = '';
  else n = a.kind === 'ollie' ? 'Ollie' : a.kind === 'kicker' ? 'Kicker Air' : (a.kind === 'wake' ? `${edge} Air` : 'Hop');
  if (a.wrapped && !a.whirly) n = 'Wrapped ' + n;
  if (g) n = (n ? n + ' ' : '') + g;
  if (a.du) n = 'Double Up ' + n;
  return n.trim();
}

function land() {
  const R = RIDER, a = R.air;
  sfxSplash(0.35 + Math.min(1, Math.abs(R.vy) / 9) * 0.8); splashSheets(R.pos.x, R.pos.z, 0.8 + Math.min(1, Math.abs(R.vy) / 9) * 1.2); emitBurst(R.pos.x, R.pos.z, 18, 1.6 + Math.min(1, Math.abs(R.vy) / 9) * 1.6);
  DYN.absVel += clamp(Math.abs(R.vy) * 0.15, 0.4, 1.5);   // las rodillas absorben el golpe: se hunde y rebota
  CAM.kick = clamp(Math.abs(R.vy) / 8, 0, 1);
  R.armed = false;   // el tip flip armado no pasa al siguiente salto
  R.lastLand = { spin: +a.spin.toFixed(2), flip: +a.flip.toFixed(2), t: +a.t.toFixed(2), spinning: a.spinning, flipping: a.flipping };
  const halfTurns = Math.round(a.spin / Math.PI), spinErr = Math.abs(a.spin - halfTurns * Math.PI);
  const flips = Math.round(a.flip / TAU), flipErr = Math.abs(a.flip - flips * TAU);
  const holding = a.spinning || a.flipping || a.sbendOn;
  const notUnder = a.raley > 0.35;                       // de un raley hay que volver a tener la tabla debajo
  let result;
  if (flipErr > 0.8 || spinErr > 0.8 || notUnder && a.raley > 0.8 || (holding && (flipErr > 0.45 || spinErr > 0.45))) result = 'fall';
  else if (spinErr < 0.26 && flipErr < 0.3 && !a.grab && !holding && !notUnder) result = 'clean';
  else result = 'sketchy';
  setLandRing(0, false);
  if (result === 'fall') { fall(flipErr > 0.8 ? '¡DE CABEZA!' : '¡DE LADO!'); return; }
  // algunas veces (no siempre), tras un giro limpio, cae con la maneta por la espalda y la cambia de mano
  if (result === 'clean' && halfTurns !== 0 && rnd() < 0.35) { HANDS.back = { t: 0, hold: rnd() < 0.5 ? 'F' : 'B' }; HANDS.target = 0; HANDS.one = 0; }
  const deg = Math.abs(halfTurns) * 180;
  if (a.kind === 'hop' && !flips && !halfTurns && !a.grabFirst) { R.state = 'ride'; R.vy = 0; R.air = null; return; }   // un bote sin truco no puntúa
  const name = trickName(a, halfTurns, flips, deg);
  R.lastTrickName = name;
  const value = trickValue(a, halfTurns, flips);
  let pts = value * (0.7 + 0.3 * a.quality);
  if (result === 'sketchy') pts *= 0.9;                  // Sketchy: −10 %
  const rep = R.history[name] || 0; R.history[name] = rep + 1; pts *= Math.pow(0.75, rep);   // cada repetición vale el 75 %
  pts = Math.round(pts / 10) * 10;
  R.score += pts; $('score').textContent = R.score.toLocaleString('es-ES');
  if (pts > (REC.bestTrickPts || 0)) { REC.bestTrickPts = pts; REC.bestTrick = name; }
  SESSION.tricks++; if (pts > SESSION.bestPts) { SESSION.bestPts = pts; SESSION.best = name; }
  // Banger: los trucos de estela lo llenan (los difíciles más rápido, los ollies casi nada)
  if (a.kind === 'wake' || a.kind === 'ollie') R.banger = Math.min(1, R.banger + (a.kind === 'ollie' ? 0.02 : clamp(value / 2400, 0.05, 0.45)));
  if (R.banger >= 1 && !R.bangerOn) { R.bangerOn = true; msg('BANGER', 1.2); }
  // 2UP: solo los trucos de estela hechos con el Banger encendido lo cargan
  if (R.bangerOn && a.kind === 'wake' && !R.rollers) {
    R.twoUp = Math.min(1, R.twoUp + clamp(value / 2200, 0.08, 0.5));
    if (R.twoUp >= 1) startRollers();
  }
  updateMeters();
  say(`${name}<small>+${pts.toLocaleString('es-ES')}</small>`, '', 1.9);
  landLabel(result === 'clean' ? 'CLEAN LANDING' : 'SKETCHY −10%', result);
  if (halfTurns % 2) R.sw = !R.sw;
  DYN.absVel += 1.6 + Math.min(2, -R.vy * 0.15);   // las piernas se comen el golpe
  R.state = 'ride'; R.vy = 0; R.air = null; R.y = 0;
  emitBurst(R.pos.x, R.pos.z, 34, 1.6);
}
function updateMeters() {
  $('banger').style.width = (RIDER.banger * 100).toFixed(0) + '%';
  $('banger').classList.toggle('on', RIDER.bangerOn);
  $('twoup').style.width = (RIDER.twoUp * 100).toFixed(0) + '%';
}
// Double Up: llega una tanda de rodillos grandes que cruzan la estela hacia el rider
function startRollers() { RIDER.rollers = { t: 0, d: [0, 0, 0] }; msg('¡VIENE EL DOUBLE UP!', 1.6); }
function updateRollers(dt) {
  const R = RIDER;
  if (!R.rollers) { U.uRoll.value.set(-99, -99, -99, 0); return; }
  const r = R.rollers; r.t += dt;
  r.d = [0, 1, 2].map(k => 6 + r.t * 4.2 - k * 7.5);
  U.uRoll.value.set(r.d[0], r.d[1], r.d[2], 0.42 * smooth(0, 1.5, r.t));
  if (r.d[2] > 40) { R.rollers = null; R.twoUp = 0; updateMeters(); }
}
function updateRider(dt, t) {
  const R = RIDER, S = readSticks(); R.lastS = S;
  if (NET.pendingFall) { const why = NET.pendingFall; NET.pendingFall = null; pushFall(why); }
  if (R.pendingRail && R.state === 'air') { const m = R.pendingRail; R.pendingRail = null; startRail(m); }   // empujón (se aplica al empezar el fotograma)
  drawSticks(S);
  R.prevPos.copy(R.pos);
  if (R.bangerOn) { R.banger -= dt * 0.025; if (R.banger < 0.75) { R.bangerOn = false; } updateMeters(); }
  // --- horizontal: la cuerda manda (péndulo detrás de la barca)
  if (R.state !== 'fallen') {
    if (R.state === 'rail') R.omega = 0;
    else if (R.grind) R.omega *= Math.max(0, 1 - dt * 7);
    else if (R.state === 'ride' || R.state === 'start') {
      const c = R.state === 'start' ? 0 : S.L.x;          // solo cuenta lo lateral
      // el stick va según la pantalla: a la derecha = hacia la derecha de la cámara (en cualquier pie)
      const d = trailDir(tmp.n); tmp.c.set(1, 0, 0).applyQuaternion(camera.quaternion);
      const proj = -d.z * tmp.c.x + d.x * tmp.c.z;
      const side = CAM.mode === 2 ? -1 : (Math.abs(proj) > 0.4 ? Math.sign(proj) : 1);   // desde la barca se ve al revés; en la lateral, como desde detrás
      const target = c * 0.4 * side - R.theta * 0.16;
      R.omega += (target - R.omega) * clamp(dt * 1.8, 0, 1);
    } else R.omega *= 1 - 0.15 * dt;
    R.theta = clamp(R.theta + R.omega * dt, -1.0, 1.0);
    if (Math.abs(R.theta) >= 1.0) R.omega *= 0.5;
    riderFromTheta(R.theta, R.pos);
  } else {
    R.fallT += dt; R.fallVel.multiplyScalar(1 - 1.6 * dt); R.pos.addScaledVector(R.fallVel, dt);
  }
  R.vel.subVectors(R.pos, R.prevPos).divideScalar(Math.max(dt, 1e-4));
  const f = wakeFrame(R.pos.x, R.pos.z), sH = wavesH(R.pos.x, R.pos.z, t) + wakeProfile(f.d, f.s);
  const r = wakeR(f.d), u = Math.abs(f.s) / r, dsdt = (f.s - R.prevS) / Math.max(dt, 1e-4); R.prevS = f.s;
  const inward = f.s * dsdt < 0, A = wakeAmp(f.d);

  if (R.state === 'start') {
    R.startT += dt; R.y = sH; R.crouch = lerp(1, 0.4, ss(R.startT / 1.4));
    if (R.startT > 1.4) R.state = 'ride';
  } else if (R.state === 'ride') {
    const kk = kickerUnder();
    if (kk) {   // subiendo la rampa: la tabla va por encima de ella y en el borde sale volando
      R.y = Math.max(lerp(R.y, sH, clamp(dt * 14, 0, 1)), kk.h + 0.03); R.onKicker = kk.m;
      if (kk.u >= kk.m.L / 2 - 0.05) { R.onKicker = null; pop(1, 'kicker'); R.kickBonus = 0; }
    } else { R.onKicker = null; R.kickBonus = 0; R.y = lerp(R.y, sH, clamp(dt * 14, 0, 1)); }
    // --- en el agua: tap R arma Flip/Raley, círculo con R = mano envuelta, círculo con L = surface 180, tap L = la otra mano
    if (S.R.circle) { R.wrapped = R.wrapped && Math.sign(S.R.circle) !== R.wrapped ? 0 : S.R.circle; say(R.wrapped ? 'Handle wrapped' : 'Unwrapped', '', 0.9); }
    if (S.L.circle) surface180();
    // círculo izquierdo hacia arriba: cambia la punta de la tabla (surface 180, se invierten los pies)
    const upL = S.L.y > 0.7 && S.L.y > Math.abs(S.L.x) * 1.5;
    if (upL && !R.upHeld) surface180();
    R.upHeld = upL;
    // círculo izquierdo hacia abajo: manual (como en el skate): la cola clavada en el agua y la punta levantada
    const downL = S.L.y < -0.6 && -S.L.y > Math.abs(S.L.x);
    if (downL && R.state === 'ride') { R.manualT = (R.manualT || 0) + dt; if (R.manualT > 0.3 && !R.manualSaid) { R.manualSaid = true; say('Manual', '', 0.8); } }
    else if (R.manualT) endManual();
    if (S.L.tap || IN.kbOther) R.otherHand = !R.otherHand && !IN.kbOther ? true : (IN.kbOther ? true : false);
    // --- pop: mantener el centro del stick derecho (se agacha) y soltarlo. En la cresta salta la estela, en plano es un ollie.
    //     Soltarlo arrastrado abajo = raley, arriba (de talones) = whirly
    const hold = S.R.hold;
    const onOuter = u > 0.94 && u < 1.75 && inward && A > 0.12, onInner = u > 0.5 && u < 1.08 && !inward && A > 0.12;
    if (hold) R.ollieArm = Math.min(1, R.ollieArm + dt * 2.5);
    if (S.R.rel && !S.R.rel.circled) {
      // pop() mira hacia dónde se soltó: abajo raley, arriba whirly, de lado queda armado el tip flip (aro azul en el aire)
      R.armed = Math.abs(S.R.rel.y) > 0.5 || Math.abs(S.R.rel.x) > 0.5; S.R.y = S.R.rel.y;
      const q0 = clamp(R.ollieArm, 0.3, 1);
      if (R.grind) { endGrind(); pop(0.85, 'wake', 0.5); }
      else if (R.onKicker) {   // OLLIE soltado subiendo la rampa: no es un ollie pequeño, se suma al salto del borde (mejor cuanto más arriba)
        const kq = kickerUnder(), up = kq ? clamp((kq.u + kq.m.L / 2) / kq.m.L, 0, 1) : 1;
        R.kickBonus = Math.max(R.kickBonus || 0, q0 * (0.5 + 0.5 * up));
      }
      else if (onOuter) { const q = clamp(1 - (u - 1) / 0.75, 0, 1); pop(clamp(q, 0.2, 1), 'wake', 0.5 - 0.5 * (1 - q)); }
      else if (onInner) { const q = clamp((u - 0.5) / 0.5, 0, 1); pop(clamp(q, 0.2, 1), 'wake', 0.5 - 0.5 * (1 - q)); }
      else if (R.lateWin > 0) { pop(R.lateQ, 'wake', 0.5 + 0.5 * (1 - R.lateQ)); }
      else pop(q0, 'ollie');
      R.ollieArm = 0; R.lateWin = 0;
      if (R.state !== 'air') R.armed = false;
    } else if (!hold) R.ollieArm = Math.max(0, R.ollieArm - dt * 3);
    // --- grind: subir la cara de la estela y, antes de pasar la cresta, volver a bajar por el mismo lado
    // (se nota en el stick: subiendo la cara se lleva hacia un lado; si se cambia al otro cerca de la cresta, grind)
    const nearCrest = u > 0.75 && u < 1.3 && A > 0.15, stk = Math.abs(S.L.x) > 0.5 ? Math.sign(S.L.x) : 0;
    if (R.state === 'ride' && !R.grind && R.climb && nearCrest && stk && stk !== R.climbStick && !hold) startGrind();
    if (inward && u > 0.95 && u < 1.8) { R.climb = true; if (stk) R.climbStick = stk; }
    else if (u > 1.8 || u < 0.75 || (!inward && !R.grind)) R.climb = false;
    if (R.grind) {
      const g = R.grind; g.t += dt;
      R.y = sH + 0.03;
      if (!nearCrest || g.t > 2.2 || (g.t > 0.5 && Math.abs(S.L.x) < 0.2)) { endGrind(); R.climb = false; }   // se acaba al soltar la dirección o al salir de la cresta
    }
    if (R.state === 'ride') {
      const crossed = (R.prevU - 1) * (u - 1) < 0 && A > 0.12;
      if (crossed && hold) { R.lateWin = 0.26; }
      else if (crossed && Math.abs(dsdt) > 2.5 && !R.lateWin && !R.grind) { pop(0.15, 'hop'); }
      if (R.lateWin > 0) {
        R.lateWin -= dt; R.lateQ = clamp(R.lateWin / 0.26, 0, 1) * 0.75;
        if (R.lateWin <= 0 && hold && R.state === 'ride') { pop(0.12, 'hop', 1); say('NO RELEASE', '', 1); R.ollieArm = 0; }
      }
    }
    R.charging = hold && R.state === 'ride';
    updateHands(dt);
    // navegando va más erguido, con las rodillas sueltas; se agacha al cargar el salto
    R.crouch = lerp(R.crouch, 0.43 + R.ollieArm * 0.37 + (R.charging ? 0.18 : 0), clamp(dt * 6, 0, 1));
  } else if (R.state === 'air') {
    const a = R.air; a.t += dt;
    // empujón: si en el aire te cruzas con otro rider que también salta, el OLLIE se pone rojo («EMPUJAR»)
    if (NET.pushTarget && S.R.rel && Math.hypot(S.R.rel.x, S.R.rel.y) < 0.35) doPush(NET.pushTarget);
    R.vy -= 9.8 * dt; R.y += R.vy * dt;
    const fast = R.bangerOn ? 1.25 : 1;
    const rx = S.R.x, ry = S.R.y, rr = Math.hypot(rx, ry);
    const diag = Math.abs(rx) > 0.42 && Math.abs(ry) > 0.42;
    // ---- raley: R abajo mantenido desde la salida; soltar trae la tabla de vuelta. S-Bend: media vuelta con R en el raley
    // botón RALEY (o la R del teclado): en el aire, si no hay otro truco a medias, empieza el raley
    if ((S.R.raleyBtn || S.R.raleyKey) && !a.raleyOn && !a.flipName && !a.spinning && !a.autoSpin && !a.grab && Math.abs(a.spin % Math.PI) < 0.05 && a.raley < 0.05 && !a.didRaley) { a.raleyOn = true; a.raleyAx = null; }
    if (a.raleyOn) {
      if (ry < -0.4 || S.R.raleyKey || S.R.raleyBtn) { a.raley = Math.min(1, a.raley + dt * 3.2); if (a.raley > 0.6) a.didRaley = true; }
      else { a.raleyOn = false; }
      if (S.R.circle && a.raley > 0.6 && !a.sbend) { a.sbend = 1; a.sbendOn = true; a.flipAxis = 'x'; a.flipDir = 1; a.flipName = 'S-Bend'; }
    } else a.raley = Math.max(0, a.raley - dt * 3.5);
    if (a.sbendOn) { a.flip += 7 * dt; if (a.flip >= TAU) { a.flip = TAU; a.sbendOn = false; } }
    // ---- spin con R arriba/abajo (más lejos = más rápido); al soltar acaba la media vuelta en curso. Rewind: volver hacia atrás
    if (a.autoSpin) {
      const st = 7.5 * fast * dt * Math.sign(a.autoSpin); a.spin += st; a.autoSpin -= st;
      if (Math.abs(a.autoSpin) < Math.abs(st)) { a.spin += a.autoSpin; a.autoSpin = 0; }
    }
    if (!a.raleyOn && !a.sbendOn && !a.autoSpin && Math.abs(ry) > 0.35 && !diag && Math.abs(ry) > Math.abs(rx)) {   // el dedo en ROLL no gira también
      const dir = Math.sign(ry);
      if (a.spinDir && dir !== a.spinDir && Math.abs(a.spin) > Math.PI * 0.45) a.rewinding = true;
      if (!a.spinDir) a.spinDir = dir;
      a.spinning = true; a.spin += dir * (4.6 + 4.2 * clamp((rr - 0.35) / 0.65, 0, 1)) * fast * dt;
      a.maxSpinAbs = Math.max(a.maxSpinAbs, Math.abs(a.spin));
      if (a.rewinding && Math.abs(a.spin) < 0.25) { a.rewound = true; a.spin = 0; }
    } else if (a.spinning && !diag) {
      a.spinning = false;
      const d = a.rewinding ? -a.spinDir : a.spinDir;
      const target = (d > 0 ? Math.ceil(a.spin / Math.PI - 0.08) : Math.floor(a.spin / Math.PI + 0.08)) * Math.PI;
      a.spinTarget = target;
    }
    if (!a.spinning && a.spinTarget !== undefined) {
      const st = 7 * fast * dt; a.spin = Math.abs(a.spinTarget - a.spin) < st ? a.spinTarget : a.spin + Math.sign(a.spinTarget - a.spin) * st;
    }
    // ---- invert con R a los lados (o en diagonal = mobe). Hacia donde vas o al contrario elige el flip.
    //      Armado (aro azul): tip flip, punta sobre cola. Mantener = doble (con Banger) o triple (con Double Up)
    const rollIn = !a.whirly && !a.raleyOn && !a.sbend && Math.abs(rx) > 0.45 && (Math.abs(rx) >= Math.abs(ry) || diag);
    if (rollIn) {
      if (!a.flipName && !a.flipDone) {
        const toward = Math.sign(rx) === travelScreenSign();
        if (R.armed) { a.flipKind = 'tip'; a.flipName = toward ? 'Front Flip' : 'Back Flip'; a.flipAxis = 'z'; a.flipDir = toward ? -1 : 1; R.armed = false; }
        else {
          a.flipKind = 'roll';
          a.flipName = a.toe ? (toward ? 'Front Roll' : 'Backroll') : (toward ? 'Tantrum' : 'Backroll');
          a.flipAxis = a.flipName === 'Tantrum' ? 'z' : 'x'; a.flipDir = a.flipName === 'Front Roll' ? -1 : 1;
        }
        if (diag && !a.spinDir) a.spinDir = Math.sign(ry);
        a.flipTurns = 1;
      }
      if (diag && !a.autoSpin) { a.spinning = true; a.spin += a.spinDir * 5.2 * fast * dt; }
    }
    // la vuelta, una vez empezada, se acaba sola y seguida (soltar el dedo no la para ni la echa atrás).
    // Seguir pulsando al pasar 3/4 de vuelta añade otra (doble con Banger, triple con Double Up)
    if (a.flipName && a.flipTurns && !a.flipDone && !a.sbend && !a.whirly) {
      a.flipping = true;
      if (rollIn && a.flipTurns < a.maxFlips && Math.abs(a.flip) > (a.flipTurns - 0.25) * TAU) a.flipTurns++;
      const ph = (Math.abs(a.flip) % TAU) / TAU;                    // arranca, acelera a media vuelta y frena para caer
      a.flip += a.flipDir * 7.6 * fast * (0.75 + 0.5 * Math.sin(Math.PI * ph)) * dt;
      if (Math.abs(a.flip) >= a.flipTurns * TAU) { a.flip = a.flipDir * a.flipTurns * TAU; a.flipping = false; a.flipDone = true; }
    }
    if (a.whirly) { a.flip = Math.min(TAU, a.flip + 6.5 * dt); if (a.flip >= TAU) a.flipping = false; if (ry < -0.4) { a.spin += 5 * fast * dt; } }
    // ---- grabs con L (y tweak: deslizar a otra dirección sin levantar el dedo). Teclado: Mayús+G y flechas
        let g = IN.kb.KeyG ? grabFor(S.L.x, S.L.y, a.toe !== R.sw) : null;   // en el móvil el grab es solo con el botón GRAB (el círculo izquierdo es para dirigir)
    // solo si se pulsa YA en el aire (el dedo que estaba agachando para saltar no cuenta)
    const freshPress = IN.R.on ? IN.R.t0 > a.t0 : (IN.kb.Space && (IN.spaceT0 || 0) > a.t0);
    R.railNear = railBelow();
    if (R.railNear && S.R.hold && freshPress && R.vy < 2.5) R.pendingRail = R.railNear;
    const centerHold = S.R.hold && freshPress && Math.abs(S.R.x) < 0.01 && Math.abs(S.R.y) < 0.01 && !NET.pushTarget && !R.railNear;
    if (!g && centerHold) {
      if (!a.btnGrab) a.btnGrab = BTN_GRABS[Math.floor(rnd(0, BTN_GRABS.length))];
      g = a.btnGrab;
    }
    if (IN.kb.KeyG && IN.kb.ShiftLeft || IN.kb.KeyG && IN.kb.ShiftRight) {
      const sq = IN.seq.join(',');
      if (/ArrowUp,ArrowRight/.test(sq)) g = 'japan'; else if (/ArrowDown,ArrowLeft/.test(sq)) g = 'method'; else if (/ArrowDown,ArrowRight/.test(sq)) g = 'fashion';
    }
    if (IN.kbOther) a.other = true;
    if (S.L.tap) a.other = !a.other;
    if (g) {
      if (!a.grabFirst) a.grabFirst = g;
      else if (g !== a.grab && a.grab && !a.tweak && GRAB_NAME[a.grabFirst] && !['japan', 'method', 'fashion'].includes(g)) {
        a.tweakT += dt;
        if (a.tweakT > 0.2) a.tweak = (S.L.y > 0.5 && ['indy', 'stale'].includes(a.grabFirst)) ? 'Tuck Knee' : 'Poke';
      }
      if (['japan', 'method', 'fashion'].includes(g)) a.grabFirst = g;
      a.grab = a.grab || g; a.grabT += dt;
      if (centerHold && a.grabT > 0.55 && !a.tweak && ['indy', 'mute', 'melon', 'stale'].includes(g)) a.tweak = rnd() < 0.5 ? 'Tweak' : 'Poke';   // aguantándolo: lo estira
      if (!a.grabs.includes(g)) a.grabs.push(g);
    } else { a.grab = null; }
    R.crouch = lerp(R.crouch, a.grab ? 1 : a.raley > 0.2 ? 0 : (a.flipping || a.flipName && a.flip % TAU) ? (a.flipKind === 'roll' && a.flipAxis === 'x' ? 0.28 : 0.75) : 0.28 + 0.36 * clamp(a.t / 0.38, 0, 1), clamp(dt * 8, 0, 1));   // sale de la estela estirado («stand tall») y recoge las rodillas arriba   // en el roll, estirado (como en Pocket Shredders); en el tantrum, algo recogido
    // aro de aterrizaje del stick R: se llena con la rotación y se pone verde cuando la tabla está alineada
    const spinErr = Math.abs(a.spin - Math.round(a.spin / Math.PI) * Math.PI), flipErr = Math.abs(a.flip - Math.round(a.flip / TAU) * TAU);
    const prog = Math.max((Math.abs(a.spin) % Math.PI) / Math.PI, (Math.abs(a.flip) % TAU) / TAU);
    const ok = spinErr < 0.26 && flipErr < 0.3 && a.raley < 0.35;
    setLandRing(a.spin || a.flip || a.raley ? (ok ? 1 : prog) : 0, ok);
    if (R.y <= sH && R.vy < 0) land();
  } else if (R.state === 'rail') {
    updateRail(dt, S);
  } else if (R.state === 'fallen') {
    R.y = lerp(R.y, sH - 0.35, clamp(dt * 3, 0, 1));
  }
  R.prevU = u;
  if (R.spaceFlick > 0) R.spaceFlick -= dt;

  // --- orientación de la tabla
  const vh = tmp.b.copy(R.vel).setY(0);
  R.yawAnim *= Math.max(0, 1 - dt * 7);
  if (vh.lengthSq() > 0.5 && R.state !== 'air' && R.state !== 'fallen') R.yaw = Math.atan2(-vh.z, vh.x) + (R.sw ? Math.PI : 0);
  riderRoot.position.set(R.pos.x, R.y, R.pos.z);
  if (R.state === 'air') {
    const a = R.air;
    tmp.q.setFromAxisAngle(UP, a.spin);
    if (a.flipKind === 'roll' && a.flip) {
      // rolls como en Pocket Shredders: la vuelta es alrededor de la línea de la cuerda (hacia la barca), no de la tabla
      const q0r = tmp.q0r || (tmp.q0r = new T.Quaternion()), ax = tmp.axr || (tmp.axr = V3()), loc = tmp.locr || (tmp.locr = V3());
      q0r.copy(a.baseQ).multiply(tmp.q);
      if (!a.rollAx) {   // el eje y el sentido se fijan al empezar: si se recalculan a cada momento, a media vuelta salta y gira raro
        a.rollAx = V3(towW.x - R.pos.x, 0, towW.z - R.pos.z).normalize();
        if (a.flipAxis === 'z') a.rollAx.set(a.rollAx.z, 0, -a.rollAx.x);   // tantrum: de lado a la cuerda
        ax.copy(a.rollAx);
        loc.set(a.flipAxis === 'x' ? 1 : 0, 0, a.flipAxis === 'x' ? 0 : 1).applyQuaternion(q0r);
        a.rollSg = Math.sign(loc.dot(ax)) || 1;
        if (a.flipAxis === 'x') {   // la cabeza cae hacia los dedos en el front roll y hacia los talones en el backroll
          loc.set(0, 0, 1).applyQuaternion(q0r);
          a.rollSg = (Math.sign(loc.x * -ax.z + loc.z * ax.x) || 1) * (a.flipName === 'Front Roll' ? 1 : -1) * Math.sign(a.flipDir || 1);
        }
      }
      ax.copy(a.rollAx);
      tmp.q2.setFromAxisAngle(ax, a.flip * a.rollSg);
      riderRoot.quaternion.copy(tmp.q2).multiply(q0r);
    } else {
      tmp.q2.setFromAxisAngle(a.flipAxis === 'x' ? V3(1, 0, 0) : V3(0, 0, 1), a.flip);
      riderRoot.quaternion.copy(a.baseQ).multiply(tmp.q).multiply(tmp.q2);
    }
    if (a.raley > 0) {   // raley: el cuerpo estirado a lo largo de la cuerda, la cabeza hacia la barca y las piernas y la tabla atrás, por encima de la cabeza
      if (!a.raleyAx) a.raleyAx = V3().crossVectors(UP, V3(towW.x - R.pos.x, 0, towW.z - R.pos.z).normalize());   // gira en el plano de la cuerda
      tmp.q2.setFromAxisAngle(a.raleyAx, 1.92 * ss(a.raley)); riderRoot.quaternion.premultiply(tmp.q2);
    }
    // los flips giran alrededor de la cintura (el centro de gravedad), no de la tabla: la tabla pasa por encima de la cabeza
    if (a.flip || a.raley) {
      const pv = tmp.pv || (tmp.pv = V3()), q0 = tmp.q0 || (tmp.q0 = new T.Quaternion());
      q0.copy(a.baseQ).multiply(tmp.q);                               // sin el flip
      pv.set(0, 0.82, 0).applyQuaternion(q0); riderRoot.position.add(pv);
      pv.set(0, 0.82, 0).applyQuaternion(riderRoot.quaternion); riderRoot.position.sub(pv);
    }
    // grab con estilo: la tabla tirada hacia un lado (como en las fotos) y más cuanto más se aguanta
    const ST = { indy: [0.35, -0.45], mute: [0.3, 0.45], melon: [-0.4, 0.42], stale: [-0.35, -0.45], nose: [0.1, 0.6], tail: [0.1, -0.6], method: [-0.75, 0.55], japan: [0.6, 0.5], fashion: [-0.4, -0.5] }[a.grab] || [0, 0];   // [de canto, punta arriba/abajo]: con la punta inclinada una pierna sale estirada y la otra recogida
    const kk = a.grab ? (a.tweak ? 1.35 : 1) : 0;
    a.styX = lerp(a.styX || 0, ST[0] * kk, clamp(dt * 7, 0, 1)); a.styZ = lerp(a.styZ || 0, ST[1] * kk, clamp(dt * 7, 0, 1));
    const LIFT = { indy: 0.18, mute: 0.18, melon: 0.16, stale: 0.16, nose: 0.12, tail: 0.12, method: 0.22, japan: 0.2, fashion: 0.16 }[a.grab] || 0;
    a.styL = lerp(a.styL || 0, LIFT * kk, clamp(dt * 7, 0, 1));
    BOARD_TW.on = Math.abs(a.styX) + Math.abs(a.styZ) + a.styL > 0.003;
    BOARD_TW.q.setFromEuler(new T.Euler(a.styX * 1.25 * (R.sw ? -1 : 1), 0, a.styZ)); BOARD_TW.off.set(0, a.styL, 0);
  } else if (R.state === 'rail') {
    riderRoot.rotation.set(0, R.yaw + Math.PI / 2, 0); riderRoot.rotateX(R.rail ? R.rail.bal * 0.25 : 0);
  } else if (R.state === 'fallen') {
    riderRoot.rotation.set(0, R.yaw, 0); riderRoot.rotateX(-1.25); riderRoot.rotateY(R.fallT * R.fallSpin * Math.max(0, 1 - R.fallT));
  } else {
    chestWorld(tmp.c);
    const dT = trailDir(tmp.n), outX = -dT.z * Math.sign(R.theta), outZ = dT.x * Math.sign(R.theta);
    const outChest = outX * tmp.c.x + outZ * tmp.c.z;                         // +1 si el exterior está hacia los dedos
    const hold = outChest * clamp(Math.abs(R.theta) / 0.7, 0, 1) * 0.85;      // cuanto más fuera, más clavado el canto
    // velocidad con la que cruza hacia el lado del pecho (dedos, +) o de la espalda (talones, −): clava ese canto,
    // se echa contra la cuerda y levanta agua. (La tabla apunta siempre hacia donde va, así que hay que medirla
    // respecto al eje de la estela y no respecto a la tabla.)
    const latV = (R.vel.x * -dT.z + R.vel.z * dT.x) * (-dT.z * tmp.c.x + dT.x * tmp.c.z);
    const lt = clamp(latV / 8 + hold, -1, 1);
    // la tabla va siempre algo de canto (de talones cuando va recto) y se clava mucho más al cortar
    R.edge = lerp(R.edge, lt * 0.64 - 0.09 * (1 - Math.min(1, Math.abs(lt) * 3)), clamp(dt * 4, 0, 1));
    // de talones se cuelga de la cuerda sentado hacia atrás; de dedos va más erguido, con el pecho alto y la cadera adelantada
    R.lean = lerp(R.lean, lt * (lt > 0 ? 0.6 : 0.9), clamp(dt * 4, 0, 1));
    // cambio de canto: al pasar de un canto al otro el cuerpo se levanta un instante por encima de la tabla
    if (R.leanSg !== undefined && Math.sign(lt) !== R.leanSg && Math.abs(latV) > 2.5) DYN.absVel -= 0.9;
    R.leanSg = Math.sign(lt);
    surfaceNormal(R.pos.x, R.pos.z, t, tmp.n);
    R.grindYaw = lerp(R.grindYaw || 0, R.grind ? R.grind.dir * 1.1 : 0, clamp(dt * 9, 0, 1));   // grind: la tabla cruzada sobre la cresta
    tmp.q.setFromAxisAngle(UP, R.yaw + R.yawAnim + R.grindYaw);
    tmp.q2.setFromUnitVectors(UP, tmp.n);
    riderRoot.quaternion.copy(tmp.q2).multiply(tmp.q);
    riderRoot.rotateX(R.edge);
    // manual: gira sobre la cola (la punta sube y la cola se queda en el agua)
    //         (la de delante según hacia dónde va: en switch es la cola de la tabla). Más abajo el círculo, más sube
    const mDeep = R.manualT ? clamp((-S.L.y - 0.6) / 0.35, 0, 1) : 0;
    R.manual = lerp(R.manual || 0, R.manualT && R.state === 'ride' ? 0.8 + 0.2 * mDeep : 0, clamp(dt * 8, 0, 1));
    R.manualOne = lerp(R.manualOne || 0, R.manualT && R.state === 'ride' && -S.L.y > 0.9 ? 1 : 0, clamp(dt * 6, 0, 1));   // a fondo: de una mano
    if (R.manual > 0.005) { const m = R.manual * 0.62; riderRoot.rotateZ(m * (R.sw ? -1 : 1)); riderRoot.position.y += Math.sin(m) * 0.6; }
    const sp = Math.abs(latV) + (R.grind ? 6 : 0), n = Math.min(R.grind ? 9 : 7, Math.floor(sp * 0.9 * dt * 60 * 0.25 + rnd()));
    for (let i = 0; i < n; i++) {
      tmp.a.set(rnd(-0.6, 0.6), 0.02, -Math.sign(latV) * 0.2).applyQuaternion(riderRoot.quaternion).add(riderRoot.position);
      emit(tmp.a.x, tmp.a.y, tmp.a.z, -tmp.c.x * latV * 0.35 + rnd(-0.6, 0.6), rnd(0.8, 1.8) + sp * 0.12, -tmp.c.z * latV * 0.35 + rnd(-0.6, 0.6), rnd(0.05, 0.13), rnd(0.4, 0.8));
    }
    // el abanico de agua que levanta el canto: más alto y más ancho cuanto más fuerte corta
    R.shAcc = (R.shAcc || 0) + clamp((sp - 1.2) * 5.5, 0, 40) * dt;
    while (R.shAcc >= 1) {
      R.shAcc -= 1;
      tmp.a.set(rnd(-0.55, 0.45), 0.05, -Math.sign(latV) * 0.22).applyQuaternion(riderRoot.quaternion).add(riderRoot.position);
      emitSheet(tmp.a.x, tmp.a.y, tmp.a.z, -tmp.c.x * latV * 0.5 + R.vel.x * 0.3 + rnd(-0.5, 0.5), 1.7 + sp * 0.45 + rnd(0, 0.9), -tmp.c.z * latV * 0.5 + R.vel.z * 0.3 + rnd(-0.5, 0.5), rnd(0.22, 0.4) + sp * 0.05, rnd(0.45, 0.8));
    }
  }
  // --- movimiento vivo: las piernas absorben la ola como un muelle, la cuerda tira al carvear
  DYN.t += dt;
  const vs = (sH - DYN.prevSH) / Math.max(dt, 1e-4); DYN.prevSH = sH;
  if (R.state === 'ride') DYN.absVel += clamp((vs - DYN.prevVs) * 0.05, -0.6, 0.6);
  DYN.prevVs = vs;
  DYN.absVel += (-55 * DYN.absorb - 9 * DYN.absVel) * dt; DYN.absorb = clamp(DYN.absorb + DYN.absVel * dt, -0.25, 0.45);
  DYN.tension = lerp(DYN.tension, R.state === 'ride' ? clamp(Math.abs(R.omega) * ROPE / 6, 0, 1) : 0, clamp(dt * 3, 0, 1));
  DYN.air = lerp(DYN.air, R.state === 'air' ? 1 : 0, clamp(dt * 8, 0, 1));
  DYN.spin = lerp(DYN.spin, R.state === 'air' && R.air && (R.air.spinning || R.air.flipping || R.air.autoSpin) ? 1 : 0, clamp(dt * 6, 0, 1));
  DYN.pullIn = lerp(DYN.pullIn || 0, 0, clamp(dt * 2.5, 0, 1));
  if (R.state === 'air' && R.air && !R.air.grab && R.vy < 0 && R.y - sH < 0.7) R.crouch = lerp(R.crouch, 0.3, clamp(dt * 10, 0, 1));   // estira las piernas antes de caer
  // --- postura y cuerpo
  const a = R.air;
  const gp = a && a.grab ? ({ japan: 'mute', method: 'melon', fashion: 'stale' }[a.grab] || a.grab) : null;
  riderRoot.updateMatrixWorld(true);
  DYN.ropeL = (tmp.ropeL || (tmp.ropeL = V3())).copy(towW).sub(riderRoot.localToWorld(tmp.wc = (tmp.wc || V3()).set(0, 0.82, 0))).normalize()
    .applyQuaternion((tmp.qInv2 || (tmp.qInv2 = new T.Quaternion())).copy(riderRoot.quaternion).invert());
  DYN.bAngRel = null;
  if (a) {
    const ba = Math.atan2(-DYN.ropeL.z, DYN.ropeL.x * (R.sw ? -1 : 1));
    if (a.bAng0 === undefined) a.bAng0 = ba;
    let d = ba - a.bAng0; d -= TAU * Math.round(d / TAU); DYN.bAngRel = d + 0.3;
  }
  DYN.raley = a ? a.raley : 0; DYN.manual = R.state === 'ride' ? (R.manual || 0) : 0; DYN.manualOne = DYN.manual > 0.1 ? (R.manualOne || 0) : 0;
  computePose(R.crouch, R.state === 'air' ? 0 : R.lean, gp, gp ? 1 : 0, R.state !== 'fallen', a ? a.raley : 0, R.sw ? -1 : 1);
  DYN.holdNow = DYN.hold;
  // las cañas de las botas siguen a las espinillas (del tobillo hacia la rodilla)
  for (const bt of BOARDS[boardIdx].userData.boots || []) {
    const d = (tmp.btd || (tmp.btd = V3())).subVectors(bt.front ? J.kF : J.kB, bt.front ? J.fF : J.fB).normalize();
    if (BOARD_TW.on) d.applyQuaternion((tmp.btq || (tmp.btq = new T.Quaternion())).copy(BOARD_TW.q).invert());
    d.applyAxisAngle(UP, -bt.ry); bt.pivot.quaternion.setFromUnitVectors(UP, d);
  }
  DYN.ropeL = null; DYN.raley = 0; DYN.manual = 0; DYN.manualOne = 0;   // (los demás riders se colocan sin esto)
  (R.headL || (R.headL = V3())).copy(J.hd);   // la cabeza (para la cámara en primera persona)
  poseBody(J);
  boardGroup.quaternion.copy(BOARD_TW.on ? BOARD_TW.q : tmp.qI || (tmp.qI = new T.Quaternion())); boardGroup.position.copy(BOARD_TW.on ? BOARD_TW.off : V3());
  BOARD_TW.on = false;   // (los demás riders se colocan sin esto)
  // --- cuerda: del punto de remolque de la torre a la maneta (que está en las manos de verdad)
  riderRoot.updateMatrixWorld(true);
  const hw = tmp.a;
  if (!handWorld(hw)) hw.copy(J.handle).applyMatrix4(riderRoot.matrixWorld);
  if (R.state === 'fallen') { const k = Math.min(1, R.fallT / 1.5); hw.lerpVectors(hw, V3().lerpVectors(towW, hw, 0.6).setY(0.1), k); }
  setRod(rope, 0.009, towW, hw);
  handleMesh.position.copy(hw);
  handleMesh.quaternion.setFromUnitVectors(UP, tmp.b.subVectors(towW, hw).normalize().cross(V3(0, 1, 0)).normalize());
  $('stance').textContent = `${R.sw ? 'SW' : 'REG'} · ${R.edge < 0 ? 'HS' : 'TS'}`;
  updateRollers(dt);
}
const CAM = { mode: 0, pos: V3(0, 5, 0), look: V3(), names: ['DETRÁS', 'BAJA', 'DESDE LA BARCA', 'LATERAL', 'TODOS', 'CERCA', 'PRIMERA PERSONA'] };
function nextCam() { if (on.mode === 'pilot') { PILOT.cam ^= 1; msg(PILOT.cam ? 'CÁMARA: MIRANDO ATRÁS' : 'CÁMARA: PROA', 1.2); return; } setCam((CAM.mode + 1) % CAM.names.length); msg('CÁMARA: ' + CAM.names[CAM.mode], 1.2); }
function setCam(i) { CAM.mode = i;  }
function updateCamera(dt) {
  // la cámara sigue al rider (no al punto de giro de los flips: si no, se mueve rara al dar la vuelta)
  const R = RIDER, rp = (tmp.camRP || (tmp.camRP = V3())).set(R.pos.x, R.y, R.pos.z);
  const toBoat = tmp.a.set(towW.x - rp.x, 0, towW.z - rp.z).normalize();
  const side = tmp.b.set(-toBoat.z, 0, toBoat.x);
  const want = tmp.c, look = tmp.n;
  // como en Pocket Shredders: detrás y algo ladeada hacia el pecho del rider, para verle los brazos y la maneta
  chestWorld(tmp.p2 = tmp.p2 || V3());
  if (R.state !== 'air' || !CAM.chest) CAM.chest = (CAM.chest || V3()).lerp(tmp.p2, clamp(dt * 1.5, 0, 1));   // en el aire no: al dar la vuelta el pecho gira y la cámara se iría de lado
  const portrait = camera.aspect < 1, far = portrait ? 1.35 : 1;
  // primera persona: la cabeza del rider se encoge a nada (si no, al girar se le vería la cara desde dentro)
  if (SENEN && SENEN.b && SENEN.b.Head) SENEN.b.Head.scale.setScalar(CAM.mode === 6 && GAME.running ? 0.001 : 1);
  if (CAM.mode !== 6) CAM.mode6Off = true;
  // primera persona: gran angular, como una cámara en el casco
  const fov = CAM.mode === 6 && GAME.running ? (portrait ? 106 : 100) : portrait ? 74 : 58; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  // se mira a un punto delante del rider en la línea hacia la barca: el rider queda en el centro de la pantalla
  if (CAM.mode === 0) { want.copy(rp).addScaledVector(toBoat, -7.2 * far).add(V3(0, 3.2 * far, 0)).addScaledVector(CAM.chest, portrait ? 1.2 : 2.8); look.copy(rp).addScaledVector(toBoat, 5).setY(1.1); }
  else if (CAM.mode === 1) { want.copy(rp).addScaledVector(toBoat, -4.6 * far).add(V3(0, 1.4 * far, 0)).addScaledVector(side, portrait ? 0.5 : 1.2); look.copy(rp).addScaledVector(toBoat, 4).setY(1.0); }
  else if (CAM.mode === 2) { want.copy(towW).add(V3(0, 0.4, 0)).addScaledVector(toBoat, 0.6); look.copy(rp).setY(rp.y + 0.9); }
  else if (CAM.mode === 5) {   // CERCA: justo detrás y un poco por encima del hombro
    want.copy(rp).addScaledVector(toBoat, portrait ? -3.7 : -3.0).add(V3(0, portrait ? 2.0 : 1.75, 0)).addScaledVector(CAM.chest, portrait ? 0.55 : 0.95);
    look.copy(rp).addScaledVector(toBoat, 5).setY(rp.y + (portrait ? 1.25 : 1.05));
  }
  else if (CAM.mode === 6) {   // PRIMERA PERSONA: desde los ojos del rider, mirando a la barca (el horizonte no da vueltas en los flips)
    riderRoot.updateMatrixWorld(true);
    const eye = riderRoot.localToWorld(tmp.eye = (tmp.eye || V3()).copy(R.headL || V3(0, 1.6, 0)).add(V3(0, 0.06, 0)));
    // en los ojos: la cabeza gira hacia la barca, pero como una de verdad (como mucho unos 100° respecto al pecho, con los ojos);
    // en un giro, con la espalda a la barca, mira por encima del hombro y no hacia atrás (si no se vería su espalda)
    const ch = chestWorld(tmp.chE = tmp.chE || V3()), aC = Math.atan2(ch.z, ch.x);
    let dA = Math.atan2(toBoat.z, toBoat.x) - aC; dA -= TAU * Math.round(dA / TAU); dA = clamp(dA, -1.8, 1.8);
    let fa = aC + dA; if (CAM.faceA === undefined || CAM.mode6Off) CAM.faceA = fa;
    let dd = fa - CAM.faceA; dd -= TAU * Math.round(dd / TAU); CAM.faceA += dd * clamp(dt * 7, 0, 1); CAM.mode6Off = false;
    const face = (tmp.face = tmp.face || V3()).set(Math.cos(CAM.faceA), 0, Math.sin(CAM.faceA));
    eye.addScaledVector(face, 0.12).y += 0.05;
    const lat = R.vel.x * side.x + R.vel.z * side.z;
    // mirando hacia abajo (unos 42°): arriba la barca y la estela, abajo los brazos con la maneta, las piernas y la tabla
    look.copy(eye).addScaledVector(face, 6).addScaledVector(side, clamp(lat * 0.2, -2, 2)).setY(eye.y - 5.6);
    CAM.off = null; CAM.lookOff = null; CAM.pos.copy(eye);
    CAM.look1 = (CAM.look1 || look.clone()).lerp(look, clamp(dt * 8, 0, 1)); CAM.look.copy(CAM.look1);
    camera.position.copy(CAM.pos); camera.lookAt(CAM.look); return;
  }
  else if (CAM.mode === 4) {   // TODOS: alta, detrás del rider con la cuerda más larga, para ver a toda la sala y la barca
    const back = Math.max(ROPE, ...Object.values(NET.peers).filter(P => P.st && P.st.p).map(P => ROPES[P.st.ln] || ROPE));
    const bh = tmp.p2b = (tmp.p2b || V3()).set(boatVel.x, 0, boatVel.z).normalize();
    want.copy(boat.position).addScaledVector(bh, -(back + 13 * far)).setY(8.5 * far);
    look.copy(boat.position).addScaledVector(bh, -back * 0.5).setY(0.5);
    CAM.off = null; CAM.lookOff = null; CAM.pos.lerp(want, clamp(dt * 3, 0, 1)); CAM.look.lerp(look, clamp(dt * 4, 0, 1));
    camera.position.copy(CAM.pos); camera.lookAt(CAM.look); return;
  }
  else { want.copy(rp).addScaledVector(side, -9 * far).addScaledVector(toBoat, 2).add(V3(0, 2.0, 0)); look.copy(rp).setY(rp.y + 0.9); }
  if (R.state === 'air' && CAM.mode !== 2) { want.y += R.y * (CAM.mode === 5 ? 0.2 : 0.45); look.y += R.y * (CAM.mode === 5 ? 0.3 : 0.6); }
  // se suaviza la posición RELATIVA al rider: así va siempre centrado aunque cruce rápido de un lado a otro
  const k = clamp(dt * (CAM.mode === 2 ? 10 : CAM.mode === 5 ? 5 : 3.5), 0, 1);
  CAM.off = (CAM.off || want.clone().sub(rp)).lerp(want.sub(rp), k);
  CAM.lookOff = (CAM.lookOff || look.clone().sub(rp)).lerp(look.sub(rp), clamp(dt * 6, 0, 1));
  CAM.pos.copy(rp).add(CAM.off); CAM.look.copy(rp).add(CAM.lookOff);
  camera.position.copy(CAM.pos); camera.lookAt(CAM.look);
}
let SENEN = null;   // el humano del rider elegido
function handWorld(out) {
  if (!SENEN || !SENEN.knuckL) return false;
  const a = RIDER.air, g = a && a.grab;
  const pl = SENEN.knuckL.getWorldPosition(tmp.n), pr = SENEN.knuckR.getWorldPosition(tmp.c);
  const hh = DYN.holdNow || (RIDER.state === 'ride' ? holdingHand() : null);
  if (g && RIDER.state === 'air') { const gg = { japan: 'mute', method: 'melon', fashion: 'stale' }[g] || g, gh = (GRAB_POS[gg] || [0, 'B'])[1], rope = gh === 'F' ? 'B' : 'F'; out.copy((rope === 'F') === !!SENEN.LF ? pl : pr); }   // la otra mano lleva la cuerda
  else if (hh) out.copy((hh === 'F') === !!SENEN.LF ? pl : pr);           // con una mano: la de la maneta
  else out.addVectors(pl, pr).multiplyScalar(0.5);
  return true;
}
const DRIVER = { h: null, at: V3(-0.53, 0, -0.33), steer: 0, J: {} };
for (const k of ['hB', 'hF', 'kB', 'kF', 'fB', 'fF', 'ch', 'hd', 'sB', 'sF', 'eB', 'eF', 'aB', 'aF', 'fw', 'toeB', 'toeF']) DRIVER.J[k] = V3();
function poseDriver(turn, t) {
  if (!DRIVER.h) return;
  const j = DRIVER.J, st = DRIVER.steer = lerp(DRIVER.steer, clamp(turn * 25, -1.2, 1.2), 0.05);
  j.hF.set(0.1, 0.72, 0.0); j.hB.set(-0.1, 0.72, 0.0);                 // sentado sobre el cojín
  j.kF.set(0.13, 0.66, 0.4); j.kB.set(-0.13, 0.66, 0.4);
  j.fF.set(0.14, 0.24, 0.46); j.fB.set(-0.14, 0.24, 0.46); j.toeF.set(0.15, 0.2, 0.62); j.toeB.set(-0.15, 0.2, 0.62);
  j.ch.set(0, 1.18, 0.07 + Math.sin(t * 1.7) * 0.01); j.fw.set(-st * 0.12, 0, 1).normalize();
  j.sF.set(0.19, 1.2, 0.07); j.sB.set(-0.19, 1.2, 0.07); j.hd.set(-st * 0.03, 1.45, 0.1);
  const wc = V3(-0.02, 0.8, 0.47), r = 0.15;                             // centro del volante respecto al asiento
  j.aF.set(wc.x + Math.cos(0.45 + st) * r, wc.y + Math.sin(0.45 + st) * r * 0.55, wc.z - Math.sin(0.45 + st) * r * 0.3);
  j.aB.set(wc.x - Math.cos(0.45 - st) * r, wc.y + Math.sin(0.45 - st) * r * 0.55, wc.z - Math.sin(0.45 - st) * r * 0.3);
  j.eF.set(0.27, 0.92, 0.27); j.eB.set(-0.27, 0.92, 0.27);
  boat.updateMatrixWorld(true);
  poseHuman(DRIVER.h, j);
}

  // =====================================================================================
  //  LA BARCA: siempre va libre. La lleva el jugador (timón y gas) o, cuando hace wake, el patrón, que sigue el circuito
  //  y esquiva lo que tenga delante. La estela y la cuerda salen del rumbo que ha hecho de verdad (un punto por metro)
  // =====================================================================================
  const V_WAKE = 10.3, VMAX = 12.8, HN = MAR.n, DK = MAR.dock[1];
  const HOME = { x: DK[0] + HN[0] * 10.5 + HN[1] * 2.62, z: DK[1] + HN[1] * 10.5 - HN[0] * 2.62, h: Math.atan2(HN[0], HN[1]) };
  const TRK = { pts: [], acc: 0, x: HOME.x, z: HOME.z, h: HOME.h, v: 0, steer: 0 }, PILOT = { cam: 0, vT: 0, look: 0 };
  function trackBack(dist, out) {   // dónde estaba la barca «dist» metros atrás
    const Q = TRK.pts; let ax, az, bx, bz, t;
    if (dist <= TRK.acc || Q.length < 2) { ax = TRK.x; az = TRK.z; bx = Q[0].x; bz = Q[0].z; t = TRK.acc > 1e-4 ? clamp(dist / TRK.acc, 0, 1) : 0; }
    else { const f = dist - TRK.acc, i = Math.min(Math.floor(f), Q.length - 2); ax = Q[i].x; az = Q[i].z; bx = Q[i + 1].x; bz = Q[i + 1].z; t = clamp(f - i, 0, 1); }
    out.x = lerp(ax, bx, t); out.z = lerp(az, bz, t); const l = Math.hypot(ax - bx, az - bz);
    if (l > 1e-3) { out.hx = (ax - bx) / l; out.hz = (az - bz) / l; } else { out.hx = Math.sin(TRK.h); out.hz = Math.cos(TRK.h); } return out;
  }
  function trackSet(x, z, h, v) {   // la pone en un sitio, con la estela recta por detrás
    Object.assign(TRK, { x, z, h, v, steer: 0, acc: 0, pts: [] }); for (let k = 1; k <= 140; k++) TRK.pts.push({ x: x - Math.sin(h) * k, z: z - Math.cos(h) * k });
  }
  trackSet(HOME.x, HOME.z, HOME.h, 0);
  const inPort = () => marAt(TRK.x, TRK.z) > 0 || TRK.x > -745 && TRK.x < -450 && TRK.z > -262 && TRK.z < -40;
  function shut(x, z) {   // ¿ahí no cabe la barca?
    const m = marAt(x, z); if (m) return m !== 1; if (groundC(x, z) !== G_.SEA || groundH(x, z) > -0.55) return true;
    if (MODG.visible) for (const o of MODULES) if (Math.abs(x - o.x) < o.L / 2 + 0.6 && Math.abs(z - o.z) < (o.W || 1.2) / 2 + 0.5) return true;
    return !!solidAt(x, z, 'sup');
  }
  const HULL = [[0, 2.9], [0.8, 1.7], [-0.8, 1.7], [1.05, 0], [-1.05, 0], [0.95, -2.5], [-0.95, -2.5]];
  const hits = (x, z, h) => { const s = Math.sin(h), c = Math.cos(h); for (const [a, b] of HULL) if (shut(x + c * a + s * b, z - s * a + c * b)) return [c * a + s * b, -s * a + c * b]; return null; };
  function skipper() {   // el patrón: hacia el circuito y, si hay algo en medio, por donde esté libre
    let bd = 1e9, bi = 0; for (let i = 0; i < PATH.pts.length; i += 5) { const d = (PATH.pts[i][0] - TRK.x) ** 2 + (PATH.pts[i][1] - TRK.z) ** 2; if (d < bd) { bd = d; bi = i; } }
    const q = pathAt(PATH.cum[bi] + 16 + Math.min(50, Math.sqrt(bd) * 0.6), {}), want = Math.atan2(q.x - TRK.x, q.z - TRK.z); let best = 0, bs = 1e9;
    for (const a of [0, 0.25, -0.25, 0.55, -0.55, 0.9, -0.9, 1.4, -1.4, 2, -2]) { let s = Math.abs(a); for (const d of [12, 26, 42, 60]) if (shut(TRK.x + Math.sin(want + a) * d, TRK.z + Math.cos(want + a) * d)) { s += 40 / d; break; } if (s < bs) { bs = s; best = a; } }
    PILOT.vT = V_WAKE; return clamp(angDiff(TRK.h, want + best) * 2.6, -1, 1);
  }
  // la lleva otro de la sala: va donde él diga, avanzando con su velocidad entre mensaje y mensaje
  function remStep(dt) {
    const q = SALA[on.helm] && SALA[on.helm].st.tw; if (!q) return; const age = Math.min(0.5, (performance.now() - SALA[on.helm].seen) / 1000), px = TRK.x, pz = TRK.z;
    if (Math.hypot(q[1] - px, q[2] - pz) > 30) trackSet(q[1], q[2], q[3], q[4]);
    TRK.steer = lerp(TRK.steer, q[5], clamp(dt * 6, 0, 1)); TRK.v = lerp(TRK.v, q[4], clamp(dt * 5, 0, 1)); const v = TRK.v, rate = v / lerp(7, 26, clamp(Math.abs(v) / 9, 0, 1)), k = clamp(dt * 2.2, 0, 1);
    const h = TRK.h + TRK.steer * rate * dt + angDiff(TRK.h, q[3]) * clamp(dt * 3, 0, 1), x = lerp(TRK.x + Math.sin(h) * v * dt, q[1] + Math.sin(q[3]) * q[4] * age, k), z = lerp(TRK.z + Math.cos(h) * v * dt, q[2] + Math.cos(q[3]) * q[4] * age, k);
    if (v < -0.05) trackSet(x, z, h, v); else { TRK.x = x; TRK.z = z; TRK.h = h; TRK.acc += Math.hypot(x - px, z - pz); while (TRK.acc >= 1) { TRK.acc -= 1; TRK.pts.unshift({ x: x - Math.sin(h) * TRK.acc, z: z - Math.cos(h) * TRK.acc }); if (TRK.pts.length > 140) TRK.pts.pop(); } }
    PILOT.vT = v; Object.assign(boatPose, { x: TRK.x, z: TRK.z, hx: Math.sin(TRK.h), hz: Math.cos(TRK.h) }); BOAT.speed = v; BOAT.turn = Math.abs(v) > 0.5 ? clamp(Math.sin(12 * TRK.steer * rate / Math.max(3, Math.abs(v))), -0.3, 0.3) * clamp(v / 9, 0, 1) : 0;
  }
  // ---- LOS DE SIEMPRE: cuando nadie la lleva sale con su gente, da una vuelta haciendo wake y vuelve al amarre. Va con la hora (barcos.js)
  //      on.bot: 1, en su ruta · 2, la lleva alguien y ellos van sentados · 0, sin ellos
  const RB = (() => {
    const f = (d, l) => BOTB.pto(HOME, d, l), vp = (x, z) => BOTB.puerto(x, z) ? 2.4 : 6.5, P = []; for (let s = 45; s <= PATH.len + 45; s += 14) { const q = pathAt(s, {}); P.push([q.x, q.z]); }
    return BOTB.ruta([{ p: [f(0), f(9), f(19), [-582, -125], [-583, -158], ...BOTB.FUERA, [-335, -222], [-318, -250], [-315, -295], [-300, -323], P[0]], v: vp }, { stop: 9, k: 'sube' }, { p: P, v: V_WAKE, a: 0.9, k: 'wake' }, { stop: 8, k: 'baja' },
      { p: [P[P.length - 1], [-264, -326], [-240, -305], [-239, -272], [-264, -245], [-315, -227], ...BOTB.DENTRO, [-585, -160], [-583, -128], [-581.5, -106], f(17)], v: vp }, { p: [f(17), f(8), f(0)], d: -1, v: 1.3, a: 0.25 }]);
  })(), RO = { x: HOME.x, z: HOME.z, h: HOME.h, v: 0, moor: true, tt: 0 }, R2 = {};
  const toca = o => BOTB.ahora(RB, 3, 330, o), enCasa = () => Math.hypot(TRK.x - HOME.x, TRK.z - HOME.z) < 1.5;
  function botStep(dt) {
    const o = toca(RO), px = TRK.x, pz = TRK.z, d = Math.hypot(o.x - px, o.z - pz); if (d > 30 || o.v < -0.05 || o.moor && d > 0.01) trackSet(o.x, o.z, o.h, o.v);
    else { TRK.x = o.x; TRK.z = o.z; TRK.h = o.h; TRK.acc += d; while (TRK.acc >= 1) { TRK.acc -= 1; TRK.pts.unshift({ x: o.x - Math.sin(o.h) * TRK.acc, z: o.z - Math.cos(o.h) * TRK.acc }); if (TRK.pts.length > 140) TRK.pts.pop(); } }
    TRK.v = o.v; TRK.steer = lerp(TRK.steer, o.steer, clamp(dt * 3, 0, 1)); PILOT.vT = o.v; Object.assign(boatPose, { x: o.x, z: o.z, hx: Math.sin(o.h), hz: Math.cos(o.h) }); BOAT.speed = o.v; BOAT.turn = Math.abs(o.v) > 0.5 ? clamp(o.steer * 0.6, -0.3, 0.3) * clamp(o.v / 9, 0, 1) : 0;
    if (on.v && on.mode === 'pass') PILOT.look = PILOT.look || 0;
  }
  const BV = { key: '', tw: null, bodyG: { visible: true } }, bq = { q: new T.Quaternion(), r: new T.Quaternion(), X: V3(1, 0, 0) };
  const enAgua = () => on.bot === 1 && !on.helm && RO.tt > RB.M.sube[0] + 3 && RO.tt < RB.M.baja[1] - 3;   // el que hace wake, en el agua
  function botWake(dt, t, near) {   // cruza la estela de lado a lado y salta en la cresta
    if (!near || !enAgua()) { if (BV.tw) drop(BV); return; } const n = BOTB.nom(1); if (BV.key !== n) { drop(BV); BV.key = n; }
    const tau = RO.tt - RB.M.wake[0], k = smooth(3.5, 9, TRK.v), T_ = 8.6, ph = Math.max(0, tau - 7) / T_ * TAU, A = 0.41 * k, th = A * Math.sin(ph), lp = 23 * A * Math.cos(ph) * TAU / T_ * (tau > 7 ? 1 : 0), L = lerp(6, 23, ease(clamp((RO.tt - RB.M.sube[0] - 3) / 9, 0, 1)) * (1 - 0.7 * ease((RO.tt - RB.M.baja[0]) / 5))), d = trailDir(tmp.a).clone(), px = -d.z, pz = d.x;
    const x = towW.x + L * (Math.cos(th) * d.x + Math.sin(th) * px), z = towW.z + L * (Math.cos(th) * d.z + Math.sin(th) * pz), vx = -d.x * Math.max(1, TRK.v) + px * lp, vz = -d.z * Math.max(1, TRK.v) + pz * lp, i = Math.floor((ph + Math.PI / 2) / Math.PI), q = (ph + Math.PI / 2) % Math.PI - Math.PI / 2, W_ = 0.56, air = k > 0.95 && i > 0 && i % 3 !== 2 && Math.abs(q) < W_, u = air ? (q + W_) / (2 * W_) : 0, h = air ? 1.75 * (1 - (q / W_) ** 2) : 0, giro = air && i % 3 === 1 ? TAU * ease((u - 0.12) / 0.7) * (i % 2 ? 1 : -1) : 0, hund = 1 - smooth(1.2, 6, TRK.v);
    const lean = air ? 0 : clamp(-lp / 9, -1, 1) * 0.62 * k, y = surfaceH(x, z, t) + h - 0.72 * hund, p = bq.q.setFromAxisAngle(UP, Math.atan2(-vz, vx) + giro).multiply(bq.r.setFromAxisAngle(bq.X, lean * 0.64));
    peer(BV, { tw: [2, TRK.x, TRK.z, TRK.h, TRK.v, TRK.steer, x, y, z, p.x, p.y, p.z, p.w, lerp(air ? 0.35 : 0.28 + 0.2 * Math.abs(lean), 1, hund), lean, 1, 2, 0, air && i % 3 === 0 && u > 0.2 && u < 0.8 ? 'indy' : ''] }, dt, t); if (BV.tw) { BV.tw.rp.set(x, y, z); BV.tw.r.position.copy(BV.tw.rp); }
    if (!air && Math.abs(lp) > 4 && Math.random() < dt * 34) emitSheet(x, y + 0.06, z, px * lp * 0.35 + rnd(-0.4, 0.4), 1.6 + Math.abs(lp) * 0.3, pz * lp * 0.35 + rnd(-0.4, 0.4), rnd(0.25, 0.5), rnd(0.45, 0.8));
  }
  function vuelve(dt, d) {   // nadie la usa: cuando toca estar amarrada, o cuando no hay nadie que la vea, sigue su ruta
    const p = toca(R2); if (enCasa() && p.moor) { on.bot = 1; trackSet(HOME.x, HOME.z, HOME.h, 0); return; } const ve = (x, z) => Math.hypot(OR.x - x, OR.z - z) < 260 || Object.values(SALA).some(P => vivo(P) && Math.hypot(P.st.x - x, P.st.z - z) < 260);
    if ((on.t = (on.t || 0) + dt) > 45 && !ve(TRK.x, TRK.z) && !Object.values(SALA).some(P => vivo(P) && P.st.tb && P.st.tb[2] && !on.last) && (p.moor || !ve(p.x, p.z))) { on.bot = 1; on.n++; trackSet(p.x, p.z, p.h, 0); }
  }
  function boatStep(dt) {
    if (on.helm) { remStep(dt); return; } if (on.bot === 1) { botStep(dt); return; }
    let st = 0, gy = 0;
    if (on.v && on.mode === 'pilot' && GAME.running) {
      const k = IN.kb, sx = clamp(IN.L.x + (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0), -1, 1); gy = clamp((window.__MAN ? 0 : IN.R.y) + (k.ArrowUp || k.KeyW ? 1 : 0) - (k.ArrowDown || k.KeyS ? 1 : 0), -1, 1);
      const pl = window.__MAN ? __MAN.palanca(PILOT.vT, VMAX, -2.4, gy) : null;   // la palanca (mandos.js)
      if (pl !== null) PILOT.vT = pl; else if (TRK.v < 0.4 && gy < -0.3) PILOT.vT = -2.4; else if (PILOT.vT < 0) PILOT.vT = gy < -0.3 ? -2.4 : 0; else PILOT.vT = clamp(PILOT.vT + gy * (PILOT.vT < 6 ? 5 : 2.6) * dt, 0, VMAX);   // el gas se queda donde lo dejas
      st = -sx; PILOT.look = lerp(PILOT.look, IN.R.x, clamp(dt * 4, 0, 1));
      if (Math.hypot(TRK.x, TRK.z) > 5200 || TRK.z < -4000) st = clamp(angDiff(TRK.h, Math.atan2(-TRK.x, -400 - TRK.z)) * 2, -1, 1);
    } else if (on.v && on.mode === 'wake') st = skipper(); else PILOT.vT = 0;
    TRK.steer = lerp(TRK.steer, st, clamp(dt * 3.5, 0, 1)); TRK.v = lerp(TRK.v, PILOT.vT, clamp(dt * ((gy < -0.3 || PILOT.vT < TRK.v - 0.5) && TRK.v > 0 ? 1.1 : 0.8), 0, 1)); if (Math.abs(TRK.v) < 0.03 && !PILOT.vT) TRK.v = 0;
    const v = TRK.v, rate = v / lerp(7, 26, clamp(Math.abs(v) / 9, 0, 1));   // planeando gira en 26 m, como siempre; despacio, en mucho menos
    const h = TRK.h + TRK.steer * rate * dt, x = TRK.x + Math.sin(h) * v * dt, z = TRK.z + Math.cos(h) * v * dt, c = v || TRK.steer ? hits(x, z, h) : null;
    if (c) {   // un golpe: rebota un poco y se aparta
      const l = Math.hypot(c[0], c[1]) || 1, k = Math.abs(v), nx = TRK.x - c[0] / l * 0.12, nz = TRK.z - c[1] / l * 0.12; if (!hits(nx, nz, TRK.h)) { TRK.x = nx; TRK.z = nz; }
      if (k > 1.2) { sfxThump(80, clamp(k / 8, 0.15, 0.6), 0.25); sfxBurst(0.3, 700, 200, clamp(k / 14, 0.08, 0.4)); if (k > 4) say('¡GOLPE!', '', 1); } TRK.v = -v * 0.25; PILOT.vT = 0;
    } else {
      TRK.x = x; TRK.z = z; TRK.h = h;
      if (v < -0.05) trackSet(x, z, h, v); else { TRK.acc += v * dt; while (TRK.acc >= 1) { TRK.acc -= 1; TRK.pts.unshift({ x: TRK.x - Math.sin(h) * TRK.acc, z: TRK.z - Math.cos(h) * TRK.acc }); if (TRK.pts.length > 140) TRK.pts.pop(); } }
    }
    Object.assign(boatPose, { x: TRK.x, z: TRK.z, hx: Math.sin(TRK.h), hz: Math.cos(TRK.h) }); BOAT.speed = TRK.v; BOAT.turn = Math.abs(v) > 0.5 ? clamp(Math.sin(12 * TRK.steer * rate / Math.max(3, Math.abs(v))), -0.3, 0.3) * clamp(v / 9, 0, 1) : 0;
  }
  function boatShow(dt, t) {
    const v = Math.max(0, TRK.v), pl = smooth(3, 8.5, v), y = wavesH(TRK.x, TRK.z, t) * lerp(0.9, 0.6, pl);
    boat.position.set(TRK.x, y + 0.02, TRK.z); BOAT.trim = lerp(BOAT.trim || 0, 0.065 * pl + clamp((PILOT.vT - TRK.v) * 0.012, -0.03, 0.05), clamp(dt * 3, 0, 1));
    boat.rotation.set(-BOAT.trim + Math.sin(t * 1.7) * 0.008, TRK.h, -(BOAT.turn || 0) * 0.9 + Math.sin(t * 1.3) * 0.01, 'YXZ'); boat.updateMatrixWorld(true);
    towW.copy(BOAT.towLocal).applyMatrix4(boat.matrixWorld); boatVel.set(boatPose.hx, 0, boatPose.hz).multiplyScalar(TRK.v);
    WAKE.k = smooth(3.5, 9.3, v); U.uAmp.value = WAKE.amp * WAKE.k; const m = trackBack(50, tmp.p); U.uWk.value.set(m.x, m.z, 118, WAKE.k);
    for (let k = 0; k < NPATH; k++) { const q = trackBack(BOAT.transom + k * PSTEP, tmp.p); PATHJS[k * 3] = q.x; PATHJS[k * 3 + 1] = q.z; PATHJS[k * 3 + 2] = k * PSTEP; U.uPath.value[k].set(q.x, q.z, k * PSTEP); }
    if (v < 1 || dt <= 0) return;
    const f = clamp(v / 9, 0, 1);   // la espuma de la hélice y del pantoque
    for (let i = 0; i < 3; i++) if (Math.random() < f * dt * 60) { tmp.a.set(rnd(-0.3, 0.3), 0.05, -BOAT.transom - 0.2).applyMatrix4(boat.matrixWorld); emit(tmp.a.x, 0.05, tmp.a.z, rnd(-0.8, 0.8) - boatPose.hx * 2 * f, rnd(0.4, 1.4) * f, rnd(-0.8, 0.8) - boatPose.hz * 2 * f, rnd(0.2, 0.45), rnd(0.5, 1)); }
    if (pl > 0.1) {
      for (const sx of [-1, 1]) { tmp.a.set(sx, 0.05, rnd(-0.5, 0.8)).applyMatrix4(boat.matrixWorld); tmp.b.set(sx * 2.2 * pl, 0, 0).applyQuaternion(boat.quaternion); if (Math.random() < pl * dt * 60) emit(tmp.a.x, 0.1, tmp.a.z, tmp.b.x + rnd(-0.4, 0.4), rnd(0.6, 1.3) * pl, tmp.b.z + rnd(-0.4, 0.4), rnd(0.15, 0.3), rnd(0.4, 0.7)); if (Math.random() < pl * dt * 26) emitSheet(tmp.a.x, 0.1, tmp.a.z, tmp.b.x * 1.3 + boatVel.x * 0.45, rnd(1.0, 1.9) * pl, tmp.b.z * 1.3 + boatVel.z * 0.45, rnd(0.3, 0.5), rnd(0.4, 0.7)); }
      if (Math.random() < pl * dt * 34) { tmp.a.set(rnd(-0.25, 0.25), 0.1, -BOAT.transom - 0.5).applyMatrix4(boat.matrixWorld); emitSheet(tmp.a.x, 0.15, tmp.a.z, boatVel.x * 0.35 + rnd(-0.5, 0.5), rnd(1.6, 2.8) * pl, boatVel.z * 0.35 + rnd(-0.5, 0.5), rnd(0.4, 0.7), rnd(0.5, 0.85)); }
    }
  }
  // el motor: sube con las vueltas
  let ENG = null;
  function engine() {
    const C = OSFX.ctx; if (!C) return;
    if (!ENG) { if (!on.v) return; const g = C.createGain(), f = C.createBiquadFilter(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 300; f.connect(g); g.connect(OSFX.master); ENG = { g, f, o: [[46, 'sawtooth', 0.6], [92, 'square', 0.25], [138, 'sawtooth', 0.15]].map(([fq, ty, v]) => { const o = C.createOscillator(), q = C.createGain(); o.type = ty; o.frequency.value = fq; q.gain.value = v; o.connect(q); q.connect(f); o.start(); return [o, fq]; }) }; }
    const t = C.currentTime, r = clamp(Math.max(Math.abs(TRK.v), Math.abs(PILOT.vT) * 0.8) / VMAX, 0, 1); ENG.g.gain.setTargetAtTime(on.v && on.mode !== 'menu' ? 0.03 + 0.05 * r : 0, t, 0.25); ENG.f.frequency.setTargetAtTime(220 + 420 * r, t, 0.2); for (const [o, fq] of ENG.o) o.frequency.setTargetAtTime(fq * (0.6 + 0.8 * r), t, 0.15);
  }

  // =====================================================================================
  //  LOS PERSONAJES: copias de los de la playa; uno al volante y otro en la tabla
  // =====================================================================================
  function copyOf(n) {   // una copia sin la postura que tenga puesta ahora
    const src = RIDERS[n]; if (!src) return null; const sc = T.SkeletonUtils.clone(src.sc);
    for (const b in src.b) { const o = sc.getObjectByName(src.b[b].name); if (o) o.quaternion.copy(src.rest[b]); } for (const f of src.fingers) { const o = sc.getObjectByName(f.bone.name); if (o) o.quaternion.copy(f.rest); }
    return setupHuman({ scene: sc });
  }
  const CL = {}, clone = (n, k) => CL[k + n] || (CL[k + n] = copyOf(n));
  const mateOf = me => ['leo', 'kai', 'nico', ...Object.keys(RIDERS)].find(n => n !== me && RIDERS[n]) || me;
  function seat(n) { for (const k in CL) if (k[0] === 'p' && CL[k] && CL[k].root.parent === boat) boat.remove(CL[k].root); DRIVER.h = null; if (!n) return; const h = clone(n, 'p'); if (h) { h.root.position.copy(DRIVER.at); boat.add(h.root); DRIVER.h = h; } }
  // quién va en la barca: uno al volante y hasta tres sentados (al lado y en el banco de popa)
  const PAS = [V3(0.53, 0, -0.33), V3(-0.42, 0, -1.8), V3(0.42, 0, -1.8)]; let manK = '', manL = [];
  function man(w, L) {
    const key = (w || '') + '|' + L.join(); if (key === manK || !RIDERS.kai) return; manK = key; seat(w); for (const h of manL) boat.remove(h.root); manL = L.slice(0, 3).map((n, i) => { const h = clone(n, 'q' + i); if (h) { h.root.position.copy(PAS[i]); boat.add(h.root); } return h; }).filter(Boolean);
  }
  function poseCrew(t) {
    if (DRIVER.h) poseDriver(TRK.steer * 0.045 * clamp(1.4 - Math.abs(TRK.v) / 20, 0.6, 1.4), t); if (!manL.length) return; const h = DRIVER.h, st = DRIVER.steer, j = DRIVER.J;
    for (const m of manL) { DRIVER.h = m; DRIVER.steer = 0; poseDriver(0, t); j.aF.set(0.15, 0.78, 0.33); j.aB.set(-0.15, 0.78, 0.33); j.eF.set(0.28, 0.93, 0.14); j.eB.set(-0.28, 0.93, 0.14); poseHuman(m, j); } DRIVER.h = h; DRIVER.steer = st;
  }
  function dressRider() { body.clear(); const h = clone(RIDER_NAME, 'r'); if (!h) return; body.add(h.root); SENEN = h; poseBody = j => poseHuman(h, j); }
  for (const o of [riderRoot, rope, handleMesh]) o.visible = false; boat.visible = false; trailMesh.visible = false;
  try { const b = +localStorage.getItem('kite-wkboard') || 0; if (BOARDS[b]) setBoard(b); } catch (e) {}
  let loaded = false;
  async function load() {
    if (loaded) return; loaded = true; const [a, b] = await Promise.all(['barca.glb?v=1', 'equipo.glb?v=1'].map(u => new Promise(r => loader.load(u, r, undefined, () => r(null)))));
    if (b) equipBoards(b); if (!a) { setTimeout(() => { loaded = false; }, 8000); return; }
    BOAT.model = a.scene; boat.add(a.scene); a.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; const m = o.material, n = m.name || ''; if (/^casco|gelcoat/.test(n)) { m.roughness = 0.2; m.envMapIntensity = 1.1; } else if (n === 'cristal') { m.roughness = 0.03; m.opacity = Math.min(m.opacity, 0.5); m.transparent = true; } } });
    const tp = a.scene.getObjectByName('remolque') || a.scene.getObjectByName('bola_remolque'); if (tp) { boat.updateMatrixWorld(true); BOAT.towLocal.copy(boat.worldToLocal(tp.getWorldPosition(V3()))); }
    BOAT.ready = true;
  }

  // =====================================================================================
  //  SUBIR, ELEGIR, CAMBIAR Y BAJAR
  // =====================================================================================
  const btn = document.createElement('button'); btn.id = 'bWake'; btn.hidden = true; btn.textContent = 'SUBIR A LA BARCA DE WAKE'; document.getElementById('hud').appendChild(btn);
  { const st = document.createElement('style'); st.textContent = '#bWake { position: absolute; left: 50%; transform: translateX(-50%); bottom: calc(112px + env(safe-area-inset-bottom)); padding: 14px 20px; border-radius: 30px; border: 2.5px solid #fff; background: rgba(255,90,78,.92); color: #fff; font: 900 15px/1 system-ui, sans-serif; letter-spacing: .04em; pointer-events: auto; touch-action: none; } #bWake[hidden] { display: none; } @media (max-width: 520px) and (orientation: portrait) { #bWake { bottom: calc(330px + env(safe-area-inset-bottom)); } }'; document.head.appendChild(st); }
  const menu = document.createElement('div'); menu.id = 'wkMenu'; menu.hidden = true; document.body.appendChild(menu);
  const HELP = [['Dirección', 'Círculo izquierdo, a los lados', '← →'], ['Saltar', 'Mantén el centro del círculo derecho (se agacha) y suelta: en la cresta salta la estela; en plano, un ollie', 'Espacio'], ['Manual', 'Círculo izquierdo hacia abajo: la punta levantada. Cuanto más aguantes, más puntos', '↓'], ['Cambiar de pie', 'Círculo izquierdo hacia arriba, o toca REG/SW', 'V'],
    ['Spin', 'En el aire, pulsa SPIN arriba o abajo, según el lado', 'W S'], ['Roll y flip', 'En el aire, pulsa ROLL a un lado o al otro. En diagonal, mobe. Mantener, doble o triple', 'A D'], ['Grab', 'En el aire el botón se pone verde: mantenlo y agarra la tabla (Indy, Mute, Melon, Stalefish, Nose, Tail, Method o Japan)', 'Espacio'], ['Raley', 'En el aire, el botón azul RALEY: mantenlo y suéltalo antes de caer', 'R'], ['Whirly y tip flip', 'Al saltar, suelta el círculo derecho arrastrado: abajo raley, arriba (de talones) whirly, de lado tip flip', ''],
    ['Wake grind', 'Sube la cara de la estela y, antes de pasar la cresta, vuelve: resbala por el labio', ''], ['Rampa', 'Pasa por encima de una de las 2 rampas y sales volando', ''], ['Barandilla', 'Ollie antes de llegar y, encima, el botón naranja GRIND. Equilibrio con el círculo izquierdo', ''], ['Mano envuelta', 'Un círculo con el derecho en el agua: el primer 360 sale solo', ''], ['Aterrizar', 'Suelta los dos círculos antes de caer; aro verde, aterrizaje limpio', ''], ['Banger y 2UP', 'Los trucos llenan el Banger (más salto). Con él encendido se carga el 2UP: llegan rodillos y en su cresta sale el Double Up', '']];
  const BNAMES = ['Negra', 'Azul', 'Roja', 'Blanca'];
  function panel(k) {
    menu.hidden = !k; root.style.visibility = k ? 'hidden' : ''; for (const s of ['L', 'R']) stickTouchEnd(s); IN.L.relEv = IN.R.relEv = null; touches.clear(); if (!k) return;
    menu.innerHTML = k === 'help' ? `<div class="panel wide"><div class="ptitle">Trucos y controles</div><div class="ctl"><span class="h">Truco</span><span class="h">Cómo se hace</span><span class="h">Teclado</span>${HELP.map(q => `<b>${q[0]}</b><span>${q[1]}</span><span>${q[2] ? '<kbd>' + q[2] + '</kbd>' : ''}</span>`).join('')}<b>Llevar la barca</b><span>Izquierda, el timón. Derecha, el gas: arriba acelera, abajo frena y va atrás</span><span><kbd>Flechas</kbd></span></div><button class="btn" data-a="ok">Seguir</button></div>`
      : `<div class="panel wide"><div class="ptitle">La barca de wake${on.helm ? ' · con ' + quien() : ''}</div><div class="row">${on.helm && !pilotada() ? '' : '<button class="btn" data-a="wake">Hacer wake</button>'}${pilotada() ? '' : `<button class="btn" data-a="pilot">${on.helm ? 'Llevar la barca' : 'Conducir la barca'}</button>`}${on.helm || on.bot === 1 ? '<button class="btn" data-a="pass">Ir sentado</button>' : ''}</div><div class="psub">Tabla de wake</div><div class="cards four">${BNAMES.map((n, i) => `<button class="opt card${i === boardIdx ? ' sel' : ''}" data-b="${i}"><canvas width="240" height="75" data-c="${i}"></canvas><b>${n}</b></button>`).join('')}</div><div class="row"><button class="mbtn" data-a="help">Trucos y controles</button><button class="mbtn" data-a="off">Bajar</button></div></div>`;
    menu.querySelectorAll('canvas').forEach(c => { const im = BOARDS[+c.dataset.c].userData.topTex.image; c.getContext('2d').drawImage(im, 0, 0, 240, 75); });
  }
  menu.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
    if (b.dataset.b) { setBoard(+b.dataset.b); try { localStorage.setItem('kite-wkboard', b.dataset.b); } catch (q) {} menu.querySelectorAll('.opt').forEach(o => o.classList.toggle('sel', o === b)); return; }
    if (a === 'help') panel('help'); else if (a === 'ok') panel(on.mode === 'menu' ? 'main' : ''); else if (a === 'off') getOff(true); else if (a) mode(a);
  });
  const vivo = P => !!(P && P.st && P.st.p && performance.now() - P.seen < 4500), lleva = () => { const P = on.helm && SALA[on.helm]; return P && P.st && P.st.tw ? P : null; }, pilotada = () => { const P = lleva(); return !!P && P.st.tw[0] === 1; }, quien = () => { const P = lleva(); return esc(P && P.st.n || 'el otro'); };
  const nearBoat = () => { if (on.v || !BOAT.ready) return false; const o = ABO.de('tw'); if (!o) return false; const [x, z] = ABO.pos(o), d = Math.hypot(x - TRK.x, z - TRK.z); return o === 'pie' ? d < 5 && Math.abs(TRK.v) < 2.6 : d < (o === 'ket' ? 13 : 9.5); };   // a pie, solo parada; en el agua o desde otro barco, también en marcha
  function getOn() {
    if (!nearBoat() || GAME.paused) return; ABO.deja(ABO.de('tw')); Object.assign(WK, { near: false, car: false, item: null, ns: null, press: true, look: null, sp: 0, cr: 0 }); setPh('boat'); on.v = true; on.mode = 'menu'; IN.kb = {}; document.body.classList.add('tw'); root.hidden = true;
    TW_OUT.body.visible = false; if (!on.helm && on.bot !== 1) { trackSet(TRK.x, TRK.z, TRK.h, 0); PILOT.vT = 0; } CAM.pos.copy(camera.position); CAM.look.copy(boat.position); sfxThump(120, 0.2, 0.15); panel('main');
  }
  btn.addEventListener('click', getOn);
  const fade = document.createElement('div'); fade.style.cssText = 'position:fixed;inset:0;background:#06141f;opacity:0;pointer-events:none;transition:opacity .35s;z-index:6'; document.body.appendChild(fade);
  const hide = v => { for (const o of [riderRoot, rope, handleMesh, trailMesh]) o.visible = v; }, headOn = () => { if (SENEN && SENEN.b.Head) SENEN.b.Head.scale.setScalar(1); };
  function words(k) {
    for (const [id, w, n] of [['stL', k ? ['', 'DER.', '', 'IZQ.'] : ['180', 'CARVE', 'MANUAL', 'CARVE'], k ? 'TIMÓN' : 'L'], ['stR', k ? ['MÁS GAS', 'MIRAR', 'FRENAR', 'MIRAR'] : ['SPIN', 'ROLL', 'SPIN', 'ROLL'], k ? 'GAS' : 'OLLIE']]) { $(id).querySelectorAll('text').forEach((t, i) => { t.textContent = w[i]; }); $(id).querySelector('.knob').textContent = n; $(id).classList.remove('armed', 'grind', 'grab'); }
    $('stL').querySelector('.knob').style.fontSize = k ? '9px' : '';
  }
  const swapTxt = () => on.mode === 'pilot' ? 'HACER WAKE' : on.mode === 'pass' ? pilotada() ? 'HACER WAKE' : 'LLEVAR LA BARCA' : pilotada() ? 'SENTARME' : 'LLEVAR LA BARCA';
  function mode(m) {
    if (m === 'pilot' && pilotada()) m = 'pass'; if (m === 'wake' && on.helm && inPort()) { TW_OUT.say('PRIMERO, AL MAR<small>que salga del puerto y entonces haces wake</small>', 'info', 2.6); m = 'pass'; }
    if (m === 'pilot' || m === 'wake' && !on.helm) { if (on.bot === 1) { on.bot = enCasa() ? 0 : 2; if (BV.tw) drop(BV); } on.n++; on.last = true; on.helm = null; }
    panel(''); root.hidden = false; root.classList.toggle('pilot', m !== 'wake'); root.classList.toggle('pasa', m === 'pass'); words(m === 'pilot'); $('bRaley').hidden = true; $('bOff').hidden = true; balBar.style.display = 'none'; IN.raleyBtn = false; msg('');
    if (m === 'pass') { on.mode = m; hide(false); headOn(); setLandRing(0, false); PILOT.look = 0; say('VAS SENTADO<small>' + (on.bot === 1 ? RO.moor ? 'ahora salen; ' : 'la llevan ellos; ' : '') + 'arrastra para mirar</small>', '', 2); return; }
    if (m === 'pilot') { on.mode = m; hide(false); headOn(); setLandRing(0, false); PILOT.vT = Math.max(0, TRK.v); PILOT.look = 0; say(inPort() ? 'LLEVAS LA BARCA<small>sal por la bocana al mar</small>' : 'LLEVAS LA BARCA', '', 2.4); return; }
    // a hacer wake: si aún estás en el puerto o pegado a la orilla, sales a mar abierto
    let near = !on.helm && inPort(); for (let a = 0; a < 12 && !near && !on.helm; a++) for (const d of [15, 35, 55]) if (shut(TRK.x + Math.sin(a / 12 * TAU) * d, TRK.z + Math.cos(a / 12 * TAU) * d)) near = true;
    const start = () => {
      if (near) { const q = pathAt(8, {}); trackSet(q.x, q.z, Math.atan2(q.hx, q.hz), 6); } on.mode = 'wake'; MODG.visible = true; dressRider(); hide(true); trail.pts.length = 0;
      Object.assign(RIDER, { score: 0, history: {}, banger: 0, bangerOn: false, twoUp: 0, rollers: null, air: null, rail: null, grind: null, sw: false, manualT: 0, pendingRail: null, wrapped: 0, otherHand: false }); $('score').textContent = '0'; updateMeters();
      Object.assign(boatPose, { x: TRK.x, z: TRK.z, hx: Math.sin(TRK.h), hz: Math.cos(TRK.h) }); boatShow(0, GAME.t); getUp(); riderFromTheta(0.05, RIDER.pos); RIDER.prevPos.copy(RIDER.pos); CAM.off = CAM.lookOff = CAM.chest = null; say('WAKE<small>izquierda: dirección · derecha: mantén y suelta para saltar</small>', '', 3.4);
    };
    if (near) { fade.style.opacity = 1; on.mode = 'menu'; setTimeout(() => { if (on.v) start(); fade.style.opacity = 0; }, 420); } else start();
  }
  function footNear() {   // un sitio para bajar: el pantalán, el muelle o la arena
    for (let r = 1.6; r <= 7.5; r += 0.7) for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, x = TRK.x + Math.cos(a) * r, z = TRK.z + Math.sin(a) * r; if (groundH(x, z) > -0.35 && canWalk(x, z)) return [x, z]; } return null;
  }
  function leave() {   // deja de mandar en la barca
    if (!on.v) return; on.v = false; on.mode = ''; OR.score += RIDER.score; RIDER.score = 0; RIDER.rollers = null; panel(''); root.hidden = true; document.body.classList.remove('tw'); hide(false); headOn(); MODG.visible = false; TW_OUT.body.visible = true; IN.kb = {}; if (!on.helm) PILOT.vT = 0; fade.style.opacity = 0; on.t = 0;
  }
  function toFoot(x, z) { leave(); Object.assign(OR, { x, z, y: groundH(x, z), v: 0, h: Math.atan2(TRK.z - z, TRK.x - x), state: 'walk' }); Object.assign(WK, { press: true, look: null, camT: 9, stuck: 0, cy: OR.h, cp: 0.2 }); setPh('free'); TW_OUT.CAM.off = TW_OUT.CAM.lookOff = null; }
  function getOff(q) { const p = Math.abs(TRK.v) < 2.6 ? footNear() : null; if (!p) { const x = TRK.x + Math.cos(TRK.h) * 2.4, z = TRK.z - Math.sin(TRK.h) * 2.4, h = Math.atan2(-Math.sin(TRK.h), Math.cos(TRK.h)); leave(); if (!NAD.entra(x, z, h)) toFoot(DK[0] + HN[0] * 10.5, DK[1] + HN[1] * 10.5); return; } if (on.helm || otros() || on.bot === 1) TRK.v *= 1; else if (Math.hypot(TRK.x - HOME.x, TRK.z - HOME.z) < 9) trackSet(HOME.x, HOME.z, HOME.h, 0); else trackSet(TRK.x, TRK.z, TRK.h, 0); toFoot(...p); if (!q) TW_OUT.say('EN TIERRA', 'info', 1.2); }
  function toPort() { fade.style.opacity = 1; setTimeout(() => { fade.style.opacity = 0; if (!on.v) return; const s = on.helm || otros() || on.bot === 1; if (!s) trackSet(HOME.x, HOME.z, HOME.h, 0); toFoot(DK[0] + HN[0] * 10.5, DK[1] + HN[1] * 10.5); TW_OUT.say('EL NÁUTICO<small>' + (s ? 'la barca sigue con los demás' : 'la barca, amarrada en su sitio') + '</small>', 'info', 1.8); }, 420); }
  $('bSwap').onclick = () => { if (GAME.paused) return; if (on.mode === 'pilot') mode('wake'); else if (on.mode === 'wake') mode(pilotada() ? 'pass' : 'pilot'); else if (on.mode === 'pass') mode(pilotada() ? 'wake' : 'pilot'); };
  $('bHelp').onclick = () => panel('help'); $('bPort').onclick = toPort; $('bOff').onclick = () => getOff();
  $('stance').addEventListener('click', () => { if (waking()) surface180(); });
  { const b = $('bRaley'), a = e => { e.preventDefault(); IN.raleyBtn = true; b.classList.add('on'); }, z = () => { IN.raleyBtn = false; b.classList.remove('on'); }; b.addEventListener('pointerdown', a); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, z); b.addEventListener('contextmenu', e => e.preventDefault()); }
  function rideBtns() {   // qué pone en el círculo derecho y cuándo sale el RALEY
    const a = RIDER.air, air = RIDER.state === 'air', el = $('stR'), k = el.querySelector('.knob'), w = air ? RIDER.railNear ? 'GRIND' : 'GRAB' : 'OLLIE'; el.classList.toggle('grind', w === 'GRIND'); el.classList.toggle('grab', w === 'GRAB'); if (k.textContent !== w) k.textContent = w;
    const r = !(air && !(a && a.flipName && !a.raleyOn)); if ($('bRaley').hidden !== r) { $('bRaley').hidden = r; if (r) { IN.raleyBtn = false; $('bRaley').classList.remove('on'); } }
  }

  // ---- los dedos y las teclas: mientras vas en la barca, son suyos
  const mine = e => on.v && GAME.running && !BIG.on && !(e.target.closest && e.target.closest('button, input, a, #map, #bigmap, #wkMenu, #menu, #w_stance'));
  addEventListener('pointerdown', e => {
    if (!mine(e)) return; e.stopImmediatePropagation(); if (GAME.paused || !menu.hidden) return; if (waking() && RIDER.state === 'fallen' && RIDER.fallT > 1) getUp();
    const side = e.clientX < innerWidth / 2 ? 'L' : 'R'; for (const [, t] of touches) if (t.side === side) return;
    const b = $('stR').getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2, rad = b.width * 0.47, abs = side === 'R' && on.mode === 'wake' && Math.hypot(e.clientX - cx, e.clientY - cy) < rad * 1.6, t = abs ? { side, x0: cx, y0: cy, rad } : { side, x0: e.clientX, y0: e.clientY, rad: STICK_R };
    touches.set(e.pointerId, t); stickTouchStart(side); if (abs) moveStick(t, e);
  }, true);
  addEventListener('pointermove', e => { const t = touches.get(e.pointerId); if (t) { moveStick(t, e); e.stopImmediatePropagation(); } }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { const t = touches.get(e.pointerId); if (!t) return; touches.delete(e.pointerId); stickTouchEnd(t.side); }, true);
  addEventListener('keydown', e => {
    if (!on.v) { if (e.code === 'KeyT' && !e.repeat && nearBoat() && !e.target.closest('input')) getOn(); return; } if (!GAME.running || BIG.on || e.target.closest('input') || e.code === 'KeyP' || e.code === 'Escape') return;
    e.stopImmediatePropagation(); if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.repeat) return; IN.kb[e.code] = true; if (e.code === 'Space') IN.spaceT0 = performance.now(); if (e.code === 'KeyC') nextCam(); if (on.mode !== 'wake') return;
    if (e.code === 'KeyV') surface180(); if (e.code === 'KeyO') IN.kbOther = true; if (e.code === 'KeyB') IN.kbSBend = true; if (e.code === 'Enter' && RIDER.state === 'fallen') getUp(); if (/^Arrow/.test(e.code) && IN.kb.KeyG) IN.seq.push(e.code);
  }, true);
  addEventListener('keyup', e => { if (IN.kb[e.code]) { IN.kb[e.code] = false; if (e.code === 'KeyG') IN.seq = []; if (e.code === 'KeyO') IN.kbOther = false; } }, true);
  addEventListener('click', e => { if (on.v && e.target.closest && e.target.closest('#bCam')) { e.stopImmediatePropagation(); nextCam(); } }, true);

  // =====================================================================================
  //  CADA FOTOGRAMA
  // =====================================================================================
  function step(dt) {   // en lugar de andar
    if (!menu.hidden && on.mode !== 'menu') return;   // leyendo los trucos: todo espera
    const t = GAME.t; boatStep(dt); boatShow(dt, t);
    if (on.mode === 'wake') { updateRider(dt, t); updateTrail(dt, t); rideBtns(); OR.x = RIDER.pos.x; OR.z = RIDER.pos.z; OR.y = RIDER.y; } else { OR.x = TRK.x; OR.z = TRK.z; OR.y = 0; if (on.mode === 'pilot') { if (window.__MAN) __MAN.x = IN.L.x; else drawSticks({ L: IN.L, R: IN.R }); } else if (on.mode === 'pass') PILOT.look = lerp(PILOT.look, IN.R.x || IN.L.x, clamp(dt * 4, 0, 1)); }
    OR.h = Math.PI / 2 - TRK.h; OR.v = Math.abs(TRK.v);
    if ((step.n = (step.n || 0) + 1) % 6 === 0) { $('speed').textContent = `${(Math.abs(TRK.v) * 3.6).toFixed(0)} KM/H` + (on.mode === 'pass' ? '' : on.mode === 'pilot' ? TRK.v < -0.2 ? ' · ATRÁS' : '' : ' · CUERDA 23 M'); { const b = $('bOff'), v = on.mode === 'pilot' || on.mode === 'pass', w = Math.abs(TRK.v) < 2.6 && footNear() ? 'BAJAR' : 'AL AGUA'; b.hidden = !v; if (b.textContent !== w) b.textContent = w; } if (on.mode !== 'menu') MODG.visible = !inPort(); const w = swapTxt(); if ($('bSwap').textContent !== w) $('bSwap').textContent = w; }
  }
  // ---- una sola barca para toda la sala: manda quien la conduce; si nadie, quien hace wake (con el patrón); si se va, el que quede a bordo
  const otros = () => Object.values(SALA).some(P => vivo(P) && P.st.tw), papel = m => m === 1 ? 2 : m === 2 ? 1 : 0;
  function mando(t) {
    const yo = on.v && on.mode !== 'menu' ? papel({ pilot: 1, wake: 2, pass: 3 }[on.mode]) : -1; let b = null, br = 0, bn = 0;
    for (const id in SALA) { const P = SALA[id]; if (!vivo(P) || !P.st.tw) continue; const r = papel(P.st.tw[0]), n = P.st.tb ? P.st.tb[0] : 0; if (!r || r < br) continue; if (!b || r > br || n > bn || n === bn && id < b) { b = id; br = r; bn = n; } }
    if (b && (yo > br || yo === br && (on.n > bn || on.n === bn && TW_OUT.NET.id < b))) b = null; const was = on.helm; on.helm = b;
    if (b) { on.bot = (SALA[b].st.tb || [])[6] || 0; on.n = Math.max(on.n, bn); on.last = false; if (on.v && on.mode === 'pilot') { mode('pass'); TW_OUT.say('LA LLEVA ' + quien().toUpperCase(), 'info', 2); } }
    else {
      if (was && !on.v) { TRK.v = 0; PILOT.vT = 0; }
      if (was && on.v && on.mode === 'wake') { on.n++; on.last = true; PILOT.vT = V_WAKE; }   // el que conducía se ha ido: sigue el patrón
      if (on.v && on.mode === 'pass' && on.bot !== 1 && !Object.keys(SALA).some(id => vivo(SALA[id]) && SALA[id].st.tw && id < TW_OUT.NET.id)) { const v = TRK.v; mode('pilot'); PILOT.vT = Math.max(0, v); TW_OUT.say('AHORA LA LLEVAS TÚ', 'info', 2.2); }
      if (!on.v) { let q = null; for (const id in SALA) { const P = SALA[id], e = vivo(P) && P.st.tb; if (e && !e[1] && (!q || e[0] > q[0] || e[0] === q[0] && e[2] > q[2])) q = e; } if (q && (q[0] > on.n || q[0] === on.n && q[2] && !on.last)) { if (q[0] > on.n) on.last = false; on.n = q[0]; on.bot = q[6] || 0; if (on.bot !== 1 && Math.hypot(q[3] - TRK.x, q[4] - TRK.z) > 0.25) trackSet(q[3], q[4], q[5], 0); } }
    }
    const L = [], ch = P => RIDERS[P.ch] ? P.ch : 'kai'; let w = null; if (on.helm) { const P = SALA[on.helm]; w = P.st.tw[0] === 1 ? ch(P) : mateOf(ch(P)); } else if (on.v) w = on.mode === 'wake' ? mateOf(RIDER_NAME) : RIDER_NAME;
    if (on.v && (on.mode === 'pass' || on.mode === 'menu' && on.helm)) L.push(RIDER_NAME); for (const id of Object.keys(SALA).sort()) { const P = SALA[id]; if (vivo(P) && P.st.tw && P.st.tw[0] === 3) L.push(ch(P)); }
    if (on.bot === 1 && !on.helm) { w = BOTB.nom(0); if (!enAgua()) L.push(BOTB.nom(1)); } else if (on.bot === 2) { if (!w) w = BOTB.nom(0); else if (on.v && on.mode === 'wake') w = BOTB.nom(0); if (!L.includes(BOTB.nom(1))) L.push(BOTB.nom(1)); if (w !== BOTB.nom(0)) L.push(BOTB.nom(0)); }
    man(w, L);
  }
  const base = () => on.n ? [on.n, on.v && !on.helm ? 1 : 0, on.last ? 1 : 0, Math.round(TRK.x * 100) / 100, Math.round(TRK.z * 100) / 100, Math.round(TRK.h * 1000) / 1000, on.bot] : null;
  function tick(dt, t) {   // siempre: la barca amarrada, el botón de subir y recogerla si se queda lejos
    if (on.v && (WK.ph !== 'boat' || OR.state !== 'walk' || !GAME.running)) { if (WK.ph === 'boat' && OR.state === 'walk') { if (!on.helm && !otros()) trackSet(HOME.x, HOME.z, HOME.h, 0); toFoot(DK[0] + HN[0] * 10.5, DK[1] + HN[1] * 10.5); } else leave(); }
    mando(t); const d = Math.hypot(OR.x - TRK.x, OR.z - TRK.z), v = !!BOAT.ready && d < 1300; if (d < 1500 && !loaded && RIDERS.kai) load(); if (boat.visible !== v) boat.visible = v;
    if (!on.v) { MODG.visible = !!on.helm && !inPort(); if (on.helm || on.bot === 1 || TRK.v || PILOT.vT) boatStep(dt); if (v) { boatShow(dt, t); } else U.uWk.value.w = 0; if (!on.helm && on.bot !== 1) vuelve(dt, d); }
    botWake(dt, t, v && d < 420);
    if (v) poseCrew(t);
    const s = !nearBoat(); if (btn.hidden !== s) btn.hidden = s; updateSheets(dt); engine();
  }
  function cam(dt) {
    if (on.mode === 'wake') { updateCamera(dt); return; }
    const portrait = camera.aspect < 1, fov = portrait ? 74 : 60, want = tmp.c, look = tmp.n; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    const a = TRK.h + (on.mode === 'menu' ? 2.5 : PILOT.look * -2.2), f = tmp.a.set(Math.sin(a), 0, Math.cos(a));
    if (on.mode === 'menu') { want.copy(boat.position).addScaledVector(f, -8.5).setY(3.6); look.copy(boat.position).setY(portrait ? -0.6 : 0.2); }
    else if (PILOT.cam === 0) { want.copy(boat.position).addScaledVector(f, portrait ? -14 : -10).setY(portrait ? 6.5 : 4.4); look.copy(boat.position).addScaledVector(f, 14).setY(1.2); }
    else { want.copy(boat.position).addScaledVector(f, 1.2).setY(3.5); look.copy(boat.position).addScaledVector(f, -22).setY(0.8); }
    engancha(boat.position.x, boat.position.z, CAM.pos, CAM.look); CAM.pos.lerp(want, amort(dt, 5)); CAM.look.lerp(look, amort(dt, 8)); camera.position.copy(CAM.pos); camera.lookAt(CAM.look);
  }

  // =====================================================================================
  //  LOS DEMÁS DE LA SALA: se ve su barca, quién la lleva y, si hacen wake, al que va detrás
  // =====================================================================================
  const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000, pw3 = { f: V3(), to: V3(), tw: V3(), hh: V3(), q: new T.Quaternion() };
  function net() {
    if (!on.v) return null; const q = riderRoot.quaternion, p = riderRoot.position, R = RIDER, w = on.mode === 'wake', a = R.air;
    return [w ? 2 : on.mode === 'pilot' ? 1 : 3, r2(TRK.x), r2(TRK.z), r3(TRK.h), r2(TRK.v), r2(TRK.steer), ...(w ? [r2(p.x), r2(p.y), r2(p.z), r3(q.x), r3(q.y), r3(q.z), r3(q.w), r2(R.crouch), r2(R.state === 'air' ? 0 : R.lean), R.sw ? -1 : 1, boardIdx, R.state === 'fallen' ? 1 : 0, a && a.grab || ''] : [])];
  }
  const drop = V => { if (V.tw) { scene.remove(V.tw.b, V.tw.r, V.tw.rope); V.tw = null; V.bodyG.visible = true; } };
  function peer(V, st, dt, t) {   // la barca es la de todos (la mueve mando); aquí, solo el que va detrás con la cuerda
    const q = st.tw; if (!q) { drop(V); return; } if (!BOAT.ready) { load(); return; } if (V.tw && V.tw.m !== q[0]) drop(V); let g = V.tw;
    if (!g) {
      const ch = V.key.split('|')[0], me = RIDERS[ch] ? ch : 'kai'; g = V.tw = { m: q[0], b: new T.Group(), r: new T.Group(), rope: new T.Mesh(CYL, ropeMat), rp: V3(q[6] || 0, q[7] || 0, q[8] || 0) };
      if (q[0] === 2) { g.k = copyOf(me); const ud = BOARDS[q[16] || 0].userData; BOARDS[q[16] || 0].userData = {}; g.r.add(BOARDS[q[16] || 0].clone(true)); BOARDS[q[16] || 0].userData = ud; if (g.k) g.r.add(g.k.root); }
      scene.add(g.r, g.rope); g.r.visible = g.rope.visible = q[0] === 2;
    }
    V.bodyG.visible = false; if (q[0] !== 2) return;
    g.rp.x += Math.sin(q[3]) * q[4] * dt; g.rp.z += Math.cos(q[3]) * q[4] * dt; pw3.to.set(q[6], q[7], q[8]); if (g.rp.distanceTo(pw3.to) > 25) g.rp.copy(pw3.to); else g.rp.lerp(pw3.to, clamp(dt * 5, 0, 1));
    g.r.position.copy(g.rp); g.r.quaternion.slerp(pw3.q.set(q[9], q[10], q[11], q[12]).normalize(), clamp(dt * 9, 0, 1)); g.r.updateMatrixWorld(true);
    const D0 = { ...DYN }, gb = GRAB_POS[q[18]] ? q[18] : null; Object.assign(DYN, { absorb: 0, tension: 0.3, air: 0, spin: 0, raley: 0, ropeL: null, manual: 0, manualOne: 0, bAngRel: null });
    computePose(q[13], q[14], gb, gb ? 1 : 0, !q[17], 0, q[15]); Object.assign(DYN, D0); if (g.k) poseHuman(g.k, J);
    setRod(g.rope, 0.009, pw3.tw.copy(BOAT.towLocal).applyMatrix4(boat.matrixWorld), pw3.hh.copy(J.handle).applyMatrix4(g.r.matrixWorld));
  }
  return { base, on, step, tick, cam, net, peer, drop, mode, getOn, getOff, toPort, load, panel, leave, HOME, TRK, RIDER, IN, PILOT, BOAT, MODULES, CAM: () => CAM, boat, riderRoot, setBoard, inPort, DYN, RB, RO, toca, BV, botWake, shut, pathAt, nearBoat, copyOf, put: (x, z) => { trackSet(x, z, TRK.h, 0); PILOT.vT = 0; } };
})();
window.__TW = TW;
// la ficha (actividades.js)
ACT.boat = { paso: dt => TW.step(dt), musica: () => TW.on.mode === 'wake' ? 'kite' : 'moto', marcador: () => marca('EN LA BARCA DE WAKE') };
