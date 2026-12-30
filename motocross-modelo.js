'use strict';
// =====================================================================================
//  LAS MOTOS DE MOTOCROSS, su forma: chasis, motor, plásticos con dorsal, ruedas de tacos con radios y suspensión larga que se mueve.
//  Cómo se conducen, saltan y hacen trucos está en motocross.js. Se hacen con las piezas de coches.js (COCHES).
//  Medidas en metros: x hacia delante, y hacia arriba, z a la derecha; el cero, en el suelo y entre los dos ejes.
// =====================================================================================
const MXMOD = (() => {
  const { rb, bar, cil, poli, dec, mB, MZ } = COCHES, NM = IS_MOBILE;
  const NEG = 0x16181a, GOMA = 0x1d1c1b, ALU = 0xaeb4b8, GRIS = 0x4a4e52, TIT = 0x9c8f80, BLA = 0xf4f3ee;
  const DEL = [0.76, 0.35], TRA = [-0.75, 0.335], EJE = [0.4, 1.0], CAIDA = 0.469, PIV = [-0.14, 0.42];   // ruedas, dirección, su caída y el basculante

  // ---- la rueda: goma con tacos en tres filas, aro de color, radios y buje
  function rueda(r, w, aro) {
    const P = [], n = NM ? 20 : 28, r0 = r - w * 0.5 - 0.012;
    P.push([new T.TorusGeometry(r0, w * 0.5, 8, 28), GOMA], [new T.TorusGeometry(r0 - w * 0.42, w * 0.17, 6, 28), aro]);
    for (let i = 0; i < n; i++) {
      for (const [z, a, h] of [[0, 0, 0.022], [-w * 0.36, 0.5, 0.02], [w * 0.36, 0.5, 0.02]]) {
        const q = ((i + a) / n) * TAU, d = r0 + w * (z ? 0.36 : 0.5) + h * 0.3;
        P.push([new T.BoxGeometry(h, r * 0.1, w * (z ? 0.24 : 0.34)), 0x242322, [Math.cos(q) * d, Math.sin(q) * d, z], [0, 0, q]]);
      }
    }
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU, s = i % 2 ? 1 : -1, b = a + 0.3 * (i % 4 < 2 ? 1 : -1), R1 = r0 - w * 0.45;
      P.push(bar([Math.cos(b) * 0.035, Math.sin(b) * 0.035, s * 0.035], [Math.cos(a) * R1, Math.sin(a) * R1, 0], 0.0028, 0xd4d8da, 4));
    }
    P.push([cil(0.04, w * 0.9, 12), GRIS, [0, 0, 0], MZ], [cil(0.012, w * 2, 8), ALU, [0, 0, 0], MZ], [cil(r * 0.36, 0.005, 24), ALU, [0, 0, -0.055], MZ]);
    return mergeParts(P);
  }
  // unas piezas pensadas en su sitio de la moto, pasadas al grupo que gira en (x, y) con esa inclinación
  const lleva = (P, [x, y], a) => {
    const g = mergeParts(P);
    g.translate(-x, -y, 0);
    g.rotateZ(-a);
    return g;
  };
  const punto = ([x, y], [a, b], g) => {
    const u = x - a, v = y - b, c = Math.cos(g), s = Math.sin(g);
    return [u * c + v * s, -u * s + v * c, 0];
  };
  const LADOS = [-1, 1];
  const BRILLO = new T.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.36, clearcoat: 0.6, clearcoatRoughness: 0.2,
    side: T.DoubleSide });   // los plásticos y el casco

  function chasis() {
    const N = [
      // motor: cárter, cilindro, culata y tapas
      [rb(0.36, 0.23, 0.22, 0.06), GRIS, [0.04, 0.42, 0]], [rb(0.15, 0.25, 0.15, 0.02), ALU, [0.14, 0.62, 0], [0, 0, -0.2]],
      [rb(0.18, 0.1, 0.17, 0.02), 0x2c2f33, [0.17, 0.77, 0], [0, 0, -0.2]], [cil(0.088, 0.03, 20), 0x6b6f73, [0.0, 0.43, 0.125], MZ],
      [cil(0.066, 0.03, 20), 0x6b6f73, [0.08, 0.42, -0.125], MZ],
      [rb(0.44, 0.02, 0.2, 0.008), NEG, [0.07, 0.29, 0]],
      // cuna, tubo delantero y subchasis
      bar([0.41, 0.87, 0], [0.28, 0.34, 0], 0.022, ALU), [rb(0.1, 0.13, 0.1, 0.02), ALU, [0.4, 0.94, 0], [0, 0, 0.47]],
      // amortiguador con su muelle
      bar([-0.18, 0.76, 0], [-0.3, 0.42, 0], 0.018, 0x2c2f33), ...[0, 1, 2, 3, 4, 5].map(i => [new T.TorusGeometry(0.036, 0.008, 6, 14), 0xf0c419,
        [-0.2 - i * 0.015, 0.7 - i * 0.042, 0], [Math.PI / 2, 0.35, 0]]),
      // asiento de tacto antideslizante, más oscuro que los plásticos
      [poli([[0.2, 0.985], [0.02, 0.955], [-0.32, 0.935], [-0.76, 0.985], [-0.78, 0.94], [-0.32, 0.86], [0.12, 0.88]], 0.17, 0.035), 0x202226],
      [cil(0.034, 0.03, 14), NEG, [0.29, 1.035, 0], [0, 0, 0.1]],
    ];
    for (const s of LADOS) {
      N.push(bar([0.4, 0.95, s * 0.03], [-0.12, 0.45, s * 0.1], 0.026, ALU), bar([0.28, 0.34, s * 0.02], [-0.14, 0.31, s * 0.09], 0.016, ALU),
        bar([0, 0.86, s * 0.075], [-0.68, 0.9, s * 0.06], 0.011, NEG), bar([-0.14, 0.52, s * 0.085], [-0.58, 0.88, s * 0.062], 0.011, NEG),
        [rb(0.05, 0.25, 0.1, 0.01), 0x33373b, [0.32, 0.73, s * 0.1], [0, 0, 0.1]],
        bar([-0.1, 0.4, s * 0.1], [-0.1, 0.4, s * 0.25], 0.012, ALU), [rb(0.07, 0.016, 0.1, 0.005), GRIS, [-0.1, 0.405, s * 0.2]]);
    }
    // el escape: sale por delante del cilindro, rodea el motor por la derecha y acaba en el silencioso
    const curva = new T.CatmullRomCurve3([[0.22, 0.7, 0.02], [0.33, 0.66, 0.06], [0.34, 0.52, 0.1], [0.2, 0.52, 0.155], [-0.06, 0.64, 0.16],
      [-0.34, 0.75, 0.15]].map(p => V3(...p)));
    N.push([new T.TubeGeometry(curva, 26, 0.02, 8), TIT], bar([-0.36, 0.755, 0.145], [-0.76, 0.87, 0.15], 0.042, 0x8d9296, 14),
      bar([-0.74, 0.865, 0.15], [-0.83, 0.89, 0.152], 0.03, NEG, 14), bar([-0.34, 0.75, 0.145], [-0.39, 0.764, 0.146], 0.046, NEG, 14));
    return mergeParts(N);
  }
  function plasticos(A, B) {
    const P = [[poli([[0.4, 0.99], [0.27, 1.045], [0.1, 0.99], [0.08, 0.82], [0.34, 0.77]], 0.19, 0.04), B],
      [poli([[-0.44, 0.9], [-0.76, 0.95], [-1.08, 1.04], [-1.1, 1.02], [-0.78, 0.915], [-0.46, 0.85]], 0.2, 0.008), A]];
    for (const s of LADOS) {
      P.push([poli([[0.45, 0.96], [0.5, 0.82], [0.36, 0.6], [0.24, 0.58], [0.1, 0.8], [0.12, 0.95], [0.3, 1.0]], 0.022, 0.008), A, [0, 0, s * 0.155]],
        [poli([[0.44, 0.93], [0.46, 0.84], [0.33, 0.64], [0.27, 0.66], [0.3, 0.8]], 0.012, 0.004), B, [0, 0, s * 0.172]],
        [poli([[-0.08, 0.87], [-0.7, 0.935], [-0.64, 0.82], [-0.34, 0.63], [-0.14, 0.67]], 0.018, 0.006), BLA, [0, 0, s * 0.118]],
        [poli([[-0.62, 0.93], [-0.98, 1.005], [-0.99, 0.975], [-0.66, 0.86]], 0.014, 0.005), A, [0, 0, s * 0.1]]);
    }
    return mergeParts(P);
  }
  // lo que gira con el manillar: horquilla, guardabarros, dorsal y manillar con su protector
  function direccion(A, B) {
    const en = (t, z) => [DEL[0] - t * 0.452, DEL[1] + t * 0.892, z], P = [], N = [];
    P.push(
      [poli([[0.44, 0.87], [0.64, 0.905], [0.9, 0.87], [1.17, 0.755], [1.18, 0.735], [0.9, 0.845], [0.64, 0.875], [0.44, 0.84]], 0.17, 0.006), A],
      [rb(0.016, 0.24, 0.21, 0.007), BLA, [0.545, 1.07, 0], [0, 0, 0.42]], [rb(0.05, 0.05, 0.2, 0.02), B, [0.375, 1.2, 0]]);
    for (const s of LADOS) {
      N.push(bar(en(0.84, s * 0.095), en(0.36, s * 0.095), 0.027, 0xc9a437, 12), bar([0.375, 1.09, s * 0.05], [0.375, 1.17, s * 0.06], 0.014, GRIS),
        bar([0.375, 1.17, 0], [0.375, 1.17, s * 0.12], 0.012, NEG), bar([0.375, 1.17, s * 0.12], [0.345, 1.235, s * 0.21], 0.012, NEG),
        bar([0.345, 1.235, s * 0.21], [0.305, 1.24, s * 0.41], 0.012, NEG), bar([0.323, 1.24, s * 0.29], [0.305, 1.24, s * 0.415], 0.018, B),
        bar([0.39, 1.235, s * 0.27], [0.37, 1.23, s * 0.4], 0.005, ALU, 5));
      P.push([rb(0.02, 0.09, 0.13, 0.008), A, [0.4, 1.235, s * 0.35], [0, s * -0.15, 0]]);
    }
    for (const t of [0.82, 0.62]) N.push([rb(0.1, 0.035, 0.25, 0.012), GRIS, en(t, 0), [0, 0, CAIDA]]);
    const M = [];   // lo que sube y baja con la rueda: las barras cromadas y sus protectores
    for (const s of LADOS) {
      M.push(bar(en(0.46, s * 0.095), en(0, s * 0.095), 0.02, 0xd9dcde, 10), bar(en(0.05, s * 0.095), en(-0.04, s * 0.095), 0.03, GRIS, 10));
    }
    const G = LADOS.map(s => [rb(0.035, 0.3, 0.05, 0.012), A, [...en(0.2, s * 0.108)].map((v, i) => v + (i ? 0 : 0.026)), [0, 0, CAIDA]]);
    return { P: lleva(P, EJE, CAIDA), N: lleva(N, EJE, CAIDA), M: lleva([...M, ...G], EJE, CAIDA) };
  }
  function basculante() {
    const d = [TRA[0] - PIV[0], TRA[1] - PIV[1]];
    const N = [[cil(0.11, 0.006, 24), ALU, [d[0], d[1], 0.07], MZ], [cil(0.1, 0.008, 24), 0x8b7a3a, [d[0], d[1], -0.075], MZ]];
    for (const s of LADOS) N.push(bar([0, 0, s * 0.085], [d[0], d[1], s * 0.09], 0.024, ALU));
    for (const [a, b] of [[0.045, 0.1], [-0.045, -0.1]]) N.push(bar([0.1, a, -0.085], [d[0], d[1] + b, -0.082], 0.007, 0x8b7a3a, 5));   // la cadena
    return mergeParts(N);
  }
  const numero = (n, c) => dec(128, 128, (x, w, h) => {
    x.fillStyle = c;
    x.font = '900 100px Impact, Arial';
    x.fillText(n, w / 2, h / 2 + 4, w - 8);
  });

  const COL = [{ A: 0xe4571b, B: 0x1c2f52, aro: 0x1c1d20, n: '7' }, { A: 0x1f9e4b, B: 0x17191b, aro: 0xd8b42a, n: '21' }];
  function haz(i) {
    const { A, B, aro, n } = COL[i], [g, eje, dir, bajo, bas] = [0, 0, 0, 0, 0].map(() => new T.Group()), wheels = [], mP = BRILLO;
    const D = direccion(A, B), pone = (en, geo, m) => {
      const o = new T.Mesh(geo, m);
      o.castShadow = true;
      en.add(o);
      return o;
    };
    pone(g, chasis(), mB);
    pone(g, plasticos(A, B), mP);
    eje.position.set(EJE[0], EJE[1], 0);
    eje.rotation.z = CAIDA;
    pone(dir, D.P, mP);
    pone(dir, D.N, mB);
    pone(bajo, D.M, mB);
    dir.add(bajo);
    eje.add(dir);
    g.add(eje);
    bas.position.set(PIV[0], PIV[1], 0);
    pone(bas, basculante(), mB);
    g.add(bas);
    wheels.push(pone(bajo, rueda(0.35, 0.085, aro), mB), pone(bas, rueda(0.335, 0.115, aro), mB));
    wheels[0].position.set(...punto(DEL, EJE, CAIDA));
    wheels[1].position.set(TRA[0] - PIV[0], TRA[1] - PIV[1], 0);
    // los dorsales: a los lados y delante
    const mN = numero(n, '#15171a'), pl = (en, w, x, y, z, ry, rz = 0) => {
      const o = new T.Mesh(new T.PlaneGeometry(w, w), mN);
      o.position.set(x, y, z);
      o.rotation.set(0, ry, rz, 'ZYX');
      en.add(o);
    };
    pl(g, 0.2, -0.4, 0.79, 0.1285, 0);
    pl(g, 0.2, -0.4, 0.79, -0.1285, Math.PI);
    pl(dir, 0.18, ...punto([0.555, 1.075], EJE, CAIDA), Math.PI / 2, 0.42 - CAIDA);
    // la pata de cabra, para cuando no la lleva nadie y no está en su caballete
    const pata = pone(g, mergeParts([bar([-0.08, 0.34, -0.11], [-0.14, 0.02, -0.3], 0.011, ALU),
      [rb(0.06, 0.012, 0.05, 0.004), NEG, [-0.14, 0.012, -0.305]]]), mB);
    pata.visible = false;
    scene.add(g);
    // sus: cuánto está comprimida (+) o estirada (−) la suspensión, en metros [delante, detrás]
    const sus = [0, 0];
    return { g, wheels, pata, sus, cross: true, dress(st, spin) {
      dir.rotation.y = -st;
      bajo.position.y = sus[0] / 0.892;
      bas.rotation.z = -sus[1] / 0.61;
      wheels[0].rotation.z = -spin - CAIDA;
      wheels[1].rotation.z = -spin * 1.045;
    } };
  }
  // el caballete del aparcamiento: una caja de aluminio debajo del motor
  function caballete(x, y, z, h) {
    const P = [[rb(0.36, 0.03, 0.3, 0.01), NEG, [0, 0.262, 0]]];
    for (const a of LADOS) for (const b of LADOS) P.push(bar([a * 0.14, 0.255, b * 0.12], [a * 0.21, 0, b * 0.19], 0.012, ALU, 6));
    for (const a of LADOS) P.push(bar([a * 0.19, 0.07, -0.17], [a * 0.19, 0.07, 0.17], 0.01, ALU, 6));
    const o = new T.Mesh(mergeParts(P), mB);
    o.position.set(x, y, z);
    o.rotation.y = -h;
    o.castShadow = true;
    return o;
  }
  // el casco: calota, mentonera, visera y las gafas. Se cuelga del hueso de la cabeza, con el cuerpo un momento en su postura de reposo
  let CAS = null;
  function casco(h, si, otro) {   // otro: la forma de uno distinto, como el integral de las minimotos
    if (!h || !h.b || !h.b.Head) return;
    const H = h.b.Head;
    for (const o of H.children) if (o.name === 'casco_mx' && o !== h.mxC) { H.remove(o); break; }   // venía copiado de otro que lo llevaba puesto
    if (!si) { if (h.mxC && h.mxC.parent) H.remove(h.mxC); return; }
    if (h.mxC) { if (!h.mxC.parent) H.add(h.mxC); if (CAS) h.mxC.geometry = otro || CAS; return; }
    const c = 0xf2f1ec, r = 0xe4571b;
    CAS ||= mergeParts([
      [new T.SphereGeometry(1, 28, 18, 0, TAU, 0, 2.2), c, [0, 0.1, -0.005], [0, 0, 0], [0.128, 0.14, 0.15]],
      [new T.SphereGeometry(1, 20, 8, Math.PI * 0.2, Math.PI * 0.6, 1.33, 0.5), 0x15181c, [0, 0.1, -0.002], [0, 0, 0], [0.131, 0.143, 0.154]],
      [new T.SphereGeometry(1, 20, 6, Math.PI * 0.24, Math.PI * 0.52, 1.4, 0.34), 0x3b6f86, [0, 0.1, 0.002], [0, 0, 0], [0.132, 0.144, 0.156]],
      [poli([[-0.09, -0.03], [0.09, -0.03], [0.06, 0.05], [-0.06, 0.05]], 0.05, 0.012), r, [0, 0.03, 0.155], [-0.35, 0, 0]],
      [poli([[-0.1, 0], [0.1, 0], [0.07, 0.15], [-0.07, 0.15]], 0.012, 0.004), r, [0, 0.19, 0.075], [1.75, 0, 0]],
      ...LADOS.flatMap(s => [bar([s * 0.118, 0.045, 0.05], [s * 0.07, 0.03, 0.16], 0.03, c, 8),
        [rb(0.012, 0.05, 0.16, 0.005), r, [s * 0.122, 0.14, -0.01], [0, 0, s * 0.2]]]),
    ]);
    const o = h.mxC = new T.Mesh(otro || CAS, BRILLO), Q = {}, A = new T.Matrix4(), B = new T.Matrix4(), p = V3();
    o.name = 'casco_mx';
    o.castShadow = true;
    for (const k in h.b) { Q[k] = h.b[k].quaternion.clone(); h.b[k].quaternion.copy(h.rest[k]); }
    h.root.updateMatrixWorld(true);
    A.copy(h.root.matrixWorld).invert().multiply(H.matrixWorld);
    p.setFromMatrixPosition(A);
    B.makeTranslation(p.x, p.y, p.z + 0.012);
    A.invert().multiply(B).decompose(o.position, o.quaternion, o.scale);
    H.add(o);
    for (const k in Q) h.b[k].quaternion.copy(Q[k]);
    h.root.updateMatrixWorld(true);
  }
  return { haz, caballete, casco, COL };
})();
