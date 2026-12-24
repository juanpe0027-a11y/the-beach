'use strict';
// LAS PERSONAS. Pieza de los gráficos nuevos: se carga detrás de graficos.js.
// 1. Andar y correr con la mecánica de verdad: cuánto tiempo apoya cada pie, el impulso con la punta, el talón que sube al glúteo, la fase en el
//    aire al correr, los codos doblados y el torso girando al contrario que la cadera. El pie que apoya va hacia atrás a la velocidad a la que avanzas.
// 2. La piel deja pasar algo de luz y el neopreno es tela mate, no plástico. 3. Los hombros caen al bajar los brazos.
(() => {
  let si = false; const uMq = { value: 0 };

  // ---- 1. EL PASO
  // recorrido del tobillo mientras el pie va por el aire: [momento 0-1, adelante, alto, punta hacia abajo (radianes)]; se une con curvas suaves
  const ciclo = K => w => { let i = 0; while (i < K.length - 2 && w > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], p = K[Math.max(0, i - 1)], q = K[Math.min(K.length - 1, i + 2)], h = b[0] - a[0], k = clamp((w - a[0]) / h, 0, 1), k2 = k * k, k3 = k2 * k; return [1, 2, 3].map(c => { const m0 = i ? (b[c] - p[c]) / (b[0] - p[0]) : (b[c] - a[c]) / h, m1 = i < K.length - 2 ? (q[c] - a[c]) / (q[0] - a[0]) : (b[c] - a[c]) / h; return (2 * k3 - 3 * k2 + 1) * a[c] + (k3 - 2 * k2 + k) * h * m0 + (3 * k2 - 2 * k3) * b[c] + (k3 - k2) * h * m1; }); };
  const aireCorre = ciclo([[0, -0.56, 0.215, 0.95], [0.2, -0.64, 0.42, 1.5], [0.42, -0.34, 0.55, 1.5], [0.62, 0.08, 0.42, 0.95], [0.8, 0.38, 0.27, 0.25], [0.92, 0.42, 0.155, -0.05], [1, 0.34, 0.095, -0.1]]);
  const aireAnda = ciclo([[0, -0.50, 0.195, 0.8], [0.28, -0.34, 0.245, 0.9], [0.58, 0.10, 0.15, 0.12], [0.84, 0.51, 0.135, -0.28], [1, 0.50, 0.105, -0.32]]);
  const pie = (u, sp, T, run) => {   // u: 0 = el pie toca delante
    const D = 0.62, L = clamp(sp * T * D, 0.2, 0.8), a = u < D ? (k => { const e = smooth(0.58, 1, k), t = 1 - smooth(0, 0.16, k); return [L * (0.5 - k), 0.09 + 0.105 * e + 0.015 * t, 0.8 * e - 0.32 * t]; })(u / D) : (q => [q[0] * L, q[1], q[2]])(aireAnda((u - D) / (1 - D)));
    if (run <= 0) return a; const d = 0.36, c = u < d ? (k => { const e = smooth(0.42, 1, k); return [0.34 - 0.90 * k, 0.09 + 0.125 * e + 0.005 * (1 - k), 0.95 * e - 0.1 * (1 - smooth(0, 0.2, k))]; })(u / d) : aireCorre((u - d) / (1 - d));
    return run >= 1 ? c : [0, 1, 2].map(i => lerp(a[i], c[i], run));
  };
  const andaba = poseWalk, v = V3(), F = V3(), K = V3(), H = V3(), P = V3(), A = V3(), E = V3();
  poseWalk = function (W, h, mode, t) {
    andaba(W, h, mode, t); J.tw = 0; if (!si) return;
    const a = (h && h.thigh) || 0.43, b = (h && h.shin) || 0.43, sp = W.sp || 0, cr = W.cr || 0;
    if (sp < 0.02) {   // parado: el peso en una pierna, respira y mira alrededor. Solo el jugador: los demás usan esta postura de base para otras
      if (W !== WK || cr > 0.02 || W.pu > 0.01) return; const s = 0.6 + 0.4 * Math.sin(t * 0.23), x = 0.022 * s;
      for (const n of ['hF', 'hB', 'ch', 'sF', 'sB', 'hd']) J[n].x += x; J.hF.y += 0.006; J.hB.y -= 0.006; J.fB.x -= 0.03; J.fB.z += 0.07; J.toeB.set(J.fB.x - 0.045, J.toeB.y, J.fB.z + 0.15); J.toeF.x += 0.025; kneeIK(J.hB, J.fB, a, b, J.kB); kneeIK(J.hF, J.fF, a, b, J.kF); J.hd.x += 0.012 * Math.sin(t * 0.41); J.tw = 0.05 * Math.sin(t * 0.31); return;
    }
    const T = TAU / gaitRate(sp), run = smooth(2.2, 3.4, sp), amp = clamp(sp / 0.9, 0, 1), q = amp * (1 - clamp(cr * 2.5, 0, 1)), ph = W.gait || 0, U = p => ((p / TAU) % 1 + 1) % 1; if (q < 0.01) return;
    // la cadera: andando, más alta al pasar sobre el pie; corriendo, al revés: baja al apoyar y sube en el aire
    const hy = 0.09 + (a + b) * lerp(0.968, 0.95, run) + lerp(-0.016 * Math.cos(2 * ph - 0.7), 0.042 * Math.cos(2 * ph + 0.88), run), cs = Math.cos(ph), sn = Math.sin(ph);
    const y0 = J.ch.y, z0 = J.ch.z, x0 = J.ch.x;
    const pierna = (p, s, N) => {
      const [z, y, g] = pie(U(p), sp, T, run), u = Math.sin(p); H.set(s * 0.095 + 0.012 * sn, hy - 0.014 * Math.max(0, -u), s * 0.03 * cs * (1 + 0.5 * run)); F.set(s * lerp(0.085, 0.055, run), y, z + 0.01); kneeIK(H, F, a, b, K); P.set(F.x + s * 0.02, F.y - 0.045 * Math.cos(g) - 0.155 * Math.sin(g), F.z + 0.155 * Math.cos(g) - 0.045 * Math.sin(g));
      J['h' + N].lerp(H, q); J['f' + N].lerp(F, q); J['k' + N].lerp(K, q); J['toe' + N].lerp(P, q);
    }; pierna(ph, 1, 'F'); pierna(ph + Math.PI, -1, 'B');
    J.fw.lerp(v.set(-lerp(0.10, 0.17, run) * cs, 0, 1), q).normalize(); J.ch.lerp(v.set(0.018 * sn, hy + 0.465, lerp(0.035, 0.085 + 0.01 * (sp - 3), run)), q); J.tw = lerp(0.13, 0.26, run) * cs * q;
    const dx = J.ch.x - x0, dy = J.ch.y - y0, dz = J.ch.z - z0; for (const n of ['sF', 'sB', 'hd', 'eF', 'eB', 'aF', 'aB']) { J[n].x += dx; J[n].y += dy; J[n].z += dz; } J.hd.y -= 0.6 * 0.042 * run * Math.cos(2 * ph + 0.88) * q; J.hd.z += 0.02 * run;
    // los brazos cuelgan del hombro y se doblan por el codo; las manos sueltas
    const ocupa = Math.max(W.pu || 0, W.sl > 0 ? 1 : 0, W.gp > 0 ? 1 : 0, W.hu > 0 ? 1 : 0, cr > 0.02 ? 1 : 0), brazo = (p, s, N, lleva) => {
      const k = q * (1 - Math.max(ocupa, lleva)); if (k < 0.01) return; const S = J['s' + N], c = -Math.cos(p - 0.15), th = lerp(0.04 + 0.36 * c, -0.32 + 0.72 * c, run), fx = lerp(0.24 + 0.2 * Math.max(0, c), 1.62 + 0.28 * c, run), g = th + fx;
      E.set(S.x + s * lerp(0.035, 0.075, run), S.y - 0.275 * Math.cos(th), S.z + 0.275 * Math.sin(th)); A.set(E.x - s * lerp(0.0, 0.07 + 0.06 * c, run), E.y - 0.25 * Math.cos(g), E.z + 0.25 * Math.sin(g)); J['e' + N].lerp(E, k); J['a' + N].lerp(A, k); J['g' + N] = lerp(J['g' + N], lerp(0.4, 0.72, run), k);
    }; brazo(ph, 1, 'F', W.carry || 0); brazo(ph + Math.PI, -1, 'B', W.right || 0);
  };

  // ---- 3. HOMBROS Y TORSO, después de colocar los huesos
  const Y = V3(0, 1, 0), Z = V3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), gira = (b, eje, a) => { q1.setFromAxisAngle(eje, a); relQuat(b, q2); setBoneRelQuat(b, q1.multiply(q2)); };
  const coloca = poseHuman; poseHuman = function (h, j) {
    const c = h.clav || (h.clav = ['clavicle_l', 'clavicle_r'].map(n => { const o = h.sc.getObjectByName(n); return o && { o, r: o.quaternion.clone() }; })); for (const k of c) if (k) k.o.quaternion.copy(k.r);
    if (si && c[0] && c[1]) {   // la clavícula baja con el brazo colgando y sube al levantarlo
      h.root.updateMatrixWorld(true); hM.inv.copy(h.root.matrixWorld).invert(); Z.copy(j.fw).normalize(); const iz = v.subVectors(j.hF, j.hB).x >= 0 ? 'F' : 'B', L = [iz, iz === 'F' ? 'B' : 'F'];
      c.forEach((k, i) => { const e = j['e' + L[i]], s = j['s' + L[i]], alto = clamp((e.y - s.y) / 0.28, -1, 1), a = lerp(-0.17, 0.34, (alto + 1) / 2); gira(k.o, Z, (i ? -1 : 1) * a); });
    }
    coloca(h, j); const w = j.tw || 0; if (si && Math.abs(w) > 0.002 && h.b.Spine2) { gira(h.b.Spine1 || h.b.Spine2, Y, w * 0.45); gira(h.b.Spine2, Y, w * 0.55); gira(h.b.Neck, Y, -w * 0.9); } if (j === J) J.tw = 0;
  };

  // ---- 2. PIEL Y NEOPRENO
  const hechos = new WeakSet(), viste = m => {
    if (hechos.has(m)) return; hechos.add(m); const piel = /piel/.test(m.name), antes = m.onBeforeCompile, clave = m.customProgramCacheKey.call(m);
    m.onBeforeCompile = function (sh, r) {
      antes.call(this, sh, r); sh.uniforms.uMqP = uMq; let f = 'uniform float uMqP;\n' + sh.fragmentShader;
      if (piel) f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n if (uMqP > 0.5) roughnessFactor = 0.56;')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        if (uMqP > 0.5) {   // la luz entra en la piel y sale rojiza donde empieza la sombra
          float nl = dot(normal, directionalLights[0].direction), s = smoothstep(-0.45, 0.02, nl) * (1.0 - smoothstep(0.02, 0.5, nl)); reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * vec3(0.085, 0.022, 0.012) * s;
          float bo = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0); reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.55, 0.42, 0.36) * bo * 0.5;
        }
        #endif`);
      else { f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n if (uMqP > 0.5) { roughnessFactor = 0.88; diffuseColor.rgb = diffuseColor.rgb * 0.92 + vec3(0.011, 0.012, 0.014); }')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        #ifdef USE_MAP
        if (uMqP > 0.5) {   // el punto de la tela, que se apaga con la distancia
          vec2 p = vMapUv * 520.0; float w = 1.0 - smoothstep(0.35, 1.1, max(length(dFdx(p)), length(dFdy(p)))); normal = normalize(normal + vec3(cos(p.x * 3.1416) * sin(p.y * 3.1416), sin(p.x * 3.1416) * cos(p.y * 3.1416), 0.0) * 0.16 * w);
        }
        #endif`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        if (uMqP > 0.5) reflectedLight.indirectDiffuse += vec3(0.05, 0.055, 0.065) * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.5);`);
        // las mangas, menos infladas (el cuerpo del traje mide 2 de alto en sus propias unidades)
        if (m.name === 'neopreno') sh.vertexShader = 'uniform float uMqP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n if (uMqP > 0.5) { float m = smoothstep(0.26, 0.42, abs(position.x)) * smoothstep(0.25, 0.5, position.y); transformed -= normalize(objectNormal) * (0.008 + 0.044 * m); }'); }
      sh.fragmentShader = f;
    }; m.customProgramCacheKey = () => clave + '|maq' + m.name; m.needsUpdate = true;
  };
  const busca = () => { for (const k in RIDERS) RIDERS[k].sc.traverse(o => o.isMesh && /^(piel|neopreno|neo)$/.test(o.material.name) && viste(o.material)); scene.traverse(o => o.isSkinnedMesh && /^(piel|neopreno|neo)$/.test(o.material.name) && viste(o.material)); };
  setInterval(() => { if (si) busca(); }, 4000); MAQ.al(n => { si = n > 0; uMq.value = si ? 1 : 0; if (si) busca(); });
})();
