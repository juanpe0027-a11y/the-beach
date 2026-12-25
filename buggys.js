'use strict';
// =====================================================================================
//  CÓMO SE MUEVEN LOS BUGGYS: la suspensión, los saltos, el barro que se les pega y el escape, que petardea con el corte de encendido y echa
//  fuego. Su forma está en buggys-modelo.js y la pista en pista.js. Son de dos plazas (compartir.js: K.pl).
//  c.bu = lo que lleva cada uno: { y, vy: altura y velocidad hacia arriba, air: segundos en el aire, b, bv: el muelle de la carrocería,
//         pi: cabeceo, lodo: de 0 a 1, f, fl: la llamarada, cola: petardazos que faltan, mar: la marcha }
// =====================================================================================
const BUGGYS = (() => {
  const G = 9.8, NM = IS_MOBILE, azar = m => (Math.random() - 0.5) * m;
  const nuevo = c => ({ y: c.y, vy: 0, yt: c.y, air: 0, x: c.x, z: c.z, v: 0, va: c.v, b: 0, bv: 0, pi: 0, lodo: 0, f: 0, fl: -1, cola: 0, tp: 0, gas: 0, mar: 0,
    ac: 0, cb: 0 });
  const EX = V3(), EY = V3(), EZ = V3();
  function mira(c, p, r, k) {   // lo orienta con esa cuesta y esa inclinación
    const co = Math.cos(c.h), si = Math.sin(c.h);
    EX.set(co, p, si).normalize();
    EZ.set(-si, r + clamp(c.v * c.st * 0.012, -0.06, 0.06), co).normalize();
    EY.crossVectors(EZ, EX).normalize();
    EZ.crossVectors(EX, EY);
    c.q.slerp(basisQ(EX, EY, EZ), k);
  }
  // En el suelo sigue el terreno; si el terreno cae más deprisa que él, vuela con la velocidad que llevaba. Lo llama settleCar (jeep.js).
  // yo: lo estoy conduciendo; si no, solo se posa
  function apoya(c, dt, yo) {
    const { ax, tk } = c.K, B = c.bu || (c.bu = nuevo(c)), co = Math.cos(c.h), si = Math.sin(c.h);
    const w = [[ax, -tk], [ax, tk], [-ax, -tk], [-ax, tk]].map(([a, b]) => groundH(c.x + co * a - si * b, c.z + si * a + co * b));
    const yt = (w[0] + w[1] + w[2] + w[3]) / 4 - 0.01, p = (w[0] + w[1] - w[2] - w[3]) / (4 * ax), r = (w[1] + w[3] - w[0] - w[2]) / (4 * tk);
    if (!yo || dt <= 0 || Math.hypot(c.x - B.x, c.z - B.z) > 4) {
      const k = dt < 0 || Math.abs(c.y - yt) > 3 ? 1 : clamp(dt * 11, 0, 1), q = clamp(Math.max(dt, 0) * 8, 0, 1);
      c.y = lerp(c.y, yt, k);
      mira(c, p, r, k);
      Object.assign(B, { y: c.y, vy: 0, air: 0, bv: 0, b: lerp(B.b, 0, q), pi: lerp(B.pi, 0, q) });
    } else {
      const sub = clamp((yt - B.yt) / dt, -14, 9);   // a qué velocidad sube o baja el suelo por donde pasa
      B.vy -= G * dt;
      const y1 = B.y + B.vy * dt;
      if (y1 <= yt) {
        const golpe = sub - B.vy;
        if (B.air > 0.22) cae(c, B, golpe);
        B.bv -= clamp(golpe - 0.4, 0, 9) * (B.air > 0.1 ? 0.24 : 0.1);
        Object.assign(B, { y: yt, vy: sub, air: 0 });
        c.v -= G * 0.42 * clamp(p, -0.5, 0.5) * dt;   // cuesta arriba pierde y cuesta abajo gana
        mira(c, p, r, clamp(dt * 16, 0, 1));
      } else {
        B.y = y1;
        if (y1 - yt > 0.09) B.air += dt;
        const a = B.air > 0.05;
        mira(c, a ? clamp((B.vy / Math.max(4, Math.abs(c.v))) * 0.55, -0.3, 0.35) : p, a ? 0 : r, clamp(dt * (a ? 1.8 : 14), 0, 1));
      }
      c.y = B.y;
      // el muelle de la carrocería: se hunde al caer y cabecea al acelerar y frenar
      B.bv += (-150 * B.b - 11 * B.bv) * dt;
      B.b = clamp(B.b + B.bv * dt, -0.13, 0.07);
      B.pi = lerp(B.pi, B.air > 0.05 ? 0 : clamp((c.v - B.v) / Math.max(dt, 0.004), -9, 9) * 0.0062, clamp(dt * 5, 0, 1));
    }
    Object.assign(B, { yt, x: c.x, z: c.z, v: c.v });
  }
  function cae(c, B, golpe) {
    const f = clamp(golpe / 9, 0.2, 1), n = Math.round(B.air * Math.abs(c.v));
    sfxThump(58, 0.25 + 0.3 * f, 0.22);
    for (let i = 0; i < 8 + 10 * f; i++) PISTA.polvo(c.x + azar(2), c.y + 0.3, c.z + azar(2), azar(5), 0.5 + Math.random(), azar(5));
    if (B.air > 0.5 && n > 5) {
      if (GAME.running) R.score += n * 2;
      say(`¡SALTO DE ${n} METROS!<small>+${n * 2}</small>`, 'clean', 1.5);
    }
  }
  // lo que manda el terreno mientras se conduce (jeep.js): en el aire no hay volante ni gas; el peralte sujeta y el barro resbala
  const volando = c => !!(c.bu && c.bu.air > 0.12);
  function agarre(c) {
    const q = TRAZO.donde(c.x, c.z);
    let per = 0;
    if (q && Math.abs(q[1]) < TRAZO.W + 0.5) per = clamp(Math.abs(TRAZO.SK[Math.round(q[0] / TRAZO.PASO) % TRAZO.M]) * 40, 0, 3.4);
    return lerp(8.6 + per, 4.6, TRAZO.barro(c.x, c.z));
  }

  // ---- el barro: salpica y se queda pegado; en el agua se va
  function mancha(c, dt, yo) {
    const B = c.bu, b = B.air > 0.1 ? 0 : TRAZO.barro(c.x, c.z), v = Math.abs(c.v);
    if (b > 0.2 && v > 1) {
      B.lodo = Math.min(1, B.lodo + dt * 0.012 * v * b);
      for (let n = Math.floor(v * dt * (NM ? 3.2 : 6) + Math.random()); n > 0; n--) PISTA.salpica(c, v);
      if (yo && (B.cb -= dt) < 0) {
        B.cb = 0.16;
        sfxBurst(0.22, 520, 160, 0.13 * clamp(v / 9, 0.3, 1));
      }
    } else B.lodo = Math.max(0, B.lodo - dt * (groundH(c.x, c.z) < 0.02 ? 0.25 : 0.0012));
    c.m.u.value = B.lodo;
  }
  // ---- el escape. Corte de encendido: ta-ta-ta al pisar el gas y arriba de vueltas, un petardazo en cada marcha y traqueteo al soltar
  const MARCHA = [4.2, 7.6, 10.8, 13.6];
  function petardea(c, dt, yo) {
    const B = c.bu, F = BUGMOD.FI[c.K.mo], v = Math.abs(c.v);
    B.ac = lerp(B.ac, clamp((c.v - B.va) / Math.max(dt, 0.004), -20, 20), clamp(dt * 6, 0, 1));
    B.va = c.v;
    const gas = yo ? (WK.ph === 'drive' && !c.off ? c.gas : 0) : c.who && B.ac > 1 ? 1 : 0;   // de los demás solo se sabe si aceleran
    if (gas > 0.55 && B.gas <= 0.55) B.cola = Math.max(B.cola, v < 5 ? 7 : 4);
    if (gas <= 0.2 && B.gas > 0.2 && v > 5) B.cola = Math.max(B.cola, 3 + ((Math.random() * 3) | 0));
    if (gas > 0.55) {
      const m = MARCHA.filter(q => v > q).length;
      if (m > B.mar) B.cola = Math.max(B.cola, 3);
      B.mar = m;
      const a = m ? MARCHA[m - 1] : 0, alto = ((MARCHA[m] || c.K.vm[2]) - v) / ((MARCHA[m] || c.K.vm[2]) - a) < 0.3;   // arriba de vueltas en esa marcha
      if (B.cola < 1 && alto && Math.random() < dt * 7) B.cola = 2;
      if (B.cola < 1 && (v > c.K.vm[2] * 0.93 || v < 0.5 || B.air > 0.15)) B.cola = 1;   // a tope, o con las ruedas en el aire, sigue cortando
    }
    B.gas = gas;
    B.tp -= dt;
    if (B.cola > 0 && B.tp <= 0) {
      B.cola--;
      B.tp = 0.075 + Math.random() * 0.06;
      B.f = F.ff * (0.65 + Math.random() * 0.6);
      B.fl = 0.075;
      const g = yo ? 1 : clamp(1 - Math.hypot(c.x - R.x, c.z - R.z) / 70, 0, 1) ** 2;
      if (g > 0.02) {
        sfxBurst(0.055, 2600 + azar(900), 240, 0.5 * g);
        sfxThump(105 + azar(24), 0.4 * g, 0.075);
      }
    }
    B.fl -= dt;
    const fu = c.m.fu;
    fu.visible = B.fl > -0.05;
    if (!fu.visible) return;
    const k = B.f * clamp(1 + B.fl * 14, 0.15, 1), ruido = () => k * (0.8 + Math.random() * 0.4);
    fu.scale.set(ruido(), ruido(), ruido());
    fu.rotation.set(Math.random() * 3, azar(0.12), azar(0.12));
    if (yo && B.fl > 0) {
      luz.position.set(...F.esc).applyQuaternion(c.m.g.quaternion).add(c.m.g.position);
      luz.position.y += 0.1;
      luz.intensity = 7 * B.f;
    }
  }
  const luz = new T.PointLight(0xff8a30, 0, 7, 1.8);
  if (!NM) scene.add(luz);

  function posa(c, dt, yo) {   // lo de settleCar, para estos
    apoya(c, dt, yo);
    c.m.g.position.set(c.x, c.y, c.z);
    c.m.g.quaternion.copy(c.q);
    dressJeep(c.m, c.st, c.spin, '');
    c.m.g.updateMatrixWorld(true);
  }

  // ---- los cuatro: dos de cada, en el aparcamiento de la pista
  const K0 = { n: 'BUGGY', art: 'EL', eng: 'buggy', ac: 7.4, pl: 1, rwd: true, bug: true };
  const KA = { ...K0, mo: 0, l: 1.5, w: 0.84, ax: 1.03, tk: 0.7, r: 0.33, seat: [-0.18, 0.02, -0.36], door: [-0.1, 1.34], vm: [19, 6, 16.4] };
  const KB = { ...K0, mo: 1, l: 1.55, w: 0.9, ax: 1.11, tk: 0.76, r: 0.365, seat: [-0.16, 0.06, -0.36], door: [-0.1, 1.42], vm: [19.5, 6, 16.8] };
  const L = [KA, KB, KA, KB].map((K, i) => {
    const [x, z] = PISTA.box(i), c = mkCar({ x, z, h: -Math.PI / 2 }, K);
    c.m = BUGMOD.haz(K.mo, c);
    CARS.push(c);
    posa(c, -1, false);
    return c;
  });
  function polvareda(c, dt) {   // el polvo que levanta por lo seco, más si va cruzado
    const v = Math.abs(c.v), y = groundH(c.x, c.z);
    if (v < 3 || y < 0.35 || c.bu.air > 0.05 || TRAZO.barro(c.x, c.z) > 0.2 || URB.cls(c.x, c.z)) return;
    if (Math.random() > dt * (NM ? 0.9 : 1.8) * v * (1 + 3 * Math.min(1, Math.abs(angDiff(c.vh, c.h)) * 3))) return;
    const co = Math.cos(c.h), si = Math.sin(c.h), s = Math.random() < 0.5 ? -c.K.tk : c.K.tk, a = -c.K.ax - 0.3;
    PISTA.polvo(c.x + co * a - si * s, y + 0.25, c.z + si * a + co * s, co * v * 0.25 + azar(1.2), 0.4 + Math.random() * 0.7, si * v * 0.25 + azar(1.2));
  }
  const VER = NM ? 170 : 300;
  function tick(dt) {
    luz.intensity *= 0.6;
    for (const c of L) {
      const ve = Math.hypot(c.x - camera.position.x, c.z - camera.position.z) < VER, yo = CAR === c && inCar();
      c.m.g.visible = ve || yo;
      if (!ve && !yo) continue;
      mancha(c, dt, yo);
      petardea(c, dt, yo);
      polvareda(c, dt);
    }
  }
  return { L, tick, posa, volando, agarre };
})();
window.__BUG = BUGGYS;
