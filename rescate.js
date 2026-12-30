'use strict';
// =====================================================================================
//  EL RESCATE: al coger la moto de agua aparece un círculo rojo en el mapa, cerca de la orilla (en Canet o en el Puerto, según la moto) y cada vez en un
//  sitio. Es alguien que se ahoga: te acercas despacio, nada hasta la camilla y se sube (si llevas a otro detrás, él lo
//  agarra y lo sube). Lo llevas a la arena y está a salvo. Lo lleva quien conduce; los demás lo ven por la sala.
//  VIC.s: 0 pidiendo ayuda · 1 subiendo a la camilla · 2 en la camilla · 3 andando por la arena · 4 a salvo
// =====================================================================================
const VIC = { on: false, x: 0, z: 0, s: 0, t: 0, side: 1, h: 0, wait: 0, n: 0, lx: 1e9, lz: 0, cap: 0, hint: 0, x0: 0, z0: 0, id: 0, hecho: 0 }, VV = {};
// los avisos de los rescates: pequeños, a un lado, sin tapar el centro de la pantalla
const avisoR = (() => {
  const e = document.createElement('div');
  let reloj = 0;
  e.id = 'socAv';
  $('hud').appendChild(e);
  return (html, cls = 'info', sec = 3) => {
    e.innerHTML = html;
    e.className = cls + ' ve';
    clearTimeout(reloj);
    reloj = setTimeout(() => e.classList.remove('ve'), sec * 1000 + 1200);
  };
})();
const vicId = () => 1 + Math.floor(Math.random() * 1e6);   // para que dos jugadores vayan a por el mismo
const vicDe = P => P.st && P.st.p && performance.now() - P.seen < 6000 && P.st.vi || null;
const vicMismo = q => VIC.on && VIC.s === 0 && q[2] === 0 && q[9] === VIC.id;   // el de otro es también el mío: no se repite
const VCOL = [[0xe8352c, 0xffffff], [0x1f7ae0, 0xffc21a], [0xf07f1c, 0x1c2f6b], [0x18a08a, 0xf04a7a], [0x1c2f6b, 0xe8352c], [0xf2c21a, 0x1d1f22], [0x7a3fb0, 0xf2f1ec], [0x2b2d31, 0x9adf2a], [0x2a5fae, 0xf4f1e6]];
let vcLast = -1; const vicQuien = () => { let c; do c = Math.random() * VCOL.length | 0; while (c === vcLast || VLOOK[c].id === RIDER_NAME); return vcLast = c; };   // al azar, sin repetir el último
const rd2 = v => Math.round(v * 100) / 100;
const vicData = () => VIC.on ? [rd2(VIC.x), rd2(VIC.z), VIC.s, rd2(VIC.t), VIC.side, rd2(VIC.h), VIC.cap, rd2(VIC.x0), rd2(VIC.z0), VIC.id] : null;
const vicOf = id => window.__SOC && SOCO.de(id) || id === NET.id ? vicData() : (NET.peers[id] && NET.peers[id].st && NET.peers[id].st.vi) || null;
const motoOf = id => id === NET.id ? MOTO.m : (window.__ZOD && ZOD.de(id) || sledHost(id) || {}).m;
const conSoc = () => typeof SVS !== 'undefined' && SVS.some(S => S.M === MOTO && S.G.figs && S.G.figs[S.quien.ayu] && S.G.figs[S.quien.ayu].ay), helperOf = id => id === NET.id && conSoc() || (WK.ph === 'sled' && WK.sled === id) || Object.values(NET.peers).some(q => q.st && q.st.sl === id && performance.now() - q.seen < 6000);
const vicBusy = q => !!q && (q[2] === 1 || q[2] === 2);

function vicSpawn() {
  if (!MOTO.zone) return;   // las del puerto no son de salvamento
  for (const k in NET.peers) {   // si otro va ya a por alguien, es el mismo para los dos
    const q = vicDe(NET.peers[k]);
    if (!q || q[2] || !q[9] || q[9] === VIC.hecho) continue;
    Object.assign(VIC, { on: true, x: q[0], z: q[1], s: 0, t: 0, lx: q[0], lz: q[1], cap: q[6], hint: 0, h: q[5], id: q[9] });
    avisoR('ALGUIEN SE AHOGA<small>vais los dos: círculo rojo del mapa</small>', 'fall', 3.4);
    return;
  }
  const Z = MOTO.K.zod ? ZOD.zona() : MOTO.zone;
  for (let i = 0; i < 300; i++) {
    const x = Z[0] + Math.random() * (Z[1] - Z[0]), z = shoreZ(x) - 40 - Math.random() * 95; if (!seaOK(x, z) || Math.hypot(x - MOTO.x, z - MOTO.z) < 130 || Math.hypot(x - VIC.lx, z - VIC.lz) < 220) continue;
    Object.assign(VIC, { on: true, x, z, s: 0, t: 0, lx: x, lz: z, cap: vicQuien(), hint: 0, h: Math.random() * TAU, id: vicId() }); avisoR('ALGUIEN SE AHOGA<small>' + (Z[0] < 0 ? 'en Canet' : 'en el Puerto') + ': círculo rojo del mapa</small>', 'fall', 3.4); return;
  }
}
// la figura: sin camiseta y en bermudas, con su pelo. El torso y las bermudas vienen aparte (banista.glb), porque los riders no tienen cuerpo debajo del neopreno
const VLOOK = [   // cara, pelo y tono de piel de cada uno
  { id: 'sergi', nm: 'Sergi', face: 'pol2', hair: [0.085, 0.04, 0.018], pe: { top: 2.4, lad: 0.7 } }, { id: 'hugo', nm: 'Hugo', face: 'leo', hair: [0.4, 0.22, 0.075], pe: { top: 2.9, lad: 0.8, atras: -0.5 }, tz: [0.95, 0.86, 0.8] }, { id: 'marc', nm: 'Marc', face: 'soc', hair: [0.025, 0.018, 0.013], pe: { top: 1.3, lad: 0.4 }, tz: [0.82, 0.74, 0.68] }, { id: 'iker', nm: 'Iker', face: 'pol4', hair: [0.15, 0.075, 0.03], pe: { top: 2.6, lad: 1, atras: 0.9 } },
  { id: 'mateo', nm: 'Mateo', face: 'kai', hair: [0.28, 0.16, 0.06], pe: { top: 3.4, lad: 1.5, atras: 0.8 }, sz: [0.96, 1.03] }, { id: 'samu', nm: 'Samu', face: 'pol2', hair: [0.018, 0.014, 0.012], pe: { top: 0.8, lad: 0.5 }, tz: [0.62, 0.5, 0.43], sz: [1.03, 1.02] }, { id: 'ruben', nm: 'Rubén', face: 'soc', hair: [0.2, 0.055, 0.016], pe: { top: 2.8, lad: 1.2, atras: 0.1, pie: 1 }, sz: [1.05, 0.97] }, { id: 'toni', nm: 'Toni', face: 'pol4', hair: [0.3, 0.25, 0.2], pe: { top: 1.9, lad: 0.7 }, tz: [0.9, 0.82, 0.77], sz: [1.04, 0.99] },
  { id: 'edu', nm: 'Edu', face: 'pol2', hair: [0.022, 0.016, 0.012], pe: { top: 1.7, lad: 0.45 }, tz: [0.84, 0.73, 0.65], sz: [1.05, 1], cua: 1 },   // bermudas de cuadros de colores
];
let BANISTA = null; const BAN_P = loadGLB('banista.glb?v=1', 2.3e5).then(g => { BANISTA = {}; if (g) g.scene.traverse(o => { if (o.isSkinnedMesh) BANISTA[o.name] = { g: o.geometry, n: o.skeleton.bones.map(b => b.name), i: o.skeleton.boneInverses, b: o.bindMatrix }; }); });
function banBuild(cap) {   // el cuerpo de cada uno: para los rescates y para elegirlo como personaje
  const src = RIDERS.kai || RIDERS.leo; if (!src || !BANISTA) return null; const h = setupHuman({ scene: T.SkeletonUtils.clone(src.sc0 || src.sc) }); if (!h) return null; const [suit, trim] = VCOL[cap] || VCOL[0], L = VLOOK[cap] || VLOOK[0]; let skin = null, wet = null;
  faceSkin(h.sc, L.face); h.sc.traverse(o => {
    if (!o.isMesh) return; const n = o.name; if (/^(arnes|barra_arnes|dilatacion|ceja_|cartilago|casco|mo[ñn])/.test(n)) o.visible = false; if (n === 'neopreno') { wet = o; o.material = MAT(suit, 0.6, 0); } if (o.material.name === 'piel') { skin = o; if (L.tz) o.material.color.setRGB(...L.tz); }
  });
  if (BANISTA.torso && BANISTA.bermudas && skin && wet) {
    wet.visible = false; const pon = (p, m) => { const o = new T.SkinnedMesh(p.g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; skin.parent.add(o); o.bind(new T.Skeleton(p.n.map(n => h.sc.getObjectByName(n)), p.i), p.b); return o; };
    pon(BANISTA.torso, skin.material); const m = MAT(suit, 0.8, 0, { side: T.DoubleSide }), uRi = { value: new T.Color(trim) }, uCu = { value: L.cua ? 1 : 0 }, b = BANISTA.bermudas.g; b.computeBoundingBox(); const y0 = b.boundingBox.min.y, y1 = b.boundingBox.max.y;
    m.onBeforeCompile = s => { s.uniforms.uRi = uRi; s.uniforms.uCu = uCu; s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vBp; void main() { vBp = position;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vBp; uniform vec3 uRi; uniform float uCu; void main() {').replace('#include <color_fragment>', `#include <color_fragment>
      { float u = (vBp.y - ${y0.toFixed(4)}) / ${(y1 - y0).toFixed(4)}; float r = step(0.91, u) + step(0.09, u) * step(u, 0.15) + step(0.19, u) * step(u, 0.215); vec3 liso = mix(diffuseColor.rgb, uRi, clamp(r, 0.0, 1.0));
        vec2 q = vec2((vBp.x + vBp.z * 0.8) / ${(y1 - y0).toFixed(4)}, u) * 6.5, c = floor(q), f = fract(q); float k = mod(c.x * 2.0 + c.y * 3.0, 6.0);
        vec3 t = k < 0.5 ? vec3(0.72, 0.05, 0.05) : k < 1.5 ? vec3(0.02, 0.12, 0.5) : k < 2.5 ? vec3(0.9, 0.55, 0.03) : k < 3.5 ? vec3(0.85, 0.82, 0.74) : k < 4.5 ? vec3(0.03, 0.34, 0.16) : vec3(0.08, 0.42, 0.66);
        float raya = max(step(f.x, 0.09), step(f.y, 0.09)); t = mix(t, vec3(0.9), raya * 0.7) * (0.86 + 0.14 * step(0.5, fract((f.x + f.y) * 3.0)));
        t = mix(t, vec3(0.03, 0.05, 0.12), step(0.93, u));
        diffuseColor.rgb = mix(liso, t, uCu); }`); }; m.customProgramCacheKey = () => 'berm'; pon(BANISTA.bermudas, m);
  }
  ponPelo(h, { c: L.hair, ...L.pe }); return h;
}
function vicBuild(cap) {
  const h = window.__SOC && cap === AVIONETA.PILOTO ? AVIONETA.piloto() : banBuild(cap), L = VLOOK[cap] || VLOOK[0]; if (!h) return null;
  const inn = new T.Group(), body = new T.Group(); inn.add(body); body.add(h.root); body.rotation.y = Math.PI / 2; if (L.sz) body.scale.set(L.sz[0], L.sz[1], L.sz[0]); scene.add(inn); const label = makeLabel('¡SOCORRO!'); scene.add(label); return { h, inn, label, cap, gait: 0, y: 0 };
}
function vicDrop(k) { const V = VV[k]; if (V) { scene.remove(V.inn, V.label); delete VV[k]; } }

// ---- lo que pasa: solo lo decide quien lleva la moto
function vicStep(dt) {
  const V = VIC, M = MOTO, drv = CAR === M && WK.ph === 'drive', at = CAR === M && (drv || WK.ph === 'push' || WK.ph === 'flip' || WK.ph === 'sit');
  if (!V.on) { V.wait = Math.max(0, V.wait - dt); if (at && GAME.running && V.wait === 0) vicSpawn(); return; }
  if (!GAME.running || !M.zone && V.s < 3 || V.s < 3 && M.onT && !at) { V.on = false; V.wait = 0; return; }   // la moto ha vuelto a su sitio
  V.t += dt;
  if (M.K.zod && !at && V.s === 0 && (V.sola = (V.sola || 0) + dt) > 40) {   // la zodiac se ha quedado sola
    Object.assign(V, { on: false, wait: 0, sola: 0 });
    return;
  }
  if (at) V.sola = 0;
  if (V.s < 2) for (const k in NET.peers) {   // iban dos a por el mismo: es del primero que lo sube
    const q = vicDe(NET.peers[k]);
    if (!q || q[9] !== V.id || !q[2] || V.s && !(q[2] > V.s || k < NET.id)) continue;
    Object.assign(V, { on: false, wait: 7, hecho: V.id });
    avisoR('YA LO TIENE ' + esc(String(NET.peers[k].st.n || 'tu compañero').toUpperCase()) + '<small>ahora saldrá otro</small>', 'clean', 3);
    return;
  }
  if (V.s === 0) {
    const [sx, sz] = (() => { const c = Math.cos(M.h), s = Math.sin(M.h); return [M.x - c * 2.6, M.z - s * 2.6]; })(), dm = Math.hypot(V.x - M.x, V.z - M.z), d = Math.min(dm, Math.hypot(V.x - sx, V.z - sz)), av = Math.abs(M.v);
    if (dm < (M.K.zod ? 2.2 : 1.7)) { const a = Math.atan2(V.z - M.z, V.x - M.x); const r = M.K.zod ? 2.25 : 1.75; V.x = M.x + Math.cos(a) * r; V.z = M.z + Math.sin(a) * r; }   // no se le pasa por encima
    if (drv && d < 7.5 && av < 5.5) { const dx = V.x - M.x, dz = V.z - M.z; V.side = -Math.sin(M.h) * dx + Math.cos(M.h) * dz < 0 ? -1 : 1; V.s = 1; V.t = 0; V.x0 = V.x; V.z0 = V.z; avisoR(helperOf(NET.id) ? 'LO TIENE<small>tu compañero lo sube a la camilla</small>' : '¡YA SUBE!<small>' + (M.K.zod ? 'espera a que suba por el costado' : 'espera a que se agarre a la camilla') + '</small>', 'info', 2.4); }
    else if (drv && d < 28 && av > 7 && V.t > V.hint) { V.hint = V.t + 5; avisoR('FRENA<small>acércate despacio</small>', 'info', 1.6); }
  } else if (V.s === 1) {
    M.v *= Math.exp(-2.2 * dt); if (V.t > 3.4) { V.s = 2; V.t = 0; sfxSplash(0.3); avisoR('¡LO TENÉIS!<small>llévalo a la arena</small>'.replace('TENÉIS', helperOf(NET.id) ? 'TENÉIS' : 'TIENES'), 'clean', 2.6); }
  } else if (V.s === 2) {
    V.x = M.x; V.z = M.z;
    if (CAR === M && WK.ph === 'off' || WK.ph === 'free' && !M.onT) { const c = Math.cos(M.h), s = Math.sin(M.h), o = [[0.8, 1.5], [0.8, -1.5], [2.6, 0], [-0.4, 1.6], [-0.4, -1.6]].map(([a, b]) => [M.x + c * a - s * b, M.z + s * a + c * b]).filter(p => Math.hypot(p[0] - (M.p0 || [0, 0])[0], p[1] - (M.p0 || [0, 0])[1]) > 0.9).sort((a, b) => groundH(...b) - groundH(...a))[0]; [V.x, V.z] = o; V.s = 3; V.t = 0; V.h = inland(V.x, V.z); V.x0 = V.x; V.z0 = V.z; V.n++; R.score += 1000; avisoR('¡LE HAS SALVADO!<small>rescate nº ' + V.n + ' · +1000</small>', 'clean', 3.6); }
  } else if (V.s === 3) {
    if (V.t > 0.7) { const a = groundH(V.x, V.z) > 0.6 ? V.h : inland(V.x, V.z); V.h += clamp(angDiff(V.h, a), -2 * dt, 2 * dt); const nx = V.x + Math.cos(V.h) * 1.35 * dt, nz = V.z + Math.sin(V.h) * 1.35 * dt; if (canWalk(nx, nz) || !canWalk(V.x, V.z)) { V.x = nx; V.z = nz; } else V.h += 1.6 * dt; }
    if (groundH(V.x, V.z) > 0.75 && V.t > 5 || V.t > 14) { V.s = 4; V.t = 0; }
  } else { V.h += clamp(angDiff(V.h, Math.atan2(R.z - V.z, R.x - V.x)), -3 * dt, 3 * dt); if (V.t > 9) { V.on = false; V.wait = 4; V.hecho = V.id; } }
}

// ---- posturas
const J2 = {}, saveJ = () => { for (const n in J) if (J[n].isVector3) (J2[n] ||= V3()).copy(J[n]); }, mixJ = k => { for (const n in J2) J[n].lerpVectors(J2[n], wkT.b.copy(J[n]), k); };
const STILL = { sp: 0, gait: 0, cr: 0, carry: 0, right: 0, kg: 0 };
function poseDrown(h, t) {   // de pie en el agua, manoteando
  poseWalk(STILL, h, 'kite', t); J.hd.z -= 0.05; J.fw.set(0, 0.1, 1).normalize();
  for (const [A, E, S, F, K, s] of [[J.aF, J.eF, J.sF, J.fF, J.kF, 1], [J.aB, J.eB, J.sB, J.fB, J.kB, -1]]) { const w = t * 6.5 + (s > 0 ? 0 : 2.2), u = Math.sin(w); A.set(s * (0.42 + 0.12 * Math.cos(w)), 1.62 + 0.3 * u, 0.16 + 0.12 * Math.cos(w * 0.7)); E.lerpVectors(S, A, 0.5); E.x += s * 0.1; E.z -= 0.04; F.z = 0.22 * Math.sin(t * 4 + (s > 0 ? 0 : Math.PI)); F.y += 0.12; K.z = F.z * 0.5 + 0.14; }
  J.gF = J.gB = 0.2;
}
function poseCheer(h, t) { poseWalk(STILL, h, 'kite', t); for (const [A, E, S, s] of [[J.aF, J.eF, J.sF, 1], [J.aB, J.eB, J.sB, -1]]) { A.set(s * (0.34 + 0.12 * Math.sin(t * 7)), 1.92, 0.1); E.lerpVectors(S, A, 0.5); E.x += s * 0.06; } J.gF = J.gB = 0.2; }
// el segundo, de rodillas detrás: primero lo agarra por el lado y luego lo sujeta
function poseHelp(q, t) {
  poseWalk(STILL, HUMAN, 'kite', t); const k = q[2] === 1 ? ease(q[3] / 0.7) * (1 - ease((q[3] - 1.9) / 1.3)) : 0, sx = -q[4], b = 0.01 * Math.sin(t * 13);
  for (const [H, K, F, To, A, E, S, s] of [[J.hF, J.kF, J.fF, J.toeF, J.aF, J.eF, J.sF, 1], [J.hB, J.kB, J.fB, J.toeB, J.aB, J.eB, J.sB, -1]]) {
    H.set(s * 0.1 + sx * 0.05 * k, 0.44 + b, -0.02); K.set(s * 0.27, 0.08, 0.16); F.set(s * 0.22, 0.09, -0.26); To.set(s * 0.22, 0.02, -0.42);
    S.set(s * 0.19 + sx * 0.3 * k, 0.9 - 0.14 * k, 0.26 + b); A.set(s * 0.17, 0.4, 0.56).lerp(wkT.a.set(sx * 0.78 + s * 0.12, 0, 0.5), k); E.lerpVectors(S, A, 0.5); E.x += s * 0.08; E.z -= 0.05;
  }
  J.ch.set(sx * 0.3 * k, 0.88 - 0.14 * k, 0.24); J.hd.set(sx * 0.4 * k, 1.13 - 0.16 * k, 0.4); J.fw.set(sx * 0.4 * k, -0.1, 1).normalize(); J.gF = J.gB = 1;
}
function poseSled(id, t) { const m = motoOf(id), q = vicOf(id), k = m ? m.hk || 0 : 0; poseProne(t); if (k > 0.001 && q) { saveJ(); poseHelp(q, t); mixJ(ease(k)); } }
const vs = { p: V3(), q: new T.Quaternion(), a: V3(), y: new T.Quaternion(), l: new T.Quaternion() };
// dónde va el segundo: tumbado o, con el rescatado delante, de rodillas en la parte de atrás
function sledSeat(m) { const s = sledPose(m), k = ease(m.hk || 0); if (k > 0) { m.sled.localToWorld(vs.p.set(-1.62, -0.25, 0)); m.sled.getWorldQuaternion(vs.q); s.p.lerp(vs.p, k); s.q.slerp(vs.q, k); } return s; }

// ---- dibujarlo: el mío y los de los demás
function vicShow(key, q, m, dt, t) {
  const far = Math.min(Math.hypot(q[0] - R.x, q[1] - R.z), Math.hypot(q[0] - camera.position.x, q[1] - camera.position.z)) > 700; if (far) { vicDrop(key); return; }
  if (VV[key] && VV[key].cap !== q[6]) vicDrop(key); const V = VV[key] ||= vicBuild(q[6]); if (!V) { delete VV[key]; return; }
  const st = q[2], k = V.s === undefined ? 1 : clamp(dt * 8, 0, 1); if (V.s !== st) { V.s = st; V.lt = q[3]; } V.lt = Math.abs(V.lt + dt - q[3]) > 0.6 ? q[3] : V.lt + dt; const T0 = V.lt, I = V.inn;
  V.label.visible = st === 0 || st === 4; if (st === 0) {
    const w = surfaceH(q[0], q[1], t), y = w - 1.42 + 0.13 * Math.sin(t * 2.3); I.position.set(q[0], y, q[1]); I.quaternion.setFromAxisAngle(UP, -(key === 'me' || !m ? Math.atan2(R.z - q[1], R.x - q[0]) : q[5])); poseDrown(V.h, t);
    if (Math.random() < dt * 14) { const a = Math.random() * TAU; emit(q[0] + Math.cos(a) * 0.5, w + 0.1, q[1] + Math.sin(a) * 0.5, Math.cos(a) * 1.2, 1.2 + Math.random() * 1.6, Math.sin(a) * 1.2, 0.2, 0.6); }
  } else if ((st === 1 || st === 2) && m && m.zod) {   // a la zodiac: nada hasta el costado, sube y se sienta
    const k = ZOD.rescatado(m, I, q, T0, t);
    if (k > 0) {
      poseSwim(V.h, t);
      saveJ();
      ZOD.va(0, t);
      mixJ(ease(k));
    } else poseSwim(V.h, t);
    if (T0 < 2 && st === 1 && Math.random() < dt * 26) emit(I.position.x, surfaceH(I.position.x, I.position.z, t) + 0.2, I.position.z, (Math.random() - 0.5) * 2, 1 + Math.random() * 1.5, (Math.random() - 0.5) * 2, 0.22, 0.6);
  } else if ((st === 1 || st === 2) && m) {
    const s = sledPose(m); vs.a.copy(s.p); vs.q.copy(s.q);   // al final, tumbado en la camilla
    if (st === 1) {
      m.sled.localToWorld(vs.p.set(-1.9, 0, q[4] * 0.72)); const w = surfaceH(vs.p.x, vs.p.z, t) + 0.03; vs.p.y = w; const e = ease(T0 / 1.7), g = ease((T0 - 1.9) / 1.4), hx = vs.p.x - q[7], hz = vs.p.z - q[8], mh = (vs.l.copy(m.g.quaternion), slT.v.set(1, 0, 0).applyQuaternion(vs.l), Math.atan2(slT.v.z, slT.v.x)), a1 = mh - q[4] * 0.55, a0 = Math.hypot(hx, hz) > 3 ? Math.atan2(hz, hx) : a1, a = a0 + angDiff(a0, a1) * ease(T0 / 1.1);
      vs.y.setFromAxisAngle(UP, -a).multiply(slT.r); I.position.set(lerp(q[7], vs.p.x, e), w, lerp(q[8], vs.p.z, e)); I.quaternion.copy(vs.y).slerp(vs.q, ease((T0 - 0.9) / 0.9)); I.position.lerp(vs.a, g); I.position.y += 0.22 * Math.sin(Math.PI * g);
      poseSwim(V.h, t); saveJ(); poseProne(t); mixJ(ease((T0 - 1.5) / 0.6)); if (T0 < 2 && Math.random() < dt * 26) emit(I.position.x, w + 0.2, I.position.z, (Math.random() - 0.5) * 2, 1 + Math.random() * 1.5, (Math.random() - 0.5) * 2, 0.22, 0.6);
    } else { I.position.copy(vs.a); I.quaternion.copy(vs.q); poseProne(t); }
  } else if (st >= 3) {
    const g = Math.max(groundH(q[0], q[1]), -0.9); if (I.position.distanceTo(vs.a.set(q[0], g, q[1])) > 6) I.position.copy(vs.a); else I.position.lerp(vs.a, k); vs.y.setFromAxisAngle(UP, -q[5]); I.quaternion.slerp(vs.y, k);
    if (st === 3) { const sp = T0 > 0.7 ? 1.35 : 0; V.gait += gaitRate(sp) * dt; poseWalk({ ...STILL, sp, gait: V.gait, cr: 0.35 * (1 - ease(T0 / 1.4)) }, V.h, 'kite', t); } else poseCheer(V.h, t);
  }
  V.label.position.set(q[0], I.position.y + (st === 0 ? 2.5 : 2.3), q[1]); const ds = clamp(Math.hypot(q[0] - camera.position.x, q[1] - camera.position.z) / 26, 0.6, 5); V.label.scale.set(2.4 * ds, 0.6 * ds, 1);
  if (st === 4 && !V.ok) { V.ok = true; scene.remove(V.label); V.label = makeLabel('¡GRACIAS!'); scene.add(V.label); }
  I.updateMatrixWorld(true); poseHuman(V.h, J);
}
function updateRescue(dt, t) {
  if (window.__SOC && SOCO.on) return;   // en la partida del rescate lo lleva rescate-partida.js
  vicStep(dt); const seen = {};
  { const q = vicData(); if (q) { seen.me = 1; vicShow('me', q, MOTO.m, dt, t); } }
  for (const id in NET.peers) { const P = NET.peers[id], q = vicDe(P); if (!q) { P.vs = 0; continue; } if (vicMismo(q)) { P.vs = 0; continue; } seen[id] = 1; const m = motoOf(id); vicShow(id, q, m, dt, t); if (m) m.hk = clamp((m.hk || 0) + (vicBusy(q) ? dt : -dt) / 0.5, 0, 1);
    if (WK.sled === id && WK.ph === 'sled' || WK.ph === 'pass' && WK.pa && WK.pa.id === id) P.rs = performance.now(); if (P.vs === 2 && q[2] === 3 && performance.now() - (P.rs || -1e9) < 4000) { R.score += 1000; avisoR('¡LE HABÉIS SALVADO!<small>+1000</small>', 'clean', 3.4); } P.vs = q[2]; }
  MOTO.m.hk = clamp((MOTO.m.hk || 0) + (VIC.on && vicBusy(vicData()) ? dt : -dt) / 0.5, 0, 1);
  for (const M of MOTOS) if (M !== MOTO && !M.npc) M.m.hk = 0;
  for (const k in VV) if (!seen[k] && k.slice(0, 2) !== 'sv') vicDrop(k);
}
// ---- el círculo rojo de los mapas
const vicAll = () => { const L = []; if (VIC.on && VIC.s === 0) L.push([VIC.x, VIC.z]); for (const S of SVS) if (S.on && S.V && S.vp === 0 && S.V[2] === 0) L.push([S.V[0], S.V[1]]); for (const id in NET.peers) { const P = NET.peers[id], q = vicDe(P); if (q && q[2] === 0 && !vicMismo(q)) L.push([q[0], q[1]]); } return L; };
function vicDots(g, xy, W, H, r, txt) {
  const k = (performance.now() / 1100) % 1; for (const [x, z] of vicAll()) { let [u, v] = xy(x, z); u = clamp(u, r + 3, W - r - 3); v = clamp(v, r + 3, H - r - 3); g.lineWidth = 3; g.strokeStyle = `rgba(255,40,30,${1 - k})`; g.beginPath(); g.arc(u, v, r + k * r * 1.8, 0, TAU); g.stroke(); g.fillStyle = '#ff2318'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(u, v, r, 0, TAU); g.fill(); g.stroke(); if (txt) txt('Socorro', u + r + 6, v + 5); }
}
const vicHud = () => !VIC.on ? '' : VIC.s === 0 ? ' · SOCORRO A ' + Math.hypot(VIC.x - MOTO.x, VIC.z - MOTO.z).toFixed(0) + ' M' : VIC.s === 1 ? ' · SUBIENDO' : VIC.s === 2 ? ' · LLÉVALO A LA ARENA' : '';
