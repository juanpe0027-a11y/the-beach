'use strict';
// =====================================================================================
//  LAS CÁMARAS de navegar y lo que las acerca o las cambia. La de a pie está en andar.js.
// =====================================================================================
const CAM = { mode: 0, names: ['VIENTO', 'DETRÁS', 'CERCA', 'ALTA', 'DESDE ARRIBA'], pos: V3(), look: V3(), h: 0, off: null, lookOff: null };
try { CAM.mode = +(localStorage.getItem('kite-cam2') || 0) % CAM.names.length; } catch (e) {}
function setCam(i) { CAM.mode = i; $('camBtn').textContent = CAM.names[i].toLowerCase(); try { localStorage.setItem('kite-cam2', i); } catch (e) {} }
function nextCam() { if (window.__REM && REM.otraCam() || window.__TRE && TREPA.otraCam()) return; setCam((CAM.mode + 1) % CAM.names.length); msg('CÁMARA: ' + CAM.names[CAM.mode], 1.2); }
// la cámara va enganchada a quien sigue: se mueve lo mismo que él y solo suaviza el encuadre. Así no da tirones aunque los fotogramas lleguen a destiempo
const amort = (dt, k) => 1 - Math.exp(-dt * k), ENG = { x: 0, z: 0, t: -9 };
function engancha(x, z, P, L) {
  const dx = x - ENG.x, dz = z - ENG.z, dt = GAME.t - ENG.t, ok = dt >= 0 && dt < 0.12 && Math.hypot(dx, dz) < 60 * dt + 0.02; ENG.x = x; ENG.z = z; ENG.t = GAME.t; if (!ok) return false;
  P.x += dx; P.z += dz; if (L) { L.x += dx; L.z += dz; } return true;
}
function updateCamera(dt) {
  if (window.__TW && __TW.on.v) { __TW.cam(dt); return; }
  if (window.__ANC && ANCLA.camara(dt)) return;
  if (window.__KET && KET.on.v) { KET.cam(dt); return; }
  if (window.__PES && PES.on.v) { PES.cam(dt); return; } if (window.__BUC && BUC.on.v) { BUC.cam(dt); return; }
  if (window.__REM && REM.camara(dt) || window.__TRE && TREPA.camara(dt)) return;
  const F = R.state === 'walk' && GAME.running && ficha();
  if (F && F.camara) {   // la que trae su propia cámara (actividades.js)
    F.camara(dt);
    return;
  }
  const portrait = camera.aspect < 1, far = portrait ? 1.4 : 1;
  const fov = (portrait ? 72 : 58) + (R.sw && GAME.running ? R.sw.fv || 0 : 0); if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  const rp = tmp.a.set(R.x, R.state === 'air' ? R.y : riderRoot.position.y, R.z), D = WIND.D;
  if (!RUMBO.sujeta()) CAM.h += angDiff(CAM.h, R.h) * amort(dt, 2.4); if (!R.sw) { CAM.ry = CAM.ry === undefined || Math.abs(CAM.ry - rp.y) > 6 || GAME.t - CAM.rt > 0.2 ? rp.y : lerp(CAM.ry, rp.y, amort(dt, 9)); rp.y = CAM.ry; } else CAM.ry = rp.y; CAM.rt = GAME.t;
  const Hc = tmp.b.set(Math.cos(CAM.h), 0, Math.sin(CAM.h)), want = tmp.c, look = tmp.n;
  if (!GAME.running) {   // menú: vuelta lenta alrededor del rider
    const a = GAME.t * 0.06 + 2.2;
    want.set(rp.x + Math.cos(a) * 15, rp.y + 4.5, rp.z + Math.sin(a) * 15); look.copy(rp).add(V3(0, portrait ? -1.2 : 2.5, 0));
    if (GAME.mode === 'kite' && R.state !== 'walk') look.lerp(KITE.pos, 0.18); want.y = Math.max(want.y, groundH(want.x, want.z) + 1);
    camera.position.copy(want); camera.lookAt(look); CAM.off = null; return;
  }
  if (R.state === 'walk') { camWalk(dt); return; }
  const m = GAME.mode === 'sup' && CAM.mode === 0 ? 1 : CAM.mode;
  // VIENTO: con el viento a la espalda, como se ve el kite desde la playa: la cometa delante y el rider cruzando a izquierda o derecha
  if (m === 0) { want.copy(rp).addScaledVector(D, -16 * far).addScaledVector(Hc, 1).add(V3(0, 5.5 * far, 0)); look.copy(rp).addScaledVector(D, 10).add(V3(0, portrait ? 3.5 : 2.2, 0)); }
  else if (m === 1) { want.copy(rp).addScaledVector(Hc, -12 * far).addScaledVector(D, -2.5).add(V3(0, 2.8 * far, 0)); look.copy(rp).addScaledVector(Hc, 8).addScaledVector(D, 3).add(V3(0, 3.2, 0)); }
  else if (m === 2) { want.copy(rp).addScaledVector(Hc, -4.2 * far).addScaledVector(D, -0.8).add(V3(0, 1.9, 0)); look.copy(rp).addScaledVector(Hc, 5).add(V3(0, 1.3, 0)); }
  else if (m === 3) { want.copy(rp).addScaledVector(Hc, -32).add(V3(0, 26, 0)); look.copy(rp).addScaledVector(Hc, 10); }
  else {
    if (GAME.mode === 'kite') { want.copy(KITE.pos).lerp(rp, 0.12).y += 1.5; look.copy(rp).add(V3(0, 0.8, 0)); }
    else { want.copy(rp).addScaledVector(Hc, 4).addScaledVector(D, 3).add(V3(0, 6, 0)); look.copy(rp).add(V3(0, 1, 0)); }
  }
  if (GAME.mode === 'kite' && m < 3) look.lerp(KITE.pos, m === 0 ? 0.12 : m === 1 ? 0.3 : 0.22);   // que se vea también la cometa
  const tz = m < 2 ? TRUCO.cerca(dt) : 0;   // girando o agarrando la tabla, se acerca para que se vea el truco
  if (tz > 0.01) { want.sub(rp).multiplyScalar(1 - 0.52 * tz).add(rp); look.lerp(V3(rp.x, rp.y + 0.7, rp.z), 0.7 * tz); }
  // surfeando la ola: la cámara se pone delante de la ola (por el lado de la playa), de lado y por encima, como en las fotos;
  // así la cresta no tapa al rider y se ve la pared de la ola detrás
  const sk = R.surf || 0;
  if (R.sw && m < 3) {   // surf: por delante y desde la playa; en el tubo, baja y mirando hacia dentro
    const q = R.sw, tk = q.tk, f = q.D * lerp(3.0, clamp(6.4 - 1.25 * (q.e || 0), 2.8, 32), tk), b = lerp(5.6, clamp(3 + 0.6 * (q.e || 0), 1.9, 5.4), tk) * (portrait ? 1.2 : 1) + (q.air ? Math.min(3, (R.hop || 0) * 0.7) : 0); want.set(rp.x + SPOT.lx * f + SPOT.dx * b, lerp(Math.max(1.9, rp.y * 0.7 + 1.3), rp.y + 1.0, tk), rp.z + SPOT.lz * f + SPOT.dz * b); { const g = q.D * lerp(1.6, 0.4, tk); look.set(rp.x - SPOT.dx * 0.6 - SPOT.lx * g, rp.y + 0.7, rp.z - SPOT.dz * 0.6 - SPOT.lz * g); }
  } else if (sk > 0.01 && m < 3) {
    want.lerp(V3(rp.x + 11 * SPOT.dx, rp.y + 3.6, rp.z + 11 * SPOT.dz), sk); look.lerp(V3(rp.x - 3 * SPOT.dx, rp.y + 1.3, rp.z - 3 * SPOT.dz), sk);   // siempre desde la playa: izquierda y derecha no cambian
  }
  const dentro = !!(R.sw && m < 3 && (CAM.tubo ? R.sw.tk > 0.5 : R.sw.tk > 0.62) && R.sw.e > -19);   // en el tubo la cámara va detrás, dentro, mirando a la salida
  if (dentro !== !!CAM.tubo || !!R.sw && !CAM.ola) { CAM.tubo = dentro; CAM.off = CAM.lookOff = null; }
  CAM.ola = !!R.sw; if (dentro) {
    const q = R.sw, A = q.A || 2.5, f = q.D * (portrait ? 3.6 : 3.1), d = (0.16 * A - q.d);
    want.set(rp.x - SPOT.lx * f + SPOT.dx * d, 0.58 * A, rp.z - SPOT.lz * f + SPOT.dz * d);
    look.set(rp.x + SPOT.lx * q.D * 3 + SPOT.dx * d * 0.7, want.y - 0.12 * A, rp.z + SPOT.lz * q.D * 3 + SPOT.dz * d * 0.7);
  }
  const k = amort(dt, m === 2 || tz > 0.01 ? 7 : R.sw ? (R.sw.air ? 8 : 3) : 4);
  CAM.off = (CAM.off || want.clone().sub(rp)).lerp(want.sub(rp), k);
  CAM.lookOff = (CAM.lookOff || look.clone().sub(rp)).lerp(look.sub(rp), amort(dt, 6));
  const gira = m < 4 && RUMBO.navega();   // lo que haya movido el dedo (rumbo.js)
  CAM.pos.copy(rp).add(gira ? RUMBO.encuadra(CAM.off) : CAM.off); if (gira) RUMBO.sube(CAM.pos, rp);
  CAM.look.copy(rp).add(gira ? RUMBO.encuadra(CAM.lookOff) : CAM.lookOff);
  if (!dentro) CAM.pos.y = Math.max(CAM.pos.y, surfaceH(CAM.pos.x, CAM.pos.z, GAME.t) + 0.6, groundH(CAM.pos.x, CAM.pos.z) + 0.8, rp.y + (R.sw ? 0.6 : 2.5 * sk));
  camera.position.copy(CAM.pos); camera.lookAt(CAM.look);
}
