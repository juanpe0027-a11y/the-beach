'use strict';
// =====================================================================================
//  LOS TRUCOS DESENGANCHADO: el raley y sus cinco variantes, como en el vídeo que mandó Juanpe
// =====================================================================================
//  Se suelta el lazo del arnés y la cometa te estira entero: el cuerpo en horizontal, los brazos hacia la barra y la tabla arriba, detrás de
//  la espalda. El truco se hace solo, de una vez y sin prisa. Cuál, lo elige circulo.js con el círculo y la barra:
//  Raley (tumbarse y volver) · Blind Judge (cae de espaldas) · Handle Pass 313 (vuelta entera pasándose la barra) · Front to Blind ·
//  Front Mobe (mortal adelante y pase de barra) · Back Mobe (hacia atrás) · S-Loop y KGB, con la cometa dando la vuelta a la vez.
//  Los que caen de espaldas acaban en el agua: media vuelta más, con la barra por detrás, y a navegar (R.pasa).
//  El 313 va a una mano: la otra cuelga hacia el agua, coge la barra por la espalda y, al caer, va arrastrando y levanta espuma (R.pasa con w = 2).
//  El estado va en R.air.ra = { k: cuál, p: por dónde va (0 a 1) }. Lo usan trucos.js, fisica.js (el giro), postura.js y sala.js (st.ra).
const RAL = (() => {
  // [nombre, puntos, mortal (−1 adelante, 1 atrás), cuánto gira de pie, cuándo empieza a girar, lo que pone el botón]
  const CUAL = [
    ['Blind Judge', 700, 0, Math.PI, 0.54, 'BLIND JUDGE'], ['Handle Pass 313', 900, 0, TAU, 0.44, '313'], ['Front Mobe', 1150, -1, TAU, 0.52, 'FRONT MOBE'],
    ['Back Mobe', 1150, 1, TAU, 0.52, 'BACK MOBE'], ['Front to Blind', 950, -1, Math.PI, 0.6, 'FRONT TO BLIND'],
    ['Raley', 450, 0, 0, 0.5, 'RALEY'], ['S-Loop', 1100, -1, 0, 0.5, 'S-LOOP'], ['KGB', 1450, 1, TAU, 0.52, 'KGB'],
  ];
  const LARGO = 2.05, MINIMO = 1.85, TUMBA = 1.24, PASE = 0.85, ROZA = 1.35;   // segundos del truco, aire que hace falta, cuánto se tumba y la media vuelta en el agua
  const HP2 = Math.PI / 2, M = new T.Matrix4(), q0 = new T.Quaternion(), EX = V3(1, 0, 0), v = V3(), w = V3(), F = V3();
  let movida = false;
  const S5 = x => { x = clamp(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };   // arranca y frena sin golpes
  const tramo = (p, a, b) => S5((p - a) / (b - a));
  // cómo va el cuerpo: tumba (0 de pie, 1 en horizontal), mortal y giro de pie, en radianes
  function donde(s, o = {}) {
    const c = CUAL[s.k], m = c[2]; if (s.w) { o.e = o.r = 0; o.g = s.w === 2 ? 0 : Math.PI * (1 + S5(s.p)); return o; }
    o.e = m ? tramo(s.p, 0, 0.2) * (1 - tramo(s.p, 0.3, 0.55)) : tramo(s.p, 0, 0.36) * (1 - tramo(s.p, 0.32, c[3] === Math.PI ? 0.84 : c[3] ? 0.66 : 0.88));   // un balanceo seguido: nunca se queda quieto tumbado
    o.r = m * TAU * tramo(s.p, 0.16, 0.74); o.g = c[3] * tramo(s.p, c[4], c[3] === TAU ? 0.92 : 0.95); return o;
  }
  const D = {};
  // en el aire, en cada fotograma. Con un truco de estos no se hace otro a la vez
  const minimo = k => k === 5 ? 1.45 : MINIMO;
  function empieza(A, k) { A.ra = { k, p: 0, D: Math.min(k === 5 ? 1.65 : LARGO, A.falta * 0.92) }; sfxBurst(0.16, 900, 300, 0.12); }
  function vuela(A, dt) {
    const s = A.ra; if (!s) return;
    if (s.p < 1) { s.p = Math.min(1, s.p + dt / s.D); if (s.p === 1) { s.ya = true; TRUCO.brilla(); (A.ras ||= []).push(s.k);
      if (s.k === 1) { A.roza = true; if (A.falta > 0.8) s.q = 0; } else if (CUAL[s.k][3] !== Math.PI) A.ra = null; } }
    if (s.q >= 0 && (s.q += dt / 0.4) >= 1) A.ra = null;   // acabó muy arriba: vuelve suave a su postura, y ya rozará al llegar
    if (!s.tiro && s.p > 0.1) { s.tiro = true; R.v += 2; sfxBurst(0.3, 700, 200, 0.2); }   // el tirón
    A.des = !!A.ra; A.tx = TUMBA * donde(s, D).e; A.tz = CUAL[s.k][3] === TAU ? 0.34 * Math.sin(Math.PI * clamp(D.g / TAU, 0, 1)) : 0;   // gira algo ladeado, no como una peonza
  }
  // la cometa en potencia: al empezar baja y se queda delante, casi a su altura, con las líneas en línea con los brazos; al ponerse de pie vuelve a subir
  function potencia() {
    const s = R.air && R.air.ra; if (!s) return null;
      const p = s.p, sube = S5((p - 0.55) / 0.4), d = WIND.D, e = WIND.E0, lx = -Math.sin(R.h) * R.s, lz = Math.cos(R.h) * R.s;
    const x = clamp(Math.atan2(lx * e.x + lz * e.z, lx * d.x + lz * d.z) / (Math.PI / 3), -0.55, 0.55), lado = Math.sign(x) || 1;
      // enfrente de su pecho, sin salirse de la ventana
    return { x: lerp(x, lado * 0.5, sube), el: lerp(0.14, 0.95, sube), k: p < 0.3 ? 5.5 : 7, psi: p < 0.24 ? lado * 2.7 : lerp(lado * HP2, lado * 0.45, sube) };
  }
  const giro = A => A.ra ? donde(A.ra, D) : null;
  function cuenta(A, N) {
    let pts = 0; for (const k of A.ras || []) { N.push(CUAL[k][0]); pts += CUAL[k][1]; }
    const s = A.ra; return { pts, mal: s && !s.ya ? s.p > 0.9 ? 0.5 : 9 : 0 };
  }
  const cae = A => { const s = A.ra || A.roza && !A.tf && FIN; R.pasa = s && s.ya ? { k: s.k, p: 0, w: s.k === 1 ? 2 : 1 } : null; if (R.pasa && R.pasa.w === 2) sfxSplash(0.7); };   // cayó de espaldas: le queda media vuelta

  // ---- la figura. La tabla cuelga de los pies: con las rodillas dobladas sube detrás de la espalda
  const TB = e => { const b = 1.12 * e; P0.set(0, 0.2 * e, -0.36 * e); q0.setFromAxisAngle(EX, b); }, P0 = V3();
  // al caer del 313: agachado y tumbado hacia fuera, una mano en la barra y la otra arrastrando por el agua. Luego se levanta y la coge
  const roce = s => s && s.w === 2 ? 1 - S5((s.p - 0.5) / 0.5) : 0;
  const FIN = { k: 1, p: 1, w: 0, ya: true };
  const llega = (s, A) => s.k === 1 && !s.w && s.p > 0.94 && A && R.vy < 0 && A.falta < 0.45 ? 0.8 * (1 - S5((A.falta - 0.03) / 0.4)) : 0;   // ya va bajando la mano
  function arrastra(J, s, a) {
    const k = a || lerp(0.8, 1, S5(s.p / 0.12)) * roce(s), on = (n, x, y, z) => J[n].lerp(v.set(x, y, z), k), m = 0.03 * Math.sin(s.p * 34);
    on('hF', 0.1, 0.5, -0.3); on('hB', -0.1, 0.5, -0.3); on('ch', -0.06, 0.86, -0.56); on('sF', 0.13, 0.92, -0.54); on('sB', -0.25, 0.88, -0.54); on('hd', -0.02, 1.16, -0.5);
    TABF.pies(J, k); J.bar.set(0.14, 1.0, -0.06); J.barK = Math.max(a ? J.barK : 0, k); on('aF', 0.22, 1.0, -0.08); on('aB', -0.56, 0.36 + m, -0.74); J.gB = 1 - 0.8 * k;
    TABF.codo(J.eF, J.sF, J.aF, 1, -0.6, -0.3); TABF.codo(J.eB, J.sB, J.aB, -1, 0.2, -0.3);
  }
  const vuelco = () => roce(R.pasa) * S5(R.pasa.p / 0.16) * -0.42 * R.s;   // lo que se tumba la tabla mientras arrastra la mano
  const G = V3();
  function espuma(s, dt) {
    if (roce(s) < 0.35 || dt <= 0) return; body.localToWorld(G.copy(J.aB)); const y = surfaceH(G.x, G.z, GAME.t), c = Math.cos(R.h) * R.v, z = Math.sin(R.h) * R.v;
    if (G.y > y + 0.4) return;
    for (let i = 0; i < 9; i++) emit(G.x + Math.random() * 0.2 - 0.1, y + 0.05, G.z + Math.random() * 0.2 - 0.1,
      c * 0.35 + Math.random() * 2.4 - 1.2, 1.6 + Math.random() * 2.6, z * 0.35 + Math.random() * 2.4 - 1.2, 0.07 + Math.random() * 0.1, 0.4 + Math.random() * 0.4);
  }
  const previo = (J, A) => { const k = A.roza ? llega(FIN, A) : 0; if (k > 0.01) arrastra(J, FIN, k); };   // cuando el pase acabó muy arriba
  function cuerpo(J, s) {
    if (s.w === 2) { arrastra(J, s); return; }
    const { e, g } = donde(s, D), o = s.w ? 1 - S5(s.p * 3 - 2) : S5(s.p * 6) * (1 - S5(s.q || 0)), pon = (n, x, y, z) => J[n].lerp(v.set(x, y, z), o), gira = Math.sin(Math.PI * clamp(g / TAU, 0, 1)) * (s.w ? 0.5 : 1);
    const dob = Math.max(Math.sin(Math.PI * clamp(Math.abs(D.r) / TAU, 0, 1)), gira * 0.75, s.w ? 0 : 0.9 * tramo(s.p, 0.88, 1));
      // para girar se encoge, y al llegar al agua dobla las rodillas
    const hy = 0.84 - 0.18 * dob, cy = lerp(1.24, 1.3, e) - 0.2 * dob, cz = lerp(-0.13, 0.02, e) + 0.1 * dob, hz = lerp(-0.1, 0.1, e) - 0.1 * dob;
      // tumbado, la espalda arqueada
    pon('hF', 0.1, hy, hz); pon('hB', -0.1, hy, hz); pon('ch', 0, cy, cz); pon('sF', 0.19, cy + 0.05, cz + 0.02); pon('sB', -0.19, cy + 0.05, cz + 0.02);
      pon('hd', 0, cy + 0.32, cz + 0.05 + 0.03 * e + 0.09 * dob);
    J.fw.lerp(v.set(Math.sin(0.55 * gira), 0, Math.cos(0.55 * gira)), o).normalize();   // el cuerpo va por delante de la tabla
    TB(e); for (const n of ['fF', 'fB', 'toeF', 'toeB']) { v.copy(J[n]).applyQuaternion(q0).add(P0); J[n].lerp(v, o); }
    // la barra se queda donde tira la cometa: si él gira, le pasa por el costado y por detrás de la espalda
    const a = g % TAU, det = (1 - Math.cos(a)) / 2, rad = lerp(0.42, 0.25, det) * (1 - 0.6 * e), c = Math.cos(a), si = Math.sin(a);
    J.bar.set(-si * rad, lerp(lerp(1.24, 0.98, det), cy + 0.56, e), lerp(cz * det - 0.02, cz + 0.1, e) + c * rad); J.barK = o;
    const una = s.k === 1 && !s.w, gp = g / Math.PI;   // el 313, a una mano
    let suF = smooth(0.2, 0.32, a / Math.PI) * (1 - smooth(0.82, 0.94, a / Math.PI)); let suB = smooth(1.04, 1.16, a / Math.PI) * (1 - smooth(1.66, 1.8, a / Math.PI));   // la mano que va suelta
    if (una) { suF = tramo(s.p, 0.1, 0.3) * (1 - smooth(0.82, 0.96, gp)); suB = smooth(1.04, 1.18, gp); }
    for (const [H, l, su] of [['aF', 1, suF], ['aB', -1, suB]]) {
      if (l > 0) F.set(0.2, cy - 0.4, cz - 0.2); else F.set(-0.3, cy - 0.2, cz + 0.26);
      if (una) { const u = l > 0 ? 1 - smooth(0.05, 0.6, gp) : tramo(s.p, 0.8, 1); F.lerp(w.set(l * (l > 0 ? 0.22 : 0.44), l > 0 ? cy + 0.12 : cy - 0.5, cz + (l > 0 ? 0.52 : -0.2)), u); }   // pegada al cuerpo: a la espalda a por la barra, o recogida delante
      w.copy(J.bar).add(v.set(l * 0.15 * c, 0, l * 0.15 * si)); w.lerp(F, su); J[H].lerp(w, o);
    }
    TABF.codo(J.eF, J.sF, J.aF, 1, -0.5, -0.4); TABF.codo(J.eB, J.sB, J.aB, -1, -0.5, -0.4); const ba = llega(s, R.air); if (ba > 0.01) arrastra(J, s, ba);
  }
  // la tabla, en su sitio bajo los pies. b: la tabla; c: el cuerpo
  function tabla(b, c, s) {
    if (!s || s.w) { if (b === boardGroup && movida) { b.position.set(0, 0, 0); b.quaternion.identity(); movida = false; } return; }
    if (b === boardGroup) movida = true; TB(donde(s, D).e); b.position.copy(P0).applyQuaternion(c.quaternion);
      b.quaternion.copy(c.quaternion).multiply(q0).multiply(M1Q.copy(c.quaternion).invert());
  }
  const M1Q = new T.Quaternion();
  // la dirección de la barra: cruzada a las líneas, con la roja a su izquierda
  const cruza = (z, o) => { o.set(-z.z, 0, z.x); return o.lengthSq() < 1e-6 ? o.set(1, 0, 0) : o.normalize(); };
  // en el agua, después de caer de espaldas
  function agua(dt) { const s = R.pasa; if (!s) return 0; espuma(s, dt); if (R.state !== 'ride' || (s.p += dt / (s.w === 2 ? ROZA : PASE)) >= 1) { R.pasa = null; return 0;
    } return donde(s, D).g; }

  const net = () => { const s = R.state === 'air' ? R.air && R.air.ra : R.pasa; return s ? [s.k, Math.round(s.p * 100) / 100, s.w || 0] : null; };
  const lee = a => a ? { k: CUAL[a[0]] ? a[0] : 0, p: clamp(a[1], 0, 1), w: a[2] ? a[2] > 1 ? 2 : 1 : 0 } : null;

  return { CUAL, vuelco, minimo, empieza, vuela, giro, potencia, cuenta, cae, previo, cuerpo, tabla, cruza, agua, net, lee };
})();
