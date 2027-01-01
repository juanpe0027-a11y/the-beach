'use strict';
// =====================================================================================
//  LA CAMISETA DE IR EN MOTO: suelta y movida por el viento. La lleva quien va en las motos de motocross (motocross.js), con el casco.
//  Se hace con el torso de banista.glb, que ya está cargado y tiene los mismos huesos que los personajes: se hincha un poco y el programa de
//  la gráfica la infla por la espalda, la hace ondear por abajo y por las mangas y la echa hacia el lado contrario al que gira el cuerpo.
//  CAMISETA.pon(h, sí o no, color, viento de 0 a 1, tirón de lado, segundos)
// =====================================================================================
const CAMISETA = (() => {
  const NOM = 'camiseta_mx';
  const VERT = `
    uniform vec3 uCam;   // el tiempo, el viento y el tirón de lado
    varying vec3 vCam;
    vec3 camPeso(vec3 p) {   // cuánto se suelta: por abajo, por la manga y por la espalda
      return vec3(smoothstep(1.33, 0.93, p.y), smoothstep(0.17, 0.27, abs(p.x)) * step(1.2, p.y), smoothstep(0.05, -0.06, p.z));
    }
    float camOnda(vec3 p, float a) {
      return 0.6 * sin(uCam.x * 27.0 + p.y * 36.0 + p.x * 15.0 + a) + 0.4 * sin(uCam.x * 43.0 - p.y * 58.0 + p.x * 31.0 + p.z * 22.0 + a);
    }
    void main() {
      vCam = position;`;
  const NORMAL = `#include <beginnormal_vertex>
      vec3 cw = camPeso(position);
      float cs = uCam.y * (0.25 + cw.x + 0.8 * cw.y) * (0.4 + 0.6 * max(cw.z, cw.y));
      objectNormal = normalize(objectNormal + vec3(0.3 * camOnda(position, 0.8), 0.75 * camOnda(position, 1.6), 0.0) * cs);`;
  const FORMA = `#include <begin_vertex>
      float cuello = smoothstep(1.47, 1.40, position.y);
      float co = 0.012 + 0.012 * smoothstep(0.1, 0.15, abs(position.x)) + cuello * (0.006 + 0.02 * cw.x + 0.016 * cw.y);
      co += cuello * uCam.y * (0.045 * cw.z * smoothstep(1.4, 1.2, position.y) + 0.021 * cs * camOnda(position, 0.0));
      transformed += normal * max(co, 0.006);
      transformed.z -= 0.035 * uCam.y * cw.x * cw.z;
      transformed.y += 0.03 * uCam.y * cw.x * cw.z;
      transformed.x += uCam.z * 0.055 * cw.x;`;
  // el dibujo de la espalda, blanco: una moto cruzada y el nombre del juego
  let DIB = null;
  const dibujo = () => DIB ||= canvasTex(256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = c.fillStyle = '#fff';
    c.lineWidth = 11;
    c.lineCap = c.lineJoin = 'round';
    c.save();
    c.translate(128, 96);
    c.rotate(-0.32);
    for (const x of [-62, 62]) { c.beginPath(); c.arc(x, 26, 27, 0, TAU); c.stroke(); }
    c.beginPath();
    c.moveTo(-62, 26); c.lineTo(-14, 14); c.lineTo(20, 18); c.lineTo(38, -28); c.lineTo(62, 26); c.moveTo(38, -28); c.lineTo(20, -40);
    c.stroke();
    c.beginPath();
    c.moveTo(-78, -24); c.lineTo(-20, -14); c.lineTo(34, -20); c.lineTo(20, 8); c.lineTo(-18, 8); c.closePath();
    c.fill();
    c.restore();
    c.font = 'italic 900 43px Arial';
    c.textAlign = 'center';
    c.fillText('THE BEACH', w / 2, 218, 240);
  });
  function tela(color) {
    const m = MAT(0xffffff, 0.92, 0, { side: T.DoubleSide }), u = { uCam: { value: V3() }, uCol: { value: new T.Color(color) }, uDib: { value: dibujo() }, uLis: { value: 0 } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('void main() {', VERT).replace('#include <beginnormal_vertex>', NORMAL).replace('#include <begin_vertex>', FORMA);
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vCam; uniform vec3 uCol; uniform sampler2D uDib; uniform float uLis; void main() {')
        .replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb = uCol * (vCam.y > 1.455 || abs(vCam.x) > 0.262 || vCam.y < 0.926 ? 0.55 : 1.0);
      vec2 du = vec2(0.5 - vCam.x / 0.27, (vCam.y - 1.08) / 0.27);
      if (uLis < 0.5 && vCam.z < 0.03 && du.x > 0.0 && du.x < 1.0 && du.y > 0.0 && du.y < 1.0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9), texture2D(uDib, du).a);
      if (uLis > 0.5) {   // la de la bici: negra arriba, gris abajo y unas rayas que se van cerrando
        float ba = 1.345 - vCam.y - 0.35 * vCam.x * vCam.x, fo = 0.055 - 0.07 * ba, ra = fract(ba / 0.052), cu = step(abs(vCam.x), 0.2);
        vec3 gri = mix(vec3(0.03), vec3(0.13, 0.125, 0.145), smoothstep(0.0, 0.36, ba) * cu);
        float li = ba < 0.027 ? 1.0 : ba > 0.104 && ba < 0.36 ? step(ra, clamp(0.72 - 1.9 * (ba - 0.1), 0.14, 0.7)) : 0.0;
        vec3 tin = ba < 0.027 ? vec3(0.3, 0.3, 0.32) : mix(vec3(0.15, 0.15, 0.17), vec3(0.022), smoothstep(0.12, 0.2, ba));
        diffuseColor.rgb = mix(gri, tin, step(0.0, ba) * li * cu);
      }`);   // el cuello y los dobladillos
    };
    m.customProgramCacheKey = () => 'camiseta';
    return { m, u };
  }
  function haz(h, color) {
    const p = BANISTA && BANISTA.torso;
    if (!p) return null;
    const L = p.n.map(n => h.sc.getObjectByName(n));
    if (!L.every(Boolean)) return null;   // un cuerpo con otros huesos: se queda con lo suyo
    const { m, u } = tela(color), o = new T.SkinnedMesh(p.g, m);
    o.name = NOM;
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    h.sc.add(o);
    o.bind(new T.Skeleton(L, p.i), p.b);
    return { o, u };
  }
  function pon(h, si, color = 0, v = 0, lado = 0, listas = 0) {   // listas: 1, la de la bici de montaña (bici-ropa.js)
    if (!h || !h.sc) return;
    let c = h.mxT;
    if (!si) {
      if (c && c.o) c.o.visible = false;
      return;
    }
    if (!c) {
      const X = [];
      h.sc.traverse(o => { if (o.name === NOM) X.push(o); });   // venía copiada de otro que la llevaba puesta
      for (const o of X) o.removeFromParent();
      if (!BANISTA) return;
      c = h.mxT = haz(h, color) || {};
    }
    if (!c.o) return;
    c.o.visible = true;
    c.u.uCol.value.set(color);
    c.u.uLis.value = listas;
    c.u.uCam.value.set(GAME.t % 600, clamp(v, 0, 1), clamp(lado, -1.5, 1.5));
  }
  return { pon };
})();
