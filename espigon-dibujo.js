'use strict';
// =====================================================================================
//  EL ESPIGÓN DEL PUERTO Y LA DÁRSENA PEQUEÑA, dibujados: la escollera piedra a piedra, los cubos de hormigón, la carretera, el murete,
//  el camino de los pescadores con su barandilla, el dique de cajones, y los muelles con sus norays y sus neumáticos colgados.
//  Las medidas, las alturas y las piedras salen de espigon.js.
//
//  neumatico(x, y, z, ry): las piezas de un neumático de los que cuelgan del canto del muelle; lo usan también muelle.js y astillero.js.
// =====================================================================================
const ESPDIB = (() => {
  const { Y, CAMINO, MURO, EJE, DIQUE, TE, PLAZA, QUAI, RECODO, B2, INI, HOND, ROCAS, az, ancho, hueco, conMuro, conCamino, linea } = ESPIGON;
  const g = new T.Group();
  world.add(g);
  const TROZOS = [];   // lo que solo se dibuja de cerca: [malla, x, z, a cuántos metros]

  // =====================================================================================
  //  MATERIALES
  // =====================================================================================
  const manchas = (c, w, h, n, tono, r) => {
    for (let i = 0; i < n; i++) {
      const x = az(i, 21) * w, y = az(i, 22) * h, q = r * (0.3 + az(i, 23));
      for (const [a, b] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
        const G = c.createRadialGradient(x + a, y + b, 0, x + a, y + b, q);
        G.addColorStop(0, tono(i));
        G.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = G;
        c.fillRect(x + a - q, y + b - q, q * 2, q * 2);
      }
    }
  };
  const grano = (c, w, h, n, f) => {
    for (let i = 0; i < n; i++) {
      c.fillStyle = f(i);
      c.fillRect(az(i, 31) * w, az(i, 32) * h, 1 + 2 * az(i, 33), 1 + 2 * az(i, 34));
    }
  };
  const horm = canvasTex(512, 512, (c, w, h) => {   // hormigón viejo, con sus juntas y sus chorretones
    c.fillStyle = '#b4b0a5';
    c.fillRect(0, 0, w, h);
    manchas(c, w, h, 60, i => i % 2 ? 'rgba(70,64,54,.16)' : 'rgba(236,232,220,.2)', 90);
    grano(c, w, h, 5200, i => i % 3 ? 'rgba(60,56,48,.17)' : 'rgba(255,252,240,.2)');
    c.strokeStyle = 'rgba(50,46,40,.5)';
    c.lineWidth = 3;
    c.strokeRect(0, 0, w, h);
  }, { repeat: true });
  const asfT = canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#8b8a86';
    c.fillRect(0, 0, w, h);
    manchas(c, w, h, 46, i => i % 2 ? 'rgba(40,40,42,.15)' : 'rgba(210,206,196,.14)', 110);
    grano(c, w, h, 9000, i => i % 2 ? 'rgba(30,30,32,.22)' : 'rgba(225,222,212,.2)');
    c.strokeStyle = 'rgba(40,38,36,.35)';
    for (let i = 0; i < 9; i++) {   // grietas
      let x = az(i, 41) * w, y = az(i, 42) * h;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 14; k++) c.lineTo(x += (az(i * 20 + k, 43) - 0.4) * 24, y += (az(i * 20 + k, 44) - 0.5) * 26);
      c.stroke();
    }
  }, { repeat: true });
  const mH = MAT(0xffffff, 0.92, 0, { map: horm, vertexColors: true }), mA = MAT(0xffffff, 0.95, 0, { map: asfT, vertexColors: true }), mP = MAT(0xffffff, 0.75, 0, { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const VC = MAT(0xffffff, 0.7, 0.05, { vertexColors: true });
  // la piedra: oscura y brillante donde moja el mar, con vetas de cerca
  const mR = new T.MeshStandardMaterial({ roughness: 0.94, flatShading: true });
  mR.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tNoise: U.tNoise });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRo;').replace('#include <project_vertex>', '#include <project_vertex>\n vRo = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRo; uniform sampler2D tNoise; float gMo;').replace('#include <color_fragment>', `#include <color_fragment>
      { float n1 = texture2D(tNoise, vRo.xz * 0.21 + vRo.y * 0.13).r, n2 = texture2D(tNoise, vRo.xy * 1.1 + vRo.z * 0.7).r, n3 = texture2D(tNoise, vRo.zy * 0.33).r;
        diffuseColor.rgb *= 0.66 + 0.4 * n1 + 0.42 * n2;
        gMo = 1.0 - smoothstep(0.25, 0.95, vRo.y + (n3 - 0.5) * 0.7);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.36, 0.38, 0.33), gMo);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.075, 0.035), 0.55 * (1.0 - smoothstep(-0.1, 0.42, vRo.y + (n1 - 0.5) * 0.4))); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.35, gMo);');
  };

  // =====================================================================================
  //  LA ESCOLLERA
  // =====================================================================================
  function canto(semilla, fino = 2) {   // una piedra de cantera: una bola recortada por planos, así tiene caras y aristas
    const q = new T.IcosahedronGeometry(1, fino), p = q.attributes.position, v = V3(), PL_ = [];
    for (let i = 0; i < 11; i++) {
      const a = az(i, semilla) * TAU, b = az(i, semilla + 1) * 2 - 1, r = Math.sqrt(1 - b * b);
      PL_.push([V3(r * Math.cos(a), b, r * Math.sin(a)), 0.6 + 0.24 * az(i, semilla + 2)]);
    }
    PL_.push([V3(0, 1, 0.06).normalize(), 0.72]);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      for (const [n, d] of PL_) {
        const e = v.dot(n) - d;
        if (e > 0) v.addScaledVector(n, -e);
      }
      v.y /= 0.78;
      p.setXYZ(i, v.x * 1.18, v.y, v.z * 1.18);
    }
    q.computeVertexNormals();
    return q;
  }
  function cubo() {   // el cubo de hormigón, con las aristas matadas y los agujeros de la grúa
    const s = new T.Shape(), a = 1, r = 0.13;
    s.moveTo(-a + r, -a);
    for (const [x, y] of [[a - r, -a], [a, -a + r], [a, a - r], [a - r, a], [-a + r, a], [-a, a - r], [-a, -a + r]]) s.lineTo(x, y);
    const q = new T.ExtrudeGeometry(s, { depth: 2 - 2 * r, bevelThickness: r, bevelSize: 0, bevelSegments: 1, bevelEnabled: false });
    q.translate(0, 0, -1 + r);
    const t = mergeParts([[q, 0xffffff], [new T.BoxGeometry(2 - 2 * r, 2 - 2 * r, 2), 0xffffff], ...[[-0.45, -0.45], [0.45, 0.45], [0.45, -0.45], [-0.45, 0.45]].map(([x, z]) => [new T.CylinderGeometry(0.09, 0.09, 0.02, 12), 0x7d796f, [x, 1.003, z]])]);
    return t;
  }
  const mC = mR.clone();
  mC.onBeforeCompile = mR.onBeforeCompile;
  mC.vertexColors = true;
  // las dibuja a trozos, para no pintar las que no se ven. fondo: hasta dónde se siguen viendo, más sencillas, las que pasan de «lejos»
  function escollera(ROCAS, tonos, lejos, fondo = 0) {
    const LADO = 110, G_R = [canto(3), canto(7), canto(12), canto(17)], G_C = cubo(), col = new T.Color(), cu = new Map();
    ROCAS.forEach((o, i) => {
      const k = Math.floor(o.x / LADO) + '|' + Math.floor(o.z / LADO) + '|' + (o.tipo ? 'c' : i % 4);
      if (!cu.has(k)) cu.set(k, []);
      cu.get(k).push(o);
    });
    for (const [k, L] of cu) {
      const n = k.split('|')[2], m = new T.InstancedMesh(n === 'c' ? G_C : G_R[n], n === 'c' ? mC : mR, L.length);
      let x = 0, z = 0;
      L.forEach((o, i) => {
        Obj.position.set(o.x, o.y, o.z);
        Obj.rotation.set(o.rx, o.ry, o.rz);
        Obj.scale.set(o.sx, o.sy, o.sz);
        Obj.updateMatrix();
        m.setMatrixAt(i, Obj.matrix);
        m.setColorAt(i, col.set(o.tipo ? [0xb9b5aa, 0xa7a398, 0xc4c0b4][Math.floor(o.t * 3)] : tonos[Math.floor(o.t * 6)]));
        x += o.x / L.length;
        z += o.z / L.length;
      });
      m.castShadow = !IS_MOBILE;
      m.receiveShadow = true;
      g.add(m);
      TROZOS.push([m, x, z, lejos]);
      if (!fondo) continue;
      const b = new T.InstancedMesh(canto(3, IS_MOBILE ? 0 : 1), mR, L.length);
      b.instanceMatrix = m.instanceMatrix;
      b.instanceColor = m.instanceColor;
      b.receiveShadow = true;
      g.add(b);
      TROZOS.push([b, x, z, fondo, lejos]);
    }
  }
  escollera(ROCAS, [0x9c9080, 0x877d6e, 0xab9f8c, 0x776f64, 0xb5a78f, 0x8e8272], FLOJO ? 260 : IS_MOBILE ? 420 : 950);

  // =====================================================================================
  //  LAS CINTAS: carretera, camino, taludes y cantos, siguiendo una línea
  // =====================================================================================
  // de v0 a v1 metros del eje y de la altura y0 a la y1, entre los metros d0 y d1. e: cuántos metros ocupa la textura
  function cinta(G, l, d0, d1, v0, v1, y0, y1, e = 6, c = 1, c1 = c) {
    const D = [d0];
    for (const t of l.T_) {
      for (let d = Math.max(d0, t.d0) + 8; d < Math.min(d1, t.d0 + t.L) - 4; d += 8) D.push(d);
      if (t.d0 > d0 && t.d0 < d1) D.push(t.d0 - 0.001, t.d0 + 0.001);
    }
    D.push(d1);
    D.sort((a, b) => a - b);
    const f = v => typeof v === 'function' ? v : () => v, V0 = f(v0), V1 = f(v1);
    let ant = -1, w = 0;
    for (const d of D) {
      const a = l.en(d, V0(d)), b = l.en(d, V1(d));
      w = Math.hypot(V1(d) - V0(d), y1 - y0);
      // la normal: perpendicular a la cinta y al rumbo
      const s = Math.sin(a[2]), k = Math.cos(a[2]), dv = V1(d) - V0(d), dy = y1 - y0, n = Math.hypot(dv, dy) || 1, ho = -dy / n, ve = dv / n, sg = ve < 0 || ve === 0 && ho < 0 ? -1 : 1;
      const i = G.v(a[0], y0, a[1], s * ho * sg, ve * sg, -k * ho * sg, d / e, 0, c);
      G.v(b[0], y1, b[1], s * ho * sg, ve * sg, -k * ho * sg, d / e, w / e, c1);
      if (ant >= 0) {
        if (sg > 0) G.quad(ant, i, i + 1, ant + 1);
        else G.quad(ant, ant + 1, i + 1, i);
      }
      ant = i;
    }
  }
  // un canto vertical que mira hacia fuera (lado: 1, el del mar; -1, el otro), con la marca verde del agua
  function pared(G, l, d0, d1, v, y1, y0, lado, e = 6) {
    const F = [[y1, 1], [Math.max(y0, 0.75), 0.86], [Math.max(y0, 0.42), 0.42], [y0, 0.3]].filter((q, i, A) => i === 0 || q[0] < A[i - 1][0] - 0.01);
    for (let i = 1; i < F.length; i++) {
      const D = [d0];
      for (const t of l.T_) if (t.d0 > d0 && t.d0 < d1) D.push(t.d0 - 0.001, t.d0 + 0.001);
      for (let d = d0 + 24; d < d1 - 2; d += 24) D.push(d);
      D.push(d1);
      D.sort((a, b) => a - b);
      let ant = -1;
      for (const d of D) {
        const [x, z, a] = l.en(d, v), nx = Math.sin(a) * lado, nz = -Math.cos(a) * lado, k = G.v(x, F[i][0], z, nx, 0, nz, d / e, F[i][0] / e, F[i][1]);
        G.v(x, F[i - 1][0], z, nx, 0, nz, d / e, F[i - 1][0] / e, F[i - 1][1]);
        if (ant >= 0) {
          if (lado < 0) G.quad(ant, k, k + 1, ant + 1);
          else G.quad(ant, ant + 1, k + 1, k);
        }
        ant = k;
      }
    }
  }
  const malla = (G, m, sombra = false) => {
    if (!G.i.length) return null;
    const o = new T.Mesh(G.build(), m);
    o.receiveShadow = true;
    o.castShadow = sombra;
    g.add(o);
    return o;
  };
  const plano = (G, P, y, e, c = 1) => {   // un contorno llano
    const q = P.map(p => new T.Vector2(p[0], p[1]));
    if (T.ShapeUtils.area(q) < 0) q.reverse();
    const b = q.map(p => G.v(p.x, y, p.y, 0, 1, 0, p.x / e, p.y / e, c));
    for (const f of T.ShapeUtils.triangulateShape(q, [])) G.i.push(b[f[0]], b[f[2]], b[f[1]]);
  };

  // =====================================================================================
  //  LOS DOS BRAZOS
  // =====================================================================================
  const A = new Geo(), H = new Geo(), PI_ = new Geo(), Tl = new Geo(), fin = EJE.L + 2;
  {
    cinta(A, EJE, 24, fin, -6.4, 6.6, Y + 0.03, Y + 0.03, 9);
    cinta(A, EJE, 24, fin, -10.2, -6.4, Y + 0.02, Y + 0.02, 9, 0.62);   // el arcén, de asfalto viejo
    plano(A, PLAZA, Y + 0.012, 9, 0.8);
    cinta(H, EJE, 30, INI + 62, 6.6, 9.6, Y + 0.02, Y - 0.1, 5, 0.95);
    cinta(H, EJE, RECODO - 14, B2 + 6, 6.6, 9.8, Y + 0.02, Y - 0.1, 5, 0.95);
    // la carretera de la explanada, que llega hasta aquí dando la vuelta por la escollera
    const C = new T.CatmullRomCurve3([[2098, -147], [2079, -172], [2070, -205], [2065, -250], [2073, -270], [2092, -279], [2180, -291], [2228, -297], [2246, -293], [2262, -282], [2300, -252], [2400, -171], [2431, -144], [2443, -125], [2452, -112], [2466, -106], [2480, -106.5],
      [2494, -110]].map(p => V3(p[0], 0, p[1])), false, 'centripetal'), W = linea(C.getSpacedPoints(130).map(p => [p.x, p.z]));
    cinta(A, W, 0, W.L, -5.6, 5.6, Y + 0.022, Y + 0.022, 9, 0.62);
    for (const v of [-4.4, 4.4]) cinta(PI_, W, 0, W.L - 3, v - 0.07, v + 0.07, Y + 0.045, Y + 0.045, 5, 0.86);
    cinta(PI_, W, 0, W.L - 3, -0.07, 0.07, Y + 0.045, Y + 0.045, 5, 0.86);
    cinta(H, EJE, INI + 62, RECODO - 14, 6.6, 9.2, Y + 0.02, Y + 0.02, 5, 0.9);   // debajo del murete, lo que se ve por los huecos
    // el camino de los pescadores
    const c0 = INI + 60, c1 = RECODO - 14;
    cinta(H, EJE, c0, c1, 9.2, 12.4, CAMINO, CAMINO, 4, 1.04);
    pared(H, EJE, c0, c1, 12.4, CAMINO, 0.9, 1, 4);
    pared(H, EJE, c0, c1, 9.2, CAMINO, Y, -1, 4);
    // la pintura: la raya del centro y las de los lados
    for (let d = 28; d < fin - 8; d += 9) cinta(PI_, EJE, d, d + 4, -0.07, 0.07, Y + 0.05, Y + 0.05, 5, 0.86);
    for (const v of [-6.2, 6.2]) cinta(PI_, EJE, 26, fin - 4, v - 0.06, v + 0.06, Y + 0.05, Y + 0.05, 5, 0.8);
    // el talud de debajo de las piedras: es lo que se ve de lejos
    cinta(Tl, EJE, 6, fin, 9, ancho, 1.55, -2.2, 7, 0.62, 0.4);
    cinta(Tl, EJE, 6, fin, -10.2, -16.4, 1.5, -2, 7, 0.7, 0.45);
    const o = linea([[2796, -198], [2820, -204], [2842, -210], [2861, -217], [2867, -238], [2861, -257], [2847, -268]]);
    cinta(Tl, o, 0, o.L, 5, -4, 1.9, -2, 7, 0.7, 0.45);
    for (const [l, a, b] of [[ESPIGON.MORRO, 6, -6.4], [ESPIGON.OESTE, -4, 4]]) cinta(Tl, l, 0, l.L, a, b, 1.6, -1.9, 7, 0.72, 0.45);
    const n = [];
    for (let k = 0; k <= 14; k++) n.push([ESPIGON.PUNTA[0] + Math.cos(k / 14 * TAU) * 4, ESPIGON.PUNTA[1] + Math.sin(k / 14 * TAU) * 4]);
    cinta(Tl, linea(n), 0, linea(n).L - 0.01, -3.9, 6, 1.6, -1.9, 7, 0.72, 0.45);
  }
  // el murete: bloques de hormigón con su bisel, y los huecos por donde se pasa al camino
  const MU = [];
  {
    const tramo = (a, b) => {
      for (let d = a; d < b - 0.4; d += 4) {
        const l = Math.min(3.94, b - d), [x, z, h] = EJE.en(d + l / 2, 6.6);
        MU.push({ x, y: Y - 0.05, z, ry: -h, sx: l, sy: 1, sz: 1, c: [0xffffff, 0xe9e6de, 0xf6f4ee][Math.floor(az(MU.length, 51) * 3)] });
      }
    };
    let ini = null;
    for (let d = INI + 60; d < EJE.L; d += 0.1) {
      const hay = conMuro(d) && !hueco(d);
      if (hay && ini === null) ini = d;
      if (!hay && ini !== null) {
        tramo(ini, d);
        ini = null;
      }
    }
    const s = new T.Shape([[0, 0], [2.6, 0], [2.6, 0.95], [2.15, 1.42], [0.18, 1.45], [0, 1.3]].map(p => new T.Vector2(...p)));
    const q = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
    q.translate(0, 0, -0.5);
    q.rotateY(Math.PI / 2);   // a lo largo, X; de la carretera al mar, -Z
    const uv = q.attributes.uv, po = q.attributes.position, no = q.attributes.normal;
    for (let i = 0; i < uv.count; i++) {   // cada cara, con la textura de frente
      const nx = Math.abs(no.getX(i)), ny = Math.abs(no.getY(i));
      uv.setXY(i, (nx > 0.7 ? po.getZ(i) : po.getX(i) * 3.9) * 0.22 + 0.06, (ny > 0.7 ? po.getZ(i) : po.getY(i)) * 0.22 + 0.07);
    }
    const by = {};
    for (const o of MU) (by[Math.floor(o.x / 140) + '|' + Math.floor(o.z / 140)] ||= []).push(o);
    for (const l of Object.values(by)) inst(q, MAT(0xffffff, 0.92, 0, { map: horm }), l, g, true);
  }
  // la barandilla del camino: postes, tres tubos y, de vez en cuando, un paso a las piedras
  const pasoRocas = d => (d - INI) % 46 < 1.8;
  {
    const PO = [], TU = [];
    for (let d = INI + 60.5; d < RECODO - 15; d += 2) {
      const [x, z, h] = EJE.en(d, 12.2);
      if (!pasoRocas(d) || !pasoRocas(d - 2)) PO.push({ x, y: CAMINO, z });
      if (pasoRocas(d) || pasoRocas(d + 1.9)) continue;
      const [a, b] = EJE.en(d + 1, 12.2);
      TU.push({ x: a, y: CAMINO, z: b, ry: -h });
      for (const u of [0, 0.5, 1, 1.5]) {
        const [i, j] = EJE.en(d + u, 12.2);
        OBST.push(Object.assign([i, j, 0.1], { va: CAMINO + 1.05 }));
      }
    }
    const G1 = mergeParts([[new T.CylinderGeometry(0.03, 0.03, 1.05, 8), 0xffffff, [0, 0.525, 0]], [new T.CylinderGeometry(0.075, 0.075, 0.02, 10), 0xc9cccd, [0, 0.01, 0]], [new T.SphereGeometry(0.036, 8, 6), 0xffffff, [0, 1.06, 0]]]);
    const G2 = mergeParts([1.03, 0.68, 0.34].map((y, i) => [new T.CylinderGeometry(i ? 0.017 : 0.028, i ? 0.017 : 0.028, 2, 7), 0xffffff, [0, y, 0], [0, 0, Math.PI / 2]]));
    const mt = MAT(0xb7c0c4, 0.4, 0.55, { vertexColors: true });
    for (const m of [...instChunks(G1, mt, PO, true), ...instChunks(G2, mt, TU, true)]) TROZOS.push([m, 2680, -190, IS_MOBILE ? 420 : 900]);
  }
  // ---- la plaza del recodo: la caseta, el transformador y la torre de la luz
  {
    const P = [], [x, z] = [2838, -238], hu = (a, b, c, k, u, y, v, r = 0) => P.push([new T.BoxGeometry(a, b, c), k, [u, y, v], [0, r, 0]]);
    hu(3.2, 2.7, 7.4, 0xd8d3c5, 0, 1.35, 0, 0.1);
    hu(3.5, 0.18, 7.7, 0xa9a599, 0, 2.78, 0, 0.1);
    hu(0.06, 1.95, 0.95, 0x4d6b5a, -1.62, 1, 1.4, 0.1);
    hu(0.06, 0.6, 0.9, 0x2b3134, -1.62, 1.7, -1.4, 0.1);
    hu(3, 2.2, 3, 0xd9c7a6, 0.6, 1.1, 8.2, 0.1);
    P.push([new T.ConeGeometry(2.5, 1.1, 4), 0xa5502f, [0.6, 2.75, 8.2], [0, Math.PI / 4 + 0.1, 0]]);
    P.push([new T.CylinderGeometry(0.12, 0.2, 11, 10), 0xdfe3e4, [9, 5.5, 4]], [new T.CylinderGeometry(0.5, 0.6, 0.5, 12), 0xaaa79c, [9, 0.25, 4]], [new T.BoxGeometry(1.3, 0.12, 0.4), 0x3a4044, [9, 11, 4]]);
    const m = new T.Mesh(mergeParts(P), VC);
    m.position.set(x, Y, z);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    OBST.push([x, z - 2.2, 2.2], [x, z + 2.2, 2.2], [x, z, 1.9], [x + 0.6, z + 8.2, 2.1], [x + 9, z + 4, 0.5]);
  }

  // =====================================================================================
  //  EL DIQUE DE CAJONES: a plomo por los dos lados, con el espaldón en escalones y norays en el canto de dentro
  // =====================================================================================
  const neu = [], nor = [];   // neumáticos y norays: [x, z, rumbo]
  {
    const L = DIQUE.L, t0 = DIQUE.de(3829, -664)[0], t1 = DIQUE.de(3868, -672)[0];
    cinta(H, DIQUE, 0, L, -10, 7.4, Y + 0.01, Y + 0.01, 11, 0.98);
    cinta(H, DIQUE, 0, L, 7.4, 8.8, MURO, MURO, 5);
    cinta(H, DIQUE, 0, L, 8.8, 10, 5, 5, 5, 1.05);
    pared(H, DIQUE, 0, L, 7.4, MURO, Y, -1, 5);
    pared(H, DIQUE, 0, L, 8.8, 5, MURO, -1, 5);
    pared(H, DIQUE, 0, L, 10, 5, -3, 1, 11);
    pared(H, DIQUE, 0, t0, -10, Y, -3, -1, 11);
    pared(H, DIQUE, t1, L, -10, Y, -3, -1, 11);
    for (const [d, s] of [[0, -1], [L, 1]]) {   // las dos puntas
      const [a, b, h] = DIQUE.en(d, -10), [c, e] = DIQUE.en(d, 7.4), [f, i] = DIQUE.en(d, 10), nx = Math.cos(h) * s, nz = Math.sin(h) * s;
      for (const [p, q, y] of [[[a, b], [c, e], Y], [[c, e], [f, i], 5]]) {
        const k = G4(H, p, q, y, nx, nz);
        if (s > 0) H.quad(k, k + 1, k + 2, k + 3);
        else H.quad(k, k + 3, k + 2, k + 1);
      }
    }
    for (let d = 14; d < L; d += 22) if (d < t0 - 2 || d > t1 + 2) {
      const [x, z, h] = DIQUE.en(d, -9.4), [a, b] = DIQUE.en(d + 7, -10.2);
      nor.push([x, z, h]);
      neu.push([a, b, h, 1]);
    }
    plano(H, TE, Y + 0.012, 11, 0.98);
    for (let i = 2; i <= TE.length; i++) {
      const l = linea([TE[i - 1], TE[i % TE.length]]);
      pared(H, l, 0, l.L, 0, Y, -3, 1, 11);
      for (let d = 5; d < l.L - 2; d += 9) {
        const [x, z, h] = l.en(d, 0.2);
        neu.push([x, z, h + Math.PI, 1]);
      }
    }
    // la luz de la punta: torre roja con su linterna
    const [x, z] = DIQUE.en(L - 7, 2), P = [[new T.CylinderGeometry(1.5, 1.7, 0.8, 20), 0xb9b5aa, [0, 0.4, 0]], [new T.CylinderGeometry(0.8, 1.1, 6, 20), 0xc22d24, [0, 3.8, 0]], [new T.CylinderGeometry(1.25, 1.25, 0.16, 20), 0xe9e7e0, [0, 6.85, 0]],
      [new T.CylinderGeometry(0.5, 0.5, 1.1, 14), 0xf4f1e6, [0, 7.45, 0]], [new T.SphereGeometry(0.62, 14, 8, 0, TAU, 0, Math.PI / 2), 0xc22d24, [0, 8, 0]], [new T.TorusGeometry(1.2, 0.03, 6, 24), 0xe9e7e0, [0, 7.8, 0], [Math.PI / 2, 0, 0]]];
    for (let i = 0; i < 10; i++) P.push([new T.CylinderGeometry(0.025, 0.025, 0.95, 6), 0xe9e7e0, [Math.cos(i / 10 * TAU) * 1.2, 7.35, Math.sin(i / 10 * TAU) * 1.2]]);
    const m = new T.Mesh(mergeParts(P), VC);
    m.position.set(x, Y, z);
    m.castShadow = true;
    g.add(m);
    OBST.push([x, z, 1.7]);
  }
  function G4(G, p, q, y, nx, nz) {
    const k = G.v(p[0], -3, p[1], nx, 0, nz, 0, 0, 0.3);
    G.v(p[0], y, p[1], nx, 0, nz, 0, 1, 1);
    G.v(q[0], y, q[1], nx, 0, nz, 1.6, 1, 1);
    G.v(q[0], -3, q[1], nx, 0, nz, 1.6, 0, 0.3);
    return k;
  }

  // =====================================================================================
  //  LA DÁRSENA: la losa lleva la misma foto aérea que el suelo de alrededor; el canto, de hormigón
  // =====================================================================================
  {
    const S = new Geo(), t = Math.floor((1900 - TERR.x0) / TILE), foto = (x, z) => [(x - TERR.x0 - t * TILE) / TILE, 1 - (z - TERR.z0) / TILE];
    for (const q of QUAI) {
      const l = linea([q.a, q.b]), at = (u, v) => [q.a[0] + q.c * u + q.s * v, q.a[1] + q.s * u - q.c * v];
      const E = [at(-1, 0.4), at(q.L + 1, 0.4), at(q.L + 1, HOND), at(-1, HOND)], b = E.map(p => S.v(p[0], Y + 0.012, p[1], 0, 1, 0, ...foto(...p)));
      S.quad(b[0], b[1], b[2], b[3]);
      cinta(H, l, -0.35, q.L + 0.35, 0, 1.15, Y + 0.03, Y + 0.03, 4, 1.02);
      pared(H, l, -0.35, q.L + 0.35, 0, Y + 0.03, -3, -1, 6);
      const mole = q === QUAI[3];
      for (let d = mole ? 6 : 4; d < q.L - 2; d += mole ? 7.5 : 5.2) {
        const [x, z, h] = l.en(d, -0.16);
        neu.push([x, z, h, az(neu.length, 61) < 0.3 ? 2 : 1]);
      }
      for (let d = 9; d < q.L - 4; d += 15) {
        const [x, z, h] = l.en(d, 0.62);
        nor.push([x, z, h]);
        OBST.push([x, z, 0.12]);
      }
    }
    const m = malla(S, landMat(TILES[t]));
    m.material.polygonOffset = true;
    m.material.polygonOffsetFactor = -1;
    // la caseta de ladrillo de la bocana y las dos luces
    const P = [], [cx, cz] = [1873.6, 101], w = 0x9d9a90;
    P.push([new T.BoxGeometry(8.6, 2.6, 6), 0xb4735a, [0, 1.3, 0]], [new T.BoxGeometry(9.1, 0.2, 6.5), 0xbd7458, [0, 2.7, 0]], [new T.BoxGeometry(1, 2, 0.08), 0x46565e, [1.4, 1, 3.03]], [new T.BoxGeometry(1.2, 0.8, 0.08), 0x222a2e, [-1.8, 1.6, 3.03]], [new T.BoxGeometry(1, 0.4, 1), w, [1.8, 3, 0.4]], [new T.BoxGeometry(1, 0.4, 1), w, [-1.2, 3, -0.6]]);
    const c = new T.Mesh(mergeParts(P), VC);
    c.position.set(cx, Y, cz);
    c.rotation.y = -0.73;
    c.castShadow = c.receiveShadow = true;
    g.add(c);
    for (const u of [-2.4, 0, 2.4]) OBST.push([cx + Math.cos(0.73) * u, cz + Math.sin(0.73) * u, 2.8]);
    const luz = (x, z, k) => {
      const q = new T.Mesh(mergeParts([[new T.CylinderGeometry(0.3, 0.42, 3.4, 14), k, [0, 1.7, 0]], [new T.CylinderGeometry(0.55, 0.55, 0.1, 14), 0xe9e7e0, [0, 3.45, 0]], [new T.SphereGeometry(0.26, 12, 8), 0xf6f3e8, [0, 3.75, 0]], [new T.CylinderGeometry(0.7, 0.8, 0.5, 14), 0xb9b5aa, [0, 0.1, 0]]]), VC);
      q.position.set(x, Y, z);
      q.castShadow = true;
      g.add(q);
      OBST.push([x, z, 0.8]);
    };
    luz(1884, 113, 0x2e8b45);
    luz(1927, 154, 0xc22d24);
  }
  malla(A, mA);
  malla(H, mH, true);
  malla(PI_, mP);
  malla(Tl, MAT(0xa89c88, 0.96, 0, { map: horm, vertexColors: true }));

  // =====================================================================================
  //  LOS NEUMÁTICOS Y LOS NORAYS
  // =====================================================================================
  // un neumático de camión: la banda de rodar con sus tacos, el flanco y el hueco de dentro
  const rueda = (r = 0.5, w = 0.26) => {
    const s = [[0.56, -0.5], [0.72, -0.56], [0.93, -0.5], [1, -0.36], [1, 0.36], [0.93, 0.5], [0.72, 0.56], [0.56, 0.5], [0.6, 0.3], [0.6, -0.3], [0.56, -0.5]].map(([a, b]) => new T.Vector2(a * r, b * w));
    return new T.LatheGeometry(s, IS_MOBILE ? 14 : 22);
  };
  function neumatico(x, y, z, ry = 0, r = 0.5) {   // pegado a una pared que mira a +Z (girada ry), colgado de dos cadenas
    const c = Math.cos(ry), s = Math.sin(ry), at = (u, h, v) => [x + u * c + v * s, y + h, z - u * s + v * c], P = [[rueda(r), 0x1b1c1e, [x, y, z], [Math.PI / 2, 0, -ry]]];
    for (const u of [-1, 1]) P.push([new T.CylinderGeometry(0.022, 0.022, 0.95, 5), 0x4a3a30, at(u * r * 0.42, r * 0.9 + 0.36, -0.04), [0, ry, u * 0.14]]);
    return P;
  }
  {
    const G = mergeParts([[rueda(), 0x232426, [0, 0, 0], [Math.PI / 2, 0, 0]], ...[-1, 1].map(u => [new T.CylinderGeometry(0.022, 0.022, 1.1, 5), 0x59463a, [u * 0.21, 0.85, -0.04], [0, 0, u * 0.12]]),
      ...(IS_MOBILE ? [] : Array.from({ length: 18 }, (_, i) => [new T.BoxGeometry(0.05, 0.035, 0.2), 0x17181a, [Math.cos(i / 18 * TAU) * 0.5, Math.sin(i / 18 * TAU) * 0.5, 0], [0, 0, i / 18 * TAU + Math.PI / 2]]))]);
    const L = [];
    for (const [x, z, h, n] of neu) for (let i = 0; i < n; i++) L.push({ x, y: 0.98 - i * 0.92, z, ry: -h, rz: (az(L.length, 62) - 0.5) * 0.3, s: 0.92 + 0.22 * az(L.length, 63) });
    for (const m of instChunks(G, MAT(0xffffff, 0.86, 0, { vertexColors: true }), L, true)) TROZOS.push([m, 0, 0, 0]);
    const N = mergeParts([[new T.CylinderGeometry(0.2, 0.27, 0.42, 14), 0x3c3f42, [0, 0.21, 0]], [new T.CylinderGeometry(0.31, 0.27, 0.16, 14), 0x494d50, [0, 0.48, 0]], [new T.SphereGeometry(0.3, 14, 6, 0, TAU, 0, Math.PI / 2), 0x494d50, [0, 0.55, 0], [0, 0, 0], [1, 0.35, 1]], [new T.CylinderGeometry(0.42, 0.42, 0.05, 14), 0x2f3234, [0, 0.03, 0]]]);
    instChunks(N, MAT(0xffffff, 0.55, 0.35, { vertexColors: true }), nor.map(([x, z]) => ({ x, y: Y + 0.02, z })), true);
  }

  // =====================================================================================
  //  CADA FOTOGRAMA: de lejos no se dibujan las piedras, y de cerca salpica el mar
  // =====================================================================================
  let n = 0;
  function tick(dt) {
    const c = camera.position;
    if (n++ % 12 === 0) for (const [m, x, z, r, r0] of TROZOS) if (r) {
      const d = Math.hypot(c.x - x, c.z - z);
      m.visible = d < r && !(d < r0);
    }
    if (c.x < 1800 || GAME.paused || Math.random() > dt * 2.2) return;
    const q = ROCAS[Math.floor(Math.random() * ROCAS.length)], d = Math.hypot(q.x - c.x, q.z - c.z);
    if (q.y > -0.4 || d > 90 || c.x < 2040 && c.z > 0) return;
    for (let i = 0; i < 16; i++) emit(q.x + (Math.random() - 0.5) * 2, 0.25, q.z + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 1.6, 1.4 + Math.random() * 2.6, (Math.random() - 0.5) * 1.6, 0.16 + Math.random() * 0.25, 0.8);
  }
  return { g, tick, escollera, cinta, pared, plano, malla, Geo, horm, mH, VC, neumatico, rueda, TROZOS, pasoRocas };
})();
