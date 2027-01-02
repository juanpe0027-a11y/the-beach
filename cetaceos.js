'use strict';
// =====================================================================================
//  DELFINES Y RORCUAL COMÚN en la superficie: los que se ven navegando, en moto de agua, con la cometa o desde el aire.
//  · Por todo el mar, nunca en la orilla: van en fila por unas rutas a lo largo de la costa, cada una más lejos (RUTAS), así que por cualquier
//    sitio acaba pasando una manada de delfines saltando, o un rorcual: sale a respirar cuatro veces, con su soplo, arquea el lomo y se va al
//    fondo un rato. No salen en el mapa: te los encuentras. Solo se dibujan los que caen más cerca.
//    También pasan por debajo, cerca de quien bucea a pulmón (apnea.js).
//  · Muy de vez en cuando (visita), tres delfines se arriman a una moto de agua o a un barco que va en marcha y saltan a su lado un minuto.
//  Todo sale de la hora, así que en la sala todos ven los mismos y en el mismo sitio, sin mandar nada. Los de bucear están en fondo.js.
// =====================================================================================
const CETA = (() => {
  const NM = IS_MOBILE, uT = { value: 0 }, S = { mar: [], V: null, dicho: -999 };
  // la piel mojada, y el coleteo: el cuerpo sube y baja cada vez más hacia la cola
  function piel(vel, amp) {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.26, metalness: 0.05, side: T.DoubleSide });
    m.onBeforeCompile = s => {
      s.uniforms.uT = uT;
      s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { float k = smoothstep(0.9, -1.25, position.z); transformed.y += k * k * ${amp.toFixed(3)}
          * sin(uT * ${vel.toFixed(2)} + position.z * 1.5 + modelMatrix[1].w); }`);
    };
    m.customProgramCacheKey = () => 'ceta' + vel;
    return m;
  }
  const mD = piel(9, 0.2), mR = piel(1.1, 0.09), malla = (g, m, e) => { const o = new T.Mesh(g, m); o.scale.setScalar(e); o.visible = false;
    scene.add(o); return o; };
  let D = null, J = null, W = null;
  function haz() {
    const g = CETAMOD.delfin();
    D = [1.55, 1.7, 1.45, 1.62, 1.05, 1.5].map(e => malla(g, mD, e));
    J = [1.05, 1, 0.94].map(e => malla(g, mD, e));
    W = malla(CETAMOD.rorcual(), mR, 8);
  }
  const lejos = (x, z) => Math.hypot(x - camera.position.x, z - camera.position.z);
  function salpica(x, z, h, v, n, f = 1) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, r = Math.random() * 1.6 * f; emit(x + Math.cos(a) * 0.4, 0.15, z + Math.sin(a) * 0.4,
      Math.cos(a) * r + Math.cos(h) * v * 0.4, (1.4 + Math.random() * 2.4) * f, Math.sin(a) * r + Math.sin(h) * v * 0.4, 0.28 * f, 0.7); }
  }
  const pon = (o, x, y, z, h, p, r = 0) => { o.position.set(x, y, z); o.rotation.set(-p, Math.PI / 2 - h, r, 'YXZ'); };

  // un delfín que avanza a v: cada T0 segundos sale a respirar y asoma el lomo, y si ese turno toca (salta), da un salto: dura DS y sube A.
  // Devuelve [altura, cabeceo, en el aire]
  function porpoise(t, T0, v, A, salta) {
    const u = ((t % T0) + T0) % T0, DS = salta ? 1.35 : 0;
    if (u < DS) { const k = u / DS, y = -0.75 + (A + 0.75) * 4 * k * (1 - k), vy = (A + 0.75) * 4 * (1 - 2 * k) / DS; return [y, Math.atan2(vy,
      Math.max(v, 5)), y > 0.1]; }
    const w = (u - DS) / (T0 - DS), b = Math.sin(w * Math.PI * 2 - 0.6), y = -0.95 + 0.85 * Math.max(0, b);
    return [y, 0.32 * Math.cos(w * Math.PI * 2 - 0.6) * smooth(0, 0.2, w) * smooth(1, 0.8, w), false];
  }
  function agua(o, aire, x, z, h, v) {   // al salir y al entrar, salpica
    if (o.aire !== undefined && o.aire !== aire && lejos(x, z) < 300) { salpica(x, z, h, v, NM ? 9 : 16, 1.3); if (lejos(x, z) < 45) sfxBurst(0.22, 1500,
      500, 0.07); }
    o.aire = aire;
  }

  // no se pasan el rato saltando: la manada juega unos segundos y luego nada tranquila casi un minuto. Se mira cuando empieza el turno, para no cortar
  // un salto por la mitad. t, la hora; o, lo que va adelantado ese delfín
  const JUEGA = 8, CALMA = 55, mod = (a, n) => ((a % n) + n) % n, turno = (t, o, T0) => Math.floor((t + o) / T0) * T0 - o;
  const juega = (t, o, T0, k) => mod(turno(t, o, T0) + k * 23, CALMA) < JUEGA;
  const SITIO = [[0, 0], [-2.6, 3.4], [-3.4, -3.1], [-6.4, 0.8], [-6.9, 2], [-9.5, -3.6]];
  function manada(t, D, [x, z, h, , k], m) {
    const ve = lejos(x, z) < m && camera.position.y > -0.5;
    D.forEach((o, i) => {
      o.visible = ve;
      if (!ve) return;
      const [a, b] = SITIO[i], w = 1.2 * Math.sin(t * 0.21 + i * 2), X = x + Math.cos(h) * (a + w) - Math.sin(h) * (b + w),
        Z = z + Math.sin(h) * (a + w) + Math.cos(h) * (b + w);
      const o2 = i === 4 ? -0.35 : i * 2.37, T0 = i === 4 ? 5.4 : 3.9 + i * 0.5;
      const [y, p, aire] = porpoise(t + o2, T0, 5, i % 3 === 0 ? 2.9 : 2, juega(t, o2, T0, k));
      pon(o, X, y + surfaceH(X, Z, GAME.t), Z, h, p, 0.15 * Math.sin(t * 0.7 + i)); agua(o, aire, X, Z, h, 5);
    });
  }

  // ---- el rorcual: 96 s de ciclo. Cuatro respiraciones cada 11 s, la última con el lomo bien arqueado y la cola; y abajo
  const CW = 96;
  function ballena(t, W, [x, z, h, v], m) {
    const u = t % CW, d = lejos(x, z), n = Math.floor(u / 11), w = (u % 11) / 11, ult = n === 3;
    W.visible = d < m && camera.position.y > -0.5 && u < 50;
    if (!W.visible) return;
    let y = -5.5, p = 0;
    if (n < 4) { const k = Math.sin(Math.PI * clamp(w / 0.72, 0, 1)); y = lerp(-4.6, ult ? 0.05 : -0.22, Math.pow(k, 0.8));
      p = (ult ? 0.36 : 0.15) * Math.cos(Math.PI * clamp(w / 0.72, 0, 1)); }
    if (ult && w > 0.36) y -= 3 * smooth(0.45, 0.72, w);
    pon(W, x, y + surfaceH(x, z, GAME.t), z, h, p);
    const bx = x + Math.cos(h) * 6.4, bz = z + Math.sin(h) * 6.4;
    if (n < 4 && w > 0.17 && w < 0.29 && d < 700) {   // el soplo: una columna alta que se la lleva el viento
      const m = NM ? 3 : 6;
      for (let i = 0; i < m; i++) emit(bx + (Math.random() - 0.5) * 0.4, 1.1, bz + (Math.random() - 0.5) * 0.4,
        (Math.random() - 0.5) * 1.5 + WIND.D.x * 1.2, 8 + Math.random() * 3.4, (Math.random() - 0.5) * 1.5 + WIND.D.z * 1.2, 1.1, 1.5);
      if (W.so !== n) { W.so = n; if (d < 260) sfxBurst(0.9, 900, 260, 0.22 * (1 - d / 300)); }
    } else if (w > 0.4) W.so = -1;
    if (y > -1.2 && d < 220 && Math.random() < 0.4) salpica(x + Math.cos(h) * (Math.random() * 12 - 5), z + Math.sin(h) * (Math.random() * 12 - 5), h,
      v, 2, 0.8);
  }

  // ---- las rutas de mar adentro: [z, desde qué x, hasta qué x, metros entre manada y manada, metros entre rorcuales (0, no hay), hacia dónde].
  // Van en fila, una detrás de otra y sin parar, así que por cualquier sitio de la ruta pasa una manada cada par de minutos
  const RUTAS = [[-470, 0, 1750, 580, 0, 1], [-500, -2300, -900, 460, 0, -1], [-800, -2300, 1750, 675, 1350, -1], [-1500, -2300, 2500, 685, 1200, 1], [-2250, -2300, 2500, 685, 1200, -1]];
  function ruta([z, a, b, cada, _, s], v, i, t) {   // dónde va la número i: x, z, y si está cerca de una punta (ahí se hunde)
    const L = b - a, q = (((i * cada + v * t) % L) + L) % L, x = s > 0 ? a + q : b - q;
    return [x, z + 55 * Math.sin(x / 210 + z) + 12 * Math.sin(t * 0.05 + i), Math.min(q, L - q)];
  }
  function cercana(t, c, v) {   // la que cae más cerca: c, 3 las manadas o 4 los rorcuales
    let M = null, m = 1e9;
    for (const r of RUTAS) {
      if (!r[c]) continue;
      const q = [...r];
      q[3] = r[c];
      for (let i = 0; i < Math.floor((r[2] - r[1]) / r[c]); i++) {
        const p = ruta(q, v, i, t), d = lejos(p[0], p[1]);
        if (d < m && p[2] > 25) {
          m = d;
          M = [q, i, p];
        }
      }
    }
    if (!M) return null;
    const [q, i, p] = M, b = ruta(q, v, i, t + 0.5);
    return [p[0], p[1], Math.atan2(b[1] - p[1], b[0] - p[0]), v, i];
  }
  function altamar(t) {
    const a = cercana(t, 3, 4.6), b = cercana(t, 4, 3.4), M = NM ? 420 : 520;   // desde donde se ven
    S.mar = [a, b];
    if (a) manada(t, D, a, M);
    if (b) ballena(t + b[4] * 31, W, b, M * 1.4);
  }

  // ---- la visita: cada barco tiene su rato, cada cinco minutos; solo si va en marcha y por lo hondo
  const PER = 300, DUR = 58, azar = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h / 9973; };
  const mios = c => CAR === c && WK.ph === 'drive';
  function barcos() {
    const L = [];
    CARS.forEach((c, i) => { if (c.K.ski && !c.onT && (c.who || mios(c))) L.push({ id: 'm' + i, x: c.x, z: c.z, h: c.h, v: Math.abs(c.v),
      yo: mios(c) || WK.ph === 'pass' && CAR === c, w: 1.3, l: 1.6 }); });
    if (window.__KET) L.push({ id: 'velero', ...barco(KET.S), yo: !!KET.on.v, w: 3, l: 6 });
    if (window.__PES) L.push({ id: 'pesca', ...barco(PES.S), yo: !!PES.on.v, w: 2.4, l: 4 });
    if (window.__TW) L.push({ id: 'wake', ...barco(__TW.TRK), h: Math.PI / 2 - __TW.TRK.h, yo: WK.ph === 'boat', w: 1.8, l: 3 });
    return L;
  }
  const barco = s => ({ x: s.x, z: s.z, h: s.h, v: Math.abs(s.v || 0) });
  const toca = (id, t) => { const k = Math.floor(t / PER), u = t - k * PER - 30 - azar(id + k) * (PER - DUR - 40); return u > 0 && u < DUR ? u : 0; };
  const hondo = b => groundH(b.x, b.z) < -2.4 && b.z < shoreZ(clamp(b.x, -2500, 1650)) - 55 && groundC(b.x, b.z) === G_.SEA;
  function visita(t, dt) {
    let V = null, d0 = 260;
    const caza = window.__CAC && CACOS.on;   // en mitad de una persecución no se arriman: tapan y despistan
    if (!caza) for (const b of barcos()) { if (b.v < 3.2 || !hondo(b) || !(toca(b.id, t) || S.fuerza)) continue; const d = lejos(b.x, b.z) - (b.yo ? 200 : 0);
      if (d < d0) { d0 = d; V = b; } }
    if (V) { if (!S.V || S.V.id !== V.id) { S.V = { id: V.id, q: 0, h: V.h, s: 0 }; } Object.assign(S.V, { b: V, va: true }); } else if (S.V) S.V.va = false;
    const A = S.V;
    if (!A) return;
    A.q = clamp(A.q + dt * (A.va ? 0.3 : -0.4), 0, 1);
    if (!A.va && A.b) { A.b.x += Math.cos(A.b.h) * A.b.v * dt; A.b.z += Math.sin(A.b.h) * A.b.v * dt; }
    if (A.q <= 0 && !A.va || lejos(A.b.x, A.b.z) > 420) { S.V = null; for (const o of J) o.visible = false; return; }
    const b = A.b, v = Math.max(b.v, 5);
    A.h += angDiff(A.h, b.h) * clamp(dt * 2.2, 0, 1);
    J.forEach((o, i) => {
      const s = [1, -1, 1][i], k = ease(A.q), cr = i === 2 ? Math.cos(t * 0.35) : 1;   // el tercero cruza por delante, de un lado a otro
      const l = s * cr * (b.w + 1.7 + 0.8 * Math.sin(t * 0.6 + i * 2)) + s * (1 - k) * 9, a = b.l + [2.6, 1.2,
        6.5][i] + 1.4 * Math.sin(t * 0.43 + i) - (1 - k) * 14;
      const x = b.x + Math.cos(A.h) * a - Math.sin(A.h) * l, z = b.z + Math.sin(A.h) * a + Math.cos(A.h) * l;
      const [y, p, aire] = porpoise(t + i * 1.55, 2.9 + i * 0.35, v, 1.5 + 0.35 * i,
        mod(Math.floor((t + i * 1.55) / (2.9 + i * 0.35)) + i * 2, 6) === 0);   // van a tu lado, y cada uno salta una vez de cada seis
      o.visible = groundH(x, z) < -1.5;
      pon(o, x, y - (1 - k) * 1.5 + surfaceH(x, z, GAME.t), z, A.h + 0.12 * Math.sin(t * 0.6 + i * 2), p, 0.2 * s * Math.sin(t * 0.9 + i)); agua(o,
        aire && k > 0.5, x, z, A.h, v);
    });
    if (b.yo && A.va && A.q > 0.7 && GAME.running && GAME.t - S.dicho > 120 && !A.di) { A.di = 1; S.dicho = GAME.t; R.score += 200;
      say('¡DELFINES!<small>han venido a jugar contigo · +200</small>', 'clean', 3); }
  }
  function tick(dt) {
    if (!D) haz();
    const t = Date.now() / 1000 % 1e6;
    uT.value = t % 3600;
    altamar(t);
    visita(t, dt);
  }
  return Object.assign(S, { tick, toca, barcos, RUTAS, ruta, CW, mallas: () => ({ D, J, W }) });
})();
window.__CET = CETA;
