'use strict';
// =====================================================================================
//  EL CAMINO AL AGUA: desde que coges el material hasta que navegas va todo solo (andar.js: go, pick, launch, in, mount; y unos segundos
//  más ya en el agua, R.leave). Mientras dura hay dos botones: CANCELAR, que lo deja todo como estaba antes de cogerlo, y AL AGUA, que se
//  salta el paseo y te pone navegando. En el teclado, Enter y Espacio.
//  En una partida no sale ninguno de los dos: ni se adelanta ni se vuelve atrás, todos hacen el camino entero.
//  guarda() se llama antes de tocar nada: al coger algo del puesto (base.js) o al volver a por lo tuyo (andar.js).
// =====================================================================================
const SALIDA = (() => {
  const FASES = new Set(['go', 'pick', 'launch', 'in', 'mount']), FUERA = { kite: 90, wing: 90, sup: 45 };   // a cuántos metros de la orilla te deja
  let A = null, ve = false, libre = false;
  function guarda() {
    A = { x: R.x, z: R.z, h: R.h, cy: WK.cy, cp: WK.cp, none: WK.none, gear: WK.gear && { ...WK.gear }, ks: WK.ks, G: { ...GEAR }, ala: WING.design, modo: GAME.mode, mia: BASE.mine, carga: CAR.load };
  }
  const hay = () => !!A;
  const va = () => !!A && (R.state === 'walk' ? FASES.has(WK.ph) && !PL.on : R.state === 'ride' && R.leave > 0);

  // el material que llevabas (o ninguno), en el sitio en el que estaba
  function devuelve(a) {
    Object.assign(WK, { none: a.none, gear: a.gear, ks: a.ks });
    if (GEAR.kb !== a.G.kb) setBoard('k', a.G.kb);
    if (GEAR.fb !== a.G.fb) setBoard('f', a.G.fb);
    if (GEAR.sb !== a.G.sb) setSup(a.G.sb);
    if (GEAR.kd !== a.G.kd) COMETAS.pon(a.G.kd);
    if (WING.design !== a.ala) WING.setDesign(a.ala);
    if (GAME.mode !== a.modo) setMode(a.modo);
    BASE.mine = a.mia; CAR.load = a.carga;
    const to = a.carga ? 'rack' : a.gear ? 'ground' : 'feet';
    boardGroup.position.set(0, 0, 0); boardGroup.quaternion.identity();
    Object.assign(WK, { bd: { to, t: 0, d: 0 }, wg: { to: a.gear ? 'ground' : 'ride', t: 0, d: 0 }, bar: a.gear ? 'ground' : 'hand', kg: 1 });
    if (a.none) nude(); else { boardGroup.visible = true; showGear(!a.carga); }
    updateBase();
  }
  function cancela() {
    const a = A, cerca = R.state === 'walk' && WK.ph === 'go'; if (!a) return; A = null;   // recién cogido solo has dado dos pasos: no hace falta moverte
    if (window.__KTR) KITERS.suelta();
    Object.assign(R, { state: 'walk', v: 0, vy: 0, air: null, toShore: false, leave: 0, gybe: 0, charge: 0, surf: 0, surfOn: false, foilOn: false, foil: 0, wave: 0, yr: 0, turn: 0, yaw: Math.PI / 2 });
    if (!cerca) Object.assign(R, { x: a.x, z: a.z, h: a.h });
    R.y = groundH(R.x, R.z); trick.rotation.set(0, 0, 0); trail.pts.length = 0;
    Object.assign(WK, { mix: 1, sp: 0, cr: 0, pul: 0, carry: 0, right: 0, side: 0, stuck: 0, grace: 0, dust: false, arr: false, near: false, car: false, item: null, dst: null, press: true, pe: true, camT: 9 });
    devuelve(a); setPh('free');
    if (!cerca) { Object.assign(WK, { cy: a.cy, cp: a.cp, look: null }); camWalk(9); }   // la cámara, ya puesta detrás
    say('CANCELADO', 'info', 1.4);
  }
  // mar adentro desde la orilla que tienes delante
  function directo() {
    const s = inland(R.x, R.z), c = -Math.cos(s), n = -Math.sin(s); if (!A) return; A = null;
    if (window.__KTR) KITERS.suelta();
    if (GAME.mode === 'sup' && PICO.cerca()) {   // junto a las olas: directo a donde rompen, mirando a la playa
      sailAt(...PICO.sitio());
      R.h = CAM.h = PICO.playa();
      WK.dust = false; WK.pul = WK.cr = 0; IN.kb.Space = false; IN.btn.jump = false; say('¡AL AGUA!', 'clean', 1.4); sfxSplash(0.5);
      return;
    }
    let d = 0; while (d < 400 && groundH(R.x + c * d, R.z + n * d) > -0.42) d += 4;
    d += FUERA[GAME.mode] || 90; const p = nearestSpot(R.x + c * d, R.z + n * d, seaOK, 900); if (!p) return;
    R.s = leaveSide(s); sailAt(...p); if (GAME.mode === 'sup') R.h = s + Math.PI; CAM.h = R.h;
    WK.dust = false; WK.pul = WK.cr = 0; IN.kb.Space = false; IN.btn.jump = false; say('¡AL AGUA!', 'clean', 1.4); sfxSplash(0.5);
  }

  // salen donde estaba el botón de coger: solo valen si el dedo se ha puesto en ellos, no si es el mismo toque de antes que se levanta
  const boton = (id, txt, ico, f) => {
    let mio = false; const b = document.createElement('button'); b.id = id; b.textContent = txt; ICO.fondo(b, ico); $('hud').appendChild(b);
    b.addEventListener('pointerdown', e => { e.stopPropagation(); mio = true; });
    b.onclick = () => { b.blur(); if (mio) f(); mio = false; };
  };
  boton('bSalNo', 'Cancelar', 'x', cancela); boton('bSalSi', 'Al agua', 'player-skip-forward', directo);

  function tick() {
    const v = va() && !PARTIDA.juega; if (A && !va()) A = null;
    if (v !== ve) { ve = v; libre = false; $('hud').classList.toggle('sal', v); }
    if (!v) return;
    const no = !!IN.kb.Enter, si = !!IN.kb.Space;   // la tecla con la que lo has cogido tiene que soltarse antes
    if (!no && !si) libre = true; else if (libre) { libre = false; if (si) directo(); else cancela(); }
  }
  return { guarda, hay, va, cancela, directo, tick };
})();
