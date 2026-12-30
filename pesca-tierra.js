'use strict';
// =====================================================================================
//  PESCAR DESDE EL ESPIGÓN: en el camino de los pescadores, en las piedras o en el dique, el botón PESCAR saca la caña, a pie.
//    Es la misma pesca que la de la barca (pesca.js): apuntas, LANZAR, ¡CLAVAR! cuando pica y RECOGER sin que se rompa el sedal. Los peces y los
//    récords son los mismos. En el camino hay siempre pescadores con su caña, su cubo y su caja.
//  F.st: 1 lista · 2 cargando · 3 en el aire · 4 esperando · 5 ¡pica! · 6 la pelea · 7 la foto
// =====================================================================================
const PESTI = (() => {
  const { EJE, INI, az } = ESPIGON, F = { st: 0, a: 0, t: 0, p: 0, fx: 0, fz: 0, ten: 0, k: 'dorada', kg: 1, D: 0, r: 8 }, S = { btn: false, cerca: null, n: 0, dicho: false };
  const v0 = V3(), acc = document.getElementById('pesAcc'), med = document.getElementById('pesMed');
  const agua = (x, z) => groundC(x, z) === G_.SEA && groundH(x, z) < -0.5 && ESPIGON.piedra(x, z) < -0.5 && !marAt(x, z);

  // =====================================================================================
  //  LA CAÑA, EL SEDAL Y EL CORCHO
  // =====================================================================================
  function aparejo(padre, color) {
    const rod = PES.cana(padre, color), G = new T.BufferGeometry();
    G.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(60), 3));
    const ln = new T.Line(G, new T.LineBasicMaterial({ color: 0xf2f6f8, transparent: true, opacity: 0.8 }));
    const bo = new T.Mesh(mergeParts([[new T.SphereGeometry(0.055, 14, 10), 0xe02f22, [0, 0.02, 0]], [new T.SphereGeometry(0.057, 14, 6, 0, TAU, Math.PI / 2, Math.PI / 2), 0xf7f7f3, [0, 0.02, 0]], [new T.CylinderGeometry(0.006, 0.006, 0.12, 6), 0xf2d021, [0, 0.11, 0]]]),
      MAT(0xffffff, 0.4, 0, { vertexColors: true }));
    ln.frustumCulled = false;
    scene.add(ln, bo);
    return { rod, ln, bo, ts: 0, st: 0, ve(si) { rod.m.visible = rod.r.visible = ln.visible = bo.visible = si; } };
  }
  // la postura y el sedal; o: el aparejo; f: cómo va la pesca; padre: el grupo del cuerpo, que mira a +Z
  function posa(o, f, padre, h, dt, t) {
    if (o.st !== f.st) {
      o.st = f.st;
      o.ts = 0;
    }
    o.ts += dt;
    const u = o.ts, w = 0.012 * Math.sin(t * 1.1 + (f.i || 0));
    let th = 0.75, b = 0.12, echa = 0, sube = 0;
    if (f.st === 2) [th, echa, sube] = [1.5 + 0.75 * Math.min(1, u / 0.4), -0.05, 0.22];
    else if (f.st === 3) {
      const k = Math.min(1, u / 0.22);
      [th, b, echa, sube] = [lerp(2.2, 0.5, k), 0.5 * Math.sin(Math.PI * k) + 0.1, 0.08 * k, 0.22 * (1 - k)];
    } else if (f.st === 4) th = 0.62;
    else if (f.st === 5) [th, b, echa] = [0.55, 0.5 + 0.25 * Math.sin(t * 17), 0.03];
    else if (f.st === 6) [th, b, echa, sube] = [0.98 + 0.1 * Math.sin(t * 1.3), 0.7 + 1.15 * f.ten + 0.06 * Math.sin(t * 19), -0.09 - 0.08 * f.ten, 0.03];
    o.th = lerp(o.th ?? th, th, clamp(dt * (f.st === 3 ? 26 : 9), 0, 1));
    o.b = lerp(o.b ?? b, b, clamp(dt * 10, 0, 1));
    o.e = lerp(o.e || 0, echa, clamp(dt * 6, 0, 1));
    poseWalk(STILL, h, 'kite', t);
    J.fF.x += 0.07;
    J.fB.x -= 0.07;
    J.toeF.x += 0.09;
    J.toeB.x -= 0.09;
    for (const k of ['ch', 'hd', 'sF', 'sB']) {
      J[k].x += w;
      J[k].z += o.e;
    }
    J.gF = J.gB = 1;
    if (f.st === 7) {   // la foto, con el pez en brazos
      for (const [M, E, s] of [[J.aF, J.eF, 1], [J.aB, J.eB, -1]]) {
        M.set(s * 0.27, 1.13, 0.4);
        E.set(s * 0.34, 1.05, 0.12);
      }
      J.gF = J.gB = 0.4;
      o.ve(false);
      return;
    }
    const hz = 0.36, gy = 1.02 + sube, c = Math.cos(o.th), s = Math.sin(o.th), r = f.st === 6 && f.reel ? 0.035 * Math.sin(t * 16) : 0;
    o.ve(true);
    o.rod.pon(0.02, gy - s * 0.2, hz - c * 0.2, o.th, 0, o.b);
    J.aB.set(0, gy + s * 0.12, hz + c * 0.12);
    J.aF.set(0.07 + r, gy - s * 0.12 + Math.abs(r), hz - c * 0.12);
    J.eF.set(0.36, 1.02, 0.08);
    J.eB.set(-0.35, 1.06, 0.12);
    v0.copy(o.rod.tip);
    padre.localToWorld(v0);
    let x = v0.x + 0.02, y = v0.y - 0.55, z = v0.z;
    if (f.st === 3) {
      const k = clamp(u / 1.05 - 0.1, 0, 1);
      [x, y, z] = [lerp(v0.x, f.fx, k), lerp(v0.y, 0, k * k) + Math.sin(Math.PI * k) * 3.2, lerp(v0.z, f.fz, k)];
    } else if (f.st >= 4) [x, y, z] = [f.fx, surfaceH(f.fx, f.fz, t) + (f.st === 4 ? 0.02 - 0.16 * (f.dip || 0) : f.st === 5 ? -0.12 : f.py || 0), f.fz];
    const L = o.ln.geometry.attributes.position, D = Math.hypot(x - v0.x, z - v0.z), cae = (f.st >= 5 ? 0.03 : f.st === 3 ? 0.4 : 0.9) * Math.min(1, D / 14);
    for (let i = 0; i < 20; i++) {
      const k = i / 19;
      L.setXYZ(i, lerp(v0.x, x, k), lerp(v0.y, y, k) - cae * Math.sin(Math.PI * k), lerp(v0.z, z, k));
    }
    L.needsUpdate = true;
    o.bo.visible = f.st !== 6;
    o.bo.position.set(x, y, z);
    o.bo.rotation.set(0.25 * Math.sin(t * 1.7), 0, 0.2 * Math.sin(t * 2.1));
  }

  // =====================================================================================
  //  TÚ
  // =====================================================================================
  let mio = null, fish = null;
  function sitio() {   // hacia dónde hay agua desde aquí, y a cuántos metros empieza
    const n = ESPIGON.nombre(R.x, R.z);
    if (n === 'LAS CUCAÑAS' || !n && groundC(R.x, R.z) !== G_.ROCK || marAt(R.x, R.z)) return null;
    for (const k of [0, 0.35, -0.35, 0.75, -0.75, 1.2, -1.2]) for (let r = 1; r < 20; r += 1) {
      const c = Math.cos(R.h + k), s = Math.sin(R.h + k);
      if (agua(R.x + c * r, R.z + s * r)) {
        if (agua(R.x + c * (r + 7), R.z + s * (r + 7))) return { h: R.h + k, r };
        break;
      }
    }
    return null;
  }
  const btn = document.createElement('button');
  btn.id = 'bPti';
  btn.hidden = true;
  document.body.append(btn);
  {
    const s = document.createElement('style');
    s.textContent = `#bPti { position: fixed; z-index: 4; left: 50%; transform: translateX(-50%); bottom: calc(150px + env(safe-area-inset-bottom)); padding: 13px 20px; border-radius: 30px; border: 2.5px solid #fff; background: rgba(16,110,130,.94); color: #fff;
      font: 900 15px/1 system-ui, sans-serif; letter-spacing: .04em; pointer-events: auto; touch-action: none; } #bPti[hidden], body:not(.jugando) #bPti { display: none; } #bPti.g { top: calc(10px + env(safe-area-inset-top)); bottom: auto; font-size: 12px; background: rgba(10,25,36,.7); }
      @media (max-width: 520px) and (orientation: portrait) { #bPti { bottom: calc(385px + env(safe-area-inset-bottom)); } #bPti.g { top: calc(110px + env(safe-area-inset-top)); } }`;
    document.head.appendChild(s);
  }
  const TX = ['', 'LANZAR', '¡SUELTA!', '…', 'RECOGER', '¡CLAVAR!', 'RECOGER<br>SEDAL', 'SEGUIR'], on = () => WK.ph === 'pescatierra';
  function tecla() {
    const v = on();
    acc.hidden = !v;
    acc.innerHTML = TX[F.st];
    acc.classList.toggle('ya', F.st === 5);
    med.hidden = !v || F.st !== 2 && F.st !== 6;
    for (const c of ['pes', 'pesca']) document.body.classList.toggle(c, v);
    btn.classList.toggle('g', v);
  }
  const st = n => {
    F.st = n;
    F.t = 0;
    if (n < 5 && fish) fish.visible = false;
    tecla();
  };
  function saca() {
    const q = sitio();
    if (!q || WK.ph !== 'free' || R.state !== 'walk') return;
    Object.assign(F, { a: q.h, a0: q.h, r: q.r, btn: false });
    R.h = q.h;
    Object.assign(WK, { sp: 0, cr: 0, near: false, car: false, item: null, press: true, pe: true, mix: 1, cy: q.h, cp: 0.2, look: null });
    if (!mio) mio = aparejo(body, 0x7a1f22);
    setPh('pescatierra');
    st(1);
    say('CAÑA LISTA<small>izquierda, apuntas · mantén pulsado LANZAR y suelta</small>', 'info', 3.4);
  }
  function quita() {   // recoge los trastos
    if (mio) mio.ve(false);
    if (fish) fish.visible = false;
    F.st = 0;
    F.btn = false;
    tecla();
  }
  function guarda() {
    setPh('free');
    WK.press = WK.pe = true;
    WK.look = null;
    quita();
  }
  btn.addEventListener('click', () => {
    if (GAME.paused) return;
    if (on()) guarda();
    else saca();
  });
  const soltado = (w, s) => {
    say(w + '<small>' + s + '</small>', 'fall', 2.2);
    st(1);
    F.ten = 0;
  };
  const kgs = v => v.toLocaleString('es-ES', { maximumFractionDigits: 1 }) + ' kg';
  function pulsa_(d) {   // el botón redondo: baja (true) y sube (false)
    if (!on() || GAME.paused) return;
    F.btn = d;
    if (d && F.st === 1) {
      F.p = 0;
      F.pd = 1;
      st(2);
    } else if (!d && F.st === 2) {
      const k = F.r + 4 + 24 * F.p;
      F.fx = R.x + Math.cos(F.a) * k;
      F.fz = R.z + Math.sin(F.a) * k;
      sfxBurst(0.35, 1800, 500, 0.12);
      st(3);
    } else if (d && F.st === 4 && F.t > 0.4) st(1);
    else if (d && F.st === 5) {
      Object.assign(F, { D: Math.hypot(F.fx - R.x, F.fz - R.z), pa: Math.atan2(F.fz - R.z, F.fx - R.x), ten: 0.3, vig: 1, run: 0, over: 0, slack: 0, sd: Math.random() < 0.5 ? 1 : -1, jt: 1.2 });
      st(6);
      sfxThump(90, 0.4, 0.3);
      say('¡CLAVADA!<small>mantén pulsado para recoger; si la tensión se pone roja, suelta</small>', 'clean', 3);
    } else if (d && F.st === 7 && F.t > 1.2) st(1);
  }
  acc.addEventListener('pointerdown', () => pulsa_(true));
  for (const n of ['pointerup', 'pointercancel']) acc.addEventListener(n, () => pulsa_(false));
  addEventListener('keydown', e => {
    if (e.repeat || !on() || e.target.closest('input')) return;
    if (e.code === 'Space') {
      e.preventDefault();
      pulsa_(true);
    } else if (e.code === 'KeyT') guarda();
  });
  addEventListener('keyup', e => { if (e.code === 'Space') pulsa_(false); });
  function chapo(L) {
    const y = surfaceH(F.fx, F.fz, GAME.t);
    for (let i = 0; i < 40 * Math.min(1.5, L + 0.3); i++) {
      const a = Math.random() * TAU, v = rnd(0.4, 2.4) * (0.5 + L * 0.6);
      emit(F.fx, y + 0.06, F.fz, Math.cos(a) * v, rnd(1.2, 4) * Math.sqrt(L), Math.sin(a) * v, rnd(0.07, 0.2) * (0.5 + L * 0.5), rnd(0.5, 0.9));
    }
    sfxSplash(clamp(0.25 + L * 0.35, 0, 1));
  }
  function pica(dt) {   // con el cebo en el agua, y el pez a la vista
    if (F.st === 4) {
      F.dip = 0;
      for (const d of F.dips) if (F.t > d && F.t < d + 0.35) F.dip = Math.sin((F.t - d) / 0.35 * Math.PI);
      if (F.t < F.w) return;
      Object.assign(F, { py: -0.5, vy: 0, h0: Math.random() * TAU, bx: F.fx, bz: F.fz });
      st(5);
      sfxSplash(0.5);
      if (navigator.vibrate) navigator.vibrate([60, 40, 120]);
      say('¡PICA!<small>¡dale a CLAVAR!</small>', 'fall', 2);
      return;
    }
    const E = PES.ESP[F.k], u = F.t, k = clamp(u / 0.9, 0, 1), r = k < 1 ? 1.5 * E.L * (k - 0.5) : 0.55 * E.L, a = F.h0 + Math.max(0, u - 0.9) * 3.4;
    F.py = k < 1 ? -0.35 * E.L + (0.95 * E.L + 0.35) * Math.sin(Math.PI * k) : -0.03 * E.L;
    F.vy = k < 1 ? 3.2 * Math.cos(Math.PI * k) : 0;
    F.fx = F.bx + Math.cos(a) * r;
    F.fz = F.bz + Math.sin(a) * r;
    if (u - dt < 0.86 && u >= 0.86 || u - dt < 0.08 && u >= 0.08) chapo(E.L);
    if (u > 3.4) soltado('SE HA IDO', 'era ' + E.art.toLowerCase() + ' ' + E.n.toLowerCase() + ' · clava en cuanto pique');
  }
  function pelea(dt) {
    const E = PES.ESP[F.k], kg = (F.kg - E.kg[0]) / (E.kg[1] - E.kg[0]), dura = E.pull * (0.85 + 0.4 * kg), re = F.reel = F.btn;
    F.jt -= dt;
    F.run = Math.max(0, F.run - dt);
    if (F.jt < 0) {
      F.jt = rnd(1.8, 3.6);
      F.sd = Math.random() < 0.5 ? 1 : -1;
      if (Math.random() < E.jump * (0.4 + 0.6 * F.vig) && F.py < 0.05) {
        F.vy = rnd(3.4, 4.6);
        chapo(E.L);
      } else if (Math.random() < 0.55 + 0.3 * F.vig) F.run = rnd(0.9, 1.7);
    }
    const tira = dura * (0.35 + 0.65 * F.vig) * (F.run ? 2.1 : 1);
    F.ten = clamp(F.ten + (re ? 0.08 + tira * 0.52 : -0.75 + tira * 0.5) * dt, 0, 1.02);
    const vel = re ? lerp(4.2, 1.7, F.ten) * (F.run ? 0.3 : 1) - tira * 1.5 : -tira * (F.run ? E.vel * 0.4 : 1.6);
    F.D = clamp(F.D - vel * dt, F.r + 0.5, E.far + F.r + 14);
    F.vig = Math.max(0.12, F.vig - dt * (re ? 0.1 : 0.05) / (0.6 + dura));
    if (Math.random() < dt * (re ? 16 : F.run ? 26 : 0)) sfxBurst(0.03, re ? 1500 + 500 * Math.random() : 2600, 1400, 0.07);
    F.pa += F.sd * dt * (F.run ? 1 : 0.45) * E.vel / Math.max(9, F.D * 2.2);
    if (Math.abs(angDiff(F.a0, F.pa)) > 0.7) F.sd = Math.sign(angDiff(F.pa, F.a0));
    const x = R.x + Math.cos(F.pa) * F.D, z = R.z + Math.sin(F.pa) * F.D;
    if (agua(x, z) || F.D < F.r + 4) [F.fx, F.fz] = [x, z];
    else F.sd *= -1;
    if (F.vy || F.py > 0) {
      F.vy -= 9.8 * dt;
      F.py += F.vy * dt;
      if (F.py < -0.05 && F.vy < 0) {
        F.py = -0.05;
        F.vy = 0;
        chapo(E.L);
      }
    } else F.py = lerp(F.py, (F.run ? -0.08 : 0.03) * E.L, clamp(dt * 4, 0, 1));
    F.a = F.pa;
    F.over = F.ten > 0.985 ? F.over + dt : Math.max(0, F.over - dt * 2);
    F.slack = F.ten < 0.02 ? F.slack + dt : 0;
    if (F.over > 0.55) return soltado('¡SE HA ROTO EL SEDAL!', 'era ' + E.art.toLowerCase() + ' ' + E.n.toLowerCase() + ' de ' + kgs(F.kg) + ' · suelta cuando se ponga rojo');
    if (F.slack > 3.2) return soltado('SE HA SOLTADO', 'no dejes el sedal flojo tanto rato');
    if (F.D < F.r + 1.2) captura();
  }
  function captura() {
    const E = PES.ESP[F.k], pts = Math.round(E.pts + E.uni * F.kg), SAC = PES.SAC(), q = SAC[F.k] = SAC[F.k] || { n: 0, max: 0 }, rec = F.kg > q.max && q.n > 0;
    q.n++;
    q.max = Math.max(q.max, F.kg);
    try { localStorage.setItem('beach-pesca', JSON.stringify(SAC)); } catch (e) { S.dicho = true; }
    R.score += pts;
    chapo(E.L * 0.6);
    F.a = F.a0;
    st(7);
    F.ten = 0;
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => sfxThump(f, 0.14, 0.25), i * 110));
    say('¡' + E.art + ' ' + E.n + ' DE ' + kgs(F.kg).toUpperCase() + '!<small>+' + pts + ' puntos' + (rec ? ' · ¡TU RÉCORD!' : '') + ' · llevas ' + q.n + '</small>', 'clean', 5);
  }
  function paso(dt) {
    F.t += dt;
    WK.t += dt;
    const k = IN.kb, ix = clamp(IN.L.x + (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), -1, 1);
    WK.pe = WK.press = true;
    Object.assign(R, { v: 0, turn: 0, yr: 0, yaw: Math.PI / 2, y: Math.max(PISA(R.x, R.z), -1) });
    RIDER.pos.set(R.x, 0, R.z);
    RIDER.vel.set(0, 0, 0);
    RIDER.state = 'walk';
    if (F.st < 3 && Math.abs(ix) > 0.1) F.a = F.a0 + clamp(F.a - F.a0 + ix * 1.1 * dt, -0.9, 0.9);
    R.h += angDiff(R.h, F.a) * clamp(dt * 6, 0, 1);
    WK.cy = R.h;
    if (F.st === 2) {
      F.p += F.pd * dt * 0.85;
      if (F.p > 1 || F.p < 0) {
        F.p = clamp(F.p, 0, 1);
        F.pd *= -1;
      }
    } else if (F.st === 3 && F.t > 1.15) {
      if (!agua(F.fx, F.fz)) return soltado('AHÍ NO HAY AGUA', 'apunta hacia el mar');
      sfxSplash(0.12);
      F.k = Math.random() < 0.78 ? 'dorada' : 'llampuga';
      const [a, b] = PES.ESP[F.k].kg;
      F.kg = Math.round((a + (b - a) * Math.random() ** 1.8) * 10) / 10;
      F.w = rnd(3, 7.5);
      F.dips = [F.w - rnd(1.6, 2.6), F.w - rnd(0.7, 1.2)];
      F.py = 0;
      PES.dame(F.k, 'yo');
      st(4);
    } else if (F.st === 4 || F.st === 5) pica(dt);
    else if (F.st === 6) pelea(dt);
    else if (F.st === 7 && F.t > 7) st(1);
    if (med.hidden) return;
    const f = F.st === 2, v = f ? F.p : F.ten, i = med.querySelector('i');
    med.querySelector('b').textContent = f ? 'FUERZA' : (F.run ? '¡TIRA! ' : 'TENSIÓN · ') + Math.max(0, F.D - F.r).toFixed(0) + ' m';
    i.style.width = (v * 100).toFixed(0) + '%';
    i.style.background = f ? '#4fc3f0' : v > 0.8 ? '#e02618' : v > 0.55 ? '#f0b323' : '#35c46a';
  }
  function pon(t) {
    const dt = clamp(t - wkLast, 0, 0.05);
    wkLast = t;
    riderRoot.position.set(R.x, R.y + 0.03, R.z);
    riderRoot.rotation.set(0, -R.h, 0);
    inner.position.y = -0.9;
    trick.rotation.set(0, 0, 0);
    body.rotation.y = Math.PI / 2;
    bodyLie(body, 0);
    riderRoot.updateMatrixWorld(true);
    if (HUMAN) posa(mio, F, body, HUMAN, dt, t);
    if (F.st >= 5) {   // el pez: en el agua, o en brazos
      const p = PES.dame(F.k, 'yo'), E = PES.ESP[F.k];
      if (fish && fish !== p) fish.visible = false;
      fish = p;
      p.visible = true;
      p.scale.setScalar(PES.tam(F.k, F.kg));
      if (F.st === 7) {
        body.localToWorld(v0.set(0, 1.2 + 0.01 * Math.sin(t * 2), 0.44));
        p.position.copy(v0);
        p.rotation.set(0, -R.h, 0.08 * Math.sin(t * 1.6), 'YXZ');
      } else {
        const y = surfaceH(F.fx, F.fz, t), dx = F.fx - (F.lx ?? F.fx), dz = F.fz - (F.lz ?? F.fz);
        F.lx = F.fx;
        F.lz = F.fz;
        if (Math.hypot(dx, dz) > 0.002) F.fh = (F.fh ?? 0) + angDiff(F.fh ?? 0, Math.atan2(dx, dz)) * clamp(dt * 7, 0, 1);
        p.position.set(F.fx, y + F.py, F.fz);
        p.rotation.set(-clamp((F.vy || 0) * 0.16, -0.9, 0.9), F.fh ?? 0, 0.18 * Math.sin(t * 5), 'YXZ');
        if (F.py < 0.15 && Math.random() < dt * 14) emit(F.fx + rnd(-0.2, 0.2), y + 0.05, F.fz + rnd(-0.2, 0.2), rnd(-1, 1) * E.L, rnd(0.6, 2) * Math.sqrt(E.L), rnd(-1, 1) * E.L, 0.1, 0.6);
      }
    }
    placeGear(dt);
    if (HUMAN) poseHuman(HUMAN, J);
  }
  function camara(dt) {
    const alto = camera.aspect < 1, want = wkT.a, look = wkT.b, t = GAME.t, c = Math.cos(R.h), s = Math.sin(R.h);
    let fov = alto ? 72 : 60, k = 5;
    if (F.st === 5) {   // la picada, de cerca
      const l = 1.2 + PES.ESP[F.k].L, q = Math.atan2(F.bz - R.z, F.bx - R.x) + 0.75, y = surfaceH(F.bx, F.bz, t);
      want.set(F.bx - Math.cos(q) * l, y + 0.55, F.bz - Math.sin(q) * l);
      look.set(F.bx, y + 0.15 + Math.max(0, F.py) * 0.5, F.bz);
      fov = alto ? 58 : 46;
      k = 60;
    } else if (F.st === 6) {   // la pelea: desde detrás del pez, con el pescador al fondo
      const dx = (F.fx - R.x) / F.D, dz = (F.fz - R.z) / F.D, l = 2.4, y = surfaceH(F.fx, F.fz, t);
      want.set(F.fx + dx * l - dz * 1.3, y + 1, F.fz + dz * l + dx * 1.3);
      look.set(lerp(F.fx, R.x, 0.16), lerp(y + 0.2, R.y + 1.3, 0.24), lerp(F.fz, R.z, 0.16));
      k = 6;
    } else if (F.st === 7) {
      want.set(R.x + Math.cos(R.h + 0.35) * 2.4, R.y + 1.5, R.z + Math.sin(R.h + 0.35) * 2.4);
      look.set(R.x + c * 0.2, R.y + 1.2, R.z + s * 0.2);
      fov = alto ? 58 : 46;
      k = 9;
    } else {
      const l = alto ? 4.4 : 3.6, m = F.st === 4 || F.st === 3 ? 0.6 : 0;
      want.set(R.x - c * l - s * 0.95, R.y + 2.35, R.z - s * l + c * 0.95);
      look.set(lerp(R.x + c * 9, F.fx, m), lerp(R.y + 0.4, 0.4, m), lerp(R.z + s * 9, F.fz, m));
    }
    if (S.cam !== F.st && (F.st >= 5 || S.cam >= 5)) {   // de un plano a otro, de golpe
      CAM.pos.copy(want);
      WK.look = null;
    }
    S.cam = F.st;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    CAM.pos.lerp(want, amort(dt, k));
    CAM.pos.y = Math.max(CAM.pos.y, surfaceH(CAM.pos.x, CAM.pos.z, t) + 0.3, PISA(CAM.pos.x, CAM.pos.z) + 0.3);
    WK.look = (WK.look || look.clone()).lerp(look, amort(dt, 8));
    camera.position.copy(CAM.pos);
    camera.lookAt(WK.look);
  }

  // =====================================================================================
  //  LOS PESCADORES DE SIEMPRE
  // =====================================================================================
  const QUIEN = [
    { top: [0.09, 0.16, 0.1], bot: [0.05, 0.05, 0.06], face: 'pol2', src: 'leo', gorra: 0x6d6a48, sz: [1.05, 1] }, { top: [0.5, 0.52, 0.55], bot: [0.03, 0.05, 0.11], face: 'soc', src: 'kai', hair: [0.3, 0.28, 0.26], sz: [1.08, 0.98] },
    { top: [0.35, 0.05, 0.04], bot: [0.12, 0.1, 0.07], face: 'pol4', src: 'leo', gorra: 0x20262c, sz: [1, 1.01] }, { top: [0.02, 0.14, 0.32], bot: [0.07, 0.07, 0.075], face: 'kai', src: 'kai', hair: [0.05, 0.035, 0.025], sz: [1, 1] },
    { top: [0.7, 0.66, 0.55], bot: [0.09, 0.1, 0.06], face: 'pol1', src: 'leo', gorra: 0xc9bf9e, sz: [1.02, 0.97] }];
  const FIG = [], PUESTO = QUIEN.slice(0, IS_MOBILE ? 3 : 5).map((w, i) => {
    const d = INI + 84 + i * 31, [x, z] = EJE.en(d, 11.35), [a, b] = EJE.en(d, 14);
    return { w: { k: 'bot', x, z, h: Math.atan2(b - z, a - x), ...w }, d, h: Math.atan2(b - z, a - x) };
  });
  {   // sus trastos: el cubo, la caja y una silla plegable
    const P = [];
    PUESTO.forEach((p, i) => {
      const at = (d, v, y) => {
        const [x, z] = EJE.en(p.d + d, v);
        return [x, ESPIGON.CAMINO + y, z];
      };
      P.push([new T.CylinderGeometry(0.16, 0.125, 0.3, 18, 1, true), [0xf0f0ec, 0x2a6fb8, 0xd8322a][i % 3], at(0.75, 11.7, 0.15)], [new T.CylinderGeometry(0.15, 0.15, 0.01, 18), 0x3d6a7a, at(0.75, 11.7, 0.24)], [new T.TorusGeometry(0.16, 0.008, 6, 20), 0xdedede, at(0.75, 11.7, 0.3), [Math.PI / 2, 0, 0]],
        [new T.BoxGeometry(0.44, 0.24, 0.26), [0x2f5d3a, 0x3a4148, 0xb5482a][i % 3], at(1.25, 11.2, 0.13), [0, i, 0]], [new T.BoxGeometry(0.46, 0.05, 0.28), 0xd9d6cc, at(1.25, 11.2, 0.27), [0, i, 0]]);
      for (const s of [-1, 1]) for (const r of [-0.5, 0.5]) P.push([new T.CylinderGeometry(0.012, 0.012, 0.62, 7), 0xb8bdc0, at(-1.1 + s * 0.2, 11.1, 0.25), [r, -p.h, 0]]);
      P.push([new T.BoxGeometry(0.42, 0.025, 0.36), [0x2a4f86, 0x7a2a2a, 0x3a5a3a][i % 3], at(-1.1, 11.1, 0.46), [0, -p.h, 0]]);
      OBST.push([...EJE.en(p.d, 11.35), 0.25], [...EJE.en(p.d - 1.1, 11.1), 0.25], [...EJE.en(p.d + 1.25, 11.2), 0.25]);
    });
    const m = new T.Mesh(mergeParts(P), MAT(0xffffff, 0.7, 0, { vertexColors: true, side: T.DoubleSide }));
    m.castShadow = m.receiveShadow = true;
    world.add(m);
    ESPDIB.TROZOS.push([m, 2680, -190, 420]);
  }
  function faena(f, t) {   // lo que hace cada uno: espera, le pica y recoge, y vuelta a lanzar
    const q = f.pe, u = (t + f.i * 11) % 38, d = 21 + 5 * az(f.i, 121), a = f.h0 + 0.18 * Math.sin(f.i * 3.1);
    q.st = u < 1.6 ? 1 : u < 2.6 ? 2 : u < 3.8 ? 3 : u < 30 ? 4 : u < 37 ? 6 : 1;
    const D = q.st === 6 ? lerp(d, 13, (u - 30) / 7) : d;
    q.fx = f.x + Math.cos(a) * D;
    q.fz = f.z + Math.sin(a) * D;
    q.dip = u > 27 && u < 30 ? Math.max(0, Math.sin(u * 7)) : 0;
    q.ten = 0.35 + 0.2 * Math.sin(t * 2.1);
    q.reel = true;
  }
  let esp = 0;
  function tick(dt, t) {
    if (!on() && F.st) quita();
    if (++S.n % 8 === 0) {
      const q = on() ? 'GUARDAR LA CAÑA' : WK.ph === 'free' && R.state === 'walk' && GAME.running && sitio() ? 'PESCAR' : '';
      if (btn.hidden !== !q) btn.hidden = !q;
      if (q && btn.textContent !== q) btn.textContent = q;
    }
    const cx = camera.position.x, cz = camera.position.z;
    if (FIG.length < PUESTO.length && Math.hypot(cx - PUESTO[2].w.x, cz - PUESTO[2].w.z) < 190 && (esp -= dt) < 0) {
      esp = 0.4;
      const p = PUESTO[FIG.length], f = psBuild(p.w);
      if (f) {
        Object.assign(f, { i: FIG.length, h0: p.h, a: p.h, pe: { st: 1, i: FIG.length } });
        f.ap = aparejo(f.body, [0x1c2a4a, 0x1f5a3a, 0x2b2d30][f.i % 3]);
        f.pose = (g, h, T_) => posa(g.ap, g.pe, g.body, h, Math.min(0.05, g.dt), T_);
        FIG.push(f);
      }
    }
    for (const f of FIG) {
      const d = Math.hypot(cx - f.x, cz - f.z), ve = d < 150;
      if (f.inn.visible !== ve) {
        f.inn.visible = ve;
        f.ap.ve(ve);
      }
      if (!ve) continue;
      f.dt = dt;
      faena(f, t);
      f.inn.updateMatrixWorld(true);
      psPose(f, dt, t);
    }
  }
  return { F, S, sitio, saca, guarda, paso, pon, camara, tick, pulsa: pulsa_, FIG, captura };
})();
window.__PTI = PESTI;
ACT.pescatierra = {   // su ficha (actividades.js)
  paso: PESTI.paso, pon: PESTI.pon, camara: PESTI.camara, mando: 'APUNTAR', musica: 'sup', sinMaterial: true,
  marcador() {
    $('spd').innerHTML = ['', 'APUNTA Y LANZA', 'CARGANDO', 'LANZANDO', 'ESPERANDO', '¡PICA!', '¡EN EL ANZUELO!', '¡BUENA PIEZA!'][PESTI.F.st];
    puntos();
  },
};
