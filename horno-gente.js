'use strict';
// =====================================================================================
//  LA GENTE DEL ALTO HORNO: los hombres que trabajan en la fábrica de 1965 (horno-modelo.js y horno.js). Cada uno tiene su oficio y su herramienta:
//  el fundidor prueba el hierro con la vara, otros palean, barren, golpean la vía con la maza, llevan la carretilla, abren la válvula del aire,
//  hacen señas al tren o van y vienen por las plataformas de arriba. Llevan pantalón largo, botas, y gorra o casco. Las caras son inventadas.
//  Se crean de uno en uno, para que no haya un parón al entrar.
// =====================================================================================
const HORNOG = (() => {
  const O = HORNOM.O, PI = Math.PI, AZ = [0.05, 0.085, 0.17], GR = [0.13, 0.125, 0.115], CA = [0.17, 0.13, 0.09], BL = [0.52, 0.5, 0.45], OS = [0.035, 0.04, 0.055], LO = [0.36, 0.34, 0.3];
  // of: el oficio · p: su sitio [x, z] (metros desde el horno) · h: hacia dónde mira · q: el otro sitio, si va y viene · y: a qué altura (en las plataformas)
  const L = [
    { of: 'vara', p: [-3.7, 11.8], h: 0.08, cara: 'kai', top: LO, bot: LO, casco: 0xcfc9ba, abrigo: 1 },
    { of: 'pala', p: [-8.2, 12.6], h: -0.5, cara: 'pol2', top: BL, bot: OS, gorra: 0x23262e },
    { of: 'manda', p: [-41.2, 13.6], h: PI, cara: 'nico', top: AZ, bot: AZ, gorra: 0x1c2436 },
    { of: 'valvula', p: [24.9, -7.2], h: PI, cara: 'leo', top: GR, bot: OS, gorra: 0x34302b },
    { of: 'carro', p: [-12, 19.2], q: [10, 20.4], cara: 'pol3', top: AZ, bot: AZ, gorra: 0x2a2f3c },
    { of: 'maza', p: [14.2, 20.2], h: 0.3, cara: 'pol4', top: BL, bot: OS, gorra: 0x3a2c22 },
    { of: 'anda', p: [-6, 12.2], y: 12.1, r: 7.1, cara: 'pol1', top: AZ, bot: AZ, casco: 0xd8d3c4 },
    { of: 'pala', p: [-39.8, 17.6], h: PI + 0.2, cara: 'soc', top: CA, bot: OS, casco: 0xd8d3c4 },
    { of: 'charla', p: [-18.6, 30.6], h: 0.5, cara: 'nico', top: GR, bot: GR, gorra: 0x24211e },
    { of: 'charla', p: [-17.3, 31.4], h: 0.5 - PI, cara: 'pol3', top: AZ, bot: OS, casco: 0xe8e4d8 },
    { of: 'barre', p: [7.4, 16.8], h: -1.9, cara: 'leo', top: AZ, bot: AZ, gorra: 0x2a2f3c },
    { of: 'anda', p: [0, 0], y: 18.9, r: 6.3, cara: 'soc', top: GR, bot: OS, casco: 0xd8d3c4 },
    { of: 'fogon', p: [31.2, 18], h: 0, cara: 'pol2', top: BL, bot: OS, gorra: 0xcfc9ba, mandil: 1 },
    { of: 'carro', p: [22.6, 29], q: [48, 31], cara: 'pol1', top: CA, bot: OS, gorra: 0x34302b },
  ];
  // los de fuera, junto a la puerta del muelle (muelle-tren.js): p, metros desde la puerta, a lo ancho y hacia delante
  const FUERA = [
    { of: 'manda', p: [4.4, 9], h: 0.4, cara: 'pol3', top: AZ, bot: AZ, gorra: 0x1c2436 },
    { of: 'pala', p: [-5.6, 6.4], h: 2.3, cara: 'soc', top: CA, bot: OS, casco: 0xd8d3c4 },
    { of: 'barre', p: [6.6, 5], h: 2.2, cara: 'kai', top: GR, bot: OS, gorra: 0x34302b },
    { of: 'charla', p: [-9.4, 11.6], h: 0.2, cara: 'pol1', top: BL, bot: OS, gorra: 0x3a2c22 },
    { of: 'charla', p: [-8.2, 11.9], h: 0.2 + PI, cara: 'leo', top: AZ, bot: OS, casco: 0xe8e4d8 },
  ].slice(0, FLOJO ? 2 : IS_MOBILE ? 3 : 5), FIGF = [];
  const cuantos = FLOJO ? 6 : IS_MOBILE ? 10 : L.length, FIG = [], Va = V3(), Vb = V3();
  let H = null, i = 0, esp = 0;

  // =====================================================================================
  //  LA ROPA: pantalón, botas y mangas se pintan sobre el cuerpo; el casco, el abrigo y el mandil son piezas
  // =====================================================================================
  function viste(f) {
    const { h } = f, w = f.w;
    h.sc.traverse(o => {
      if (!o.isMesh || o.name !== 'Human') return;
      const m = o.material = o.material.clone(), v = a => ({ value: V3(...a) }), u = { uPan: v(w.bot), uMan: v(w.top) };
      m.onBeforeCompile = s => {
        Object.assign(s.uniforms, u);
        s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vOb; void main() { vOb = position;').replace('#include <begin_vertex>', `#include <begin_vertex>
          if (position.y < -0.1 && abs(position.x) < 0.3) transformed += objectNormal * (position.y < -0.72 ? 0.014 : 0.024);
          if (abs(position.x) >= 0.3 && abs(position.x) < 0.66) transformed += objectNormal * 0.014;`);
        s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vOb; uniform vec3 uPan, uMan; void main() {').replace('#include <color_fragment>', `#include <color_fragment>
          if (vOb.y < -0.08 && abs(vOb.x) < 0.3) diffuseColor.rgb = vOb.y < -0.8 ? vec3(0.022, 0.016, 0.012) : uPan * (0.86 + 0.14 * sin(vOb.y * 31.0 + vOb.x * 17.0));
          else if (abs(vOb.x) >= 0.3 && abs(vOb.x) < 0.64) diffuseColor.rgb = uMan * (0.88 + 0.12 * sin(vOb.x * 43.0 + vOb.y * 20.0));`);
      };
      m.customProgramCacheKey = () => 'horno-obrero';
    });
    const VC = MAT(0xffffff, 0.8, 0.05, { vertexColors: true }), VD = MAT(0xffffff, 0.75, 0.1, { vertexColors: true, side: T.DoubleSide });
    h.root.updateMatrixWorld(true);
    const donde = n => h.root.worldToLocal(h.b[n].getWorldPosition(V3()));
    const cose = (P, p, n, mat = VC) => {
      const m = new T.Mesh(mergeParts(P), mat);
      m.castShadow = true;
      m.position.copy(p);
      h.root.add(m);
      h.root.updateMatrixWorld(true);
      h.b[n].attach(m);
    };
    if (w.casco) cose([[new T.SphereGeometry(0.128, 18, 9, 0, TAU, 0, PI * 0.52), w.casco, [0, 0, 0], [0, 0, 0], [0.98, 1, 1.14]], [new T.CylinderGeometry(0.15, 0.158, 0.012, 20), w.casco, [0, -0.004, 0.012], [0.04, 0, 0], [1, 1, 1.16]],
      [new T.TorusGeometry(0.128, 0.009, 5, 18, PI), w.casco, [0, 0, 0], [0, PI / 2, 0], [1.14, 1, 1]]], donde('Head').add(V3(0, 0.098, 0.014)), 'Head');
    if (w.abrigo) {   // el abrigo de lona del fundidor, hasta medio muslo (más largo, la pierna lo atraviesa al andar), y sus gafas
      cose([[new T.CylinderGeometry(0.18, 0.3, 0.37, 18, 1, true), 0xb9b2a2, [0, -0.175, 0.02], [0, 0, 0], [1, 1, 1.2]], [new T.CylinderGeometry(0.19, 0.19, 0.05, 18, 1, true), 0x4a3a2c, [0, 0.02, 0], [0, 0, 0], [1, 1, 0.8]]], donde('Hips').add(V3(0, 0.04, 0.005)), 'Hips', VD);
      const y = GRD_FIT.ey;
      cose([-0.034, 0.034].map(x => [new T.CylinderGeometry(0.03, 0.03, 0.025, 14), 0x15161a, [x, 0, 0], [PI / 2, 0, 0]]).concat([[new T.BoxGeometry(0.17, 0.018, 0.012), 0x2c2722, [0, 0, -0.012]]]), donde('Head').add(V3(0, y, 0.112)), 'Head');
    }
    if (w.mandil) cose([[new T.BoxGeometry(0.34, 0.66, 0.02), 0x7a5a3a, [0, -0.2, 0], [0.05, 0, 0]], [new T.BoxGeometry(0.24, 0.28, 0.02), 0x7a5a3a, [0, 0.24, 0.02]]], donde('Hips').add(V3(0, 0.06, 0.15)), 'Hips');
  }

  // =====================================================================================
  //  LAS HERRAMIENTAS. Van a lo largo de Y, de la mano de atrás (0) hacia la de delante
  // =====================================================================================
  const cil = (r, l, c, y) => [new T.CylinderGeometry(r, r, l, 7), c, [0, y, 0]], MAD = 0x9a7446, HIE = 0x6b6864;
  const HERR = {
    vara: () => [cil(0.016, 3.6, 0x57514b, 1.5)],
    fogon: () => [cil(0.016, 3, 0x57514b, 1.2)],
    pala: () => [cil(0.017, 1.35, MAD, 0.5), [new T.BoxGeometry(0.24, 0.32, 0.03), HIE, [0, 1.3, 0]], [new T.CylinderGeometry(0.02, 0.02, 0.14, 6), MAD, [0, -0.17, 0], [0, 0, PI / 2]]],
    barre: () => [cil(0.014, 1.5, MAD, 0.5), [new T.BoxGeometry(0.46, 0.14, 0.08), 0x6b4a2a, [0, 1.3, 0]]],
    maza: () => [cil(0.018, 0.95, MAD, 0.4), [new T.BoxGeometry(0.24, 0.11, 0.11), HIE, [0, 0.87, 0]]],
    carro: () => [[new T.BoxGeometry(0.62, 0.3, 0.8), 0x5f6b66, [0, 0.62, 1.05], [0.12, 0, 0]], [new T.SphereGeometry(0.4, 10, 5, 0, TAU, 0, PI / 2), 0x3a3634, [0, 0.74, 1.05], [0, 0, 0], [0.7, 0.5, 0.9]],
      ...[-0.27, 0.27].flatMap(x => [[new T.CylinderGeometry(0.02, 0.02, 1.7, 6), MAD, [x, 0.62, 0.95], [PI / 2 + 0.16, 0, 0]], [new T.CylinderGeometry(0.02, 0.02, 0.45, 6), HIE, [x, 0.26, 0.72]]]),
      [new T.TorusGeometry(0.2, 0.03, 6, 16), 0x2a2725, [0, 0.23, 1.72], [0, PI / 2, 0]], [new T.CylinderGeometry(0.03, 0.03, 0.3, 6), HIE, [0, 0.23, 1.72], [0, 0, PI / 2]]],
  };
  const manos = (ax, ay, az, bx, by, bz, g = 1) => {
    J.aF.set(ax, ay, az);
    J.aB.set(bx, by, bz);
    psElb(J.eF, J.sF, J.aF, 1, 0.12);
    psElb(J.eB, J.sB, J.aB, -1, 0.12);
    J.gF = J.gB = g;
  };
  const empuna = f => {   // la herramienta, de una mano a la otra
    f.ap.position.copy(J.aB);
    f.ap.quaternion.setFromUnitVectors(UP, Va.subVectors(J.aF, J.aB).normalize());
  };
  function pose(f, h, t) {
    if (f.cede) return;   // le ha dejado el puesto a un jugador (horno-oficio.js)
    if (f.turno && !f.hace) return;   // va a hacer un paso de la colada, sin su herramienta: anda como cualquiera
    if (f.vuelve) {   // y vuelve a su sitio con ella en las manos, sin trabajar por el camino
      if (!f.ap) return;
      const largo = f.w.of === 'vara' || f.w.of === 'fogon';
      if (largo) manos(0.12, 0.95, 0.34, -0.16, 1.06, 0.06);
      else manos(0.16, 1.14, 0.3, -0.12, 0.8, 0.22);
      empuna(f);
      return;
    }
    const s = Math.sin(t * 2.1 + f.n * 2), of = f.hace || f.w.of;
    if (of === 'vara' || of === 'fogon') {   // la mete, espera y la saca
      const k = smooth(-0.3, 0.5, Math.sin(t * 0.8 + f.n));
      manos(0.1, 0.92 + 0.04 * k, 0.3 + 0.16 * k, -0.16, 1.06, -0.02 + 0.18 * k);
      empuna(f);
    } else if (of === 'pala') {   // coge abajo y echa a un lado
      const u = (t * 0.42 + f.n * 0.3) % 1, a = smooth(0, 0.28, u) * (1 - smooth(0.45, 0.62, u)), b = smooth(0.4, 0.62, u) * (1 - smooth(0.8, 1, u));
      manos(0.1 + 0.3 * b, 0.78 - 0.24 * a + 0.36 * b, 0.46 + 0.12 * a, -0.14 + 0.05 * b, 1.02 - 0.1 * a + 0.08 * b, 0.16);
      f.cr = 0.1 + 0.26 * a;
      f.gi = 0.5 * b;
      empuna(f);
      if (u < f.u0) f.caido = 0;
      if (b > 0.9 && !f.caido) f.caido = 1;
      f.u0 = u;
    } else if (of === 'barre') {
      manos(0.1 + 0.16 * s, 0.86, 0.44, -0.08 + 0.05 * s, 1.14, 0.2);
      empuna(f);
    } else if (of === 'maza') {   // la levanta despacio y cae de golpe
      const u = (t * 0.5 + f.n) % 1, k = u < 0.6 ? smooth(0, 0.6, u) : 1 - smooth(0.6, 0.68, u);
      manos(0.09, lerp(0.7, 1.72, k), lerp(0.52, 0.1, k), -0.09, lerp(0.86, 1.6, k), lerp(0.3, 0.2, k));
      f.cr = 0.3 * (1 - k);
      f.ap.position.copy(J.aB);
      f.ap.quaternion.setFromUnitVectors(UP, Va.set(0.06, lerp(-0.62, 0.8, k), lerp(0.78, -0.55, k)).normalize());
      if (u < f.u0) f.dado = 0;
      if (u > 0.67 && !f.dado) {
        f.dado = 1;
        const d = Math.hypot(R.x - f.x, R.z - f.z);
        if (d < 34 && HORNO.dentro()) {
          sfxThump(1250, 0.12 * (1 - d / 34), 0.12);
          sfxThump(2100, 0.05 * (1 - d / 34), 0.2);
        }
        const x = f.x + Math.cos(f.a) * 1.1 - O[0], z = f.z + Math.sin(f.a) * 1.1 - O[2];
        for (let k_ = 0; k_ < 7; k_++) H.chispa.echa(x, 0.2, z, rnd(-1.6, 1.6), rnd(0.6, 2), rnd(-1.6, 1.6), 0.4, 0.03, 0, 9, 1, 0.8, 0.4, 1);
      }
      f.u0 = u;
    } else if (of === 'manda') {   // brazo arriba y abajo, para que el maquinista lo vea
      const k = Math.sin(t * 0.4) > -0.2 ? 1 : 0;
      f.br = lerp(f.br || 0, k, 0.06);
      J.aF.lerp(Va.set(0.36, 1.66 + 0.22 * s, 0.16), f.br);
      J.eF.lerp(Vb.set(0.42, 1.42 + 0.06 * s, 0.04), f.br);
      J.gF = 0.2;
    } else if (of === 'valvula') {   // gira el volante
      const a = t * 1.1;
      manos(0.13 * Math.cos(a), 1.12 + 0.13 * Math.sin(a), 0.42, -0.13 * Math.cos(a), 1.12 - 0.13 * Math.sin(a), 0.42);
    } else if (of === 'carro') manos(0.27, 0.72, 0.18, -0.27, 0.72, 0.18);
    else if (of === 'charla') {
      const k = smooth(0.2, 0.7, Math.sin(t * 0.7 + f.n * PI));
      J.aF.lerp(Va.set(0.2 + 0.05 * s, 1.14 + 0.05 * Math.sin(t * 5), 0.32), k);
      psElb(J.eF, J.sF, J.aF, 1, 0.12);
      J.hd.z += 0.012 * Math.sin(t * 3) * k;
    }
  }

  // =====================================================================================
  //  NACEN Y TRABAJAN
  // =====================================================================================
  function herramienta(of) {
    if (!HERR[of]) return null;
    const m = new T.Mesh(mergeParts(HERR[of]()), MAT(0xffffff, 0.7, 0.25, { vertexColors: true }));
    m.castShadow = true;
    if (of === 'vara' || of === 'fogon') {   // la punta, al rojo
      const p = new T.Mesh(new T.SphereGeometry(0.035, 8, 6), new T.MeshBasicMaterial({ color: 0xff9a3a, toneMapped: false }));
      p.scale.y = 5;
      p.position.y = of === 'vara' ? 3.2 : 2.6;
      m.add(p);
    }
    return m;
  }
  function nace(w, n, fuera) {   // fuera: los del muelle, [x, z] en el mapa y a dónde se cuelgan
    const f = psBuild({ k: 'bot', x: fuera ? fuera[0] : O[0] + w.p[0], z: fuera ? fuera[1] : O[2] + w.p[1], h: w.h || 0, top: w.top, bot: w.bot, face: w.cara, src: n % 2 ? 'leo' : 'kai', gorra: w.gorra, hair: w.casco ? [0.03, 0.02, 0.014] : undefined, sz: [0.98 + 0.03 * (n % 4), 0.97 + 0.02 * (n * 3 % 4)], pose });
    if (!f) return;
    Object.assign(f, { w, n, a: w.h || 0, sp: 0, u0: 0, gi: 0, va: 1 });
    viste(f);
    f.ap = herramienta(w.of);
    if (f.ap) f.body.add(f.ap);
    (fuera ? fuera[2] : H.sc).add(f.inn);
    (fuera ? FIGF : FIG).push(f);
  }
  const ve = (f, x, z, v, dt) => {   // anda hacia un punto; true: ha llegado
    const dx = x - f.x, dz = z - f.z, d = Math.hypot(dx, dz);
    f.sp = lerp(f.sp, d > 0.3 ? v : 0, clamp(dt * 5, 0, 1));
    if (d < 0.3) return true;
    psTurn(f, Math.atan2(dz, dx), dt, 2.4);
    f.x += Math.cos(f.a) * f.sp * dt;
    f.z += Math.sin(f.a) * f.sp * dt;
    return false;
  };
  function tickF(dt, t, sitio) {   // los de fuera. sitio(p): del sistema de la puerta al mapa, [x, z, giro]
    if (!FIGF.length) {
      if (RIDERS.kai || RIDERS.leo) FUERA.forEach((w, n) => {
        const [x, z, r] = sitio(w.p);
        if (!w.puesto) w.h += r;
        w.puesto = 1;
        nace(w, n, [x, z, world]);
      });
      return;
    }
    for (const f of FIGF) {
      const d = Math.hypot(camera.position.x - f.x, camera.position.z - f.z);
      f.inn.visible = d < 120;
      if (!f.inn.visible) continue;
      f.sp = 0;
      psTurn(f, f.w.h + (f.gi || 0), dt, 2.2);
      if (f.w.of === 'pala') f.cr = clamp(f.cr, 0, 0.4);
      f.salto = (f.salto || 0) + 1;
      if (d > 38 && f.salto % 2) continue;
      psPose(f, d > 38 ? dt * 2 : dt, t);
      f.inn.position.y = groundH(f.x, f.z);
    }
  }
  function tick(H_, dt, t, colada) {
    H = H_;
    if (i < cuantos && (esp -= dt) < 0 && (RIDERS.kai || RIDERS.leo)) {
      esp = 0.12;
      nace(L[i], i);
      i++;
    }
    for (const f of FIG) {
      const w = f.w;
      let y = 0;
      f.vuelve = false;
      if (f.cede) {   // se aparta y mira cómo lo haces
        if (ve(f, O[0] + f.cede[0], O[2] + f.cede[1], 1.1, dt)) psTurn(f, Math.atan2(R.z - f.z, R.x - f.x), dt, 2.4);
        f.cr = 0;
      } else if (f.turno) {   // le toca un paso de la colada (horno-turno.js)
        if (ve(f, O[0] + f.turno[0], O[2] + f.turno[1], 1.5, dt)) psTurn(f, f.hace ? f.turno[2] : Math.atan2(R.z - f.z, R.x - f.x), dt, 2.6);
        f.cr = 0;
      } else if (w.p && !w.q && w.of !== 'anda' && Math.hypot(f.x - O[0] - w.p[0], f.z - O[2] - w.p[1]) > 0.31) {   // y vuelve
        ve(f, O[0] + w.p[0], O[2] + w.p[1], 1.1, dt);
        f.vuelve = true;
        f.cr = 0;
      }
      else if (w.of === 'carro') {
        const q = f.va > 0 ? w.q : w.p;
        // si estás en medio, espera a que te quites
        const bx = R.x - f.x, bz = R.z - f.z, tapa = Math.hypot(bx, bz) < 2.6 && bx * Math.cos(f.a) + bz * Math.sin(f.a) > 0;
        if (tapa) f.sp = lerp(f.sp, 0, clamp(dt * 8, 0, 1));
        else if (ve(f, O[0] + q[0], O[2] + q[1], 1.15, dt)) f.va = -f.va;
      } else if (w.of === 'anda') {   // da la vuelta a la plataforma, y a ratos se para a mirar
        const para = Math.sin(t * 0.21 + f.n * 2) > 0.45;
        f.sp = lerp(f.sp, para ? 0 : 0.9, clamp(dt * 3, 0, 1));
        f.an = (f.an ?? 1.2) + f.va * f.sp * dt / w.r;
        f.x = O[0] + Math.cos(f.an) * w.r;
        f.z = O[2] + Math.sin(f.an) * w.r;
        psTurn(f, para ? f.an : f.an + PI / 2, dt, 2);
        y = w.y;
      } else {
        f.sp = 0;
        psTurn(f, (w.h || 0) + (f.gi || 0), dt, 2.2);
        if (w.of === 'maza' || w.of === 'pala') f.cr = clamp(f.cr, 0, 0.4);
      }
      const d = Math.hypot(camera.position.x - f.x, camera.position.z - f.z);
      f.inn.visible = d < 95;
      if (!f.inn.visible) continue;
      f.salto = (f.salto || 0) + 1;
      if (d > 38 && f.salto % 2) continue;   // de lejos, a la mitad de fotogramas
      psPose(f, d > 38 ? dt * 2 : dt, t);
      f.inn.position.y = O[1] + y;
    }
  }
  return { tick, tickF, FIGF, FIG, L, pose, herramienta };
})();
