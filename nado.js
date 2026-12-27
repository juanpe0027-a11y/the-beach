'use strict';
// =====================================================================================
//  NADAR Y TIRARSE DE CABEZA: la postura del crol y el salto, para quien los necesite (el pantalán, el mar, la piscina, un rescate…).
//
//  poseSwim(h, t, f): crol. f es la brazada (una vuelta entera, de 0 a 1); sin ella, la saca del reloj, y así nadan los demás.
//  NADO.salta(…) empieza un salto; NADO.paso(dt) lo mueve (lleva R) y devuelve 'fin' cuando ya está a flote; NADO.pose(…) lo dibuja.
//  En las posturas, el cuerpo está de pie: y hacia la cabeza, z hacia la barriga y x a los lados (F es +x y B es -x).
// =====================================================================================
const NADO = (() => {
  // la brazada: [momento, mano (x, y, z), codo (x, y, z)]. Entra, se estira, agarra, tira, empuja, sale y vuelve por fuera con el codo alto
  const BR = [[0, 0.17, 1.95, 0.07, 0.22, 1.69, 0.0], [0.17, 0.17, 2.0, 0.13, 0.2, 1.72, 0.05], [0.31, 0.21, 1.8, 0.36, 0.33, 1.66, 0.1],
    [0.45, 0.12, 1.42, 0.45, 0.37, 1.5, 0.2], [0.59, 0.2, 1.0, 0.26, 0.33, 1.23, 0.1], [0.69, 0.28, 0.87, 0.0, 0.33, 1.13, -0.1],
    [0.81, 0.44, 1.13, -0.15, 0.39, 1.31, -0.33], [0.92, 0.31, 1.62, -0.13, 0.38, 1.5, -0.24]];
  const N = BR.length, v = V3(), cat = (a, b, c, d, u) => b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
  function brazo(p, A, E, s) {
    p -= Math.floor(p);
    let i = N - 1;
    while (BR[i][0] > p) i--;
    const q = [BR[(i + N - 1) % N], BR[i], BR[(i + 1) % N], BR[(i + 2) % N]], fin = i === N - 1 ? 1 : BR[i + 1][0], u = (p - BR[i][0]) / (fin - BR[i][0]);
    const k = j => cat(q[0][j], q[1][j], q[2][j], q[3][j], u);
    A.set(s * k(1), k(2), k(3));
    E.set(s * k(4), k(5), k(6));
  }
  const gira = (p, a) => {   // el balanceo del cuerpo, alrededor de su largo
    const c = Math.cos(a), s = Math.sin(a), x = p.x, z = p.z;
    p.x = x * c - z * s;
    p.z = x * s + z * c;
  };
  const patada = (t, k) => {   // la patada, que sale de la cadera: rodilla floja y puntas estiradas
    for (const [H, K, F, To, s] of [[J.hF, J.kF, J.fF, J.toeF, 1], [J.hB, J.kB, J.fB, J.toeB, -1]]) {
      const w = t + (s > 0 ? 0 : Math.PI);
      H.z = 0;
      K.set(s * 0.085, K.y, 0.03 + 0.055 * k * Math.sin(w + 0.9));
      F.set(s * 0.07, 0.1, -0.02 + 0.13 * k * Math.sin(w));
      To.set(s * 0.05, F.y - 0.15, F.z - 0.02 - 0.05 * k * Math.cos(w));
    }
  };
  function crol(h, t, f = t * 0.72) {
    poseProne(t);
    patada(f * TAU * 3, 1);
    brazo(f, J.aF, J.eF, 1);
    brazo(f + 0.5, J.aB, J.eB, -1);
    const ba = 0.62 * Math.cos(TAU * (f - 0.13)), r = f - Math.floor(f);
    J.ch.z = 0;
    J.sF.z = J.sB.z = 0.0;
    J.sF.y = 1.43 + 0.05 * Math.cos(TAU * (f - 0.1));   // el hombro acompaña a la mano que se estira
    J.sB.y = 1.43 - 0.05 * Math.cos(TAU * (f - 0.1));
    for (const p of [J.aF, J.eF, J.sF, J.aB, J.eB, J.sB, J.ch]) gira(p, ba);
    for (const p of [J.hF, J.hB]) gira(p, ba * 0.6);
    for (const p of [J.kF, J.kB, J.fF, J.fB, J.toeF, J.toeB]) gira(p, ba * 0.28);
    // la cara, al fondo; y respira de lado una vez en cada vuelta, cuando sale ese brazo
    const re = smooth(0.12, 0.26, r) * (1 - smooth(0.42, 0.56, r)), a = 1.35 * re;
    J.hd.set(-0.02 * re, 1.67, 0.03 - 0.02 * re);
    J.fw.set(-Math.sin(a), 0.22 * (1 - re), Math.cos(a)).normalize();
    J.gF = J.gB = 0.12;
  }
  function flecha(t, k, pica, delfin) {   // estirado, una mano sobre la otra; pica dobla la cadera y delfin ondula
    const L = (p, x, y, z) => p.lerp(v.set(x, y, z), k);
    for (const [A, E, S, H, K, F, To, s] of [[J.aF, J.eF, J.sF, J.hF, J.kF, J.fF, J.toeF, 1], [J.aB, J.eB, J.sB, J.hB, J.kB, J.fB, J.toeB, -1]]) {
      const o = delfin * Math.sin(t * 9);
      L(A, s * 0.03, 2.0, 0.05 + s * 0.02 + 0.5 * pica);
      L(E, s * 0.14, 1.72, 0.03 + 0.3 * pica);
      L(S, s * 0.16, 1.45, 0.02 + 0.1 * pica);
      L(H, s * 0.08, 0.94, -0.06 * pica);
      L(K, s * 0.06, 0.5, 0.02 + 0.34 * pica + 0.07 * o);
      L(F, s * 0.045, 0.1, -0.02 + 0.62 * pica - 0.12 * o);
      L(To, s * 0.04, -0.05, -0.04 + 0.7 * pica - 0.16 * o);
    }
    L(J.ch, 0, 1.4, 0.02 + 0.08 * pica);
    L(J.hd, 0, 1.68, 0.05 + 0.16 * pica);
    J.fw.lerp(v.set(0, 0.05, 1), k).normalize();
    J.gF = J.gB = 0.1;
  }

  // =====================================================================================
  //  EL SALTO: coge impulso (0), vuela siguiendo su propia curva (1) y, bajo el agua, se desliza y sube (2)
  // =====================================================================================
  const espuma = canvasTex(256, 256, c => {   // un círculo de espuma, roto y difuminado
    c.clearRect(0, 0, 256, 256);
    c.filter = 'blur(2px)';
    for (let i = 0; i < 520; i++) {
      const a = Math.random() * TAU, r = 100 + (Math.random() + Math.random() + Math.random() - 1.5) * 26;
      c.fillStyle = `rgba(255,255,255,${(0.12 + 0.3 * Math.random()).toFixed(2)})`;
      c.beginPath();
      c.ellipse(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 3 + Math.random() * 8, 1.5 + Math.random() * 2.5, a + Math.PI / 2, 0, TAU);
      c.fill();
    }
  });
  const AROS = [0, 1, 2, 3].map(() => {   // los círculos que se abren en el agua
    const m = new T.Mesh(new T.PlaneGeometry(2.5, 2.5), new T.MeshBasicMaterial({ map: espuma, transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -20, polygonOffsetUnits: -40 }));
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    scene.add(m);
    return { m, t: 9, d: 0, k: 1 };
  });
  let ar = 0;
  const onda = (x, y, z, k, d) => {
    const a = AROS[ar++ % AROS.length];
    Object.assign(a, { t: -d, k });
    a.m.position.set(x, y + 0.03, z);
  };
  function tick(dt) {
    for (const a of AROS) {
      if (a.t > 2.2) {
        a.m.visible = false;
        continue;
      }
      a.t += dt;
      a.m.visible = a.t > 0;
      const u = clamp(a.t / 2.2, 0, 1);
      a.m.scale.setScalar(a.k * (0.25 + 1.5 * Math.sqrt(u)));
      a.m.material.opacity = 0.75 * (1 - u) ** 1.5;
    }
  }
  const PRE = 0.62, C = { on: false, f: 0, t: 0, th: 0, vy: 0, sp: 0, niv: null, hondo: 1.5, y0: 0, w: 0 };
  function salta(h, niv, o = {}) {   // hacia h; niv(x, z) dice a qué altura está el agua
    Object.assign(C, { on: true, f: 0, t: 0, th: 0, h, niv, vy: 3.3, sp: 2.7, hondo: 1.5, w: 0, cabe: null, tr: null, u: 0 }, o);   // tr: el mortal (mortales.js)
    C.y0 = R.y;
    R.h = h;
    WK.sp = 0;
  }
  const moja = (k, d = 0) => {   // el agua que salta: una corona fina hacia arriba y unas gotas a los lados
    const x = R.x + Math.cos(C.h) * d, z = R.z + Math.sin(C.h) * d, y = C.niv ? C.niv(x, z) : COMPLEJO.NIV;
    sfxSplash(k);
    onda(x, y, z, 0.5 + 0.6 * k, 0);
    onda(x, y, z, 0.4 + 0.4 * k, 0.28);
    for (let i = 0; i < 90 * k; i++) {
      const a = Math.random() * TAU, r = 0.25 + Math.random() * 1.1, alto = Math.random();
      emit(x + Math.cos(a) * 0.22, y + 0.08, z + Math.sin(a) * 0.22, Math.cos(a) * r + Math.cos(C.h) * 0.7, 1.4 + 4.2 * alto * k, Math.sin(a) * r + Math.sin(C.h) * 0.7, 0.13 + 0.16 * (1 - alto), 0.9);
    }
    for (let i = 0; i < 22 * k; i++) {   // la espuma que se queda
      const a = Math.random() * TAU;
      emit(x + Math.cos(a) * 0.3, y + 0.05, z + Math.sin(a) * 0.3, Math.cos(a) * 1.5, 0.5, Math.sin(a) * 1.5, 0.32, 0.8);
    }
  };
  function avanza(x, z) {   // no se mete en lo que no es agua; al salir del borde todavía no lo es
    if (C.cabe && C.cabe(R.x, R.z) && !C.cabe(R.x + x, R.z + z)) return;
    R.x += x;
    R.z += z;
  }
  function paso(dt) {
    if (!C.on) return 'fin';
    C.t += dt;
    const c = Math.cos(C.h), s = Math.sin(C.h);
    R.h = C.h;
    if (C.f === 0) {
      C.th = (C.tr ? C.tr.a : 0.55) * smooth(0.6, 1, C.t / PRE) ** 1.4;   // al estirar las piernas ya se inclina hacia delante
      if (C.t < PRE) return '';
      C.f = 1;
      C.t = 0;
      sfxBurst(0.22, 800, 240, 0.1);
      if (C.tr) C.T = MORTAL.vuelo(R.y - C.niv(R.x + c * C.sp * 1.5, R.z + s * C.sp * 1.5), C.vy);
    }
    if (C.f === 1) {
      C.vy -= 9.8 * dt;
      R.y += C.vy * dt;
      avanza(c * C.sp * dt, s * C.sp * dt);
      if (C.tr) C.th = MORTAL.angulo(C.tr, C.u = C.t / C.T);
      else C.th += (Math.min(2.62, Math.atan2(C.sp, C.vy)) - C.th) * clamp(dt * 9, 0, 1);   // el cuerpo sigue la curva que va haciendo
      const manos = C.tr && C.tr.pies ? R.y : R.y + 0.95 + Math.cos(C.th) * 1.02;   // lo primero que toca el agua
      if (manos > C.niv(R.x, R.z) + 0.02 && C.t < 4) return '';
      if (C.tr) C.th = C.tr.pies ? 0 : C.th - TAU;
      moja(0.95, Math.sin(C.th));
      C.f = 2;
      C.w = 0.001;
      C.a0 = C.th;
      C.y1 = R.y;
      C.pies = !!C.tr && C.tr.pies;
      C.v2 = C.pies ? 1.4 : 4.2;
      return 'agua';
    }
    const w = C.w += dt, sy = C.niv(R.x, R.z);
    C.v2 = lerp(C.v2, 1.5, clamp(dt * 1.7, 0, 1));   // el agua lo frena
    avanza(c * C.v2 * dt, s * C.v2 * dt);
    const fondo = sy - 0.95 - C.hondo;
    R.y = w < 0.62 ? lerp(C.y1, fondo, 1 - (1 - w / 0.62) ** 2) : lerp(fondo, sy - 1, ease((w - 0.62) / 1.15));
    C.th = w < 0.75 ? lerp(C.a0, Math.PI / 2, ease(w / 0.75)) : lerp(Math.PI / 2, 1.22, Math.sin(Math.PI * clamp((w - 0.75) / 1.05, 0, 1)));
    if (!C.pies && w > 0.17) {   // entran los pies
      C.pies = true;
      moja(0.4, -0.2);
    }
    if (Math.random() < dt * 26 && w < 1.5) emit(R.x + (Math.random() - 0.5) * 0.4, sy + 0.04, R.z + (Math.random() - 0.5) * 0.4, 0, 0.35, 0, 0.2, 0.6);   // burbujas
    if (w < 1.8) return '';
    sfxSplash(0.2);
    C.on = false;
    return 'fin';
  }
  function pose(h, t) {
    if (C.f === 0) {   // brazos atrás y rodillas dobladas; luego, todo hacia arriba y hacia delante
      const k = C.t / PRE, baja = smooth(0, 0.5, k) * (1 - smooth(0.62, 0.98, k)), sube = smooth(0.6, 1, k);
      poseWalk({ ...STILL, cr: 0.78 * baja }, h, 'kite', t);
      for (const [A, E, s] of [[J.aF, J.eF, 1], [J.aB, J.eB, -1]]) {
        A.lerp(v.set(s * 0.27, J.ch.y - 0.36, -0.46), smooth(0.05, 0.5, k));
        E.lerp(v.set(s * 0.29, J.ch.y - 0.2, -0.24), smooth(0.05, 0.5, k));
      }
      flecha(t, sube, 0.12 * sube, 0);
    } else if (C.f === 1 && C.tr) {
      MORTAL.posa(C.tr.n, C.u, h, t);
    } else if (C.f === 1) {
      poseWalk(STILL, h, 'kite', t);
      flecha(t, 1, 0.12 + 0.2 * Math.sin(Math.PI * clamp(C.t / 0.75, 0, 1)) - 0.12 * clamp(C.t / 0.75, 0, 1), 0);
    } else {
      poseWalk(STILL, h, 'kite', t);
      flecha(t, 1, 0, smooth(0.35, 0.7, C.w));
      if (C.tr && C.tr.pies && C.w < 0.7) {   // ha entrado de pies: baja recto y luego estira los brazos
        saveJ();
        MORTAL.posa(C.tr.n, 1, h, t);
        mixJ(1 - ease((C.w - 0.25) / 0.45));
      }
      if (C.w > 1.25) {   // asoma y empieza a nadar
        saveJ();
        crol(h, t, C.br = (C.w - 1.25) * 0.4);
        mixJ(ease((C.w - 1.25) / 0.55));
      }
    }
  }
  return { C, crol, flecha, salta, paso, pose, moja, tick };
})();
const poseSwim = NADO.crol;
function poseDive(h, th, t) {   // la de los demás: solo se sabe cuánto ha girado
  poseWalk(STILL, h, 'kite', t);
  NADO.flecha(t, ease(th / 0.6), 0.22 * Math.sin(Math.PI * clamp((th - 0.6) / 1.9, 0, 1)), 0);
}
