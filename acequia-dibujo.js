'use strict';
// =====================================================================================
//  LA DESEMBOCADURA, dibujada: el agua quieta, las piedras, el muro de hormigón, la barandilla de troncos del paso, el palmito y la gente sentada.
//  Tú también te sientas en el muro: el botón naranja, a su lado.
// =====================================================================================
const MURO = (() => {
  const { l, MU, M0, M1, V0, V1, top } = ACEQUIA, { az } = ESPIGON, g = ESPDIB.g, L = [], S = { d: 0, lado: 1 };
  ESPDIB.escollera(ACEQUIA.ROCAS, [0xb8a68c, 0xa8957a, 0xc6b497, 0x9a8a74, 0xd0c0a4, 0xaf9f88], 260);
  ESPDIB.escollera(ESCOLL.ROCAS, [0x9c9080, 0x877d6e, 0xab9f8c, 0x776f64, 0xb5a78f, 0x8e8272], FLOJO ? 150 : IS_MOBILE ? 230 : 520, IS_MOBILE ? 1100 : 2400);   // los espigones de escolleras.js
  VIAS.piedras(ESPIGON.apunta);   // la orilla del camino del mar (vias.js)
  ESPDIB.escollera(VIAS.ROCAS, [0xd8cdb8, 0xc9bda6, 0xe3d9c6, 0xb9ad97, 0xcfc2aa, 0xded3bd], FLOJO ? 160 : IS_MOBILE ? 240 : 480);
  // el agua
  const nt = U.tNrm.value.clone();
  nt.wrapS = nt.wrapT = T.RepeatWrapping;
  nt.needsUpdate = true;
  const G = new Geo(), agua = new T.MeshStandardMaterial({ color: 0x1d3a40, roughness: 0.07, metalness: 0.1, normalMap: nt, normalScale: new T.Vector2(0.35, 0.35), envMapIntensity: 1.3, transparent: true, opacity: 0.93 });
  for (const [a, b, y] of [[0.1, 86, 0.24], [86, 91, 0.18], [91, 96, 0.12], [96, 101, 0.07]]) ESPDIB.cinta(G, l, a, b, -2.9, 2.9, y, y, 5);   // hasta la mar, bajando
  const ma = new T.Mesh(G.build(), agua);
  ma.receiveShadow = true;
  g.add(ma);
  // el muro, a trozos con su junta, y el paso del agua por debajo de la carretera
  {
    const q = new T.Shape([[-0.24, 0], [0.24, 0], [0.24, 1.86], [0.2, 1.9], [-0.2, 1.9], [-0.24, 1.86]].map(p => new T.Vector2(...p))), b = new T.ExtrudeGeometry(q, { depth: 1, bevelEnabled: false }), M = [];
    b.translate(0, -1.9, -0.5);
    b.rotateY(Math.PI / 2);
    const uv = b.attributes.uv, p = b.attributes.position, n = b.attributes.normal;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) * 0.9 + 0.05, (Math.abs(n.getY(i)) > 0.7 ? p.getZ(i) : p.getY(i)) * 0.42);
    for (let d = M0; d < M1; d += 3) {
      const [x, z, h] = l.en(d + 1.5, -MU);
      M.push({ x, y: top(d + 1.5), z, ry: -h, rz: -0.0075, sx: 2.98, sy: 1, sz: 1, c: [0xf4f1ea, 0xe6e2d8, 0xffffff][Math.floor(az(M.length, 131) * 3)] });
    }
    inst(b, MAT(0xffffff, 0.92, 0, { map: ESPDIB.horm }), M, g, true);
    const [x, z, h] = l.en(-0.35), P = [[new T.BoxGeometry(0.5, 3.4, 9), 0xb9b4a8, [0, 0.55, 0]], [new T.BoxGeometry(0.03, 1.5, 3.3), 0x0b0d0e, [0.26, 0.35, 0]], [new T.BoxGeometry(0.62, 0.16, 9.2), 0xc7c2b6, [0, 2.24, 0]]];
    // la barandilla de troncos, con sus aspas
    const pal = (a, c, r) => {
      const o = V3(...a), D = V3(...c).sub(o), t = D.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, D.normalize()));
      o.addScaledVector(D, t / 2);
      P.push([new T.CylinderGeometry(r, r, t, 10), 0xc9925e, [o.x, o.y, o.z], [e.x, e.y, e.z]]);
    };
    const y = 2.3, N = 8, w = 2.1, z0 = -N * w / 2;
    for (let i = 0; i <= N; i++) {
      const k = z0 + i * w;
      P.push([new T.CylinderGeometry(0.06, 0.06, 1.12, 12), 0xc08a58, [0, y + 0.52, k]], [new T.SphereGeometry(0.06, 10, 6), 0xd09c68, [0, y + 1.08, k]]);
      if (i === N) continue;
      pal([0, y + 1, k], [0, y + 1, k + w], 0.05);
      pal([0, y + 0.18, k], [0, y + 0.18, k + w], 0.045);
      pal([0.02, y + 0.2, k + 0.05], [0.02, y + 0.98, k + w - 0.05], 0.035);
      pal([-0.02, y + 0.98, k + 0.05], [-0.02, y + 0.2, k + w - 0.05], 0.035);
    }
    const m = new T.Mesh(mergeParts(P), MAT(0xffffff, 0.85, 0, { vertexColors: true }));
    m.position.set(x, 0, z);
    m.rotation.y = -h;
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    for (let v = z0; v <= -z0; v += 0.55) OBST.push([...l.en(-0.35, v), 0.16]);
  }
  {   // los palmitos: abanicos de hojas estrechas
    const P = [], hoja = new T.ConeGeometry(0.028, 0.62, 3);
    hoja.scale(1, 1, 0.25);
    hoja.translate(0, 0.31, 0);
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4, e = 0.25 + 1.15 * (i / 22), t = 0.55 + 0.3 * az(i, 132), q = new T.Quaternion().setFromEuler(new T.Euler(0, a, 0)).multiply(new T.Quaternion().setFromEuler(new T.Euler(e, 0, 0))), b = V3(0, t, 0).applyQuaternion(q), c = [0x5d7f3a, 0x6f9247, 0x4d6d33][i % 3];
      const ec = new T.Euler().setFromQuaternion(q);
      P.push([new T.CylinderGeometry(0.01, 0.014, t, 5), 0x7c8c4a, [b.x / 2, b.y / 2, b.z / 2], [ec.x, ec.y, ec.z]]);
      for (let k = -5; k <= 5; k++) {
        const r = new T.Euler().setFromQuaternion(q.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(0.25, 0, k * 0.24))));
        P.push([hoja, c, [b.x, b.y, b.z], [r.x, r.y, r.z]]);
      }
    }
    const L_ = [[14, -4.6, 1.5], [31, -5.2, 0.9], [43, 5.4, 1.1]].map(([d, v, s], i) => {
      const [x, z] = l.en(d, v);
      return { x, y: PISA(x, z) - 0.1, z, s, ry: i };
    });
    inst(mergeParts(P), MAT(0xffffff, 0.8, 0, { vertexColors: true, side: T.DoubleSide }), L_, g, true);
  }
  // los que están sentados: casi todos de cara a la playa; alguno, al agua
  const GR = [16, 17.1, 25, 33.4, 34.3, 35.5, 46, 47, 55.5, 60.2, 61.1, 62.1].filter((_, i) => !IS_MOBILE || i % 3 !== 2);
  GR.forEach((d, i) => {
    const f = az(i, 133) < 0.75 ? 1 : -1, [x, z, h] = l.en(d, -MU - 0.06 * f);
    L.push({ d, x, z, y: top(d) + 0.01, h: h + f * Math.PI / 2, n: az(i, 134) < 0.5 ? 'siF' : 'siM' });
  });
  PUBLICO.pon(L, 170);

  // =====================================================================================
  //  SENTARTE TÚ
  // =====================================================================================
  function cerca() {   // a cuántos metros del principio, si estás al lado del muro y hay sitio
    if (R.x < 326 || R.x > 408 || R.z < 80 || R.z > 160) return null;
    const [d, v] = l.de(R.x, R.z);
    if (d < M0 + 0.5 || d > M1 - 0.5 || Math.abs(v + MU) > 1.25) return null;
    for (const k of [0, 0.7, -0.7, 1.3, -1.3]) if (!L.some(o => Math.abs(o.d - d - k) < 0.62)) return [clamp(d + k, M0 + 0.4, M1 - 0.4), v < -MU + 0.2 ? 1 : -1];
    return null;
  }
  const letrero = () => cerca() ? 'SENTARSE EN EL MURO' : '';
  function pulsa() {
    const q = cerca();
    if (!q) return false;
    [S.d, S.lado] = q;
    Object.assign(S, { x0: R.x, y0: R.y, z0: R.z, pe: true });
    const [x, z, h] = l.en(S.d, -MU - 0.06 * S.lado);
    Object.assign(S, { x, z, y: top(S.d), h: h + S.lado * Math.PI / 2 });
    Object.assign(WK, { sp: 0, cr: 0, near: false, car: false, item: null, press: true, pe: true, mix: 1, cy: S.h + 2.5, cp: 0.22 });
    setPh('muro');
    return true;
  }
  function paso(dt) {
    WK.t += dt;
    const k = ease(WK.t / 0.6), c = IN.kb, b = !!(IN.btn.exit || c.Enter), hit = b && !S.pe && WK.t > 0.5;
    S.pe = b;
    WK.pe = WK.press = true;
    Object.assign(R, { x: lerp(S.x0, S.x, k), z: lerp(S.z0, S.z, k), y: lerp(S.y0, S.y, k), v: 0, turn: 0, yr: 0, yaw: Math.PI / 2 });
    R.h += angDiff(R.h, S.h) * clamp(dt * 9, 0, 1);
    WK.cy += (IN.R.x + (c.KeyE ? 1 : 0) - (c.KeyQ ? 1 : 0)) * 2.4 * dt;
    WK.cp = clamp(WK.cp - IN.R.y * 1.4 * dt, 0, 1.1);
    RIDER.pos.set(R.x, 0, R.z);
    RIDER.vel.set(0, 0, 0);
    RIDER.state = 'walk';
    if (!hit) return;
    const [x, z] = l.en(S.d, -MU - 0.75 * S.lado);
    Object.assign(R, { x, z, y: PISA(x, z) });
    setPh('free');
  }
  function pon(t) {
    const dt = clamp(t - wkLast, 0, 0.05), k = ease(WK.t / 0.6), v = V3();
    wkLast = t;
    riderRoot.position.set(R.x, R.y, R.z);
    riderRoot.rotation.set(0, -R.h, 0);
    inner.position.y = -0.9;
    trick.rotation.set(0, 0, 0);
    body.rotation.y = Math.PI / 2;
    bodyLie(body, 0);
    riderRoot.updateMatrixWorld(true);
    if (HUMAN) {
      poseWalk(STILL, HUMAN, 'kite', t);
      const y = 0.012 * Math.sin(t * 1.5) - 0.81;
      for (const q of ['ch', 'hd', 'sF', 'sB']) J[q].y += y * k;
      for (const [H, K, F, To, A, E, s] of [[J.hF, J.kF, J.fF, J.toeF, J.aF, J.eF, 1], [J.hB, J.kB, J.fB, J.toeB, J.aB, J.eB, -1]]) {
        const w = 0.05 * Math.sin(t * 1.9 + s);
        H.lerp(v.set(s * 0.1, 0.12, 0), k);
        F.lerp(v.set(s * 0.13, -0.3, 0.4 + w), k);
        K.lerp(v.set(s * 0.13, 0.12, 0.43), k);
        To.set(F.x, F.y - 0.03, F.z + 0.16);
        A.lerp(v.set(s * 0.27, 0.08, -0.06), k);
        E.lerp(v.set(s * 0.35, 0.34, -0.12), k);
      }
    }
    placeGear(dt);
    if (HUMAN) poseHuman(HUMAN, J);
  }
  function tick(t) {
    nt.offset.set(t * 0.012, t * 0.004);
  }
  return { S, L, cerca, letrero, pulsa, paso, pon, tick };
})();
window.__MUR = MURO;
ACT.muro = {   // su ficha (actividades.js)
  paso: MURO.paso, pon: MURO.pon, cam: 3.6, ojos: () => R.y + 0.75, mando: '', bajar: 'DE PIE', musica: 'pie', sinMaterial: true, marcador() { $('spd').innerHTML = 'SENTADO'; },
};
