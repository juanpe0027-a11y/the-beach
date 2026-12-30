'use strict';
// =====================================================================================
//  SALTAR Y TREPAR A PIE: el botón naranja, cuando no hay nada a lo que subirse.
//    «Saltar» da un brinco hacia delante; si hay agua delante, se tira de cabeza; si hay un escalón alto, un muro o el canto de un muelle, trepa.
//    Desde el agua, lo mismo: se agarra al canto, a la escalera o a la piedra que tenga cerca y sube (barcos.js pregunta aquí con orilla()).
//  Así de los muelles y de los espigones siempre se puede salir. Trepar usa la postura de saltar vallas (vallas.js).
// =====================================================================================
const BRINCO = (() => {
  const S = { vy: 0, y: 0, sp: 0, h: 0, q: '', d: null, n: 0, t: 0 }, SUBE = 0.62, ALTO = 2.9;
  const alto = (x, z) => PISA(x, z), libre = (x, z) => canWalk(x, z, true);
  function busca() {   // qué se puede hacer delante: trepar, tirarse al agua o dar un brinco
    const y0 = R.y, c = h => [Math.cos(h), Math.sin(h)];
    for (const k of [0, 0.4, -0.4]) {
      const [a, b] = c(R.h + k);
      for (let d = 0.35; d < 1.5; d += 0.18) {
        const x = R.x + a * d, z = R.z + b * d, y = alto(x, z);
        if (y < y0 + SUBE) continue;
        const X = x + a * 0.45, Z = z + b * 0.45, y1 = alto(X, Z);
        if (y1 > y0 + SUBE && y1 < y0 + ALTO && libre(X, Z)) return { q: 'SUBIR', x: X, z: Z, y: y1, h: R.h + k };
        break;
      }
    }
    for (const k of [0, 0.35, -0.35]) {
      const [a, b] = c(R.h + k);
      for (let d = 0.7; d < 2.3; d += 0.3) {
        const x = R.x + a * d, z = R.z + b * d;
        if (alto(x, z) > y0 + 0.3) break;
        if (NAD.agua(x, z) && groundH(x, z) < -1.3 && alto(x, z) < -0.9 && y0 > 0.4 && NAD.agua(x + a * 1.3, z + b * 1.3)) return { q: 'SALTAR AL AGUA', h: R.h + k };
      }
    }
    return { q: 'SALTAR' };
  }
  function letrero() {
    if (S.n++ % 5 === 0 || !S.d) S.d = busca();
    return S.d.q;
  }
  function trepa(o) {   // de donde esté a {x, z, y}, agarrándose al canto
    const a = R.y;
    Object.assign(VALLAS.S, { d: { x: o.x, z: o.z, y: o.y, h: o.h ?? Math.atan2(o.z - R.z, o.x - R.x), top: o.y + 0.02, u: 0.5 }, c: null, x0: R.x, z0: R.z, y0: a, h0: R.h, T: 0.75 + 0.28 * Math.max(0, o.y - a), trepa: true });
    Object.assign(WK, { sp: 0, cr: 0, t: 0, near: false, car: false, item: null, press: true, pe: true, mix: 1 });
    setPh('valla');
    sfxBurst(0.14, 700, 260, 0.1);
  }
  function pulsa() {
    const d = busca();
    S.d = null;
    if (d.q === 'SUBIR') trepa(d);
    else if (d.q === 'SALTAR AL AGUA') {
      NAD.clava(d.h, {});
      sfxBurst(0.2, 900, 260, 0.08);
    } else {
      Object.assign(S, { vy: 4.1, y: R.y, sp: Math.max(WK.sp, 0) * 0.96, h: R.h, t: 0 });
      Object.assign(WK, { press: true, pe: true, near: false, car: false, item: null, col: null });
      setPh('brinco');
      sfxBurst(0.12, 800, 300, 0.07);
    }
    return true;
  }
  function paso(dt) {
    WK.t += dt;
    S.t = WK.t;
    if (IN.btn.jump || IN.btn.exit) WK.pe = WK.press = true;
    const k = IN.kb, ix = clamp(IN.L.x + (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), -1, 1), iy = clamp(IN.L.y + (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), -1, 1), m = Math.min(1, Math.hypot(ix, iy));
    if (m > 0.2) {   // en el aire algo se corrige
      S.h += clamp(angDiff(S.h, WK.cy + Math.atan2(ix, iy)), -2.2 * dt, 2.2 * dt);
      S.sp = Math.max(S.sp, Math.min(2.4, S.sp + 5 * m * dt));
    }
    WK.cy += (IN.R.x + (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0)) * 2.4 * dt;
    R.h = S.h;
    const x = R.x + Math.cos(S.h) * S.sp * dt, z = R.z + Math.sin(S.h) * S.sp * dt;
    S.vy -= 9.8 * dt;
    S.y += S.vy * dt;
    if (libre(x, z) && alto(x, z) < S.y + 0.35) {
      R.x = x;
      R.z = z;
    } else if (NAD.agua(x, z) && alto(x, z) < -0.5 && !libre(x, z)) {   // se ha pasado del canto: al agua
      R.x = x;
      R.z = z;
      S.fuera = true;
    } else S.sp *= Math.exp(-12 * dt);
    const suelo = Math.max(alto(R.x, R.z), -1), agua = NAD.agua(R.x, R.z) && suelo < -0.75;
    R.y = Math.max(S.y, agua ? -0.6 : suelo);
    Object.assign(R, { v: 0, turn: 0, yr: 0, yaw: Math.PI / 2 });
    RIDER.pos.set(R.x, 0, R.z);
    RIDER.vel.set(0, 0, 0);
    RIDER.edge = 0;
    RIDER.state = 'walk';
    if (agua && S.y < -0.3) {
      setPh('free');
      sfxSplash(0.5);
      if (!NAD.entra(R.x, R.z, R.h, '', 0)) R.y = suelo;
      return;
    }
    if (S.vy > 0 || S.y > suelo || agua) return;
    R.y = suelo;
    S.fuera = false;
    footfall(1);
    footfall(-1);
    sfxThump(110, 0.12, 0.08);
    setPh('free');
    Object.assign(WK, { press: true, pe: true, stuck: 0, sp: S.sp, mix: 1 });
  }
  function pon(t) {
    const dt = clamp(t - wkLast, 0, 0.05), v = V3();
    wkLast = t;
    riderRoot.position.set(R.x, R.y + 0.03, R.z);
    riderRoot.rotation.set(0, -R.h, 0);
    inner.position.y = -0.9;
    trick.rotation.set(0, 0, 0);
    body.rotation.y = Math.PI / 2;
    bodyLie(body, 0);
    riderRoot.updateMatrixWorld(true);
    if (HUMAN) {   // las rodillas arriba, una más que otra, y los brazos abiertos
      const u = smooth(0, 0.18, S.t) * (S.vy < 0 ? smooth(-5, -1.5, S.vy) * 0.6 + 0.4 : 1), a = HUMAN.thigh || 0.43, b = HUMAN.shin || 0.43;
      poseWalk({ ...STILL, sp: 0 }, HUMAN, 'kite', t);
      for (const [H, K, F, To, s] of [[J.hF, J.kF, J.fF, J.toeF, 1], [J.hB, J.kB, J.fB, J.toeB, -1]]) {
        F.lerp(v.set(s * 0.11, s > 0 ? 0.42 : 0.2, s > 0 ? 0.2 : -0.26), u);
        kneeIK(H, F, a, b, K);
        To.set(F.x + s * 0.02, F.y - 0.07, F.z + 0.14);
      }
      J.aF.lerp(v.set(0.56, 1.28, 0.16), u);
      J.eF.lerp(v.set(0.42, 1.22, 0.02), u);
      J.aB.lerp(v.set(-0.52, 1.36, 0.26), u);
      J.eB.lerp(v.set(-0.42, 1.24, 0.06), u);
    }
    placeGear(dt);
    if (HUMAN) poseHuman(HUMAN, J);
  }
  // desde el agua: el sitio más cercano al que agarrarse. Primero, por donde mira
  function orilla() {
    for (let r = 0.6; r < 4.6; r += 0.35) for (let i = 0; i < 16; i++) {
      const a = R.h + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * TAU / 16, x = R.x + Math.cos(a) * r, z = R.z + Math.sin(a) * r, y = alto(x, z);
      if (y < 0.05 || y > 3.2 || !libre(x, z)) continue;
      const X = x + Math.cos(a) * 0.35, Z = z + Math.sin(a) * 0.35, m = libre(X, Z) && alto(X, Z) > 0.05 && alto(X, Z) < 3.4, c = groundC(x, z);
      return { x: m ? X : x, z: m ? Z : z, y: m ? alto(X, Z) : y, h: a, q: c === G_.ROCK || c === G_.SEA ? 'SUBIR A LAS PIEDRAS' : c === G_.QUAY ? 'SUBIR AL MUELLE' : 'SALIR DEL AGUA' };
    }
    return null;
  }
  return { S, letrero, pulsa, paso, pon, trepa, orilla, busca };
})();
window.__BRI = BRINCO;
ACT.brinco = {   // su ficha (actividades.js)
  paso: BRINCO.paso, pon: BRINCO.pon, ojos: () => R.y + 1.45, mando: 'ANDAR', bajar: 'SALTAR', musica: 'pie', sinMaterial: true,
  marcador() { $('spd').innerHTML = 'A PIE'; },
};
