'use strict';
// =====================================================================================
//  LOS MANDOS de kite y wing: la barra lleva la cometa (o el ala), el círculo lleva la tabla y el dedo en el centro mueve la cámara
// =====================================================================================
//  - Barra: a los lados mueve la cometa por la ventana de viento; al soltarla se queda donde está. Tirar da potencia, como siempre.
//  - Círculo: se señala en la pantalla hacia dónde ir. Al soltarlo, la tabla mantiene el rumbo. En rojo, los rumbos contra el viento.
//  - Cometa y tabla tienen que ir de acuerdo: para cada rumbo hay una zona de la ventana (la verde) donde tira. Fuera de ella se va frenando.
//  - Cruzar la cometa a la vez que se cambia la tabla de lado es un cambio perfecto: no se pierde la velocidad.
//  - Saltando, manda la cometa: si se cruza en el aire o justo al caer, la tabla sale hacia el lado al que apunta (circulo.js y sale).
//  - Cámara: gira lo que se mueve el dedo y vuelve sola a su sitio.
//  fisica.js, postura.js, controles.js y camara.js preguntan aquí. Con RUMBO.on = false vuelven los mandos de antes, donde al cruzar
//  la cometa giraba la tabla sola: de momento solo lo usa la copia de prueba, para comparar.
const RUMBO = (() => {
  const HP = Math.PI / 2, RADIO = 0.9, TOPE = 1.36, IDEAL = 0.87, VERDE = 0.42, CONTRA = 35, JUNTOS = 1.1;
  const S = { on: true, th: 0, meta: null, yaw: 0, pit: 0, quieto: 9, perfectos: 0 };
  const G = { x: null, z: 0, lado: 0, ladoK: 0, tb: -9, tk: -9, v0: 0, mal: 0, proa: 0, avT: -99, avP: -99, ptsT: -99, listo: false, bx: 0, dicho: false };
  const navega = () => S.on && GAME.running && R.state !== 'walk' && (GAME.mode === 'kite' || GAME.mode === 'wing');
  const guiado = () => !!(R.toShore || R.leave > 0);   // a la playa o saliendo de ella: va solo
  const manda = () => navega() && R.state === 'ride' && !guiado();
  const surfea = () => (R.surf || 0) > 0.5;
  // cuánto va la tabla hacia la derecha de la ventana (con el viento a la espalda), de -1 a 1
  const cruza = () => Math.cos(R.h) * WIND.E0.x + Math.sin(R.h) * WIND.E0.z;
  // el ángulo de la cometa: 0 arriba del todo, positivo a la derecha. En wing es el del ala, que va en las manos
  const angulo = () => GAME.mode === 'kite' ? Math.atan2(KITE.kx, KITE.el / HP) : S.th;
  const ideal = () => IDEAL * clamp(cruza() / 0.45, -1, 1);
  const acuerdo = () => 1 - smooth(VERDE, 1.25, Math.abs(angulo() - ideal()));

  // hacia dónde mira la cámara: el «arriba» del círculo
  const frente = () => (CAM.mode === 0 ? Math.atan2(WIND.D.z, WIND.D.x) : CAM.mode < 4 ? CAM.h : Math.atan2(CAM.look.z - CAM.pos.z, CAM.look.x - CAM.pos.x))
    + (CAM.mode < 4 ? S.yaw : 0);
  function palanca() {
    if (!TRUCO.suelto()) return null;   // el dedo viene de girar en el aire
    const k = IN.kb, x = IN.R.x + (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0), y = IN.R.y + (k.ArrowUp ? 1 : 0) - (k.ArrowDown ? 1 : 0);
    return Math.hypot(x, y) > 0.3 ? Math.atan2(x, y) : null;
  }
  const sujeta = () => navega() && !surfea() && palanca() !== null;

  // un rumbo que no quede contra el viento: es el que se mantiene al soltar el círculo
  function posible(h) {
    const w = Math.atan2(WIND.F.z, WIND.F.x), d = angDiff(w, h), m = (CONTRA + 6) * DEG;
    return Math.abs(d) < m ? w + (Math.sign(d) || 1) * m : h;
  }
  // el giro de la tabla, de -1 a 1
  function guia() {
    const p = palanca();
    if (surfea()) { S.meta = null; return 0; }
    if (p !== null) { S.meta = frente() + p; G.sigue = true; } else if (S.meta === null || G.sigue) { S.meta = posible(S.meta ?? R.h); G.sigue = false; }
    let e = angDiff(R.h, S.meta);
    // media vuelta: por el lado de sotavento, que por el del viento se queda parado
    if (Math.abs(e) > 2.2) { const popa = Math.sign(angDiff(R.h, Math.atan2(WIND.D.z, WIND.D.x))) || 1; if (Math.sign(e) !== popa) e = popa * 3; }
    S.err = Math.abs(e);
    return clamp(e * 2, -1, 1);
  }
  const giro = () => S.err > 0.6 ? 1.6 : 1;

  // ---- después de un salto: se sale navegando hacia el lado al que apunta la cometa, sin quedarse parado
  const haciaLado = l => Math.atan2(WIND.F.z, WIND.F.x) + (sideOfS(1) === l ? 1 : -1) * 105 * DEG;
  function sale(l) {
    Object.assign(G, { listo: true, solo: false, sigue: false, lado: l, ladoK: l, falta: false, x: R.x, z: R.z, bx: 0, cruce: 2.2, mal: 0 });
    S.th = l * IDEAL; S.meta = haciaLado(l); G.v0 = R.v = Math.max(R.v, 5);
  }
  function cae(A) {
    G.tras = 2.5; if (!navega() || !A.lado || A.lado === A.lado0 || A.lp) return false;
    R.v = Math.max(R.v, A.v0 * 0.85); sale(A.lado); return true;
  }
  // y si la cruza justo al caer, la tabla también se va detrás, mientras no se señale otra cosa en el círculo
  function detras(dt) {
    G.cruce = Math.max(0, (G.cruce || 0) - dt); if (!(G.tras > 0)) return;
    G.tras -= dt; const a = angulo(), l = Math.sign(a);
    if (GAME.mode !== 'kite' || surfea() || palanca() !== null) { G.tras = 0; return; }
    if (!G.solo && Math.abs(a) > 0.2 && l !== Math.sign(cruza()) && !(G.cruce > 0)) { const th = S.th; sale(l); S.th = th; }
  }

  // por cuánto se multiplica la velocidad que da el viento
  function tira() {
    const q = Math.max(acuerdo(), G.cruce > 0 ? 0.9 : 0);
    return GAME.mode === 'kite' ? lerp(0.3, 0.95, q) + 0.35 * q * KITE.vk / 1.5 : lerp(0.4, 1.04, q);
  }

  // dónde se quiere la cometa. La barra empuja ese punto; al soltarla, se para
  function barra(dt, x) {
    if (!manda()) return;
    if (G.x !== null && Math.hypot(R.x - G.x, R.z - G.z) > 30) { G.listo = false; S.meta = null; }   // ha viajado a otro sitio
    G.x = R.x; G.z = R.z;
    // después de un salto, una caída o al empezar, la cometa va sola a su sitio: así no hay que buscarla cada vez
    if (!G.listo) { G.listo = true; S.th = ideal(); G.lado = Math.sign(cruza()); G.ladoK = Math.sign(S.th); G.v0 = R.v; G.bx = 0; G.solo = true; return; }
    if (x) {
      if (GAME.mode === 'wing') S.th += x * 2.8 * dt;
      else { const a = angulo(); if (G.solo) S.th = a; S.th = clamp(S.th + x * 2.4 * dt, a - 0.6, a + 0.6); }
      G.solo = false;
    } else if (G.bx && GAME.mode === 'kite') S.th = angulo() + 0.12 * Math.sign(G.bx);
    S.th = clamp(S.th, -TOPE, TOPE); G.bx = x; detras(dt);
    cambio(dt);
  }
  // cambio de lado: a la vez, perfecto; si la cometa se queda atrás, se avisa
  function cambio(dt) {
    const a = cruza(), t = GAME.t, k = angulo(), s = Math.abs(a) > 0.2 ? Math.sign(a) : G.lado, q = Math.abs(k) > 0.12 ? Math.sign(k) : G.ladoK;
    G.v0 = Math.max(R.v, G.v0 - 0.7 * dt);
    if (s !== G.lado) { G.lado = s; G.tb = t; G.falta = true; }
    if (q !== G.ladoK) { G.ladoK = q; G.tk = t; }
    if (G.falta && s === q) {
      G.falta = false;
      if (Math.abs(G.tb - G.tk) < JUNTOS && G.v0 > 4 && !surfea()) {
        const pts = t - G.ptsT > 5 ? 60 : 0; G.ptsT = t; S.perfectos++;
        R.v = Math.max(R.v, G.v0 * 0.92); R.surge = 1; R.score += pts;
        say('CAMBIO PERFECTO' + (pts ? '<small>+' + pts + '</small>' : ''), 'clean', 1.4);
      }
    }
    G.mal = !surfea() && s !== q && Math.abs(a) > 0.4 && acuerdo() < 0.2 ? G.mal + dt : 0; G.proa = R.twa < 32 && R.v < 2 ? G.proa + dt : 0;
    if (G.mal > 1.3 && t - G.avT > 9) { G.avT = t; say(GAME.mode === 'kite' ? 'CRUZA LA COMETA' : 'CRUZA EL ALA', 'info', 1.6); }
    if (G.proa > 0.8 && t - G.avP > 9) { G.avP = t; say('CONTRA EL VIENTO NO AVANZAS<small>sal de la zona roja del círculo</small>', 'info', 2); }
  }
  // para updateKite: la velocidad que lleva a la cometa a su punto. Al acercarse frena, y ahí se queda
  function cometa(vT) {
    if (!manda() || !G.listo || R.charge > 0.05) return null;
    const x = Math.sin(S.th) * RADIO, y = Math.cos(S.th) * RADIO, dx = x - KITE.kx, dy = (y - KITE.el / HP) / 0.8;
    const d = Math.hypot(dx, dy) || 1, k = Math.min(4, 1.25 * vT / d); return { x: dx * k, y: dy * k };
  }
  // cuánto se ha ido el ala hacia proa (+) o hacia popa (-) de su sitio: para dibujarla
  const alaFuera = () => manda() ? clamp((S.th - ideal()) * (Math.sign(cruza()) || 1), -1.5, 1.5) : 0;

  // ---- dónde cae cada dedo: la barra, el círculo o la cámara
  function zona(x, y) {
    const b = $('stL').getBoundingClientRect(), c = $('stR').getBoundingClientRect();
    if (Math.hypot(x - c.left - c.width / 2, y - c.top - c.height / 2) < c.width * 0.72) return 'R';
    return x < b.right + 24 && y > b.top - 34 ? 'L' : 'M';
  }
  function mira(dx, dy) { S.yaw = angDiff(0, S.yaw + dx * 0.0062); S.pit = clamp(S.pit - dy * 0.004, -0.3, 0.95); S.quieto = 0; }

  // la cámara: gira alrededor del jugador lo que haya pedido el dedo
  const v = V3();
  function encuadra(off) {
    if (!S.yaw && !S.pit) return off;
    const c = Math.cos(S.yaw), s = Math.sin(S.yaw), x = off.x * c - off.z * s, z = off.x * s + off.z * c;
    return v.set(x, off.y, z);
  }
  function sube(pos, rp) {   // arriba y abajo, sin cambiar la distancia
    if (!S.pit) return;
    const x = pos.x - rp.x, y = pos.y - rp.y, z = pos.z - rp.z, h = Math.hypot(x, z) || 1, d = Math.hypot(h, y), a = clamp(Math.atan2(y, h) + S.pit, 0.03, 1.4);
    const k = d * Math.cos(a) / h; pos.set(rp.x + x * k, rp.y + d * Math.sin(a), rp.z + z * k);
  }
  function vuelve(dt) {
    if (!navega() || surfea()) { S.yaw = S.pit = 0; return; }
    S.quieto += IN.M.on ? 0 : dt;
    if (S.quieto < 2.5 || sujeta()) return;   // con el círculo cogido no se mueve: cambiaría el rumbo sin querer
    const k = 1 - Math.exp(-dt * 1.6); S.yaw -= S.yaw * k; S.pit -= S.pit * k;
    if (Math.abs(S.yaw) + Math.abs(S.pit) < 0.002) S.yaw = S.pit = 0;
  }

  // ---- lo que se ve: el viento en el círculo, la ventana encima de la barra y las rayas en el agua
  let D = null;
  const arco = (r, a) => (r * Math.sin(a)).toFixed(1) + ',' + (-r * Math.cos(a)).toFixed(1);
  const cuna = (r, a) => `M0,0 L${arco(r, -a)} A${r},${r} 0 0 1 ${arco(r, a)} Z`;
  const banda = (r, a, b) => `M${arco(r, a * DEG)} A${r},${r} 0 0 1 ${arco(r, b * DEG)}`;   // en azul, los dos rumbos donde más se corre
  function monta() {
    $('stR').insertAdjacentHTML('beforeend', `<svg class="ruS" viewBox="-70 -70 140 140" aria-hidden="true"><circle r="66" class="rim"/>
      <g id="ruV"><path class="no" d="${cuna(65, CONTRA * DEG)}"/>
        <path class="mx" d="${banda(62, 110, 148)}"/><path class="mx" d="${banda(62, 212, 250)}"/><path class="fl" d="M0,-60 V-38 M-7,-46 L0,-37 L7,-46"/></g>
      <g id="ruH"><path class="ru" d="M0,-24 V-52"/><path class="pu" d="M-7,-50 L0,-63 L7,-50 Z"/></g></svg>`);
    const e = document.createElement('div'); e.id = 'ventana'; e.hidden = true;
    e.innerHTML = `<svg viewBox="-76 -72 152 78" aria-hidden="true"><path class="rim" d="M-70,0 A70,70 0 0 1 70,0 Z"/>
      <path id="veZ" class="si" d="${cuna(68, VERDE)}"/>
      <path id="veL" class="li" d=""/><circle id="veK" r="8"/></svg>`;
    $('hud').appendChild(e); D = { e, V: $('ruV'), H: $('ruH'), Z: $('veZ'), L: $('veL'), K: $('veK'), n: {} };
  }
  // solo se escribe en la página lo que ha cambiado
  const pon = (k, el, at, val) => { if (D.n[k] !== val) { D.n[k] = val; el.setAttribute(at, val); } };
  const gr = a => Math.round(a / DEG);
  function tick(dt) {
    if (!D) monta();
    const nav = navega(), ru = nav && !surfea(); vuelve(dt); rayas(dt, nav);
    if (!manda()) { G.listo = false; if (R.state !== 'air') S.meta = null; }   // en el aire se guarda el rumbo que se había pedido
    if (D.n.ru !== ru) { D.n.ru = ru; $('hud').classList.toggle('ru', ru); }
    if (D.n.ve !== nav) { D.n.ve = nav; D.e.hidden = !nav; }
    if (!nav) return;
    if (!G.dicho && manda()) {
      G.dicho = true; say('BARRA: ' + (GAME.mode === 'kite' ? 'LA COMETA' : 'EL ALA') +
        '<small>círculo: la tabla · centro de la pantalla: la cámara</small>', 'info', 4);
    }
    const f = frente(); pon('v', D.V, 'transform', `rotate(${gr(angDiff(f, Math.atan2(WIND.F.z, WIND.F.x)))})`);
    pon('h', D.H, 'transform', `rotate(${gr(angDiff(f, R.h))})`);
    const kite = GAME.mode === 'kite', a = angulo(), r = kite ? Math.min(1, Math.hypot(KITE.kx, KITE.el / HP)) * 62 : 50, p = arco(r, a), q = acuerdo();
    pon('z', D.Z, 'transform', `rotate(${gr(ideal())})`); pon('l', D.L, 'd', 'M0,0 L' + p); pon('k', D.K, 'transform', `translate(${p})`);
    pon('c', D.K, 'class', q > 0.7 ? 'bien' : q > 0.2 ? 'medio' : 'mal');
  }

  // hilos de espuma que corren por el agua con el viento: finos, ondulados y afilados en las puntas
  const N = 44, SG = 8, VT = (SG + 1) * 2; let W = null;
  function rayas(dt, ve) {
    if (!W) {
      if (!ve) return;
      const g = new T.BufferGeometry(), ix = []; 
      for (let i = 0; i < N; i++) for (let k = 0; k < SG; k++) { const q = i * VT + k * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * VT * 3), 3));
      g.setAttribute('color', new T.BufferAttribute(new Float32Array(N * VT * 4), 4)); g.setIndex(ix);
      const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true,
        depthWrite: false, side: T.DoubleSide, fog: false }));
      m.frustumCulled = false; m.renderOrder = 3; scene.add(m); W = { m, L: Array.from({ length: N }, () => ({ t: 9, d: 1, x: 0, z: 0, l: 4 })) };
    }
    W.m.visible = ve; if (!ve) return;
    const P = W.m.geometry.attributes.position, C = W.m.geometry.attributes.color, d = WIND.D, v = WIND.ms * 0.75;
    W.L.forEach((o, i) => {
      o.t += dt;
      if (o.t > o.d || Math.hypot(o.x - R.x, o.z - R.z) > 60) {   // nace cerca del jugador, un poco por delante de donde va
        const a = Math.random() * TAU, r = 4 + Math.random() * 28; o.t = 0; o.d = 1.6 + Math.random() * 1.8; o.l = 3 + Math.random() * 4;
        o.x = R.x + Math.cos(a) * r + Math.cos(R.h) * R.v; o.z = R.z + Math.sin(a) * r + Math.sin(R.h) * R.v;
      }
      o.x += d.x * v * dt; o.z += d.z * v * dt;
      const al = groundH(o.x, o.z) > -0.3 ? 0 : 0.6 * Math.sin(Math.PI * clamp(o.t / o.d, 0, 1));
      for (let j = 0; j < VT; j++) {
        const s = (j >> 1) / SG, e = Math.sin(Math.PI * Math.pow(s, 0.7)), u = s * o.l, w = (j % 2 ? 0.055 : -0.055) * e + 0.22 * Math.sin(i * 2.1 + s * 4.6 + o.t * 1.4) * (0.3 + s);
        const x = o.x - d.x * u - d.z * w, z = o.z - d.z * u + d.x * w;
        P.setXYZ(i * VT + j, x, surfaceH(x, z, GAME.t) + 0.08, z); C.setXYZW(i * VT + j, 1, 1, 1, al * e);
      }
    });
    P.needsUpdate = C.needsUpdate = true;
  }
  const cambiaModo = () => { S.meta = null; S.yaw = S.pit = 0; G.listo = false; R.gybe = 0; R.gyT = 0; };
  return Object.assign(S, { haciaLado, cae, navega, manda, sujeta, guia, giro, tira, barra, cometa, alaFuera, zona, mira,
    encuadra, sube, tick, cambiaModo, acuerdo, angulo, ideal, frente });
})();
