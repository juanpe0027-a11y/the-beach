'use strict';
// =====================================================================================
//  SALTAR VALLAS: a pie, de cara a una baranda baja, sale «Saltar la valla» en el botón de subir. Apoya la mano, pasa las piernas y cae al otro lado.
//  Una valla se puede saltar si sus bloques de OBST llevan «va», la altura a la que tiene el pasamanos (paseo.js, minigolf-dibujo.js)
// =====================================================================================
const VALLAS = (() => {
  const S = { c: null, t: 0, T: 0.95 }, v = V3();
  let L = null, n = 0;
  const alto = o => typeof o.va === 'number' ? o.va : 0;
  function pasa(x, z) {   // ¿se puede cruzar por aquí? Solo si lo que hay en medio es la valla
    if (urbSolid(x, z) || groundC(x, z) === G_.BUILD) return false;
    return !OBST.some(o => !o.va && Math.abs(o[0] - x) < 4 && Math.hypot(o[0] - x, o[1] - z) < o[2] + 0.1);
  }
  function busca() {
    L ||= OBST.filter(alto);
    const cerca = L.filter(o => Math.abs(o[0] - R.x) < 1.6 && Math.abs(o[1] - R.z) < 1.6);
    if (!cerca.length) return null;
    const y0 = groundH(R.x, R.z);
    for (const k of [0, 0.35, -0.35, 0.7, -0.7]) {
      const c = Math.cos(R.h + k), s = Math.sin(R.h + k), at = d => [R.x + c * d, R.z + s * d];
      let f = null, df = 9;   // la valla que tiene delante en esa dirección
      for (const o of cerca) {
        const a = (o[0] - R.x) * c + (o[1] - R.z) * s, b = Math.abs((o[1] - R.z) * c - (o[0] - R.x) * s);
        if (a > 0.15 && a < 1.35 && b < 0.4 && a < df && o.va > y0 + 0.5 && o.va < y0 + 2.8) [f, df] = [o, a];
      }
      if (!f) continue;
      for (let d = df + 0.65; d < df + 1.9; d += 0.15) {
        if (!pasa(...at(d))) break;
        const y = groundH(...at(d));
        if (canWalk(...at(d)) && y < y0 + 1.9 && y > y0 - 2.4) return { x: at(d)[0], z: at(d)[1], y, h: R.h + k, top: f.va, u: df / d };
      }
    }
    return null;
  }
  function mira() {   // hacia dónde se podría saltar ahora mismo (o nada)
    if (n++ % 5 === 0) S.c = WK.ph === 'free' && R.state === 'walk' ? busca() : null;
    return S.c;
  }
  function salta() {
    const c = S.c;
    if (!c) return false;
    Object.assign(S, { d: c, c: null, x0: R.x, z0: R.z, y0: R.y, h0: R.h, T: 0.95 + 0.12 * Math.max(0, R.y - c.y) + 0.35 * Math.max(0, c.y - R.y), trepa: c.y > R.y + 0.5 });
    Object.assign(WK, { sp: 0, cr: 0, t: 0, near: false, car: false, item: null, press: true, pe: true });
    setPh('valla');
    sfxBurst(0.14, 700, 260, 0.1);
    return true;
  }
  function paso(dt) {
    const d = S.d, t0 = WK.t;
    WK.t += dt;
    const u = clamp(WK.t / S.T, 0, 1), e = S.trepa ? smooth(0.3, 0.92, u) : lerp(u, ease(u), 0.35), q = clamp((u - 0.1) / 0.8, 0, 1), sube = Math.max(0.35, d.top - Math.max(S.y0, d.y) - 0.3);
    R.x = lerp(S.x0, d.x, e);
    R.z = lerp(S.z0, d.z, e);
    R.y = lerp(S.y0, d.y, S.trepa ? smooth(0.05, 0.5, u) : smooth(0.45, 0.95, u)) + sube * 4 * q * (1 - q);
    R.h = S.h0 + angDiff(S.h0, d.h) * clamp(u * 4, 0, 1);
    Object.assign(R, { v: 0, turn: 0, yr: 0, yaw: Math.PI / 2 });
    RIDER.pos.set(R.x, 0, R.z);
    RIDER.vel.set(0, 0, 0);
    RIDER.edge = 0;
    RIDER.state = 'walk';
    if (t0 < S.T * 0.3 && WK.t >= S.T * 0.3) sfxThump(170, 0.12, 0.08);   // la mano en el pasamanos
    if (u < 1) return;
    R.y = d.y;
    footfall(1);
    footfall(-1);
    setPh('free');
    Object.assign(WK, { press: true, pe: true, stuck: 0, sp: 0.8 });
  }
  function pose(t) {
    const u = clamp(WK.t / S.T, 0, 1), k = smooth(0.08, 0.3, u) * (1 - smooth(0.68, 0.94, u)), mano = smooth(0.05, 0.2, u) * (1 - smooth(0.55, 0.72, u)), w = Math.sin(Math.PI * clamp(u * 1.1 - 0.05, 0, 1));
    poseWalk(STILL, HUMAN, 'kite', t);
    const a = (HUMAN && HUMAN.thigh) || 0.43, b = (HUMAN && HUMAN.shin) || 0.43, pon = (p, x, y, z, f) => p.lerp(v.set(x, y, z), f);
    for (const [H, K, F, To, s] of [[J.hF, J.kF, J.fF, J.toeF, 1], [J.hB, J.kB, J.fB, J.toeB, -1]]) {   // las piernas, encogidas y a un lado
      pon(H, s * 0.095 - 0.05, 0.92, 0, k);
      pon(F, -0.34 + s * 0.1, 0.62 + s * 0.04, 0.42 - 0.3 * u + s * 0.05, k);
      kneeIK(H, F, a, b, K);
      To.set(F.x - 0.08 * k, F.y - 0.02 * (1 - k) + 0.03 * k, F.z + 0.16);
    }
    pon(J.ch, 0.1, 1.36, 0.16, k);
    pon(J.hd, 0.1, 1.62, 0.26, k);
    pon(J.sF, 0.28, 1.36, 0.17, k);
    pon(J.sB, -0.08, 1.44, 0.16, k);
    pon(J.aF, 0.4, clamp(S.d.top - R.y + 0.03, 0.35, 1.3), lerp(0.35, -0.25, smooth(0.15, 0.65, u)), mano);
    pon(J.eF, 0.46, 1.04, 0.05, mano);
    pon(J.aB, -0.46, 1.25 + 0.2 * w, 0.3, k);
    pon(J.eB, -0.34, 1.2, 0.05, k);
    J.gF = lerp(0.3, 0.8, mano);
  }
  function pon(t) {
    const dt = clamp(t - wkLast, 0, 0.05);
    wkLast = t;
    riderRoot.position.set(R.x, R.y + 0.03, R.z);
    riderRoot.rotation.set(0, -R.h, 0);
    inner.position.y = -0.9;
    trick.rotation.set(0, 0, 0);
    body.rotation.y = Math.PI / 2;
    bodyLie(body, 0);
    riderRoot.updateMatrixWorld(true);
    if (HUMAN) pose(t);
    placeGear(dt);
    if (HUMAN) poseHuman(HUMAN, J);
  }
  return { S, mira, salta, paso, pon, busca };
})();
window.__VAL = VALLAS;
ACT.valla = {   // su ficha (actividades.js)
  paso: VALLAS.paso, pon: VALLAS.pon, ojos: () => lerp(VALLAS.S.y0, VALLAS.S.d.y, smooth(0.2, 1, WK.t / VALLAS.S.T)) + 1.45, mando: 'ANDAR', musica: 'pie', sinMaterial: true, 
  marcador() { $('spd').innerHTML = 'A PIE'; },
};
