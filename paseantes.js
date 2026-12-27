'use strict';
// =====================================================================================
//  LA GENTE DE LOS PASEOS: andando, corriendo, con el perro atado y en bici, por el Paseo del Pantalán, los paseos marítimos, las pasarelas a la playa,
//  la calle peatonal y las aceras. Son inventados. Van por el reloj, así que todos los jugadores los ven en el mismo sitio y no viaja nada por la sala.
//
//  RU son los recorridos ya limpios: puntos cada PASO metros por donde se puede andar. V, los que van por ellos, de un extremo al otro y vuelta.
//  Los de cerca llevan un cuerpo de verdad de los que hay para repartir (CU); los de lejos son un dibujo sencillo que mueve las piernas.
// =====================================================================================
const PASEANTES = (() => {
  const POCOS = IS_MOBILE || FLOJO, PASO = 1.5, NC = POCOS ? 5 : 11, NB = POCOS ? 2 : 4, ND = POCOS ? 2 : 4, CERCA = POCOS ? 42 : 70, LEJOS = POCOS ? 170 : 300, PI = Math.PI;
  const S = { hecho: false, n: 0 }, RU = [], V = [], CU = [], az = n => { const q = Math.sin(n * 127.1 + 3.7) * 43758.5453; return q - Math.floor(q); };

  // =====================================================================================
  //  LOS RECORRIDOS. k: 'pie' o 'bici' · P: la línea · off: a qué lado · cada: metros por persona · acera: solo donde haya acera
  // =====================================================================================
  const pas = L => L.map(([u, v]) => PASEO.at(u, v)), dm = L => Array.from({ length: L.length / 2 }, (_, i) => [L[i * 2] / 10, L[i * 2 + 1] / 10]);
  const carril = Array.from({ length: 55 }, (_, i) => [12 + i * 10, 11.35 + 1.6 * (12 + i * 10) / 555]);
  const QUE = [
    { k: 'pie', P: pas([[-12, -6], [30, -5.9], [92, -5.9], [104, 1.6], [500, 1.6], [588, 2]]), cada: 25, perro: 0.34 },
    { k: 'pie', P: pas([[120, -4.6], [168, -4.6], [171, -9], [172, -30]]), cada: 24, perro: 0.2 },   // por las gradas, a la playa
    { k: 'bici', P: pas(carril), cada: 85 },
    ...[URB.pc, URB.pp].flatMap(P => [{ k: 'pie', P, off: 0, cada: 62, perro: 0.28 }, { k: 'bici', P, off: 2.6, cada: 260 }]),
    ...URB.acc.map(P => ({ k: 'pie', P, cada: 45, perro: 0.15 })),
    { k: 'pie', P: [[-1202.6, 96], [-1208.3, 165]], cada: 20, perro: 0.2 },
    ...['canet', 'centro', 'nautico', 'puerto'].map(n => ({ k: 'pie', P: dm(RUTAS[n]), off: 6, cada: 95, perro: 0.25, acera: true })),
  ];
  const LADOS = [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, 3, -3];
  function* limpia() {   // poco a poco, para no dar un tirón
    let id = 0;
    for (const q of QUE) {
      let T_ = null, l0 = 0;
      const cierra = () => {
        if (T_ && T_.length > 12) {
          const P = T_.map((p, i) => {   // se redondea el camino
            let x = 0, z = 0, n = 0;
            for (let j = Math.max(0, i - 2); j <= Math.min(T_.length - 1, i + 2); j++, n++) {
              x += T_[j][0];
              z += T_[j][1];
            }
            return [x / n, z / n];
          });
          const L = (P.length - 1) * PASO, r = { P, L, k: q.k };
          RU.push(r);
          for (let i = 0; i < Math.max(1, Math.round(L / q.cada)); i++, id++) {
            const c = az(id + 0.5), bici = q.k === 'bici', corre = !bici && c > 0.9, perro = !bici && !corre && az(id + 0.2) < (q.perro || 0);
            V.push({ id, r, bici, perro, v: bici ? 3 + 1.8 * c : corre ? 2.7 : 1.02 + 0.4 * c, f: az(id + 0.7) * 2 * L, x: 0, z: 0, a: 0, d: 9e9, cu: null, ev: 0 });
          }
        }
        T_ = null;
        l0 = 0;
      };
      let i = 0;
      for (const o of along(q.P, PASO, q.off || 0)) {
        const nx = -Math.sin(o.a), nz = Math.cos(o.a), va = l => {
          const x = o.x + nx * l, z = o.z + nz * l;
          return (!q.acera || URB.cls(x, z) === 2) && canWalk(x, z) && canWalk(x + nx * 0.5, z + nz * 0.5) && canWalk(x - nx * 0.5, z - nz * 0.5) && groundH(x, z) > 0.35;
        };
        const l = LADOS.map(k => l0 + k).filter(k => Math.abs(k) < 4.5).find(va);
        if (l === undefined) cierra();
        else {
          l0 = l;
          (T_ ||= []).push([o.x + nx * l, o.z + nz * l]);
        }
        if (++i % 6 === 0) yield;
      }
      cierra();
    }
  }
  function donde(w, t, o) {   // dónde le toca estar: de un extremo al otro, cada uno por su derecha
    const { P, L } = w.r, q = (((w.f + w.v * t) % (2 * L)) + 2 * L) % (2 * L), ida = q < L, s = ida ? q : 2 * L - q, i = Math.min(P.length - 2, s / PASO | 0), u = s / PASO - i, a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const dx = (b[0] - a[0]) / l * (ida ? 1 : -1), dz = (b[1] - a[1]) / l * (ida ? 1 : -1), m = 0.45 * Math.min(1, s / 3, (L - s) / 3) + w.ev;
    o.x = lerp(a[0], b[0], u) - dz * m;
    o.z = lerp(a[1], b[1], u) + dx * m;
    o.dx = dx;
    o.dz = dz;
    return o;
  }

  // =====================================================================================
  //  LA BICI: mira a +X, con la rueda de atrás en −0,52 y la de delante en 0,52
  // =====================================================================================
  const { cil, bar } = COCHES, NG = 0x1c1e20, AC = 0xb4babd, mv = MAT(0xffffff, 0.45, 0.25, { vertexColors: true }), RB = 0.33;
  const rueda = mergeParts([[new T.TorusGeometry(RB - 0.02, 0.02, 8, 30), NG], [new T.TorusGeometry(RB - 0.045, 0.009, 6, 30), AC], [cil(0.022, 0.09, 10), AC, [0, 0, 0], [PI / 2, 0, 0]],
    ...Array.from({ length: 9 }, (_, i) => [new T.BoxGeometry(2 * RB - 0.08, 0.004, 0.004), AC, [0, 0, 0], [0, 0, i * PI / 9]])]);
  const biela = mergeParts([[cil(0.085, 0.008, 20), AC, [0, 0, 0.05], [PI / 2, 0, 0]], ...[1, -1].flatMap(s => [[new T.BoxGeometry(0.17, 0.022, 0.014), AC, [s * 0.085, 0, s * 0.075]], [new T.BoxGeometry(0.09, 0.02, 0.09), NG, [s * 0.17, 0, s * 0.13]]])]);
  const cuadro = c => {
    const E = [-0.09, 0.3, 0], A = [-0.24, 0.8, 0], D = [0.35, 0.82, 0], T0 = [0.38, 0.72, 0], RT = [-0.52, RB, 0], RD = [0.52, RB, 0];
    const P = [bar(E, A, 0.018, c), bar(E, T0, 0.02, c), bar(A, D, 0.017, c), bar(D, T0, 0.022, c), bar(A, [-0.27, 0.9, 0], 0.013, AC), bar(D, [0.33, 1.0, 0], 0.014, AC), bar([0.33, 1.0, 0], [0.4, 1.03, 0], 0.013, AC),
      bar([0.4, 1.03, -0.12], [0.4, 1.03, 0.12], 0.012, AC), [cil(0.07, 0.25, 12), NG, [-0.27, 0.93, 0], [0, 0, PI / 2], [0.6, 1, 1.1]], [new T.BoxGeometry(0.3, 0.015, 0.13), AC, [-0.52, 0.72, 0]], [new T.BoxGeometry(0.03, 0.04, 0.06), 0xc8241c, [-0.68, 0.7, 0]],
      [cil(0.035, 0.05, 12), 0xf4f1df, [0.45, 0.9, 0], [0, 0, PI / 2]]];
    for (const s of [1, -1]) P.push(bar(E, [RT[0], RT[1], s * 0.05], 0.01, c), bar(A, [RT[0], RT[1], s * 0.05], 0.009, c), bar([T0[0], T0[1], s * 0.03], [RD[0], RD[1], s * 0.05], 0.013, c), bar([0.4, 1.03, s * 0.12], [0.33, 1.05, s * 0.28], 0.013, NG));
    return mergeParts(P);
  };
  function bici(c) {
    const g = new T.Group(), m = (q, x, y) => {
      const o = new T.Mesh(q, mv);
      o.position.set(x, y, 0);
      o.castShadow = !IS_MOBILE;
      g.add(o);
      return o;
    };
    m(cuadro(c), 0, 0);
    return Object.assign(g, { ru: [m(rueda, -0.52, RB), m(rueda, 0.52, RB)], bi: m(biela, -0.09, 0.3) });
  }
  const COLB = [0x2f8f86, 0xc4552a, 0xe6e3da, 0x2b4f8c];
  function piernas(p, a, b) {   // la postura de quien pedalea; p: la vuelta que llevan los pedales
    for (const [H, K, F, To, s] of [[J.hF, J.kF, J.fF, J.toeF, -1], [J.hB, J.kB, J.fB, J.toeB, 1]]) {   // +X del cuerpo cae en −Z de la bici
      const z = -0.09 + s * 0.17 * Math.cos(p), y = 0.3 - s * 0.17 * Math.sin(p);
      H.set(-s * 0.09, 1.0, -0.25);
      F.set(-s * 0.12, y + 0.1, z - 0.05);
      kneeIK(H, F, a, b, K);
      To.set(-s * 0.13, y + 0.03, z + 0.1);
    }
    const w = 0.012 * Math.sin(p);
    J.ch.set(w, 1.41, 0.0);
    J.hd.set(w, 1.67, 0.08);
    J.fw.set(0, -0.15, 1).normalize();
    for (const [A, E, S_, s] of PARM) {
      J[S_].set(w + s * 0.19, 1.42, 0.03);
      J[A].set(s * 0.25, 1.09, 0.34);
      psElb(J[E], J[S_], J[A], s, 0.09, -0.05, -0.02);
    }
    J.gF = J.gB = 0.85;
  }
  function pedalea(f, dt, t) {
    const h = f.h, B = f.bici;
    for (const r of B.ru) r.rotation.z = -f.rod;
    B.bi.rotation.z = -f.ped;
    piernas(f.ped, h.thigh || 0.43, h.shin || 0.43);
    f.inn.position.set(f.x, groundH(f.x, f.z), f.z);
    f.inn.rotation.set(0, -f.a, 0, 'YXZ');
    f.inn.updateMatrixWorld(true);
    poseHuman(h, J);
  }

  // =====================================================================================
  //  LOS CUERPOS QUE SE REPARTEN
  // =====================================================================================
  const TOP = [[0.75, 0.74, 0.7], [0.05, 0.12, 0.22], [0.42, 0.06, 0.05], [0.5, 0.36, 0.08], [0.05, 0.2, 0.14], [0.03, 0.03, 0.035], [0.3, 0.42, 0.55], [0.55, 0.22, 0.12]], BOT = [[0.06, 0.08, 0.14], [0.03, 0.03, 0.035], [0.3, 0.25, 0.17], [0.13, 0.17, 0.25], [0.35, 0.35, 0.33]];
  const PELO = [[0.02, 0.014, 0.01], [0.09, 0.05, 0.028], [0.25, 0.16, 0.07], [0.32, 0.31, 0.3]], CARA = ['pol1', 'nico', 'pol2', 'leo', 'pol3', 'kai', 'pol4'], RZ = ['dorado', 'choco', 'tri', 'canela', 'negro', 'collie', 'chico', 'pastor'];
  const atado = MAT(0x23262a, 0.8), DOG = [], correa = new T.CylinderGeometry(0.006, 0.006, 1, 5);
  function nace(i) {
    const c = az(i + 40.3), f = psBuild({ k: 'bot', x: 0, z: 0, h: 0, top: TOP[(i * 3 + 1) % TOP.length], bot: BOT[(i * 2) % BOT.length], face: CARA[i % CARA.length], src: i % 2 ? 'leo' : 'kai', hair: PELO[(i * 7) % 4],
      ...(c > 0.72 ? { gorra: [0x23303f, 0xe8e4d8, 0x8c2a22][i % 3] } : {}), sz: [0.94 + 0.09 * c, 0.95 + 0.1 * az(i + 9)], pose: conPerro });
    if (!f) return false;
    f.esBici = i % 4 === 2 && CU.filter(q => q.esBici).length < NB;
    if (f.esBici) f.inn.add(f.bici = bici(COLB[f.col = CU.length % 4]));
    f.inn.visible = false;
    if (POCOS) f.inn.traverse(o => { o.castShadow = false; });
    CU.push(f);
    return true;
  }
  function conPerro(f) {   // la mano de la correa, un poco adelantada
    if (!f.dog) return;
    J.aB.set(-0.27, 0.98, 0.2);
    psElb(J.eB, J.sB, J.aB, -1, 0.07, -0.04, -0.08);
    J.gB = 1;
  }
  function reparte() {   // a los más cercanos, un cuerpo de los suyos
    const cx = camera.position.x, cz = camera.position.z;
    for (const w of V) {
      donde(w, S.t, w);
      w.d = Math.hypot(w.x - cx, w.z - cz);
      if (w.no && S.n > w.no && w.d > CERCA) w.no = 0;
      if (w.cu && w.d > CERCA * 1.18) suelta(w);
    }
    if (CU.length < NC && V.some(w => w.d < (S.n % 24 ? 25 : 160) && !w.cu) && (RIDERS.kai || RIDERS.leo)) nace(CU.length);
    for (const w of V.filter(q => q.d < CERCA && !q.cu && !q.no).sort((a, b) => a.d - b.d)) {
      let f = CU.find(q => !q.w && q.esBici === w.bici);
      if (!f) {   // si no queda, el que esté bastante más lejos deja el suyo
        const m = CU.filter(q => q.w && q.esBici === w.bici).sort((a, b) => b.w.d - a.w.d)[0];
        if (!m || m.w.d < w.d + 12) continue;
        suelta(m.w);
        f = m;
      }
      w.cu = f;
      Object.assign(f, { w, x: w.x, z: w.z, a: Math.atan2(w.dz, w.dx), sp: w.v, ped: w.id, rod: 0, dog: null, qx: 0, qz: 0 });
      f.ride = w.bici ? pedalea : null;
      f.inn.visible = true;
      if (w.perro) ata(f, w);
    }
  }
  function ata(f, w) {
    let d = DOG.find(q => !q.de);
    if (!d) {
      if (DOG.length >= ND) return;
      d = PERROS.perro(RZ[DOG.length % RZ.length], { feliz: 0.7 });
      d.co_ = new T.Mesh(correa, atado);
      scene.add(d.co_);
      DOG.push(d);
    }
    Object.assign(d, { de: w, x: f.x + w.dx - w.dz * 0.4, z: f.z + w.dz + w.dx * 0.4, a: f.a, sp: w.v });
    d.o.visible = d.co_.visible = true;
    f.dog = d;
  }
  function suelta(w) {
    const f = w.cu;
    w.cu = null;
    if (!f) return;
    f.w = null;
    f.inn.visible = false;
    if (f.dog) {
      f.dog.de = null;
      f.dog.o.visible = f.dog.co_.visible = false;
      f.dog = null;
    }
  }

  // =====================================================================================
  //  LOS DE LEJOS
  // =====================================================================================
  const cp = (r, l) => new T.CapsuleGeometry(r, l, 2, 6), PIEL = 0xb98a68, OSC = 0x2a303a, pierna = (s, k) => [cp(0.075, 0.66), OSC, [s * 0.19 * k, 0.45, s * 0.09], [0, 0, s * 0.27 * k]];
  const camisa = mergeParts([[cp(0.18, 0.34), 0xffffff, [0, 1.16, 0]]]), cuerpo = k => mergeParts([pierna(1, k), pierna(-1, k), [new T.SphereGeometry(0.115, 8, 6), PIEL, [0, 1.6, 0]], [new T.SphereGeometry(0.12, 8, 6), 0x2a1c14, [-0.02, 1.63, 0]],
    ...[1, -1].map(s => [cp(0.045, 0.46), PIEL, [-s * 0.12 * k, 1.1, s * 0.23], [0, 0, -s * 0.25 * k]])]);
  const enBici = mergeParts([[cuadro(0x3a6f8c), 0xffffff], ...[-0.52, 0.52].map(x => [new T.TorusGeometry(RB - 0.02, 0.02, 5, 16), NG, [x, RB, 0]]), [cp(0.075, 0.6), OSC, [-0.1, 0.72, 0.1], [0, 0, 0.35]], [cp(0.075, 0.5), OSC, [-0.05, 0.75, -0.1], [0, 0, 0.75]],
    [new T.SphereGeometry(0.115, 8, 6), PIEL, [0.05, 1.68, 0]], [new T.SphereGeometry(0.12, 8, 6), 0x2a1c14, [0.02, 1.71, 0]], ...[1, -1].map(s => [cp(0.04, 0.4), PIEL, [0.2, 1.24, s * 0.22], [0, 0, 0.85]])]), camB = mergeParts([[cp(0.17, 0.34), 0xffffff, [-0.12, 1.24, 0], [0, 0, -0.3]]]);
  const canino = mergeParts([[cp(0.11, 0.36), 0x9a6f3e, [0, 0.42, 0], [0, 0, PI / 2]], [new T.SphereGeometry(0.1, 8, 6), 0x9a6f3e, [0.34, 0.56, 0]], ...[-1, 1].flatMap(s => [-0.2, 0.2].map(x => [cp(0.03, 0.28), 0x8a6236, [x + s * 0.05, 0.18, s * 0.06], [0, 0, s * 0.2]]))]);
  const O = new T.Object3D(), C = new T.Color(), COL = [0xd8d4c8, 0x2f4a6e, 0x9c3a2c, 0xc99a2e, 0x3d6b4c, 0x2a2c30, 0x86a4bd, 0xc4703c], ML = MAT(0xffffff, 0.8, 0, { vertexColors: true }), NL = 160;
  const IM = [camisa, cuerpo(1), cuerpo(0.25), camB, enBici, canino].map(g => {
    const m = new T.InstancedMesh(g, ML, NL);
    m.count = 0;
    m.frustumCulled = false;
    m.visible = false;
    scene.add(m);
    return m;
  });
  function lejos() {
    const N = [0, 0, 0, 0, 0, 0], pon = (k, c) => {
      if (N[k] >= NL) return;
      IM[k].setMatrixAt(N[k], O.matrix);
      IM[k].setColorAt(N[k]++, C.set(c));
    };
    for (const w of V) {
      if (w.cu || w.no || w.d > LEJOS) continue;
      donde(w, S.t, w);
      O.position.set(w.x, groundH(w.x, w.z), w.z);
      O.rotation.set(0, -Math.atan2(w.dz, w.dx), 0);
      O.updateMatrix();
      pon(w.bici ? 3 : 0, COL[w.id % COL.length]);
      pon(w.bici ? 4 : Math.sin((S.t * w.v * 4.4 + w.id) % TAU) > 0 ? 1 : 2, 0xffffff);
      if (!w.perro) continue;
      O.position.x += w.dx * 0.9 - w.dz * 0.4;
      O.position.z += w.dz * 0.9 + w.dx * 0.4;
      O.updateMatrix();
      pon(5, 0xffffff);
    }
    IM.forEach((m, k) => {
      m.count = N[k];
      m.visible = N[k] > 0;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    });
  }

  // =====================================================================================
  //  CADA FOTOGRAMA
  // =====================================================================================
  const p0 = {}, ma = V3(), mb = V3();
  function tira(f, vx, vz) {   // el de la bici, al suelo: la suya queda tumbada y se puede coger (aparcados.js)
    const w = f.w, { x, z, a } = f, c = APARCADOS.bici(x, z, a, f.col);
    if (!c) return;
    suelta(w);
    w.no = S.n + 5400;   // ese no vuelve a pasar en un buen rato
    c.quien = w.id % 7;
    TR.tira(c, vx, vz);
  }
  function coche(f, w, dt) {   // tu coche contra uno que va en bici: si es fuerte, lo tira (true); si no, lo echa a un lado
    if (WK.ph !== 'drive' || CAR.K.ski || Math.abs(CAR.x - f.x) > 6 || Math.abs(CAR.z - f.z) > 6) return false;
    const [a, b] = carLocal(f.x, f.z), L = CAR.K.l + 0.6, W = CAR.K.w + 0.35;
    if (Math.abs(a) > L || Math.abs(b) > W) return false;
    const vx = Math.cos(CAR.vh) * CAR.v, vz = Math.sin(CAR.vh) * CAR.v;
    if (Math.abs(CAR.v) > 3 && Math.hypot(vx - p0.dx * f.sp, vz - p0.dz * f.sp) > 4.5) {
      tira(f, vx * 0.8, vz * 0.8);
      CAR.v *= 0.93;
      return true;
    }
    const m = (b < 0 ? -1 : 1) * Math.min(W - Math.abs(b), 9 * dt);
    f.qx -= Math.sin(CAR.h) * m;
    f.qz += Math.cos(CAR.h) * m;
    return false;
  }
  function anda(f, dt, t) {
    const w = f.w, l = w.bici ? 5 : 2.6;
    donde(w, S.t, p0);
    const rx = R.x - f.x, rz = R.z - f.z, de = rx * p0.dx + rz * p0.dz, la = rz * p0.dx - rx * p0.dz;   // si estás en medio, se aparta
    const quita = GAME.running && de > -0.6 && de < l && Math.abs(la - 0) < 0.85 && !inCar() ? (la > 0 ? -1 : 1) * 0.95 : 0;
    w.ev += (quita - w.ev) * amort(dt, quita ? 4 : 1.2);
    if (w.bici && coche(f, w, dt)) return;
    const q = w.bici ? null : TR.esquiva(f, dt), k = amort(dt, 8), x0 = f.x, z0 = f.z, v = q ? 1 : 1 - amort(dt, 0.9);
    if (q) { f.x += q[0]; f.z += q[1]; f.qx += q[0]; f.qz += q[1]; }   // lo que se ha apartado de un coche, y vuelve poco a poco
    f.qx *= v;
    f.qz *= v;
    f.x += (p0.x + f.qx - f.x) * k;
    f.z += (p0.z + f.qz - f.z) * k;
    f.a += angDiff(f.a, Math.atan2(p0.dz, p0.dx)) * amort(dt, 5);
    f.sp += (Math.min(6, Math.hypot(f.x - x0, f.z - z0) / Math.max(dt, 0.001)) - f.sp) * amort(dt, 6);
    f.rod += f.sp * dt / RB;
    if (f.sp > 1.2) f.ped += f.sp * dt / 1.05;
    psPose(f, dt, t);
    const d = f.dog;
    if (!d) return;
    PERROS.anda(d, [f.x + p0.dx * 1.15 + p0.dz * 0.45, f.z + p0.dz * 1.15 - p0.dx * 0.45], w.v + 0.8, dt, 0.25);   // a su izquierda, medio paso por delante
    PERROS.posa(d, dt, t);
    d.cz.getWorldPosition(ma);
    if (f.h.knuckR) f.h.knuckR.getWorldPosition(mb);
    else mb.set(f.x, groundH(f.x, f.z) + 0.95, f.z);
    d.co_.position.copy(ma).add(mb).multiplyScalar(0.5);
    d.co_.scale.set(1, ma.distanceTo(mb), 1);
    d.co_.quaternion.setFromUnitVectors(UP, mb.sub(ma).normalize());
  }
  let gen = null;
  function tick(dt, t) {
    S.n++;
    S.t = Date.now() / 1000 % 86400;
    if (!S.hecho) {
      if (!GAME.running) return;
      gen ||= limpia();
      const t0 = performance.now();
      while (performance.now() - t0 < (TELON.puesto() ? 20 : 1.5)) if (gen.next().done) {
        S.hecho = true;
        break;
      }
    }
    if (S.n % 12 === 0) reparte();
    if (S.n % (POCOS ? 4 : 2) === 0) lejos();
    if (dt > 0) for (const f of CU) if (f.w) anda(f, dt, t);
  }
  return { S, RU, V, CU, DOG, IM, tick, donde, tira, bici, piernas, COLB };
})();
window.__PAS = PASEANTES;
