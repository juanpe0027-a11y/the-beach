'use strict';
// =====================================================================================
//  LOS AYUDANTES: lo que se queda tirado vuelve a su sitio
//  · Motos de agua, jeep, quads, buggys, zodiacs, el cupé y los del tráfico (que vuelven a su ruta): si nadie los usa ni está cerca, un ayudante se sube y los lleva de vuelta. En la sala
//    lo hace uno solo (el de menor nombre interno) y los demás lo ven moverse (st.cs, compartir.js) con su ayudante encima (st.rg).
//  · El mobiliario que has tirado lo recoge a mano otro ayudante, y tu material olvidado vuelve al puesto.
// =====================================================================================
const RCG = (() => {
  const ESPERA = 45, VIS = 170, L = CARS.map((c, i) => ({ c, i, casa: c.casa || c.home || { x: c.x, z: c.z, h: c.h }, sol: 0 })).filter(q => !q.c.pol && !q.c.ctl && !q.c.papel), FIG = [], SEVA = [];
  const vivos = () => Object.keys(NET.peers).filter(id => SH.live(NET.peers[id])), mando = () => !vivos().some(id => id < NET.id), cerca = (x, z, d) => Math.hypot(R.x - x, R.z - z) < d || !SH.solo(x, z, d);
  const mira = (x, z) => { const e = camera.matrixWorld.elements, dx = x - camera.position.x, dz = z - camera.position.z, d = Math.hypot(dx, dz) || 1; return d < 90 && (-e[8] * dx - e[10] * dz) / d > 0.35; };
  function fig() { let f = FIG.find(q => !q.oc); if (!f && FIG.length < 8) { f = TR.monta(TR.LOOK[[4, 6, 1, 2, 7, 5, 3, 0][FIG.length] % TR.LOOK.length], { pose: TR.pose }); if (!f) return null; FIG.push(f); } if (!f) return null; VID.limpia(f); PEL.limpia(f); Object.assign(f, { oc: true, go: 0, pro: 0, lt: 0, nc: 0, sl: 0, pu: 0, sp: 0, sk: 0 }); return f; }
  const deja = f => { if (!f) return; f.oc = false; f.pu = 0; f.inn.visible = false; if (f.label) f.label.visible = false; };
  function seva(f, a) { if (!f) return; f.pu = 0; f.va = 9; f.a = a; SEVA.push(f); }   // ha terminado: se marcha andando

  // ---- el camino: busca por una cuadrícula, a ratos, para que no se note
  function camino(x0, z0, x1, z1, g, coste) {
    const m = Math.max(g * 30, g > 2 ? 260 : 60), X0 = Math.min(x0, x1) - m, Z0 = Math.min(z0, z1) - m, W = Math.ceil((Math.max(x0, x1) + m - X0) / g) + 1, H = Math.ceil((Math.max(z0, z1) + m - Z0) / g) + 1; if (W * H > 400000) return { fin: true, P: null };
    const G = new Float32Array(W * H).fill(1e9), C = new Float32Array(W * H).fill(-1), D = new Int32Array(W * H).fill(-1), Q = [], K = [], at = (x, z) => Math.round((z - Z0) / g) * W + Math.round((x - X0) / g), px = i => X0 + (i % W) * g, pz = i => Z0 + Math.floor(i / W) * g, a = at(x0, z0), b = at(x1, z1);
    const mete = (i, k) => { let j = Q.length; Q.push(i); K.push(k); while (j) { const p = (j - 1) >> 1; if (K[p] <= k) break; Q[j] = Q[p]; K[j] = K[p]; j = p; } Q[j] = i; K[j] = k; }, saca = () => { const r = Q[0], i = Q.pop(), k = K.pop(), n = Q.length; if (n) { let j = 0; for (;;) { let c = 2 * j + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; Q[j] = Q[c]; K[j] = K[c]; j = c; } Q[j] = i; K[j] = k; } return r; };
    G[a] = 0; mete(a, 0); const S = { fin: false, P: null, paso(ms) {
      const t = performance.now(); let n = 0; while (Q.length) {
        if (++n % 24 === 0 && performance.now() - t > ms) return; const i = saca(); if (i === b) { const P = [[x1, z1]]; for (let j = D[b]; j >= 0 && j !== a; j = D[j]) P.push([px(j), pz(j)]); P.push([x0, z0]); S.P = P.reverse(); S.fin = true; return; }
        const u = i % W, v = Math.floor(i / W); for (let dv = -1; dv < 2; dv++) for (let du = -1; du < 2; du++) { if (!du && !dv || u + du < 0 || u + du >= W || v + dv < 0 || v + dv >= H) continue; const j = i + du + dv * W; if (C[j] < 0) C[j] = j === b ? 1 : coste(px(j), pz(j)); if (C[j] > 99) continue; const q = G[i] + (du && dv ? 1.414 : 1) * C[j]; if (q < G[j] - 1e-4) { G[j] = q; D[j] = i; mete(j, q + Math.hypot(px(j) - x1, pz(j) - z1) / g); } }
      } S.fin = true; } }; return S;
  }
  const agua = (x, z) => { const c = groundC(x, z); return (c === G_.SEA || c === G_.BASIN) && !solidAt(x, z, 'moto'); }, libreMar = (x, z) => groundH(x, z) < -0.8 && agua(x, z) && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => { const r = groundC(x, z) === G_.BASIN ? 2 : 5; return agua(x + a * r, z + b * r); }) && !(window.__KET && Math.hypot(KET.S.x - x, KET.S.z - z) < 14);
  const mar = (x, z) => libreMar(x, z) ? 1 : 1000;
  let ESTB = []; const tierra = (x, z) => { for (const [a, b] of [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) if (!TR.pisa(x + a, z + b) || groundH(x + a, z + b) < 0.2) return 1000; for (const o of ESTB) if (Math.abs(o[0] - x) < 4 && Math.abs(o[1] - z) < 4 && Math.hypot(o[0] - x, o[1] - z) < o[2] + 1.35) return 1000; const c = URB.cls(x, z); return c === 1 || c === 7 ? 1 : c === 2 ? 3 : 1.7; };
  function alisa(P) { for (let k = 0; k < 3; k++) { const Q = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const [a, b] = P[i], [c, d] = P[i + 1]; Q.push([a * 0.75 + c * 0.25, b * 0.75 + d * 0.25], [a * 0.25 + c * 0.75, b * 0.25 + d * 0.75]); } Q.push(P[P.length - 1]); P = Q; } const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, S, T: S[S.length - 1], i: 0 }; }
  const enC = (A, s) => { s = clamp(s, 0, A.T); let a = 0, b = A.S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (A.S[m] <= s) a = m; else b = m; } const k = (s - A.S[a]) / (A.S[b] - A.S[a] || 1); return [lerp(A.P[a][0], A.P[b][0], k), lerp(A.P[a][1], A.P[b][1], k)]; };

  // ---- los vehículos
  const enCasa = q => q.c.tra && !q.c.casa ? q.c.onT : q.c.agua ? !!PLAT.en(q.c.x, q.c.z) : Math.hypot(q.c.x - q.casa.x, q.c.z - q.casa.z) < 2.5, mio = c => CAR === c && (inCar() || WK.ph === 'pass' || WK.ph === 'steal'), pillado = c => c.who || c.npc || window.__REM && REM.atareada(c) || mio(c) || PL.on && PL.moto === c || LOAD.on && c.K === JEEP.K || window.__KET && KET.on.tow === c;
  function llega(q) { const c = q.c, n = (c.n || 0) + 1; if (c.K.ski) motoHome([c]); else if (c.tra && !c.casa) { const H = q.casa || (q.casa = TR.sitio(c)); Object.assign(c, { ...H, vh: H.h, onT: true, v: 0, st: 0, gas: 0, fr: 0, ox: 0, oz: 0, oh: 0, bx: 0, bz: 0, bh: 0, bt: 0, dw: 0, wt: 0, tgt: null, dejado: 0 }); q.casa = null; } else Object.assign(c, { x: q.casa.x, z: q.casa.z, h: q.casa.h, vh: q.casa.h, v: 0, st: 0, gas: 0, spin: 0, bx: 0, bz: 0, bh: 0, tgt: null, dejado: 0 }); c.n = n; c.used = false; q.sol = 0; q.v = null; if (window.SFX && Math.hypot(R.x - c.x, R.z - c.z) < 40) sfxThump(70, 0.2, 0.15); }
  function suelta(q, dice) { const f = q.f; q.v = null; q.sol = 0; q.f = null; if (!f) return; const c = q.c; if (f.inn.visible && (!c.K.ski || groundH(c.x, c.z) > -0.4)) { const a = c.h + Math.PI / 2; f.x = c.x + Math.cos(a) * 1.6; f.z = c.z + Math.sin(a) * 1.6; seva(f, a); if (dice) TR.habla(f, dice); } else deja(f); }
  // ---- las motos de agua de las plataformas: van dos a por ella en otra moto; uno se baja y la trae y el otro vuelve detrás
  //      M: 0, van · 1, el de detrás se cambia a la perdida. Luego cada una vuelve por su cuenta a su plaza
  const M2 = { q: null, e: null, g: null, st: 0, t: 0, rc: null }, AF = [-352, -224], hondo = (x, z) => groundH(x, z) < -0.7 && agua(x, z), dentro = c => BOTB.puerto(c.x, c.z);
  const hasta = b => b.D ? [[-588, -182], [-585, -160], [-583.5, -128], [-583, -96], [-574, -85], b.out] : [[-578, -206.5], b.out];   // del canal a cada plataforma
  const plaza = c => { const b = PLAT.casa(c); return { ...b, D: b.z > -120 ? 1 : 0, boca: [b.x - Math.cos(b.h) * 3.4, b.z - Math.sin(b.h) * 3.4] }; }, canal = b => BOTB.DENTRO.slice(0, b.D ? 6 : 4), PUNTO = { fin: true, P: [], paso() {} };
  function vuelta(c) {   // de donde esté a su plaza
    const b = plaza(c); if (dentro(c)) { const s = hondo(c.x, c.z) ? [c.x, c.z] : nearestSpot(c.x, c.z, hondo, 60, 1); if (!s) return null; const e = nearestSpot(...b.out, libreMar, 30, 1) || b.out; return { ca: camino(...s, ...e, 2.5, mar), cola: [b.out, b.boca], s: 0, v: 0, t: 0 }; }
    const s = nearestSpot(c.x, c.z, libreMar, 160, 4), e = nearestSpot(...AF, libreMar, 90, 3); return s && e ? { ca: camino(...s, ...e, 7, mar), cola: [...canal(b), ...hasta(b), b.boca], s: 0, v: 0, t: 0 } : null;
  }
  function ida(e, c) {   // de su plaza a la perdida
    const b = { ...PLAT.en(e.x, e.z) }; b.D = b.z > -120 ? 1 : 0; const f = hondo(c.x, c.z) ? [c.x, c.z] : nearestSpot(c.x, c.z, hondo, 90, 1); if (!f) return null; const P = [b.out, ...hasta(b).slice(0, -1).reverse()];
    if (dentro(c)) { const s = nearestSpot(...b.out, libreMar, 30, 1) || b.out, l = nearestSpot(...f, libreMar, 60, 1); return l && { ca: camino(...s, ...l, 2.5, mar), pre: [b.out], cola: [f], s: 0, v: 0, t: 0, ida: true, at: 5.6, b }; }
    if (b.D) P.push(...BOTB.FUERA); else P.splice(1, 9, ...BOTB.FUERA.slice(3)); const s = nearestSpot(...AF, libreMar, 90, 3), l = nearestSpot(...f, libreMar, 120, 4); return s && l ? { ca: camino(...s, ...l, 7, mar), pre: P, cola: [f], s: 0, v: 0, t: 0, ida: true, at: 5.6, b } : null;
  }
  const quieta = q => { q.v = null; q.sol = 0; if (q.f) { deja(q.f); q.f = null; } };
  function cancela(txt) { const { q, e, g } = M2; M2.q = null; if (q) { q.v = null; q.sol = 0; } if (g && g !== (q && q.f)) deja(g); M2.g = null; if (e && e.v && !pillado(e.c)) { const V = vuelta(e.c); e.v = V; if (!V) { llega(e); quieta(e); } } if (txt && e && e.f) TR.habla(e.f, txt); M2.e = null; }
  function empareja(q) {   // la perdida ya lleva un rato sola
    const c = q.c, b = plaza(c); if (!cerca(c.x, c.z, VIS)) {
      if (!cerca(b.x, b.z, VIS) || cerca(BOTB.DENTRO[0][0], BOTB.DENTRO[0][1], 120)) { llega(q); return; }   // no lo ve nadie
      c.n = (c.n || 0) + 1; c.used = true; c.tgt = null; [c.x, c.z] = BOTB.DENTRO[0]; c.h = c.vh = Math.PI; q.v = { ca: PUNTO, cola: [...canal(b).slice(1), ...hasta(b), b.boca], s: 0, v: 5, t: 0 }; return;   // desde las plataformas se la ve entrar por la bocana
    }
    if (M2.q) return; const L2 = L.filter(o => o !== q && o.c.agua && !o.v && !pillado(o.c) && PLAT.en(o.c.x, o.c.z) && !cerca(o.c.x, o.c.z, 5)); let V = null, e = null; if (L2.length) { e = L2[Math.floor(Math.random() * L2.length)]; V = ida(e.c, c); }
    if (!V) { q.v = vuelta(c); if (!q.v) { q.sol = 0; return; } c.n = (c.n || 0) + 1; c.used = true; return; }   // no hay otra moto o no hay paso: la trae uno solo
    e.v = V; e.c.n = (e.c.n || 0) + 1; e.c.used = true; Object.assign(M2, { q, e, g: null, st: 0, t: 0, rc: vuelta(c) });
  }
  function pareja(dt) {   // el relevo
    const { q, e } = M2; if (!q) return; const c = q.c, E = e.c; M2.t += dt; if (pillado(E)) { M2.e = null; if (M2.g) { deja(M2.g); M2.g = null; } M2.q = null; q.sol = 0; return; } if (pillado(c)) { cancela(['¡Pues toda tuya!', 'Vale, vale, quédatela']); return; }
    if (M2.rc && !M2.rc.ca.fin && e.v && e.v.A) M2.rc.ca.paso(1.5); if (M2.t > 400 || !cerca(c.x, c.z, VIS + 40) && !cerca(E.x, E.z, VIS)) { M2.q = M2.e = null; if (M2.g) { deja(M2.g); M2.g = null; } for (const o of [q, e]) { llega(o); quieta(o); } return; }
    if (M2.st === 0 && e.v && e.v.listo) { M2.st = 1; M2.t2 = 0; M2.seco = groundH(c.x, c.z) > -0.55; if (e.f) TR.habla(e.f, ['Venga, súbete a esa', 'Aquí está. ¡Llévala tú!', 'Siempre se la dejan por ahí…']); }
    if (M2.st === 1) {
      M2.t2 += dt; E.v = 0; const g = M2.g, a = carBack(c), d = g ? Math.hypot(a[0] - g.x, a[1] - g.z) : 0; if (M2.t2 < 1.2) return; if (M2.seco ? d < 0.5 || M2.t2 > 25 || !g : M2.t2 > 2.2) {
        q.v = M2.rc || vuelta(c); if (!q.v) { llega(q); if (g) deja(g); } else { c.n = (c.n || 0) + 1; c.used = true; q.f = g; } M2.g = null; const V = vuelta(E); if (V) { V.pausa = M2.seco ? 14 : 5; e.v = V; } else { llega(e); quieta(e); } M2.q = M2.e = null;
      }
    }
  }
  const carBack = c => [c.x - Math.cos(c.h) * 2.15, c.z - Math.sin(c.h) * 2.15];
  function detras(dt, t) {   // el segundo: sentado detrás, andando por la orilla hasta la perdida o saltando a ella
    const { q, e } = M2; if (!q || !e.v || !e.v.A && !e.v.sale) return; const E = e.c; if (Math.hypot(camera.position.x - E.x, camera.position.z - E.z) > 190) { if (M2.g) { deja(M2.g); M2.g = null; } return; }
    if (!M2.g) { M2.g = fig(); if (M2.g) { M2.g.x = E.x; M2.g.z = E.z; } } const g = M2.g; if (!g) return; const on = c => { const r = c.rid; c.rid = g; TR.sentado(c, dt, t); c.rid = r; }, T2 = M2.t2 || 0;
    if (M2.st === 1 && M2.seco && T2 >= 1.2) { if (!M2.ap) { M2.ap = true; g.x = E.x - Math.sin(E.h) * 1.1; g.z = E.z + Math.cos(E.h) * 1.1; } const [x, z] = carBack(q.c), a = Math.atan2(z - g.z, x - g.x), s = Math.min(1.7 * dt, Math.hypot(x - g.x, z - g.z)); g.x += Math.cos(a) * s; g.z += Math.sin(a) * s; g.a = a; g.sp = 1.6; g.pu = 0; g.inn.visible = true; g.inn.quaternion.identity(); g.inn.rotation.set(0, 0, 0); TR.pinta(g, dt, t); return; }
    M2.ap = false; on(E); const v = V3(-0.46, 0.05, 0).applyQuaternion(E.q); g.inn.position.add(v); if (M2.st === 1 && T2 >= 1.2) { const p = g.inn.position.clone(), k = ease((T2 - 1.2) / 1); on(q.c); const z = g.inn.position.clone(); g.inn.position.lerpVectors(p, z, k); g.inn.position.y += Math.sin(k * Math.PI) * 0.5; } g.x = E.x; g.z = E.z;
  }
  function vehiculo(q, dt) {
    if (M2.q === q) return; const c = q.c; if (c.tra && !c.casa && c.onT) { if (q.v || q.f) { q.v = null; deja(q.f); q.f = null; } q.sol = 0; q.casa = null; return; } if (q.rem && REM.lejos(c)) { q.sol = 0; return; } if (pillado(c) || !GAME.running) { if (q.v) suelta(q, '¡Toda tuya!'); q.sol = 0; return; } if (c.tgt && q.v) { suelta(q); return; }
    if (!q.v) {
      if (enCasa(q) || !c.n && !c.used || c.K.elec && c.tgt) { q.sol = 0; return; } if (c.agua) { q.sol = cerca(c.x, c.z, 45) ? 0 : q.sol + dt; if (q.sol > 20 && mando()) empareja(q); return; } q.sol = cerca(c.x, c.z, c.K.ski ? 45 : 22) ? 0 : q.sol + dt; if (q.sol < ESPERA || !mando()) return;
      if (c.tra && !c.casa) q.casa = TR.sitio(c); if (!cerca(c.x, c.z, VIS)) { llega(q); return; } if (mira(c.x, c.z) && q.sol < ESPERA + 25) return;   // sube cuando no miras
      const H = q.casa; let e, s; if (c.K.ski) { s = libreMar(c.x, c.z) ? [c.x, c.z] : nearestSpot(c.x, c.z, libreMar, 90, 4); e = nearestSpot(H.x, H.z, libreMar, q.rem ? 300 : 160, 4); if (!s || !e) { q.sol = 0; return; } } else { ESTB = [...OBST.filter(o => o[2] > 0), ...CARS.filter(o => o !== c && !(o.tra && o.onT)).map(o => [o.x, o.z, o.K.l])]; s = [c.x, c.z]; e = H.mr || [H.x, H.z]; }
      c.n = (c.n || 0) + 1; c.used = true; q.v = { ca: camino(...s, ...e, c.K.ski ? c.agua ? 3 : 7 : 2, c.K.ski ? mar : tierra), s: 0, v: 0, t: 0 }; return;
    }
    const V = q.v; V.t += dt; if (V.pausa > 0) { V.pausa -= dt; V.ca.paso(1.5); c.v = 0; return; }
    if (V.sale) {   // baja de la plataforma marcha atrás
      const b = V.b, u = Math.hypot(c.x - b.x, c.z - b.z); V.v = lerp(V.v, 1.7, clamp(dt * 1.5, 0, 1)); c.x -= Math.cos(b.h) * V.v * dt; c.z -= Math.sin(b.h) * V.v * dt; c.v = -V.v; c.gas = 0.2; if (u > 7.8) { V.sale = false; V.v = 0; V.A = alisa([[c.x, c.z], ...V.R]); V.s = 0; } return;
    }
    if (V.listo) { c.v = 0; return; } if (!V.A) { V.ca.paso(2.5); if (!V.ca.fin) return; if (!V.ca.P) { V.nada = true; if (!cerca(c.x, c.z, VIS)) llega(q); return; } if (V.ida) { V.R = [...V.pre, ...V.ca.P, ...V.cola]; if (cerca(c.x, c.z, VIS)) { V.sale = true; V.t = 0; return; } V.A = alisa(V.R); V.s = Math.max(0, V.A.T - 175); V.v = 8; [c.x, c.z] = enC(V.A, V.s); { const p = enC(V.A, V.s + 2); c.h = c.vh = Math.atan2(p[1] - c.z, p[0] - c.x); } }
      else V.A = alisa([[c.x, c.z], ...V.ca.P, ...(V.cola || []), q.casa.mr || [q.casa.x, q.casa.z]]); V.ca = null; }
    if (V.mr) { atras(q, dt); return; }
    if (V.ida) { if (M2.q && Math.hypot(M2.q.c.x - c.x, M2.q.c.z - c.z) < 2.7 || V.A.T - V.s < 0.4) { V.listo = true; c.v = 0; c.gas = 0; return; } } else if (!cerca(c.x, c.z, VIS) && !cerca(q.casa.x, q.casa.z, c.agua ? VIS : 40) || V.t > 420) { llega(q); suelta(q); return; }   // ya no lo ve nadie: está en su sitio
    const seco = c.K.ski && groundH(c.x, c.z) > -0.55, a = enC(V.A, V.s), b = enC(V.A, V.s + 0.6 + V.v * 0.25), d = enC(V.A, V.s + 2 + V.v * 1.3), h1 = Math.atan2(b[1] - a[1], b[0] - a[0]), h2 = Math.atan2(d[1] - b[1], d[0] - b[0]), fin = Math.max(0, V.A.T - V.s), tuyo = Math.hypot(R.x - d[0], R.z - d[1]) < 4 && !inCar() && (V.w = (V.w || 0) + dt) < 5; if (tuyo && V.w < dt * 1.5 && q.f) TR.habla(q.f, ['¿Me dejas pasar?', 'Voy a guardarla', '¡Paso, paso!']);   // te espera un poco y luego sigue
    if (q.rem && seco && V.s > 25) { const f = q.f; q.f = null; deja(f); llega(q); return; }   // al llegar a la arena, a su remolque
    const vm = tuyo ? 0 : Math.min(V.vm || 99, seco ? 1.5 : c.K.ski ? 9 : 8, (seco ? 1.5 : c.K.ski ? 9 : 8) / (1 + 3 * Math.abs(angDiff(h1, h2))), Math.max(0.9, Math.sqrt(2 * 1.6 * fin))); V.v += clamp(vm - V.v, -6 * dt, 3 * dt); V.s += V.v * dt; const p = enC(V.A, V.s);
    if (c.K.ski) { c.onT = seco && !!c.trl; if (c.onT) c.fold = 1; } c.x = p[0]; c.z = p[1]; if (fin > 1) c.h += clamp(angDiff(c.h, h1), -2.4 * dt, 2.4 * dt); c.vh = c.h; c.v = V.v; c.spin += V.v * dt / c.K.r; c.st = lerp(c.st, clamp(angDiff(h1, h2) * 0.9, -0.5, 0.5), clamp(dt * 5, 0, 1)); c.gas = V.v > 1 ? 0.4 : 0;
    if (c.K.ski && !seco && V.v > 3 && Math.random() < dt * 30 && Math.hypot(camera.position.x - c.x, camera.position.z - c.z) < 200) emit(c.x - Math.cos(c.h) * 1.8, 0.2, c.z - Math.sin(c.h) * 1.8, -Math.cos(c.h) * 2 + Math.random() - 0.5, 1.2 + Math.random(), -Math.sin(c.h) * 2 + Math.random() - 0.5, 0.3, 0.6);
    if (V.s >= V.A.T - 0.05 && q.casa.mr) { V.mr = { x: c.x, z: c.z, h: c.h, u: 0 }; return; }
    if (V.s >= V.A.T - 0.05) { c.h += clamp(angDiff(c.h, q.casa.h), -1.5 * dt, 1.5 * dt); if (Math.abs(angDiff(c.h, q.casa.h)) < 0.04) { const f = q.f; q.f = null; llega(q); const b = c.agua && PLAT.en(c.x, c.z); if (f && f.inn.visible && b) { [f.x, f.z] = b.pie; f.inn.rotation.set(0, 0, 0); seva(f, c.h + (Math.random() < 0.5 ? 1.57 : -1.57)); TR.habla(f, ['¡Lista!', 'Y esta, en su sitio', 'Hala, aparcada']); } else if (f && f.inn.visible) { const a = c.h + Math.PI / 2, s = TR.pisa(c.x + Math.cos(a) * 1.7, c.z + Math.sin(a) * 1.7) ? 1 : -1; f.x = c.x + Math.cos(a) * 1.7 * s; f.z = c.z + Math.sin(a) * 1.7 * s; seva(f, a + (s < 0 ? Math.PI : 0)); } else deja(f); } }
  }
  function atras(q, dt) {   // el eléctrico entra en su plaza marcha atrás, girando al principio
    const c = q.c, M = q.v.mr, H = q.casa, L = Math.hypot(H.x - M.x, H.z - M.z), v = Math.min(1.7, 0.4 + 3 * M.u, 0.35 + 3 * (1 - M.u)), g = angDiff(M.h, H.h);
    M.u = Math.min(1, M.u + v * dt / L); const k = M.u, G = smooth(0, 0.62, k), w = k * k * (3 - 2 * k) * 0.35 + k * 0.65; c.h = c.vh = M.h + g * G;
    c.x = lerp(M.x, H.x, w) + Math.cos(M.h) * 1.1 * Math.sin(Math.PI * Math.min(1, k * 1.6)) * (k < 0.625 ? 1 : 0); c.z = lerp(M.z, H.z, w) + Math.sin(M.h) * 1.1 * Math.sin(Math.PI * Math.min(1, k * 1.6)) * (k < 0.625 ? 1 : 0);
    c.v = -v; c.spin -= v * dt / c.K.r; c.st = lerp(c.st, k < 0.6 ? -Math.sign(g) * 0.5 : 0, clamp(dt * 5, 0, 1)); c.gas = 0.2; if (k < 1) return;
    const f = q.f; q.f = null; llega(q); if (!f) return; const a = c.h - Math.PI / 2; f.x = c.x + Math.cos(a) * 1.6 - Math.cos(c.h) * 0.6; f.z = c.z + Math.sin(a) * 1.6 - Math.sin(c.h) * 0.6; TR.habla(f, ['¡Enchufado! Ya puedes volver', 'Aparcado y cargando', 'Hala, otros treinta segundos']); seva(f, c.h);
  }
  function estorbos(no) { ESTB = [...OBST.filter(o => o[2] > 0), ...CARS.filter(o => !no.includes(o) && !(o.tra && o.onT)).map(o => [o.x, o.z, o.K.l])]; }   // con qué no hay que chocar por el camino
  function trae(q, f) {   // f, que ya está al lado, se sube y lo devuelve a su plaza
    const c = q.c, H = q.casa; ESTB = [...OBST.filter(o => o[2] > 0), ...CARS.filter(o => o !== c && !(o.tra && o.onT)).map(o => [o.x, o.z, o.K.l])];
    c.n = (c.n || 0) + 1; c.used = true; c.tgt = null; q.sol = 0; q.f = f; q.v = { ca: camino(c.x, c.z, ...(H.mr || [H.x, H.z]), 2, tierra), s: 0, v: 0, t: 0, yo: 1 };
  }
  function lleva(c, f) {   // alguien que ya está allí se la lleva a su sitio (el del kayak)
    const q = L.find(o => o.c === c); if (!q || q.v || pillado(c)) return false; let V; if (c.agua) V = vuelta(c); else { const s = libreMar(c.x, c.z) ? [c.x, c.z] : nearestSpot(c.x, c.z, libreMar, 90, 4), e = nearestSpot(q.casa.x, q.casa.z, libreMar, 160, 4); V = s && e ? { ca: camino(...s, ...e, 7, mar), s: 0, v: 0, t: 0 } : null; } if (!V) return false;
    V.yo = 1; c.n = (c.n || 0) + 1; c.used = true; c.tgt = null; q.v = V; q.sol = 0; q.f = f; f.oc = true; return true;
  }
  const ajenos = () => { const S = new Set(); for (const id of vivos()) for (const i of NET.peers[id].st.rg || []) S.add(i); return S; };
  function tras(dt, t) {   // cuando los vehículos ya están en su sitio: quién los lleva
    const S = ajenos(); for (const q of L) {
      const c = q.c, on = (q.v && (q.v.A || q.v.yo || q.v.sale || q.v.pausa !== undefined) || S.has(q.i)) && !pillado(c) && Math.hypot(camera.position.x - c.x, camera.position.z - c.z) < 190; if (!on) { if (q.f) { deja(q.f); q.f = null; } continue; }
      if (!q.f) q.f = fig(); const f = q.f; if (!f) continue; if (c.m.drv) c.m.drv.visible = false;
      if (c.K.ski && groundH(c.x, c.z) > -0.55) { f.pu = 1; f.x = c.x - Math.cos(c.h) * 2.15; f.z = c.z - Math.sin(c.h) * 2.15; f.a = c.h; f.sp = Math.max(0.5, c.v || 1.2); f.inn.visible = true; f.inn.quaternion.identity(); f.inn.rotation.set(0, 0, 0); TR.pinta(f, dt, t); }
      else { f.pu = 0; const r = c.rid; c.rid = f; const v = c.m.g.visible; c.m.g.visible = true; TR.sentado(c, dt, t); c.m.g.visible = v; c.rid = r; }
    }
    detras(dt, t); for (let i = SEVA.length; i--;) { const f = SEVA[i]; if (PEL.rea(f, dt)) { TR.pinta(f, dt, t); continue; } f.va -= dt; f.sp = 1.4; f.inn.rotation.set(0, 0, 0); if (!TR.anda(f, f.a, f.sp * dt)) f.a += 1.3; f.inn.visible = true; TR.pinta(f, dt, t); if (f.va < 0 && !mira(f.x, f.z) || f.va < -25) { SEVA.splice(i, 1); deja(f); } }
  }

  // ---- el mobiliario tirado: lo coge, lo lleva y lo deja como estaba
  const OS = [0, 1, 2].map(i => ({ f: null, e: null, t: 0, st: 0, w: i * 0.7 })), libre = (e, O) => !OS.some(o => o !== O && o.e === e);   // hasta tres a la vez
  function va(f, x, z, v, dt, O) {
    const a = Math.atan2(z - f.z, x - f.x), d = Math.hypot(x - f.x, z - f.z); f.sp = lerp(f.sp, Math.min(v, d * 2 + 0.3), clamp(dt * 5, 0, 1)); const s = f.sp * dt; f.lb = Math.max(0, (f.lb || 0) - dt);
    for (const q of f.lb > 0 ? [f.ls * 0.9, f.ls * 1.5, f.ls * 2.1, 0] : [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1]) { const X = f.x + Math.cos(a + q) * (s + 0.35), Z = f.z + Math.sin(a + q) * (s + 0.35); if (!TR.pisa(X, Z) || OBST.some(o => o[2] > 0 && o[2] < 3 && (!O.e || o !== O.e.ob) && Math.hypot(o[0] - X, o[1] - Z) < o[2] + 0.12 && Math.hypot(o[0] - X, o[1] - Z) < Math.hypot(o[0] - f.x, o[1] - f.z))) continue; if (Math.abs(q) > 0.9 && !(f.lb > 0)) { f.lb = 1.2; f.ls = Math.sign(q); } f.x += Math.cos(a + q) * s; f.z += Math.sin(a + q) * s; psTurn(f, a + q, dt, 6); break; } return d;
  }
  function mobiliario(dt, t, O) {
    const F = TR.MU.fuera, f = O.f; if (!f) {
      if ((O.w -= dt) > 0 || !GAME.running || !F.length) return; O.w = 1.2; let b = null, bd = 110; for (const e of F) { const d = Math.hypot(e.x - R.x, e.z - R.z); if (e.t > 4 && !TR.MU.act.includes(e) && libre(e, O) && d < bd && d > 2.5) { b = e; bd = d; } } if (!b) return;
      for (let k = 0; k < 14; k++) { const a = Math.random() * TAU, r = 14 + Math.random() * 22, x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r; if (!TR.pisa(x, z) || mira(x, z) || Math.hypot(x - R.x, z - R.z) < 8) continue; const g = fig(); if (!g) return; Object.assign(g, { x, z, a: a + Math.PI, sp: 0, lb: 0 }); O.f = g; O.e = b; O.st = 0; O.t = 0; break; } return;
    }
    const e = O.e, lejos = Math.hypot(f.x - R.x, f.z - R.z) > 200; f.inn.rotation.set(0, 0, 0); f.inn.visible = true; O.t += dt; if (!lejos && PEL.rea(f, dt)) { TR.pinta(f, dt, t); return; }
    if (lejos || !GAME.running || !F.includes(e) || TR.MU.act.includes(e)) { if (O.st === 1 && F.includes(e) && !TR.MU.act.includes(e)) { e.y = groundH(e.x, e.z); e.ob[2] = e.pie ? 0 : e.r0; TR.coloca(e); } O.f = O.e = null; O.w = 3; if (lejos) deja(f); else seva(f, f.a); return; }
    if (O.st === 0) { if (va(f, e.x, e.z, 2.8, dt, O) < 0.75 + e.r * 0.5 || O.t > 35) { O.st = 1; O.t = 0; f.pu = 1; e.ob[2] = 0; TR.habla(f, ['¡Venga, esto a su sitio!', 'Siempre recogiendo yo…', '¿Quién ha sido?', 'Hala, a colocarlo'], 2.2); } }
    else {
      const d = va(f, e.x0, e.z0, 2.1, dt, O), k = clamp(dt * 6, 0, 1); e.x = lerp(e.x, f.x + Math.cos(f.a) * (0.55 + e.r * 0.5), k); e.z = lerp(e.z, f.z + Math.sin(f.a) * (0.55 + e.r * 0.5), k); e.y = lerp(e.y, groundH(f.x, f.z) + 0.45, k); e.fa = lerp(e.fa, 0, k); e.ob[0] = e.x; e.ob[1] = e.z;
      if (d < 0.7 + e.r * 0.5 || O.t > 45) { TR.MU.pon(e); f.pu = 0; O.st = 0; O.t = 0; let b = null, bd = 45; for (const q of F) { const D = Math.hypot(q.x - f.x, q.z - f.z); if (q.t > 3 && !TR.MU.act.includes(q) && libre(q, O) && D < bd) { b = q; bd = D; } } if (b) O.e = b; else { O.f = O.e = null; seva(f, f.a + 2.6); } }
      TR.coloca(e);
    } TR.pinta(f, dt, t);
  }
  // ---- tu material, si te lo dejas y te vas
  let ol = 0; function material(dt) {
    const g = WK.gear; if (!g || WK.none || LOAD.on || !GAME.running || R.state !== 'walk' || Math.hypot(g.x - R.x, g.z - R.z) < 60 || (ficha() ? ficha().sinMaterial : WK.ph !== 'free')) { ol = 0; return; }
    if ((ol += dt) < 60) return; ol = 0; Object.assign(WK, { gear: null, none: true, ks: BASE.ks || null, bd: { to: 'feet' }, wg: { to: 'ride' }, bar: 'hand', kg: 1, carry: 0, right: 0, item: null, near: false }); nude(); say('TU MATERIAL ESTÁ EN EL PUESTO<small>lo ha recogido un ayudante</small>', 'info', 2.6);
  }
  function tick(dt, t) { pareja(dt); for (const q of L) vehiculo(q, dt); for (const O of OS) mobiliario(dt, t, O); material(dt); }
  return { L, OS, FIG, SEVA, M2, fig, va, deja, seva, mira, camino, tierra, alisa, pillado, enCasa, cerca, mando, estorbos, llega, trae, lleva, vuelta, ida, tick, tras, act: () => L.some(q => q.v && q.v.A), net: () => { const l = L.filter(q => q.v && (q.v.A || q.v.sale || q.v.pausa !== undefined)).map(q => q.i); return l.length ? l : null; } };
})();
window.__RCG = RCG;
