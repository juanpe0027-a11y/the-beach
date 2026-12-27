'use strict';
// =====================================================================================
//  EL ÁNFORA: dónde está escondida en cada partida (partida.js), cómo se ve en el fondo y las pistas del mapa.
//  El sitio sale de un número que es el mismo para todos, así que no hace falta mandarlo. Se busca a pulmón (apnea.js): junto a una roca o a un
//  pilar del Pantalán, donde cubra entre tres metros y doce.
// =====================================================================================
const ANFORA = (() => {
  const RADIOS = [420, 260, 160, 95, 55, 28];   // el círculo del mapa: uno más pequeño cada minuto
  const LUZ = 34, ALCANCE = 2;   // desde dónde se ve brillar y a cuánto se coge
  let P = null, m = null, luz = null, rayo = null, t = 0, dirs = [];
  function dados(s) {   // siempre los mismos números para la misma partida
    let a = s >>> 0;
    return () => { a = a + 0x6d2b79f5 | 0;
      let q = Math.imul(a ^ a >>> 15, 1 | a); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; };
  }
  const vale = (x, z) => { const y = APN.base(x, z); return APN.mar(x, z) && groundC(x, z) === G_.SEA && groundH(x, z) < -1.9 && y < -3 && y > -12.5; };
  function donde(sem) {
    const d = dados(sem), lejos = d() < 0.35;
    dirs = RADIOS.map(() => [d() * TAU, 0.2 + 0.5 * d()]);
    P = null;
    for (let i = 0; i < 400 && !P; i++) {
      let x, z;
      if (lejos) {   // al pie de un pilar del Pantalán
        const q = APN.PILAR[d() * APN.PILAR.length | 0], a = d() * TAU;
        x = q[0] + Math.cos(a) * (q[4] + 1.6); z = q[1] + Math.sin(a) * (q[4] + 1.6);
      } else {   // mar abierto, delante de la salida: al lado de una roca si la hay
        const a = -Math.PI / 2 + (d() - 0.5) * 2.4, r = 260 + 420 * d();
        x = BASE.x + Math.cos(a) * r; z = BASE.z + Math.sin(a) * r;
        const M = APN.macizos(x, z, 40)[0];
        if (M) { const b = d() * TAU; x = M[0] + Math.cos(b) * (M[2] + 1); z = M[1] + Math.sin(b) * (M[2] + 1); }
      }
      if (vale(x, z) && APN.pilares(x, z, 6).every(q => Math.hypot(q[0] - x, q[1] - z) > q[4] + 1)) P = { x, z, y: -8 };
    }
    if (!P) { const q = nearestSpot(BASE.x, BASE.z - 380, vale, 900, 8) || [BASE.x, BASE.z - 380]; P = { x: q[0], z: q[1], y: -5 }; }
    P.y = APN.fondo(P.x, P.z);
    return P;
  }
  // el centro se corre un poco para que no esté siempre en medio
  function circulo(k) { const r = RADIOS[k], [a, f] = dirs[k]; return [P.x + Math.cos(a) * r * f, P.z + Math.sin(a) * r * f, r]; }

  // ---- la de verdad: lo llama apnea.js al montar el fondo de alrededor
  function pon(S, K) {
    m = luz = rayo = null;
    if (!P || !PARTIDA.juega || Math.hypot(P.x - S.X, P.z - S.Z) > 95) return;
    const x = P.x - S.X, z = P.z - S.Z, L = [[0, 0], [0.05, 0.02], [0.16, 0.25], [0.21, 0.5],
      [0.2, 0.72], [0.09, 0.86], [0.07, 1.02], [0.1, 1.06], [0.07, 1.06], [0.05, 0.9]];
    const asa = e => [K.tubo([[e * 0.07, 1, 0], [e * 0.2, 0.98, 0], [e * 0.23, 0.86, 0], [e * 0.18, 0.72, 0]],
      () => 0.024, 0xc98a2e, 7)];
    const cuerpo = K.tinta(new T.LatheGeometry(L.map(q => new T.Vector2(...q)), 28), (a, y) => y > 0.44 && y < 0.5 || y > 0.6 && y < 0.63 ? 0x5a2c16 : 0xe0a03c);
    m = new T.Mesh(K.junta([[cuerpo], asa(1), asa(-1)]), K.LAM({}, { side: T.DoubleSide, emissive: 0x5a3608 }));
    P.y = S.H(x, z);
    m.position.set(x, P.y - 0.12, z); m.rotation.set(0.32, 1, 0.16); m.scale.setScalar(1.25);
    S.g.add(m);
    luz = new T.Sprite(new T.SpriteMaterial({ map: brillo(), color: 0xffd98a, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    luz.position.set(x, P.y + 0.75, z);
    S.g.add(luz);
    rayo = new T.Sprite(luz.material.clone());   // el resplandor que sube: se ve por encima de las rocas
    rayo.position.set(x, P.y + 2.4, z);
    S.g.add(rayo);
  }
  const brillo = () => brillo.t ||= canvasTex(64, 64, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.25, 'rgba(255,230,160,.4)'); g.addColorStop(1, 'rgba(255,200,90,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, w);
  });
  function tick(dt, o) {
    if (!luz || !o.v) return;
    t += dt;
    const d = Math.hypot(o.x - P.x, o.y - P.y, o.z - P.z);
    luz.material.opacity = smooth(LUZ, 10, d) * (0.55 + 0.3 * Math.sin(t * 2.6));
    luz.scale.setScalar(2.6 + 0.4 * Math.sin(t * 2.6));
    rayo.material.opacity = smooth(LUZ, 14, d) * smooth(1.5, 5, d) * (0.85 + 0.15 * Math.sin(t * 2.6));
    rayo.scale.set(1.8, 8, 1);
  }
  const toca = (x, y, z) => !!P && !!m && Math.hypot(x - P.x, y - P.y - 0.6, z - P.z) < ALCANCE;
  function quita() { if (m) m.visible = luz.visible = rayo.visible = false; m = luz = rayo = P = null; }
  return { RADIOS, donde, circulo, pon, tick, toca, quita, get P() { return P; } };
})();
