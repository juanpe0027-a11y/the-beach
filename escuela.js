'use strict';
// =====================================================================================
//  LA ESCUELA DE LA PLAYA DE PERROS: tres monitoras, con camiseta azul y MONITORA en la espalda, enseñan a los niños. En la arena, con las tablas,
//  a ponerse de pie para hacer surf; en la orilla, a subirse al kayak y dar una vuelta; y más adentro, al paddle surf.
//  Son inventados. Todo sale de la hora: en todos los móviles hacen lo mismo a la vez y no va nada por la sala. No se les puede pegar.
//  Los sitios van como en perros.js: a, a lo largo de la orilla; b, hacia el mar.
// =====================================================================================
const ESCUELA = (() => {
  const LEJOS = 150, { sitio, hasta, RMAR, POCOS } = PERROS;
  const S = { F: [], on: false, n: 0, calla: 4, hecho: false }, W = { sp: 0, gait: 0, cr: 0, carry: 0, right: 0, kg: 0 };
  const v = V3(), q1 = V3(), VJ = ['hB', 'hF', 'kB', 'kF', 'fB', 'fF', 'ch', 'hd', 'sB', 'sF', 'eB', 'eF', 'aB', 'aF', 'fw', 'toeB', 'toeF'];
  const guarda = d => { for (const k of VJ) (d[k] ||= V3()).copy(J[k]); };
  const desde = (d, k) => { for (const n of VJ) J[n].lerpVectors(d[n], v.copy(J[n]), k); };   // de la postura guardada a la de ahora
  const G1 = {}, tramo = (u, a, b) => ease(clamp((u - a) / (b - a), 0, 1));

  // =====================================================================================
  //  LA ROPA: la camiseta azul con las letras y la licra de los niños (lisa por delante). Los colores van como datos: un solo programa para todos
  // =====================================================================================
  const letras = canvasTex(512, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = c.strokeStyle = '#fff';
    c.textAlign = 'center';
    c.font = '900 98px Arial';
    c.fillText('MONITORA', w / 2, 128, 496);
    c.lineWidth = 13;
    c.lineCap = 'round';
    c.beginPath();
    for (let x = 96; x <= 416; x += 4) c.lineTo(x, 190 + 13 * Math.sin((x - 96) / 320 * TAU * 2));
    c.stroke();
  });
  function tela(o, c1, c2, moni) {
    const m = o.material.clone(), col = c => ({ value: new T.Color(c) });
    const u = { uEa: col(c1), uEb: col(c2), uEl: { value: letras }, uEk: { value: V3(moni ? 1 : 0, moni ? 0.009 : 0.004, 0) } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('void main() {', 'uniform vec3 uEk; varying vec3 vEp; void main() { vEp = position;')
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      float ela = (1.0 - uEk.x) * smoothstep(0.085, 0.115, position.z) * step(1.0, position.y);
      objectNormal = normalize(mix(objectNormal, vec3(objectNormal.x, 0.1, 1.0), 0.8 * ela));`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed += objectNormal * uEk.y;
      if (ela > 0.0) transformed.z = 0.1 + 0.25 * (transformed.z - 0.1);`);
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 uEa, uEb, uEk; uniform sampler2D uEl; varying vec3 vEp; void main() {')
        .replace('#include <map_fragment>', `vec3 tl = texture2D(map, vMapUv).rgb;
      diffuseColor.rgb = mix(uEa, uEb, tl.g * (1.0 - uEk.x)) * mix(tl.r, 1.0, 0.35);
      vec2 du = vec2(0.5 - vEp.x / 0.215, (vEp.y - 1.06) / 0.1075);
      if (uEk.x > 0.5 && vEp.z < 0.03 && du.x > 0.0 && du.x < 1.0 && du.y > 0.0 && du.y < 1.0)
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92), texture2D(uEl, du).a);`);
    };
    m.customProgramCacheKey = () => 'escuela';
    m.roughness = 0.82;
    return m;
  }

  // el chaleco: acolchado, con sus correas y el cuello
  function chaleco(h, body, color, k) {
    const p = n => body.worldToLocal(h.b[n].getWorldPosition(V3())), N = p('Neck'), HP = p('Hips'), H = (N.y - HP.y) * 0.78, L = [];
    const R0 = [[0.9, 0], [1, 0.05], [1.04, 0.14], [1, 0.24], [1.05, 0.34], [1.07, 0.45],
      [1.01, 0.55], [1.05, 0.64], [1.03, 0.76], [0.9, 0.88], [0.66, 0.97], [0.5, 1]];
    const lathe = new T.LatheGeometry(new T.SplineCurve(R0.map(([r, y]) => new T.Vector2(r * 0.152 * k, (y - 0.5) * H))).getPoints(34), 36), an = [1.22, 1, 1];
    L.push([lathe, color, [0, 0, 0], [0, 0, 0], an]);
    for (const y of [0.24, 0.55]) {
      L.push([new T.TorusGeometry(0.154 * k, 0.011, 8, 40), 0x17191c, [0, (y - 0.5) * H, 0], [Math.PI / 2, 0, 0], [1.22, 1, 1.5]]);
      L.push([new T.SphereGeometry(0.022, 12, 8), 0x2c2f33, [0, (y - 0.5) * H, 0.158 * k], [0, 0, 0], [1.3, 0.9, 0.5]]);
    }
    L.push([new T.CapsuleGeometry(0.006, H * 0.66, 4, 8), 0x17191c, [0, -0.02, 0.16 * k]]);
    const m = new T.Mesh(mergeParts(L), MAT(0xffffff, 0.78, 0, { vertexColors: true, side: T.DoubleSide }));
    m.castShadow = !IS_MOBILE;
    m.position.set(N.x, lerp(HP.y, N.y, 0.55), N.z * 0.5 + HP.z * 0.5 + 0.02);
    body.add(m);
    body.updateMatrixWorld(true);
    h.b.Spine2.attach(m);
  }

  // =====================================================================================
  //  QUIÉNES SON. que: a qué va · s: tamaño (los niños) · li: licra y su otro color · p: pelo · ch: chaleco
  // =====================================================================================
  const NG = [0.02, 0.022, 0.03], BL = [0.6, 0.6, 0.58];
  const M_ = { k: 'kitera', t: 'corta', l: NG, l2: NG, b: [0.02, 0.05, 0.14], b2: BL, sa: 1, moni: 1, s: 0.98 };
  const A_ = { k: 'kitera', t: 'corta', l: NG, l2: NG, b2: NG, sa: 1 }, N_ = { ...A_, c: 'nada' };   // N_: el mismo cuerpo, con el pelo corto (c0)
  const GENTE = [
    { ...M_, que: 'surf', i: -1, p: [0.42, 0.25, 0.14] },
    { ...M_, que: 'orilla', p: [1.2, 0.72, 0.36], tz: [0.94, 0.85, 0.78] },
    { ...M_, que: 'sup', i: -1, p: [0.12, 0.08, 0.06], tz: [0.84, 0.7, 0.58] },
    { ...N_, que: 'surf', i: 0, s: 0.68, li: [0xf08a24, 0x22303a], b: [0.03, 0.1, 0.2], p: [0.4, 0.24, 0.12], c0: 'short02' },
    { ...A_, que: 'surf', i: 1, s: 0.73, li: [0xd8407c, 0xf2ede2], b: [0.05, 0.05, 0.1], p: [0.9, 0.55, 0.28], tz: [0.98, 0.88, 0.8] },
    { ...N_, que: 'kayak', i: 0, s: 0.7, li: [0x2aa39a, 0x1f2c33], b: [0.25, 0.06, 0.03], p: [0.1, 0.07, 0.05],
      c0: 'short01', ch: 0xf0761e, tz: [0.88, 0.75, 0.63] },
    { ...N_, que: 'sup', i: 0, s: 0.74, li: [0xe5c02f, 0x24434f], b: [0.02, 0.14, 0.16], p: [0.95, 0.6, 0.3], c0: 'short02', ch: 0xd8322a },
    { ...N_, que: 'surf', i: 2, s: 0.62, li: [0x35a852, 0xf2ede2], b: [0.02, 0.05, 0.14], p: [0.08, 0.06, 0.05], c0: 'short01', tz: [0.82, 0.68, 0.56] },
    { ...A_, que: 'kayak', i: 1, s: 0.72, li: [0x7a4fc0, 0xf2ede2], b: [0.03, 0.03, 0.07], p: [0.3, 0.17, 0.09], ch: 0xf2c21c },
    { ...A_, que: 'sup', i: 1, s: 0.69, li: [0xef6a4c, 0xf2ede2], b: [0.02, 0.12, 0.14], p: [0.5, 0.3, 0.16], ch: 0xf0761e }];
  const LISTA = POCOS ? GENTE.slice(0, 7) : GENTE;
  const TAB = ['s_larga', 's_coral', 's_menta', 's_lima'], SUPS_ = ['menta', 'sol', 'coral'];

  function peloCorto(h, body, p) {   // el de kitero.glb, llevado a esta cabeza (los ojos, a la misma altura)
    KITERS.modelo('kitero').traverse(o => {
      if (!o.isMesh || o.material.name !== 'pelo_' + p.c0) return;
      const m = new T.Mesh(o.geometry, o.material.clone());
      m.material.color.setRGB(...p.p);
      m.material.alphaTest = 0.2;
      m.scale.set(0.95, 0.96, 0.95);
      m.position.set(0, 1.503 - 1.722 * 0.96, 0.122 - 0.142 * 0.95);
      h.sc.add(m);
      body.updateMatrixWorld(true);
      h.b.Head.attach(m);
    });
  }
  function nace(p) {
    const h = KITERS.cuerpo(p);
    if (!h) return false;
    const inn = new T.Group(), body = new T.Group();
    inn.add(body);
    body.add(h.root);
    inn.updateMatrixWorld(true);
    h.root.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = !IS_MOBILE;
      if (o.name === 'licra' || o.name === 'manga') o.material = tela(o, ...(p.moni ? [0x1560c8, 0x1560c8] : p.li), p.moni);
    });
    if (p.ch) chaleco(h, body, p.ch, p.k === 'kitera' ? 0.94 : 1.08);
    if (p.c0) peloCorto(h, body, p);
    if (!p.moni) h.b.Head.scale.setScalar(1.27 + (0.7 - p.s) * 0.8);
    body.rotation.y = Math.PI / 2;
    body.scale.setScalar(p.s);
    scene.add(inn);
    const f = { p, h, inn, body, x: 0, z: 0, a: RMAR, gait: 0, sp: 0, fase: S.F.length * 1.7, label: null, lt: 0, ha: 0 };
    if (p.que === 'surf') {
      f.tb = makeSurf(TAB[p.i + 1]);
      f.tb.scale.setScalar(p.moni ? 1 : 0.82);
      inn.add(f.tb);
    } else if (p.que === 'sup') {
      f.tb = makeSup(SUPS_[p.i + 1]);
      f.tb.scale.setScalar(p.moni ? 1 : 0.8);
      inn.add(f.tb);
      f.pala = PADDLE.clone();
      f.pala.visible = true;
      body.add(f.pala);
    } else if (p.que === 'kayak') {
      const g = new T.Group(), k = PIR.L[p.i ? 3 : 1].g.children;
      g.add(k[0].clone(), k[1].clone());
      g.scale.setScalar(p.s);
      scene.add(g);
      f.k = { g, p: g.children[1], tw: new T.Group() };
    }
    S.F.push(f);
    return true;
  }

  // =====================================================================================
  //  LAS POSTURAS (en metros del cuerpo, que mira a +Z)
  // =====================================================================================
  const par = (n, x, y, z) => { J[n + 'F'].set(x, y, z); J[n + 'B'].set(-x, y, z); };
  function tumbado(t, sube) {   // boca abajo en la tabla, remando; sube: los brazos estirados y el pecho arriba
    par('h', 0.09, 0.15 + 0.05 * sube, -0.28);
    par('k', 0.1, 0.12, -0.7);
    par('f', 0.1, 0.11, -1.1);
    par('toe', 0.11, 0.07, -1.25);
    J.ch.set(0, 0.24 + 0.32 * sube, 0.17 - 0.05 * sube);
    par('s', 0.19, 0.25 + 0.33 * sube, 0.19 - 0.05 * sube);
    J.hd.set(0, 0.43 + 0.4 * sube, 0.38 - 0.1 * sube);
    J.fw.set(0, -0.8, 0.6);
    for (const [A, E, Q, s] of [[J.aF, J.eF, J.sF, 1], [J.aB, J.eB, J.sB, -1]]) {
      const w = t * 4.6 + (s > 0 ? 0 : Math.PI), r = 1 - sube;
      A.set(s * lerp(0.23, 0.37, r), 0.1 + r * (0.03 + 0.26 * Math.max(0, Math.sin(w))), 0.2 + r * (0.14 + 0.32 * Math.cos(w)));
      E.lerpVectors(Q, A, 0.5);
      E.x += s * 0.08;
      E.y += 0.07 * r;
      E.z -= 0.06;
    }
    J.gF = J.gB = 0.1;
  }
  function deLado(t, cr, tem) {   // de pie en la tabla, de lado, con las rodillas flexionadas y los brazos abiertos; tem: cuánto tiembla
    poseWalk({ ...W, sp: 0, gait: 0, cr }, null, 'sup', t);
    const b = tem * Math.sin(t * 5.3), c = tem * Math.sin(t * 3.7 + 1);
    for (const [F, K, H, To, x] of [[J.fF, J.kF, J.hF, J.toeF, 0.34], [J.fB, J.kB, J.hB, J.toeB, -0.34]]) {
      F.set(x, 0.1, 0);
      H.x += 0.05 * c;
      kneeIK(H, F, 0.43, 0.43, K);
      To.set(x + 0.04, 0.05, 0.16);
    }
    for (const n of ['ch', 'sF', 'sB', 'hd']) {
      J[n].z += -0.08 + 0.06 * b;
      J[n].x += 0.08 * c;
    }
    const y = J.sF.y;
    J.aF.set(0.66 + 0.08 * c, y - 0.1 + 0.2 * b, 0.26);
    J.aB.set(-0.6 + 0.08 * c, y - 0.02 - 0.22 * b, 0.12);
    for (const [A, E, Q] of [[J.aF, J.eF, J.sF], [J.aB, J.eB, J.sB]]) {
      E.lerpVectors(Q, A, 0.5);
      E.y -= 0.07;
    }
    J.fw.set(0.8, -0.05, 0.6);
    for (const n of VJ) J[n].set(-J[n].z, J[n].y, J[n].x);   // girado: la punta de la tabla queda a su izquierda
    J.gF = J.gB = 0.2;
  }
  const P = 17;
  function surfea(f, t, u) {   // una vuelta: rema tumbado, se empuja, se agacha, se levanta, aguanta y se vuelve a tumbar
    const n = f.p.moni, tem = n ? 0.12 : 0.55 + 0.3 * f.p.i;
    if (u < 6.6 || u > 14.6) return tumbado(t, u < 6 ? 0 : u < 6.6 ? tramo(u, 6, 6.6) : 1 - tramo(u, 14.6, 15.4));
    if (u < 7.3 || u > 13.9) {
      tumbado(t, 1);
      guarda(G1);
      deLado(t, 1.05, 0);
      return desde(G1, u < 8 ? tramo(u, 6.6, 7.3) : 1 - tramo(u, 13.9, 14.6));
    }
    deLado(t, lerp(1.05, n ? 0.42 : 0.5, tramo(u, 7.3, 8) * (1 - tramo(u, 13.2, 13.9))), tem);
  }
  // el remo del paddle surf: entra delante y sale a la altura de los pies; ro: de rodillas (1) o de pie (0)
  const pb = V3(), pd = V3(), px = V3(), pz = V3(), pm = new T.Matrix4();
  function rema(f, t, ro) {
    const w = t * 2.5 + f.fase, c = Math.cos(w), pull = Math.max(0, Math.sin(w)), s = Math.floor((t + f.fase * 3) / 12) % 2 ? 1 : -1;
    poseWalk({ ...W, sp: 0, gait: 0, cr: 0.16 + 0.1 * pull }, null, 'sup', t);
    for (const [F, K, H, To, x] of [[J.fF, J.kF, J.hF, J.toeF, 0.2], [J.fB, J.kB, J.hB, J.toeB, -0.2]]) {
      F.set(x, 0.1, 0.03);
      kneeIK(H, F, 0.43, 0.43, K);
      To.set(x * 1.12, 0.06, 0.19);
    }
    J.ch.z += 0.1 * pull;
    J.hd.z += 0.12 * pull;
    if (ro > 0) {
      guarda(G1);
      const dy = 0.42 - J.hF.y;
      for (const n of ['hF', 'hB', 'ch', 'sF', 'sB', 'hd']) J[n].y += dy;
      for (const n of ['hF', 'hB']) J[n].z = -0.08;
      par('k', 0.15, 0.09, 0.27);
      par('f', 0.13, 0.12, -0.15);
      par('toe', 0.13, 0.05, -0.3);
      desde(G1, ro);
    }
    pb.set(s * 0.47, pull > 0 ? -0.34 * Math.min(1, pull * 2.4) : -0.3 * Math.sin(w), 0.28 + 0.62 * c);
    pd.set(-s * lerp(0.3, 0.42, ro), 1.7, 0.52 - 0.46 * (pb.z - 0.28)).normalize();
    pz.set(0, 0, 1).addScaledVector(pd, -pd.z).normalize();
    px.crossVectors(pd, pz);
    f.pala.quaternion.setFromRotationMatrix(pm.makeBasis(px, pd, pz));
    f.pala.position.copy(pb).addScaledVector(pd, 0.95);
    const [A1, E1, S1, A2, E2, S2] = s > 0 ? [J.aF, J.eF, J.sF, J.aB, J.eB, J.sB] : [J.aB, J.eB, J.sB, J.aF, J.eF, J.sF];
    // las dos manos en el palo: si no llegan, se acerca el remo al cuerpo
    const k1 = lerp(0.05, -0.28, ro);
    let k2 = lerp(0.9, 0.35, ro);
    for (let i = 0; i < 5; i++) {
      A1.copy(f.pala.position).addScaledVector(pd, k1);
      A2.copy(f.pala.position).addScaledVector(pd, k2);
      for (const [A, Q] of [[A1, S1], [A2, S2]]) {
        q1.subVectors(Q, A);
        const l = q1.length();
        if (l > 0.46) f.pala.position.addScaledVector(q1, 0.6 * (l - 0.46) / l);
      }
      if (A2.distanceTo(S2) > 0.5) k2 -= 0.05;
    }
    A1.copy(f.pala.position).addScaledVector(pd, k1);
    A2.copy(f.pala.position).addScaledVector(pd, k2);
    E1.lerpVectors(S1, A1, 0.5);
    E1.x += s * 0.07;
    E1.y -= 0.05;
    E2.lerpVectors(S2, A2, 0.5);
    E2.x -= s * 0.09;
    E2.y -= 0.04;
    J.gF = J.gB = 1;
  }

  // =====================================================================================
  //  LO QUE HACE CADA UNO
  // =====================================================================================
  const AS = -14.5, SU = [0, 1, 2].map(i => sitio(AS + (i - 1) * 2.5, hasta(AS + (i - 1) * 2.5, 0) - 8.6)), SM = sitio(AS, hasta(AS, 0) - 5.2);
  const pisa = (f, y) => { f.inn.position.set(f.x, y, f.z); f.inn.rotation.set(0, -f.a, 0); };
  function surf(f, t, T0) {
    [f.x, f.z] = f.p.moni ? SM : SU[f.p.i];
    f.a = RMAR + (f.p.moni ? 0 : [0.1, 0, -0.1][f.p.i]);
    const u = (T0 - (f.p.moni ? 0 : 0.5 + 0.35 * f.p.i) + P * 10) % P;
    pisa(f, groundH(f.x, f.z) + 0.01);
    const c = Math.cos(f.a) * 0.7, n = Math.sin(f.a) * 0.7;   // la tabla, tumbada en la cuesta de la arena
    f.inn.rotation.set(0, -f.a, Math.atan2(groundH(f.x + c, f.z + n) - groundH(f.x - c, f.z - n), 1.4) - 0.02, 'YXZ');
    f.body.position.set(0, 0.05, 0);
    surfea(f, t, u);
    if (f.p.moni) dice(f, u, 1.5, '¡Remad, remad, remad!', 5.9, '¡Y… arriba!', 9.5, '¡Muy bien! ¡Mirad al frente!');
  }
  // ---- el kayak: PK segundos por vuelta. Llega andando por la orilla, se sube, da su vuelta, se baja y vuelve a la arena
  const PK = 62, AK = -16.5, BK = hasta(AK, -0.34), KA = [AK, BK, 3, 10], ORI = sitio(AK, hasta(AK, 0) - 2.2);
  const curso = w => sitio(KA[0] + KA[2] * Math.sin(w), KA[1] + KA[3] * (1 - Math.cos(w)));
  function ruta(u) {   // por dónde va el kayak y hacia dónde mira
    const w = TAU * clamp((u - 8.5) / 37, 0, 1), k = 0.5 * w + 0.5 * TAU * ease(w / TAU), [x, z] = curso(k), [x2, z2] = curso(k + 0.02);
    return [x, z, Math.atan2(z2 - z, x2 - x), u > 8.5 && u < 45.5];
  }
  function kayak(f, t, T0, dt) {
    const u = (T0 + f.p.i * PK / 2) % PK, [x, z, a, rem] = ruta(u), k = f.k, y = surfaceH(x, z, t), s = f.p.s, w = t * 2.7 + f.fase;
    const den = tramo(u, 6, 8) * (1 - tramo(u, 46.5, 48.5)), r = clamp(rem ? Math.min((u - 8.5), 45.5 - u) : 0, 0, 1);
    const sn = Math.sin(w) * r, cs = Math.cos(w) * r;
    k.g.position.set(x, y - 0.01, z);
    k.g.rotation.set(0, Math.PI / 2 - a, sn * 0.04 + 0.09 * Math.sin(Math.PI * den), 'YXZ');
    k.p.position.set(sn * 0.05, lerp(0.42, 0.62 + 0.03 * Math.abs(sn), Math.max(r, den)), 0.36);
    k.p.rotation.set(0, cs * 0.55, sn * 0.62, 'YXZ');
    k.tw.rotation.y = cs * 0.28;
    // a pie: del sitio de la arena al costado del kayak, y a la vuelta igual
    const lx = x - Math.cos(RMAR) * 0.62, lz = z - Math.sin(RMAR) * 0.62, m = u < 20 ? tramo(u, 0.5, 6) : 1 - tramo(u, 48.5, 54), ax = f.x, az = f.z;
    f.x = lerp(lerp(ORI[0], lx, m), x - Math.cos(a) * 0.1 * s, den);
    f.z = lerp(lerp(ORI[1], lz, m), z - Math.sin(a) * 0.1 * s, den);
    const v0 = den > 0 ? 0 : Math.min(1.5, Math.hypot(f.x - ax, f.z - az) / Math.max(dt, 1e-3));
    f.sp = lerp(f.sp, v0, clamp(dt * 7, 0, 1));
    f.gait += gaitRate(f.sp / s) * dt * (f.sp > 0.05 ? 1 : 0);
    if (den > 0.5) f.a = a;
    else psTurn(f, den > 0 ? a : u > 48 && m > 0 ? RMAR + Math.PI : RMAR, dt, 4);
    const gy = Math.max(groundH(f.x, f.z), y - 0.5);
    pisa(f, lerp(gy, y - 0.01, den) + 0.22 * Math.sin(Math.PI * den));
    poseWalk({ ...W, sp: f.sp / s, gait: f.gait }, f.h, 'kite', t);
    if (den > 0) {
      guarda(G1);
      PIR.postura(k, J);
      desde(G1, den);
      J.gF = J.gB = 1;
    }
    if (r > 0.9 && Math.abs(sn) > 0.93 && Math.random() < dt * 12) {
      v.set((sn > 0 ? -1 : 1) * 1.05, 0, 0).applyEuler(k.p.rotation).add(k.p.position).applyMatrix4(k.g.matrixWorld);
      emit(v.x, y + 0.05, v.z, rnd(-0.3, 0.3), rnd(0.3, 0.7), rnd(-0.3, 0.3), 0.1, 0.35);
    }
    return u;
  }
  const OR = sitio(AK + 2.6, hasta(AK + 2.6, -0.32));
  function orilla(f, t, T0, dt) {   // la monitora del kayak: en el agua hasta la rodilla, mirando a quien le toca y explicándolo con las manos
    [f.x, f.z] = OR;
    const u = T0 % PK, h = PK / 2, n = POCOS || u < 9 || u > 45 ? 0 : 1, [x, z] = ruta((T0 + n * h) % PK), i = POCOS ? u : u % h;
    psTurn(f, Math.atan2(z - f.z, x - f.x), dt, 1.4);
    f.ha = lerp(f.ha, i < 9 || i > 18 && i < 24 ? 1 : 0, clamp(dt * 3, 0, 1));
    pisa(f, groundH(f.x, f.z));
    f.pinta = { sen: 0, i: 1, ha: f.ha, ja: 1 - f.ha };
    dice(f, i, 4.5, 'Siéntate en el medio, sin prisa', 9.5, 'Pala izquierda… pala derecha', 19, '¡Muy bien! ¡Así, así!');
  }
  // ---- el paddle surf: dan vueltas despacio, la monitora delante; los niños van un rato de rodillas y otro de pie
  const PS = 118, AP = -21, BP = hasta(-21, -0.95) + 13;
  const vuelta = w => sitio(AP + 14 * Math.sin(w), BP + 5.5 * Math.cos(w));
  function sup(f, t, T0) {
    const i = f.p.i, w = TAU * ((T0 / PS + [0.055, 0, -0.05][i + 1]) % 1), [x, z] = vuelta(w), [x2, z2] = vuelta(w + 0.02);
    f.a = Math.atan2(z2 - z, x2 - x);
    const l = [0, 0.7, -0.7][i + 1];
    f.x = x - Math.sin(f.a) * l;
    f.z = z + Math.cos(f.a) * l;
    pisa(f, surfaceH(f.x, f.z, t) + 0.02);
    f.inn.rotation.set(0.03 * Math.sin(t * 1.3 + f.fase), -f.a, 0.012 * Math.sin(t * 0.9 + f.fase), 'YXZ');
    f.body.position.set(0, 0.02, 0);
    const u = (T0 + i * 17) % 34;
    rema(f, t, f.p.moni ? 0 : 1 - tramo(u, 13, 14.4) * (1 - tramo(u, 32, 33.4)));
    if (f.p.moni) dice(f, T0 % 34, 3, 'Primero, de rodillas', 13, '¡Ahora, de pie, despacito!', 22, 'La vista al frente, y a remar');
  }
  // lo que dicen las monitoras cuando toca, si estás cerca: [segundo, frase]…
  function dice(f, u, ...L) {
    let k = -1;
    for (let i = 0; i < L.length; i += 2) if (u >= L[i] && u < L[i] + 1) k = i;
    if (k === f.dijo) return;
    f.dijo = k;
    if (k < 0 || S.calla > 0 || !GAME.running || Math.hypot(R.x - f.x, R.z - f.z) > 20) return;
    S.calla = 3;
    psSay(f, L[k + 1], 2.6);
  }
  const HACE = { surf, kayak, orilla, sup };

  function tick(dt, t) {
    const d = Math.hypot(camera.position.x - SM[0], camera.position.z - SM[1]), on = d < LEJOS;
    if (!on && !S.on) return;
    S.on = on;
    S.n++;
    if (on && !S.hecho && S.n % 14 === 0 && KITERS.modelo('kitera') && KITERS.modelo('kitero') && PIR.L.length > 3) {   // uno cada vez, sin parones
      if (nace(LISTA[S.F.length])) S.hecho = S.F.length === LISTA.length;
    }
    S.calla -= dt;
    const T0 = Date.now() / 1000 % (PK * PS * P * 34);
    for (const f of S.F) {
      f.inn.visible = on;
      if (f.k) f.k.g.visible = on;
      if (!on) {
        if (f.label) f.label.visible = false;
        continue;
      }
      f.pinta = null;
      HACE[f.p.que](f, t, T0, dt);
      f.inn.updateMatrixWorld(true);
      if (f.pinta) KITERS.pose(f.h, f.body, W, f.pinta, t);
      else poseHuman(f.h, J);
      TR.rotulo(f, f.x, f.inn.position.y + 2.1, f.z, dt);
    }
  }
  return { S, tick, LISTA, SM, OR, SU, PK, P, vuelta };
})();
window.__ESC = ESCUELA;
