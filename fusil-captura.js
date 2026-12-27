'use strict';
// =====================================================================================
//  LA CAPTURA: lo que pasa desde que el arpón toca un pez (fusil.js) hasta que lo enseñas arriba, y las cámaras del fusil
//  - S.f = 4: el pez lucha en el cabo unos segundos y tira de ti. Después S.f = 2: el cabo lo trae.
//  - S.f = 5: lo llevas colgando de la mano y subes solo (sube), sin gastar aire. Los puntos ya son tuyos; al llegar arriba, S.f = 6: lo levantas mirando a la cámara.
//  - Cámaras (S.cam): 0 por encima del hombro · 1 con tus ojos · 2 desde lejos · 3 de lado.
//  Lo usan apnea.js (a pulmón) y buceo.js (con botella); o es siempre su «on»: dónde está el cuerpo y hacia dónde mira.
// =====================================================================================
const CAPTURA = (() => {
  const S = FUSIL.S, N = ['AL HOMBRO', 'TUS OJOS', 'LEJOS', 'DE LADO'], VER = 4.5;
  const a = V3(), b = V3(), c = V3(), L = { T: 0, t: 0, p: V3(), n: V3(), l: V3(), kg: 0, amp: 1, v: 0 };
  try { S.cam = (+localStorage.getItem('beach-fusil-cam') || 0) % N.length; } catch (e) { S.cam = 0; }
  const bot = document.createElement('button');
  bot.id = 'fusC';
  bot.hidden = true;
  bot.setAttribute('aria-label', 'Cambiar de cámara');
  bot.innerHTML = ICO.svg('camera');
  $('hud').append(bot);
  bot.addEventListener('click', () => {
    if (GAME.paused) return;
    S.cam = (S.cam + 1) % N.length;
    try { localStorage.setItem('beach-fusil-cam', S.cam); } catch (e) {}
    msg('CÁMARA: ' + N[S.cam], 1.2);
  });

  // =====================================================================================
  //  LA LUCHA
  // =====================================================================================
  function engancha(o) {   // acaba de clavarse
    const { kg } = S.pez.userData;
    Object.assign(L, { t: 0, kg, T: 3 + clamp(kg * 0.35, 0, 2.5), amp: clamp(0.6 + kg * 0.09, 0.6, 1.6), v: 0 });
    L.p.copy(S.p);
    L.n.set(S.p.x - o.x, 0, S.p.z - o.z).normalize();   // hacia fuera, y l hacia un lado
    L.l.set(-L.n.z, 0, L.n.x);
    S.f = 4;
  }
  function lucha(dt, o) {
    const t = L.t += dt, k = L.amp * Math.min(1, t * 2) * (1 - 0.55 * t / L.T), q = Math.sin(t * 5.3) * Math.sin(t * 2.2);
    a.copy(L.p).addScaledVector(L.l, k * (Math.sin(t * 2.9) + 0.35 * Math.sin(t * 7.1))).addScaledVector(L.n, k * 0.6 * Math.sin(t * 1.9));
    a.y = clamp(a.y + k * 0.7 * Math.sin(t * 3.7), AG.suelo(a.x, a.z) + 0.25, -0.7);
    S.p.lerp(a, amort(dt, 7));
    b.set(S.p.x - o.x, S.p.y - o.y, S.p.z - o.z);
    const l = b.length() || 1, F = clamp(L.kg * 0.3, 0.25, 1.8) * (0.4 + Math.abs(q)) * dt;   // los grandes te arrastran
    o.vx += b.x / l * F;
    o.vy += b.y / l * F * 0.6;
    o.vz += b.z / l * F;
    if (!FUSIL.arrastra()) {   // la vista se va detrás del pez, menos si estás moviéndola tú
      o.cy += angDiff(o.cy, Math.atan2(b.x, b.z)) * amort(dt, 1.8);
      o.cp += (clamp(Math.asin(b.y / l), -1.2, 1.1) - o.cp) * amort(dt, 1.8);
    }
    if ((L.v -= dt) < 0) {   // los tirones
      L.v = 0.45 + 0.3 * Math.random();
      AG.burb(S.p.x, S.p.y, S.p.z, 6, 0.8);
      sfxThump(70 + 30 * Math.random(), 0.16, 0.1);
      if (navigator.vibrate) try { navigator.vibrate(35); } catch (e) {}
    }
    if (t > L.T) Object.assign(S, { f: 2, t: 0.3 });
  }
  // clavado en el arpón, coleando: con más fuerza mientras lucha
  function clavado() {
    const f = S.f === 4 ? 1 : 0.5;
    S.pez.position.copy(S.p).addScaledVector(S.d, -0.12);
    S.pez.rotation.set(0.35 * f * Math.sin(S.t * 9), Math.atan2(S.d.x, S.d.z) + 1.35 + 0.8 * f * Math.sin(S.t * 19), 0.6 * f * Math.sin(S.t * 13));
  }

  // =====================================================================================
  //  EN LA MANO, Y ARRIBA A ENSEÑARLO
  // =====================================================================================
  const sube = () => S.f === 5;
  function lleva(D, h) {   // colgando de la mano del fusil, que es la que se ve por encima del hombro
    const m = D.h.knuckR || D.h.b.RightHand, s = S.pez.scale.x;
    if (S.pez.parent !== D.o.parent) D.o.parent.add(S.pez);
    m.getWorldPosition(a);
    S.pez.position.set(a.x - Math.cos(h) * 0.3 - Math.sin(h) * s * 0.3, a.y - 0.08 - s * 0.2, a.z + Math.sin(h) * 0.3 - Math.cos(h) * s * 0.3);
    S.pez.rotation.set(-0.45, h + 0.12 * Math.sin(GAME.t * 5), 0.1 * Math.sin(GAME.t * 3));
  }
  // hacia dónde se pone para la foto: donde ningún pilar del Pantalán se meta entre la cámara y él
  function claro(o) {
    const P = APN.PILAR.filter(q => Math.hypot(q[0] - o.x, q[1] - o.z) < 7);
    const libre = h => {
      const x = Math.sin(h + 0.2), z = Math.cos(h + 0.2);
      return P.every(q => {
        const X = q[0] - o.x, Z = q[1] - o.z, l = clamp(X * x + Z * z, 0, 3);
        return Math.hypot(X - x * l, Z - z * l) > 1.3;
      });
    };
    return o.cy + ([0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1, 2.8].find(a => libre(o.cy + a)) || 0);
  }
  function luce(o) {   // la cabeza ya está fuera. true: que espere el cuerpo, que se está enseñando el pez
    if (S.f === 6) return true;
    if (S.f !== 5 || !S.pez) return false;
    const { n, kg } = S.pez.userData;
    Object.assign(S, { f: 6, t: 0 });
    Object.assign(o, { vx: 0, vy: 0, vz: 0, k: 0, h: claro(o), fu: true, ab: false, sub: false, cb: false });
    say(`¡${n}!<small>${kg.toFixed(1).replace('.', ',')} kg</small>`, 'clean', VER - 0.6);
    sfxSplash(0.5);
    const y = surfaceH(o.x, o.z, GAME.t);
    for (let i = 0; i < 26; i++) {
      const g = Math.random() * TAU, r = 0.5 + Math.random();
      emit(o.x + Math.cos(g) * 0.3, y + 0.05, o.z + Math.sin(g) * 0.3, Math.cos(g) * r, 1 + 1.8 * Math.random(), Math.sin(g) * r, 0.18, 0.7);
    }
    return true;
  }
  function flota(o, dt) {   // en su sitio y con el pecho fuera. Con mover la palanca después de verlo un momento, se acaba
    S.t += dt;
    const k = IN.kb, mv = Math.hypot(IN.L.x, IN.L.y) > 0.5 || k.KeyW || k.KeyA || k.KeyS || k.KeyD || k.ArrowUp || o.dn;
    o.vx = o.vy = o.vz = o.k = 0;
    o.y = surfaceH(o.x, o.z, GAME.t) - 0.42 + 0.38 * smooth(0, 0.7, S.t);
    o.p = lerp(o.p, 1.52, amort(dt, 6));
    Object.assign(R, { x: o.x, z: o.z, y: 0, h: Math.PI / 2 - o.h, v: 0 });
    if (S.t < VER && !(mv && S.t > 2.6)) return true;
    suelta();
    // la cámara vuelve detrás de golpe: si no, pasaría por dentro del cuerpo
    CAM.pos.set(o.x - Math.sin(o.cy) * 3.4, surfaceH(o.x, o.z, GAME.t) + 1.3, o.z - Math.cos(o.cy) * 3.4);
    camera.position.copy(CAM.pos);
    WK.look = V3(o.x + Math.sin(o.cy), 0.3, o.z + Math.cos(o.cy));
    return false;
  }
  function posa(D) {   // con las dos manos, delante del pecho y un poco en alto
    const s = S.pez.scale.x, w = clamp(s * 0.3, 0.07, 0.26), y = 1.36 + 0.03 * Math.sin(S.t * 2.2);
    J.aF.set(w, y, 0.46);
    J.aB.set(-w, y, 0.46);
    J.eF.set(0.36, 1.16, 0.16);
    J.eB.set(-0.36, 1.16, 0.16);
    J.hd.set(0, 1.68, 0.02);
    J.gF = J.gB = 0.7;
    poseHuman(D.h, J);
    if (S.pez.parent !== D.o.parent) D.o.parent.add(S.pez);
    D.o.updateMatrixWorld(true);
    (D.h.knuckR || D.h.b.RightHand).getWorldPosition(a);
    (D.h.knuckL || D.h.b.LeftHand).getWorldPosition(b);
    S.pez.position.copy(a.add(b).multiplyScalar(0.5));
    S.pez.position.y += 0.03 + s * 0.06;
    S.pez.rotation.set(0, D.o.rotation.y + Math.PI / 2 + 0.1 * Math.sin(S.t * 6), 0.06 * Math.sin(S.t * 9));   // aún da algún coletazo
  }
  function suelta() {
    if (S.pez) S.pez.removeFromParent();
    S.pez = null;
    S.f = 0;
  }

  // =====================================================================================
  //  LAS CÁMARAS
  // =====================================================================================
  function encuadre(look, want, o) {   // look y want vienen puestos para la de siempre: detrás del cuerpo
    if (S.pez && S.f < 5 && S.cam !== 1) return pelea(look, want, o);
    const p = Math.cos(o.cp), x = Math.sin(o.cy) * p, y = Math.sin(o.cp), z = Math.cos(o.cy) * p;
    if (S.cam === 1 && S.f !== 5) {
      const f = 0.58, g = 0.17;   // en los ojos: por delante del pecho y un poco por encima, girando con la vista
      want.set(o.x + x * f - Math.sin(o.cy) * y * g, o.y + y * f + p * g, o.z + z * f - Math.cos(o.cy) * y * g);
      look.set(want.x + x * 4, want.y + y * 4, want.z + z * 4);
    } else if (S.cam === 2) {
      want.set(o.x - x * 5.2, o.y + 1.5 - y * 5.2, o.z - z * 5.2);
      look.set(o.x + x * 3, o.y + 0.75 + y * 3, o.z + z * 3);
    } else if (S.cam === 3) {
      want.set(o.x + x * 1.8 - Math.cos(o.cy) * 4.4, o.y + 0.5 + y * 1.8, o.z + z * 1.8 + Math.sin(o.cy) * 4.4);
      look.set(o.x + x * 2, o.y + 0.1 + y * 2, o.z + z * 2);
    } else APN.hombro(look, want, o);
  }
  // mientras lucha, de cerca y de lado: el pez delante y, al otro extremo del cabo, tú. Con tus ojos se sigue viendo desde ti
  function pelea(look, want, o) {
    b.set(S.p.x - o.x, S.p.y - o.y, S.p.z - o.z);
    const l = b.length() || 1, d = b.divideScalar(l);
    look.copy(S.p).addScaledVector(d, -0.3);
    want.copy(S.p).addScaledVector(L.l, 1.2 + S.pez.scale.x * 1.6).addScaledVector(d, 0.8);
    want.y += 0.35;
  }
  const prisa = k => S.on && S.cam === 1 ? 40 : k;   // con tus ojos, la vista no puede ir con retraso
  function retrato(o) {   // de frente, girando muy despacio
    const y = surfaceH(o.x, o.z, GAME.t), g = o.h + 0.38 - 0.12 * S.t, port = camera.aspect < 1, l = port ? 2.5 : 1.95, fov = port ? 60 : 48;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    c.set(o.x, y + 0.6, o.z);
    CAM.pos.set(o.x + Math.sin(g) * l, y + 0.7, o.z + Math.cos(g) * l);
    CAM.pos.y = Math.max(CAM.pos.y, surfaceH(CAM.pos.x, CAM.pos.z, GAME.t) + 0.3);
    camera.position.copy(CAM.pos);
    camera.lookAt(c);
    WK.look = null;
  }
  return { L, N, bot, sube, engancha, lucha, clavado, lleva, luce, flota, posa, suelta, encuadre, prisa, retrato };
})();
window.__CAP = CAPTURA;
