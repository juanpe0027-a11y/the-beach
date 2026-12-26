'use strict';
// =====================================================================================
//  SENTARSE EN EL BAR DE LA ESQUINA (bar.js): te sientas en cualquier silla libre, viene la camarera, pides y te lo bebes.
//  La camarera es de cada jugador, como el resto de la gente; los demás te ven sentado, con lo que has pedido y dando tragos.
//  A la sala va st.ba = [silla, qué tiene delante (0, nada), cuánto le queda, cuántos tragos lleva]
// =====================================================================================
const SENTAR = (() => {
  const S = { on: false, s: null, i: -1, k: '', q: 0, n: 0, t: 9, veces: 0, llama: 0, ojo: false }, QUE = ['', 'cafe', 'cerveza', 'horchata'], DT = 2.4;
  const A = TERRAZA.asientos, OC = TERRAZA.quien.map(([m, k]) => A.findIndex(a => a.i === m && a.k === k)), a1 = V3(), a2 = V3();
  const MESA = V3(0.13, 0.765, 0.45), BOCA = V3(0.05, 1.21, 0.15);
  let mio = null, ok = null;
  const vivo = P => P.st && P.st.p && P.st.ba && performance.now() - P.seen < 6000;
  const cogida = i => OC.includes(i) || Object.values(NET.peers).some(P => vivo(P) && P.st.ba[0] === i);
  function enPie(a) {   // la silla sigue en su sitio, sin volcar
    const e = a.e ||= MUEB.find(m => Math.abs(m.o.x - a.x) < 0.02 && Math.abs(m.o.z - a.z) < 0.02);
    return !(e && e.ob && Math.hypot(e.x - e.x0, e.z - e.z0) + Math.abs(e.fa || 0) > 0.3);
  }
  function cerca() {
    if (WK.ph !== 'free' || R.state !== 'walk' || !GAME.running) return -1;
    let b = -1, bd = 1.5;
    A.forEach((a, i) => {
      const d = Math.hypot(a.x - R.x, a.z - R.z);
      if (d < bd && enPie(a) && !cogida(i)) {
        bd = d;
        b = i;
      }
    });
    return b;
  }
  function sienta(i) {
    if (i < 0 || !A[i]) return;
    const a = A[i], [mx, mz] = TERRAZA.W(a.ma, a.md);
    Object.assign(S, { on: true, s: a, i, k: '', q: 0, t: 9, veces: 0, llama: 0, ojo: false, de: [R.x, R.y, R.z] });
    Object.assign(R, { x: a.x, z: a.z, y: a.y, h: Math.atan2(mz - a.z, mx - a.x), v: 0, yaw: Math.PI / 2 });
    Object.assign(WK, { sp: 0, cr: 0, mix: 1, press: true, pe: true, camT: 9, cy: R.h + 0.7, cp: 0.3 });
    TERRAZA.K.wait = 0;
    setPh('mesa');
    sfxThump(170, 0.12, 0.06);
  }
  function deja() {
    S.on = false;
    S.i = -1;
    quita();
  }
  function levanta() {   // al hueco más cercano
    const a = S.s;
    deja();
    let p = null;
    for (let r = 0.55; r < 4 && !p; r += 0.2) for (let i = 0; i < 20 && !p; i++) {
      const x = a.x + Math.cos(i / 20 * TAU + R.h + Math.PI) * r, z = a.z + Math.sin(i / 20 * TAU + R.h + Math.PI) * r;
      if (canWalk(x, z)) p = [x, z];
    }
    [R.x, R.z] = p || nearestSpot(a.x, a.z, canWalk, 60) || [a.x, a.z];
    R.y = groundH(R.x, R.z);
    WK.press = WK.pe = true;
    setPh('free');
  }

  // ---- lo que hay delante: lo que se coge (la taza o el vaso) y lo que se queda en la mesa
  const quita = () => {
    if (mio) mio.g.removeFromParent();
    mio = null;
    S.k = '';
  };
  function monta(k, donde) {
    const g = new T.Group(), p = TERRAZA.plato(k);
    p.b.position.set(-0.1, 0.765, 0.48);
    p.a.position.copy(MESA);
    g.add(p.a, p.b);
    donde.add(g);
    return { g, ...p, k };
  }
  function sirve(k) {   // la camarera lo deja en la mesa
    quita();
    Object.assign(S, { k, q: 3, t: 9 });
    mio = monta(k, body);
  }
  const espera = () => S.on && !S.k;
  function trago() {
    if (!S.k || S.t < DT || S.q <= 0) return;
    S.t = 0;
    S.n++;
  }
  function acaba() {   // al terminar el trago
    S.q--;
    if (S.k === 'cerveza') {
      if (!(MAREO.t > 0)) say('¡QUÉ FRESQUITA!<small>un minuto de mareo: mejor no conduzcas</small>', 'clean', 2.6);
      MAREO.bebe();
      if (!S.ojo) TERRAZA.ojo();
      S.ojo = true;
    } else VID.V.v = Math.min(100, VID.V.v + 8);
    if (S.q > 0) return;
    S.veces++;
    TERRAZA.K.wait = 2.5;
    quita();
  }

  // ---- la postura: la mano va al vaso, lo lleva a la boca y lo devuelve
  function brazo(h, t, u, p, queda) {
    psChair({ x: 0 }, h, t);
    J.aF.set(0.19, 0.79, 0.27);
    J.aB.set(-0.19, 0.79, 0.27);
    const co = (a, b) => ease(clamp((u - a) / (b - a), 0, 1)), va = co(0, 0.18) * (1 - co(0.84, 1)), sube = co(0.2, 0.42) * (1 - co(0.62, 0.82)), be = co(0.36, 0.46) * (1 - co(0.58, 0.66));
    if (p) {
      a1.copy(MESA).y += 0.07;
      a1.lerp(BOCA, sube);
      J.aF.lerp(a1, va);
      J.gF = lerp(0.3, 0.75, va);
      p.a.position.lerpVectors(MESA, a2.set(BOCA.x, BOCA.y - 0.06, BOCA.z + 0.03), sube);
      p.a.rotation.x = -0.95 * be;
      if (p.liq) p.liq.scale.y = Math.max(0.04, (queda - (u < 0.5 ? 0 : 1)) / 3);
      J.hd.z += 0.02 * sube;
    }
    psElb(J.eF, J.sF, J.aF, 1, 0.13, -0.1);
    psElb(J.eB, J.sB, J.aB, -1, 0.13, -0.1);
    J.gB = 0.3;
  }
  function pon(t) {
    const dt = clamp(t - wkLast, 0, 0.05), e = ease(WK.t / 0.6);
    wkLast = t;
    riderRoot.position.set(R.x, R.y + 0.03, R.z);
    if (e < 1) riderRoot.position.lerp(a2.set(...S.de), 1 - e);
    riderRoot.rotation.set(0, -R.h, 0);
    inner.position.y = -0.9;
    trick.rotation.set(0, 0, 0);
    body.rotation.y = Math.PI / 2;
    bodyLie(body, 0);
    riderRoot.updateMatrixWorld(true);
    if (HUMAN) brazo(HUMAN, t, S.t < DT ? S.t / DT : 1, mio, S.t < DT ? S.q : S.q + 1);
    if (S.llama > 0) {   // la mano en alto
      const u = Math.min(1, S.llama * 3, (1.8 - S.llama) * 4);
      J.aB.lerp(a1.set(-0.3 + 0.05 * Math.sin(t * 11), 1.55, 0.12), u);
      J.eB.lerp(a1.set(-0.36, 1.2, 0.03), u);
    }
    placeGear(dt);
    if (HUMAN) poseHuman(HUMAN, J);
  }
  function posa(V, st, t) {   // otro jugador, sentado (sala.js)
    const [, k, q, n] = st.ba, B = V.ba ||= { n, t0: -9, k: 0, p: null };
    if (B.k !== k) {
      if (B.p) B.p.g.removeFromParent();
      B.p = k ? monta(QUE[k], V.bodyG) : null;
      B.k = k;
    }
    if (B.n !== n) {
      B.n = n;
      B.t0 = t;
    }
    const u = (t - B.t0) / DT;
    brazo(V.h, t, u < 1 ? u : 1, B.p, u < 1 ? q : q + 1);
  }
  const net = () => S.on ? [S.i, Math.max(0, QUE.indexOf(S.k)), S.q, S.n] : null;

  function paso(dt) {
    WK.t += dt;
    WK.sp = 0;
    S.llama -= dt;
    Object.assign(R, { turn: 0, yr: 0, kiteIn: 0, surge: 0, foil: 0, v: 0 });
    RIDER.pos.set(R.x, 0, R.z);
    RIDER.vel.set(0, 0, 0);
    RIDER.edge = 0;
    RIDER.state = 'walk';
    if (S.t < DT && (S.t += dt) >= DT) acaba();
    const k = IN.kb, cx = IN.R.x + (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0), act = !!(IN.btn.jump || k.Space), sal = !!(IN.btn.exit || k.Enter), M = TERRAZA.cam();
    WK.cy += cx * 2.4 * dt;
    WK.cp = clamp(WK.cp - IN.R.y * 1.4 * dt, 0.02, 0.4);
    WK.camT = Math.abs(cx) + Math.abs(IN.R.y) > 0.05 ? 0 : WK.camT + dt;
    if (WK.camT > 1.5) {   // si no miras tú: hacia la camarera cuando está contigo, y si no, a tu mesa
      const c = M && M.inn.visible && Math.hypot(M.x - R.x, M.z - R.z) < 7 ? Math.atan2(M.z - R.z, M.x - R.x) : R.h + 0.7;
      WK.cy += angDiff(WK.cy, c) * clamp(dt * 1.4, 0, 1);
    }
    if (act && !WK.press) {
      if (S.k) trago();
      else if (S.llama <= 0) {
        S.llama = 1.8;
        TERRAZA.K.wait = 0;
      }
    }
    WK.press = act;
    const hit = sal && !WK.pe && WK.t > 0.5;
    WK.pe = sal;
    if (hit) levanta();
  }

  // ---- cada fotograma
  const bot = document.createElement('button');
  bot.id = 'bSil';
  bot.textContent = 'SENTARSE';
  bot.addEventListener('click', () => sienta(cerca()));
  $('hud').append(bot);
  let c = 0;
  function tick() {
    if (S.on && WK.ph !== 'mesa') deja();   // te has ido con el mapa
    if (S.on) {   // dos a la vez en la misma silla: se la queda uno
      const id = Object.keys(NET.peers).find(q => vivo(NET.peers[q]) && NET.peers[q].st.ba[0] === S.i && q < NET.id), l = id && A.findIndex((a, i) => i !== S.i && enPie(a) && !cogida(i));
      if (id && l >= 0) sienta(l);
      else if (id) levanta();
    }
    if (c++ % 8) return;
    const v = cerca() >= 0;
    if (v !== ok) bot.style.display = (ok = v) ? 'block' : 'none';
  }
  return { S, tick, sienta, levanta, cerca, sirve, espera, trago, posa, net, paso, pon };
})();
window.__SEN = SENTAR;
ACT.mesa = {   // su ficha (actividades.js)
  paso: SENTAR.paso, pon: SENTAR.pon, cam: 2.5, ojos: () => R.y + 1.2, mando: '', bajar: 'SALIR', musica: 'pie', sinMaterial: true,
  get accion() { return SENTAR.S.k ? 'BEBER' : 'LLAMAR'; },
  marcador() {
    $('spd').textContent = '';
    puntos();
    marca('EN EL BAR');
  },
};
