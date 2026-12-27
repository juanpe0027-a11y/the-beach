'use strict';
// =====================================================================================
//  EL FUSIL DE PESCA SUBMARINA
//  - Está apoyado en el faro de la punta del Pantalán. No sale en el mapa ni se avisa, y siempre hay uno para quien llegue (como el skate).
//  - Al cogerlo queda en «Objetos» (papel.js, OB[9]). Fuera del agua no hace nada; debajo, si lo llevas en la mano, sale la mira.
//  - DISPARAR: se pulsa, y si se arrastra sin soltar se apunta con el mismo dedo; al soltar sale el arpón. Con teclado, la Z.
//  - El arpón es un arpón de verdad: tarda en llegar y va atado con un cabo. Si el pez se ha movido, se falla.
//  - Los peces son los de fondo.js (los bancos con nombre, A.pz); el que se pesca desaparece del banco un rato.
//  - Si se da, el pez lucha en el cabo, lo recoges, lo subes y lo enseñas: fusil-captura.js. Ahí están también las cámaras.
//  - Quieto bajo el agua, los bancos van más despacio, y más aún si estás posado en el fondo.
//  S.f: 0 cargado · 1 el arpón va · 2 el cabo lo trae · 3 recargando · 4 el pez lucha · 5 lo llevas en la mano · 6 lo enseñas. En la sala basta con st.ob = 9 (lo que llevas en la mano)
// =====================================================================================
const FUSIL = (() => {
  const K = 9, LARGO = 9.5, VEL = 32, MOR = 1.12;
  const S = { f: 0, t: 0, p: V3(), d: V3(0, 0, 1), an: 0, pez: null, sus: 0, cap: {}, n: 0, kg: 0, ve: false, ap: null, cam: 0, cal: 0 };
  // nombre, puntos y cuánto pesa uno de un metro
  const PEZ = { dora: ['DORADA', 120, 14], llam: ['LLAMPUGA', 180, 7], barr: ['ESPETÓN', 150, 4], atun: ['ATÚN', 400, 15],
    sarg: ['SARGO', 70, 17], salp: ['SALPA', 50, 13] };
  const c3 = V3(), u = V3(), w = V3(), a = V3(), b = V3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), Y = V3(0, 1, 0);

  // ---- el fusil, con el mango en el origen y la punta hacia +Y; el arpón va aparte para poder salir disparado
  const cil = (r, h, n = 10, r1 = r) => new T.CylinderGeometry(r1, r, h, n), caja = (x, y, z) => new T.BoxGeometry(x, y, z);
  const ARMA = [[cil(0.015, 1.0, 12), 0x1a1c20, [0, 0.56, 0]], [caja(0.034, 0.17, 0.05), 0x23262a, [0, 0.03, 0]],
    [caja(0.03, 0.06, 0.15), 0xc9d23a, [0, -0.03, -0.085], [0.3, 0, 0]], [caja(0.034, 0.03, 0.07), 0x2f8f4a, [0, 0.0, -0.05], [0.3, 0, 0]],
    [caja(0.008, 0.075, 0.012), 0x8d9398, [0, 0.055, -0.055]], [caja(0.05, 0.075, 0.045), 0x23262a, [0, 1.06, 0]],
    ...[-1, 1].map(s => [cil(0.0085, 0.62, 8), 0x2fae5a, [s * 0.019, 0.76, 0.02], [0, 0, -s * 0.012]]),
    [cil(0.006, 0.06, 6), 0xd8dcde, [0, 0.45, 0.024], [0, 0, Math.PI / 2]]];
  const VAR = [[cil(0.0042, 1.32, 8), 0xc3c9cd, [0, 0.72, 0.024]], [cil(0.0042, 0.05, 8, 0.0006), 0xe4e8ea, [0, 1.405, 0.024]],
    [caja(0.003, 0.085, 0.006), 0xe4e8ea, [0, 1.315, 0.035], [0.17, 0, 0]]];
  const mat = MAT(0xffffff, 0.4, 0.35, { vertexColors: true }), gA = mergeParts(ARMA), gV = mergeParts(VAR.map(([g, c, p, r]) => [g, c, [0, p[1] - 0.72, p[2] - 0.024], r]));
  const entero = mergeParts([...ARMA, ...VAR]);
  VID.OB[K] = { n: 'FUSIL DE PESCA', d: 0, g: '', agua: 1, geo: entero, mat };

  // =====================================================================================
  //  DÓNDE ESTÁ: apoyado en la columna del faro
  // =====================================================================================
  const [sx, sz] = pw(PIER.h1 + 106.05, 7.6), [cx, cz] = pw(PIER.h1 + 104.8, 7.6), alli = new T.Mesh(entero, mat);
  alli.position.set(sx, 7.55, sz);
  alli.quaternion.setFromUnitVectors(Y, V3((cx - sx) * 0.42, 1, (cz - sz) * 0.42).normalize());
  alli.castShadow = true;
  alli.visible = false;
  scene.add(alli);
  const tengo = () => VID.V.inv.includes(K);
  const cerca = () => GAME.running && !tengo() && R.state === 'walk' && Math.hypot(R.x - sx, R.z - sz) < 2.6 && R.y > 6.5;
  function coge() {
    if (!cerca() || GAME.paused) return;
    VID.V.inv.push(K);
    VID.V.mano = K;
    VID.caja();
    bot.style.display = 'none';
    alli.visible = false;
    sfxBurst(0.1, 1400, 500, 0.12);
    say('FUSIL DE PESCA<small>en Objetos · solo funciona bajo el agua</small>', 'clean', 2.6);
  }

  // =====================================================================================
  //  LA MIRA Y EL BOTÓN
  // =====================================================================================
  const bot = document.createElement('button'), mira = document.createElement('div'), dis = document.createElement('button');
  bot.id = 'bArp';
  bot.textContent = 'COGER EL FUSIL';
  bot.style.display = 'none';
  mira.id = 'fusM';
  mira.innerHTML = '<i></i><span></span>';
  dis.id = 'bFus';
  dis.innerHTML = 'DISPARAR';
  mira.hidden = dis.hidden = true;
  $('hud').append(bot, mira, dis);
  bot.addEventListener('click', coge);
  let dedo = null;
  dis.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    try { dis.setPointerCapture(e.pointerId); } catch (x) {}
    dedo = [e.pointerId, e.clientX, e.clientY];
    dis.classList.add('on');
  });
  dis.addEventListener('pointermove', e => {
    if (!dedo || dedo[0] !== e.pointerId || !S.on) return;
    S.on.cy -= (e.clientX - dedo[1]) * 0.0045;
    S.on.cp = clamp(S.on.cp - (e.clientY - dedo[2]) * 0.004, -1.25, 1.2);
    dedo[1] = e.clientX;
    dedo[2] = e.clientY;
  });
  const suelta = v => e => {
    if (!dedo || dedo[0] !== e.pointerId) return;
    dedo = null;
    dis.classList.remove('on');
    if (v) dispara();
  };
  dis.addEventListener('pointerup', suelta(true));
  dis.addEventListener('pointercancel', suelta(false));
  dis.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => { if (e.code === 'KeyZ' && !e.repeat && !e.target.closest?.('input')) dispara(); });

  // =====================================================================================
  //  APUNTAR Y DISPARAR
  // =====================================================================================
  const buzo = () => WK.ph === 'apnea' && APN.on.v && !APN.on.fu ? APN : WK.ph === 'buzo' && BUC.on.m === 2 ? BUC : null;
  function va() {   // con el fusil en la mano y la cabeza debajo del agua: devuelve de quién son el cuerpo y la mirada
    const B = VID.V.mano === K && GAME.running && buzo(), o = B && B.on.sub && !(B.on.ah > 0) ? B.on : null;
    return S.on = o;
  }
  const vivo = (A, q, t) => !(q.no > t) && q.x === q.x && A.m.visible, ahora = () => Date.now() / 1000 % 86400;
  function bancos(f) {
    const L = AG.act(), t = ahora();
    if (L) for (const A of L.ani) if (A.pz && PEZ[A.pz]) for (const q of A.q) if (vivo(A, q, t)) f(A, q, L);
  }
  // el pez que toca el tramo p → p + d·l: el primero, a qué distancia y quién es
  function toca(p, d, l, mas) {
    let r = null, m = l;
    bancos((A, q, L) => {
      u.set(L.X + q.x - p.x, q.y0 - p.y, L.Z + q.z - p.z);
      const e = clamp(u.dot(d), 0, l);
      if (e <= m && u.addScaledVector(d, -e).length() < q.s * 0.27 + mas) { m = e; r = { A, q, e }; }
    });
    return r;
  }
  const boca = v => v.copy(S.arma.position).addScaledVector(w.copy(Y).applyQuaternion(S.arma.quaternion), MOR);
  function apunta() {   // a dónde mira la cruz: el pez que haya debajo o, si no hay, el final del cabo
    const o = S.on;
    if (S.cam === 3) {   // de lado, la cruz no está en el centro: se apunta desde el cuerpo
      const e = Math.cos(o.cp), d = a.set(Math.sin(o.cy) * e, Math.sin(o.cp), Math.cos(o.cy) * e), p = c3.set(o.x, o.y + 0.25, o.z), q = toca(p, d, LARGO, 0.06);
      S.ve = !!q;
      return b.copy(p).addScaledVector(d, q ? q.e : LARGO);
    }
    const c = camera.getWorldDirection(a), l = LARGO + camera.position.distanceTo(b.set(o.x, o.y, o.z)), r = toca(camera.position, c, l, 0.04);
    S.ve = !!r && r.e > 1.5;
    return b.copy(camera.position).addScaledVector(c, S.ve ? r.e : l);
  }
  function dispara() {
    if (!S.on || S.f || GAME.paused || !S.arma) return false;
    const p = apunta().clone();
    boca(S.p);
    S.d.copy(p).sub(S.p).normalize();
    Object.assign(S, { f: 1, t: 0, an: 0, pez: null });
    AG.burb(S.p.x, S.p.y, S.p.z, 7, 0.7);
    sfxBurst(0.12, 900, 260, 0.1);
    sfxThump(120, 0.16, 0.12);
    return true;
  }
  function pesca(r) {
    const { A, q } = r, [n, pts, k] = PEZ[A.pz], kg = Math.max(0.2, k * q.s ** 3);
    q.no = ahora() + 90;
    S.pez = new T.Mesh(A.m.geometry, mP);
    S.pez.scale.setScalar(q.s);
    S.pez.userData = { n, pts, kg };
    AG.sc.add(S.pez);
    CAPTURA.engancha(S.on);
    AG.burb(S.p.x, S.p.y, S.p.z, 10, 0.8);
    sfxThump(90, 0.3, 0.16);
    if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {}
  }
  function recoge() {   // el arpón ya está de vuelta, con o sin pez
    S.f = S.pez ? 5 : 3;
    S.t = 0;
    if (!S.pez) return;
    const { n, pts, kg } = S.pez.userData;
    S.cap[n] = (S.cap[n] || 0) + 1;
    S.n++;
    S.kg += kg;
    R.score += pts;
    say(`${n}<small>${kg.toFixed(1).replace('.', ',')} kg · +${pts}</small>`, 'clean', 2.2);
  }

  // =====================================================================================
  //  CADA FOTOGRAMA
  // =====================================================================================
  const mP = MAT(0xffffff, 0.42, 0.1, { vertexColors: true, side: T.DoubleSide });
  const arpon = new T.Mesh(gV, mat), cabo = new T.Line(new T.BufferGeometry().setFromPoints([V3(), V3()]), new T.LineBasicMaterial({ color: 0xe9f2c8 }));
  arpon.frustumCulled = cabo.frustumCulled = false;
  AG.sc.add(arpon, cabo);
  arpon.visible = cabo.visible = false;
  // ---- la mano, bien puesta: los dedos hacia f y el índice hacia arriba (s). Así el puño envuelve el mango y no queda torcido
  const mB = new T.Matrix4(), mC = new T.Matrix4(), v1 = V3(), v2 = V3(), v3 = V3();
  const base = (m, f, s) => { v1.copy(f).normalize(); v2.copy(s).addScaledVector(v1, -s.dot(v1)).normalize(); return m.makeBasis(v1, v2, v3.crossVectors(v1, v2)); };
  function mano(D, l, f, s) {
    const h = D.h.b[l === 'r' ? 'RightHand' : 'LeftHand'], G = D.dedos ||= {}, q = G[l] ||= ['middle', 'index', 'pinky'].map(n => D.h.sc.getObjectByName(`${n}_01_${l}`));
    if (q.some(e => !e)) return;
    const [m, i, p] = q.map(e => e.getWorldPosition(V3()));
    base(mB, m.sub(h.getWorldPosition(V3())), i.sub(p));
    q1.setFromRotationMatrix(base(mC, f, s).multiply(mB.transpose()));
    h.quaternion.copy(h.parent.getWorldQuaternion(q2).invert().multiply(q1.multiply(h.getWorldQuaternion(new T.Quaternion()))));
    h.updateMatrixWorld(true);
  }
  // en las manos: la derecha en el mango y la izquierda sujetando el tubo; con tus ojos, solo la derecha, estirada.
  // D: el cuerpo de apnea.js o buceo.js, ya colocado; h y p: hacia dónde
  function sujeta(D, h, p, mio) {
    const ojos = mio && S.cam === 1 && S.f < 5;
    if (ojos) {
      J.aB.set(-0.15, 1.93, 0.0); J.eB.set(-0.22, 1.66, 0.1);
      J.aF.set(0.28, 1.0, 0.1); J.eF.set(0.33, 1.2, 0.04);
    } else {
      J.aB.set(-0.08, 1.66, 0.24); J.eB.set(-0.33, 1.44, 0.17);
      J.aF.set(0.06, 1.8, 0.26); J.eF.set(0.24, 1.55, 0.2);
    }
    J.gB = 1;
    J.gF = 0.55;
    poseHuman(D.h, J);
    if (mio) cabeza(D, ojos);   // con tus ojos, la tuya no se ve
    if (!D.fus) { D.fus = new T.Mesh(gA, mat); D.o.add(D.fus); D.fus.frustumCulled = false; D.vara = new T.Mesh(entero, mat); D.o.add(D.vara); D.vara.frustumCulled = false; }
    D.o.updateMatrixWorld(true);
    const nud = D.h.knuckR || D.h.b.RightHand, c = Math.cos(p), pos = nud.getWorldPosition(V3()), W = V3(Math.sin(h) * c, Math.sin(p), Math.cos(h) * c);
    if (mio) W.copy(S.pez && S.f < 5 ? S.p : apunta()).sub(pos).normalize();   // con un pez en el cabo, hacia él
    // de pie sobre su eje: el mango siempre hacia abajo
    const z = V3(0, 1, 0).addScaledVector(W, -W.y).normalize(), x = V3().crossVectors(W, z).normalize();
    mano(D, 'r', V3().copy(W).addScaledVector(z, -0.12), z);
    nud.getWorldPosition(pos).addScaledVector(x, -0.026).addScaledVector(W, 0.012).addScaledVector(z, 0.07);   // el hueco del puño, en medio del mango
    if (!ojos) {   // la izquierda, por debajo del tubo
      const H = D.h, A = V3().copy(pos).addScaledVector(W, 0.2).addScaledVector(z, -0.05).addScaledVector(x, -0.02);
      H.root.worldToLocal(A);
      const M = V3().addVectors(J.sF, A).multiplyScalar(0.5), d = J.sF.distanceTo(A);
      J.aF.copy(A);
      J.eF.copy(M).addScaledVector(v1.set(0.75, -0.2, 0.6).normalize(), Math.sqrt(Math.max(0.0004, 0.072 - d * d / 4)));
      aimBone(H.b.LeftArm, H.b.LeftForeArm, J.eF);
      aimBone(H.b.LeftForeArm, H.b.LeftHand, J.aF);
      mano(D, 'l', V3().copy(W).addScaledVector(x, 0.35), V3().copy(x).multiplyScalar(-1));
    }
    q1.setFromRotationMatrix(new T.Matrix4().makeBasis(x, W, z));
    const suelto = mio && (S.f === 1 || S.f === 2 || S.f === 4);
    D.fus.visible = suelto;
    D.vara.visible = !suelto;
    for (const m of [D.fus, D.vara]) { m.quaternion.copy(D.o.getWorldQuaternion(q2).invert().multiply(q1)); m.position.copy(D.o.worldToLocal(u.copy(pos))); }
    if (mio) S.arma = { position: pos, quaternion: q1.clone() };
  }
  const cabeza = (D, no) => D.h.b.Head.scale.setScalar(no ? 0.001 : 1);
  const guarda = D => { if (D.fus && (D === APN.YO() || D === BUC.YO())) cabeza(D, false); if (D.fus) D.fus.visible = D.vara.visible = false; };
  function vuela(dt) {
    S.t += dt;
    if (S.sus > 0) S.sus -= dt;
    if (S.f === 1) {
      const l = VEL * dt, r = toca(S.p, S.d, l, 0.1), t = r ? r.e : l, s = AG.suelo(S.p.x, S.p.z);
      S.p.addScaledVector(S.d, t);
      S.an += t;
      if (r) { S.sus = 0.7; pesca(r); return; }
      if (S.an > LARGO || S.p.y < s || S.p.y > -0.3) { S.f = 2; S.t = 0; S.sus = 0.7; }   // hasta que se clava no se espantan
    } else if (S.f === 2 && S.t > 0.25) {
      const m = boca(u), l = m.distanceTo(S.p), v = (S.pez ? 3.2 : 10) * dt;
      if (l <= v + 0.1) recoge(); else S.p.addScaledVector(m.sub(S.p).normalize(), v);
    } else if (S.f === 3 && S.t > 0.7) S.f = 0;
    else if (S.f === 4) CAPTURA.lucha(dt, S.on);
    const fuera = S.f === 1 || S.f === 2 || S.f === 4;
    arpon.visible = cabo.visible = fuera;
    if (!fuera) return;
    if (S.f !== 1) S.d.lerp(w.copy(S.p).sub(boca(u)).normalize(), clamp(dt * 8, 0, 1)).normalize();
    arpon.quaternion.setFromUnitVectors(Y, S.d);
    arpon.position.copy(S.p).addScaledVector(S.d, -0.66);
    const P = cabo.geometry.attributes.position;
    boca(u);
    P.setXYZ(0, u.x, u.y, u.z);
    P.setXYZ(1, S.p.x - S.d.x * 1.2, S.p.y - S.d.y * 1.2, S.p.z - S.d.z * 1.2);
    P.needsUpdate = true;
    if (S.pez) CAPTURA.clavado();
  }
  // ---- quieto, los peces se confían: a la mitad de su ritmo, y a una cuarta parte si estás posado en el fondo
  function remansa(dt, o) {
    const q = o && Math.hypot(o.vx, o.vy, o.vz) < 0.45 && S.f !== 4, v = !q ? 1 : o.y < AG.suelo(o.x, o.z) + 1.6 ? 0.25 : 0.5;
    S.cal = lerp(S.cal || 1, v, amort(dt, v < S.cal ? 1.6 : 3));
    AG.ritmo(S.cal > 0.995 ? 1 : S.cal);
  }
  function letrero(t) {   // en vez de la cruz, qué está pasando
    mira.classList.add('txt');
    mira.style.left = mira.style.top = '';
    if (mira.lastChild.textContent !== t) mira.lastChild.textContent = t;
  }
  function cruz() {
    mira.classList.remove('txt');
    if (S.cam !== 3) { mira.style.left = mira.style.top = ''; return; }
    const m = apunta(), p = u.copy(c3).lerp(m, S.ve ? 1 : 0.42).project(camera);   // sin pez, a media distancia: más lejos se sale de la pantalla
    mira.style.left = clamp(50 + p.x * 50, 5, 95).toFixed(1) + '%';
    mira.style.top = clamp(50 - p.y * 50, 8, 92).toFixed(1) + '%';
  }
  let n = 0;
  // con tus ojos, el brazo está a un palmo de la cámara: lo cercano también se dibuja, o saldría cortado
  function lente(v) {
    if (v === lente.v || !v && !lente.v) return;
    lente.v = v;
    camera.near = v ? 0.05 : 0.25;
    camera.updateProjectionMatrix();
  }
  function tick(dt) {
    if (n++ % 10 === 0) {
      const c = cerca();
      bot.style.display = c ? 'block' : 'none';
      alli.visible = !tengo() && Math.hypot(camera.position.x - sx, camera.position.z - sz) < 90;
    }
    const o = va(), B = VID.V.mano === K && GAME.running && (APN.on.v ? APN : WK.ph === 'buzo' && BUC.on.m === 2 ? BUC : null), D = B && B.YO();
    remansa(dt, o);
    lente(!!o && S.cam === 1 && S.f < 5);
    if (mira.hidden !== !o) {
      mira.hidden = CAPTURA.bot.hidden = !o;
      if (!o) { dedo = null; dis.classList.remove('on'); }
    }
    const tira = o && S.f < 4;   // con un pez enganchado o en la mano no se dispara
    if (dis.hidden !== !tira) dis.hidden = !tira;
    if (S.pez && B && !o && S.f < 5) recoge();   // ha salido a la superficie, o se ha quedado sin aire, antes de cobrarlo
    if (S.f > 4 && D && D.o.visible) {
      arpon.visible = cabo.visible = false;
      if (S.f === 6) {
        guarda(D);
        CAPTURA.posa(D);
      } else {
        sujeta(D, B.on.cy, B.on.cp, !!o);
        CAPTURA.lleva(D, B.on.h);
      }
      if (S.f === 5) S.t += dt;
      if (o) letrero(S.t < 2.3 ? '' : 'SUBIENDO A ENSEÑARLO');   // cuando ya se ha ido el nombre del pez
      return;
    }
    if (o && D && D.o.visible) {
      sujeta(D, o.cy, o.cp, true);
      vuela(dt);
      if (!S.on) return;
      mira.classList.toggle('pez', S.ve && !S.f);
      if (S.f === 4 || S.pez) { letrero('¡LO TIENES! ESTÁ LUCHANDO'); return; }
      cruz();
      dis.classList.toggle('no', S.f > 0);
      if (n % 6 === 0) mira.lastChild.textContent = S.n ? `${S.n} ${S.n > 1 ? 'peces' : 'pez'} · ${S.kg.toFixed(1).replace('.', ',')} kg` : '';
      return;
    }
    if (APN.YO()) guarda(APN.YO());
    if (BUC.YO()) guarda(BUC.YO());
    if (S.f || arpon.visible) {
      if (S.pez) { S.pez.removeFromParent(); S.pez = null; }
      S.f = 0;
      arpon.visible = cabo.visible = false;
    }
  }
  return { S, K, PEZ, sitio: [sx, sz], tick, coge, va, dispara, arrastra: () => !!dedo, sujeta, guarda, toca, bancos };
})();
window.__FUS = FUSIL;
