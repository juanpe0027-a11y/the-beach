'use strict';
// =====================================================================================
//  LA ROPA DE LA BICI DE MONTAÑA: casco abierto gris con visera, gafas grandes, camiseta negra que se aclara por abajo con sus rayas, pantalón
//  corto ancho, guantes y una mochila con el tubo azul del agua. Sin marcas. Cada uno conserva su cara y su cuerpo: todo va puesto encima.
//  BICIROPA.pon(h, sí o no, viento de 0 a 1, tirón de lado) · se hace una vez por cuerpo y luego solo se enseña o se esconde.
// =====================================================================================
const BICIROPA = (() => {
  const NM = IS_MOBILE, Q = (a, b) => (NM ? b : a), GR = 0x9a9ea3, NEG = 0x141518, sq = (x, a, b) => smooth(a, b, x);

  // una lámina a partir de una función (u, v) → [x, y, z]
  function lam(f, nu, nv) {
    const P = [], I = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(...f(i / nu, j / nv));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i;
      I.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    return g;
  }

  // =====================================================================================
  //  EL CASCO, en los ejes de la cabeza: z hacia la cara; las gafas a la altura de los ojos
  // =====================================================================================
  const CY = 0.08, GY = 0.05, RX = 0.13, RY = 0.15, RZ = 0.158;
  const borde = a => {   // hasta dónde baja: alto en la frente, más bajo por la sien y por la nuca
    const c = Math.cos(a);
    return 1.36 + 0.36 * sq(-c, -0.55, 0.55) - 0.1 * sq(Math.abs(Math.sin(a)), 0.86, 1) * (c < 0.2 ? 1 : 0);
  };
  const HUECOS = [[0, 0.5, 0.09, 0.3], [0.5, 0.62, 0.1, 0.34], [-0.5, 0.62, 0.1, 0.34], [1.25, 0.72, 0.13, 0.3], [-1.25, 0.72, 0.13, 0.3],
    [2.0, 0.86, 0.13, 0.34], [-2.0, 0.86, 0.13, 0.34], [2.75, 0.9, 0.12, 0.4], [-2.75, 0.9, 0.12, 0.4]];   // [hacia dónde, a qué altura, ancho, largo]
  function hondo(a, t) {   // las aberturas: ahí la cáscara se hunde y asoma lo negro de dentro
    let m = 0;
    for (const [b, c, w, l] of HUECOS) {
      const x = angDiff(b, a) * Math.sin(t) / w, y = (t - c) / l;
      m = Math.max(m, 1 - sq(Math.pow(Math.abs(x), 2.6) + Math.pow(Math.abs(y), 2.6), 0.55, 1.1));
    }
    return m;
  }
  const esf = (a, t, d) => [Math.sin(a) * Math.sin(t) * (RX + d), CY + Math.cos(t) * (RY + d), Math.cos(a) * Math.sin(t) * (RZ + d) - 0.008];
  let CAS = null;
  function casco() {
    if (CAS) return CAS;
    const fuera = lam((u, v) => {
      const a = (u - 0.5) * TAU, e = borde(a), t = Math.max(0.001, v * 1.04) * e, k = sq(v, 0.94, 1);   // el canto, doblado hacia dentro
      const ner = 0.004 * Math.cos(a * 4) * sq(t, 0.3, 0.9) * (1 - k);
      return esf(a, Math.min(t, e), 0.012 + ner - 0.02 * hondo(a, t) - 0.016 * k * k);
    }, Q(132, 72), Q(54, 30));
    const dentro = lam((u, v) => {
      const a = (u - 0.5) * TAU;
      return esf(a, Math.max(0.001, v) * (borde(a) - 0.015), 0.002);
    }, 40, 16);
    const vis = d => lam((u, v) => {   // la visera: sale de la frente y cae un poco por los lados
      const x = u * 2 - 1, a = x * 1.02, p = esf(a, 1.24, 0.014), l = 0.082 * v * (1 - 0.42 * x * x);
      return [p[0] * (1 + 0.1 * v), p[1] + 0.014 + l * 0.22 - 0.02 * x * x * v + 0.005 * Math.cos(x * 9) * v - d, p[2] + l];
    }, 30, 8);
    const gaf = (a, v, d) => {   // por delante de la cara: a, hacia el lado; v, de abajo (-1) a arriba (1); con sitio para la nariz
      const n = Math.exp(-((a / 0.2) ** 2)) * 0.021, y = v > 0 ? v * 0.037 : v * (0.043 - n) * (1 - 0.25 * (a / 1.05) ** 2);
      return [Math.sin(a * 0.93) * (0.127 + d), GY + y, Math.cos(a) * (0.145 + d) * (1 - 0.03 * v * v) + 0.002];
    };
    const AM = 1.12, aro = (r, d, e, desde = 0, hasta = 1) => {   // un marco cerrado alrededor del cristal
      const L = [];
      for (let i = 0; i <= 40; i++) {
        const q = (desde + (hasta - desde) * i / 40) * TAU, c = Math.cos(q), s = Math.sin(q);
        L.push(gaf(Math.sign(c) * Math.pow(Math.abs(c), 0.62) * AM * r, Math.sign(s) * Math.pow(Math.abs(s), 0.62) * r, d));
      }
      return FORMAS.tubo(L, () => e, Q(70, 40), 7);
    };
    const X = [[fuera, GR], [dentro, 0x0c0d0f], [vis(0), GR], [vis(0.004), 0x1a1b1e],
      [lam((u, v) => gaf((u * 2 - 1) * AM * 0.97, v * 2 - 1, 0.004 + 0.006 * (1 - (v * 2 - 1) ** 4)), 36, 12), 0x26343c],   // el cristal, abombado
      [aro(1, 0.002, 0.0075), NEG], [aro(1.07, -0.004, 0.006, 0.52, 0.7), 0xe9ebec], [aro(1.07, -0.004, 0.006, 0.8, 0.98), 0xe9ebec],
      [lam((u, v) => {   // la goma, por fuera del casco
        const a = 1.0 + u * (TAU - 2), h = 0.016 * (v * 2 - 1);
        return [Math.sin(a) * (RX + 0.019), GY + h + 0.045 * Math.sin(u * Math.PI), Math.cos(a) * (RZ + 0.019) - 0.008];
      }, 48, 2), 0x1d2124]];
    const al = azarB(7);
    for (let i = 0; i < 26; i++) {   // el dibujo turquesa del marco
      const a = (al() * 2 - 1) * 0.62, v = -0.98 + 0.42 * al() * Math.exp(-3 * a * a), w = 0.012 + 0.03 * al(), h = 0.05 + 0.13 * al(), k = al() - 0.5;
      X.push([lam((x, y) => gaf(a + (x - 0.5) * w * 2 + k * (y - 0.5) * 0.08, v + (y - 0.5) * h, 0.0125), 2, 2), [0x35c9b8, 0x2f8fa6, 0xdfeef0, 0x0f1a1e][i % 4]]);
    }
    for (const s of [-1, 1]) X.push([FORMAS.tubo([[s * 0.118, 0.06, 0.005], [s * 0.1, 0.0, 0.02], [s * 0.066, -0.045, 0.045], [0, -0.068, 0.06]], () => 0.0042, 18, 6), 0x17181b]);
    return CAS = mergeParts(X);
  }
  function azarB(s) {
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }

  // =====================================================================================
  //  LA MOCHILA, medida sobre el torso: las correas pasan por encima del hombro y bajan por el pecho
  // =====================================================================================
  let MOC = null, MT = null;
  function mochila() {
    if (MOC) return MOC;
    const A = BANISTA.torso.g.attributes.position, pecho = (x, y, s) => {   // lo que sale el cuerpo ahí, por delante (1) o por detrás (-1)
      let m = -9;
      for (let i = 0; i < A.count; i++) if (Math.abs(A.getX(i) - x) < 0.03 && Math.abs(A.getY(i) - y) < 0.03) m = Math.max(m, A.getZ(i) * s);
      return m === -9 ? 0 : m * s;
    };
    const hom = x => {
      let m = 0;
      for (let i = 0; i < A.count; i++) if (Math.abs(A.getX(i) - x) < 0.025) m = Math.max(m, A.getY(i));
      return m;
    };
    const cinta = (L, w, e) => {   // una correa plana de canto redondo; L: [x, y, z, hacia fuera x, y, z]
      const C = new T.CatmullRomCurve3(L.map(p => V3(p[0], p[1], p[2]))), N = new T.CatmullRomCurve3(L.map(p => V3(p[3], p[4], p[5])));
      return lam((u, v) => {
        const p = C.getPoint(v), t = C.getTangent(v), n = N.getPoint(v).normalize(), s = V3().crossVectors(t, n).normalize(), q = u * TAU;
        n.crossVectors(s, t).normalize();
        const c = Math.cos(q), z = Math.sin(q);
        return p.addScaledVector(s, Math.sign(c) * Math.pow(Math.abs(c), 0.6) * w).addScaledVector(n, z * e).toArray();
      }, 14, Q(36, 22));
    };
    const X = [], YH = hom(0.1), D = 0.026, atr = -0.135;
    const sac = (k, yb, yt, w, f, z0) => lam((u, v) => {   // la bolsa: abombada, más estrecha arriba y con sus costuras
      const q = u * TAU, t = (v * 2 - 1), r = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 3.2)), 0.5), c = Math.cos(q), s = Math.sin(q);
      const an = w * (1 - 0.16 * v) * r, fo = f * (1 - 0.25 * v) * r * (1 + 0.04 * Math.cos(v * 20));
      return [Math.sign(c) * Math.pow(Math.abs(c), 0.7) * an, lerp(yb, yt, v), z0 - 0.07 * (1 - v) * k + Math.sign(s) * Math.pow(Math.abs(s), 0.7) * fo];
    }, Q(40, 24), Q(28, 18));
    const ze = Math.min(pecho(0, 1.3, -1), pecho(0.08, 1.3, -1)) - 0.03;
    X.push([sac(0, 1.0, YH + 0.0, 0.135, 0.062, ze - 0.05), 0x1c1e22], [sac(0, 1.03, 1.27, 0.105, 0.03, ze - 0.112), 0x2a2d33], [sac(0, 1.29, YH - 0.03, 0.085, 0.022, ze - 0.096), 0x2a2d33]);
    X.push([FORMAS.tubo([[-0.08, 1.262, ze - 0.128], [0, 1.27, ze - 0.137], [0.08, 1.262, ze - 0.128]], () => 0.0035, 16, 6), 0x6a7078]);   // la cremallera
    const cor = s => [[s * 0.07, YH - 0.05, atr, 0, 0.5, -1], [s * 0.085, hom(0.085) + 0.012, -0.055, 0, 1, -0.5], [s * 0.1, hom(0.1) + D - 0.004, 0.0, 0, 1, 0.1],
      [s * 0.112, 1.39, pecho(s * 0.112, 1.39, 1) + D, 0, 0.5, 1], [s * 0.12, 1.31, pecho(s * 0.12, 1.31, 1) + D, s * 0.2, 0, 1], [s * 0.132, 1.22, pecho(s * 0.13, 1.22, 1) + D, s * 0.5, 0, 1],
      [s * 0.172, 1.14, 0.045, s, 0, 0.5], [s * 0.168, 1.1, -0.03, s, 0, -0.3], [s * 0.11, 1.07, atr + 0.01, s * 0.3, 0, -1]];
    for (const s of [-1, 1]) X.push([cinta(cor(s), 0.026, 0.0055), 0x202227], [cinta(cor(s).map(p => [p[0] + p[3] * 0.004, p[1] + p[4] * 0.004, p[2] + p[5] * 0.004, p[3], p[4], p[5]]), 0.011, 0.004), 0x3d4148]);
    const P1 = cor(1).slice(0, 6).map((p, i) => [p[0] + 0.006 - 0.004 * i, p[1] + (i < 3 ? 0.011 : 0), p[2] + (i < 3 ? 0 : 0.012)]);   // el tubo del agua, azul, por la correa izquierda
    X.push([FORMAS.tubo([...P1, [0.118, 1.15, P1[5][2] + 0.012]], () => 0.0052, Q(40, 26), 8), 0x2f8fe0], [new T.CapsuleGeometry(0.0085, 0.022, 4, 10), 0x1a5fb0, [0.1175, 1.14, P1[5][2] + 0.013]]);
    const I = BANISTA.torso.g.index, ve = new Map(), cla = i => [A.getX(i), A.getY(i), A.getZ(i)].map(q => Math.round(q * 2e4)).join(), bor = [];   // el cuello: un cordón por el borde de la tela
    for (let i = 0; i < I.count; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
      const p = I.getX(i + a), q = I.getX(i + b), k = [cla(p), cla(q)].sort().join('|');
      ve.set(k, ve.has(k) ? null : p);
    }
    for (const i of ve.values()) if (i !== null && A.getY(i) > 1.36 && Math.abs(A.getX(i)) < 0.15) bor.push([A.getX(i), A.getY(i), A.getZ(i)]);
    if (bor.length > 8) {
      const cz = bor.reduce((m, p) => m + p[2], 0) / bor.length, R = Array.from({ length: 14 }, (_, k) => {
        const a = k / 14 * TAU;
        let P = [0, 0, 0], w = 0;
        for (const p of bor) {
          const q = Math.exp(-((angDiff(a, Math.atan2(p[0], p[2] - cz)) / 0.28) ** 2));
          P = P.map((x, j) => x + p[j] * q);
          w += q;
        }
        P = P.map(x => x / w);
        return [P[0] * 1.09, P[1] + 0.002, cz + (P[2] - cz) * 1.1];
      });
      const C0 = new T.CatmullRomCurve3(R.map(p => V3(...p)), true);   // y de ahí sube la tira del cuello, que tapa el de la ropa de debajo
      X.push([lam((u, v) => {
        const p = C0.getPoint(u % 1), k = 1.03 - 0.13 * v;
        return [p.x * k, p.y + 0.036 * v - 0.004, cz + (p.z - cz) * k];
      }, 60, 3), 0x141518], [FORMAS.tubo([...R, R[0]].map(p => [p[0] * 0.9, p[1] + 0.032, cz + (p[2] - cz) * 0.9]), () => 0.0045, 60, 6), 0x1c1d21]);
    }
    return MOC = mergeParts(X);
  }

  // =====================================================================================
  //  LO QUE SE DOBLA CON EL CUERPO: el pantalón (el de los bañistas, más ancho) y los guantes (las manos del propio cuerpo, un poco más gordas)
  // =====================================================================================
  function pantalon(h) {
    const p = BANISTA.bermudas, L = p.n.map(n => h.sc.getObjectByName(n));
    if (!L.every(Boolean)) return null;
    const m = MAT(0x17181b, 0.9, 0, { side: T.DoubleSide });
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float baj = smoothstep(0.96, 0.58, position.y);
      transformed += normal * (0.013 + 0.02 * baj + 0.0035 * baj * sin(position.y * 60.0 + position.x * 30.0));
      transformed.y -= 0.045 * smoothstep(0.8, 0.55, position.y);`);
    };
    m.customProgramCacheKey = () => 'bici-pantalon';
    const o = new T.SkinnedMesh(p.g, m);
    o.bind(new T.Skeleton(L, p.i), p.b);
    return o;
  }
  function guantes(h) {
    let k = null;
    h.sc.traverse(o => { if (!k && o.isSkinnedMesh && o.material.name === 'piel') k = o; });
    if (!k) return null;
    const B = k.skeleton.bones, sitio = n => {   // dónde está ese hueso en el dibujo, antes de doblarlo
      const i = B.indexOf(h.b[n]);
      return i < 0 ? null : V3().setFromMatrixPosition(k.skeleton.boneInverses[i].clone().invert()).applyMatrix4(k.bindMatrix.clone().invert());
    };
    const LH = sitio('LeftHand'), RH = sitio('RightHand'), LA = sitio('LeftForeArm'), RA = sitio('RightForeArm');
    if (!LH || !RH || !LA || !RA) return null;
    const lar = LH.distanceTo(LA), m = MAT(0x17191c, 0.85, 0), u = { uMI: { value: LH }, uMD: { value: RH }, uDI: { value: LH.clone().sub(LA).divideScalar(lar * lar) }, uDD: { value: RH.clone().sub(RA).divideScalar(lar * lar) }, uGr: { value: lar / 0.25 } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('void main() {', 'uniform vec3 uMI, uMD, uDI, uDD; uniform float uGr; varying float vGu; void main() {').replace('#include <begin_vertex>', `#include <begin_vertex>
      float gI = dot(position - uMI, uDI) - 9.0 * step(0.27 * uGr, distance(position, uMI)), gD = dot(position - uMD, uDD) - 9.0 * step(0.27 * uGr, distance(position, uMD));
      vGu = max(gI, gD);
      transformed += normal * uGr * 0.0035;`);
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vGu; void main() { if (vGu < -0.14) discard;').replace('#include <color_fragment>', `#include <color_fragment>
      if (vGu < -0.02) diffuseColor.rgb = vec3(0.045);
      else if (vGu > 0.08 && vGu < 0.17) diffuseColor.rgb = vec3(0.42, 0.62, 0.12);`);   // el puño y la raya verde
    };
    m.customProgramCacheKey = () => 'bici-guante';
    const o = new T.SkinnedMesh(k.geometry, m);
    o.bind(k.skeleton, k.bindMatrix);
    return o;
  }

  const NOM = /^bici_ropa/;
  function haz(h) {
    const X = [];
    h.sc.traverse(o => { if (NOM.test(o.name)) X.push(o); });   // venía copiada de otro que la llevaba puesta
    for (const o of X) o.removeFromParent();
    const L = h.biR = [];
    for (const o of [pantalon(h), guantes(h)]) if (o) {
      o.frustumCulled = false;
      h.sc.add(o);
      L.push(o);
    }
    const q = {};   // la mochila se cose a la espalda con el cuerpo derecho, como lo dibujaron
    for (const k in h.b) {
      q[k] = h.b[k].quaternion.clone();
      h.b[k].quaternion.copy(h.rest[k]);
    }
    h.root.updateMatrixWorld(true);
    const m = new T.Mesh(mochila(), MT ||= MAT(0xffffff, 0.8, 0.05, { vertexColors: true, side: T.DoubleSide }));
    h.root.add(m);
    h.root.updateMatrixWorld(true);
    h.b.Spine2.attach(m);
    L.push(m);
    for (const k in q) h.b[k].quaternion.copy(q[k]);
    h.root.updateMatrixWorld(true);
    for (const o of L) {
      o.name = 'bici_ropa';
      o.castShadow = !NM;
      o.receiveShadow = true;
    }
  }
  function pon(h, si, v = 0, lado = 0) {
    if (!h || !h.b) return;
    if (si && BANISTA && BANISTA.torso && BANISTA.bermudas && !h.biR) haz(h);
    if (h.biR && h.biV !== si) for (const o of h.biR) o.visible = si;
    if (si || h.biV) CAMISETA.pon(h, si, 0x17181c, v, lado, 1);
    h.biV = si;
  }
  return { pon, casco };
})();
