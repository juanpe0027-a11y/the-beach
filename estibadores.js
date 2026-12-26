'use strict';
// =====================================================================================
//  LA GENTE DEL MUELLE: estibadores con cuerpo que trabajan poco a poco. Unos llevan cajas de un palé a otro, otro hace señas a la grúa, otro barre
//  y otro apunta. Se choca con ellos, y se les puede pegar, saludar y detener como a los del paseo (pelea.js, con f.ps).
//  LAS CAJAS: también las coges tú. Se llevan andando, y se dejan en un palé o en el suelo. Van en st.cj quien lleva una (para que la vean los demás).
//  Las grúas que nadie lleva las manejan ellos: gruas.js (oficio)
// =====================================================================================
const ESTIB = (() => {
  const { g, Y, mundo } = MUELLE, W = (u, v) => mundo(u, v), V1 = V3();
  const giro = Math.atan2(W(1, 0)[1] - W(0, 0)[1], W(1, 0)[0] - W(0, 0)[0]);   // hacia dónde apunta +u en el mapa

  // =====================================================================================
  //  LAS CAJAS Y SUS PALÉS
  // =====================================================================================
  const AN = 0.56, AL = 0.4, FO = 0.42, N = 20, OE = MUELLE.OESTE, PIL = [[-41, -23], [-31.5, -25.5], [24, -23.5], [33, -25], [OE - 6, -13], [OE + 5, -15.5]].map(([u, v]) => ({ u, v, p: W(u, v), l: [] }));
  const tex = canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#c39560';
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(90,60,25,.18)';
    for (let i = 0; i < 26; i++) c.fillRect(0, i * 5, w, 1);
    c.fillStyle = 'rgba(232,214,170,.75)';
    c.fillRect(0, h * 0.42, w, h * 0.16);
    c.fillStyle = '#5b3d1c';
    c.fillRect(w * 0.66, h * 0.68, w * 0.24, h * 0.2);
    c.strokeStyle = 'rgba(70,44,16,.8)';
    c.lineWidth = 3;
    c.strokeRect(1, 1, w - 2, h - 2);
  });
  const im = new T.InstancedMesh(new T.BoxGeometry(AN, AL, FO), MAT(0xffffff, 0.9, 0, { map: tex }), N), Q = new T.Object3D();
  im.castShadow = im.receiveShadow = true;
  im.frustumCulled = false;
  scene.add(im);
  const C = Array.from({ length: N }, (_, i) => ({ i, x: 0, y: 0, z: 0, h: 0, pil: null, de: null }));   // pil: en qué palé; de: quién la lleva
  for (const q of PIL) {   // los palés, de madera
    const P = [];
    for (const v of [-0.5, -0.25, 0, 0.25, 0.5]) P.push([new T.BoxGeometry(1.9, 0.03, 0.17), 0xb58a52, [0, 0.13, v]]);
    for (const x of [-0.85, 0, 0.85]) P.push([new T.BoxGeometry(0.12, 0.1, 1.15), 0x94703f, [x, 0.06, 0]]);
    MUELLE.pon(P, g).position.set(q.u, Y, q.v);
    q.ob = [0, 0, 0].map((_, k) => Object.assign([...W(q.u + (k - 1) * 0.6, q.v), 0.42], { cg: true }));
    OBST.push(...q.ob);
  }
  const hueco = (q, k) => {   // el sitio número k de un palé: tres a lo largo, y se van apilando
    const [x, z] = W(q.u + ((k % 3) - 1) * 0.62, q.v);
    return [x, Y + 0.145 + AL / 2 + Math.floor(k / 3) * (AL + 0.005), z];
  };
  function apila(c, q) {
    [c.x, c.y, c.z] = hueco(q, q.l.length);
    Object.assign(c, { h: giro + ((c.i * 7) % 5 - 2) * 0.03, pil: q, de: null });
    q.l.push(c);
  }
  C.forEach((c, i) => apila(c, PIL[i < 8 ? 0 : i < 14 ? 2 : 4]));
  function coge(c, quien) {
    if (c.pil) c.pil.l.splice(c.pil.l.indexOf(c), 1);
    Object.assign(c, { pil: null, de: quien });
  }
  function alSuelo(c, x, z, h) {
    Object.assign(c, { x, z, y: Math.max(groundH(x, z), Y - 3) + AL / 2, h, pil: null, de: null, t0: GAME.t });
  }

  // =====================================================================================
  //  LA GENTE. of: su oficio; d: su cara; r: sus sitios
  // =====================================================================================
  const GENTE_ = [
    { of: 'caja', cara: 'leo', casco: 0xf2c21a, r: [0, 1] }, { of: 'caja', fuerte: 1, cara: 'pol3', r: [2, 3] }, { of: 'sena', cara: 'pol2', casco: 0xf4f3ee, r: [[2, -19.6], [-6, -20.5]] },
    { of: 'apunta', cara: 'soc', casco: 0xf4f3ee, r: [[-38, -7.6], [-15, -21.5], [8, -7.6], [26, -20]] }, { of: 'caja', cara: 'kai', casco: 0x2f6fae, r: [0, 1] }, { of: 'barre', cara: 'pol1', casco: 0xf2c21a, r: [[-60, -17], [-50, -17.5], [-49, -21], [-60, -20.6]] },
  ].slice(0, FLOJO ? 3 : IS_MOBILE ? 4 : 6).concat([   // z: los del barco del oeste
    { z: 1, of: 'caja', cara: 'pol1', casco: 0xf4f3ee, r: [4, 5] }, { z: 1, of: 'sena', cara: 'kai', casco: 0xf2c21a, r: [[OE + 12, -19.2], [OE - 34, -19.4]] },
    { z: 1, of: 'apunta', cara: 'leo', casco: 0x2f6fae, r: [[OE - 12, -7.6], [OE + 36, -7.6]] }, { z: 1, of: 'caja', cara: 'pol2', casco: 0xf2c21a, r: [4, 5] },
  ].slice(0, FLOJO ? 1 : IS_MOBILE ? 2 : 4)), CEN = [PIL[1].p, W(OE, -14)];
  const FIG = [], DICE = ['¡Buenas!', '¡Cuidado con la grúa!', '¡Ojo con los camiones!', 'Aquí se trabaja, ¿eh?', '¿Echas una mano?'];
  function pose(f, h, t) {
    if (f.of === 'sena' && !f.sp) {
      const s = Math.sin(t * 2.2), k = Math.sin(t * 0.35) > -0.3 ? 1 : 0;
      f.br = lerp(f.br || 0, k, 0.08);
      J.aF.lerp(V1.set(0.42, 1.78 + 0.1 * s, 0.22), f.br);
      J.eF.lerp(V1.set(0.42, 1.46, 0.1), f.br);
    } else if (f.of === 'barre' && f.sp < 0.7) {
      const s = Math.sin(t * 2.4) * 0.16;
      J.aF.set(0.1 + s * 0.5, 1.12, 0.3);
      J.aB.set(-0.02 + s, 0.86, 0.42);
      J.eF.lerpVectors(J.sF, J.aF, 0.5).x += 0.14;
      J.eB.lerpVectors(J.sB, J.aB, 0.5).x -= 0.14;
      J.gF = J.gB = 1;
      f.ap.rotation.set(-0.42 - Math.abs(s) * 0.3, 0, s * 1.6);
      f.ap.position.set(0.04 + s * 0.8, 0.93, 0.38);
    } else if (f.of === 'apunta') {
      const s = f.sp > 0.1 ? 0 : 0.03 * Math.sin(t * 9) * (Math.sin(t * 0.9) > 0 ? 1 : 0);
      J.aB.set(-0.03, 1.12, 0.3);
      J.eB.set(-0.25, 1.1, 0.06);
      J.gB = 1;
      if (f.sp < 0.1) {
        J.aF.set(0.08 + s, 1.2 + s * 0.5, 0.3);
        J.eF.set(0.27, 1.1, 0.06);
        J.gF = 1;
        J.hd.z += 0.05;
        J.fw.y -= 0.12;
      }
    } else if (f.fuerte && f.sp < 0.05 && !f.lleva && Math.hypot(R.x - f.x, R.z - f.z) < 7) {   // si te paras a mirarle, saca bola
      const k = smooth(-0.1, 0.35, Math.sin(t * 0.9)), a = 0.03 * Math.sin(t * 7) * k;
      for (const [s, e, m] of [[1, J.eF, J.aF], [-1, J.eB, J.aB]]) {
        e.lerp(V1.set(s * 0.52, 1.5, 0.02), k);
        m.lerp(V1.set(s * 0.4, 1.78 + a, 0.08), k);
      }
      J.gF = J.gB = 1;
    }
  }
  function nace(w) {
    const q = GRUMOD.estibador(w.cara, w.fuerte, w.casco);
    if (!q) return null;
    const p = typeof w.r[0] === 'number' ? W(PIL[w.r[0]].u, PIL[w.r[0]].v - 1.6 - FIG.length * 0.3) : W(...w.r[0]);
    const f = { ...w, ...q, z1: w.z, k: 'bot', ps: 1, pose, x: p[0], z: p[1], a: giro, t: 0, gait: 0, sp: 0, cr: 0, hop: 0, sk: 0, label: null, lt: 0, fase: 'va', n: 0, lleva: null, zs: FIG.length % 2 ? 1 : -1, di: 5 };
    scene.add(f.inn);
    if (w.of === 'barre' || w.of === 'apunta') {
      const esc = w.of === 'barre', P = esc ? [[new T.CylinderGeometry(0.014, 0.014, 1.45, 8), 0xb58a52, [0, -0.05, 0]], [new T.BoxGeometry(0.42, 0.06, 0.09), 0x8c2f22, [0, -0.78, 0]], [new T.BoxGeometry(0.4, 0.12, 0.07), 0x2a2622, [0, -0.86, 0]]]
        : [[new T.BoxGeometry(0.22, 0.3, 0.012), 0x7a4a22, [0, 0, 0]], [new T.BoxGeometry(0.19, 0.26, 0.006), 0xf6f5ef, [0, -0.01, 0.01]], [new T.BoxGeometry(0.08, 0.03, 0.02), 0xb9bdc0, [0, 0.14, 0.01]]];
      f.ap = MUELLE.pon(P, f.body);
      if (!esc) {
        f.ap.position.set(0.02, 1.17, 0.36);
        f.ap.rotation.set(-0.9, 0, 0);
      }
    }
    VID.limpia(f);
    PEL.limpia(f);
    return f;
  }
  // anda hasta un sitio (en el mapa). true: ha llegado
  function ve(f, p, dt, cerca = 0.25, v = 1.25) {
    const d = Math.hypot(p[0] - f.x, p[1] - f.z);
    if (d < cerca) {
      f.sp = lerp(f.sp, 0, clamp(dt * 9, 0, 1));
      if (f.sp < 0.05) f.sp = 0;
      return f.sp === 0;
    }
    PEL.paso(f, Math.atan2(p[1] - f.z, p[0] - f.x), Math.min(v, 0.5 + d), dt, 5);
    f.atas = (f.atas || 0) + (f.sp < 0.2 ? dt : -dt);
    if (f.atas > 6) f.zs = -f.zs, f.atas = 0;
    f.atas = Math.max(0, f.atas);
    return false;
  }
  const frente = (q, f) => W(q.u + (f.zs > 0 ? 0.45 : -0.45), q.v - 0.95);
  function oficio(f, dt) {
    f.t += dt;
    if (f.of !== 'caja') {
      const p = W(...f.r[f.n % f.r.length]);
      if (f.fase === 'va') {
        if (ve(f, p, dt, 0.25, f.of === 'barre' ? 0.55 : 1.15)) Object.assign(f, { fase: 'hace', t: 0, dura: f.of === 'barre' ? 1.5 : 9 + Math.random() * 9 });
      } else {
        psTurn(f, f.of === 'sena' ? giro + Math.PI / 2 : f.of === 'apunta' ? giro + (f.r[f.n % f.r.length][1] > -10 ? Math.PI / 2 : -Math.PI / 2) : f.a, dt, 3);
        if (f.t > f.dura) Object.assign(f, { fase: 'va', n: f.n + 1 });
      }
      return;
    }
    const A = PIL[f.r[0]], B = PIL[f.r[1]], de = f.vu ? B : A, a = f.vu ? A : B, mira = q => psTurn(f, Math.atan2(q.p[1] - f.z, q.p[0] - f.x), dt, 6);
    if (f.fase === 'va') {
      if (!de.l.length) {
        f.sp = lerp(f.sp, 0, clamp(dt * 6, 0, 1));
        if (f.t > 6) Object.assign(f, { vu: !f.vu, t: 0 });   // se ha acabado: ahora al revés
      } else if (ve(f, frente(de, f), dt)) Object.assign(f, { fase: 'coge', t: 0 });
      else f.t = 0;
    } else if (f.fase === 'coge') {
      mira(de);
      f.cr = 0.5 * Math.sin(Math.PI * clamp(f.t / 1.5, 0, 1));
      if (f.t > 0.75 && !f.lleva && de.l.length) coge(f.lleva = de.l[de.l.length - 1], f);
      if (f.t > 1.5) Object.assign(f, { fase: f.lleva ? 'lleva' : 'va', cr: 0, t: 0 });
    } else if (f.fase === 'lleva') {
      if (a.l.length > 8) f.sp = 0;
      else if (ve(f, frente(a, f), dt, 0.25, f.fuerte ? 1.2 : 0.95)) Object.assign(f, { fase: 'deja', t: 0 });
    } else if (f.fase === 'deja') {
      mira(a);
      f.cr = 0.5 * Math.sin(Math.PI * clamp(f.t / 1.4, 0, 1));
      if (f.t > 0.7 && f.lleva) {
        apila(f.lleva, a);
        f.lleva = null;
      }
      if (f.t > 1.4) Object.assign(f, { fase: 'pausa', cr: 0, t: 0, dura: 2 + Math.random() * 5 });
    } else {   // descansa un poco
      f.sp = 0;
      if (Math.hypot(R.x - f.x, R.z - f.z) < 7) psTurn(f, Math.atan2(R.z - f.z, R.x - f.x), dt, 3);
      if (f.t > (f.fuerte ? f.dura + 5 : f.dura)) Object.assign(f, { fase: 'va', t: 0 });
    }
  }
  let espera = 0;
  function gente(dt, t) {
    const D = CEN.map(p => Math.hypot(camera.position.x - p[0], camera.position.z - p[1]));
    if (GENTE_.length && RIDERS.leo && GAME.t > espera) {
      const i = GENTE_.findIndex(w => D[w.z || 0] < 150), f = i < 0 ? null : nace(GENTE_[i]);
      espera = GAME.t + 0.7;   // de uno en uno, sin tirones
      if (f) FIG.push(f), GENTE_.splice(i, 1);
    }
    for (const f of FIG) {
      const d = D[f.z1 || 0] + 40;
      f.inn.visible = d < 260;
      if (f.label && d > 200) f.label.visible = false;
      if (d > 200) continue;
      const toca = f.zs0 || PEL.ps(f, dt);   // le has pegado: reacciona y luego vuelve a lo suyo
      if (f.zs0) {
        PEL.ps(f, dt);
        if (f.lleva) {
          alSuelo(f.lleva, f.x + Math.cos(f.a) * 0.7, f.z + Math.sin(f.a) * 0.7, f.a);
          f.lleva = null;
          f.fase = 'va';
        }
      } else if (!toca && !TR.aparta(f, dt)) {
        oficio(f, dt);
        f.di -= dt;
        if (f.di < 0 && Math.hypot(R.x - f.x, R.z - f.z) < 5) {
          f.di = 25 + Math.random() * 20;
          TR.habla(f, f.fuerte ? ['¡Venga, que esto no pesa!', '¿Has visto qué cuello?', '¡A cargar!'] : DICE);
        }
      }
      if (f.ap) f.ap.visible = !f.zs0;
      f.h.lleva = f.lleva ? 1 : 0;
      TR.pinta(f, dt, t);
    }
  }
  const solido = (x, z) => FIG.some(f => f.inn.visible && !(f.ko > 0) && Math.hypot(f.x - x, f.z - z) < (f.fuerte ? 0.5 : 0.42) && Math.hypot(f.x - R.x, f.z - R.z) > Math.hypot(f.x - x, f.z - z));

  // =====================================================================================
  //  TÚ: coger una caja, llevarla y dejarla
  // =====================================================================================
  let mia = null;
  const libre = () => GAME.running && R.state === 'walk' && WK.ph === 'free' && !(VID.V.m > 0), de = (x, z) => Math.hypot(x - R.x, z - R.z);
  function cercana() {
    let b = null, bd = 1.7;
    for (const c of C) {
      if (c.de || (c.pil && c.pil.l[c.pil.l.length - 1] !== c)) continue;
      const d = de(c.x, c.z);
      if (d < bd) [b, bd] = [c, d];
    }
    return b;
  }
  const paleta = () => PIL.filter(q => q.l.length < 9 && de(...q.p) < 2.1).sort((a, b) => de(...a.p) - de(...b.p))[0];
  function pulsa() {
    if (!libre()) return;
    if (!mia) {
      const c = cercana();
      if (!c) return;
      coge(mia = c, 'yo');
      R.h = Math.atan2(c.z - R.z, c.x - R.x);
      sfxThump(120, 0.3, 0.1);
      return;
    }
    const q = paleta();
    if (q) {
      apila(mia, q);
      R.score += 20;
      say('¡COLOCADA!<small>+20</small>', 'clean', 1.4);
    } else suelta();
    mia = null;
    sfxThump(90, 0.4, 0.14);
  }
  function suelta() {
    const x = R.x + Math.cos(R.h) * 0.75, z = R.z + Math.sin(R.h) * 0.75, ok = canWalk(x, z);
    alSuelo(mia, ok ? x : R.x, ok ? z : R.z, R.h);
  }
  const bot = document.createElement('button');
  bot.id = 'bCaj';
  bot.addEventListener('click', pulsa);
  $('hud').append(bot);
  addEventListener('keydown', e => {
    if (e.code === 'KeyG' && !e.repeat && bot.style.display === 'block' && !e.target.closest?.('input')) pulsa();
  });
  const OTRAS = [0, 1, 2].map(() => {   // las que llevan los demás de la sala
    const o = new T.Mesh(im.geometry, im.material);
    o.visible = false;
    scene.add(o);
    return o;
  });
  const enManos = (o, x, y, z, a, cr = 0) => {
    o.position.set(x + Math.cos(a) * 0.4, y + 1.1 - 0.4 * cr, z + Math.sin(a) * 0.4);
    o.rotation.set(0, -a + Math.PI / 2, 0);
  };
  let n = 0;
  function tick(dt, t) {
    const d = Math.min(...CEN.map(p => Math.hypot(R.x - p[0], R.z - p[1])));
    im.visible = d < 260;
    if (mia && (!libre() || d > 420)) {
      suelta();
      mia = null;
    }
    if (HUMAN) HUMAN.lleva = mia ? 1 : 0;
    if (n++ % 6 === 0) {
      const c = !mia && libre() && d < 420 ? cercana() : null;
      bot.style.display = (mia || c) && !(GRUAS.S.ce >= 0 && !mia && !c) ? 'block' : 'none';
      const s = mia ? (paleta() ? 'COLOCAR LA CAJA' : 'DEJAR LA CAJA') : 'COGER LA CAJA';
      if (bot.textContent !== s) bot.textContent = s;
      $('hud').classList.toggle('concaja', bot.style.display === 'block');   // esconde subir a la grúa mientras tanto
    }
    for (const c of C) if (!c.pil && !c.de && GAME.t - c.t0 > 80 && de(c.x, c.z) > 12) {   // la que se queda tirada, alguien la recoge
      const q = PIL.filter(e => e.l.length < 9).sort((a, b) => Math.hypot(a.p[0] - c.x, a.p[1] - c.z) - Math.hypot(b.p[0] - c.x, b.p[1] - c.z))[0];
      if (q) apila(c, q);
    }
    gente(dt, t);
    let k = 0;
    for (const o of OTRAS) o.visible = false;
    for (const id in NET.peers) {
      const P = NET.peers[id], V = P.vis, s = P.st;
      if (!V || !V.h) continue;
      V.h.lleva = s && s.cj && s.s === 3 ? 1 : 0;
      if (!V.h.lleva || k > 2 || !V.inn.visible) continue;
      const o = OTRAS[k++];
      o.visible = true;
      enManos(o, V.inn.position.x, V.inn.position.y, V.inn.position.z, -V.inn.rotation.y);
    }
    if (!im.visible) return;
    PIL.forEach(q => q.ob.forEach((o, i) => {
      o[2] = q.l.length > i ? 0.42 : 0.2;
    }));
    for (const c of C) {
      if (c.de === 'yo') enManos(Q, R.x, R.y, R.z, R.h);
      else if (c.de) enManos(Q, c.de.x, c.de.inn.position.y, c.de.z, c.de.a, c.de.cr);
      else {
        Q.position.set(c.x, c.y, c.z);
        Q.rotation.set(0, -c.h, 0);
      }
      Q.updateMatrix();
      im.setMatrixAt(c.i, Q.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
  }
  return { FIG, C, PIL, tick, solido, pulsa, net: st => { if (mia) st.cj = 1; }, get mia() { return mia; } };
})();
window.__EST = ESTIB;
