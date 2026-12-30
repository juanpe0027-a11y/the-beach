'use strict';
// =====================================================================================
//  DELFINES Y RORCUAL COMÚN en la superficie: los que se ven navegando, en moto de agua, con la cometa o desde el aire.
//  · Delante de cada playa, la de Canet y la del Puerto, va y viene una manada de delfines saltando, a unos 50 metros de la orilla: se ven desde la
//    arena. Un poco más afuera pasa un rorcual: sale a respirar cuatro veces, con su soplo, arquea el lomo y se va al fondo un rato.
//    De las dos manadas y los dos rorcuales solo se dibujan los que caen más cerca.
//  · Muy de vez en cuando (visita), tres delfines se arriman a una moto de agua o a un barco que va en marcha y saltan a su lado un minuto.
//  Todo sale de la hora, así que en la sala todos ven los mismos y en el mismo sitio, sin mandar nada. Los de bucear están en fondo.js.
// =====================================================================================
const CETA = (() => {
  const NM = IS_MOBILE, uT = { value: 0 }, S = { k: 0, V: null, dicho: -999, rorc: null, manada: null }, MIRA = NM ? 620 : 1000;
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

  // un delfín que avanza a v: cada T segundos salta (dura DS y sube A); entre salto y salto, asoma el lomo. Devuelve [altura, cabeceo, en el aire]
  function porpoise(t, T0, v, A) {
    const DS = 1.35, u = ((t % T0) + T0) % T0, ma = surfaceH;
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

  // ---- por dónde van: siguiendo la orilla de cada playa, de una punta a otra y vuelta. PLAYA: [el centro, hasta dónde llegan a cada lado]
  const PLAYA = [[-1270, 290], [930, 290]], ORI = [];
  function orilla(k, x) {   // la línea del agua, alisada, y por dentro de lo hondo. Se calcula una vez
    const [c, a] = PLAYA[k], x0 = c - a - 60, n = Math.ceil((2 * a + 120) / 20) + 1;
    if (!ORI[k]) {
      const f = Array.from({ length: n + 10 }, (_, i) => {
        const q = x0 + (i - 5) * 20;
        let z = shoreZ(q);
        while (z > -500 && groundH(q, z) > -1.7) z -= 4;
        return z;
      });
      ORI[k] = Array.from({ length: n }, (_, i) => f.slice(i, i + 11).reduce((s, z) => s + z, 0) / 11);
    }
    const u = clamp((x - x0) / 20, 0, n - 1.001), i = u | 0;
    return lerp(ORI[k][i], ORI[k][i + 1], u - i);
  }
  const RM = (t, k = 0) => { const x = PLAYA[k][0] + PLAYA[k][1] * Math.sin(t * 0.0155 + k * 2); return [x, orilla(k,
    x) - 10 - 6 * Math.sin(t * 0.041 + k)]; };
  const RW = (t, k = 0) => { const x = PLAYA[k][0] + PLAYA[k][1] * Math.sin(t * 0.0062 + 2 + k); return [x, orilla(k,
    x) - 52 - 8 * Math.sin(t * 0.013 + k)]; };
  const cual = () => (Math.abs(camera.position.x - PLAYA[0][0]) < Math.abs(camera.position.x - PLAYA[1][0]) ? 0 : 1);
  const rumbo = (f, t) => { const k = S.k, a = f(t, k), b = f(t + 0.5, k); return [a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]), Math.hypot(b[0] - a[0],
    b[1] - a[1]) * 2]; };
  const SITIO = [[0, 0], [-2.6, 3.4], [-3.4, -3.1], [-6.4, 0.8], [-6.9, 2], [-9.5, -3.6]];
  function manada(t) {
    const [x, z, h] = rumbo(RM, t), ve = lejos(x, z) < MIRA && camera.position.y > -0.5;
    S.manada = [x, z, h];
    D.forEach((o, i) => {
      o.visible = ve;
      if (!ve) return;
      const [a, b] = SITIO[i], w = 1.2 * Math.sin(t * 0.21 + i * 2), X = x + Math.cos(h) * (a + w) - Math.sin(h) * (b + w),
        Z = z + Math.sin(h) * (a + w) + Math.cos(h) * (b + w);
      const [y, p, aire] = porpoise(i === 4 ? t - 0.35 : t + i * 2.37, i === 4 ? 3.9 + 3 * 0.5 : 3.9 + i * 0.5, 5, i % 3 === 0 ? 2.9 : 2);
      pon(o, X, y + surfaceH(X, Z, GAME.t), Z, h, p, 0.15 * Math.sin(t * 0.7 + i)); agua(o, aire, X, Z, h, 5);
    });
  }

  // ---- el rorcual: 96 s de ciclo. Cuatro respiraciones cada 11 s, la última con el lomo bien arqueado y la cola; y abajo
  const CW = 96;
  function ballena(t) {
    const u = t % CW, [x, z, h, v] = rumbo(RW, t), d = lejos(x, z), n = Math.floor(u / 11), w = (u % 11) / 11, ult = n === 3;
    S.rorc = [x, z, h, n < 4];
    W.visible = d < MIRA * 1.6 && camera.position.y > -0.5 && u < 50;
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
    for (const b of barcos()) { if (b.v < 3.2 || !hondo(b) || !(toca(b.id, t) || S.fuerza)) continue; const d = lejos(b.x, b.z) - (b.yo ? 200 : 0);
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
      const [y, p, aire] = porpoise(t + i * 1.55, 2.9 + i * 0.35, v, 1.5 + 0.35 * i);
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
    S.k = cual();
    manada(t); ballena(t); visita(t, dt);
  }
  function dibuja(g, xy, m) {   // en el mapa grande
    const t = Date.now() / 1000 % 1e6;
    for (const [P, n, c] of [0, 1].flatMap(k => [[RM(t, k), 'Delfines', '#7fd4ff'], [RW(t, k), 'Rorcual común', '#5f7f95']])) {
      if (!P) continue;
      const [u, v] = xy(P[0], P[1]);
      g.fillStyle = c; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(u, v, 6, 0, TAU); g.fill(); g.stroke();
      if (m > 5) continue;
      g.font = '700 13px system-ui, Arial'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(8,20,30,.85)'; g.strokeText(n, u + 10, v + 4);
        g.fillStyle = '#fff'; g.fillText(n, u + 10, v + 4);
    }
  }
  return Object.assign(S, { tick, dibuja, toca, barcos, RM, RW, CW, mallas: () => ({ D, J, W }) });
})();
window.__CET = CETA;
