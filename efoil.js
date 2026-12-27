'use strict';
// =====================================================================================
//  EL ELECTROFOIL: una tabla con un ala debajo del agua y una hélice eléctrica. En la mano, el gatillo del gas.
//  Con gas coge velocidad, despega y navega volando; si lo sueltas, planea un rato y se posa. En la cara de una ola vuela sin gas.
//  Por dentro es el modo del pádel surf ('sup') con una tabla cuyo nombre empieza por «e_», como las de surf con «s_»: así se coge, se
//  deja en la arena, flota mientras buceas y la ven los demás sin mandar nada nuevo por la sala.
//  updateSup y poseSup (base.js) pasan el turno a EFOIL.paso y EFOIL.pose cuando llevas uno.
// =====================================================================================
const isFoilE = id => typeof id === 'string' && id.startsWith('e_'), foilE = () => GAME.mode === 'sup' && isFoilE(GEAR.sb);
const sinRemo = id => isSurf(id) || isFoilE(id);   // las tablas de este modo que van sin remo
const EFOIL = (() => {
  // [nombre, casco, cubierta, dibujo, ala]
  const TABLAS = {
    e_blanca: ['Blanca', '#c9d2dc', '#f3f4f2', '#8d939b', 0xe88a2a], e_azul: ['Azul', '#1d5fa8', '#dfe8f0', '#17406e', 0x2f8fe0],
    e_negra: ['Negra', '#1a1d21', '#3a3f45', '#c6f432', 0xc6f432], e_coral: ['Coral', '#e9573f', '#f7ead9', '#7b2b22', 0xf2c21a],
  }, IDS = Object.keys(TABLAS);
  const DESPEGA = 4.3, POSA = 3.3;   // m/s
  const L = 0.86, W = 0.34, GR = 0.075, PIE = -0.94;   // medio largo, medio ancho, grueso; PIE, a qué altura queda el ala
  const helices = new WeakMap();

  // ---- la tabla
  function cubierta([, , base, dib]) {
    return canvasTex(1024, 512, (c, w, h) => {
      c.fillStyle = base; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(20,28,36,.16)'; c.lineWidth = 2;   // la goma de cuadritos
      for (let i = 0; i < w; i += 14) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); }
      for (let i = 0; i < h; i += 14) { c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); }
      c.fillStyle = dib;
      for (const s of [0, 1]) {
        const y = v => s ? h - v : v;
        c.beginPath(); c.moveTo(w * 0.1, y(0)); c.lineTo(w * 0.3, y(0)); c.lineTo(w * 0.2, y(h * 0.3)); c.lineTo(w * 0.06, y(h * 0.36)); c.fill();
        c.beginPath(); c.moveTo(w * 0.84, y(h * 0.05)); c.lineTo(w * 0.97, y(h * 0.2)); c.lineTo(w * 0.93, y(h * 0.36)); c.lineTo(w * 0.8, y(h * 0.2)); c.fill();
      }
      c.strokeStyle = 'rgba(15,20,26,.75)'; c.lineWidth = 7; c.beginPath(); c.roundRect(w * 0.44, h * 0.22, w * 0.33, h * 0.56, 26); c.stroke();   // la tapa de la batería
      c.fillStyle = 'rgba(15,20,26,.8)'; c.beginPath(); c.roundRect(w * 0.735, h * 0.43, 20, h * 0.14, 8); c.fill();
      c.save(); c.translate(w * 0.33, h / 2); c.rotate(-Math.PI / 2); c.textAlign = 'center'; c.fillStyle = dib; c.font = 'italic 900 54px Arial'; c.fillText('LEVANTE', 0, 18); c.restore();
    });
  }
  function haz(id) {
    const D = TABLAS[id] || TABLAS.e_blanca, sh = new T.Shape(), g = new T.Group();
    sh.moveTo(-L, -W * 0.52); sh.lineTo(-L + 0.1, -W * 0.8); sh.bezierCurveTo(-L * 0.4, -W * 1.02, L * 0.35, -W * 1.08, L * 0.78, -W * 0.72);
    sh.quadraticCurveTo(L, -W * 0.5, L, 0); sh.quadraticCurveTo(L, W * 0.5, L * 0.78, W * 0.72);
    sh.bezierCurveTo(L * 0.35, W * 1.08, -L * 0.4, W * 1.02, -L + 0.1, W * 0.8); sh.lineTo(-L, W * 0.52); sh.closePath();
    const sube = geo => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.07 * Math.max(0, p.getX(i) / L) ** 3); };
    const casco = new T.ExtrudeGeometry(sh, { depth: GR, bevelEnabled: true, bevelThickness: 0.026, bevelSize: 0.035, bevelOffset: -0.02, bevelSegments: 4, curveSegments: 16 });
    casco.rotateX(-Math.PI / 2); casco.translate(0, -GR + 0.005, 0); sube(casco); casco.computeVertexNormals();
    const m = new T.Mesh(casco, MAT(new T.Color(D[1]).getHex(), 0.3, 0.05)); m.castShadow = m.receiveShadow = true; g.add(m);
    const cub = new T.ShapeGeometry(sh, 16), uv = cub.attributes.uv, q = cub.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, q.getX(i) / (2 * L) + 0.5, q.getY(i) / (2 * W * 1.08) + 0.5);
    cub.rotateX(-Math.PI / 2); cub.scale(0.965, 1, 0.94); cub.translate(0, 0.034, 0); sube(cub);
    const t = new T.Mesh(cub, MAT(0xffffff, 0.85, 0, { map: cubierta(D) })); t.receiveShadow = true; g.add(t);

    // el mástil, la cápsula del motor con su aro, el fuselaje y las dos alas
    const NE = 0x24272b, GS = 0x7d848c, bola = new T.SphereGeometry(1, 22, 10), xm = -0.3, ALA = [];
    for (const s of [-1, 1]) {   // las alas, con las puntas hacia abajo la de delante y hacia arriba la de atrás
      ALA.push([bola, NE, [xm + 0.36, PIE - 0.015, s * 0.23], [s * 0.1, s * -0.16, 0], [0.1, 0.013, 0.27]], [bola, D[4], [xm + 0.41, PIE - 0.012, s * 0.22], [s * 0.1, s * -0.16, 0], [0.045, 0.0135, 0.25]]);
      ALA.push([bola, NE, [xm - 0.46, PIE + 0.025, s * 0.11], [-s * 0.22, 0, 0], [0.055, 0.009, 0.14]]);
    }
    const eje = [0, 0, Math.PI / 2], pie = new T.Mesh(mergeParts([
      [bola, NE, [xm, (PIE - GR) / 2, 0], [0, 0, 0], [0.065, (GR - PIE) / 1.75, 0.014]],
      [new T.BoxGeometry(0.2, 0.03, 0.1), GS, [xm, -GR - 0.03, 0]],
      [new T.CapsuleGeometry(0.03, 0.72, 4, 12), NE, [xm - 0.06, PIE, 0], eje],
      [new T.CapsuleGeometry(0.045, 0.2, 5, 14), GS, [xm - 0.1, PIE + 0.2, 0], eje],
      [new T.CylinderGeometry(0.1, 0.092, 0.09, 26, 1, true), NE, [xm - 0.27, PIE + 0.2, 0], eje],
      [new T.TorusGeometry(0.1, 0.009, 8, 26), GS, [xm - 0.315, PIE + 0.2, 0], [0, Math.PI / 2, 0]],
      ...ALA,
    ]), MAT(0xffffff, 0.35, 0.3, { vertexColors: true, side: T.DoubleSide }));
    pie.castShadow = true; g.add(pie);
    const he = new T.Mesh(mergeParts([0, 1, 2].map(k => { const a = k * TAU / 3; return [bola, 0x15171a, [0, Math.cos(a) * 0.05, Math.sin(a) * 0.05], [a, 0.5, 0], [0.007, 0.046, 0.018]]; })), pie.material);
    he.position.set(xm - 0.27, PIE + 0.2, 0); g.add(he); helices.set(g, he);
    for (const s of [-1, 1]) box(0.2, 0.02, 0.03, MAT(0xc9cdd2, 0.5), 0.1, 0.0, s * (W + 0.015), g);   // las asas
    return g;
  }

  // ---- el gatillo, en la mano de atrás
  const mando = new T.Mesh(mergeParts([[new T.CapsuleGeometry(0.017, 0.08, 4, 10), 0x16181b, [0, 0, 0]], [new T.BoxGeometry(0.034, 0.03, 0.05), 0x2a2e33, [0, 0.05, 0.01]], [new T.BoxGeometry(0.012, 0.03, 0.016), 0xe2582a, [0, 0.022, 0.026]]]),
    MAT(0xffffff, 0.5, 0.1, { vertexColors: true }));
  mando.visible = false;
  function enMano() {   // después de la postura (postura.js)
    const si = foilE() && R.state === 'ride';
    if (si && !mando.parent) body.add(mando);
    mando.visible = si; suena(si);
    if (si) mando.position.copy(J.aB).add(mano);
  }
  const mano = V3(0, 0, 0.03);
  function guarda() {   // en cada fotograma: si ya no lo llevas, ni gatillo ni zumbido
    if (mando.visible && !(foilE() && R.state === 'ride')) { mando.visible = false; suena(false); }
  }
  let zum = null;
  function suena(si) {   // un zumbido eléctrico flojito, solo con gas: al soltarlo, silencio
    const c = SFX.ctx; if (!c || !zum && !si) return;
    if (!zum) {
      const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'triangle'; f.type = 'lowpass'; f.frequency.value = 1500; g.gain.value = 0;
      o.connect(f).connect(g).connect(SFX.master); o.start(); zum = { o, g };
    }
    const k = si && S.gas > 0.08 ? S.gas : 0;
    zum.g.gain.setTargetAtTime(0.022 * k, c.currentTime, 0.12); zum.o.frequency.setTargetAtTime(330 + 260 * k + 14 * R.v, c.currentTime, 0.2);
  }

  // ---- navegar
  const S = { gas: 0, lean: 0, pit: 0, ola: 0, planea: 0, dicho: false };
  // el tubo corre a lo largo de la playa: si vas recto a la arena te adelanta y dejas de verlo. Sin tocar nada, la ola te lleva a su lado,
  // en la pared limpia; girando te alejas de él o dejas que te alcance
  const JUNTO = 7;   // metros por delante de donde rompe
  function conElTubo(dt, w, ix, H) {
    const P = SPOT, e = waveAl(R.x, R.z) - w.pp, va = Math.atan2(P.dz + 0.9 * P.lz * P.sd, P.dx + 0.9 * P.lx * P.sd), k = R.surf;
    if (Math.abs(ix) < 0.12) R.h += clamp(angDiff(R.h, va) * 1.6, -1.1, 1.1) * k * dt;
    const lado = (H.x * P.lx + H.z * P.lz) * P.sd, quiere = JUNTO + 22 * (lado - 0.67);
    const v = (SURF_VP + clamp((quiere - e) * 0.7, -4, 5) - lado * R.v) * k * P.sd * dt;
    R.x += P.lx * v; R.z += P.lz * v;
  }
  const gasDe = iy => Math.max(iy > 0.15 ? iy : 0, IN.btn.jump || IN.kb.Space || IN.kb.ShiftLeft || IN.kb.KeyT ? 1 : 0);
  function paso(dt, surf, H) {
    const led = !!(R.toShore || R.leave > 0);
    let [ix, iy] = GAME.running ? supIn() : [0, 0.6], gas = gasDe(iy);
    if (led) { R.leave = Math.max(0, (R.leave || 0) - dt); ix = clamp(angDiff(R.h, R.toShore ? R.toShore.a : WK.leaveH) * 2, -1, 1); gas = 0.55; iy = 0; }
    R.noW = Math.max(0, (R.noW || 0) - dt); R.sw = null; R.padK = 0; R.charge = 0; R.y = surf;
    if (R.wipe > 0) { R.wipe = Math.max(0, R.wipe - dt); R.v = R.yr = R.surf = 0; return; }
    S.gas = lerp(S.gas, gas, clamp(dt * 5, 0, 1)); R.power = clamp(S.gas, 0.05, 1);

    // la ola: en su cara el ala vuela sola. Si te vas hacia el mar o subes por detrás, se queda atrás
    const wu = waveUnder(R.x, R.z), cara = waveTo(H);
    const cabe = !!wu && !led && !(R.noW > 0) && R.v > 1 && cara > ((R.surf || 0) > 0.5 ? -0.35 : -0.05) && wu.a > -0.7 && wu.a < 1.9;
    R.surf = lerp(R.surf || 0, cabe ? 1 : 0, clamp(dt * (cabe ? 1.6 : 2.5), 0, 1));
    const ola = R.surf > 0.02 && wu;
    if (ola) { waveRide({ dt, w: wu.w }, 0.8); if (!led) conElTubo(dt, wu.w, ix, H); }
    if (R.surf > 0.5) {
      if (!R.surfOn) { R.surfOn = true; R.waveT = 0; say('¡EN LA OLA!<small>suelta el gas: te lleva ella</small>', 'clean', 1.8); }
      R.waveT += dt;
    } else if (R.surf < 0.2 && R.surfOn) {
      R.surfOn = false; const pts = Math.round(R.waveT * 120);
      if (R.waveT > 1 && GAME.running) { R.score += pts; say('OLA EN ELECTROFOIL<small>' + R.waveT.toFixed(1) + ' S · +' + pts + '</small>', 'clean', 1.6); }
    }

    // el empuje y lo que frena: en el agua arrastra toda la tabla; volando, casi nada
    const f = R.foil || 0;
    let a = 3.5 * S.gas - lerp(0.1, 0.027, f) * R.v * R.v - (R.v > 0.05 ? lerp(0.25, 0.12, f) : 0);
    if (iy < -0.2 && !led) a += R.v > 0.3 ? 2.4 * iy : 0;
    if (ola) a += R.surf * clamp((6.8 - R.v) * 1.6, 0, 4.5);
    R.v = Math.max(0, R.v + a * dt);

    // despegar y posarse
    const antes = R.foilOn;
    R.foilOn = R.v > (antes ? POSA : DESPEGA) || R.surf > 0.35 && R.v > 2.5;
    if (R.foilOn && !antes) { sfxBurst(0.35, 1500, 500, 0.12); if (!S.dicho && GAME.running) { S.dicho = true; say('¡VUELAS!<small>más gas, más rápido · suéltalo y planea</small>', 'clean', 2); } }
    if (!R.foilOn && antes) sfxSplash(0.22);
    R.foil = clamp(f + (R.foilOn ? 0.95 : -1.2) * dt, 0, 1);
    const altura = R.foil * R.foil * (3 - 2 * R.foil), sube = R.foilOn && R.foil < 1 ? 1 : !R.foilOn && R.foil > 0 ? -0.7 : 0;
    S.pit = lerp(S.pit, 0.13 * sube + 0.05 * (S.gas - gas) + 0.05 * (1 - altura) * clamp(R.v / 4, 0, 1) + (iy < -0.2 ? 0.05 : 0), clamp(dt * 3.5, 0, 1));

    // girar: volando se tumba, y cuanto más corre, más abierta es la curva
    const gira = ix * (R.foil > 0.5 ? clamp(7.5 / Math.max(R.v, 4), 0.72, 1.5) : 0.95) * clamp(0.25 + R.v / 2.5, 0, 1);
    R.yr += (gira - R.yr) * clamp(dt * 3.4, 0, 1); R.h += R.yr * dt; R.turn = R.yr;
    S.lean = lerp(S.lean, clamp(Math.atan(R.v * R.yr / 9.8) * lerp(0.35, 1, altura), -0.62, 0.62), clamp(dt * 6, 0, 1));

    const wz = R.surf > 0.5 ? 0.8 * waveTo(H) : 0;   // en la ola, el avance hacia la playa ya lo pone ella
    R.x += (H.x - wz * SPOT.dx) * R.v * dt; R.z += (H.z - wz * SPOT.dz) * R.v * dt;
    if (R.v < 1.5) { R.x += WIND.D.x * WIND.ms * 0.012 * dt; R.z += WIND.D.z * WIND.ms * 0.012 * dt; }
    espuma(dt, surf, H);
    const he = helices.get(supBoard); if (he) he.rotation.x += (S.gas * 42 + R.v * 1.2) * dt;
  }
  function espuma(dt, y, H) {   // en el agua, la proa; volando, solo la raya del mástil
    const f = R.foil || 0, n = dt * (f > 0.6 ? 9 : 10 + 16 * R.v) * clamp(R.v / 3, 0, 1);
    if (Math.random() > n) return;
    const s = Math.random() < 0.5 ? 1 : -1, d = f > 0.6 ? -0.4 : 0.35, l = f > 0.6 ? 0.03 : 0.3, k = f > 0.6 ? 0.35 : 1;
    emit(R.x + H.x * d - H.z * s * l, y + 0.03, R.z + H.z * d + H.x * s * l, -H.z * s * 1.1 * k, (0.5 + Math.random()) * k, H.x * s * 1.1 * k, 0.25, 0.6 * k + 0.2);
  }
  const inclina = o => o.rotation.set(S.lean + (R.wipe > 0 ? 2.4 * R.wipe : 0), 0, S.pit, 'YXZ');   // la tabla (postura.js)

  // ---- la postura: de lado, como en el surf; más agachado al despegar y al tumbarse. La mano de atrás lleva el gatillo
  function pose(t) {
    const s = R.surf, sw = R.sw, yr = R.yr, f = R.foil || 0;
    R.surf = 1; R.sw = null; R.yr = clamp(yr || 0, -1, 1);
    poseSurf(t);
    R.surf = s; R.sw = sw; R.yr = yr;
    const tn = clamp(yr || 0, -1.2, 1.2), b = 0.015 * Math.sin(t * 1.9), baja = 0.05 * Math.abs(tn) + 0.03 * f, y = J.sB.y;
    for (const q of [J.ch, J.sF, J.sB, J.hd]) { q.y -= baja; q.x += 0.05; q.z += 0.05; }
    J.aB.set(-0.3 - 0.06 * tn, y - 0.42 + b, 0.3); J.aF.set(0.6, y - 0.2 - 0.12 * tn + b, 0.3 - 0.1 * tn);
    for (const [A, E, Sh, k] of [[J.aF, J.eF, J.sF, 0.05], [J.aB, J.eB, J.sB, 0.11]]) { E.lerpVectors(Sh, A, 0.5); E.y -= k; E.z -= 0.05; }
    J.gB = 1; J.gF = 0.25;
  }
  const letrero = () => R.surf > 0.5 ? 'SURFEANDO' : R.foilOn ? S.gas > 0.1 ? 'VOLANDO' : 'PLANEANDO' : 'ELECTROFOIL';
  return { TABLAS, IDS, S, haz, paso, pose, enMano, guarda, inclina, letrero, mando };
})();
