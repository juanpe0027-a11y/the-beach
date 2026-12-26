// JUGADORES CON DATOS ROTOS: se le mandan al juego fichas mal hechas de todas las clases y se mira que siga andando, también cuando el raro se va.
//   node pruebas/raros.mjs                 todo (un minuto y medio)
//   node pruebas/raros.mjs --solo j,tw     solo esos datos
//   node pruebas/raros.mjs --paseando      solo de pie en la playa; con --jugando, solo mientras haces cada actividad
// Pásala si tocas guardia.js o el modo en que una actividad lee lo de los demás. No hay sala: las fichas se dan a mano, y la página no puede salir a internet.
import { cuantosFallos, di, espera, hay, navegador, sirve, sube } from './navegador.mjs';

const solo = hay('--solo') ? process.argv[process.argv.indexOf('--solo') + 1].split(',') : null;
const casa = await sirve(), chrome = await navegador(), p = await chrome.pagina();
await p.cdp('Emulation.setDeviceMetricsOverride', { width: 480, height: 270, deviceScaleFactor: 1, mobile: false });

// lo que se ejecuta en la página
const PAGINA = `
window.__RAROS = (() => {
  const fot = n => new Promise(ok => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : ok()); f(); });
  const base = () => ({ n: 'Raro', m: 'kite', p: 1, s: 3, x: R.x + 2, y: R.y, z: R.z + 2, q: [0, 0, 0, 1], yw: 0, pw: .5, v: 0, c: 0, vx: 0, vy: 0, vz: 0, wk: [0,0,0,0,0,0,0,0,0,0,0,0],
    b: [R.x + 2, R.y, R.z + 2, 0, 0, 0, 1], k: [R.x, 9, R.z], kq: [0, 0, 0, 1] });
  const ejemplo = (f, v) => f === 's' ? 'texto' : f === 'm' ? 'sup' : f === 'j' ? '{"id":["a"],"h":0,"b":[[0,0]],"t":0,"tj":[[]]}' : f === 'x' || f === 'n' || f === 'p' ? v
    : Array.isArray(f) ? Array.from({ length: Math.max(f[0], 3) + 6 }, (_, i) => ejemplo(f[1][i] || f[2], v)) : Object.fromEntries(Object.keys(f).map(k => [k, ejemplo(f[k], v)]));
  // los que llegan con la forma equivocada y los que la llevan bien pero dicen barbaridades
  const casos = f => [5, -1, 1e300, 'texto', '<img src=x onerror="window.__colado=1">', 'constructor', true, [], [null], [[]], ['a', 'b'], [1, 2], {}, { a: 1 }, { 0: 1, 2: 3 },
    Array(3000).fill(1), [[[[[[[1]]]]]]], ...[0, 1, 2, 3, -1, .5, -1e9, 1e9].map(v => ejemplo(f, v))];
  // los fotogramas se piden a mano y sin dibujar: así son miles en un momento, y el error se ve entero
  let n = 0, id = 'kr0';
  const corto = e => String(e).split('\\n').slice(0, 2).join(' ').replace(/\\(?http\\S+\\/([\\w-]+\\.js)\\S*?:(\\d+):\\d+\\)?/g, '$1:$2').slice(0, 150);
  // que no quede un sitio sin número: no da error, pero ya no se vuelve a ver
  const sitios = () => ({ yo: R.x + R.y + R.z + R.h, velero: KET.S.x + KET.S.z + KET.S.h, pesca: PES.S.x + PES.S.z + PES.S.h, wake: __TW.TRK.x + __TW.TRK.z + __TW.TRK.h,
    buceo: BUC.B[0].x + BUC.B[0].z, varadero: VARADERO.S.x + VARADERO.S.z, vehiculos: CARS.reduce((a, c) => a + c.x + c.z + c.h, 0), gruas: GRUAS.G.reduce((a, q) => a + q.a + q.r, 0),
    carretillas: CARRES.L.reduce((a, q) => a + q.u + q.v, 0), kayaks: PIR.L.reduce((a, k) => a + k.x + k.z, 0), remolques: REM.L.reduce((a, x) => a + x.x + x.z + x.h, 0), camara: camera.position.x + camera.position.y });
  const uno = () => { try { fotograma(); for (const [k, v] of Object.entries(sitios())) if (!Number.isFinite(v)) return 'sin sitio: ' + k; return ''; } catch (e) { return corto(e.stack || e); } };
  function prueba(k, con) {
    const malos = {}, I = GUARDIA.info, dibuja = renderer.render, apunta = (q, i) => { (malos[q] ||= []).push(i); };
    renderer.render = () => {};
    try {
      for (const [i, v] of casos(GUARDIA.FORMA[k]).entries()) {
        const v0 = I.vetos, st = base();
        if (con) st.s = 0;
        peerData(id, { ch: 'kai', st: { ...st, [k]: v } });
        const e = uno() || uno();
        if (e) apunta('FALLA ' + e, i);
        if (I.vetos > v0) { apunta('se le deja de ver: ' + corto(I.porque), i); id = 'kr' + (++n).toString(36); }
        if (e || i % 6 === 5) {   // se va, y no tiene que quedar nada roto
          GUARDIA.sale(id); peerGone(id);
          const q = uno();
          if (q) apunta('SIGUE ' + q, i);
        }
      }
      GUARDIA.sale(id); peerGone(id);
    } finally { renderer.render = dibuja; }
    return malos;
  }
  return { prueba, fot, base, claves: Object.keys(GUARDIA.FORMA) };
})()`;

try {
  await p.abre(casa.puerto);
  if (!await p.cargado(90000)) throw new Error('no carga: ' + p.unicos().join(' · '));
  await p.entra('Beto');
  await p.hasta('GAME.running&&GAME.t>0.3', 45000);
  await p.js('const q=PLACES[0];landAt(q[1],q[2])');
  await p.js(PAGINA);
  const claves = (await p.js('return __RAROS.claves')).filter(k => !solo || solo.includes(k));
  let paran = 0, siguen = 0; const nota = [];
  const conduce = c => `{const q=nearestSpot(-1600,-5,canWalk,300);landAt(...q);Object.assign(${c},{x:q[0],z:q[1],h:0,vh:0,v:3,used:true,seat:1,off:false,hb:0,n:1});CAR=${c};setPh('drive')}`;
  const A_LA_VEZ = [   // qué haces tú, los datos que te pueden tocar entonces y cómo se sale
    ['fútbol', `FUT.entra(5)`, 'fu fj fq', 'FUT.sal()'],
    ['tenis', `TENIS.llega();document.querySelector('#tenis .jugar').click()`, 'te', 'TENIS.sal&&TENIS.sal()'],
    ['vóley', `VOLEY.llega(1);for(let i=0;i<60&&!VOLEY.S.listo;i++)await new Promise(r=>setTimeout(r,100));VOLEY.entra()`, 'vo', 'VOLEY.sal&&VOLEY.sal()'],
    ['minigolf', `MINIGOLF.llega();MINIGOLF.entra();MINIGOLF.empieza(3)`, 'mg', 'MINIGOLF.sal()'],
    ['grúa', `GRUAS.entra(1)`, 'gr hr gv hv gb hb gs cr', 'GRUAS.sal()'],
    ['carretilla', `CARRES.entra(0)`, 'cr gs gb hb gr', 'CARRES.sal()'],
    ['varadero', `VARADERO.ve();VARADERO.entra()`, 'vg vj', 'VARADERO.sal()'],
    ['jeep', conduce('JEEP'), 'j cs pa vq tv ct pc rg sl vi mx rm', `CAR.v=0;setPh('free')`],
    ['buggy en el circuito', `{const q=TRAZO.punto(-6);landAt(q[0],q[1])}`, 'bg mx j vq tv', ''],
    ['velero', sube('KET.S', 'KET'), 'vl kj sw an', 'KET.leave()'],
    ['pesca', sube('PES.S', 'PES'), 'pe kj', 'PES.leave()'],
    ['wake', sube('__TW.TRK', '__TW'), 'tw tb', '__TW.leave()'],
    ['buceo', `{const q=PLACES[0];landAt(q[1],q[2]);BUC.monta(BUC.B[0])}`, 'bu', 'BUC.leave()'],
    ['a pulmón', `{const q=APN.PILAR.find(q=>APN.base(q[0],q[1])<-7);NAD.entra(q[0]+6,q[1]+3,0);for(let i=0;i<80&&!APN.puede();i++)await new Promise(r=>setTimeout(r,100));APN.entra();
      if(WK.ph!=='apnea')throw Error('no entra')}`, 'ap an bu', 'APN.sal()'],
  ];
  if (!hay('--paseando')) for (const [que, entra, suyas, sale] of A_LA_VEZ) {
    const L = suyas.split(' ').filter(k => claves.includes(k));
    if (!L.length) continue;
    try { await p.js(`${entra};await __RAROS.fot(3)`); } catch (e) { di(false, que + ': no se puede empezar', e.message.split('\n')[0]); continue; }
    for (const k of L) for (const con of [0, 1]) for (const [q, M] of Object.entries(await p.js(`return __RAROS.prueba('${k}',${con})`))) {
      if (q.startsWith('FALLA')) paran += M.length;
      if (q.startsWith('SIGUE')) siguen += M.length;
      nota.push(`${que}, ${k}: ${q}  [${M.join(',')}]`);
    }
    try { await p.js(`${sale};if(WK.ph!=='free')setPh('free');R.state='walk';await __RAROS.fot(2)`); } catch (e) { nota.push(que + ', al salir: ' + e.message.split('\n')[0]); }
  }
  await p.js('const q=PLACES[0];landAt(q[1],q[2])');
  if (!hay('--jugando')) for (const k of claves) for (const con of [0, 1]) for (const [q, L] of Object.entries(await p.js(`return __RAROS.prueba('${k}',${con})`))) {
    if (q.startsWith('FALLA')) paran += L.length;
    if (q.startsWith('SIGUE')) siguen += L.length;
    nota.push(`${k}${con ? ' (en el agua)' : ''}: ${q}  [${L.join(',')}]`);
  }
  if (nota.length) console.log('Con datos rotos en:\n  ' + nota.join('\n  '));
  di(!paran, 'ningún dato roto hace fallar un fotograma', paran ? paran + ' casos' : '');
  di(!siguen, 'cuando se va, no queda nada roto', siguen ? siguen + ' casos' : '');
  di(!await p.js('return window.__colado===1'), 'no se puede colar código en un texto');
  if (p.errores.length) console.log('Errores:\n  ' + p.unicos().join('\n  '));

  // y si aun así algo se cuela: el juego sigue, se aparta a los de la sala y vuelven los que están bien
  const t = await p.js(`const f=window.__EQ&&TENIS.tick,sano=()=>peerData('ksano',{ch:'leo',st:{...__RAROS.base(),n:'Sano'}});
    window.__iv=setInterval(sano,300);sano();peerData('kmalo',{ch:'kai',st:{...__RAROS.base(),n:'Malo'}});window.__iw=setInterval(()=>peerData('kmalo',{ch:'kai',st:{...__RAROS.base(),n:'Malo'}}),300);
    await __RAROS.fot(5);const u=updateRider;window.__pon=1;updateRider=(a,b)=>{if(window.__pon&&NET.peers.kmalo)throw new Error('roto a propósito');return u(a,b);};return GAME.t`);
  await espera(9000);
  const q = await p.js('return {t:GAME.t,sano:!!(NET.peers.ksano&&NET.peers.ksano.vis),malo:!!NET.peers.kmalo}');
  di(q.t > t + 3, 'con un jugador que lo rompe todo, el juego sigue', (q.t - t).toFixed(1) + ' s');
  di(q.sano && !q.malo, 'se aparta al que falla y el otro vuelve', JSON.stringify(q));
  await p.js('clearInterval(window.__iv);clearInterval(window.__iw);window.__pon=0');
} finally { await chrome.cierra(); casa.cierra(); }
console.log(cuantosFallos() ? '\nHAY FALLOS' : '\nTODO BIEN');
process.exit(cuantosFallos() ? 1 : 0);
