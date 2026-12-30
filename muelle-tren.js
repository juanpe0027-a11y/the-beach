'use strict';
// =====================================================================================
//  EL TREN DEL MUELLE Y LA PUERTA DEL ALTO HORNO. La vía viene del pueblo, cruza las calles del puerto y atraviesa una nave de ladrillo de 1965
//  (muelle-puerta.js): por cualquiera de sus dos arcos se entra andando en la fábrica (horno.js). Cada pocos minutos llega un tren de mineral, pita,
//  se abren los portones, pasa por dentro y sale por el otro lado. Va por la hora del reloj: todos los que juegan lo ven en el mismo sitio.
//
//  corta(x, z): si el tren está cruzando por ahí, para que esperen los camiones (muelle.js). puertas y dentro() son los de muelle-puerta.js.
// =====================================================================================
const MUTREN = (() => {
  const { VIA, HORNO: E, CRUCES, P } = PLANOM, { rb } = COCHES, { piel, tubo } = FORMAS, { puertas, dentro, bocas, aMapa, giro } = MUPUERTA, Y = 2.2, NM = IS_MOBILE, Q = (a, b) => (NM ? b : a), PI = Math.PI, HUNDE = 0.12;
  const g = MUPUERTA.g;

  // ---- el camino, medido cada metro
  const C = new T.CatmullRomCurve3(VIA.map(([x, z]) => V3(x, 0, z)), false, 'centripetal');
  C.arcLengthDivisions = 1200;
  const LAR = Math.floor(C.getLength()), PT = C.getSpacedPoints(LAR).map(p => [p.x, p.z]);
  const en = s => {
    const i = clamp(Math.floor(s), 0, LAR - 1), k = clamp(s, 0, LAR) - i;
    return [lerp(PT[i][0], PT[i + 1][0], k), lerp(PT[i][1], PT[i + 1][1], k)];
  };
  const cerca = (x, z) => {   // [a qué metro de la vía, a qué distancia]
    let m = 0, d = 1e9;
    for (let i = 0; i <= LAR; i++) {
      const q = (PT[i][0] - x) ** 2 + (PT[i][1] - z) ** 2;
      if (q < d) [m, d] = [i, q];
    }
    return [m, Math.sqrt(d)];
  };
  const SA = cerca(...P(E.a, E.b))[0], SB = cerca(...P(E.a + E.L, E.b))[0];   // dónde están los dos arcos
  const cruces = CRUCES.map(([x, z, w]) => ({ x, z, w, s: cerca(x, z)[0] }));

  // =====================================================================================
  //  LA VÍA: balasto, traviesas de madera y los dos carriles; en las calles, tablones a ras
  // =====================================================================================
  function tira(d0, d1, alto, s0, s1, uv, paso = 2) {   // una cinta que sigue la vía, de d0 a d1 metros de su eje
    return piel(Math.max(1, Math.round((s1 - s0) / paso)), 1, (u, v) => {
      const s = lerp(s0, s1, u), a = en(s - 0.6), b = en(s + 0.6), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, p = en(s), d = lerp(d1, d0, v);
      return [p[0] - (b[1] - a[1]) / l * d, alto, p[1] + (b[0] - a[0]) / l * d];
    }, (p, u, v) => [v, lerp(s0, s1, u) / uv]);
  }
  {
    const lecho = canvasTex(256, 512, (c, w, h) => {
      c.fillStyle = '#77716a';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 5200; i++) {   // las piedras
        const v = 78 + Math.random() * 90;
        c.fillStyle = `rgb(${v + 8 | 0},${v + 1 | 0},${v - 8 | 0})`;
        c.beginPath();
        c.ellipse(Math.random() * w, Math.random() * h, 1.4 + Math.random() * 3, 1 + Math.random() * 2.2, Math.random() * 3, 0, TAU);
        c.fill();
      }
      for (let i = 0; i < 4; i++) {   // las traviesas
        const y = i * h / 4 + 30;
        c.fillStyle = 'rgba(20,16,12,.5)';
        c.fillRect(30, y - 4, w - 60, 52);
        c.fillStyle = ['#5a4938', '#4f4031', '#61503d', '#54432f'][i];
        c.fillRect(34, y, w - 68, 44);
        for (let k = 0; k < 26; k++) {
          c.fillStyle = `rgba(${k % 2 ? '20,14,8' : '150,130,104'},${0.1 + Math.random() * 0.22})`;
          c.fillRect(34 + Math.random() * 60, y + Math.random() * 42, 60 + Math.random() * 90, 1.4);
        }
      }
      const q = c.createLinearGradient(0, 0, w, 0);   // los bordes se pierden en el suelo
      [[0, 1], [0.1, 0], [0.9, 0], [1, 1]].forEach(([k, a]) => q.addColorStop(k, `rgba(0,0,0,${a})`));
      c.globalCompositeOperation = 'destination-out';
      c.fillStyle = q;
      c.fillRect(0, 0, w, h);
    }, { repeat: true });
    const tablas = canvasTex(256, 256, (c, w, h) => {
      for (let i = 0; i < 8; i++) {
        c.fillStyle = ['#6b5a46', '#5f4f3d', '#74624c', '#665540'][i % 4];
        c.fillRect(i * 32, 0, 31, h);
        for (let k = 0; k < 30; k++) {
          c.fillStyle = `rgba(${k % 2 ? '25,18,10' : '165,148,120'},.16)`;
          c.fillRect(i * 32 + Math.random() * 29, Math.random() * h, 1.2, 30 + Math.random() * 120);
        }
        c.fillStyle = '#1b1510';
        c.fillRect(i * 32 + 31, 0, 1, h);
      }
    }, { repeat: true });
    const pega = k => ({ polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k * 4, side: T.DoubleSide });
    const pon = (geo, m) => {
      const o = new T.Mesh(geo, m);
      o.receiveShadow = true;
      g.add(o);
    };
    pon(tira(-1.6, 1.6, Y + 0.03, 0, LAR, 2.6), MAT(0xffffff, 1, 0, { map: lecho, transparent: true, depthWrite: false, ...pega(3) }));
    const mT = MAT(0xffffff, 0.95, 0, { map: tablas, ...pega(5) });
    for (const c of cruces) pon(tira(-1.5, 1.5, Y + 0.045, c.s - c.w, c.s + c.w, 3), mT);
    const mR = MAT(0xb4b3ae, 0.24, 0.9, { side: T.DoubleSide }), mO = MAT(0x5a3e2e, 0.8, 0.4, { side: T.DoubleSide });
    for (const d of [-0.56, 0.56]) {   // la cabeza, gastada y brillante, y los costados oxidados
      pon(tira(d - 0.035, d + 0.035, Y + 0.07, 0, LAR, 1), mR);
      for (const e of [-1, 1]) pon(tira(d + e * 0.055 - 0.02, d + e * 0.055 + 0.02, Y + 0.05, 0, LAR, 1), mO);
    }
  }

  // =====================================================================================
  //  LOS PASOS A NIVEL: el aspa y las dos luces, que parpadean cuando viene el tren
  // =====================================================================================
  const LUZ = [0, 1].map(() => new T.MeshBasicMaterial({ color: 0x3a0c08, toneMapped: false }));
  {
    const M = [], L = [[], []];
    for (const c of cruces) for (const e of [-1, 1]) {
      const a = en(c.s - 1), b = en(c.s + 1), h = Math.atan2(b[1] - a[1], b[0] - a[0]), p = en(c.s + e * (c.w + 0.8)), x = p[0] - Math.sin(h) * e * 3, z = p[1] + Math.cos(h) * e * 3;
      const m = new T.Matrix4().makeRotationY(-h + PI / 2).setPosition(x, Y, z);
      const pon = (geo, col, D = M) => D.push([geo.applyMatrix4(m), col, [0, 0, 0]]);
      pon(tubo([[0, 0, 0], [0, 2, 0], [0, 3.5, 0]], () => 0.055, 3, 10), 0xd9d9d4);
      for (const s of [-1, 1]) {
        const t = rb(0.05, 0.17, 1.5, 0.02);
        t.rotateX(s * 0.72);
        t.translate(0, 3.1, 0);
        pon(t, 0xf3f1ea);
        for (const k of [-1, 1]) {
          const r = rb(0.056, 0.175, 0.3, 0.02);
          r.translate(0, 0, k * 0.6);
          r.rotateX(s * 0.72);
          r.translate(0, 3.1, 0);
          pon(r, 0xb8271c);
        }
        for (const cara of [-1, 1]) {
          const v = new T.CylinderGeometry(0.17, 0.17, 0.06, 20), l = new T.SphereGeometry(0.1, 14, 8);
          v.rotateZ(PI / 2);
          v.translate(cara * 0.09, 2.3, s * 0.25);
          pon(v, 0x15171a);
          l.scale(0.4, 1, 1);
          l.translate(cara * 0.13, 2.3, s * 0.25);
          pon(l, 0xffffff, L[s > 0 ? 1 : 0]);
        }
      }
      OBST.push([x, z, 0.2]);
    }
    const o = new T.Mesh(mergeParts(M), MAT(0xffffff, 0.55, 0.1, { vertexColors: true }));
    o.castShadow = true;
    g.add(o);
    L.forEach((l, i) => g.add(new T.Mesh(mergeParts(l), LUZ[i])));
  }

  // =====================================================================================
  //  EL TREN. Su horario: sale, frena y espera ante la puerta, entra, sale por la otra punta y se va
  // =====================================================================================
  const NV = NM ? 4 : 6, COLA = 7.6 + 6 * (NV - 1) + 7, VEL = 8, ACE = 0.35, D = VEL / (2 * ACE), PARA = SA - 13, FIN = LAR + COLA + 6;   // ACE: la mitad de la aceleración
  const HOR = [{ a: 0, b: PARA, f: 1, T: PARA / VEL + D / 2 }, { a: PARA, b: PARA, T: 9 }, { a: PARA, b: FIN, T: (FIN - PARA) / VEL + D / 2 }, { a: FIN, b: FIN, T: 40 }];
  const CICLO = HOR.reduce((a, h) => a + h.T, 0), anda = t => (t < D ? ACE * t * t : ACE * D * D + (t - D) * VEL);
  function donde(t) {   // metros recorridos por el morro, y cuánto lleva parado ante la puerta
    t = ((t % CICLO) + CICLO) % CICLO;
    for (const h of HOR) {
      if (t < h.T) return h.a === h.b ? [h.a, h.a === PARA ? t + 0.001 : 0] : [h.f ? h.b - anda(h.T - t) : h.a + anda(t), 0];
      t -= h.T;
    }
    return [FIN, 0];
  }
  let tren = null;
  const S = { s: -1, par: 0, v: 0, desfase: 0, pito: 0, chu: 0 };
  const OB = Array.from({ length: Math.ceil(COLA / 2.4) + 1 }, () => Object.assign([9e4, 9e4, 1.2], { cg: true }));
  OBST.push(...OB);
  function monta() {   // la primera vez que alguien se acerca
    tren = { g: new T.Group(), v: [] };
    const mete = (m, d, l) => {   // d: metros por detrás del morro; l: media distancia entre bogies
      tren.g.add(m);
      tren.v.push({ m, d, l });
    };
    mete(TREN.locomotora(), 4.1, 2.6);
    const mM = MAT(0x7a4232, 1, 0, { vertexColors: true, flatShading: true }), mB = MAT(0x4d2c22, 1, 0), lomo = new T.SphereGeometry(1, 16, 7, 0, TAU, 0, PI / 2);
    for (let i = 0; i < NV; i++) {
      const v = TREN.tolva(), k = new T.Mesh(TREN.carga(), mM), b = new T.Mesh(lomo, mB);
      k.position.y = 2.75;
      b.position.y = 2.6;
      b.scale.set(2.3, 0.45, 1);
      k.castShadow = k.receiveShadow = true;
      v.add(k, b);
      mete(v, 4.1 + 7.6 + i * 6, 1.7);
    }
    const hu = canvasTex(64, 64, c => {
      const q = c.createRadialGradient(32, 32, 2, 32, 32, 31);
      [[0, 0.85], [0.6, 0.32], [1, 0]].forEach(([k, a]) => q.addColorStop(k, `rgba(255,255,255,${a})`));
      c.fillStyle = q;
      c.fillRect(0, 0, 64, 64);
    });
    tren.hu = Array.from({ length: Q(22, 12) }, (_, i) => {
      const p = new T.Sprite(new T.SpriteMaterial({ map: hu, color: i % 3 ? 0xbdb8b2 : 0x77716c, transparent: true, depthWrite: false, opacity: 0 }));
      p.vida = i / Q(22, 12);
      p.visible = false;
      g.add(p);
      return p;
    });
    g.add(tren.g);
  }
  const oculto = s => s > SA + 14 && s < SB - 14;   // dentro de la nave, detrás de los dibujos
  function pon(m, s, l) {   // un coche: entre sus dos bogies
    m.visible = s > 3 && s < LAR - 3 && !oculto(s);
    if (!m.visible) return;
    const a = en(s + l), b = en(s - l);
    m.position.set((a[0] + b[0]) / 2, Y - HUNDE, (a[1] + b[1]) / 2);
    m.rotation.y = -Math.atan2(a[1] - b[1], a[0] - b[0]);
    m.rueda(s);
  }
  function corta(x, z) {
    if (S.s < 0 || S.s > LAR + COLA) return false;
    for (const c of cruces) if (Math.hypot(c.x - x, c.z - z) < c.w + 5) return S.s > c.s - 45 && S.s - COLA < c.s + 8 && !(S.par && S.s < c.s - 14);
    return false;
  }
  function portones(dt, s) {   // se abren para el tren y para quien se acerque andando
    bocas.forEach((b, i) => {
      const si = i ? SB : SA, p = puertas[i], hay = s > si - 18 && s - COLA < si + 6, tu = Math.hypot(R.x - p.x, R.z - p.z) < 11 && R.state === 'walk';
      b.k = clamp(b.k + (hay || tu ? dt : -dt) / (hay ? 2.4 : 1.1), 0, 1);
      const k = smooth(0, 1, b.k) * 2.35;
      b.p.hojas[0].position.x = -k;
      b.p.hojas[1].position.x = k;
    });
  }
  function aparta() {   // si te alcanza, te echa a un lado: no atropella a nadie
    if (R.state !== 'walk' || WK.ph !== 'free' || !GAME.running) return;
    for (const o of OB) {
      const x = R.x - o[0], z = R.z - o[1];
      if (Math.hypot(x, z) > 1.6) continue;
      const [m] = cerca(o[0], o[1]), a = en(m - 1), b = en(m + 1), h = Math.atan2(b[1] - a[1], b[0] - a[0]), l = z * Math.cos(h) - x * Math.sin(h) < 0 ? -1 : 1;
      R.x = o[0] - Math.sin(h) * l * 1.75;
      R.z = o[1] + Math.cos(h) * l * 1.75;
    }
  }
  function humea(dt, loco, mv) {
    for (const p of tren.hu) {
      p.vida += dt * (0.32 + 0.12 * mv);
      if (p.vida > 1) {
        p.vida %= 1;
        p.position.set(...loco.humo, 0).applyMatrix4(loco.matrixWorld);
        p.dx = rnd(-0.3, 0.3);
        p.visible = loco.visible;
      }
      if (!p.visible) continue;
      p.position.y += dt * (2.6 - 1.4 * p.vida);
      p.position.x += dt * (WIND.D.x * 1.6 + p.dx);
      p.position.z += dt * (WIND.D.z * 1.6 + p.dx);
      p.scale.setScalar(0.5 + 3.4 * p.vida);
      p.material.opacity = 0.6 * (1 - p.vida) * Math.min(1, p.vida * 8);
    }
  }
  function suena(dt, loco, s, par) {
    const d = Math.hypot(R.x - loco.position.x, R.z - loco.position.z), k = 1 - d / 130;
    if (!loco.visible || k < 0 || !GAME.running || HORNO.S.on) return;
    S.chu -= S.v * dt;
    if (S.chu < 0) {   // un golpe de vapor cada cuarto de vuelta de rueda
      S.chu = 0.88;
      sfxBurst(0.16, 900, 260, 0.13 * k * k);
    }
    S.pito -= dt;
    if (S.pito < 0 && (par && par < 2 || cruces.some(c => s > c.s - 45 && s < c.s - 35))) {
      S.pito = 14;
      HORNO.pito(0.1 * k);
    }
  }
  function tick(dt, t) {
    MUNUEVO.tick();
    g.visible = MUNUEVO.g.visible;
    const [s, par] = donde(Date.now() / 1000 + S.desfase), ds = Math.abs(s - S.s) < 30 ? s - S.s : 0;
    Object.assign(S, { s, par, v: dt > 0 ? ds / dt : 0 });
    if (Math.hypot(camera.position.x - 1885, camera.position.z - 860) > 1000) {
      for (const o of OB) o[0] = 9e4;
      return;
    }
    if (!tren) monta();
    portones(dt, s);
    HORNOG.tickF(dt, t, ([x, z]) => [...aMapa(x, z), giro - PI / 2]);
    for (const v of tren.v) pon(v.m, s - v.d, v.l);
    OB.forEach((o, i) => {
      const q = s - 1.2 - i * 2.4;
      [o[0], o[1]] = q > 1 && q < LAR && !oculto(q) ? en(q) : [9e4, 9e4];
    });
    aparta();
    const viene = s < LAR + COLA && cruces.some(c => s > c.s - 60 && s - COLA < c.s + 6), f = Math.sin(t * 7) > 0, loco = tren.v[0].m;
    LUZ[0].color.setHex(viene && f ? 0xff2a18 : 0x3a0c08);
    LUZ[1].color.setHex(viene && !f ? 0xff2a18 : 0x3a0c08);
    humea(dt, loco, clamp(S.v / VEL, 0, 1));
    suena(dt, loco, s, par);
  }
  return { g, puertas, dentro, corta, tick, S, donde, CICLO, en, LAR, SA, SB, PARA, COLA, cruces, tren: () => tren };
})();
window.__MTR = MUTREN;
