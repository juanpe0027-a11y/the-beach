'use strict';
// =====================================================================================
//  LOS PRÁCTICOS Y LOS AMARRADORES (39.646982, -0.213466): su caseta con las placas solares, los dos espigones y las lanchas, naranjas y verdes.
//  Cuando entra o sale un mercante, una naranja va a buscarlo y lo acompaña, y una verde le lleva los cabos; luego vuelven a su sitio.
// =====================================================================================
const PRACTICOS = (() => {
  const { rb, bar, cil } = COCHES, { casco, caja, pon, BAR, PASA, nave, relevo } = MUELLE, Y = 2.2, g = new T.Group();
  world.add(g);
  {
    const P = [], H = 0xb9b5a9;
    for (const [z, l] of [[247, 52], [281, 22]]) {
      const s = z < 260 ? 1 : -1;
      P.push(caja(l, 1.2, 3.6, H, 2571 - l / 2, Y - 0.5, z), caja(l, 0.2, 0.25, 0xd8b52a, 2571 - l / 2, Y + 0.15, z + s * 1.7));
      for (let x = 2571 - l + 1.5; x < 2571; x += 6) {
        P.push([cil(0.4, 5, 10), 0x8b877c, [x, -0.8, z]], [cil(0.3, 1.1, 10), 0x1c1e20, [x, 0.9, z + s * 1.95], [0, 0, Math.PI / 2]], [new T.CylinderGeometry(0.16, 0.22, 0.5, 10), 0xe2b91c, [x + 2, Y + 0.3, z]]);
      }
      BAR.push([2571 - l / 2, z, l / 2 + 0.5, 2.2, 0, 'el espigón de los prácticos']);
    }
    // la caseta: dos plantas, la de arriba acristalada para ver la bocana
    P.push([rb(16, 3.4, 8, 0.1), 0xeceae2, [2594, Y + 1.7, 262]], [rb(9, 2.8, 7, 0.1), 0xeceae2, [2592, Y + 4.8, 262]], caja(9.1, 1.3, 7.1, 0x18262f, 2592, Y + 5.1, 262));
    P.push(caja(10, 0.25, 8, 0xe8641c, 2592, Y + 6.3, 262), caja(16.3, 0.3, 8.3, 0xe8641c, 2594, Y + 3.45, 262));
    for (let i = 0; i < 4; i++) P.push(caja(0.08, 1.1, 1.3, 0x18262f, 2585.98, Y + 1.8, 259 + i * 2), caja(1.4, 0.08, 1.9, 0x1d3f7a, 2598.6 + (i % 2) * 1.6, Y + 3.9, 260.6 + Math.floor(i / 2) * 2.4));
    P.push([cil(0.09, 9, 8), 0xe8e6e0, [2587, Y + 10, 262]], bar([2585.5, Y + 12.5, 262], [2588.5, Y + 12.5, 262], 0.05, 0xe8e6e0, 5));
    pon(P, g);
    const m = MAT(0xffffff, 0.6, 0, { map: canvasTex(1024, 128, (c, w, h) => {
      c.fillStyle = '#e8641c';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff';
      c.font = '900 74px Arial';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('PRÁCTICOS · AMARRADORES', w / 2, h / 2 + 4, w - 50);
    }) }), o = new T.Mesh(new T.PlaneGeometry(7.6, 0.95), m);
    o.position.set(2585.94, Y + 2.95, 262);
    o.rotation.y = -Math.PI / 2;
    g.add(o);
    for (const x of [2589, 2594, 2599]) for (const z of [260, 264]) OBST.push([x, z, 3]);
  }
  function lancha(pr) {
    const G = new T.Group(), L = pr ? 13 : 9, B = pr ? 4 : 3.6, c = pr ? 0xf0561c : 0x139a78, al = pr ? 1.7 : 1.3, P = [], y = al - 0.35, X = pr ? 0.6 : 1.4, cr = pr ? 0xf4f3ee : 0xf0d98a;
    const F = [[-0.6, 0x23282c, 0.75], [0.1, 0x23282c, 0.92], [0.11, c, 0.93], [al - 0.3, c, 1], [al - 0.29, 0x1c1e20, 1.05], [al, 0x1c1e20, 1.05]];
    const h = new T.Mesh(casco(L, B, al, c, 0, { F, abre: 0.5, pw: 1.8, arr: 0.5 }), MAT(0xffffff, 0.45, 0.05, { vertexColors: true, side: T.DoubleSide }));
    h.castShadow = true;
    G.add(h);
    P.push(caja(L * 0.82, 0.08, B * 0.88, pr ? c : 0x2b7f69, -L * 0.07, y, 0), [rb(pr ? 4.6 : 2.4, 1.1, B * 0.62, 0.12), cr, [X, y + 0.55, 0]], caja(pr ? 4.2 : 2.2, 0.75, B * 0.6, 0x15212a, X - 0.05, y + 1.4, 0));
    P.push([rb(pr ? 4.7 : 2.6, 0.16, B * 0.66, 0.05), pr ? c : cr, [X - 0.1, y + 1.85, 0]], bar([X - 0.6, y + 1.9, 0], [X - 0.8, y + 3.6, 0], 0.05, 0xe8e6e0, 6));
    P.push(caja(0.12, 0.14, 1.2, 0xe8e6e0, X - 0.7, y + 2.7, 0), [new T.SphereGeometry(0.12, 8, 6), 0x2f6fe0, [X + 0.4, y + 2.05, 0]]);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) P.push([new T.TorusGeometry(0.24, 0.1, 6, 12), 0x17191b, [-L * 0.36 + i * L * 0.19, al * 0.55, s * (B / 2 + 0.06)]]);
    if (!pr) P.push([cil(0.22, 0.7, 10), 0xb9bec2, [-1.6, y + 0.4, 0]], [new T.TorusGeometry(0.5, 0.14, 6, 14), 0xe9e2c8, [-3, y + 0.15, 0.3], [Math.PI / 2, 0, 0]]);
    else for (const s of [-1, 1]) P.push(bar([-L * 0.42, y + 0.95, s * B * 0.42], [L * 0.28, y + 0.95, s * B * 0.42], 0.03, 0xe8e6e0, 5));
    pon(P, G);
    const e = new T.Mesh(new T.PlaneGeometry(L * 0.8, B * 0.8), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }));
    e.rotation.x = -Math.PI / 2;
    e.position.set(-L * 0.9, 0.42, 0);
    G.add(e);
    G.est = e;
    g.add(G);
    return G;
  }
  // dónde duermen: las verdes de dos en dos, y las naranjas en la punta y en el otro espigón
  const SITIO = [[2527, 251.4], [2527, 256], [2560, 276.6], [2543, 251], [2543, 255.2], [2555.5, 251], [2555.5, 255.2]];
  const FL = SITIO.map(([x, z], i) => {
    const B = [x, z, i < 3 ? 7 : 5, 2.2, 0, i < 3 ? 'la lancha de los prácticos' : 'la lancha de los amarradores'], o = lancha(i < 3);
    BAR.push(B);
    o.position.set(x, 0, z);
    return { o, x, z, h: Math.PI, B };
  });
  const W = [2440, 215];
  // cuánto de cerca del barco está cada una (0 en su sitio, 1 a su lado), según por dónde vaya la maniobra
  const pasa = (t, a, b, c, d) => Math.min(smooth(a, b, t), 1 - smooth(c, d, t));
  function pesos(t, ini, te, sal) {
    return [Math.max(pasa(t, ini, ini + 60, te - 10, te + 60), sal ? pasa(t, sal - 60, sal, sal + 110, sal + 180) : 0),
      Math.max(pasa(t, te - 110, te - 45, te + 12, te + 70), sal ? pasa(t, sal - 70, sal - 10, sal + 30, sal + 85) : 0)];
  }
  function lleva(f, b, k, dx, dt) {
    let x = f.x, z = f.z, h = f.h;
    if (b && k > 0.001) {
      const c = Math.cos(b.rotation.y), s = Math.sin(b.rotation.y), v = b.B[3] + 3, X = b.position.x + dx * c + v * s, Z = b.position.z - dx * s + v * c, q = 1 - k;
      x = q * q * f.x + 2 * q * k * W[0] + k * k * X;
      z = q * q * f.z + 2 * q * k * W[1] + k * k * Z;
      if (k > 0.97) h = -b.rotation.y;
    }
    const o = f.o, vx = x - o.position.x, vz = z - o.position.z, sp = Math.hypot(vx, vz) / Math.max(dt, 1e-3);
    if (sp > 1.5 && sp < 90) h = Math.atan2(vz, vx);
    f.a = (f.a ?? h) + angDiff(f.a ?? h, h) * clamp(dt * 1.6, 0, 1);
    o.position.set(x, 0.05 * Math.sin(GAME.t * 1.3 + f.x), z);
    o.rotation.y = -f.a;
    o.rotation.z = clamp(sp * 0.004, 0, 0.06);
    o.est.visible = sp > 2;
    Object.assign(f.B, { 0: x, 1: z, 4: o.rotation.y });
  }
  function tick(dt) {
    const d = Math.hypot(camera.position.x - 2400, camera.position.z - 350), F = IS_MOBILE ? 1100 : 2000;
    g.visible = d < F;
    if (!g.visible) return;
    PASA.forEach((q, i) => {
      const p = pesos(q.t || 0, q.e[1][0] - 40, q.te, q.te + 150), b = q.b.visible ? q.b : null;
      lleva(FL[i], b, p[0], 8, dt);
      lleva(FL[3 + i], b, p[1], -q.d.L * 0.3, dt);
    });
    const en = relevo.t < 1e8, p = en ? pesos(relevo.t, 0, relevo.T, 0) : [0, 0];
    lleva(FL[2], en ? nave : null, p[0], 8, dt);
    lleva(FL[5], en ? nave : null, p[1], -45, dt);
  }
  return { g, FL, tick };
})();
