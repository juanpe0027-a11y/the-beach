'use strict';
// NITIDEZ EN MOVIMIENTO: que el personaje no se vea borroso al andar y al correr. Nada de esto se nota en una foto fija.
//  1. la cámara acompaña el sube y baja del cuerpo (antes el cuerpo botaba 15 puntos en la pantalla, tres veces por segundo)
//  2. las sombras se recalculan en todas las imágenes (en el móvil iban una sí y otra no) y no hormiguean al avanzar
//  3. si la resolución bajó por un bache, vuelve a subir cuando el juego va fluido (antes se quedaba baja toda la partida)
//     y el grano de la arena, que centellea al pasar, se calma mientras andas
//  4. en pantallas de 90-144 Hz que no se pueden seguir, un ritmo fijo en vez de uno a trompicones
const NIT = (() => {
  let si = false; const info = { sube: 0, tope: 0 };

  // ---- 1. la cámara acompaña al cuerpo. Solo al pintar: no toca lo que el juego sabe de la cámara
  let pel = null, busca = 0, media = null, peso = 0, tA = 0; const P = V3();
  const visto = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  function vaiven() {
    const t = GAME.t, dt = clamp(t - tA, 0, 0.1); tA = t; const anda = si && R.state === 'walk' && !AUTO() && WK.ph === 'free' && WK.sp > 0.2 && !window.__freeCam;
    peso = clamp(peso + (anda ? dt : -dt) * 3, 0, 1); if (!peso) { media = null; return 0; }
    if ((busca -= dt) < 0 || !pel) { busca = 1; pel = null; riderRoot.traverse(o => { if (!pel && o.isBone && /pelvis|hips$/i.test(o.name) && visto(o)) pel = o; }); if (!pel) return 0; }
    P.setFromMatrixPosition(pel.matrixWorld); const y = P.y - riderRoot.position.y; if (media === null || Math.abs(y - media) > 0.3) media = y; media += (y - media) * amort(dt, 1.6); return (y - media) * 0.85 * peso;
  }

  // ---- 2. las sombras
  const s0 = sombras; sombras = function () { s0(); if (si && IS_MOBILE && QUAL.k < 2) { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; } };
  const X = V3(), Y = V3(), Z = V3(), D = V3(); function cuadra() {   // el sol se mueve de punto en punto de su mapa de sombras, no entre medias
    const paso = (SC.right - SC.left) / sun.shadow.mapSize.x, q = sun.target.position; Z.copy(sun.position).sub(q).normalize(); X.crossVectors(UP, Z).normalize(); Y.crossVectors(Z, X);
    const a = q.dot(X), b = q.dot(Y); D.copy(X).multiplyScalar(Math.round(a / paso) * paso - a).addScaledVector(Y, Math.round(b / paso) * paso - b); sun.position.add(D); q.add(D); sun.target.updateMatrixWorld();
  }
  const rr = renderer.render; renderer.render = function (s, c) {
    if (!si || s !== scene || c !== camera) return rr.call(this, s, c);
    MAQ.uMov.value += ((R.state === 'walk' && WK.ph === 'free' ? smooth(0.4, 2.5, WK.sp || 0) : 0) - MAQ.uMov.value) * 0.05; cuadra(); const y = c.position.y, d = vaiven(); c.position.y += d; try { return rr.call(this, s, c); } finally { c.position.y = y; }
  };

  // ---- 3. la resolución
  let bien = 0, cu = 0, espera = 5, subio = -99; const q0 = quality; quality = function (dt) {
    const antes = QUAL.pr; q0(dt); if (!si) return; const t = performance.now() / 1000;
    if (QUAL.pr < antes) { if (t - subio < 15) espera = Math.min(120, espera * 3); bien = cu = 0; return; }   // no aguantaba: tarda más en volver a probar
    if (document.hidden || dt > 0.25 || QUAL.z > 0 || QUAL.pr >= QUAL.pr0) { bien = cu = 0; return; }
    bien += dt; cu++; if (bien < espera) return; const fps = cu / bien; bien = cu = 0; if (fps < (tope ? 450 / per : 54)) return;
    QUAL.pr = Math.min(QUAL.pr0, QUAL.pr + 0.2); renderer.setPixelRatio(QUAL.pr); QUAL.t = QUAL.n = 0; QUAL.z = 0.5; subio = t; info.sube++;
  };

  // ---- 4. el ritmo: si la pantalla va a más de 85 Hz y se pierden muchas imágenes, se pinta una de cada dos
  let an = 0, al = 0, ant = 0, per = 0, F = [], tope = 0, salta = false, hasta = 0; const f1 = frame; frame = function (ts) {   // an y al: si acaba de cambiar el tamaño, la pantalla está borrada y hay que pintar
    const d = ts - ant; ant = ts; if (!si || !(d > 0) || document.hidden) return f1(ts);
    if (tope) { if (ts > hasta) { tope = info.tope = 0; F = []; } else { salta = !salta; if (salta && d < per * 1.5 && canvas.width === an && canvas.height === al) { requestAnimationFrame(frame); return; } salta = false; an = canvas.width; al = canvas.height; return f1(ts); } }
    if (d < 250) F.push(d); if (F.length >= 240) { const o = F.slice().sort((a, b) => a - b); per = o[12]; const mal = F.filter(x => x > per * 1.5).length / F.length; F = []; if (per < 11.8 && mal > 0.12) { tope = info.tope = 1; salta = false; hasta = ts + 45000; } }
    return f1(ts);
  };

  MAQ.al(n => { si = n > 0; bien = cu = 0; tope = info.tope = 0; F = []; });
  MAQ.info.nitidez = info; return { info, vaiven: () => vaiven() };
})();
