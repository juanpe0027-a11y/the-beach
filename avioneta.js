'use strict';
// =====================================================================================
//  LA AVIONETA del rescate (rescate-partida.js): vuela sobre el mar, se le para el motor, cae al agua y se queda flotando con la cola fuera.
//  Ala baja y cúpula oscura, blanca con la cola y las puntas rojas; sin nombre, ni matrícula, ni anuncios. Y el piloto, con su uniforme.
//  Todo sale del reloj de la partida (u, los segundos que lleva la escena), así que los que juegan ven lo mismo a la vez.
//  Ejes: +X el morro, +Y arriba, +Z su derecha.
// =====================================================================================
const AVIONETA = (() => {
  const FALLO = 4, CAE = 9.5, DURA = 13, V = 36, ALTO = 62;   // cuándo se para el motor, cuándo toca el agua, cuánto dura la escena
  let g = null, helice = null, dicho = 0, humo = 0;
  const E = new T.Euler(0, 0, 0, 'YZX'), Q = new T.Quaternion(), P0 = V3(), F = V3();
  function haz() {
    const BL = 0xf3f4f1, RO = 0xd8301f, NE = 0x15181c, L = [], caja = (a, b, c) => new T.BoxGeometry(a, b, c);
    // el fuselaje, girado alrededor de su eje: blanco, y rojo de la cola a la cabina, con el corte en diagonal
    const tubo = (P, c) => {
      const m = new T.LatheGeometry(P.map(q => new T.Vector2(q[1], q[0])), 22);
      m.rotateZ(-Math.PI / 2); m.scale(1, 1.08, 0.95);
      const p = m.attributes.position;
      for (let k = 0; k < p.count; k++) {   // la panza sube hacia la cola, y el corte va inclinado
        const x = p.getX(k), y = p.getY(k);
        p.setXYZ(k, Math.abs(x + 1.7) < 0.01 ? x - y * 0.8 : x, y + 0.2 * smooth(-1.2, -4.4, x), p.getZ(k));
      }
      m.computeVertexNormals(); L.push([m, c]);
    };
    tubo([[-1.7, 0.5], [-0.8, 0.64], [0.6, 0.7], [1.8, 0.64], [2.7, 0.52], [3.2, 0.36], [3.32, 0.2]], BL);
    tubo([[-4.5, 0.01], [-4.45, 0.11], [-3.4, 0.24], [-2.4, 0.39], [-1.7, 0.5]], RO);
    // la cúpula, con su marco, y el lomo que baja hacia la cola
    L.push([new T.SphereGeometry(1, 26, 16), NE, [0.35, 0.5, 0], [0, 0, -0.04], [1.5, 0.63, 0.56]], [new T.SphereGeometry(1, 18, 12), BL, [-1.05, 0.42, 0], [0, 0, 0.13], [1.5, 0.5, 0.47]],
      [new T.TorusGeometry(0.6, 0.035, 8, 26, Math.PI), BL, [0.62, 0.5, 0], [0, Math.PI / 2, 0], [0.93, 1.04, 1]]);
    // alas bajas y algo levantadas, con las puntas rojas; cola en flecha
    const plano = (P, g, c, p, r) => {
      const h = new T.ExtrudeGeometry(new T.Shape(P.map(q => new T.Vector2(...q))), { depth: g, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
      h.translate(0, 0, -g / 2); L.push([h, c, p, r]);
    };
    for (const s of [-1, 1]) {
      const e = [s * Math.PI / 2 - s * 0.09, 0, 0];
      plano([[1.15, 0], [0.95, 4.1], [-0.2, 4.1], [-0.5, 0]], 0.1, BL, [0, -0.42, 0], e);
      plano([[0.95, 4.1], [0.78, 5], [0.45, 5.4], [-0.05, 5.4], [-0.2, 4.1]], 0.09, RO, [0, -0.42, 0], e);
      plano([[-3.65, 0], [-3.9, 1.65], [-4.45, 1.65], [-4.5, 0]], 0.05, RO, [0, 0.2, 0], [s * Math.PI / 2, 0, 0]);
      L.push([caja(0.12, 0.7, 0.09), BL, [-0.1, -0.85, s * 0.95], [s * -0.35, 0, 0]], [new T.CylinderGeometry(0.23, 0.23, 0.15, 18), NE, [-0.1, -1.2, s * 1.08], [Math.PI / 2, 0, 0]]);
    }
    plano([[-3.2, 0.3], [-4.2, 1.72], [-4.72, 1.72], [-4.5, 0.2]], 0.07, RO, [0, 0, 0], [0, 0, 0]);
    L.push([caja(0.13, 0.65, 0.1), BL, [2.3, -0.8, 0], [0, 0, 0.35]], [new T.CylinderGeometry(0.21, 0.21, 0.14, 18), NE, [2.42, -1.2, 0], [Math.PI / 2, 0, 0]]);
    const mt = MAT(0xffffff, 0.3, 0.05, { vertexColors: true, side: T.DoubleSide }), c = new T.Mesh(mergeParts(L), mt);
    const pala = k => [caja(0.05, 0.95, 0.16), NE, [0, 0.5 * Math.cos(k * TAU / 3), 0.5 * Math.sin(k * TAU / 3)], [k * TAU / 3, 0, 0]];
    helice = new T.Mesh(mergeParts([[new T.ConeGeometry(0.2, 0.55, 18), RO, [0.2, 0, 0], [0, 0, -Math.PI / 2]], pala(0), pala(1), pala(2)]), mt);
    helice.position.x = 3.36;
    g = new T.Group(); g.add(c, helice); c.castShadow = true; scene.add(g);
  }
  // el piloto: camisa blanca con corbata y galones, pantalón azul marino, gafas de sol y pelo corto. La cara es una de las inventadas del juego
  function piloto() {
    const h = psViste({ top: [0.86, 0.87, 0.88], bot: [0.012, 0.018, 0.05], face: 'pol4', src: 'leo', hair: [0.022, 0.015, 0.011] });
    if (!h) return null;
    h.sc.traverse(o => {   // el pantalón largo y los zapatos: las piernas del cuerpo, de su color y un poco más gordas
      if (!o.isMesh || o.name !== 'Human') return;
      const m = o.material = o.material.clone();
      m.onBeforeCompile = s => {
        s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vOb; void main() { vOb = position;')
          .replace('#include <begin_vertex>', `#include <begin_vertex>
          if (position.y < -0.1 && abs(position.x) < 0.3) transformed += objectNormal * 0.018;`);
        s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vOb; void main() {').replace('#include <color_fragment>', `#include <color_fragment>
          if (vOb.y < -0.08 && abs(vOb.x) < 0.3) diffuseColor.rgb = vOb.y < -0.9 ? vec3(0.008) : vec3(0.012, 0.018, 0.05);`);
      };
      m.customProgramCacheKey = () => 'piloto';
    });
    const VC = MAT(0xffffff, 0.45, 0.1, { vertexColors: true }), caja = (a, b, c) => new T.BoxGeometry(a, b, c);
    h.root.updateMatrixWorld(true);
    const donde = n => h.root.worldToLocal(h.b[n].getWorldPosition(V3()));
    const cose = (L, p, n) => { const m = new T.Mesh(mergeParts(L), VC); m.position.copy(p); h.root.add(m); h.root.updateMatrixWorld(true); h.b[n].attach(m); };
    const lente = x => [new T.SphereGeometry(0.03, 14, 8), 0x0b0c0e, [x, 0, 0], [0, 0, 0], [1.05, 0.72, 0.28]], AZ = 0x16234f, OR = 0xd9b04a, NE = 0x14161b;
    cose([lente(-0.034), lente(0.034), [caja(0.145, 0.009, 0.008), 0x0b0c0e, [0, 0.012, 0]]], donde('Head').add(V3(0, GRD_FIT.ey, 0.112)), 'Head');
    const T2 = h.b.Spine2 ? 'Spine2' : h.b.Spine1 ? 'Spine1' : 'Spine', q = donde('Neck');
    cose([[caja(0.045, 0.045, 0.03), AZ, [0, -0.035, 0.085]], [caja(0.05, 0.17, 0.014), AZ, [0, -0.135, 0.118], [-0.2, 0, 0]], [caja(0.062, 0.16, 0.014), AZ, [0, -0.29, 0.138], [-0.02, 0, 0]],
      [caja(0.06, 0.05, 0.02), 0xf4f5f6, [0.05, -0.03, 0.075], [0, 0.4, -0.5]], [caja(0.06, 0.05, 0.02), 0xf4f5f6, [-0.05, -0.03, 0.075], [0, -0.4, 0.5]]], q, T2);
    for (const s of [-1, 1]) {
      const p = donde(s > 0 ? 'LeftArm' : 'RightArm').add(V3(-s * 0.035, 0.062, 0));
      cose([[caja(0.12, 0.014, 0.055), NE, [0, 0, 0], [0, 0, s * -0.22]], ...[0.025, 0.045].map(x => [caja(0.01, 0.017, 0.057), OR, [s * x, s * -0.0 - x * 0.22, 0], [0, 0, s * -0.22]])], p, T2);
    }
    return h;
  }
  // dónde está en el segundo u: cae en P viniendo por el rumbo a
  function sitio(u, P, a, p = P0) {
    const f = Math.max(0, Math.min(1, (u - FALLO) / (CAE - FALLO))), d = (u - CAE) * V;
    return p.set(P[0] + Math.cos(a) * d, ALTO * (1 - f ** 1.7), P[1] + Math.sin(a) * d);
  }
  function pon(u, P, a, dt, t) {
    if (!g) haz();
    g.visible = true;
    const ruido = (f, k, s) => { if (u - s < 0.5 && dicho < k) f(); dicho = Math.max(dicho, k); };
    if (u < CAE) {
      const f = Math.max(0, (u - FALLO) / (CAE - FALLO));
      sitio(u, P, a, g.position);
      E.set(f > 0 ? 0.22 * Math.sin(u * 2.1) * f + 0.25 * f : 0.03 * Math.sin(u), -a, f > 0 ? -0.52 * f ** 0.8 : 0.02);
      g.quaternion.setFromEuler(E);
      helice.rotation.x += dt * (f > 0 ? 34 * Math.max(0, 1 - f * 2.6) : 34);
      if (f > 0) {
        ruido(() => { sfxBurst(0.6, 1500, 90, 0.4); sfxThump(90, 0.5, 0.5); }, 1, FALLO);
        for (humo += dt; humo > 0.03; humo -= 0.03) nube(F.set(3, 0.3, 0).applyQuaternion(g.quaternion).add(g.position), u - FALLO < 0.4);
      }
    } else {   // en el agua: resbala, se frena y se queda con el morro hundido
      const q = u - CAE, r = 9 * (1 - Math.exp(-q * 1.3)), k = Math.min(1, q / 2.6), x = P[0] + Math.cos(a) * r, z = P[1] + Math.sin(a) * r;
      g.position.set(x, surfaceH(x, z, t) * k + lerp(0, -0.35, k) + 0.08 * Math.sin(t * 1.1), z);
      E.set(0.25 * (1 - k) + 0.13 * k + 0.03 * Math.sin(t * 0.8), -a, -0.52 * (1 - k) - 0.42 * k + 0.03 * Math.sin(t * 0.9));
      g.quaternion.setFromEuler(E);
      ruido(() => {
        sfxSplash(1.4); sfxThump(48, 0.6, 0.7);
        for (let i = 0; i < 190; i++) {
          const b = Math.random() * TAU, v = 2 + Math.random() * 9;
          emit(P[0] + Math.cos(b) * 2, 0.3, P[1] + Math.sin(b) * 2, Math.cos(b) * v + Math.cos(a) * 5, 3 + Math.random() * 11, Math.sin(b) * v + Math.sin(a) * 5, 0.9, 1.7);
        }
      }, 2, CAE);
    }
    for (const n of nubes) {
      if (!n.visible) continue;
      n.userData.v += dt / 2.4;
      const v = n.userData.v;
      n.position.y += dt * 1.6; n.scale.setScalar(1.2 + 4.5 * v); n.material.opacity = 0.62 * (1 - v);
      if (v >= 1) n.visible = false;
    }
  }
  // el humo negro del motor: unas cuantas manchas que se reutilizan
  const nubes = [];
  let nn = 0;
  function nube(p, fuego) {
    if (nubes.length < 70) {
      const tx = nube.t ||= canvasTex(64, 64, (c, w) => {
        const h = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
        h.addColorStop(0, 'rgba(255,255,255,.95)'); h.addColorStop(0.5, 'rgba(255,255,255,.45)'); h.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = h; c.fillRect(0, 0, w, w);
      });
      const s = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthWrite: false }));
      scene.add(s); nubes.push(s);
    }
    const s = nubes[nn++ % nubes.length];
    s.material.color.set(fuego ? 0xff8a2a : 0x25282c);
    s.position.copy(p).add(F.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)); s.userData.v = 0; s.visible = true;
  }
  // la cámara de la escena: a su lado, desde atrás y, para la caída, quieta junto al agua
  function camara(u, P, a) {
    const c = Math.cos(a), s = Math.sin(a), p = sitio(Math.min(u, CAE), P, a), C = camera.position;
    if (u < FALLO + 1.2) {
      const k = u / (FALLO + 1.2);
      C.set(p.x + c * lerp(15, 2, k) - s * 15, p.y + lerp(-2, 3.5, k), p.z + s * lerp(15, 2, k) + c * 15);
    } else if (u < CAE - 2.2) C.set(p.x - c * 19 + s * 6, p.y + 7, p.z - s * 19 - c * 6);
    else { const k = clamp((u - CAE) / (DURA - CAE), 0, 1); C.set(P[0] + c * 16 - s * lerp(27, 17, k), lerp(4.5, 3.4, k), P[1] + s * 16 + c * lerp(27, 17, k)); }
    if (u < CAE) camera.lookAt(p.x, p.y, p.z); else camera.lookAt(P[0] + c * 4, 0.8, P[1] + s * 4);
  }
  function quita() { if (g) g.visible = false; for (const n of nubes) n.visible = false; dicho = 0; }
  return { FALLO, CAE, DURA, PILOTO: 99, piloto, pon, camara, sitio, quita, get g() { return g; } };
})();
