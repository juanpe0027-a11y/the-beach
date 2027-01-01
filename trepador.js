'use strict';
// =====================================================================================
//  TREPAR POR LAS ROCAS: los dos todoterrenos (trepador-modelo.js) y cómo van por el campo de piedras (rocas.js).
//  Dentro del campo llevan la REDUCTORA: van a paso de persona, con mucha fuerza, y sin gas se quedan clavados en la cuesta. Cada rueda se apoya en la
//  piedra que pisa, los ejes se cruzan y la carrocería va detrás. Si una rueda no puede con la piedra, o el coche fuera a volcar, no pasa: lo dice.
//  El WINCH (cabrestante) lanza el cable a la argolla o a la roca que haya delante: mantenido el botón, te sube por donde las ruedas no pueden.
//  Fuera corren como cualquier coche. Los pasos se cuentan solos al cruzar sus puertas.  c.K.roca marca estos coches en jeep.js.
// =====================================================================================
const TREPA = (() => {
  const { AX, TK, RAD } = TREPAMOD, DES = [-0.92, -0.72, -0.45, -0.2, 0, 0.2, 0.45, 0.72, 0.92];
  const K = { n: 'TODOTERRENO', art: 'EL', roca: true, l: 2.3, w: 0.97, ax: AX, tk: TK, r: RAD, seat: [-0.02, 0.68, -0.4], door: [0.15, 1.5], vm: [17, 5, 12], ac: 4.4, eng: 'rally' };
  const REDU = 1.7, VUELCA = 0.66, TREPAX = 0.86, ALTO = 0.5;   // m/s con la reductora, lo que aguanta tumbado y de morro, y la piedra que puede una rueda
  // lo que pisa una rueda redonda en ese punto: la altura de su parte de abajo, sin meterse en ninguna piedra
  function pisa(x, z, g) {
    const e = g.matrixWorld.elements, l = Math.hypot(e[0], e[2]) || 1, c = e[0] / l, s = e[2] / l;
    return rueda(x, z, c, s);
  }
  function rueda(x, z, c, s) {
    let m = -99;
    for (const k of DES) for (const q of [-0.07, 0.07]) {
      const h = groundH(x + c * k * RAD - s * q, z + s * k * RAD + c * q) + (Math.sqrt(1 - k * k) - 1) * RAD;
      if (h > m) m = h;
    }
    return m;
  }
  const RU = [[AX, -TK], [AX, TK], [-AX, -TK], [-AX, TK]], BAJO = [[0.55, 0], [0, 0.35], [0, -0.35], [-0.55, 0], [2.15, 0.35], [2.15, -0.35], [-2.1, 0]];
  function apoyo(x, z, h) {   // en qué postura quedaría ahí: las cuatro ruedas, cabeceo y balanceo
    const c = Math.cos(h), s = Math.sin(h), w = RU.map(([a, b]) => rueda(x + c * a - s * b, z + s * a + c * b, c, s));
    return { w, p: (w[0] + w[1] - w[2] - w[3]) / (4 * AX), r: ((w[1] - w[0]) + (w[3] - w[2])) / (4 * TK), y: (w[0] + w[1] + w[2] + w[3]) / 4 };
  }
  const A = V3(), B = V3(), C = V3();
  function posa(c, dt) {
    const en = ROCAS.cerca(c.x, c.z), co = Math.cos(c.h), si = Math.sin(c.h), P = apoyo(c.x, c.z, c.h), k = dt < 0 ? 1 : 1 - Math.exp(-dt * (en ? 9 : 12));
    let y = P.y - (en ? 0 : 0.01);
    if (en) for (const [a, b] of BAJO) {   // si una piedra toca la panza, la levanta
      const x = c.x + co * a - si * b, z = c.z + si * a + co * b;
      y = Math.max(y, groundH(x, z) - (0.66 + P.p * a + P.r * b));
    }
    A.set(co, P.p + c.pit * (en ? 0.5 : 1), si).normalize();
    B.set(-si, P.r + (en ? 0 : clamp(c.v * c.st * 0.014, -0.06, 0.06)), co).normalize();
    C.crossVectors(B, A).normalize();
    B.crossVectors(A, C);
    c.y = lerp(c.y, y, k);
    c.q.slerp(basisQ(A, C, B), k);
    c.ox = c.oz = 0;
    c.m.g.position.set(c.x, c.y, c.z);
    c.m.g.quaternion.copy(c.q);
    c.m.g.updateMatrixWorld(true);
    dressJeep(c.m, c.st, c.spin, '');
    c.m.g.updateMatrixWorld(true);
  }
  const redu = c => ROCAS.dentro(c.x, c.z);
  const M = { av: 0, re: false, s: 0, n: 0, t: 0, ok: 0, cr: 0, hs: 0 };   // avisos, si va la reductora, por dónde va, pasos hechos y su tiempo
  // =====================================================================================
  //  EL WINCH
  // =====================================================================================
  const W = { on: false, p: V3(), t: 0, c: null, z: 0 }, MORRO = [2.4, 0.9, 0], NC = 14;
  const cab = new T.InstancedMesh(new T.CylinderGeometry(0.014, 0.014, 1, 6), MAT(0xd9a83a, 0.6, 0.2), NC), gan = new T.Mesh(new T.TorusGeometry(0.06, 0.018, 8, 18, 4.9), MAT(0xc9302a, 0.4, 0.4));
  cab.frustumCulled = false;
  cab.castShadow = true;
  cab.visible = gan.visible = false;
  scene.add(cab, gan);
  const morro = (c, v) => c.m.g.localToWorld(v.set(...MORRO));
  function ancla(c) {   // la de delante que mejor pille: antes una argolla que una roca
    let m = null, n = 1e9;
    for (const q of ROCAS.ANCLAS) {
      const dx = q[0] - c.x, dz = q[2] - c.z, d = Math.hypot(dx, dz), a = Math.abs(angDiff(c.h, Math.atan2(dz, dx)));
      const pun = d + a * 9 + (q[3] ? 0 : 9);
      if (d > 4.6 && d < 24 && a < 0.8 && pun < n) {
        n = pun;
        m = q;
      }
    }
    return m;
  }
  const puede = () => WK.ph === 'drive' && !!CAR.K.roca && R.state === 'walk' && (W.on || redu(CAR) && !CAR.off);
  function recoge(txt) {
    if (!W.on) return;
    W.on = false;
    cab.visible = gan.visible = false;
    sfxThump(90, 0.15, 0.14);
    if (txt) say(txt, 'info', 1.8);
  }
  function winch() {   // el botón: al pulsarlo engancha; mantenido, tira
    if (!puede()) return;
    if (W.on) return;
    const q = ancla(CAR);
    if (!q) {
      say('NADA DONDE ENGANCHAR<small>ponte mirando a una argolla o a una roca grande</small>', 'info', 2.2);
      return;
    }
    Object.assign(W, { on: true, t: 0, c: CAR });
    W.p.set(q[0], q[1], q[2]);
    sfxBurst(0.35, 900, 1600, 0.12);
    say(`WINCH ENGANCHADO<small>${q[3] ? 'a la argolla' : 'a la roca'} · mantén el botón</small>`, 'clean', 2.4);
  }
  function tira(c, dt, gas) {   // con el cable puesto, el morro va hacia el enganche
    const dx = W.p.x - c.x, dz = W.p.z - c.z, d = Math.hypot(dx, dz), a = angDiff(c.h, Math.atan2(dz, dx));
    if (d < 3.4 || Math.abs(a) > 1.35 || d > 28) {
      recoge(d < 3.4 ? '¡ARRIBA!' : 'EL CABLE SE HA SOLTADO');
      return;
    }
    if (gas && W.t > 0.6) {
      c.h += clamp(a, -0.5 * dt, 0.5 * dt);
      c.vh = c.h;
      W.z -= dt;
      if (W.z <= 0) {   // el motorcillo, a tirones
        W.z = 0.16;
        sfxBurst(0.12, 420, 380, 0.05);
      }
    }
  }
  function cable(dt) {
    if (!W.on) return;
    const c = W.c;
    if (!puede() || CAR !== c) {
      recoge('');
      return;
    }
    W.t += dt;
    if (c.v < -0.3) {
      recoge('CABLE RECOGIDO');
      return;
    }
    const a = morro(c, A), k = smooth(0, 0.6, W.t), l = a.distanceTo(W.p), cae = (1 - clamp(c.gas, 0, 1)) * 0.06 * l * k + 0.01 * l, p = V3(), q = a.clone(), u = V3(), m = new T.Matrix4(), g = new T.Quaternion();
    W.cae = lerp(W.cae || 0, cae, clamp(dt * 6, 0, 1));
    for (let i = 1; i <= NC; i++) {
      const f = i / NC * k;
      p.copy(a).lerp(W.p, f);
      p.y = Math.max(p.y - W.cae * 4 * f * (1 - f), groundH(p.x, p.z) + 0.03);
      u.copy(p).sub(q);
      const n = u.length() || 0.001;
      g.setFromUnitVectors(UP, u.divideScalar(n));
      cab.setMatrixAt(i - 1, m.compose(q.clone().lerp(p, 0.5), g, V3(1, n * 1.04, 1)));
      q.copy(p);
    }
    cab.instanceMatrix.needsUpdate = true;
    gan.position.copy(q);
    gan.rotation.y = -c.h;
    cab.visible = gan.visible = true;
  }
  const tope = (c, vm) => {   // cuesta arriba, más despacio todavía
    if (!redu(c)) return vm;
    if (W.on && c.v >= 0) return 0.85;
    const p = A.set(1, 0, 0).applyQuaternion(c.q).y * (c.v < 0 ? -1 : 1);
    return REDU * (1 - 0.42 * clamp(p, 0, 1) / 0.5 * 0.9);
  };
  // después de moverse: si ahí no se aguanta, se queda donde estaba
  function conduce(c, x0, z0, h0, dt) {
    if (W.on) tira(c, dt, c.gas > 0);
    const en = redu(c);
    if (en !== M.re) {
      M.re = en;
      if (en) say('REDUCTORA PUESTA<small>despacito y eligiendo dónde pisa cada rueda</small>', 'clean', 2.6);
      if (en) sfxThump(85, 0.3, 0.16);
    }
    M.av -= dt;
    if (!en) return;
    if (c.v > REDU * 1.3) c.v -= 7 * dt;
    const con = W.on && c.gas > 0, VU = con ? 1.15 : VUELCA, TX = con ? 2.1 : TREPAX, AL = con ? 1.3 : ALTO;
    const P = apoyo(c.x, c.z, c.h), Q = c.ap2 || P, sube = Math.max(...P.w.map((w, i) => w - Q.w[i])), mal = Math.abs(P.r) > VU && Math.abs(P.r) > Math.abs(Q.r) || Math.abs(P.p) > TX && Math.abs(P.p) > Math.abs(Q.p);
    if (mal || sube > AL) {
      Object.assign(c, { x: x0, z: z0, h: h0, vh: h0, v: c.v * -0.1 });
      if (M.av <= 0) {
        M.av = 2.5;
        sfxThump(60, 0.3, 0.2);
        say(mal ? 'POR AHÍ VUELCAS<small>marcha atrás, o engancha el winch</small>' : 'PIEDRA DEMASIADO ALTA<small>rodéala, o engancha el winch</small>', 'fall', 2);
      }
      return;
    }
    // la chapa cruje y las ruedas caen de las piedras
    const cae = Math.max(...Q.w.map((w, i) => w - P.w[i]));
    if (cae > 0.07 && !(M.cr > GAME.t)) {
      M.cr = GAME.t + 0.35;
      sfxThump(70, 0.16, clamp(cae, 0.05, 0.2));
      emitePolvo(c, 3);
    }
    c.ap2 = P;
    if (Math.abs(c.v) > 0.4 && Math.random() < dt * 5) emitePolvo(c, 1);
    pasos(c, dt);
  }
  function emitePolvo(c, n) {
    for (let i = 0; i < n; i++) {
      const [a, b] = RU[Math.random() * 4 | 0], [x, z] = carPt(a, b);
      emit(x, groundH(x, z) + 0.06, z, (Math.random() - 0.5) * 0.7, 0.3 + Math.random() * 0.4, (Math.random() - 0.5) * 0.7, 0.5, 0.6);
    }
  }
  function pasos(c, dt) {
    const [d, s] = ROCAS.lejosDe(c.x, c.z);
    if (M.n || M.ok) M.t += dt;
    if (d > 2.4) return;
    const Pn = ROCAS.PASOS[M.n];
    if (s < 5 && c.v > 0.2 && M.n !== 0) Object.assign(M, { n: 0, ok: 0, t: 0 });
    else if (Pn && s > Pn.s && s < Pn.s + 5) {
      if (!M.n) M.t = 0;
      M.n++;
      M.ok = 1;
      say(`${M.n}. ${Pn.n.toUpperCase()}<small>paso ${M.n} de ${ROCAS.PASOS.length}</small>`, 'info', 2);
      sfxBurst(0.12, 700, 900, 0.1);
      if (M.n > 1) R.score += 50;
    } else if (!Pn && s > ROCAS.META.s) {
      say(`¡TODA LA RUTA!<small>${Math.floor(M.t / 60)}:${String(Math.floor(M.t % 60)).padStart(2, '0')} sin volcar · +400</small>`, 'clean', 4.5);
      sfxBurst(0.5, 700, 1800, 0.18);
      R.score += 400;
      Object.assign(M, { n: 0, ok: 0, t: 0 });
    }
  }
  const L = ROCAM.SITIOS.map((h, i) => {
    const c = mkCar({ ...h }, K);
    Object.assign(c, { home: { ...h }, m: TREPAMOD.haz(i ? 'gris' : 'rojo'), y: groundH(h.x, h.z) });
    CARS.push(c);
    return c;
  });
  function tick(t, dt) {
    ROCAS.tick(t);
    const b = !!IN.btn.caba && puede();
    if (b && !W.pul) winch();
    W.pul = b;
    cable(dt);
    for (const c of L) c.m.g.visible = Math.hypot(c.x - camera.position.x, c.z - camera.position.z) < (IS_MOBILE ? 170 : 320) || CAR === c && inCar();
  }
  const hud = c => (redu(c) ? W.on ? ' · WINCH' : ' · REDUCTORA' : '');
  return { K, L, M, REDU, W, winch, puede, pisa, apoyo, posa, tope, conduce, tick, hud };
})();
window.__TRE = TREPA;
{ const C = CAR; for (CAR of TREPA.L) settleCar(-1); CAR = C; }   // ya posados en su sitio
