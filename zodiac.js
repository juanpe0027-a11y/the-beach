'use strict';
// =====================================================================================
//  LA ZODIAC DE RESCATE del Náutico, amarrada al muelle junto a las motos de agua: roja y negra, con el fueraborda a popa y la caña.
//  Se lleva desde atrás y caben cuatro: quien la lleva y tres más (compartir.js). Va con lo de las motos (moto.js): K.ski y, además, K.zod.
//  Marca los mismos rescates que las motos, los de Canet y los del Puerto (rescate.js): el rescatado sube por el costado.
// =====================================================================================
const ZOD = (() => {
  const { loft, bar } = MOTO_T, ROJO = 0xd0241c, NEGRO = 0x17191b, GRIS = 0x4a4f53, PLATA = 0xcfd4d6, BANCO = 0.52;
  // dónde van los que suben: al lado de quien la lleva va el rescatado
  const YO = [-1.12, 0, 0.27], PASA = [[-0.12, 0, 0.3], [-0.12, 0, -0.3], [0.82, 0, 0]], VIC_ = [-1.12, 0, -0.33];
  const ZONAS = [[-1740, -820], [560, 1560]];   // Canet y el Puerto
  let turno = Math.random() < 0.5 ? 0 : 1;
  const zona = () => ZONAS[turno = 1 - turno];   // una vez en cada playa

  // ---- sentados en un banco, mirando a proa. an: dónde pone cada mano [izquierda, derecha]
  function sienta(t, manos) {
    const b = 0.01 * Math.sin(t * 15);
    J.hF.set(0.1, BANCO + 0.12 + b, 0);
    J.hB.set(-0.1, BANCO + 0.12 + b, 0);
    J.fF.set(0.15, 0.36, 0.42);
    J.fB.set(-0.15, 0.36, 0.42);
    kneeIK(J.hF, J.fF, 0.43, 0.43, J.kF);
    kneeIK(J.hB, J.fB, 0.43, 0.43, J.kB);
    J.toeF.set(0.17, 0.33, 0.58);
    J.toeB.set(-0.17, 0.33, 0.58);
    J.ch.set(0, BANCO + 0.55 + b, 0.07);
    J.fw.set(0, 0, 1);
    J.sF.set(0.185, BANCO + 0.6 + b, 0.06);
    J.sB.set(-0.185, BANCO + 0.6 + b, 0.06);
    J.hd.set(0, BANCO + 0.84 + b, 0.13);
    for (const [A, E, S, s, m] of [[J.aF, J.eF, J.sF, 1, manos[0]], [J.aB, J.eB, J.sB, -1, manos[1]]]) {
      A.set(...m);
      E.lerpVectors(S, A, 0.5);
      E.x += s * 0.1;
      E.y -= 0.05;
    }
    J.gF = J.gB = 1;
  }
  const RODI = [[0.17, BANCO + 0.27, 0.36], [-0.17, BANCO + 0.27, 0.36]];
  const lleva = (st, t) => sienta(t, [[0.29 + Math.sin(st) * 0.62, 0.93, -0.2], RODI[1]]);   // la izquierda, en la caña
  const va = (st, t) => sienta(t, RODI);
  const K = { ...MOTO_K, n: 'ZODIAC', nm: 'ZODIAC', zod: true, l: 2.35, w: 1, seat: YO, door: [-0.2, 1.5], pl: 3, plazas: PASA, vm: [17, 17, 17], mv: 17, ma: 5.6, em: 2.7, nz: 2.35, nw: 0.9,
    baja: [[2.95, 0], [2, 1.5], [2, -1.5], [0, 1.55], [0, -1.55], [-1.5, 1.55], [-1.5, -1.55]], quad: { pose: lleva, va } };

  // ---- cómo es
  function build() {
    const g = new T.Group(), P = [], R0 = 0.25, curva = new T.CatmullRomCurve3([[-1.95, 0.4, 0.7], [-1, 0.4, 0.72], [0.2, 0.41, 0.72], [1.1, 0.46, 0.66], [1.75, 0.56, 0.42], [2.05, 0.64, 0],
      [1.75, 0.56, -0.42], [1.1, 0.46, -0.66], [0.2, 0.41, -0.72], [-1, 0.4, -0.72], [-1.95, 0.4, -0.7]].map(p => V3(...p)));
    P.push([new T.TubeGeometry(curva, 60, R0, 14), ROJO], [new T.TubeGeometry(curva, 60, R0 * 0.99, 14), NEGRO, [0, -0.08, 0]]);
    for (const s of [-1, 1]) {   // las puntas de popa, los refuerzos con sus asas y la guirnalda
      P.push([new T.ConeGeometry(R0, 0.52, 14), ROJO, [-2.2, 0.4, s * 0.7], [0, 0, Math.PI / 2]], [new T.ConeGeometry(R0 * 0.99, 0.5, 14), NEGRO, [-2.19, 0.32, s * 0.7], [0, 0, Math.PI / 2]]);
      for (const x of [-1.62, 0.95]) {
        P.push([new T.BoxGeometry(0.34, 0.15, 0.03), NEGRO, [x, 0.47, s * 0.965]], bar([x - 0.11, 0.47, s * 1.0], [x + 0.11, 0.47, s * 1.0], 0.018, GRIS));
        P.push([new T.BoxGeometry(0.4, 0.045, 0.02), PLATA, [x < 0 ? -0.95 : 0.45, 0.63, s * 0.83], [s * -0.95, 0, 0]]);
      }
      for (let i = 0; i < 5; i++) P.push(bar([-1.7 + i * 0.6, 0.655, s * 0.72], [-1.1 + i * 0.6, 0.655, s * 0.72], 0.012, 0xe9ebec));
      P.push(bar([-1.45, 0.33, s * 0.42], [-0.75, 0.33, s * 0.42], 0.03, 0xb9bfc3));   // los remos, en el suelo
    }
    P.push([loft([[-1.85, 0.5, 0.02], [0.9, 0.5, 0], [1.5, 0.34, 0.16], [1.85, 0.06, 0.42]].map(([x, b, y]) => [x, [[-b, y + 0.2], [-b * 0.6, y + 0.07], [0, y], [b * 0.6, y + 0.07], [b, y + 0.2]]])), NEGRO]);
    P.push([new T.BoxGeometry(2.9, 0.03, 0.98), 0x7b8185, [-0.35, 0.27, 0]], [new T.BoxGeometry(0.7, 0.03, 0.62), 0x7b8185, [1.35, 0.32, 0], [0, 0, 0.1]]);   // el suelo
    for (const x of [-1.5, -0.6, 0.3]) P.push([new T.BoxGeometry(0.03, 0.012, 0.96), GRIS, [x, 0.29, 0]]);
    for (const [x, w] of [[-1.12, 1.06], [-0.12, 1.06], [0.82, 1.02]]) {
      P.push([new T.BoxGeometry(0.27, 0.05, w), GRIS, [x, BANCO - 0.03, 0]], [new T.BoxGeometry(0.25, 0.04, w * 0.92), NEGRO, [x, BANCO, 0]]);
    }
    P.push([new T.BoxGeometry(0.07, 0.46, 1.02), 0x2b2f32, [-1.8, 0.42, 0]]);   // el espejo de popa
    P.push([new T.TorusGeometry(0.2, 0.05, 8, 20), 0xf2641c, [1.35, 0.42, 0], [Math.PI / 2 - 0.1, 0, 0]], [new T.BoxGeometry(0.3, 0.2, 0.2), 0xf2f3f2, [0.4, 0.39, 0.3]], [new T.BoxGeometry(0.12, 0.04, 0.21), ROJO, [0.4, 0.42, 0.3]]);
    P.push([new T.BoxGeometry(0.36, 0.22, 0.24), 0xc4211f, [-1.52, 0.4, -0.3]], bar([1.98, 0.86, 0.12], [1.98, 0.86, -0.12], 0.02, NEGRO));   // el depósito y el asa de proa
    const casco = new T.Mesh(mergeParts(P), MAT(0xffffff, 0.55, 0.02, { vertexColors: true, side: T.DoubleSide }));
    casco.castShadow = casco.receiveShadow = true;
    g.add(casco);

    // el fueraborda con su caña: gira en el espejo de popa
    const M = [[new T.BoxGeometry(0.4, 0.3, 0.3), NEGRO, [-0.16, 0.42, 0]], [new T.CylinderGeometry(0.15, 0.19, 0.12, 16), NEGRO, [-0.16, 0.6, 0], [0, 0, 0], [1.3, 1, 1]], [new T.BoxGeometry(0.41, 0.045, 0.305), 0x2374c4, [-0.16, 0.38, 0]],
      [new T.BoxGeometry(0.2, 0.7, 0.12), 0x24282b, [-0.16, -0.05, 0]], [new T.BoxGeometry(0.36, 0.03, 0.2), 0x24282b, [-0.2, -0.3, 0]], [new T.CylinderGeometry(0.05, 0.07, 0.34, 10), 0x24282b, [-0.18, -0.46, 0], [0, 0, Math.PI / 2]],
      [new T.CylinderGeometry(0.14, 0.14, 0.05, 12), GRIS, [-0.37, -0.46, 0], [0, 0, Math.PI / 2]], bar([0.02, 0.33, 0], [0.34, 0.4, 0], 0.024, GRIS), bar([0.32, 0.4, 0], [0.56, 0.42, 0], 0.032, NEGRO)];
    const swm = new T.Mesh(mergeParts(M), MAT(0xffffff, 0.4, 0.15, { vertexColors: true }));
    swm.position.set(-1.88, 0.5, 0);
    swm.castShadow = true;
    g.add(swm);

    // los letreros, en los costados
    const tx = canvasTex(1024, 96, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = '#fff';
      c.textBaseline = 'middle';
      c.font = '900 74px Arial';
      c.fillText('SOCORRISMO', 8, 50, 560);
      c.font = '900 60px Arial';
      c.fillText('SOS 112', 760, 50, 250);
    });
    const mT = MAT(0xffffff, 0.5, 0, { map: tx, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, side: T.DoubleSide });
    for (const s of [-1, 1]) {
      const q = new T.Mesh(new T.PlaneGeometry(1.75, 0.164), mT);
      q.position.set(-0.32, 0.545, s * 0.937);
      q.rotation.order = 'YXZ';
      q.rotation.y = s < 0 ? Math.PI : 0;
      q.rotation.x = -0.62;
      g.add(q);
    }
    scene.add(g);
    return { g, wheels: [], swm, quad: true, zod: true };
  }

  // ---- el sitio: a lo largo del muelle, al otro lado del dedo de la primera plataforma
  const G = MAR.plat[0], W = (e, a) => [G.O[0] + G.E[0] * e + G.D[0] * a, G.O[1] + G.E[1] * e + G.D[1] * a], [hx, hz] = W(-5, 1.55), home = { x: hx, z: hz, h: Math.atan2(-G.E[1], -G.E[0]) }, pie = W(-5, -1.6);
  const c = mkCar({ ...home }, K);
  Object.assign(c, { home, zone: ZONAS[0], m: build(), onT: false, vy: 0, air: false, lean: 0, say: 0, fold: 1, y: 0 });
  CARS.push(c);
  // el cabo de proa a tierra, solo cuando está en su sitio
  const cabo = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 6), MAT(0xe9e2c8, 0.8));
  { const [x, z] = W(-8.6, -0.5); setRod(cabo, 0.014, V3(hx + Math.cos(home.h) * 2, 0.62, hz + Math.sin(home.h) * 2), V3(x, MAR.H + 0.12, z)); }
  scene.add(cabo);
  const enCasa = () => Math.hypot(c.x - hx, c.z - hz) < 0.6 && !c.who && !(CAR === c && inCar());
  function tick() {
    cabo.visible = enCasa();
    c.m.g.visible = Math.hypot(c.x - camera.position.x, c.z - camera.position.z) < 1500;
  }

  // ---- el rescatado en ella: st 1 sube por el costado, 2 va sentado. Devuelve cuánto lleva subido (0 a 1)
  const A = V3(), B = V3(), Q = new T.Quaternion();
  function rescatado(m, I, q, T0, t) {
    const s = q[4], k = q[2] === 2 ? 1 : ease((T0 - 1.7) / 1.5), n = ease(T0 / 1.7);
    A.set(-0.5, 0, s * 1.35).applyQuaternion(m.g.quaternion).add(m.g.position);   // junto al costado
    A.x = lerp(q[7], A.x, n);
    A.z = lerp(q[8], A.z, n);
    A.y = surfaceH(A.x, A.z, t) - 1.35;
    B.set(...VIC_).applyQuaternion(m.g.quaternion).add(m.g.position);
    I.position.lerpVectors(A, B, k);
    I.position.y += 0.55 * Math.sin(Math.PI * k);
    Q.setFromAxisAngle(UP, -(Math.atan2(m.g.position.z - A.z, m.g.position.x - A.x)));
    I.quaternion.copy(Q).slerp(m.g.quaternion, k);
    return k;
  }
  const de = id => {   // la de otro jugador, si la lleva
    const P = NET.peers[id], j = P && P.st && P.st.j, o = j && CARS[j[11]];
    return o && o.K.zod && j[10] > 0.5 ? o : null;
  };
  function salta() {   // desde el mapa: subiendo ya a ella, esté donde esté
    if (CAR === c && inCar()) return;
    landAt(...pie);
    WK.cy = R.h = Math.atan2(c.z - R.z, c.x - R.x);
    if (c.who) { say('LA LLEVA OTRO JUGADOR', 'info', 2); return; }
    if (!enCasa() && SH.solo(c.x, c.z, 60)) motoHome([c]);   // tirada por ahí y sin nadie cerca: vuelve a su sitio
    if (!enCasa()) [R.x, R.z] = [c.x - Math.sin(c.h) * 1.6, c.z + Math.cos(c.h) * 1.6];
    CAR = c;
    beginCar();
  }
  return { c, K, build, home, pie, salta, zona, tick, enCasa, rescatado, va, de };
})();
window.__ZOD = ZOD;
RCG.L.push({ c: ZOD.c, i: CARS.indexOf(ZOD.c), casa: ZOD.home, sol: 0 });   // si la dejas tirada, alguien la devuelve a su sitio (recoge.js)
PLACES.push(['Zodiac de rescate', ...ZOD.pie, ZOD.salta]);
bigEl.querySelector('.bmP').insertAdjacentHTML('beforeend', `<button data-i="${PLACES.length - 1}">Zodiac de rescate</button>`);
