'use strict';
// =====================================================================================
//  SALTOS de kite y wing: soltar en el momento justo, aterrizaje perfecto, normal o feo, y trucos encadenados
// =====================================================================================
//  fisica.js lleva el movimiento; aquí se decide cuánto sube cada salto, cómo se cae y cuántos puntos da.
//  - Cargar: al llenarse el botón hay un momento verde (JUSTO segundos). Soltando ahí se sube más; si te pasas, algo menos.
//  - Subir: con la cometa alta se sube y se flota más; baja, el salto es corto y sales con más velocidad. En wing cuentan la velocidad y el foil.
//  - Caer: tirar de la barra (o del ala) justo antes de tocar el agua es un aterrizaje perfecto. La barra se ilumina cuando toca.
//  - Encadenar: cada perfecto sube el multiplicador; el feo y la caída lo devuelven a x1. Repetir el mismo truco da cada vez menos (el salto sin truco, no).
//  Con SALTO.on = false todo vuelve a ser como antes: solo lo usa la copia de prueba, para comparar.
const SALTO = (() => {
  const LLENO = 0.9, JUSTO = 0.45, AVISO = 0.75, MAX = 4, ESPERA = 9, REPITE = [1, 0.6, 0.35];
  const S = { on: true, pas: 0, mult: 1, t: 0, ult: [], ultimo: null };
  let chip = null, visto = '';
  const puede = () => R.state === 'ride' && (GAME.mode === 'kite' ? R.v > 3 : GAME.mode === 'wing' && (R.foilOn || R.v > 5));
  // 'verde' en el momento justo, 'tarde' si se ha pasado
  const momento = () => R.charge < LLENO ? '' : S.pas <= JUSTO ? 'verde' : 'tarde';

  function carga(dt, pulsado) { S.pas = pulsado && R.charge >= LLENO ? S.pas + dt : pulsado ? 0 : S.pas; }

  // la velocidad de subida y lo que flota, a partir de lo que daba el salto de siempre
  function salida(vy, lift) {
    const m = momento(), kite = GAME.mode === 'kite', k = m === 'verde' ? 1.13 : m === 'tarde' ? 0.93 : 1; S.pas = 0;
    const alto = kite ? smooth(0.55, 1.2, KITE.el) : (R.foilOn ? 0.45 : 0) + 0.55 * smooth(5, 10, R.v);
    if (kite) R.v += 1.2 * (1 - alto);
    return { vy: vy * k * (kite ? 0.9 + 0.2 * alto : 0.92 + 0.1 * alto), lift: lift + (kite ? 0.14 : 0.03) * (alto - 0.5), verde: m === 'verde' };
  }

  // segundos que faltan para tocar el agua si no cambia nada
  function falta(surf) {
    const g = 9.8 * (1 - R.air.lift * Math.exp(-R.air.t / 1.8)), h = Math.max(0, R.y - surf);
    return (R.vy + Math.sqrt(R.vy * R.vy + 2 * g * h)) / g;
  }
  // en el aire: cuenta el tirón que empieza ahora, no llevar la barra apretada todo el salto
  function vuela(barra, surf) {
    const A = R.air, tira = barra > 0.5; if (tira && A.suelta) A.tiron = A.t; A.suelta = barra < 0.3 || A.suelta && !tira;
    A.pide = R.vy < 0 && A.maxY > 0.8 && falta(surf) < AVISO;
  }

  // peor: lo que falta para cerrar los giros, en radianes
  function aterriza(A, peor) {
    if (peor > 1.1) return 'caida';
    if (peor > 0.35) return 'feo';
    return A.maxY > 0.8 && A.grab < 0.7 && A.t - (A.tiron ?? -9) <= AVISO + 0.1 ? 'perfecto' : 'normal';
  }

  function puntos(base, nombre, como, alto) {
    const veces = nombre ? S.ult.filter(n => n === nombre).length : 0, rep = REPITE[Math.min(veces, REPITE.length - 1)], vale = alto > 1.2;
    if (como === 'feo') S.mult = 1; else if (como === 'perfecto' && vale && S.t > 0) S.mult = Math.min(MAX, S.mult + 1);
    const pts = Math.round(base * rep * S.mult * (como === 'perfecto' ? 1.5 : como === 'feo' ? 0.5 : 1));
    S.ult = [...S.ult, nombre].slice(-3); if (como === 'feo') S.t = 0; else if (vale) S.t = ESPERA;
    return { pts, mult: S.mult, rep };
  }
  const corta = () => { S.mult = 1; S.t = 0; S.ult = []; S.pas = 0; };

  // en cada fotograma: el tiempo para encadenar (en el aire no corre) y lo que se ve en pantalla
  function tick(dt) {
    if (S.t > 0 && R.state !== 'air' && (S.t -= dt) <= 0) corta();
    if (R.state === 'walk' || R.state === 'fallen' || GAME.mode === 'sup') corta();
    const m = S.on && puede() ? momento() : '', b = $('bJump').classList; b.toggle('verde', m === 'verde'); b.toggle('tarde', m === 'tarde');
    $('stL').classList.toggle('tira', !!(S.on && R.state === 'air' && R.air && R.air.pide));
    if (!chip) { chip = document.createElement('div'); chip.id = 'cadena'; chip.hidden = true; $('hud').appendChild(chip); }
    const v = S.on && S.t > 0 && S.mult > 1 && GAME.running ? 'x' + S.mult : ''; if (v !== visto) { visto = v; chip.textContent = v; chip.hidden = !v; }
    if (v) chip.style.setProperty('--q', (S.t / ESPERA).toFixed(2));
  }
  return Object.assign(S, { carga, salida, falta, vuela, aterriza, puntos, corta, tick, momento });
})();
