'use strict';
// =====================================================================================
//  LA GENTE Y LAS COSAS DE POLIS Y CACOS (cacos.js): el caco, con pasamontañas, sudadera y guantes; el dependiente de la gasolinera, con su gorra; los
//  agentes, que son los de siempre (control.js); los sacos de dinero, los billetes que vuelan, las esposas y los vehículos de la partida.
//  Todo se hace la primera vez que hace falta: quien no juega a esto no carga nada. Nadie es una persona real y el dinero no es de ningún país.
// =====================================================================================
const CACOSAS = (() => {
  // =====================================================================================
  //  LAS PERSONAS
  // =====================================================================================
  // el pasamontañas es la misma cabeza pintada de negro y un pelín más gorda, con el hueco de los ojos: así se ajusta a la cara
  function pasamontanas(h) {
    h.sc.traverse(o => {
      if (!o.isSkinnedMesh || o.material.name !== 'piel') return;
      const i = o.skeleton.bones.indexOf(h.b.Head);
      if (i < 0) return;
      const M = new T.Matrix4().copy(o.skeleton.boneInverses[i]).invert(), e = M.elements, m = o.material, antes = m.onBeforeCompile,
        u = { uCab: { value: V3(e[12], e[13], e[14]) } };
      m.onBeforeCompile = (s, r) => {
        antes.call(m, s, r);
        s.uniforms.uCab = u.uCab;
        s.vertexShader = s.vertexShader.replace('void main() {', 'uniform vec3 uCab; varying vec3 vCab; void main() { vCab = position - uCab;')
          .replace('#include <begin_vertex>', `#include <begin_vertex>
          if (position.y > uCab.y - 0.13 && abs(position.x) < 0.14) transformed += objectNormal * 0.007;`);
        // negro donde hay lana o guante; la raja de los ojos, redondeada
        const ojo = 'length(vec2(vCab.x / 0.062, (vCab.y - 0.043) / 0.021))';
        s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vCab; void main() {')
          .replace('#include <dithering_fragment>', `#include <dithering_fragment>
          { float lana = vCab.y > -0.16 && abs(vCab.x) < 0.15 ? 1.0 - (vCab.z > 0.03 ? smoothstep(1.12, 0.96, pow(${ojo}, 1.0)) : 0.0) : 0.0;
            if (abs(vCab.x) > 0.2) lana = 1.0;
            float luz = dot(gl_FragColor.rgb, vec3(0.33)), hilo = 0.85 + 0.15 * sin(vCab.y * 900.0);
            gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.045, 0.047, 0.055) * (0.45 + 1.3 * luz) * hilo, lana); }`);
      };
      m.customProgramCacheKey = () => 'cara-caco';
      m.needsUpdate = true;
    });
  }
  function desnuda(h) {   // sin arneses, ni casco, ni pelo que asome
    h.sc.traverse(o => { if (o.isMesh && /^(arnes|barra_arnes|dilatacion|ceja_|cartilago|casco|mo[ñn])|short0|hair|pelo/.test(o.name)) o.visible = false; });
  }
  // la sudadera, suelta: se mide el cuerpo de la cintura al pecho y se le hace una funda redonda un poco más ancha, con su bolsillo, los cordones y la
  // capucha echada atrás. Va pegada a los huesos del tronco
  let lana = null;
  function funda(h, B, y0, y1) {
    const NA = 40, NY = 12, H = Array.from({ length: NY }, () => new Float64Array(NA).fill(0.05)), v = V3(),
      c = B.worldToLocal(h.b.Spine.getWorldPosition(V3())),
      son = ['Hips', 'Spine', 'Spine1', 'Spine2', 'LeftUpLeg', 'RightUpLeg'].map(n => h.b[n]).filter(Boolean);
    h.sc.traverse(o => {
      if (!o.isSkinnedMesh || !/neopreno|piel/.test(o.name + o.material.name)) return;
      const q = o.geometry.attributes, hue = o.skeleton.bones;
      for (let i = 0; i < q.position.count; i++) {
        let k = 0;
        for (let j = 1; j < 4; j++) if (q.skinWeight.getComponent(i, j) > q.skinWeight.getComponent(i, k)) k = j;
        if (!son.includes(hue[q.skinIndex.getComponent(i, k)])) continue;
        B.worldToLocal(o.localToWorld(o.getVertexPosition(i, v)));
        const f = (v.y - y0) / (y1 - y0) * (NY - 1);
        // lo más lejos que llega el cuerpo en cada dirección
        for (const r of [Math.floor(f), Math.ceil(f)]) if (r >= 0 && r < NY) for (let a = 0; a < NA; a++) {
          const d = (v.x - c.x) * Math.cos(a / NA * TAU) + (v.z - c.z) * Math.sin(a / NA * TAU);
          if (d > H[r][a]) H[r][a] = d;
        }
      }
    });
    for (const n of ['LeftUpLeg', 'RightUpLeg']) {   // y que quepan los pantalones por dentro
      B.worldToLocal(h.b[n].getWorldPosition(v));
      for (let r = 0; r < 4; r++) for (let a = 0; a < NA; a++) {
        H[r][a] = Math.max(H[r][a], (v.x - c.x) * Math.cos(a / NA * TAU) + (v.z - c.z) * Math.sin(a / NA * TAU) + 0.108);
      }
    }
    for (let p = 0; p < 2; p++) {   // suave: sin músculos ni cintura marcada
      for (let a = 0; a < NA; a++) for (let r = 1; r < NY - 1; r++) H[r][a] = Math.max(H[r][a], (H[r - 1][a] + H[r + 1][a]) / 2);
      for (const R of H) { const q = R.slice(); for (let a = 0; a < NA; a++) R[a] = (q[(a + NA - 1) % NA] + 2 * q[a] + q[(a + 1) % NA]) / 4; }
    }
    const P = [], I = [], W = NA + 1, fila = (r, y, mas) => {
      for (let i = 0; i <= NA; i++) {
        const a = i % NA, t = a / NA * TAU, R = H[r], n = R[a] + mas + 0.004 * Math.sin(a * 1.1 + y * 40),
          d = (R[(a + 1) % NA] - R[(a + NA - 1) % NA]) / (2 * TAU / NA);
        P.push(c.x + n * Math.cos(t) - d * Math.sin(t), y, c.z + n * Math.sin(t) + d * Math.cos(t));
      }
    };
    fila(0, y0 + 0.012, 0.004); fila(0, y0, 0.012); fila(0, y0 + 0.006, 0.02); fila(0, y0 + 0.03, 0.021); fila(0, y0 + 0.036, 0.026);   // el puño de abajo
    for (let r = 1; r < NY; r++) fila(r, lerp(y0, y1, r / (NY - 1)), lerp(0.024, 0.002, smooth(0.45, 1, r / (NY - 1))));
    for (let r = 0; r < P.length / 3 / W - 1; r++) for (let a = 0; a < NA; a++) { const i = r * W + a; I.push(i, i + W, i + 1, i + 1, i + W, i + W + 1); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    return [g, c.x, c.z + H[3][NA / 4]];
  }
  function ropa(h, B, col, capucha) {
    lana ||= MAT(0xffffff, 0.94, 0, { vertexColors: true });
    B.updateMatrixWorld(true);
    const loc = n => B.worldToLocal(h.b[n].getWorldPosition(V3())), une = (n, L) => {
      const m = new T.Mesh(mergeParts(L), lana);
      m.castShadow = true;
      B.add(m);
      B.updateMatrixWorld(true);
      h.b[n].attach(m);
    };
    const C = loc('Hips'), [g, x, z] = funda(h, B, C.y - 0.07, loc('LeftArm').y - 0.09), L = [[g, col]];
    if (capucha) L.push([new T.CapsuleGeometry(0.04, 0.15, 6, 18), col, [x, C.y + 0.07, z + 0.018], [0, 0, Math.PI / 2], [1.3, 1, 0.3]]);
    une('Spine', L);
    for (const s of ['Left', 'Right']) {   // las zapatillas, con su suela
      const a = loc(s + 'Foot'), b = loc(s + 'ToeBase'), y = Math.min(a.y, b.y), l = b.z - a.z, m = [a.x + (b.x - a.x) * 0.6, y + 0.004, a.z + l * 0.6];
      une(s + 'Foot', [[new T.SphereGeometry(1, 22, 16), 0x1d1f23, m, [0, 0, 0], [0.054, 0.062, 0.155]],
        [new T.SphereGeometry(1, 22, 12), 0xd9d9d4, [m[0], y - 0.03, m[2]], [0, 0, 0], [0.056, 0.022, 0.16]],
        [new T.CylinderGeometry(0.05, 0.056, 0.09, 18), 0x1d1f23, [a.x, y + 0.05, a.z]]]);
    }
    if (!capucha) return;
    const N = loc('Neck'), aro = new T.TorusGeometry(0.078, 0.034, 14, 30);
    une('Neck', [[aro, col, [N.x, N.y + 0.012, N.z - 0.006], [Math.PI / 2 - 0.35, 0, 0], [1.05, 1, 1.15]],
      [new T.SphereGeometry(0.088, 24, 16), col, [N.x, N.y - 0.03, N.z - 0.088], [0.35, 0, 0], [1, 1.1, 0.6]],
      ...[-1, 1].map(s => [new T.CapsuleGeometry(0.004, 0.11, 4, 8), 0x8b9099, [N.x + s * 0.034, N.y - 0.1, N.z + 0.118], [0.12, 0, s * 0.06]])]);
  }
  function caco() {   // para llevarlo de personaje y para las escenas
    const src = RIDERS.leo || RIDERS.kai;
    if (!src) return null;
    const h = setupHuman({ scene: T.SkeletonUtils.clone(src.sc0 || src.sc) });
    if (!h) return null;
    desnuda(h);
    h.sc.traverse(o => { if (o.isMesh && o.name === 'neopreno') o.material = psTela(0.92, [0.035, 0.037, 0.043], [0.02, 0.03, 0.06]); });
    faceSkin(h.sc, 'pol4');
    const B = new T.Group();
    B.add(h.root);
    CTL.largo(h, B, 0x2b2d33, 0x1b2740, 1.02);
    ropa(h, B, 0x2b2d33, true);
    pasamontanas(h);
    return h;
  }
  function envuelve(h) {   // el cuerpo, en un grupo que mira a +X, como los demás vecinos
    if (!h) return null;
    const inn = new T.Group(), body = new T.Group();
    inn.add(body); body.add(h.root); body.rotation.y = Math.PI / 2;
    scene.add(inn);
    return { h, inn, body, gait: 0 };
  }
  const HACE = {
    caco: () => envuelve(caco()),
    tendero: () => {
      const f = envuelve(psViste({ top: [0.42, 0.03, 0.03], bot: [0.03, 0.035, 0.05], face: 'nico', src: 'nico', gorra: 0xc8372b }));
      if (!f) return null;
      f.body.rotation.y = 0;
      CTL.largo(f.h, f.body, 0xb4262a, 0x2a2e38);
      ropa(f.h, f.body, 0xb4262a, false);
      f.body.rotation.y = Math.PI / 2;
      return f;
    },
    marinero: i => {   // los del barco mercante (mercante-cine.js), con su chaleco y su gorro
      const c = [0xc2571a, 0x24506e][i % 2], f = envuelve(psViste({ top: i % 2 ? [0.02, 0.08, 0.14] : [0.42, 0.1, 0.02], bot: [0.03, 0.035, 0.05],
        face: i % 2 ? 'leo' : 'nico', src: 'nico', gorra: i % 2 ? 0xe0a020 : 0x1d2a3a }));
      if (!f) return null;
      f.body.rotation.y = 0;
      CTL.largo(f.h, f.body, c, 0x232b36);
      ropa(f.h, f.body, c, false);
      f.body.rotation.y = Math.PI / 2;
      return f;
    },
    poli: i => {
      const f = CTL.viste({ look: i % 2, cara: ['pol1', 'pol2', 'leo'][i % 3], tipo: CTL.TIPO[[0, 1, 2][i % 3]] });
      if (f) { f.label.visible = false; f.gait = 0; }
      return f;
    },
  };
  // una figura de pie, andando o corriendo. f.gait es su paso; luego(J) le cambia la postura
  function pon(f, x, z, a, sp, dt, t, luego, y = 0) {
    f.gait += gaitRate(sp) * dt;
    f.inn.position.set(x, groundH(x, z) + y, z);
    f.inn.quaternion.setFromAxisAngle(UP, -a);
    f.inn.visible = true;
    f.inn.updateMatrixWorld(true);
    poseWalk({ ...STILL, sp, gait: f.gait }, f.h, 'kite', t);
    if (luego) luego(J);
    poseHuman(f.h, J);
  }

  // =====================================================================================
  //  LAS COSAS
  // =====================================================================================
  let G = null;
  const CUE = 0x9a7440, ACE = 0xc9ced3;
  function geos() {
    if (G) return G;
    // el saco: tela arrugada, con su panza, el cuello atado y la boca abierta
    const P = [[0.001, 0], [0.13, 0.004], [0.2, 0.05], [0.225, 0.13], [0.21, 0.23], [0.16, 0.32], [0.085, 0.375], [0.05, 0.4], [0.075, 0.44], [0.105, 0.485],
      [0.098, 0.49], [0.05, 0.43]];
    const s = new T.LatheGeometry(new T.SplineCurve(P.map(q => new T.Vector2(...q))).getPoints(40), 40), p = s.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), cu = smooth(0.24, 0.4, y),
        k = 1 + 0.035 * Math.sin(a * 3 + y * 11) * (1 - cu) + (0.03 + 0.11 * cu) * Math.sin(a * 9 + 2 * Math.sin(y * 9));
      p.setXYZ(i, x * k, y + 0.012 * Math.sin(a * 5) * smooth(0.1, 0.3, y), z * k * 0.9);
    }
    s.computeVertexNormals();
    const cu = new T.TorusGeometry(0.055, 0.011, 8, 22);
    const saco = mergeParts([[s, 0xcdb58a], [cu, CUE, [0, 0.395, 0], [Math.PI / 2, 0, 0]], [cu, CUE, [0, 0.41, 0], [Math.PI / 2 + 0.12, 0, 0]],
      [new T.CapsuleGeometry(0.007, 0.1, 4, 8), CUE, [0.055, 0.35, 0.035], [0.3, 0, 0.35]],
        [new T.CapsuleGeometry(0.007, 0.08, 4, 8), CUE, [0.05, 0.36, -0.02], [-0.4, 0, 0.5]]]);
    const aro = new T.TorusGeometry(0.036, 0.0065, 8, 24), L = [[aro, ACE, [-0.062, 0, 0], [Math.PI / 2, 0, 0]],
      [aro, ACE, [0.062, 0, 0], [Math.PI / 2, 0, 0]]];
    for (const q of [-0.014, 0, 0.014]) L.push([new T.TorusGeometry(0.0085, 0.0026, 6, 12), ACE, [q, 0, 0], [q ? Math.PI / 2 : 0, 0, 0]]);
    for (const q of [-1, 1]) L.push([new T.CapsuleGeometry(0.011, 0.02, 4, 10), ACE, [q * 0.03, 0, 0.012], [0, 0, Math.PI / 2]]);
    const esposas = mergeParts(L), bil = new T.PlaneGeometry(0.15, 0.072, 6, 1), b = bil.attributes.position;
    for (let i = 0; i < b.count; i++) b.setZ(i, 0.012 * Math.sin(b.getX(i) * 34));   // el billete, curvado
    bil.computeVertexNormals();
    G = { saco, esposas, bil, tela: MAT(0xffffff, 0.95, 0, { vertexColors: true }), ace: MAT(0xffffff, 0.22, 0.85, { vertexColors: true }),
      marca: MAT(0xffffff, 0.95, 0, { transparent: true, polygonOffset: true, polygonOffsetFactor: -3, map: canvasTex(128, 128, (c, w) => {
        c.clearRect(0, 0, w, w); c.fillStyle = 'rgba(64,48,26,.92)'; c.font = '900 108px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('€', w / 2, w / 2 + 6);
      }) }),
      papel: MAT(0xffffff, 0.8, 0, { side: T.DoubleSide, map: canvasTex(128, 64, (c, w, q) => {   // un billete inventado
        const g = c.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, '#a9cf9a'); g.addColorStop(0.5, '#e6efd2'); g.addColorStop(1, '#8fbf8b');
        c.fillStyle = g; c.fillRect(0, 0, w, q); c.strokeStyle = '#3f7a4a'; c.lineWidth = 3; c.strokeRect(5, 5, w - 10, q - 10);
        c.fillStyle = '#3f7a4a'; c.beginPath(); c.arc(w / 2, q / 2, 15, 0, TAU); c.fill(); c.font = '900 20px Arial'; c.fillText('50', 11, 26);
          c.fillText('50', w - 35, q - 11);
      }) }) };
    return G;
  }
  function saco() {
    const q = geos(), g = new T.Group(), m = new T.Mesh(q.saco, q.tela);
    m.castShadow = true;
    g.add(m);
    for (const s of [1, -1]) {   // la marca, un trozo de la panza: se dobla con ella
      const c = new T.CylinderGeometry(0.226, 0.238, 0.19, 12, 1, true, -0.42, 0.84), o = new T.Mesh(c, q.marca);
      o.scale.z = 0.93; o.position.y = 0.175; o.rotation.y = s > 0 ? 0 : Math.PI;
      g.add(o);
    }
    scene.add(g);
    return g;
  }
  const esposas = () => { const q = geos(), m = new T.Mesh(q.esposas, q.ace); m.castShadow = true; return m; };
  const NB = 46;
  function billetes() {   // los que vuelan: suben, dan vueltas y caen alrededor de (x, z)
    const q = geos(), m = new T.InstancedMesh(q.bil, q.papel, NB), O = new T.Object3D();
    m.frustumCulled = false;
    scene.add(m);
    const S = Array.from({ length: NB }, (_, i) => [i * 2.399, 0.5 + (i * 0.618 % 1) * 2.3, i * 0.377 % 1, 1 + i % 5 * 0.35]);
    return { m, mueve(x, y, z, t) {
      S.forEach(([a, r, f, w], i) => {
        const u = (t * 0.24 + f) % 1, alto = u < 0.22 ? 0.9 + 2.5 * Math.sin(u / 0.22 * Math.PI / 2) : 3.4 * (1 - (u - 0.22) / 0.78),
          k = Math.min(1, 0.15 + u * 1.9);
        O.position.set(x + Math.cos(a + u * 1.4) * r * k, y + Math.max(0.015, alto), z + Math.sin(a + u * 1.4) * r * k);
        O.rotation.set(alto < 0.02 ? -Math.PI / 2 : t * w * 2 + i, t * w + i, alto < 0.02 ? i : Math.sin(t * w * 3 + i));
        O.updateMatrix();
        m.setMatrixAt(i, O.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    } };
  }

  // =====================================================================================
  //  LOS VEHÍCULOS. Son los del juego; solo cambian la velocidad, para que la persecución sea igualada, que los quads no vuelcan (firme) y el color del de
  // los cacos
  // =====================================================================================
  const K = {
    p: { ...CTL.K1, vm: [23, 5, 12], ac: 6 },
    b: { ...POL_K, vm: [21.5, 5, 17], ac: 5.6 },
    q: { ...PQ_K, vm: [20.5, 5, 17], firme: true },
    t: { n: '4X4', art: 'EL', l: 2.3, w: 0.97, ax: TREPAMOD.AX, tk: TREPAMOD.TK, r: TREPAMOD.RAD, seat: [-0.06, 0.5, -0.4], door: [0.15, 1.5],
      vm: [20, 5, 15], ac: 5.6, eng: 'rally', pl: 3 },
    n: { ...QUAD.K, vm: [20, 5, 17], firme: true },
  };
  let negro = null;
  function quadNegro() {   // el quad, en negro y verde, sin letreros ni la boya
    const m = makeQuad(), g = m.g;
    negro ||= [0, 2].map(i => recolor(g.children[i].geometry, [[0xd01c20, 0x24382c], [0xf2641c, 0x1c1e20], [0xf2d12c, 0x1c1e20]]));
    g.children[0].geometry = negro[0]; g.children[2].geometry = negro[1];
    for (const o of g.children.filter(q => q.geometry && q.geometry.type === 'PlaneGeometry')) g.remove(o);
    return m;
  }
  let pintura = null;
  function todoterreno() {
    const m = TREPAMOD.haz('rojo'), o = m.g.children[0];
    pintura ||= Object.assign(o.material.clone(), { color: new T.Color(0x1f2a33) });
    o.material = pintura;
    return m;
  }
  const MODELO = { p: () => CTL.haz(false, false), b: () => makeBuggy(0), q: () => makePQ(0), t: todoterreno, n: quadNegro };
  return { caco, HACE, pon, saco, esposas, billetes, K, MODELO };
})();
