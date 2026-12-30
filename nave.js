'use strict';
// =====================================================================================
//  EL PUENTE GRÚA DE LAS BOBINAS: se maneja desde la cabina. La pinza abraza una bobina, la levanta y la deja en el camión o en otro hueco de la nave.
//  Si no lo lleva nadie, lo lleva el operario, que va cargando los camiones. Cómo es la nave está en nave-modelo.js; los camiones, en muelle.js (el sitio 8).
//  Una bobina: su hueco en HU [x, z, y, los dos de debajo] y su clase en S.L (−1: hueco vacío; las clases son las de carga.js).
//  Por la sala: st.pu = [x, z, y, abierta, lleva, suceso, clase, versión, …huecos, cinco por número]
// =====================================================================================
const PUENTE = (() => {
  const N = NAVEMOD, { g, mundo, local, LX, LZ, ZC } = N, { TRU, Y, PLAT } = MUELLE, P0 = PLAT - Y, K = 8, CAR = [1, ZC], D = 0.95, YMAX = 4.75, HU = [], { az } = ESPIGON;
  // ---- los huecos: cinco filas de dos tramos, y encima otra tanda apoyada en dos
  const PASO = 2.1, FI = [4.3, 0.8, -2.7, -6.2, -9.7], ALZ = Math.sqrt((2 * D) ** 2 - (PASO / 2) ** 2), TR = [[-27.5, 8], [5.6, 11]];
  N.cunas(FI.flatMap(z => TR.map(([x, n]) => [x, x + (n - 1) * PASO, z, PASO])));
  for (const z of FI) for (const [x, n] of TR) {
    const i0 = HU.length;
    for (let i = 0; i < n; i++) HU.push([x + i * PASO, z, 0.12, null]);
    for (let i = 0; i < n - 1; i++) HU.push([x + (i + 0.5) * PASO, z, 0.12 + ALZ, [i0 + i, i0 + i + 1]]);
  }
  const lleno = () => HU.map(([, , y, d], i) => {
    const q = az(i, 151), c = [0, 0, 3, 1, 0, 3, 2, 0][Math.floor(az(i, 152) * 8)];
    return d ? q < 0.42 && y ? c : -1 : q < 0.93 || i % 15 < 3 ? c : -1;
  });
  const S = { on: false, x: 6, z: 0, y: 3, vx: 0, vz: 0, vy: 0, su: 0, sv: 0, ab: 1, tr: -1, L: [], ver: 0, ev: 0, evc: 0, sube: 0, cam: 0, n: 0, pts: 0, bot: { f: 'mira', t: 0 }, cand: -1, quien: null };
  const pone = () => HU.forEach(([, , , d], i) => { if (d && S.L[i] >= 0 && !(S.L[d[0]] >= 0 && S.L[d[1]] >= 0)) S.L[i] = -1; });
  S.L = lleno();
  pone();
  // ---- las bobinas, de una vez cada clase, y los topes para no atravesarlas andando
  const CL = [0, 1, 2, 3], O = new T.Object3D(), mB = N.calido(MAT(0xffffff, 0.34, 0.5, { vertexColors: true }), 0.035), IM = CL.map(c => {
    const m = new T.InstancedMesh(CARGA.bobina(c), mB, HU.length);
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    g.add(m);
    return m;
  }), TOP = HU.filter(h => !h[3]).map(([x, z]) => {
    const o = Object.assign([...mundo(x, z), 0.95], { cg: true });
    OBST.push(o);
    return o;
  }), lleva = CL.map(c => {
    const m = new T.Mesh(CARGA.bobina(c), mB);
    m.castShadow = m.receiveShadow = true;
    m.visible = false;
    N.pin.add(m);
    return m;
  });
  function pinta() {
    const n = CL.map(() => 0);
    let j = 0;
    HU.forEach(([x, z, y, d], i) => {
      const c = S.L[i];
      if (!d) TOP[j++][2] = c < 0 ? 0.01 : 0.95;
      if (c < 0) return;
      O.position.set(x, y, z);
      O.updateMatrix();
      IM[c].setMatrixAt(n[c]++, O.matrix);
    });
    IM.forEach((m, c) => {
      m.count = n[c];
      m.instanceMatrix.needsUpdate = true;
    });
  }
  pinta();
  const suelta_ = i => !HU.some(([, , , d], j) => d && S.L[j] >= 0 && d.includes(i));   // no tiene ninguna encima
  const vale = i => S.L[i] < 0 && (!HU[i][3] || HU[i][3].every(j => S.L[j] >= 0)) && suelta_(i);   // un hueco en el que se puede dejar
  const cambia = (i, c) => {
    S.L[i] = c;
    S.ver++;
    pinta();
  };
  const cuantas = () => S.L.filter(c => c >= 0).length;

  // =====================================================================================
  //  QUÉ HAY DEBAJO: hasta dónde puede bajar la pinza en (x, z)
  // =====================================================================================
  const camion = () => MUELLE.listo(K), enCamion = (x, z) => Math.abs(x - CAR[0]) < 3.2 && Math.abs(z - CAR[1]) < 0.75;
  function piso(x, z) {
    const c = S.tr >= 0, a = D * (c ? 2 : 1) - (c ? 0.12 : -0.2), b = c ? 1.7 : 1.95;
    let h = 0.02;
    HU.forEach(([X, Z, y], i) => {
      const dx = Math.abs(X - x), dz = Math.abs(Z - z);
      if (S.L[i] < 0 || dx > a || dz > b) return;
      const cae = c && HU[i][2] < 1 && HU.some(([hx, hz, hy, d], j) => d && d.includes(i) && vale(j) && Math.abs(hx - x) < 0.4 && Math.abs(hz - z) < 0.45);
      h = Math.max(h, cae ? 0.12 + ALZ : !c && dx < 0.42 && dz < 0.4 && suelta_(i) ? y : y + 1.94 - (c ? 0 : 0.62));
    });
    for (const t of TRU[K].T2) {   // los camiones: la caja y la cabina
      if (!t.cc) continue;
      const [cx, cz] = deM(t.cc), [px, pz] = deM(t.cn || t.cc);
      if (Math.abs(cx - x) < 2.4 && Math.abs(cz - z) < 2.9) h = Math.max(h, c ? 4 : 3.2);
      if (Math.abs(px - x) < 7 && Math.abs(pz - z) < 2.9) h = Math.max(h, P0 + (t.box ? 1.95 : 0));
    }
    return h;
  }
  const deM = ([u, v]) => local(...MUELLE.mundo(u, v));

  // =====================================================================================
  //  MOVERLO: qx y qz, de −1 a 1; s, subir o bajar
  // =====================================================================================
  const HZ = LZ - 3.2, HX = LX - 3.4;
  function golpe(f) {
    sfxThump(86, 0.4 * f, 0.18);
    sfxBurst(0.14, 1500, 420, 0.12 * f);
  }
  function mueve(qx, qz, s, dt) {
    const f = clamp(dt * 1.9, 0, 1), k = S.tr >= 0 ? 0.8 : 1, x0 = S.x, z0 = S.z, vx0 = S.vx, vz0 = S.vz;
    S.vx += (qx * 4.4 * k - S.vx) * f;
    S.vz += (qz * 3.2 * k - S.vz) * f;
    const libre = (x, z) => piso(x, z) <= S.y + 0.1, x1 = clamp(S.x + S.vx * dt, -HX, HX), z1 = clamp(S.z + S.vz * dt, -HZ, HZ), dentro = !libre(x0, z0);
    if (dentro || libre(x1, S.z)) S.x = x1;
    else S.vx *= -0.15;
    if (dentro || libre(S.x, z1)) S.z = z1;
    else S.vz *= -0.15;
    if (S.on && Math.abs(S.vx - vx0) + Math.abs(S.vz - vz0) > 1.4 && GAME.t - (S.toc || 0) > 0.6) {
      S.toc = GAME.t;
      golpe(0.6);
    }
    const p = piso(S.x, S.z), h = S.y - p, vy = s * (S.tr >= 0 ? 1.7 : 2.3);
    S.vy += ((s < 0 ? Math.max(vy, -0.35 - Math.max(0, h) * 1.7) : vy) - S.vy) * clamp(dt * 4, 0, 1);
    S.y = S.y < p - 0.02 ? Math.min(p, S.y + 5 * dt) : clamp(S.y + S.vy * dt, p, Math.max(p, YMAX));
    if (S.y <= p + 0.001 && S.vy < 0) S.vy = 0;
    // el balanceo: el carro tira y el peso vuelve a su sitio
    const La = 10.5 - S.y, w = 9.8 / La, r = h < 0.06 ? 6 : 0.7;
    S.wx = (S.wx || 0) + (-w * S.su - r * (S.wx || 0)) * dt - (S.vx - vx0) * 0.3;
    S.wz = (S.wz || 0) + (-w * S.sv - r * (S.wz || 0)) * dt - (S.vz - vz0) * 0.3;
    S.su = clamp(S.su + S.wx * dt, -0.7, 0.7);
    S.sv = clamp(S.sv + S.wz * dt, -0.7, 0.7);
    // la bobina que tiene justo debajo
    S.cand = S.tr >= 0 ? -1 : HU.findIndex(([X, Z, y], i) => S.L[i] >= 0 && Math.abs(X - S.x) < 0.42 && Math.abs(Z - S.z) < 0.4 && suelta_(i));
    if (S.cand >= 0 && Math.abs(S.y - HU[S.cand][2]) > 0.12) S.cand = -1;
  }
  const cierra = dt => { S.ab += ((S.tr >= 0 ? 0 : 1) - S.ab) * clamp(dt * 5, 0, 1); };
  function coge(i) {
    S.tr = S.L[i];
    cambia(i, -1);
    if (cerca(60)) golpe(1);
  }
  const hueco = () => HU.findIndex(([X, Z], i) => vale(i) && Math.abs(X - S.x) < 0.55 && Math.abs(Z - S.z) < 0.5 && Math.abs(S.y - HU[i][2]) < 0.25);
  function carga() {   // la deja en el camión, y el camión se va
    if (!MUELLE.vete(K, 1010 + S.tr)) return false;
    S.ev++;
    S.evc = S.tr;
    S.tr = -1;
    if (cerca(60)) golpe(1);
    return true;
  }
  const enSitio = () => enCamion(S.x, S.z) && camion() && S.y < P0 + 0.25;
  function accion() {
    if (S.tr < 0) {
      if (S.cand < 0) return msg(S.guia ? 'BAJA HASTA ABRAZAR LA BOBINA' : 'PONTE ENCIMA DE UNA BOBINA', 1.6);
      coge(S.cand);
      return msg('¡COGIDA! SÚBELA Y LLÉVALA AL CAMIÓN', 1.8);
    }
    if (enSitio()) {
      const p = 100 + Math.round(50 * (1 - Math.min(1, Math.abs(S.x - CAR[0]) / 2.5)));
      carga();
      S.n++;
      S.pts += p;
      R.score += p;
      return say(`¡CARGADA!<small>+${p}${p > 140 ? ' · clavada' : ''}</small>`, 'clean', 1.8);
    }
    const i = hueco();
    if (i < 0) return msg(enCamion(S.x, S.z) ? camion() ? 'BÁJALA HASTA EL CAMIÓN' : 'ESPERA AL SIGUIENTE CAMIÓN' : 'AQUÍ NO: AL CAMIÓN O A UN HUECO', 1.6);
    cambia(i, S.tr);
    S.tr = -1;
    golpe(0.8);
    msg(HU[i][3] ? '¡APILADA!' : 'EN SU SITIO', 1.4);
  }

  // =====================================================================================
  //  SUBIR, BAJAR Y LOS MANDOS (los botones son los de las grúas)
  // =====================================================================================
  const ocupado = () => Object.values(NET.peers).some(P => P.st && P.st.p && P.st.pu && P.st.hid && P.st.pu[0] > -99);
  function entra() {
    if (S.on || !GAME.running || ocupado()) return;
    Object.assign(S, { on: true, n: 0, pts: 0, sube: 0, vx: 0, vz: 0, bot: { f: 'mira', t: 0 } });
    Object.assign(WK, { near: false, car: false, item: null, ps: null, ns: null, press: true, pe: true, sp: 0, cr: 0, mix: 1, look: null, t: 0 });
    setPh('puente');
    MEMO.quieta(true);
    GRUAS.S.otro = pulsa;
    GRUAS.pantalla(true);
    say(`EL PUENTE GRÚA<small>${IS_MOBILE ? 'El círculo mueve el puente · Bajar, Coger, Subir y al camión' : 'W A S D mueve · R F sube y baja · E coge y suelta · C cámara'}</small>`, 'clean', 4.5);
  }
  function deja() {
    if (!S.on) return;
    Object.assign(S, { on: false, sube: 0, vx: 0, vz: 0, bot: { f: S.tr >= 0 ? 'lleva' : 'mira', t: 0 } });
    GRUAS.S.otro = null;
    body.visible = true;
    MEMO.quieta(false);
    GRUAS.pantalla(false);
  }
  const PIE = [-6, 6.6];   // al pie, en el pasillo verde
  function sal() {
    const { n, pts } = S, p = mundo(...PIE), h = g.rotation.y;
    deja();
    Object.assign(R, { x: p[0], z: p[1], y: groundH(...p), h: -h, v: 0 });
    Object.assign(WK, { sp: 0, press: true, pe: true, look: null, cy: -h, cp: 0.2, camT: 9 });
    setPh('free');
    if (n) say(`${n} ${n > 1 ? 'BOBINAS' : 'BOBINA'}<small>${pts} puntos</small>`, 'clean', 2.4);
  }
  function pulsa(k, v) {
    if (k === 'sube' || k === 'baja') S.sube = v ? (k === 'sube' ? 1 : -1) : 0;
    else if (v && k === 'coge') accion();
    else if (v) {
      S.cam = (S.cam + 1) % 3;
      WK.look = null;
      msg(['DESDE FUERA', 'DESDE LA CABINA', 'DESDE ARRIBA'][S.cam], 1.2);
    }
  }
  function objetivo() {   // a dónde hay que ir: la bobina o el hueco más cercano, o el camión. [x, z, y]
    if (S.tr >= 0) return camion() ? [CAR[0], CAR[1], P0] : null;
    let d = 1e9, p = null;
    HU.forEach((h, i) => {
      const e = Math.hypot(h[0] - S.x, h[1] - S.z);
      if (S.L[i] >= 0 && e < d && suelta_(i)) [d, p] = [e, [h[0], h[1], h[2] + 1.94]];
    });
    return p;
  }
  function paso(dt) {
    WK.t += dt;
    const k = IN.kb, fuera = !!(IN.btn.exit || k.Enter), hit = fuera && !WK.pe && WK.t > 0.5;
    WK.pe = fuera;
    if (hit) return sal();
    const x = clamp(IN.L.x + (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), -1, 1);
    const y = clamp(IN.L.y + (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), -1, 1);
    const a = S.az ?? 0, c = Math.cos(a), s = Math.sin(a);   // según se mira: hacia arriba, lejos de la cámara
    const mx = c * y - s * x, mz = s * y + c * x;
    S.guia = objetivo();
    let [ax, az_] = [0, 0];
    const h = S.tr >= 0 ? HU.find((q, i) => vale(i) && Math.abs(q[0] - S.x) < 0.8 && Math.abs(q[1] - S.z) < 0.8) : null, o = h && !enCamion(S.x, S.z) ? h : S.guia;
    if (Math.hypot(x, y) < 0.15 && o && Math.abs(o[0] - S.x) < (S.tr >= 0 && !h ? 3 : 0.95) && Math.abs(o[1] - S.z) < 1.2) {   // casi encima: se centra sola
      ax = clamp((o[0] - S.x) * 0.9, -0.3, 0.3);
      az_ = clamp((o[1] - S.z) * 0.9, -0.35, 0.35);
    }
    mueve(mx + ax, mz + az_, S.sube, dt);
    cierra(dt);
    const p = mundo(S.x + 3.1, -9.3);
    Object.assign(R, { x: p[0], z: p[1], y: Y, h: 0, v: 0, turn: 0, yr: 0, yaw: Math.PI / 2 });
    RIDER.pos.set(R.x, 0, R.z);
    RIDER.vel.set(0, 0, 0);
    RIDER.edge = 0;
    RIDER.state = 'walk';
    WK.sp = 0;
  }
  const cu = V3(), cl = V3();
  function camara(dt) {
    const alta = camera.aspect < 1, fov = alta ? 76 : 60, y = S.y + 1;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    if (S.cam === 0) {
      S.lado = S.x > 17 ? -1 : S.x < -17 ? 1 : S.lado || 1;
      cu.set(S.x + S.lado * (alta ? 8.8 : 7.4), Math.min(9.4, y + 3.3), clamp(S.z + 4.4, -12, 12.6));
      cl.set(S.x, y + 0.5, S.z);
    } else if (S.cam === 1) {
      cu.set(S.x + 3.1, N.OPE[1] + 1.5, -8.4);
      cl.set(S.x, y - 0.4, S.z + 0.4);
    } else {
      cu.set(S.x + 0.01, 9.9, S.z - 2.6);
      cl.set(S.x, y - 1, S.z);
    }
    const a = Math.atan2(cl.z - cu.z, cl.x - cu.x);
    S.az = S.az === undefined || !WK.look ? a : S.az + angDiff(S.az, a) * clamp(dt * 3, 0, 1);
    g.localToWorld(cu);
    g.localToWorld(cl);
    if (!WK.look) {
      CAM.pos.copy(cu);
      WK.look = cl.clone();
    }
    CAM.pos.lerp(cu, S.cam === 1 ? 1 : amort(dt, 5));
    WK.look.lerp(cl, amort(dt, 8));
    camera.position.copy(CAM.pos);
    camera.lookAt(WK.look);
  }
  const txt = (e, t) => { if (e.textContent !== String(t)) e.textContent = t; };
  function marcador() {
    const [a, b, d] = GRUAS.mar.children, si = S.cand >= 0 || S.tr >= 0 && (enSitio() || hueco() >= 0);
    $('spd').innerHTML = `${S.n}<em>${S.n === 1 ? 'BOBINA' : 'BOBINAS'}</em>`;
    puntos();
    marca('', 'NAVE DE BOBINAS');
    txt(a, `Nave ${cuantas()}`);
    txt(b, `${Math.max(0, S.y - piso(S.x, S.z)).toFixed(1).replace('.', ',')} m`);
    txt(d, S.tr >= 0 ? enSitio() ? '¡Suéltala!' : !camion() ? 'Espera al camión' : enCamion(S.x, S.z) ? 'Bájala y suelta' : 'Al camión' : S.cand >= 0 ? 'Cógela' : S.guia && Math.hypot(S.guia[0] - S.x, S.guia[1] - S.z) < 0.4 ? 'Baja' : 'Busca una bobina');
    txt(GRUAS.bn.coge.lastChild, S.tr >= 0 ? 'Soltar' : 'Coger');
    GRUAS.bn.coge.classList.toggle('ya', si);
  }
  const fl = new T.Mesh(new T.ConeGeometry(0.4, 1, 4), new T.MeshBasicMaterial({ color: 0xffd23a, depthTest: false, transparent: true, opacity: 0.85 }));
  fl.rotation.x = Math.PI;
  fl.renderOrder = 9;
  g.add(fl);

  // =====================================================================================
  //  EL OPERARIO: coge la de arriba que tenga más cerca, la lleva al camión y espera al siguiente
  // =====================================================================================
  const cerca = d => Math.hypot(camera.position.x - g.position.x, camera.position.z - g.position.z) < d;
  function oficio(dt) {
    const b = S.bot;
    b.t += dt;
    const ir = (x, z, y) => {   // arriba, encima y abajo. true: ya está
      const dx = x - S.x, dz = z - S.z, enc = Math.abs(dx) < 0.1 && Math.abs(dz) < 0.1, alto = S.y > YMAX - 0.35 || Math.hypot(dx, dz) < 0.5;
      mueve(alto ? clamp(dx * 0.7, -0.85, 0.85) : 0, alto ? clamp(dz * 0.8, -0.85, 0.85) : 0, enc && Math.abs(S.su) + Math.abs(S.sv) < 0.25 ? -0.8 : enc ? 0 : 0.9, dt);
      return enc && S.y < y + 0.08;
    };
    if (b.f === 'mira') {
      mueve(0, 0, S.y < 3.6 ? 0.6 : 0, dt);
      if (b.t < 2.5) return;
      if (cuantas() < 34 && !cerca(75)) {   // cuando no mira nadie, traen más
        S.L = lleno();
        pone();
        S.ver++;
        pinta();
      }
      let d = 1e9;
      HU.forEach((h, i) => {
        const e = Math.hypot(h[0] - CAR[0], h[1] - CAR[1]) - h[2] * 5 + 9 * az(i + S.ver, 153);
        if (S.L[i] >= 0 && suelta_(i) && e < d) [d, b.i] = [e, i];
      });
      if (d < 1e9) Object.assign(b, { f: 'coge', t: 0 });
    } else if (b.f === 'coge') {
      if (S.L[b.i] < 0 || !suelta_(b.i) || b.t > 60) Object.assign(b, { f: 'mira', t: 0 });
      else if (ir(HU[b.i][0], HU[b.i][1], HU[b.i][2])) {
        coge(b.i);
        Object.assign(b, { f: 'lleva', t: 0 });
      }
    } else if (b.t > 0.7) {
      if (S.tr < 0) Object.assign(b, { f: 'mira', t: 0 });
      else if (!camion()) ir(CAR[0], CAR[1] - 3.4, 99);   // espera al lado, en alto
      else if (ir(CAR[0], CAR[1], P0) && carga()) Object.assign(b, { f: 'mira', t: 0 });
    }
  }
  // la gente: el de la cabina, el del mando a distancia y el que le hace señas al camión
  let op = null;
  const PEON = [[-7.6, 6.7, -0.9, 'kai', 0xf4f3ee, 'mando'], [6.4, 6.6, 1.7, 'pol2', 0xf2c21a, 'sena']].slice(0, FLOJO ? 1 : 2).map(([x, z, h, cara, c, of], i) => ({ x, z, h, cara, c, of, i, q: null })), v0 = V3();
  function gente(t) {
    if (!cerca(120) || !RIDERS.leo) return;
    if (!op) {
      op = GRUMOD.estibador('leo', 0, 0xf4f3ee);
      if (!op) return;
      N.cab.add(op.inn);
      op.inn.position.set(0, N.OPE[1] - N.CARRIL - 0.12, N.OPE[2]);
      op.inn.rotation.y = -Math.PI / 2;
      GRUMOD.postura(op, () => poseSeat(0, 0));
      return;
    }
    op.inn.visible = !(S.on && S.cam === 1);
    for (const p of PEON) {
      if (!p.q) {
        p.q = GRUMOD.estibador(p.cara, 0, p.c);
        if (!p.q) return;
        p.q.inn.position.set(p.x, 0.08, p.z);
        g.add(p.q.inn);
        OBST.push([...mundo(p.x, p.z), 0.25]);
        if (p.of === 'mando') {   // el mando a distancia, colgado del cuello
          p.m = new T.Mesh(mergeParts([[COCHES.rb(0.26, 0.12, 0.17, 0.03), 0xe8ab12, [0, 0, 0]], [COCHES.rb(0.2, 0.03, 0.12, 0.01), 0x1c1d1f, [0, 0.065, 0]], ...[-0.06, 0.06].map(x => [new T.CylinderGeometry(0.011, 0.014, 0.06, 8), 0x101112, [x, 0.1, 0.01]]), [new T.CylinderGeometry(0.014, 0.014, 0.02, 10), 0xd22a1e, [0, 0.085, -0.03]]]), MAT(0xffffff, 0.5, 0, { vertexColors: true }));
          p.m.position.set(0, 1.06, 0.33);
          p.q.body.add(p.m);
        }
        return;   // de uno en uno, sin tirones
      }
      const X = S.x - p.x, Z = S.z - p.z, a = p.of === 'mando' ? Math.atan2(Z, X) : p.h;
      p.a = p.a === undefined ? a : p.a + angDiff(p.a, a) * 0.03;
      p.q.inn.rotation.y = -p.a;
      GRUMOD.postura(p.q, () => {
        poseWalk({ ...STILL, sp: 0 }, p.q.h, 'kite', t + p.i * 3);
        if (p.of === 'mando') {
          const w = 0.012 * Math.sin(t * 5);
          for (const [M, E, s] of [[J.aF, J.eF, 1], [J.aB, J.eB, -1]]) {
            M.set(s * 0.13, 1.09 + s * w, 0.32);
            E.set(s * 0.31, 1.06, 0.06);
          }
          J.gF = J.gB = 0.9;
        } else if (TRU[K].T2.some(q => q.v > 0.3 && Math.hypot(...deM(q.cc).map((n, i) => n - [p.x, p.z][i])) < 40)) {   // que pase, que pase
          const s = Math.sin(t * 4.5);
          J.aF.set(0.4, 1.5 + 0.22 * s, 0.3 - 0.1 * s);
          J.eF.set(0.42, 1.28, 0.08);
          J.aB.set(-0.4, 1.5 - 0.22 * s, 0.3 + 0.1 * s);
          J.eB.set(-0.42, 1.28, 0.08);
        }
      });
    }
  }

  // =====================================================================================
  //  LA SALA Y CADA FOTOGRAMA
  // =====================================================================================
  const r2 = n => Math.round(n * 100) / 100, junta = () => {
    const o = [];
    for (let i = 0; i < HU.length; i += 5) o.push(S.L.slice(i, i + 5).reduceRight((a, c) => a * 6 + c + 1, 0));
    return o;
  };
  function net(st) {
    if (S.on) st.hid = 1;
    if (S.on || S.ev) st.pu = [S.on ? r2(S.x) : -100, r2(S.z), r2(S.y), r2(S.ab), S.tr, S.ev, S.evc, S.on ? S.ver : 0, ...(S.on ? junta() : [])];
  }
  function recibe(dt) {
    S.quien = null;
    for (const id in NET.peers) {
      const P = NET.peers[id], q = P.st && P.st.p && P.st.pu;
      if (!q) continue;
      if (P.puN === undefined) P.puN = q[5];
      else if (P.puN !== q[5]) {
        P.puN = q[5];
        if (CL.includes(q[6])) MUELLE.vete(K, 1010 + q[6]);
      }
      if (q[0] < -99 || S.on) continue;
      const k = clamp(dt * 7, 0, 1);
      S.quien = id;
      S.x += (clamp(q[0], -HX, HX) - S.x) * k;
      S.z += (clamp(q[1], -HZ, HZ) - S.z) * k;
      S.y += (clamp(q[2], 0, YMAX) - S.y) * k;
      S.ab += (clamp(q[3], 0, 1) - S.ab) * k;
      S.tr = CL.includes(q[4]) ? q[4] : -1;
      S.su = S.sv = 0;
      S.bot = { f: S.tr >= 0 ? 'lleva' : 'mira', t: 0 };
      if (q[7] === P.puV || q.length < 8 + Math.ceil(HU.length / 5)) continue;
      P.puV = q[7];
      S.ver = Math.max(S.ver, q[7]);
      S.L = HU.map((_, i) => Math.floor(q[8 + Math.floor(i / 5)] / 6 ** (i % 5)) % 6 - 1).map(c => CL.includes(c) ? c : -1);
      pinta();
    }
  }
  const bot = document.createElement('button');
  bot.id = 'bPue';
  bot.textContent = 'SUBIR AL PUENTE GRÚA';
  bot.addEventListener('click', entra);
  $('hud').append(bot);
  let n = 0;
  function tick(dt, t) {
    if (S.on && (WK.ph !== 'puente' || R.state !== 'walk' || !GAME.running)) deja();
    recibe(dt);
    if (n++ % 10 === 0) {
      const [x, z] = local(R.x, R.z), si = !S.on && GAME.running && R.state === 'walk' && WK.ph === 'free' && Math.abs(x) < LX && Math.abs(z) < LZ && !ocupado();
      bot.style.display = si ? 'block' : 'none';
      g.visible = cerca(IS_MOBILE ? 420 : 900);
    }
    fl.visible = false;
    if (!cerca(260)) return;
    if (!S.on && !S.quien) {
      oficio(dt);
      cierra(dt);
    }
    N.pose(S.x, S.z, S.y, S.su, S.sv, S.ab);
    lleva.forEach((m, c) => { m.visible = S.tr === c; });
    gente(t);
    if (S.on && S.guia && Math.hypot(S.guia[0] - S.x, S.guia[1] - S.z) > 0.6) {
      fl.visible = true;
      fl.position.set(S.guia[0], S.guia[2] + (S.tr >= 0 ? 2.6 : 1) + 0.2 * Math.sin(t * 5), S.guia[1]);
    }
  }
  const llega = () => {
    landAt(...mundo(...PIE));
    WK.cy = R.h = -g.rotation.y - 0.5;
  };
  return { S, HU, CAR, YMAX, P0, PIE, tick, net, entra, sal, paso, camara, marcador, accion, pulsa, llega, mueve, piso, vale, suelta_, cuantas, junta, camion };
})();
window.__PUE = PUENTE;
PLACES.push(['Nave de bobinas', ...NAVEMOD.mundo(...PUENTE.PIE), PUENTE.llega]);
bigEl.querySelector('.bmP').insertAdjacentHTML('beforeend', `<button data-i="${PLACES.length - 1}">Nave de bobinas</button>`);
ACT.puente = {   // su ficha (actividades.js)
  paso: PUENTE.paso, pon: GRUAS.ponlo, camara: PUENTE.camara, marcador: PUENTE.marcador, mando: 'MOVER', bajar: 'BAJAR', accion: '', musica: 'pie', sinMaterial: true,
};
