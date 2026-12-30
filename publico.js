'use strict';
// =====================================================================================
//  EL PÚBLICO: mucha gente mirando sin que cueste casi nada. Son figuras de verdad (los bañistas y las chicas del juego, ya con su postura) bajadas a
//  unas 1.900 caras y guardadas en publico.bin; de cada postura se dibujan todas de una vez, cada una con su piel, su pelo y su color.
//  Las mueve la propia gráfica: mecen los brazos, dan botes cuando pasa algo (PUBLICO.anima) y flotan.
//    PUBLICO.pon(lista, radio): lista = [{n: postura, x, y, z, h: hacia dónde mira, c: ropa, piel, pelo, agua: 1, tumba: 1}]
//    Posturas: st de pie · up brazos arriba · cl aplaudiendo · si sentado · ri con los brazos en un flotador; acabada en M (chico) o F (chica)
//  Aquí también, la gente de las cucañas: en el muelle y en el agua, con sus flotadores.
// =====================================================================================
const PUBLICO = (() => {
  const { Y, az, QUAI, AGUA, dentroDe } = ESPIGON, U_ = { t: { value: 0 }, a: { value: 0 } }, GRUPOS = [], ESPERA = [];
  const PIEL = [0xe0a987, 0xc98c68, 0xb3744f, 0xedbd9f, 0x8a5638, 0xd59b78], PELO = [0x1d130d, 0x2c1a10, 0x4a2d18, 0x120d0a, 0x8a5e32, 0x5b2f1a];
  const ROPA = [0xd8322a, 0x1f6fd0, 0xf2a21a, 0x18977f, 0x1c2f6b, 0xe85a8a, 0x7a3fb0, 0x20242a, 0xf0efe9, 0x5fb52e, 0xe8632a, 0x37b5d6];
  let GEO = null;
  const mueve = (s, brazos) => {   // lo que mueve la gráfica; aF = [desfase, si flota]
    s.uniforms.uTp = U_.t;
    s.uniforms.uAp = U_.a;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n attribute vec2 aF; uniform float uTp; uniform float uAp;' + (brazos ? ' attribute float aParte; attribute vec3 aPiel; attribute vec3 aPelo;' : ''))
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { float f = aF.x; ` + (brazos ? `float up = smoothstep(1.4, 1.9, position.y);
          transformed.x += up * 0.08 * sin(uTp * (3.0 + 2.0 * fract(f)) + f) + 0.012 * position.y * sin(uTp * 0.9 + f);
          transformed.z += 0.07 * min(position.y, 0.0) * sin(uTp * 1.7 + f + step(0.0, position.x) * 2.4);
          transformed.y += (1.0 - aF.y) * uAp * 0.13 * max(0.0, sin(uTp * (7.0 + 2.0 * fract(f)) + f * 3.0));` : '') + `
          transformed.y += aF.y * (0.05 * sin(uTp * 1.25 + f) + 0.03 * sin(uTp * 2.1 + f * 2.0)); transformed.x += aF.y * 0.04 * position.y * sin(uTp * 1.1 + f); }`);
    if (brazos) s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vColor.xyz = aParte < 0.5 ? aPiel : aParte < 1.5 ? instanceColor.xyz : aPelo;');
  };
  const mG = MAT(0xffffff, 0.72, 0), mF = MAT(0xffffff, 0.34, 0, { vertexColors: true });
  mG.onBeforeCompile = s => mueve(s, true);
  mG.customProgramCacheKey = () => 'publico';
  mF.onBeforeCompile = s => mueve(s, false);
  mF.customProgramCacheKey = () => 'flota';
  fetch('publico.bin?v=1').then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => {
    const d = new DataView(b), G = {};
    let p = 4;
    for (let k = d.getUint32(0, true); k > 0; k--) {
      const n = String.fromCharCode(d.getUint8(p), d.getUint8(p + 1), d.getUint8(p + 2)), nv = d.getUint32(p + 4, true), ni = d.getUint32(p + 8, true), g = new T.BufferGeometry();
      p += 12;
      const po = new Float32Array(nv * 3), no = new Float32Array(nv * 3), pa = new Float32Array(nv), ix = new Uint16Array(ni);
      for (let i = 0; i < nv * 3; i++, p += 2) po[i] = d.getInt16(p, true) / 2000;
      for (let i = 0; i < ni; i++, p += 2) ix[i] = d.getUint16(p, true);
      for (let i = 0; i < nv * 3; i++) no[i] = d.getInt8(p++) / 126;
      for (let i = 0; i < nv; i++) pa[i] = d.getUint8(p++);
      g.setAttribute('position', new T.BufferAttribute(po, 3));
      g.setAttribute('normal', new T.BufferAttribute(no, 3));
      g.setAttribute('aParte', new T.BufferAttribute(pa, 1));
      g.setIndex(new T.BufferAttribute(ix, 1));
      G[n] = g;
    }
    GEO = G;
    for (const f of ESPERA.splice(0)) f();
  }).catch(e => console.warn('público', e));

  const qy = new T.Quaternion(), qx = new T.Quaternion(), EX = V3(1, 0, 0), col = new T.Color();
  function malla(geo, mat, L, padre) {
    const g = geo.clone(), m = new T.InstancedMesh(g, mat, L.length), F = new Float32Array(L.length * 2), PI = new Float32Array(L.length * 3), PE = new Float32Array(L.length * 3);
    L.forEach((o, i) => {
      qy.setFromAxisAngle(UP, Math.PI / 2 - o.h);
      if (o.tumba) qy.multiply(qx.setFromAxisAngle(EX, -Math.PI / 2));
      const s = o.s || 1;
      Obj.matrix.compose(V3(o.x, o.y, o.z), qy, V3(s, s, s));
      m.setMatrixAt(i, Obj.matrix);
      F[i * 2] = o.f ?? (o.f = (o.x * 1.7 + o.z * 2.3) % TAU);
      F[i * 2 + 1] = o.agua ? 1 : 0;
      if (o.piel === undefined) return;
      m.setColorAt(i, col.set(o.c));
      col.set(o.piel).toArray(PI, i * 3);
      col.set(o.pelo).toArray(PE, i * 3);
    });
    g.setAttribute('aF', new T.InstancedBufferAttribute(F, 2));
    if (L[0].piel !== undefined) {
      g.setAttribute('aPiel', new T.InstancedBufferAttribute(PI, 3));
      g.setAttribute('aPelo', new T.InstancedBufferAttribute(PE, 3));
    }
    m.castShadow = !IS_MOBILE;
    m.receiveShadow = true;
    padre.add(m);
  }
  function pon(L, r = IS_MOBILE ? 260 : 460) {
    const g = new T.Group(), c = [L.reduce((s, o) => s + o.x, 0) / L.length, L.reduce((s, o) => s + o.z, 0) / L.length];
    g.visible = false;
    world.add(g);
    GRUPOS.push({ g, c, r });
    const haz = () => {
      const by = {};
      L.forEach((o, i) => {
        const chica = o.n.endsWith('F');
        o.c ??= ROPA[Math.floor(az(i, 91) * ROPA.length)];
        o.piel ??= PIEL[Math.floor(az(i, 92) * PIEL.length)];
        o.pelo ??= PELO[Math.floor(az(i, 93) * PELO.length)];
        o.s ??= (chica ? 0.95 : 1) * (0.95 + 0.1 * az(i, 94));
        (by[o.n] ||= []).push(o);
      });
      for (const n in by) if (GEO[n]) malla(GEO[n], mG, by[n], g);
    };
    if (GEO) haz();
    else ESPERA.push(haz);
    return g;
  }

  // =====================================================================================
  //  LOS FLOTADORES
  // =====================================================================================
  function tubo(P, r) {   // un tubo por unos puntos, más fino hacia el final
    const c = new T.CatmullRomCurve3(P.map(p => V3(...p))), g = new T.TubeGeometry(c, 16, 1, 12), p = g.attributes.position, q = V3(), n = V3();
    for (let i = 0; i < p.count; i++) {
      const u = Math.floor(i / 13) / 16;
      c.getPointAt(u, q);
      n.fromBufferAttribute(p, i).sub(q).multiplyScalar(r(u)).add(q);
      p.setXYZ(i, n.x, n.y, n.z);
    }
    g.computeVertexNormals();
    return g;
  }
  const aro = (R_, r, c, c2) => {   // a gajos de dos colores
    const P = [];
    for (let i = 0; i < 8; i++) P.push([new T.TorusGeometry(R_, r, 12, 5, TAU / 8), i % 2 ? c2 : c, [0, 0, 0], [Math.PI / 2, 0, i * TAU / 8]]);
    return P;
  };
  const FLO = {
    aro: () => mergeParts(aro(0.44, 0.13, 0xe23b30, 0xf6f4ee)),
    azul: () => mergeParts(aro(0.44, 0.13, 0x2a86d8, 0xf7d23a)),
    rueda: () => mergeParts([[new T.TorusGeometry(0.52, 0.2, 14, 30), 0x1c1d20, [0, 0, 0], [Math.PI / 2, 0, 0]], [new T.CylinderGeometry(0.015, 0.015, 0.09, 6), 0xb8973a, [0.34, 0.1, 0], [0, 0, 0.7]]]),
    donut: () => {
      const P = [[new T.TorusGeometry(0.48, 0.2, 14, 32), 0xd9a066, [0, 0, 0], [Math.PI / 2, 0, 0]], [new T.TorusGeometry(0.48, 0.207, 12, 32), 0xf28cb4, [0, 0.022, 0], [Math.PI / 2, 0, 0], [1, 1, 0.95]]];
      for (let i = 0; i < 26; i++) {
        const a = i / 26 * TAU, k = (az(i, 95) - 0.5) * 1.5, r = 0.48 + Math.sin(k) * 0.2;
        P.push([new T.CapsuleGeometry(0.012, 0.04, 2, 5), [0xf7e04a, 0x4ac3e8, 0xffffff, 0x7ed957][i % 4], [Math.cos(a) * r, 0.03 + Math.cos(k) * 0.2, Math.sin(a) * r], [Math.PI / 2, 0, az(i, 96) * 6]]);
      }
      return mergeParts(P);
    },
    flamenco: () => mergeParts([[new T.TorusGeometry(0.5, 0.2, 14, 30), 0xf47aa6, [0, 0, 0], [Math.PI / 2, 0, 0]], [tubo([[0, 0.08, 0.6], [0, 0.45, 0.78], [0, 0.85, 0.66], [0, 1.02, 0.72], [0, 0.98, 0.9]], u => lerp(0.13, 0.085, u)), 0xf47aa6],
      [new T.SphereGeometry(0.125, 16, 12), 0xf47aa6, [0, 0.98, 0.9], [0, 0, 0], [0.85, 0.9, 1.1]], [new T.ConeGeometry(0.06, 0.2, 12), 0xf6f1ea, [0, 0.92, 1.05], [2, 0, 0]], [new T.ConeGeometry(0.042, 0.12, 12), 0x17181a, [0, 0.85, 1.11], [2.7, 0, 0]],
      ...[-1, 1].flatMap(s => [[new T.SphereGeometry(0.02, 8, 6), 0x121315, [s * 0.1, 1.02, 0.95]], [new T.SphereGeometry(0.3, 14, 10), 0xe9628f, [s * 0.52, 0.12, -0.12], [0.2, s * 0.2, s * 0.2], [0.35, 0.55, 1.1]]])]),
    unicornio: () => mergeParts([[new T.TorusGeometry(0.5, 0.2, 14, 30), 0xf7f5f2, [0, 0, 0], [Math.PI / 2, 0, 0]], [tubo([[0, 0.05, 0.55], [0, 0.4, 0.68], [0, 0.72, 0.72]], u => lerp(0.17, 0.13, u)), 0xf7f5f2],
      [new T.CapsuleGeometry(0.125, 0.2, 6, 14), 0xf7f5f2, [0, 0.78, 0.84], [1.15, 0, 0]], [new T.ConeGeometry(0.04, 0.27, 10), 0xf2c53a, [0, 1, 0.86], [0.45, 0, 0]], [new T.SphereGeometry(0.1, 12, 8), 0xf6b8cf, [0, 0.7, 1.02], [0, 0, 0], [0.9, 0.7, 0.6]],
      ...[-1, 1].flatMap(s => [[new T.ConeGeometry(0.04, 0.12, 8), 0xf7f5f2, [s * 0.08, 0.95, 0.74], [-0.2, 0, -s * 0.3]], [new T.SphereGeometry(0.02, 8, 6), 0x121315, [s * 0.115, 0.82, 0.9]]]),
      ...[0xf25c5c, 0xf7a93a, 0xf7e04a, 0x67c95a, 0x4a9fe8, 0x9a62d8].map((c, i) => [new T.SphereGeometry(0.085, 10, 8), c, [0, 0.9 - i * 0.13, 0.66 - i * 0.045], [0, 0, 0], [0.8, 1, 1]])]),
    pato: () => mergeParts([[new T.TorusGeometry(0.46, 0.18, 14, 30), 0xf8cf2a, [0, 0, 0], [Math.PI / 2, 0, 0]], [new T.SphereGeometry(0.21, 18, 14), 0xf8cf2a, [0, 0.42, 0.52]], [new T.CylinderGeometry(0.13, 0.17, 0.25, 14), 0xf8cf2a, [0, 0.2, 0.5]],
      [new T.SphereGeometry(0.09, 12, 8), 0xf08a1e, [0, 0.38, 0.73], [0, 0, 0], [1, 0.4, 1]], ...[-1, 1].map(s => [new T.SphereGeometry(0.03, 8, 6), 0x121315, [s * 0.1, 0.49, 0.69]])]),
    colchon: () => mergeParts([...Array.from({ length: 7 }, (_, i) => [new T.CapsuleGeometry(0.075, 1.55, 4, 10), i % 2 ? 0xf7f5f0 : 0x2e9fd6, [(i - 3) * 0.125, 0.02, -0.05], [Math.PI / 2, 0, 0]]), [new T.CapsuleGeometry(0.1, 0.62, 4, 10), 0xf7c23a, [0, 0.07, -0.86], [0, 0, Math.PI / 2]]]),
  };

  // =====================================================================================
  //  LOS DE LAS CUCAÑAS
  // =====================================================================================
  const dA = (P, x, z) => Math.min(...P.map((a, i) => {
    const b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], u = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1);
    return Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u);
  }));
  {
    const L = [], FL = {}, tope = FLOJO ? [30, 34] : IS_MOBILE ? [46, 58] : [92, 130], lib = (x, z, r) => !L.some(o => Math.hypot(o.x - x, o.z - z) < r), meta = CUCANA.en(CUCANA.L * 0.75);
    const cu = (x, z) => {   // en metros del palo
      const c = Math.cos(CUCANA.A), s = Math.sin(CUCANA.A), dx = x - CUCANA.B[0], dz = z - CUCANA.B[1];
      return [dx * c + dz * s, -dx * s + dz * c];
    };
    const mira = (x, z, k = 0) => Math.atan2(meta[1] - z, meta[0] - x) + k;
    for (let i = 0; i < 1400 && L.length < tope[0]; i++) {   // en el agua, alrededor del palo; el sitio donde se cae y por donde se nada a la escala, libre
      const a = az(i, 101) * TAU, r = 5 + 27 * az(i, 102) ** 1.3, x = meta[0] + Math.cos(a) * r, z = meta[1] + Math.sin(a) * r, [d, v] = cu(x, z);
      if (!dentroDe(AGUA, x, z) || dA(AGUA, x, z) < 2.2 || d < 18.5 && v > -11.5 && v < 3.6 || !lib(x, z, 1.75)) continue;
      const q = az(i, 103), chica = az(i, 104) < 0.45 ? 'F' : 'M', o = { x, z, agua: 1, h: mira(x, z, (az(i, 105) - 0.5) * 0.8), f: az(i, 106) * TAU };
      const flota = (k, y) => (FL[k] ||= []).push({ x, y, z, h: o.h, agua: 1, f: o.f, s: 1 });
      if (q < 0.4) {
        Object.assign(o, { n: 'ri' + chica, y: -1.14 });
        flota(['aro', 'azul', 'rueda', 'donut'][Math.floor(az(i, 107) * 4)], 0.03);
      } else if (q < 0.62) {
        Object.assign(o, { n: 'si' + chica, y: 0.08 });
        flota(['flamenco', 'unicornio', 'pato', 'flamenco'][Math.floor(az(i, 107) * 4)], 0.05);
      } else if (q < 0.7) {
        Object.assign(o, { n: 'st' + chica, y: 0.2, tumba: 1 });
        o.x -= Math.cos(o.h) * 0;
        FL.colchon ||= [];
        FL.colchon.push({ x: x - Math.cos(o.h) * 0.85, y: 0.06, z: z - Math.sin(o.h) * 0.85, h: o.h, agua: 1, f: o.f, s: 1 });
      } else Object.assign(o, { n: (az(i, 108) < 0.55 ? 'up' : 'cl') + chica, y: -1.3 + 0.1 * az(i, 109) });
      if (o.n === 'clF') o.n = 'upF';
      L.push(o);
    }
    const na = L.length;
    // en el muelle: sentados en el canto, y de pie en filas
    const Z = [[QUAI[0], 18, 30.5], [QUAI[1], 0.6, 52], [QUAI[4], 2, 27], [QUAI[0], 1, 18]];
    for (let i = 0; i < 2600 && L.length < na + tope[1]; i++) {
      const [q, a, b] = Z[Math.floor(az(i, 111) * 3.6)], u = lerp(a, b, az(i, 112) ** (q === QUAI[1] ? 1.5 : 1)), sit = az(i, 113) < 0.3 && b !== 18, v = sit ? 0.2 : (b === 18 ? 4.6 : 0.9) + 4.4 * az(i, 114);
      const x = q.a[0] + q.c * u + q.s * v, z = q.a[1] + q.s * u - q.c * v, [d, w] = cu(x, z), S = ESPIGON.suelo(x, z);
      if (!S || S[1] !== G_.QUAY || !lib(x, z, sit ? 0.8 : 1.15) || d < 2.5 && d > -10 && w < 1.7 && w > -3.3 || Math.hypot(x - CUCANA.B[0], z - CUCANA.B[1]) < 3.6) continue;
      if (OBST.some(o => Math.abs(o[0] - x) < 5 && Math.hypot(o[0] - x, o[1] - z) < o[2] + 0.45)) continue;
      const chica = az(i, 115) < 0.48, k = az(i, 116);
      L.push({ x, z, y: Y + 0.03, h: sit ? Math.atan2(q.c, -q.s) : mira(x, z, (az(i, 117) - 0.5) * 0.3), n: sit ? chica ? 'siF' : 'siM' : chica ? k < 0.4 ? 'upF' : 'stF' : k < 0.33 ? 'upM' : k < 0.7 ? 'clM' : 'stM' });
    }
    for (const o of L.slice(na)) OBST.push([o.x, o.z, 0.2]);
    const g = pon(L);
    for (const k in FL) malla(FLO[k](), mF, FL[k], g);
  }

  let ani = 0, n = 0;
  function anima(k = 1) { ani = Math.min(3.5, ani + 1.6 * k); }
  function tick(dt, t) {
    ani = Math.max(0, ani - dt);
    U_.t.value = t % 6283;
    U_.a.value = lerp(U_.a.value, ani > 0 ? 1 : 0.06, clamp(dt * 4, 0, 1));
    if (n++ % 10 === 0) for (const { g, c, r } of GRUPOS) g.visible = Math.hypot(camera.position.x - c[0], camera.position.z - c[1]) < r;
  }
  return { pon, anima, tick, GRUPOS };
})();
window.__PUB = PUBLICO;
