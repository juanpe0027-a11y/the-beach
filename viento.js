'use strict';
// =====================================================================================
//  EL VIENTO Y LOS MODOS: de dónde sopla, con qué fuerza, y lo que cambia entre kite, wing y pádel surf.
//  Es el primero de los que antes formaban juego.js. Aquí están también los vectores de usar y tirar (tmp).
// =====================================================================================
SC.left = SC.bottom = -62; SC.right = SC.top = 62; SC.far = 300; SC.updateProjectionMatrix(); sun.shadow.bias = -0.0003;
// las sombras se hacen en un cuadro de 124 m adelantado hacia donde miras, y en su borde se van apagando: así no aparecen de golpe al ir en coche
const SOMBRA_DEL = 38, SOMBRA_V = V3();
function sombraDelante(p) {
  camera.getWorldDirection(SOMBRA_V).setY(0);
  if (SOMBRA_V.lengthSq() > 1e-4) SOMBRA_V.normalize();
  sun.target.position.copy(p).addScaledVector(SOMBRA_V, SOMBRA_DEL);
  sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, 130);
  sun.target.updateMatrixWorld();
}
T.ShaderChunk.shadowmap_pars_fragment = T.ShaderChunk.shadowmap_pars_fragment.replace(') * 0.2;', `) * 0.2;
        vec2 borde = min(shadowCoord.xy, 1.0 - shadowCoord.xy);
        shadow = mix(1.0, shadow, smoothstep(0.0, 0.13, min(borde.x, borde.y)));`);
const tmp = { a: V3(), b: V3(), c: V3(), d: V3(), H: V3(), n: V3(), m: new T.Matrix4(), q: new T.Quaternion() };
const DEG = Math.PI / 180;
const angDiff = (a, b) => { let d = b - a; d -= TAU * Math.round(d / TAU); return d; };

// =====================================================================================
//  VIENTO: dirección (de dónde viene) e intensidad, con rachas y roles suaves
// =====================================================================================
const compass = b => V3(-Math.cos(b * DEG), 0, -Math.sin(b * DEG));   // rumbo (0 = N, 90 = E) → vector del mundo
const WINDS = [
  // los seis que marcó Juanpe en el mapa: por la orilla o entrando un poco del mar. Ni de tierra ni de frente
  ['norte', 'Tramontana', 6, 'N · de Almardà'], ['nne', 'Nornordeste', 18, 'NNE · de Canet'], ['gregal', 'Gregal', 35, 'NE · de Canet'],
  ['garbi', 'Garbí', 132, 'SE · la marinada'], ['sse', 'Sursureste', 156, 'SSE · del Puerto'], ['migjorn', 'Mediodía', 174, 'S · del Puerto'],
];
const WIND = { id: 'garbi', name: 'Garbí', dir: 132, kn: 16, knNow: 16, ms: 8, F: V3(), D: V3(), E0: V3() };
// el viento lo pone el azar y cambia solo cada 5 minutos. Sale de la hora: en todos los móviles es el mismo sin tener que ponerse de acuerdo
const WCH = { every: 300, turn: 60, b: -1, off: false };   // cada cuánto cambia y lo que tarda en rolar (segundos)
const windRnd = (b, k) => { let h = Math.imul(b ^ 0x5bd1e995, 0x9e3779b1) ^ Math.imul(k + 1, 0x85ebca6b); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
function windOf(b) {   // tres seguidos del norte y tres del sur, cada vez en otro orden: así casi nunca tiene que cruzar de un lado a otro
  const g = Math.floor(b / 3), n = (g % 2) * 3, L = [n, n + 1, n + 2]; for (let i = 2; i > 0; i--) { const q = Math.floor(windRnd(g, i) * (i + 1)); [L[i], L[q]] = [L[q], L[i]]; }
  return { w: WINDS[L[b - g * 3]], kn: 11 + Math.round(windRnd(b, 9) * 14) };
}
function autoWind(sec) {
  if (WCH.off) return; const b = Math.floor(sec / WCH.every), k = clamp((sec - b * WCH.every) / WCH.turn, 0, 1), e = k * k * (3 - 2 * k), N = windOf(b), P = windOf(b - 1);
  [WIND.id, WIND.name] = N.w; WIND.dir = P.w[2] + (((N.w[2] - P.w[2]) % 360 + 540) % 360 - 180) * e; WIND.kn = P.kn + (N.kn - P.kn) * e; WIND.lay = k < 1 ? b - 0.5 : b;
  if (WCH.b !== b) { if (WCH.b >= 0 && GAME.running) { const e = $('avViento'); e.innerHTML = 'Cambia el viento<small>' + N.w[1] + ' · ' + N.kn + ' nudos</small>'; e.style.opacity = 1; clearTimeout(WCH.av); WCH.av = setTimeout(() => e.style.opacity = 0, 4500); } WCH.b = b; }
}
function updateWind(t) {
  autoWind(Date.now() / 1000);
  const b = WIND.dir + 5 * Math.sin(t * 0.05) + 2.5 * Math.sin(t * 0.23);
  WIND.F.copy(compass(b));                 // de dónde viene
  WIND.D.copy(WIND.F).negate();            // hacia dónde sopla
  WIND.E0.set(-WIND.D.z, 0, WIND.D.x);     // borde de la ventana de viento
  WIND.knNow = WIND.kn * (1 + 0.1 * Math.sin(t * 0.37) + 0.07 * Math.sin(t * 1.13 + 1) + 0.04 * Math.sin(t * 2.9));
  WIND.ms = WIND.knNow * 0.5144;
  U.uChop.value = 0.55 + WIND.kn / 20; U.uCaps.value = clamp((WIND.kn - 10) / 16, 0, 0.8);
}

// polar: qué parte del viento se aprovecha según el ángulo al viento (0 = proa al viento)
function polar(twa) {
  if (twa < 12) return 0;                                   // ceñida casi hasta el viento
  if (twa < 24) return lerp(0, 0.72, (twa - 12) / 12);
  if (twa < 45) return lerp(0.72, 0.86, (twa - 24) / 21);
  if (twa < 60) return lerp(0.86, 0.88, (twa - 45) / 15);
  if (twa < 100) return lerp(0.88, 1, (twa - 60) / 40);
  if (twa < 150) return lerp(1, 0.8, (twa - 100) / 50);
  return lerp(0.8, 0.55, (twa - 150) / 30);
}
// la de kite y wing, con la tabla que pasó Juanpe: contra el viento (35° a cada lado) nada · ceñida, media-alta · través, buena ·
// largo, la máxima · empopada, la menor. La de arriba se queda para el velero
const TABLA_V = [[0, 0], [22, 0], [35, 0.42], [50, 0.78], [70, 0.86], [90, 0.92], [115, 1.04], [140, 1.04], [160, 0.8], [180, 0.55]];
function polarTabla(twa) {
  const i = Math.max(1, TABLA_V.findIndex(p => p[0] >= Math.min(twa, 180))), [a, v] = TABLA_V[i - 1], [b, w] = TABLA_V[i];
  return lerp(v, w, clamp((twa - a) / (b - a), 0, 1));
}
function sailName(twa) { return twa < 30 ? 'PROA AL VIENTO' : twa < 75 ? 'CEÑIDA' : twa < 105 ? 'TRAVÉS' : twa < 155 ? 'LARGO' : 'EMPOPADA'; }

// =====================================================================================
//  MODOS
// =====================================================================================
const MODES = {
  kite: { name: 'KITESURF', k: 1.5, foil: false, knob: 'SALTO' },
  sup: { name: 'PÁDEL SURF', k: 1, foil: false, knob: 'SPRINT' },
  wing: { name: 'WING FOIL', k: 1.4, foil: true, takeoff: 4.4, knob: 'PUMP' },
};
const FOIL_H = 0.55;   // altura de la tabla sobre el agua cuando vuela el foil
