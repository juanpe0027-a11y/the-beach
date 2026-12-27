// =====================================================================================
//  LAS PELEAS
//  · impacto(h, a, H, p): el gesto de recibir, encima de cualquier postura (lo aplica poseHuman): la cabeza y el pecho van hacia
//    donde empuja el golpe, rebotan, las rodillas ceden y la mano sube a la cara.
//  · dale(f, a, k, mio): ha recibido un golpe. Da unos pasos atrás, se queda un momento aturdido y, según cómo sea, se pone en
//    guardia y pelea (f.zp) o sale corriendo tapándose la cabeza (f.zh). Quien pelea y va perdiendo, acaba huyendo.
//  · rea(f, dt): lo que hace mientras tanto; true = no hace nada más. Valen los del paseo, los de la playa, los de los puestos,
//    el socorrista que cura, los que recogen y a quien le quitas el coche. A los que van en coche o en moto se les baja.
//  · VIVO: los muñecos fijos de la playa que tienes cerca pasan a tener cuerpo de verdad, para que se muevan y respondan.
// =====================================================================================
const PEL = (() => {
  const A1 = V3(), A2 = V3(), M1 = new T.Matrix4(), r2 = v => Math.round(v * 100) / 100, sel = l => l[Math.random() * l.length | 0], dR = q => Math.hypot(q.x - R.x, q.z - R.z);
  const VALE = ['¡Ahora verás!', '¡Ven aquí!', '¿A mí me vas a pegar?', '¡Te vas a enterar!'], HUYE = ['¡Socorro!', '¡No me pegues!', '¡Ayuda!', '¡Que alguien llame a la policía!', '¡Vale, vale, para!'], AU = ['¡Ay!', '¡Uf!', '¡Au!', '¡Eh!'];
  const hacia = () => [Math.atan2(CAR.z - R.z, CAR.x - R.x)];

  // ---- el gesto
  function impacto(h, a, H, p = 0.85, pie = 1) { if (h) h.rx = { t: GAME.t, x: -Math.sin(a - H), z: Math.cos(a - H), p, s: Math.random() < 0.5 ? -1 : 1, pie }; }
  function gesto(h, j) {
    const q = h.rx, ta = h.tapa || 0, gu = h.gu || 0; if (q) {
      const u = GAME.t - q.t; if (u > 1.2 || u < 0) h.rx = null; else {
        const k = (u < 0.06 ? u / 0.06 : Math.exp(-(u - 0.06) * 4.2) * Math.cos((u - 0.06) * 8.5)) * q.p, b = Math.abs(k), m = smooth(0.1, 0.26, u) * (1 - smooth(0.7, 1.15, u)) * (1 - ta) * (1 - gu);
        for (const [v, f] of [[j.ch, 0.1], [j.sF, 0.1], [j.sB, 0.1], [j.eF, 0.07], [j.eB, 0.07], [j.aF, 0.03], [j.aB, 0.03], [j.hd, 0.21]]) { v.x += q.x * f * k; v.z += q.z * f * k; v.y -= 0.035 * b; }
        j.sF.z -= 0.09 * k * q.s; j.sB.z += 0.09 * k * q.s; j.hd.y -= 0.03 * b; j.fw.x += (q.x * 0.5 + 0.55 * q.s) * k; j.fw.y += 0.3 * q.z * -k; j.fw.normalize();
        if (q.pie) { for (const v of [j.hF, j.hB]) { v.y -= 0.045 * b; v.x += q.x * 0.03 * k; v.z += q.z * 0.03 * k; } const c = h.thigh || 0.43, d = h.shin || 0.43; kneeIK(j.hF, j.fF, c, d, j.kF); kneeIK(j.hB, j.fB, c, d, j.kB); }
        if (m > 0.01) { const [A, E, S, s] = q.s > 0 ? [j.aF, j.eF, j.sF, 1] : [j.aB, j.eB, j.sB, -1]; A.lerp(A1.set(j.hd.x + s * 0.07, j.hd.y - 0.05, j.hd.z + 0.12), m); E.lerp(A2.set(S.x + s * 0.1, S.y - 0.16, S.z + 0.2), m); }
      }
    }
    if (gu > 0.01) for (const [A, E, S, s] of [[j.aF, j.eF, j.sF, 1], [j.aB, j.eB, j.sB, -1]]) { const w = 0.012 * Math.sin(GAME.t * 7 + s); A.lerp(A1.set(j.ch.x + s * 0.12, j.ch.y + 0.12 + w, j.ch.z + 0.3 + (s > 0 ? 0.06 : 0)), gu); E.lerp(A2.set(S.x + s * 0.07, S.y - 0.24, S.z + 0.12), gu); }
    if (ta > 0.01) { for (const v of [j.ch, j.sF, j.sB]) { v.z += 0.08 * ta; v.y -= 0.05 * ta; } j.hd.z += 0.13 * ta; j.hd.y -= 0.12 * ta; j.fw.y -= 0.35 * ta; j.fw.normalize(); for (const [A, E, S, s] of [[j.aF, j.eF, j.sF, 1], [j.aB, j.eB, j.sB, -1]]) { A.lerp(A1.set(j.hd.x + s * 0.06, j.hd.y + 0.13, j.hd.z + 0.02), ta); E.lerp(A2.set(j.hd.x + s * 0.23, j.hd.y - 0.01, j.hd.z + 0.13), ta); } }
  }

  // ---- recibir
  const limpia = f => { Object.assign(f, { zv: 0, zp: 0, zh: 0, ze: 0, zb: 0, zx: 0, zira: 0, zq: 0 }); if (f.h) f.h.tapa = f.h.gu = 0, f.h.rx = null; };
  function dale(f, a, k, mio) {
    if (f.cop) { poli(f, a, k, mio); return; } if (f.bar) { terraza(f, a, k); return; } if (f.ps) prepara(f); if (f.ko > 0) return;
    impacto(f.h, a, f.a, k ? 1.15 : 0.85); f.zg = a; f.zv = k ? 2.8 : 1.9; f.ze = 0.3; f.lt = 0; f.go = f.pro = f.par = 0; f.sl = 0; f.zb ||= Math.random() < (f.zira ? 0.85 : 0.45) ? 1 : 2;
    if (!mio) { if (f.zp > 0) return; f.zh = 4 + Math.random() * 2; TR.habla(f, AU); return; }
    if (f.zb === 1 && !f.zx) { if (!(f.zp > 0)) { f.zp = 14; f.zc = 0.5 + Math.random() * 0.5; TR.habla(f, VALE); } else { f.zp = 14; TR.habla(f, AU, 1.4); } } else { f.zh = 4.5 + Math.random() * 2.5; f.zs = Math.random() < 0.5 ? 1 : -1; TR.habla(f, HUYE); }
  }
  const enfada = f => { f.zb = 1; f.zp = 14; f.zc = 0.9; f.zh = 0; f.lt = 0; TR.habla(f, VALE); };
  // si se puede pelear contigo ahora: a pie, o parado al volante
  const alcance = () => R.state !== 'walk' || !GAME.running || VID.V.m > 0 || VID.V.inm > 0 ? 0 : WK.ph === 'free' ? 0.95 : ['drive', 'sit', 'off'].includes(WK.ph) && Math.abs(CAR.v) < 2.5 && !CAR.K.ski ? 1.1 + CAR.K.w : 0;
  function meDan(f, d = 6) {
    const a = Math.atan2(R.z - f.z, R.x - f.x); sfxThump(95, 0.5, 0.09); sfxBurst(0.06, 2600, 700, 0.4); impacto(HUMAN, a, inCar() ? CAR.h : R.h, 0.9, !inCar()); WK.gp = 1; WK.sl = 0; if (WK.ph === 'free') { const x = R.x + Math.cos(a) * 0.22, z = R.z + Math.sin(a) * 0.22; if (canWalk(x, z)) { R.x = x; R.z = z; } }
    if (!(meDan.t > GAME.t)) say('¡TE PEGAN!<small>defiéndete o corre · −' + d + ' de vida</small>', 'fall', 1.6); meDan.t = GAME.t + 6; VID.dano(d, a); if (VID.V.m > 0) { f.zp = 0; f.lt = 0; TR.habla(f, ['¡Y no vuelvas!', '¡Eso te pasa por listo!', 'Ya te lo dije']); }
  }
  // un paso hacia un rumbo, rodeando lo que haya
  function paso(f, a, v, dt, giro = 8) {
    f.sp = lerp(f.sp || 0, v, clamp(dt * 7, 0, 1)); const s = f.sp * dt; for (const q of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.2, -2.2]) { const b = a + q * (f.zs || 1), x = f.x + Math.cos(b) * (s + 0.3), z = f.z + Math.sin(b) * (s + 0.3); if (!TR.pisa(x, z) || OBST.some(o => o[2] > 0 && o[2] < 3 && Math.abs(o[0] - x) < 3 && Math.abs(o[1] - z) < 3 && Math.hypot(o[0] - x, o[1] - z) < o[2] + 0.2 && Math.hypot(o[0] - x, o[1] - z) < Math.hypot(o[0] - f.x, o[1] - f.z))) continue; f.x += Math.cos(b) * s; f.z += Math.sin(b) * s; psTurn(f, b, dt, giro); return true; } f.sp *= 0.8; return false;
  }
  function rea(f, dt) {
    const h = f.h, k = clamp(dt * 9, 0, 1); if (VID.npc(f, dt)) { f.zp = f.zh = f.zv = f.ze = 0; h.tapa = h.gu = 0; if (f.kk > 0.9) f.zira = 0; return true; }
    h.tapa = lerp(h.tapa || 0, f.zh > 0 && dR(f) < 8 ? 1 : 0, k); h.gu = lerp(h.gu || 0, f.zp > 0 && !(f.sl > 0) && dR(f) < 4 ? 1 : 0, k);
    if (f.zv > 0.15) { TR.anda(f, f.zg, f.zv * dt); f.zv *= Math.exp(-4.6 * dt); f.sp = Math.min(1, f.zv * 0.6); return true; }
    if (f.ze > 0) { f.ze -= dt; f.sp = 0; return true; }
    const n = dR(f), aT = Math.atan2(R.z - f.z, R.x - f.x);
    if (f.zp > 0) {
      const al = alcance(); f.zp -= dt * (n > 7 ? 2.5 : 1); if (!al || n > 18) f.zp = Math.min(f.zp, 0.0); else {
        if ((f.vi ?? 100) < 30 && !f.zx) { f.zx = 1; f.zp = 0; f.zh = 6; f.zs = 1; f.lt = 0; TR.habla(f, HUYE); return true; }
        if (n > al) paso(f, aT, n > 2.5 ? 3.7 : 1.7, dt); else { f.sp = lerp(f.sp, 0, k); psTurn(f, aT, dt, 9); if (n < 0.6) TR.anda(f, aT + Math.PI, 0.9 * dt); }
        f.zc -= dt; if (f.zc <= 0 && n < al + 0.25 && !(f.sl > 0)) { f.sl = 0.02; f.pz = f.pz ? 0 : 1; f.zc = 1 + Math.random() * 1.4; f.zq = 0.17; } if (f.zq > 0) { f.zq -= dt; if (f.zq <= 0 && n < al + 0.45) meDan(f); } return true;
      }
    }
    if (f.zh > 0) { f.zh -= dt; if (!paso(f, aT + Math.PI + 0.35 * Math.sin(f.zh * 1.7) * (f.zs || 1), n < 14 ? 4.3 : 2.4, dt)) f.zs = -(f.zs || 1); if (Math.random() < dt * 0.35) TR.habla(f, HUYE); return true; }
    return false;
  }
  const brazo = (f, dt) => { if (f.sl > 0) { f.sl += dt * 2.3; if (f.sl > 1) f.sl = 0; } };

  // ---- los de los puestos: dejan lo suyo, reaccionan y vuelven
  function prepara(f) { if (f.zs0) return; f.zs0 = { x: f.x, z: f.z, a: f.a, k: f.k, pose: f.pose, cr: f.cr, tel: f.phone && f.tel }; f.k = 'bot'; f.pose = TR.pose; f.cr = 0; f.zt = 0; if (f.zs0.tel) f.tel.visible = false; }
  function suelta(f) { const o = f.zs0; f.zs0 = null; f.k = o.k; f.pose = o.pose; f.cr = o.cr; f.sp = 0; if (o.tel) f.tel.visible = true; }
  function ps(f, dt) {
    if (!f.zs0) return false; if (f.cola) { suelta(f); return false; } const o = f.zs0; brazo(f, dt); f.lt -= dt; if (rea(f, dt) || TR.aparta(f, dt)) return true;
    const d = Math.hypot(o.x - f.x, o.z - f.z); f.zt += dt; if (d > 0.3 && f.zt < 40) { if (d > 0.8 || f.zt < 30) { const a = Math.atan2(o.z - f.z, o.x - f.x); if (d < 1.4) { f.sp = 1.1; f.x += Math.cos(a) * 1.1 * dt; f.z += Math.sin(a) * 1.1 * dt; psTurn(f, a, dt, 6); } else paso(f, a, 1.7, dt, 5); } return true; }
    f.x = o.x; f.z = o.z; f.sp = 0; f.a = o.a; suelta(f); return false;
  }
  // ---- el socorrista que viene a curar
  function med(M, dt, t) {
    const f = M.f, p = M.p; if (!f || !M.st) return false; if (!(f.ko > 0 || f.kk > 0 || f.zv > 0.15 || f.ze > 0 || f.zp > 0 || f.zh > 0)) {
      f.x = p.x;
      f.z = p.z;
      if (TR.aparta(f, dt)) { p.x = f.x; p.z = f.z; }
      if (f.h) f.h.tapa = f.h.gu = 0; return false; }
    brazo(f, dt); rea(f, dt); M.t -= dt; p.x = f.x; p.z = f.z; p.h = f.a; p.sp = f.sp; f.cr = 0; psPose(f, dt, t); TR.rotulo(f, f.x, f.inn.position.y + 2.1, f.z, dt); return true;
  }
  // ---- la policía, y los de la terraza
  function poli(q, a, k, mio) {
    const p = q.cop; impacto(p.fig.h, a, p.h, k ? 1.1 : 0.8); if (!mio) return; if (VID.rol() === 'poli') { apSay(p, sel(['¡Eh, que soy de los tuyos!', '¡Compañero, por favor!', '¿Pero tú de qué vas?', '¡Se lo digo al jefe!']), 2.6); return; } apSay(p, sel(['¡Agresión a la autoridad!', '¡Quieto! ¡Queda detenido!', '¡A por él!']), 2.6); if (q.S && q.S.f !== 'caza' && q.S.f !== 'preso' && !q.S.host) CTL.fuga(q.S, 'le has pegado a un agente');
  }
  function terraza(f, a, k) { impacto(f.h, a, f.a, k ? 1.1 : 0.8, 0); f.lt = 0; psSay(f, sel(['¡Oiga, que estoy comiendo!', '¡Será posible!', '¡Camarera, este me pega!', '¡Pero bueno!']), 2.6); if (f.obS && !(f.obS.ob && Math.hypot(f.obS.x - f.obS.x0, f.obS.z - f.obS.z0) > 0.35)) TR.lanza(f.obS, Math.cos(a) * 2.4, Math.sin(a) * 2.4); }
  // ---- a quien va en coche, en moto o en patinete: se baja (o lo bajas)
  function coche(c, a, k) {
    if (c.pas) { PASEANTES.tira(c.pas, Math.cos(a) * 3, Math.sin(a) * 3); return; }   // uno que va en bici
    if (!c.onT || c.who) return; const moto = c.K.bike || c.K.pie; c.n = (c.n || 0) + 1; c.used = true; TR.coge(c); const f = TR.ECH.find(q => q.est && q.c === c); if (!f) return; limpia(f); f.zira = 1; f.te = 9; c.tum = !!moto; if (moto) { dale(f, a, k, true); VID.golpe({ f }, k, a, true); } else enfada(f);
  }
  const roba = c => { const f = TR.ECH.find(q => q.est && q.c === c); if (f) { limpia(f); f.zira = Math.random() < 0.7 ? 1 : 0; } };
  // ---- los del mar: al agua
  function mar(k, a, o) {
    if (k.tie) { if (k.b) impacto(k.b.h, a, k.h, o ? 1.2 : 0.9, 0); if (!(k.zk > 0)) { TR.habla(k, ['¡Eh, que estoy con la cometa!', '¿Pero de qué vas?', '¡Menuda mano tienes!']); R.score += 50; } k.zk = 1.5; return; }
    if (k.b) impacto(k.b.h, a, k.h, o ? 1.2 : 0.9, 0); if (!(k.zk > 0)) { k.zx = k.x; k.zz = k.z; } k.zk = o ? 5 : 3.6; k.zk0 = k.zk; k.lt = 0; TR.habla(k, ['¡Glu, glu!', '¡Al agua!', '¡Que me ahogo!', '¡Mi tabla!']); splash(0.7); R.score += 50; if (Math.random() < 0.4) k.zc = k.zk + 0.4;
  }
  function marQuieto(k, dt) { if (!(k.zk > 0)) return; k.zk -= dt; k.ox = k.zx - k.px; k.oz = k.zz - k.pz; }
  function marPose(k, dt) {
    if (k.lt > 0 || k.label && k.label.visible) TR.rotulo(k, k.x, k.V.inn.position.y + 2, k.z, dt); if (k.zc > 0) { k.zc -= dt; if (k.zc <= 0 && Math.hypot(k.x - R.x, k.z - R.z) < 3.4 && R.state === 'walk') meDan(k, 6); }
    if (!(k.zk > 0)) return; const u = clamp((k.zk0 - k.zk) / 0.45, 0, 1) * clamp(k.zk / 0.8, 0, 1), I = k.V.inn; I.rotateX(1.35 * ease(u)); I.position.y -= 0.35 * ease(u) - 0.05 * Math.sin(GAME.t * 3); I.updateMatrixWorld(true);
  }

  // ---- los de la playa que tienes cerca, con cuerpo
  const VIVO = [], NV = IS_MOBILE ? 3 : 5, BAN = [[0.02, 0.05, 0.3], [0.45, 0.03, 0.03], [0.03, 0.03, 0.04], [0.02, 0.2, 0.09], [0.5, 0.25, 0.02]], CAMI = [[0.62, 0.62, 0.6], [0.03, 0.2, 0.4], [0.6, 0.1, 0.05], [0.05, 0.05, 0.06], [0.7, 0.45, 0.03]], CARA = [['nico', 'kai', [0.2, 0.11, 0.04]], ['pol3', 'leo', [0.05, 0.03, 0.02]], ['kai', 'kai', [0.03, 0.022, 0.018]], ['pol1', 'kai', [0.3, 0.29, 0.28]], ['soc', 'leo', [0.09, 0.045, 0.02]]]; let nv = 0, tv = 0;
  function oculta(g) { M1.makeScale(0, 0, 0); g.m.setMatrixAt(g.i, M1); g.m.instanceMatrix.needsUpdate = true; }
  function toma(f, g) { const o = g.o; if (g.ob0 === undefined) g.ob0 = OBST.find(q => Math.abs(q[0] - o.x) < 0.05 && Math.abs(q[1] - o.z) < 0.05) || []; g.viv = f; g.no = 1; g.zr = g.ob0[2]; g.ob0[2] = 0; oculta(g); VID.limpia(f); limpia(f); Object.assign(f, { est: 'playa', g, x: o.x, z: o.z, x0: o.x, z0: o.z, ha: Math.PI / 2 - (o.ry || 0), sp: 0, go: 0, pro: 0, lt: 0, sl: 0, cr: 0, gait: 0, te: 0 }); f.a = f.ha; f.inn.visible = true; f.inn.rotation.set(0, 0, 0); }
  function deja(f) { const g = f.g; f.est = null; f.g = null; f.inn.visible = false; if (f.label) f.label.visible = false; g.viv = null; g.no = 0; g.ob0[2] = g.zr; TR.planta(g); }
  function vivos(dt, t) {
    tv -= dt; if (tv <= 0) {
      tv = 0.3; for (const f of VIVO) if (f.est) { const lib = !(f.ko > 0 || f.kk > 0 || f.zp > 0 || f.zh > 0), en = Math.hypot(f.x - f.x0, f.z - f.z0) < 0.4, d = dR(f); if (d > 90 || lib && en && d > 26) deja(f); }
      if (R.state === 'walk' && GAME.running && WK.ph === 'free') { let b = null, bd = 19; for (const g of GENTE) { if (g.no || g.ko > 0 || g.kk > 0 || Math.abs(g.o.x - R.x) > bd || Math.abs(g.o.z - R.z) > bd || groundH(g.o.x, g.o.z) < -0.35) continue; const d = dR(g.o); if (d < bd) { b = g; bd = d; } }
        if (b) { let f = VIVO.find(q => !q.est); if (!f && VIVO.length < NV) { const i = VIVO.length, [face, src, hair] = CARA[i % 5]; f = TR.monta({ top: CAMI[i % 5], bot: BAN[i % 5], face, src, hair, sz: [1, 1] }, { pose: TR.pose }); if (f) { f.k = 'bot'; VIVO.push(f); } } if (!f && bd < 6) { const l = VIVO.filter(q => q.est && !(q.ko > 0 || q.kk > 0 || q.zp > 0 || q.zh > 0) && Math.hypot(q.x - q.x0, q.z - q.z0) < 0.4 && dR(q) > bd + 4).sort((x, y) => dR(y) - dR(x))[0]; if (l) { deja(l); f = l; } } if (f) toma(f, b); } }
    }
    for (const f of VIVO) if (f.est) {
      f.te += dt; f.go = Math.max(0, (f.go || 0) - dt); if (!rea(f, dt) && !TR.aparta(f, dt)) { const d = Math.hypot(f.x0 - f.x, f.z0 - f.z); if (d > 0.4) { const a = Math.atan2(f.z0 - f.z, f.x0 - f.x); if (d < 1.2) { TR.anda(f, a, 0.9 * dt); f.sp = 0.9; psTurn(f, a, dt, 5); } else paso(f, a, 1.4, dt, 5); } else { f.sp = lerp(f.sp, 0, clamp(dt * 6, 0, 1)); psTurn(f, dR(f) < 3.2 ? Math.atan2(R.z - f.z, R.x - f.x) : f.ha, dt, 3); } }
      TR.pinta(f, dt, t);
    }
  }

  // ---- a quién más tienes a mano: ve(x, z, quién) lo pone trafico.js
  const cop = (p, S) => { const q = p.fig.zc ||= { cop: p, h: p.fig.h, inn: p.fig.inn }; q.S = S; q.x = p.x; q.z = p.z; q.a = p.h; return q; };
  function mano(ve) {
    if (window.__EST) for (const f of ESTIB.FIG) (f.ps = 1, WK.ph !== 'nado' && f.inn.visible && ve(f.x, f.z, { f }));   // los del muelle
    const nada = WK.ph === 'nado', v2 = f => f && f.inn.visible && !f.oculto && ve(f.x, f.z, { f });
    for (const f of VIVO) if (f.est) v2(f);
    if (!nada) {
      for (const m of VID.MED) if (m.st && m.f) { m.f.med = 1; v2(m.f); } if (window.__RCG) { for (const O of RCG.OS) if (O.f) v2(O.f); for (const f of RCG.SEVA) v2(f); }
      for (const G of [PST, SOC]) if (G.figs) for (const f of G.figs) if (!f.cola && f.k !== 'wheel' && f.k !== 'hurt') { f.ps = 1; v2(f); }
      for (const f of [...TERRAZA.FIG, TERRAZA.cam()]) if (f) { f.bar = 1; v2(f); }
      { for (const S of CTL.SITIOS) for (const p of S.cops) if (p.fig && p.s === 'run') v2(cop(p, S)); for (const u of UNITS) if (!u.hid) for (const p of u.cops) if (p.fig && p.s === 'run') v2(cop(p, null)); }
      for (const c of CARS) if (c.tra && c.onT && !c.who && Math.abs(c.v) < 4.2 && Math.abs(c.x - R.x) < 5 && Math.abs(c.z - R.z) < 5) { const C = CAR; CAR = c; const [a, b] = carLocal(R.x, R.z); CAR = C; if (Math.abs(a) < c.K.l + 0.5 && Math.abs(b) < c.K.w + 1.15) { const d = Math.atan2(c.z - R.z, c.x - R.x); ve(R.x + Math.cos(d) * 0.9, R.z + Math.sin(d) * 0.9, { c }); } }
    }
    if (!nada && window.__PAS) for (const f of PASEANTES.CU) if (f.w && f.w.bici && Math.hypot(f.x - R.x, f.z - R.z) < 2.6) {
      const d = Math.atan2(f.z - R.z, f.x - R.x);
      ve(R.x + Math.cos(d) * 0.9, R.z + Math.sin(d) * 0.9, { c: f.co ||= { pas: f, K: {} } });
    }
    if (window.__GMAR) for (const k of GMAR.L) if (k.on && k.V && Math.hypot(k.x - R.x, k.z - R.z) < 3) { const d = Math.atan2(k.z - R.z, k.x - R.x); ve(R.x + Math.cos(d), R.z + Math.sin(d), { k }); }
    for (const id in NET.peers) {   // los de la sala que van montados o por el agua
      const P = NET.peers[id], s = P.st; if (!s || !s.p || performance.now() - P.seen > 4000 || s.s === 3 && !(s.j && s.j[10] > 0.5) && !s.pa && !s.sw || Math.hypot(s.x - R.x, s.z - R.z) > 3.2 || s.s === 3 && s.j && Math.abs(s.j[8]) > 4.2) continue; const d = Math.atan2(s.z - R.z, s.x - R.x); ve(R.x + Math.cos(d), R.z + Math.sin(d), { id });
    }
  }
  const solido = (x, z) => window.__EST && ESTIB.solido(x, z) || window.__GMAR && GMAR.solido(x, z) || VIVO.some(f => f.est && f.inn.visible && !(f.ko > 0) && Math.hypot(f.x - x, f.z - z) < 0.42 && dR(f) > Math.hypot(f.x - x, f.z - z));
  return { impacto, gesto, dale, rea, ps, paso, med, coche, roba, enfada, mar, marQuieto, marPose, vivos, VIVO, mano, solido, limpia, meDan, alcance };
})();
window.__PEL = PEL;
