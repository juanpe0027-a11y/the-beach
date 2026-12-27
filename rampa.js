'use strict';
// =====================================================================================
//  LA RAMPA DEL NÁUTICO, al final del dique: la losa que baja al agua y, arriba, un remolque con su barca y un quad para llevarlo.
//  Se engancha y se echa al agua como la zodiac de Canet (remolques.js): marcha atrás por la rampa y «Echar al agua».
//  La altura de la losa está en escenario.js (MAR.ra). La barca se lleva como la zodiac (zodiac.js): desde popa, y caben cuatro.
// =====================================================================================
const RAMPA = (() => {
  const { o, n, t, w } = MAR.ra, { loft, bar } = MOTO_T, en = (d, s = 0) => [o[0] + n[0] * d + t[0] * s, o[1] + n[1] * d + t[1] * s];

  // ---- la losa, con sus estrías para que no se patine, que sigue por debajo del agua
  {
    const map = canvasTex(256, 256, c => {
      c.fillStyle = '#aaa79d'; c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2600; i++) { const k = 120 + Math.random() * 70 | 0; c.fillStyle = `rgba(${k},${k},${k - 8},.35)`; c.fillRect(Math.random() * 256, Math.random() * 256, 3, 3); }
      c.fillStyle = 'rgba(60,58,52,.55)'; for (let y = 0; y < 256; y += 32) c.fillRect(0, y, 256, 5);
    }, { repeat: true });
    const G = new Geo(), D = [0, 4.7, 9.4, 14.6], V = [[1, 1, 1], [1, 1, 1], [0.62, 0.68, 0.55], [0.35, 0.42, 0.35]];   // el verdín, donde llega el agua
    const y = d => MAR.ra.y(d) + 0.02;
    D.forEach((d, i) => { for (const s of [-1, 1]) { const [x, z] = en(d, s * w / 2); G.v(x, y(d), z, 0, 0.97, 0, (s + 1) * 1.4, d / 2, ...V[i]); } });
    for (let i = 0; i < 3; i++) G.quad(i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1);
    for (const s of [-1, 1]) {   // los costados
      const k = G.p.length / 3;
      D.forEach((d, i) => { const [x, z] = en(d, s * w / 2); for (const h of [y(d), -3]) G.v(x, h, z, t[0] * s, 0, t[1] * s, d / 3, h / 3, ...V[i].map(q => q * 0.8)); });
      for (let i = 0; i < 3; i++) G.quad(k + i * 2, k + i * 2 + 1, k + i * 2 + 3, k + i * 2 + 2);
    }
    const m = new T.Mesh(G.build(), MAT(0xffffff, 0.95, 0, { map, vertexColors: true, side: T.DoubleSide }));
    m.receiveShadow = true;
    m.material.userData.muelle = true;
    NAUT.g.add(m);
  }

  // ---- la barca: casco blanco de fibra con la franja azul, tres bancos y el fueraborda con su caña
  function barca() {
    const g = new T.Group(), P = [], BL = 0xf4f3ee, AZ = 0x1f5f9f, IN_ = 0xdcd9cf, MAD = 0x9a6b3f, NEG = 0x1a1c1f;
    const S = [[-2.2, 0.86, 0.02, 0.66], [-1, 0.93, 0, 0.68], [0.3, 0.92, 0, 0.72], [1.2, 0.74, 0.06, 0.79], [1.85, 0.42, 0.2, 0.87], [2.35, 0.05, 0.46, 0.95]];   // x, media manga, quilla, borda
    const perfil = (b, k, h, e = 0) => [[-b + e, h], [-b * 0.95 + e, lerp(k, h, 0.55)], [-b * 0.72 + e * 0.8, lerp(k, h, 0.2) + e * 0.5], [0, k + e], [b * 0.72 - e * 0.8, lerp(k, h, 0.2) + e * 0.5], [b * 0.95 - e, lerp(k, h, 0.55)], [b - e, h]];
    P.push([loft(S.map(([x, b, k, h]) => [x, perfil(b, k, h)])), BL], [loft(S.map(([x, b, k, h]) => [Math.min(x, 2.27), perfil(b, k, h, Math.min(0.05, b * 0.6))])), IN_]);
    for (const s of [-1, 1]) for (let i = 1; i < S.length; i++) {
      const [x0, b0, k0, h0] = S[i - 1], [x1, b1, k1, h1] = S[i];
      P.push(bar([x0, h0, s * b0], [x1, h1, s * b1], 0.036, AZ), bar([x0, h0 - 0.14, s * b0 * 0.985], [x1, h1 - 0.14, s * b1 * 0.985], 0.02, AZ));
    }
    P.push([B_(0.07, 0.6, 1.68), BL, [-2.18, 0.36, 0]], [B_(3.1, 0.04, 1.02), IN_, [-0.45, 0.24, 0]]);
    for (const [x, l] of [[-1.12, 1.66], [-0.12, 1.68], [0.82, 1.4]]) P.push([B_(0.3, 0.05, l), MAD, [x, 0.495, 0]]);
    P.push([B_(0.5, 0.05, 0.6), BL, [1.75, 0.74, 0]], [B_(0.36, 0.22, 0.24), 0xc4211f, [-1.65, 0.36, -0.42]], [new T.TorusGeometry(0.2, 0.05, 8, 20), 0xf2641c, [1.3, 0.36, 0], [Math.PI / 2, 0, 0]]);
    for (const s of [-1, 1]) P.push(bar([-1.4, 0.55, s * 0.62], [0.7, 0.55, s * 0.62], 0.022, MAD), [B_(0.4, 0.03, 0.14), MAD, [0.75, 0.55, s * 0.62]], [new T.CylinderGeometry(0.06, 0.06, 0.3, 10), 0xf4f5f3, [-0.6, 0.36, s * 0.99]]);
    P.push(bar([2.2, 0.98, 0.09], [2.2, 0.98, -0.09], 0.018, 0xcfd4d6));
    const casco = new T.Mesh(mergeParts(P), MAT(0xffffff, 0.4, 0.02, { vertexColors: true, side: T.DoubleSide }));
    casco.castShadow = casco.receiveShadow = true;
    const swm = new T.Mesh(mergeParts([[B_(0.4, 0.32, 0.28), 0xf0f1ef, [-0.16, 0.44, 0]], [B_(0.41, 0.06, 0.285), AZ, [-0.16, 0.36, 0]], [B_(0.2, 0.75, 0.12), 0x24282b, [-0.16, -0.05, 0]], [B_(0.36, 0.03, 0.2), 0x24282b, [-0.2, -0.32, 0]],
      [new T.CylinderGeometry(0.05, 0.07, 0.34, 10), 0x24282b, [-0.18, -0.48, 0], [0, 0, Math.PI / 2]], [new T.CylinderGeometry(0.14, 0.14, 0.05, 12), 0x4a4f53, [-0.37, -0.48, 0], [0, 0, Math.PI / 2]],
      bar([0.02, 0.33, 0], [0.4, 0.38, 0], 0.024, 0x4a4f53), bar([0.38, 0.38, 0], [0.66, 0.4, 0], 0.032, NEG)]), MAT(0xffffff, 0.4, 0.15, { vertexColors: true }));
    swm.position.set(-2.12, 0.52, 0);
    swm.castShadow = true;
    g.add(casco, swm);
    scene.add(g);
    return { g, wheels: [], swm, quad: true, zod: true };
  }
  function B_(a, b, c) { return new T.BoxGeometry(a, b, c); }

  // ---- arriba, el remolque de espaldas al agua y el quad esperando al lado
  const h = Math.atan2(-n[1], -n[0]), [rx, rz] = en(-4.6), [qx, qz] = en(-10.8, 2.6);
  const c = REM.mas({ x: rx, z: rz, h }, { ...ZOD.K, n: 'BARCA', nm: 'BARCA', rampa: true }, barca());
  c.zone = MOTOS[0].zone;
  const quad = mkCar({ x: qx, z: qz, h }, QUAD.K);
  quad.m = makeQuad();
  REM.masQuad(quad);
  function llega() {   // desde el mapa: al lado del quad, mirando a la rampa
    landAt(...(nearestSpot(...en(-9, -1.6), canWalk, 20) || en(-9)));
    WK.cy = R.h = Math.atan2(n[1], n[0]);
  }
  return { en, c, quad, llega, h };
})();
window.__RAM = RAMPA;
PLACES.push(['Rampa del Náutico', ...RAMPA.en(-9, -1.6), RAMPA.llega]);
bigEl.querySelector('.bmP').insertAdjacentHTML('beforeend', `<button data-i="${PLACES.length - 1}">Rampa del Náutico</button>`);
