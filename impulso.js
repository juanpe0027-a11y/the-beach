'use strict';
// =====================================================================================
//  EL IMPULSO del kite antes de saltar: sentado a ras de agua contra el canto, y estirón
// =====================================================================================
//  Mientras se carga el salto (R.charge) se deja caer hacia barlovento hasta tener el culo casi en el agua: la tabla de canto con la
//  punta levantada, la pierna de delante estirada, la de detrás doblada, los brazos largos y un muro de espuma detrás. Al soltar se
//  estira de golpe sobre el canto y sale. No guarda nada propio: R.charge ya viaja a los demás (st.c) y en el aire queda en R.air.ca.
const IMPULSO = (() => {
  const TUMBA = 0.74, SALE = 0.34;   // cuánto se tumba y lo que tarda en ponerse derecho al salir
  const v = V3(), w = V3(), S = x => { x = clamp(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };
  const va = () => GAME.mode === 'kite' && R.state === 'ride' && !R.pasa;
  const k = () => va() ? S(R.charge * 1.15) * smooth(2, 6, R.v) : 0;
  const queda = A => A && A.ca ? S(A.ca * 1.15) * (1 - S(A.t / SALE)) : 0;   // lo que le queda de tumbado recién salido
  // lo que hay que sumar a la inclinación, a la punta y a la altura para que el canto siga clavado en el agua
  const ang = () => -R.s * TUMBA * k(), salida = A => TUMBA * queda(A);
  const punta = () => 0.13 * k() * (Math.cos(R.yaw) >= 0 ? 1 : -1);
  const baja = () => -0.9 * (1 - Math.cos(TUMBA * k())) - 0.04 * k();
  function cuerpo(J, A) {
    const q = A ? queda(A) : k(), est = A && A.ca ? Math.sin(Math.PI * clamp(A.t / 0.7, 0, 1)) * A.ca : 0;
    if (est > 0.01) for (const n of ['hF', 'hB', 'ch', 'sF', 'sB', 'hd', 'aF', 'aB']) J[n].y += 0.12 * est;   // el estirón: las piernas rectas
    if (q > 0.001) {
      const s = Math.cos(R.yaw) >= 0 ? 1 : -1, on = (n, x, y, z) => J[n].lerp(v.set(x, y, z), q), hx = -0.13 * s;
      on('hF', hx + 0.1, 0.47, -0.42); on('hB', hx - 0.1, 0.47, -0.42);
      on('ch', hx + 0.05 * s, 0.86, -0.36); on('sF', hx + 0.05 * s + 0.18, 0.9, -0.34 - 0.05 * s); on('sB', hx + 0.05 * s - 0.18, 0.9, -0.34 + 0.05 * s);
      on('hd', hx + 0.1 * s, 1.15, -0.24); on('aF', hx + 0.05 * s + 0.2, 0.98, 0.18); on('aB', hx + 0.05 * s - 0.2, 0.98, 0.18);
      J.fw.lerp(v.set(0.34 * s, 0, 0.94), q).normalize();
      TABF.codo(w.set(0, 0, 0), J.sF, J.aF, 1, -0.7, -0.2); J.eF.lerp(w, q); TABF.codo(w, J.sB, J.aB, -1, -0.7, -0.2); J.eB.lerp(w, q);
    }
    if (q > 0.001 || est > 0.01) { kneeIK(J.hF, J.fF, 0.43, 0.43, J.kF); kneeIK(J.hB, J.fB, 0.43, 0.43, J.kB); }
  }
  // el muro de agua que levanta el canto, desde el pie de detrás y hacia barlovento
  function espuma() {
    const q = k(); if (q < 0.25) return; const s = Math.cos(R.yaw) >= 0 ? 1 : -1, n = 3 + Math.round(15 * q), cx = Math.cos(R.h), cz = Math.sin(R.h);
    for (let i = 0; i < n; i++) {
      const l = 0.25 - Math.random() * 1.1, f = 0.5 + Math.random() * 0.5, x = R.x + cx * l, z = R.z + cz * l;
      emit(x, surfaceH(x, z, GAME.t) + 0.04, z, cx * R.v * 0.25 + WIND.D.x * (1.5 + 2 * f) * q + Math.random() - 0.5, (1.4 + 2.8 * Math.random()) * f * q,
        cz * R.v * 0.25 + WIND.D.z * (1.5 + 2 * f) * q + Math.random() - 0.5, 0.05 + 0.2 * Math.random() ** 2, 0.4 + 0.35 * Math.random());
    }
  }
  return { ang, salida, punta, baja, cuerpo, espuma };
})();
