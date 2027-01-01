// DOS JUGADORES EN UNA SALA DE MENTIRA: Ana hace cosas y Beto mira si las ve. La sala vive en este programa: nunca se conecta a la de verdad.
//   node pruebas/sala.mjs                    los dos con el código de esta carpeta (un par de minutos)
//   node pruebas/sala.mjs --contra HEAD      Beto lleva otra versión, la de ese commit: comprueba que la nueva y la vieja se entienden
//   node pruebas/sala.mjs --contra HEAD --al-reves     Ana lleva la vieja
//   node pruebas/sala.mjs --solo jeep,kayak     solo las que lleven esas palabras (también: pasajero, tarde, se va)
//   node pruebas/sala.mjs --apunta           guarda en sala.json la forma de los datos nuevos (cuando has añadido una clave a propósito)
// Pásala si tocas algo de la sala (netSend, updatePeers, posePeer, compartir.js, equipo.js) o cómo se sube uno a las cosas.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { RAIZ, cuantosFallos, di, espera, hay, navegador, sirve, sube } from './navegador.mjs';

// =====================================================================================
//  LA SALA: un árbol de datos en memoria que se comporta como la de Firebase
// =====================================================================================
const RETRASO = 60;   // milésimas que tarda un mensaje, como en la vida real
let datos = {}; const oyentes = new Map();
const partes = r => r.split('/').filter(Boolean);
// Firebase no guarda vacíos: ni null, ni listas ni objetos sin nada
function limpia(v) {
  if (v == null) return null; if (typeof v !== 'object') return v; if (v['.sv']) return Date.now();
  if (Array.isArray(v)) { const l = v.map(limpia); while (l.length && l[l.length - 1] === null) l.pop(); return l.length ? l : null; }
  const o = {}; let n = 0; for (const k in v) { const x = limpia(v[k]); if (x !== null) { o[k] = x; n++; } } return n ? o : null;
}
function pon(ops) {
  ops = ops.map(([r, v]) => [r, limpia(v)]);
  for (const [r, v] of ops) { const P = partes(r), u = P.pop(); let o = datos; for (const k of P) o = o[k] && typeof o[k] === 'object' ? o[k] : (o[k] = {}); if (v === null) delete o[u]; else o[u] = v; if (/tatanka\/players\/[^/]+(\/st.*)?$/.test(r)) apunta(r, v); }
  const m = `data: ${JSON.stringify({ ops })}\n\n`; setTimeout(() => { for (const o of oyentes.values()) o.res.write(m); }, RETRASO);
}
function antes(req, res) {
  const u = new URL(req.url, 'http://localhost'); if (!u.pathname.startsWith('/__sala/')) return false;
  if (u.pathname === '/__sala/oye') {
    const yo = u.searchParams.get('yo'); res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' }); res.write(`data: ${JSON.stringify({ todo: datos })}\n\n`); oyentes.set(yo, { res, cortar: new Set() });
    req.on('close', () => { const o = oyentes.get(yo); oyentes.delete(yo); if (o && o.cortar.size) pon([...o.cortar].map(r => [r, null])); });
  } else { let t = ''; req.on('data', d => { t += d; }); req.on('end', () => { const d = JSON.parse(t), o = oyentes.get(d.yo); if (d.alCortar && o) o.cortar.add(d.alCortar); if (d.ops.length) pon(d.ops); res.writeHead(200).end(); }); }
  return true;
}

// ---- la forma de lo que se manda: conviven versiones distintas, así que una clave no puede cambiar de tipo ni sus listas de orden
const FICHA = join(RAIZ, 'pruebas/sala.json'), CONOCIDA = existsSync(FICHA) ? JSON.parse(readFileSync(FICHA, 'utf8')) : {}, vista = {}, raras = new Set();
const tipo = v => v === null ? '-' : Array.isArray(v) ? 'l' : typeof v === 'object' ? 'o' : typeof v === 'number' || typeof v === 'boolean' ? 'n' : 's';
const forma = v => tipo(v) === 'l' ? 'l' + v.map(tipo).join('') : tipo(v);
const junta = (a = '', b) => { if (a[0] !== 'l' || b[0] !== 'l') return b; let s = 'l'; for (let i = 1; i < Math.max(a.length, b.length); i++) s += (a[i] || '-') === '-' ? b[i] || '-' : a[i]; return s; };
const choca = (a, b) => a[0] !== b[0] || a[0] === 'l' && [...a].some((c, i) => i && b[i] && c !== '-' && b[i] !== '-' && c !== b[i]);
function apunta(r, v) {
  const P = partes(r), i = P.indexOf('st'), st = i < 0 ? v && v.st : i === P.length - 1 ? v : { [P[i + 1]]: v }; if (!st || i >= 0 && P.length > i + 2) return;
  for (const [k, x] of Object.entries(st)) { if (x === null) continue; const f = forma(x); if (CONOCIDA[k] && choca(CONOCIDA[k], f)) raras.add(`${k}: era ${CONOCIDA[k]} y ahora ${f}`); vista[k] = junta(vista[k], f); }
}

// =====================================================================================
//  LOS DOS JUEGOS
// =====================================================================================
const cual = hay('--contra') && process.argv[process.argv.indexOf('--contra') + 1]; let vieja = null;
if (cual) {   // la otra versión se saca aparte, sin tocar esta carpeta
  vieja = mkdtempSync(join(tmpdir(), 'playa-vieja-')); const zip = join(vieja, 'v.tar');
  execFileSync('git', ['archive', '--format=tar', '-o', zip, cual], { cwd: RAIZ }); execFileSync('tar', ['-xf', 'v.tar'], { cwd: vieja }); rmSync(zip);
}
// la página puede pedir la Firebase de Google, pero quien responde es esta prueba; y no puede conectarse a ninguna base de datos de fuera
const GOOGLE = 'https://www.gstatic.com', permiso = `default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: ${GOOGLE}; connect-src 'self' data: blob:`;
const nuevo = await sirve({ antes, permiso }), otro = vieja ? await sirve({ antes, permiso, raiz: vieja }) : nuevo, [casaA, casaB] = hay('--al-reves') ? [otro, nuevo] : [nuevo, otro];
const chrome = await navegador(), A = await chrome.pagina(), B = await chrome.pagina(), falsa = readFileSync(join(RAIZ, 'pruebas/firebase-falsa.js'), 'utf8');
for (const p of [A, B]) {   // pantalla pequeña: son dos juegos a la vez en el mismo ordenador
  p.oye(m => { if (m.method === 'Fetch.requestPaused') p.cdp('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'text/javascript' }],
    body: Buffer.from(/firebase-app/.test(m.params.request.url) ? falsa : '').toString('base64') }).catch(() => {}); });
  await p.cdp('Fetch.enable', { patterns: [{ urlPattern: GOOGLE + '/*' }] }); await p.cdp('Emulation.setDeviceMetricsOverride', { width: 640, height: 360, deviceScaleFactor: 1, mobile: false });
}
async function entra(p, casa, nombre) {
  await p.abre(casa.puerto); if (!await p.cargado(90000)) throw new Error(nombre + ' no carga: ' + p.unicos().join(' · '));
  if (!await p.hasta('window.firebase', 9000) || !await p.js('return firebase.deMentira===true')) throw new Error('se ha cargado la Firebase de verdad: la prueba se para');
  await p.entra(nombre); if (!await p.hasta('GAME.running&&GAME.t>0.3&&NET.connected', 45000)) throw new Error(nombre + ' no entra en la sala');
}

// lo que Beto sabe de Ana
const ANA = `Object.values(NET.peers).find(P=>P.st&&P.st.n==='Ana')`, cerca = (a, b, m) => a && b && a.every(Number.isFinite) && b.every(Number.isFinite) && Math.hypot(a[0] - b[0], a[1] - b[1]) < m;
// [qué, lo que hace Ana, cuánto espera (ms de juego), dónde está en casa de Ana, dónde lo ve Beto, qué más tiene que ver Beto, metros de margen]
const yoA = '[R.x,R.z]', ella = `(P=>P&&P.vis&&[P.pos.x,P.pos.z])(${ANA})`, coche = c => [`[${c}.x,${c}.z]`, `[${c}.x,${c}.z]`, `${c}.who===(${ANA}).id`];
const alMar = m => `setMode('${m}');const p=nearestSpot(900,-420,seaOK,1500);sailAt(...p)`;
const conduce = c => `const p=nearestSpot(-1600,-5,canWalk,300);landAt(...p);VUELCO.quita(${c});Object.assign(${c},{x:p[0],z:p[1],h:0,vh:0,v:3,used:true,seat:1,off:false,hb:0,n:(${c}.n||0)+1});CAR=${c};setPh('drive');settleCar(-1)`;
const COSAS = [
  ['andar', `const p=PLACES[0];landAt(p[1],p[2]);IN.kb.KeyW=true`, 1800, yoA, ella, `(${ANA}).st.s===3`, 4],
  ['kitesurf', `IN.kb.KeyW=false;${alMar('kite')}`, 2500, yoA, ella, `(${ANA}).vis.kite`, 9],
  ['quitarse la tabla en el aire', `IN.kb.KeyW=false;${alMar('kite')};setInterval(()=>{if(R.air&&window.__alto){R.y=16;R.vy=0;R.v=3;R.air.t=1}},8);window.__alto=1;startAir(9,.6);setTimeout(()=>IN.R.x=1,300)`, 1800, yoA, ella,
    `(P=>P.st.tf&&P.st.tf[1]>.9&&P.vis.board.position.length()>.5)(${ANA})`, 9],
  ['un raley con la barra suelta', `IN.R.x=0;R.air&&(R.air.tf=null);setTimeout(()=>{IN.R.y=1},400)`, 1300, yoA, ella, `(P=>P.st.ra&&P.vis.board.position.length()>.15)(${ANA})`, 9],
  ['wing foil', 'window.__alto=0;IN.R.y=0;' + alMar('wing'), 2500, yoA, ella, `(${ANA}).vis.wing`, 9],
  ['electrofoil', `setSup('e_azul');${alMar('sup')}`, 2500, yoA, ella, `(${ANA}).st.sb==='e_azul'&&(${ANA}).vis.board.visible`, 9],
  ['pádel surf', `setSup('menta');${alMar('sup')}`, 2000, yoA, ella, `(${ANA}).st.m==='sup'`, 6],
  ['mortal desde el Pantalán', `pierSobre(...pw(1000,8.8));R.h=WK.cy=VDIR;setTimeout(()=>MORTAL.pide('atras'),300)`, 1500, yoA, ella, `(${ANA}).st.sw&&(${ANA}).st.sw[0]===3`, 9],
  ['nadar', `setMode('kite');const p=PLACES[0],q=nearestSpot(p[1],p[2]-150,seaOK,900);landAt(p[1],p[2]);NAD.entra(q[0],q[1],0)`, 1500, yoA, ella, `(${ANA}).st.sw`, 4],
  ['kayak', `KAY.coge(PIR.L[0]);const q=nearestSpot(900,-420,seaOK,1500);Object.assign(KAY.S.k.o,{x:q[0],z:q[1]});IN.kb.KeyW=true`, 2500, '[KAY.S.k.o.x,KAY.S.k.o.z]', '[PIR.L[0].x,PIR.L[0].z]', `PIR.L[0].o&&PIR.L[0].o.de===(${ANA}).id`, 5],
  ['velero', `IN.kb.KeyW=false;IN.kb.Enter=true;await new Promise(r=>setTimeout(r,700));IN.kb.Enter=false;${sube('KET.S', 'KET')}`, 3000, '[KET.S.x,KET.S.z]', '[KET.S.x,KET.S.z]', `(${ANA}).st.vl`, 9],
  ['barca de pesca', `KET.leave();${sube('PES.S', 'PES')}`, 3000, '[PES.S.x,PES.S.z]', '[PES.S.x,PES.S.z]', `(${ANA}).st.pe`, 9],
  ['barca de buceo', `PES.leave();const p=PLACES[0];landAt(p[1],p[2]);BUC.monta(BUC.B[0])`, 2500, '[BUC.B[0].x,BUC.B[0].z]', '[BUC.B[0].x,BUC.B[0].z]', `(${ANA}).st.bu`, 12],
  ['barca de wake', `BUC.leave();${sube('__TW.TRK', '__TW')}`, 3000, '[__TW.TRK.x,__TW.TRK.z]', '[__TW.TRK.x,__TW.TRK.z]', `(${ANA}).st.tw`, 9],
  ['conducir el jeep', `__TW.leave();${conduce('JEEP')};IN.kb.KeyW=true`, 2500, ...coche('JEEP'), 9],
  ['ir en skate', `IN.kb.KeyW=false;carReset();setPh('free');landAt(...PASEO.at(66.9,-1.5));await new Promise(r=>setTimeout(r,600));SKATE.coge();Object.assign(SKATE.S.k,SKF.nuevo({x:PASEO.at(140,1)[0],z:PASEO.at(140,1)[1],y:groundH(...PASEO.at(140,1)),v:3}))`, 1500, yoA, ella, `(${ANA}).st.sk&&(${ANA}).vis.ska&&(${ANA}).vis.ska.visible`, 6],
  ['volcar con el quad', `SKATE.S.on&&SKATE.sal();IN.kb.KeyW=false;carReset();setPh('free');${conduce('QUAD')};QUAD.v=13;IN.kb.KeyW=IN.kb.KeyD=true`, 6500, '[QUAD.x,QUAD.z]', '[QUAD.x,QUAD.z]', 'VUELCO.tumbado(QUAD)', 5],
];
const solo = hay('--solo') && process.argv[process.argv.indexOf('--solo') + 1], toca = n => !solo || solo.split(',').some(p => n.includes(p));
async function juegan() {
  await entra(A, casaA, 'Ana'); await entra(B, casaB, 'Beto'); await B.js('const p=PLACES[0];landAt(p[1]+3,p[2])');
  di(await A.hasta(`Object.values(NET.peers).some(P=>P.vis&&P.st.n==='Beto')`, 9000) && await B.hasta(`(${ANA})&&(${ANA}).vis`, 9000), 'se ven el uno al otro');
  if (toca('guardia') && await A.js(CON_GUARDIA) && await B.js(CON_GUARDIA)) await guardia();
  for (const [n, haz, ms, enA, enB, ademas, margen] of COSAS.filter(c => toca(c[0]))) {
    const a0 = A.errores.length, b0 = B.errores.length; let ok = false, nota = '';
    try {
      await A.js(haz); await A.juega(ms); let a, b;
      for (let i = 0; i < 25 && !ok; i++) { [a, b] = await Promise.all([A.js(`return ${enA}`), B.js(`return ${enB}`)]); ok = cerca(a, b, margen) && await B.js(`return !!(${ademas})`); if (!ok) await espera(200); }
      if (!ok) nota = `Ana ${JSON.stringify(a?.map(Math.round))}, Beto lo ve en ${JSON.stringify(b && b.map?.(Math.round))}; lo demás: ${await B.js(`return !!(${ademas})`)}`;
    } catch (e) { nota = e.message.split('\n')[0]; }
    const err = [...A.unicos(a0).map(e => 'Ana: ' + e), ...B.unicos(b0).map(e => 'Beto: ' + e)]; if (err.length) { ok = false; nota += ' ' + err.join(' · '); } di(ok, 'Beto ve a Ana: ' + n, nota);
  }
  if (toca('minigolf') && await A.js('return !!window.__GOL') && await B.js('return !!window.__GOL')) await minigolf(); if (toca('fútbol') && await A.js('return !!window.__FUT') && await B.js('return !!window.__FUT')) await futbol(); if (toca('buggy') && await A.js('return !!window.__BUG')) await buggys(); if (toca('minimotos') && await A.js('return !!window.__MIN')) await minimotos(); if (toca('motocross')) await motocross(); if (toca('paramotor') && await A.js('return !!window.__PMO')) await paramotor(); if (toca('grua') && await A.js('return !!window.__CAR')) await puerto(); if (toca('bar') && await A.js('return !!window.__SEN') && await B.js('return !!window.__SEN')) await bar(); if (toca('voley') && await A.js('return !!window.__VOL') && await B.js('return !!window.__VOL')) await voley(); if (toca('tenis') && await A.js('return !!(window.__TEN&&TENIS.net)') && await B.js('return !!(window.__TEN&&TENIS.net)')) await tenis(); if (toca('zodiac') && await A.js('return !!window.__ZOD') && await B.js('return !!window.__ZOD')) await zodiac(); if (toca('pasajero')) await pasajero(); await limpio(A, 'Ana'); await limpio(B, 'Beto'); if (toca('tarde')) await tarde(); if (toca('se va')) await seVa();
  if (toca('aparcado') && await A.js('return !!window.__APA')) await aparcado();
  if (toca('nave') && await A.js('return !!window.__PUE') && await B.js('return !!window.__PUE')) await nave();
  if (toca('varadero') && await A.js('return !!window.__VAR') && await B.js('return !!window.__VAR')) await varadero();
  di(!raras.size, 'los datos de la sala no han cambiado de forma', [...raras].join(' · '));
  await limpio(B, 'Beto');
  const nuevas = Object.keys(vista).filter(k => !CONOCIDA[k]);
  if (hay('--apunta')) { const t = { ...CONOCIDA }; for (const k in vista) t[k] = junta(t[k], vista[k]); writeFileSync(FICHA, JSON.stringify(Object.fromEntries(Object.entries(t).sort(([a], [b]) => a < b ? -1 : 1)), null, 1) + '\n'); console.log('Apuntadas en sala.json: ' + (nuevas.join(' ') || 'ninguna nueva')); } else if (nuevas.length) console.log('AVISO  claves nuevas en la sala: ' + nuevas.join(' ') + ' · si son a propósito, pasa --apunta');
}
// un coche aparcado (aparcados.js): Ana coge uno, Beto lo ve salir de su plaza y luego los dos cogen a la vez otros distintos
async function aparcado() {
  const e0 = A.errores.length + B.errores.length, vale = await B.js('return !!window.__APA');
  const va = n => `IN.kb.KeyW=false;setPh('free');R.state='walk';const p=URB.libres.filter(p=>p.k<3&&p.x<-1300&&p.x>-1600)[${n}],q=nearestSpot(p.x-Math.sin(p.h)*2,p.z+Math.cos(p.h)*2,canWalk,9);window.__p=p;landAt(...q)`;
  const sube = `const c=APARCADOS.LUG.map(i=>CARS[i]).find(c=>c.pk===__p);if(!c)return false;Object.assign(c,{used:true,seat:1,off:false,n:(c.n||0)+1});CAR=c;setPh('drive');IN.kb.KeyW=true;return true`;
  await A.js(va(2)); if (vale) await B.js(va(2).replace('landAt(...q)', 'landAt(q[0]+6,q[1])')); await A.juega(1200); const cogido = await A.js(sube); await A.juega(1500); await A.js('IN.kb.KeyW=false;CAR.v=0');
  const suyo = `(P=>P&&CARS.find(c=>c.who===P.id))(${ANA})`;
  if (vale) {
    await espera(1200); const a = await A.js('return [CAR.x,CAR.z,CARS.indexOf(CAR)]'), b = await B.js(`const c=${suyo};return c&&c.pk?[c.x,c.z,CARS.indexOf(c),c.pk===__p,__p.us]:null`);
    di(cogido && b && b[3] && b[2] === a[2] && Math.hypot(a[0] - b[0], a[1] - b[1]) < 3, 'Beto ve a Ana llevarse un coche aparcado', JSON.stringify([cogido, a, b]));
    await A.js(`setPh('free')`); await espera(900); const l = await B.js(`return CARS[${a[2]}].pk===__p&&!CARS[${a[2]}].who&&[CARS[${a[2]}].x,CARS[${a[2]}].z]`);
    di(l && Math.hypot(a[0] - l[0], a[1] - l[1]) < 3, 'y al bajarse, sigue donde lo ha dejado', JSON.stringify([a, l]));
    // los dos a la vez y en el mismo hueco, cada uno con el suyo
    await Promise.all([A.js(va(9)), B.js(va(16))]); await A.juega(1200);
    const mismo = `{const c=APARCADOS.LUG.map(i=>CARS[i]).find(c=>c.pk===__p),o=CARS[APARCADOS.LUG[5]];if(c&&c!==o){const q=c.pk;APARCADOS.guarda(c);APARCADOS.pon(o,q)}}`;
    await Promise.all([A.js(mismo + sube), B.js(mismo + sube)]); await A.juega(1200); await Promise.all([A.js('IN.kb.KeyW=false;CAR.v=0'), B.js('IN.kb.KeyW=false;CAR.v=0')]); await espera(1500);
    const [p, q] = await Promise.all([A, B].map(p => p.js(`return [CARS.indexOf(CAR),CAR.pk===__p,WK.ph,CAR.x,CAR.z]`))), v = await B.js(`const c=${suyo};return c&&[CARS.indexOf(c),c.x,c.z]`);
    di(p[1] && q[1] && p[0] !== q[0] && p[2] === 'drive' && q[2] === 'drive' && v && v[0] === p[0] && Math.hypot(v[1] - p[3], v[2] - p[4]) < 4, 'dos coches distintos en el mismo hueco: cada uno sigue con el suyo', JSON.stringify([p, q, v]));
    await B.js(`setPh('free')`);
  }
  await A.js(`setPh('free')`); await A.juega(400);
  di(A.errores.length + B.errores.length === e0, 'los coches aparcados, sin errores', [...A.unicos(), ...B.unicos()].join(' · '));
}
// la moto de motocross: Beto ve a Ana saltar y hacer el truco, con el casco puesto, y no se le puede subir detrás
async function motocross() {
  const e0 = A.errores.length + B.errores.length, vale = await B.js('return !!window.__MX');
  await B.js(`setPh('free');{const p=TRAZO.punto(TRAZO.SALTOS[3].s,14);landAt(p[0],p[1])}`);
  if (vale) await B.js(`window.__vm={};clearInterval(window.__iv);window.__iv=setInterval(()=>{const P=${ANA},c=MOTOX.L[0];if(!P||c.who!==P.id)return;__vm.va=1;
    if(P.st.mx&&P.st.mx[1]>.3)__vm.truco=1;if(c.y-groundH(c.x,c.z)>.8)__vm.alto=1;if(P.vis&&P.vis.h.mxC&&P.vis.h.mxC.parent)__vm.casco=1;if(SH.cerca())__vm.sube=1},50)`);
  await A.js(`IN.kb.KeyW=false;setPh('free');R.state='walk';const j=TRAZO.SALTOS[3],[x,z,h]=TRAZO.punto(j.s-28),c=MOTOX.L[0];
    Object.assign(c,{x,z,h,vh:h,v:16,used:true,seat:1,off:false,hb:0,n:(c.n||0)+1,st:0});MOTOX.quita(c);CAR=c;setPh('drive');IN.btn.gas=true;
    clearInterval(window.__mt);window.__mt=setInterval(()=>{const l=MOTOX.labio(c);
      IN.kb.ShiftLeft=MOTOX.volando(c)?c.mx.air>.25:l!==null&&l<.6&&l>.08},16)`);
  await A.juega(3500); await A.js(`clearInterval(__mt);IN.kb.ShiftLeft=IN.btn.gas=false;CAR.v=0`); await A.juega(1500);
  if (vale) di(await B.js(`return __vm.va&&__vm.truco&&__vm.alto&&__vm.casco&&!__vm.sube`), 'Beto ve a Ana saltar en la moto de motocross', JSON.stringify(await B.js('return __vm')));
  await B.js('clearInterval(window.__iv)'); await A.js(`setPh('free')`); await A.juega(400);
  di(A.errores.length + B.errores.length === e0, 'la moto de motocross, sin errores', [...A.unicos(), ...B.unicos()].join(' · '));
}
// el paramotor: Beto ve a Ana volar, con la vela arriba, y no se le puede subir detrás
async function paramotor() {
  const e0 = A.errores.length + B.errores.length, vale = await B.js('return !!window.__PMO');
  await B.js(`setPh('free');landAt(-100,360)`);
  if (vale) await B.js(`window.__vm={y:0};clearInterval(window.__iv);window.__iv=setInterval(()=>{const c=PARA.L[1];if(!c.who||c.who!==${ANA}?.id)return;__vm.y=Math.max(__vm.y,c.m.g.position.y);
    if(PARA.enAire(c)&&PARA.de(c).k>.8)__vm.vela=1;if(SH.cerca())__vm.sube=1},50)`);
  await A.js(`IN.kb.KeyW=false;setPh('free');R.state='walk';{const c=PARA.L[1];Object.assign(c,{x:-110,z:390,h:-Math.PI/2,vh:-Math.PI/2,y:30,v:14,used:true,seat:1,off:false,n:(c.n||0)+1});
    Object.assign(PARA.de(c),{m:'aire',k:1,po:.55,vy:0,vu:null,aire:9});CAR=c;setPh('drive')}`);
  await A.juega(4000); await B.juega(500);
  if (vale) di(await B.js('return __vm.y>20&&__vm.vela&&!__vm.sube'), 'Beto ve a Ana volar en el paramotor', JSON.stringify(await B.js('return __vm')));
  await B.js('clearInterval(window.__iv)'); await A.js(`{const c=CAR;PARA.quita(c);c.v=0;c.x=c.home.x;c.z=c.home.z}setPh('free')`); await A.juega(400);
  di(A.errores.length + B.errores.length === e0, 'el paramotor, sin errores', [...A.unicos(), ...B.unicos()].join(' · '));
}
// las minimotos: los dos a la vez, cada uno en su hueco, con la misma salida; gana quien tarda menos y los dos saben en qué puesto han quedado
async function minimotos() {
  const e0 = A.errores.length + B.errores.length, hay2 = await B.js('return !!window.__MIN');
  const sale = i => `setPh('free');R.state='walk';{const c=MINI.L[${i}],p=MCIR.punto(7);Object.assign(c,{x:p[0],z:p[1],h:p[2],vh:p[2],v:0,used:true,seat:1,off:false,hb:0,n:(c.n||0)+1});
    CAR=c;settleCar(-1);setPh('drive')}MINI.S.fresco=true`;
  const llega = v => `MINI.S.v=[${v},${v}];MINI.S.pr=3*MCIR.LARGO-4;{const c=CAR,p=MCIR.punto(MCIR.LARGO-4);Object.assign(c,{x:p[0],z:p[1],h:p[2],vh:p[2],v:8})}IN.btn.gas=true`;
  await B.js(`setPh('free');landAt(${await A.js('return MCIR.PQ.en(3.4,8.3).join()')})`);
  await A.hasta(`Object.values(NET.peers).some(P=>P.st&&P.st.p&&Math.hypot(P.st.x-MCIR.punto(0)[0],P.st.z-MCIR.punto(0)[1])<60)`, 6000); await A.js(sale(0));
  if (!hay2) { await A.juega(4000); await B.juega(500); di(A.errores.length + B.errores.length === e0, 'Beto, con la versión vieja, no se rompe con las minimotos', B.unicos().join(' · ')); await A.js(`MINI.para();setPh('free')`); return; }
  di(await A.hasta('MINI.S.f===1&&MINI.S.q>9', 4000), 'Ana espera en la parrilla a quien está por allí', JSON.stringify(await A.js('return [MINI.S.f,MINI.S.q]')));
  di(await B.hasta(`/CARRERA DE MINIMOTOS/.test($('trick').textContent)`, 5000), 'a Beto, que está a pie, le avisa');
  await B.js(sale(1)); const j = await B.hasta('MINI.S.f===1', 4000);
  const [g1, g2] = await Promise.all([A, B].map(p => p.hasta('MINI.S.f===2', 14000))), n = await Promise.all([A, B].map(p => p.js('return [MINI.S.n,MINI.S.h,MINI.S.t]')));
  di(j && g1 && g2 && n[0][0] === n[1][0] && n[0][1] !== n[1][1], 'salen los dos a la vez, cada uno de su hueco', JSON.stringify(n));
  const conR = await B.js('return !!window.__RIV');   // la versión vieja no los tiene
  await espera(2500); const rv = conR && await Promise.all([A, B].map(p => p.js('return [MINI.S.nb,...RIVAL.mini.S.B.map(b=>Math.round(b.s))]')));
  if (conR) di(rv[0].length === 6 && rv[0][0] === 5 && rv[0].length === rv[1].length && rv[0].every((v, i) => Math.abs(v - rv[1][i]) < 9), 'los rivales, los mismos y en el mismo sitio para los dos', JSON.stringify(rv));
  await A.js(llega(30)); const f1 = await A.hasta('MINI.S.f===3', 6000); await A.js('IN.btn.gas=false'); await espera(1500);
  await B.js(llega(30)); const f2 = await B.hasta('MINI.S.f===3', 6000); await B.js('IN.btn.gas=false'); await espera(1200);
  const p = await Promise.all([A, B].map(q => q.js('return [MINI.S.pos,MINI.S.de]')));
  di(f1 && f2 && p[0].join() === '1,7' && p[1].join() === (conR ? '2,7' : '2,2'), 'Ana gana y Beto queda segundo', JSON.stringify(p));
  for (const q of [A, B]) await q.js(`CAR.v=0;MINI.para();setPh('free')`);
  di(A.errores.length + B.errores.length === e0, 'las minimotos, sin errores', [...A.unicos(), ...B.unicos()].join(' · '));
}
// el circuito: Beto ve el buggy de Ana, se paran los dos en la salida y es uno contra otro; luego se sube con ella
async function buggys() {
  const e0 = A.errores.length + B.errores.length, hay2 = await B.js('return !!window.__CRO');
  const sale = (i, d) => `IN.kb.KeyW=IN.kb.KeyD=false;setPh('free');R.state='walk';{const c=BUGGYS.L[${i}],p=TRAZO.punto(-4,${d});
    Object.assign(c,{x:p[0],z:p[1],h:p[2],vh:p[2],v:0,used:true,seat:1,off:false,hb:0,n:(c.n||0)+1});c.bu=null;CAR=c;BUGGYS.posa(c,-1);setPh('drive')}CRONO.S.sale=false`;
  if (!hay2) { await A.js(sale(0, -2)); await A.juega(1500); }
  if (!hay2) { di(A.errores.length + B.errores.length === e0, 'Beto, con la versión vieja, no se rompe con el buggy', B.unicos().join(' · ')); await A.js(`setPh('free')`); return; }
  await Promise.all([A.js(sale(0, -2)), B.js(sale(1, 2))]); const f = p => p.hasta(`CRONO.S.f==='corre'&&CRONO.S.riv`, 20000), [a, b] = await Promise.all([f(A), f(B)]);
  di(a && b, 'los dos en la salida: uno contra otro', JSON.stringify(await Promise.all([A, B].map(p => p.js('return [CRONO.S.f,CRONO.S.riv]')))));
  await A.js('CRONO.S.pr=3*TRAZO.LARGO-1;CAR.v=6'); await A.hasta(`CRONO.S.f==='fin'`, 6000); await espera(1500);
  await B.js('CRONO.S.pr=3*TRAZO.LARGO-1;CAR.v=6'); const g = p => p.hasta(`CRONO.S.f==='fin'&&CRONO.S.dicho`, 6000), [c, d] = await Promise.all([g(A), g(B)]);
  const t = await Promise.all([A, B].map(p => p.js(`return CRONO.S.tot`))), [ga, gb] = await Promise.all([A, B].map(p => p.js(`return $('trick').textContent`)));
  di(c && d && t[0] < t[1] && /HAS GANADO/.test(ga) && /GANA ANA/.test(gb), 'los dos saben quién ha ganado', JSON.stringify([t, ga, gb]));
  await B.js(`CAR.v=0;setPh('free');const q=BUGGYS.L[0];landAt(q.x-Math.sin(q.h)*1.6,q.z+Math.cos(q.h)*1.6)`); await A.js('CAR.v=0'); await espera(800);
  const sube2 = await B.hasta('SH.cerca()', 6000); if (sube2) await B.js('SH.empieza(window.__sube||SH.cerca())'); await A.js('IN.kb.KeyW=true'); await A.juega(2000);
  di(sube2 && await B.js(`return WK.ph==='pass'&&CAR===BUGGYS.L[0]`), 'Beto va en el buggy de Ana');
  // de pasajero, y también a pie por allí, se ve la crono de quien corre
  const pone = i => `IN.kb.KeyW=false;{const c=CAR,p=TRAZO.punto(-4,${i});Object.assign(c,{x:p[0],z:p[1],h:p[2],vh:p[2],v:0});CRONO.para();CRONO.S.sale=false}`;
  await A.js(pone(0)); const caja = `!document.getElementById('croM').hidden&&/Crono de Ana/.test(document.getElementById('croM').textContent)`;
  const v1 = await A.hasta(`CRONO.S.f==='corre'`, 15000) && await B.hasta(caja + `&&/Vuelta 1/.test(document.getElementById('croM').textContent)`, 5000);
  await A.js('{const p=TRAZO.punto(6);Object.assign(CAR,{x:p[0],z:p[1]});CRONO.S.pr=TRAZO.LARGO+6}'); di(v1 && await B.hasta(`/Vuelta 2/.test(document.getElementById('croM').textContent)`, 4000), 'el pasajero ve la crono y las vueltas');
  await B.js(`setPh('free');{const p=TRAZO.punto(0,12);landAt(p[0],p[1])}`); di(await B.hasta(caja, 4000), 'y quien está a pie en el circuito, también');
  // parado otra vez en la salida, a media carrera: empieza de nuevo
  await A.js(`CRONO.S.t=9;{const c=CAR,p=TRAZO.punto(-4);Object.assign(c,{x:p[0],z:p[1],h:p[2],vh:p[2],v:0})}`); di(await A.hasta(`CRONO.S.f==='cuenta'`, 9000), 'a media carrera, pararse en la salida empieza otra');
  // el que llega cuando el otro ya está contando se le une
  await A.js(`CRONO.para();CRONO.S.sale=false`); await A.hasta(`CRONO.S.f==='cuenta'`, 9000); await B.js(sale(1, 2)); const [u1, u2] = await Promise.all([A, B].map(p => p.hasta(`CRONO.S.f==='corre'&&CRONO.S.riv`, 9000)));
  di(u1 && u2, 'quien llega con la cuenta empezada sale con él', JSON.stringify(await Promise.all([A, B].map(p => p.js('return [CRONO.S.f,CRONO.S.riv,CRONO.S.t]'))))); await B.js(`CRONO.para();setPh('free')`); await A.js('CRONO.para()'); await A.js('IN.kb.KeyW=false;CAR.v=0');
  di(A.errores.length + B.errores.length === e0, 'el circuito, sin errores', [...A.unicos(), ...B.unicos()].join(' · '));
  await B.js(`setPh('free');const p=PLACES[0];landAt(p[1]+3,p[2])`); await A.js(`setPh('free')`);
}
// la nave de las bobinas: Beto ve el puente que lleva Ana, la bobina que lleva colgada, el hueco que ha dejado y el camión que carga
async function nave() {
  for (const p of [A, B]) await p.js(`IN.kb.KeyW=IN.kb.KeyD=false;setPh('free');PUENTE.llega()`);
  await A.juega(1500); await A.hasta('PUENTE.camion()', 40000); await A.js('PUENTE.entra()'); await B.hasta('PUENTE.S.quien', 8000);
  await A.js(`{const S=PUENTE.S,i=PUENTE.HU.findIndex((h,i)=>S.L[i]===0&&PUENTE.suelta_(i)&&h[0]>5),h=PUENTE.HU[i];window.__i=i;Object.assign(S,{x:h[0],z:h[1],y:h[2],tr:-1,vx:0,vz:0,su:0,sv:0})}`);
  await A.hasta('PUENTE.S.cand===__i', 3000); await A.js('PUENTE.accion();Object.assign(PUENTE.S,{x:1,z:6,y:4.5})'); const i = await A.js('return __i');
  di(await B.hasta(`PUENTE.S.quien&&PUENTE.S.tr===0&&PUENTE.S.L[${i}]===-1&&Math.abs(PUENTE.S.x-1)<.6&&PUENTE.cuantas()===${await A.js('return PUENTE.cuantas()')}`, 9000), 'Beto ve el puente grúa de Ana con la bobina y el hueco');
  await B.js('PUENTE.entra()'); di(await B.js(`return WK.ph!=='puente'`), 'Beto no puede subirse al puente que lleva Ana');
  await A.hasta('PUENTE.camion()', 40000); await B.hasta('PUENTE.camion()', 40000); await A.js('Object.assign(PUENTE.S,{x:1,z:9,y:PUENTE.P0});PUENTE.accion()');
  di(await B.hasta('MUELLE.TRU[8].T2.some(t=>t.box===1010&&t.r===MUELLE.TRU[8].sal)&&PUENTE.S.tr===-1', 9000), 'y el camión que carga se va también en lo de Beto'); await A.js('PUENTE.sal()');
  di(await B.hasta('!PUENTE.S.quien', 8000), 'y queda libre cuando se baja');
}
// el puerto: Beto ve moverse la grúa y la carretilla de Ana, el contenedor que falta en el barco y lo que ella deja en el suelo
async function puerto() {
  const e0 = A.errores.length + B.errores.length, hay2 = await B.js('return !!window.__CAR');
  for (const p of hay2 ? [A, B] : [A]) await p.js(`IN.kb.KeyW=IN.kb.KeyD=false;setPh('free');GRUAS.llega()`);
  await A.juega(1500);
  await A.js(`GRUAS.entra(0);GRUAS.G[0].box=0;{const G=GRUAS,q=G.G[0],i=[...Array(80).keys()].reverse().find(i=>!G.falta(i)&&Math.abs(G.donde(i)[0]-G.CU[0])<9),p=G.donde(i);
    window.__i=i;window.__pg=(u,v,y)=>Object.assign(q,{a:Math.atan2(v+12,u-G.CU[0]),r:Math.hypot(u-G.CU[0],v+12),y,su:0,sv:0,va:0,vr:0});__pg(p[0],p[1],p[2]+2.62)}`);
  await A.hasta('GRUAS.S.cand', 3000); await A.js('GRUAS.accion()'); await A.js('__pg(GRUAS.CU[0]+4,-30,9)'); await A.juega(2000);
  const i = await A.js('return __i');
  if (hay2) {
    di(await B.hasta(`GRUAS.falta(${i})&&GRUAS.G[0].box===${i + 1}&&GRUAS.G[0].q&&Math.abs(GRUAS.G[0].r-${await A.js('return GRUAS.G[0].r')})<.5`, 8000), 'Beto ve la grúa de Ana con el contenedor');
    await B.js('GRUAS.entra(0)'); di(await B.js(`return WK.ph!=='grua'`), 'Beto no puede subirse a la grúa que lleva Ana');
  }
  await A.js('GRUAS.sal()'); await A.juega(500);
  // el barco del oeste. Una versión de antes no lo tiene, y no le pasa nada
  await A.js(`GRUAS.BQ&&(GRUAS.llega(MUELLE.OESTE),GRUAS.entra(3),Object.assign(GRUAS.G[3],{box:150,a:.5,r:21,y:15}),GRUAS.BQ[1].q[1]|=1<<22)`); await A.juega(2000);
  if (hay2 && await A.js('return !!GRUAS.BQ') && await B.js('return !!GRUAS.BQ')) {
    di(await B.hasta('GRUAS.falta(149)&&GRUAS.G[3].box===150&&!!GRUAS.G[3].q&&GRUAS.cuenta()<9', 8000), 'Beto ve la grúa del oeste de Ana y lo que falta de ese barco');
    await B.js('GRUAS.entra(3)'); di(await B.js(`return WK.ph!=='grua'`), 'y tampoco puede subirse a ella');
  }
  await A.js('if(GRUAS.S.on){GRUAS.sal();GRUAS.llega()}'); await A.juega(500); await A.js(`CARRES.entra(1);{const c=CARRES.L[1],e=CARGA.S.L.find(e=>e.t===1);Object.assign(c,{h:-Math.PI/2,u:e.u,v:e.v+c.q.d,y:0,vel:0})}`);
  await A.hasta('CARRES.E.cand', 3000); await A.js('CARRES.accion();Object.assign(CARRES.L[1],{u:-60,v:-28,h:1.2})'); await A.juega(1500);
  if (hay2) di(await B.hasta(`CARRES.L[1].quien&&CARRES.L[1].tr&&CARRES.L[1].tr.t===1&&Math.hypot(CARRES.L[1].u+60,CARRES.L[1].v+28)<1.5`, 8000), 'Beto ve la carretilla de Ana con la bobina');
  await A.js('CARRES.L[1].y=0;CARRES.accion()'); const n = await A.js('CARRES.sal();return [CARGA.S.L.length,CARGA.S.L.filter(e=>e.t===1).map(e=>e.u)]');
  if (hay2) di(await B.hasta(`CARGA.S.L.length===${n[0]}&&CARGA.S.L.filter(e=>e.t===1).every((e,i)=>Math.abs(e.u-${JSON.stringify(n[1])}[i])<.02)&&!CARRES.L[1].quien`, 8000), 'y la bobina donde la ha dejado');
  di(A.errores.length + B.errores.length === e0, 'el puerto, sin errores', [...A.unicos(), ...B.unicos()].join(' · '));
  for (const p of [A, B]) await p.js(`setPh('free');const p=PLACES[0];landAt(p[1]+3,p[2])`);
}
// los dos en el mismo partido: cada uno ve a la futbolista del otro, el mismo balón y a los mismos bots
async function futbol() {
  const elige = i => `IN.kb.KeyW=IN.kb.KeyD=false;setPh('free');FUT.llega();document.querySelector('.fCam [data-i="${i}"]').click()`, e0 = A.errores.length + B.errores.length;
  await A.js(elige(5)); await A.juega(1500); await B.js(elige(14)); await B.juega(1500);
  const veB = await A.hasta('__PAR.J[14].c.length>3', 6000), veA = await B.hasta('__PAR.J[5].c.length>3', 6000), manda = await Promise.all([A, B].map(p => p.js('return __PAR.E.manda')));
  di(veA && veB && manda[0] !== manda[1], 'Ana y Beto juegan al fútbol y manda uno solo', JSON.stringify([veA, veB, manda]));
  const foto = p => p.js('return JSON.stringify({b:[__PAR.B.u,__PAR.B.v],j:__PAR.J.map(p=>[p.u,p.v]),g:__PAR.M.g,n:__PAR.M.n})').then(JSON.parse); let peor = 0, mal = 0;
  for (let i = 0; i < 12; i++) {
    await espera(400); const [a, b] = await Promise.all([foto(A), foto(B)]), d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    peor = Math.max(peor, ...a.j.map((p, k) => d(p, b.j[k]))); if (d(a.b, b.b) > 6) mal++;
  }
  di(peor < 7 && mal < 5, 'ven el mismo partido', `la que más se separa, ${peor.toFixed(1)} m; el balón, lejos ${mal} de 12 veces`);
  await B.js(`const P=__PAR,p=P.J[14];P.M.fase='juego';Object.assign(p,{u:-30,v:0,h:Math.PI,stun:0});P.coge(p);Object.assign(P.B,{who:-1,u:-43.5,v:0,y:.3,vu:-15,vv:0,vy:1,red:false})`);
  di(await A.hasta('__PAR.M.g[1]===1', 6000), 'el gol de Beto le sube a Ana', await A.js('return JSON.stringify([__PAR.M.g,__PAR.M.fase])'));
  await A.js('FUT.sal()'); di(await B.hasta(`__PAR.J[5].c===''&&__PAR.E.manda`, 6000) && A.errores.length + B.errores.length === e0, 'Ana sale y Beto sigue el partido', [...A.unicos(), ...B.unicos()].join(' · '));
  await B.js(`FUT.sal();const p=PLACES[0];landAt(p[1]+3,p[2])`);
}
// los dos sentados a la misma mesa, cada uno en su silla y viendo lo que toma el otro
async function bar() {
  const e0 = A.errores.length + B.errores.length, silla = k => `IN.kb.KeyW=IN.kb.KeyD=false;setPh('free');landAt(...nearestSpot(...TERRAZA.W(5.9,8.2),canWalk,20));SENTAR.sienta(TERRAZA.asientos.findIndex(a=>a.i===2&&a.k===${k}))`;
  await A.js(silla(0)); await espera(900); await B.js(silla(0)); await espera(2500); const s = await Promise.all([A, B].map(p => p.js('return [SENTAR.S.i,SENTAR.S.on]')));
  di(s[0][1] && s[1][1] && s[0][0] !== s[1][0], 'los dos piden la misma silla y cada uno acaba en una', JSON.stringify(s));
  await B.js(`SENTAR.levanta()`); await espera(600); await B.js(silla(await A.js('return TERRAZA.asientos[SENTAR.S.i].k') === 1 ? 0 : 1)); await B.js(`SENTAR.sirve('cerveza')`); await A.js(`SENTAR.sirve('cafe')`); await espera(1500);
  const ve = p => p.js(`const V=Object.values(NET.peers).find(P=>P.st&&P.st.ba);return !!(V&&V.vis&&V.vis.ba&&V.vis.ba.p)`); di(await ve(A) && await ve(B), 'se ven sentados con lo que han pedido');
  await B.js('SENTAR.trago()'); if (hay('--foto')) { await A.js('WK.cy=R.h;WK.camT=0'); await espera(1100); writeFileSync('bar-a.jpg', Buffer.from((await A.cdp('Page.captureScreenshot', { format: 'jpeg', quality: 85 })).data, 'base64')); }
  di(await A.hasta(`Object.values(NET.peers).some(P=>P.st&&P.st.ba&&P.st.ba[3]===1&&P.st.ba[2]===2)`, 6000), 'Ana ve cómo bebe Beto');
  await B.js('SENTAR.levanta()'); di(await A.hasta(`!Object.values(NET.peers).some(P=>P.st&&P.st.ba)`, 5000) && await A.js('return SENTAR.S.on'), 'Beto se levanta y Ana sigue'); await A.js('SENTAR.levanta()'); await B.js('MAREO.t=0');
  di(A.errores.length + B.errores.length === e0, 'el bar, sin errores', [...A.unicos(), ...B.unicos()].join(' · ')); for (const p of [A, B]) await p.js(`const p=PLACES[0];landAt(p[1]+3,p[2])`);
}
// los dos en la misma pista: juegan entre ellos, cada uno se ve abajo, la pelota va de uno a otro y el marcador es el mismo
async function voley() {
  const e0 = A.errores.length + B.errores.length, los = [A, B], ve = t => Promise.all(los.map(p => p.js(`return ${t}`)));
  for (const p of los) { await p.js(`IN.kb.KeyW=IN.kb.KeyD=false;setPh('free');VOLEY.llega(1)`); di(await p.hasta('VOLEY.S.listo', 20000), 'aparece el partido de vóley'); }
  // con el botón, como una persona: hasta que la cámara no llega a la pista (un cuarto de segundo) no se ve, y entrar antes no hace nada
  const juega = async p => { await p.js('MENUS.cierra()'); await p.hasta(`$('bVol').style.display==='block'`, 9000); await p.js(`$('bVol').click()`); };
  await juega(A); await A.juega(1200); await juega(B); await espera(1500);
  const pu = await ve('[VOLEY.S.yo,VOLEY.S.cl,VOLEY.S.oc.filter(Boolean).length]');
  di(pu[0][0] !== pu[1][0] && pu[0][1] === pu[1][1] && pu.every(q => q[2] === 2), 'los dos en el mismo partido, cada uno en su puesto', JSON.stringify([pu, await ve('[WK.ph,R.state,GAME.running,GAME.paused,Math.round(R.x),Math.round(R.z)]')]));
  for (const p of los) await p.js(`window.__ia=setInterval(()=>{const V=VOLEY;if(V.M.fase==='saque'&&V.M.saca===V.S.yo||V.M.a===V.S.yo)V.pulsa('corre')},120)`);
  let n = 0, ig = 0; const mal = [];
  for (let i = 0; i < 30; i++) {
    await espera(1000); const q = await ve('[VOLEY.S.N,VOLEY.M.pts.join("-"),VOLEY.B.u,VOLEY.B.v,VOLEY.M.fase]');
    if (q[0][0] !== q[1][0] || q[0][4] !== 'juego' || q[1][4] !== 'juego') continue;
    n++; if (q[0][1] === q[1][1] && Math.hypot(q[0][2] - q[1][2], q[0][3] - q[1][3]) < 3) ig++; else mal.push(q);
  }
  di(n > 5 && ig >= n * 0.8, 'la pelota va por el mismo sitio en los dos', `${ig}/${n} ${JSON.stringify(mal.slice(0, 3))}`);
  await A.hasta('VOLEY.M.pts[0]+VOLEY.M.pts[1]>0', 100000);   // a veces se pasan medio minuto sin que caiga la pelota
  const m = await ve('[VOLEY.S.N,...VOLEY.M.pts]'); di(m[0][0] > 6 && m[0][1] + m[0][2] > 0, 'se juega y se puntúa', JSON.stringify(m));
  await B.js('clearInterval(__ia);VOLEY.sal()'); di(await A.hasta('VOLEY.S.on&&VOLEY.S.oc.filter(Boolean).length===1', 9000), 'Beto se va y vuelve el del juego'); await A.js('clearInterval(__ia);VOLEY.sal()');
  di(A.errores.length + B.errores.length === e0, 'el vóley, sin errores', [...A.unicos(), ...B.unicos()].join(' · '));
  for (const p of los) await p.js(`setPh('free');const p=PLACES[0];landAt(p[1]+3,p[2])`);
}
// los dos se juntan en la taquilla, empiezan a la vez, tiran por turnos y ven lo mismo; si uno se va, el otro sigue
async function varadero() {
  const e0 = A.errores.length + B.errores.length;
  for (const p of [A, B]) { await p.js(`IN.kb.KeyW=IN.kb.KeyD=false;setPh('free');REM.llega()`); await p.juega(1500); }
  await A.js(`const q=REM.TUG[REM.TUG.length-1],m=REM.moto.tr2;q.x=m.x;q.z=m.z+m.L+2.6;q.h=q.vh=Math.PI/2;[R.x,R.z]=[q.x+1.2,q.z];CAR=q;beginCar();setPh('drive');q.v=0;q.seat=1;q.p0=[R.x,R.z];REM.engancha(REM.moto.tr2)`);
  di(await B.hasta('REM.moto.tr2.tug>=0', 8000), 'Beto ve el remolque enganchado al quad de Ana'); await A.js('REM.suelta(REM.moto.tr2)');
  di(await B.hasta('REM.moto.tr2.tug<0', 8000), 'Ana lo suelta y Beto lo ve suelto');
  // el velero fondeado y bucear a pulmón
  await A.js(`setPh('free');const L=KET.RT.filter(q=>q[4]>4&&Math.hypot(q[1]-KET.BERTH[0],q[2]-KET.BERTH[1])>700),q=L[L.length>>1];Object.assign(KET.S,{x:q[1],z:q[2],h:q[3],k:1,moor:false});KET.toma();NAD.entra(q[1]+2,q[2]+2,0)`); await A.juega(1500);
  await A.js(`const m=V3(3,0,-2).applyMatrix4(KET.g.matrixWorld);R.x=m.x;R.z=m.z`); await A.juega(150); await A.js('KET.getOn()'); await A.juega(1500); await A.js('ANCLA.pulsa()');
  di(await A.hasta('KET.S.anc&&KET.S.anc.f===1', 30000), 'Ana echa el ancla del velero'); di(await B.hasta('KET.S.anc&&KET.S.anc.f===1', 12000), 'Beto ve el velero fondeado');
  await A.js(`KET.leave();NAD.entra(KET.S.x+20,KET.S.z+6,0)`); await A.hasta('APN.puede()', 20000); await A.js('APN.entra();APN.on.dn=true');
  di(await B.hasta(`Object.values(NET.peers).some(P=>P.st&&P.st.ap&&P.st.ap[1]<-1.2)`, 12000), 'Beto ve a Ana bucear a pulmón');
  if (await A.js('return !!window.__FUS')) { await A.js(`VID.V.inv.push(9);VID.V.mano=9;VID.caja()`); di(await B.hasta(`(${ANA}).st.ob===9&&(${ANA}).st.ap`, 8000), 'y con el fusil de pesca en la mano'); await A.js(`VID.V.mano=0;VID.caja()`); }
  await A.js('APN.on.dn=false;APN.sal()');
  for (const p of [A, B]) { await p.js(`IN.kb.KeyW=IN.kb.KeyD=false;setPh('free');VARADERO.ve()`); await p.juega(1500); }
  await A.js(`setRider('marina')`); const ve = `Object.values(NET.peers).some(P=>P.ch==='marina'&&P.vis&&P.vis.key.startsWith('marina|true'))`;
  di(await B.hasta(ve, 20000), 'Beto ve a Ana con el personaje de Marina');
  await A.js('VARADERO.entra()'); await A.juega(1800); di(await B.hasta('VARADERO.S.quien&&VARADERO.S.sl>0', 6000), 'Beto ve la grúa del varadero de Ana y la lancha que llega');
  await B.js('VARADERO.entra()'); di(await B.js(`return WK.ph!=='varadero'`), 'Beto no puede subirse a la grúa que lleva Ana');
  await A.js(`const S=VARADERO.S;S.slT=99;Object.assign(S,{x:-6.3,z:0,h:Math.PI,y:VARMOD.GAN-VARMOD.H});VARADERO.accion();Object.assign(S,{x:22,z:-11,h:Math.PI/2,y:VARMOD.REP+VARMOD.GAN});VARADERO.accion()`);
  di(await B.hasta('VARADERO.S.P[1]===3&&Math.abs(VARADERO.S.x-22)<1', 8000), 'Beto ve la lancha en el calzo donde la ha dejado Ana', await B.js('return JSON.stringify(VARADERO.S.P)'));
  await A.js('VARADERO.sal()'); di(await B.hasta('VARADERO.S.esMano!==1&&VARADERO.S.y>0', 8000), 'Ana se baja y Beto ve seguir al operario');
  di(A.errores.length + B.errores.length === e0, 'el varadero, sin errores', [...A.unicos(), ...B.unicos()].join(' · ')); for (const p of [A, B]) await p.js(`setPh('free');const p=PLACES[0];landAt(p[1]+3,p[2])`);
}
async function minigolf() {
  const e0 = A.errores.length + B.errores.length, los = [A, B], ve = t => Promise.all(los.map(p => p.js(`return ${t}`)));
  for (const p of los) { await p.js(`IN.kb.KeyW=IN.kb.KeyD=false;setPh('free');MINIGOLF.llega()`); await p.juega(1500); await p.js('MENUS.cierra();MINIGOLF.entra()'); }
  di(await A.hasta('MINIGOLF.otros(0).length===1', 6000) && await B.hasta('MINIGOLF.otros(0).length===1', 6000), 'Ana y Beto se ven en la taquilla del minigolf');
  await A.js('MINIGOLF.empieza(3)'); di(await B.hasta('MINIGOLF.S.fase===1', 6000), 'Ana empieza y Beto entra con ella');
  const x = `JSON.stringify([MINIGOLF.S.P.c,MINIGOLF.S.P.t,MINIGOLF.S.P.id])`, q = await ve(x); di(q[0] === q[1] && (await ve('MINIGOLF.meToca()')).filter(Boolean).length === 1, 'es la misma partida y le toca solo a uno', q[0]);
  const quien = []; let malo = 0;
  for (let i = 0; i < 6; i++) {
    let k = -1; for (let j = 0; j < 40 && k < 0; j++) { k = (await ve('MINIGOLF.meToca()')).indexOf(true); if (k < 0) await espera(300); }
    if (k < 0) break; quien.push(k); await los[k].js(`MINIGOLF.tira(${i < 2 ? 0.35 : -0.5},.42)`);
    if (!await los[1 - k].hasta('MINIGOLF.S.sim', 4000)) malo++; await espera(5200);
    const b = await ve('JSON.stringify(MINIGOLF.S.P.b)'); if (b[0] !== b[1]) malo++;
  }
  di(quien.length === 6 && quien.every((k, i) => !i || k !== quien[i - 1]) && !malo, 'tiran uno cada vez y la bola acaba en el mismo sitio en los dos', `${quien.join('')} mal ${malo}`);
  await los[quien[0]].js('MINIGOLF.sal()'); const otro = los[1 - quien[0]]; di(await otro.hasta('MINIGOLF.meToca()&&MINIGOLF.S.P.b.some(b=>b[3]===2)', 12000), 'uno se va y el otro sigue jugando'); await otro.js('MINIGOLF.sal()');
  di(A.errores.length + B.errores.length === e0, 'el minigolf, sin errores', [...A.unicos(), ...B.unicos()].join(' · ')); for (const p of los) await p.js(`setPh('free');const p=PLACES[0];landAt(p[1]+3,p[2])`);
}
async function tenis() {
  const e0 = A.errores.length + B.errores.length, los = [A, B], ve = t => Promise.all(los.map(p => p.js(`return ${t}`)));
  await A.js(`IN.kb.KeyW=IN.kb.KeyD=false;setPh('free');TENIS.llega(1)`); await espera(500); await A.js('MENUS.cierra();TENIS.entra()'); await A.juega(1500);
  await B.js(`IN.kb.KeyW=IN.kb.KeyD=false;setPh('free');TENIS.llega(1)`); await espera(500); await B.js('MENUS.cierra();TENIS.entra()');
  const [a, b] = await Promise.all(los.map(p => p.hasta('TENIS.S.con&&TENIS.S.N===0', 9000)));
  di(a && b, 'los dos en la pista: uno contra otro'); await espera(1500);
  const lado = await ve('TENIS.P[0].u'), z = await ve('[R.x,R.z]'); di(lado.every(u => u < 0) && Math.hypot(z[0][0] - z[1][0], z[0][1] - z[1][1]) > 18, 'cada uno en su lado y los dos se ven abajo', JSON.stringify([lado, z]));
  // un robot que saca y devuelve todo
  for (const p of los) await p.js(`window.__gol=0;window.__ia=setInterval(()=>{const T=TENIS,M=T.M,S=T.S;if(M.fase==='saque'&&!M.saca&&M.t>1){if(S.tiro==null)T.pulsa('corre',true);else if(S.tiro>.45)T.pulsa('corre',false)}
    else if(M.fase==='juego'&&M.de===1&&M.va){T.P[0].u=M.va.u-.45;T.P[0].v=M.va.v-.45;if(S.busca<=0&&M.botes===1)T.pulsa('corre',true)}},40);
    {const d=TENIS.S;let n=0;window.__n0=()=>d.N}`);
  const pel = await A.hasta('TENIS.S.N>=4', 25000) && await B.hasta('TENIS.S.N>=4', 6000);
  if (hay('--foto')) for (const [p, n] of [[A, 'a'], [B, 'b']]) writeFileSync(`tenis-${n}.jpg`, Buffer.from((await p.cdp('Page.captureScreenshot', { format: 'jpeg', quality: 85 })).data, 'base64'));
  di(pel, 'se devuelven la pelota', JSON.stringify(await ve('[TENIS.S.N,TENIS.M.fase,TENIS.M.de,TENIS.S.ev]')));
  await B.js('clearInterval(__ia);TENIS.P[0].v=6;TENIS.P[0].u=-15'); const pto = await A.hasta('TENIS.M.pts[0]+TENIS.M.pts[1]>0', 25000); await espera(900);
  const m = await ve('[...TENIS.M.pts,...TENIS.M.jue,TENIS.M.saca]');
  di(pto && m[0][0] === m[1][1] && m[0][1] === m[1][0] && m[0][4] === 1 - m[1][4], 'el mismo marcador para los dos', JSON.stringify(m));
  await B.js('TENIS.sal()'); di(await A.hasta('!TENIS.S.con&&TENIS.S.on', 9000), 'Beto se va y Ana sigue contra el rival del juego'); await A.js('clearInterval(__ia);TENIS.sal()');
  di(A.errores.length + B.errores.length === e0, 'el tenis, sin errores', [...A.unicos(), ...B.unicos()].join(' · '));
  for (const p of los) await p.js(`setPh('free');const p=PLACES[0];landAt(p[1]+3,p[2])`);
}
// Ana en la moto de socorro y Beto en la zodiac: el mismo rescate para los dos, y el que se adelanta se lo queda. Luego Ana se sube con Beto
async function zodiac() {
  const e0 = A.errores.length + B.errores.length;
  const alAgua = (c, d) => `IN.kb.KeyW=IN.kb.KeyD=false;setPh('free');{const c=${c},p=nearestSpot(-1250+${d},-170,seaOK,900);Object.assign(c,{x:p[0],z:p[1],h:0,vh:0,v:0,onT:false,used:true,seat:1,off:false,npc:0,n:(c.n||0)+1});
    R.state='walk';CAR=MOTO=c;setPh('drive')}VIC.on=false;VIC.wait=0;VIC.hecho=0;SVS.forEach(s=>{s.wait=1e9})`;
  await A.js(alAgua('MOTOS[0]', 0)); const uno = await A.hasta('VIC.on&&VIC.s===0', 6000); await espera(800);
  await B.js(alAgua('ZOD.c', 25)); await B.hasta('VIC.on', 6000); await espera(800);
  const v = p => p.js('return [VIC.x,VIC.z,VIC.id]'), [a, b] = await Promise.all([v(A), v(B)]);
  di(uno && a[2] === b[2] && cerca(a.slice(0, 2), b.slice(0, 2), 1) && await A.js('return vicAll().length===1') && await B.js('return vicAll().length===1'), 'moto y zodiac: el mismo rescate, un solo círculo', JSON.stringify([a, b]));
  await B.js('Object.assign(ZOD.c,{x:VIC.x+3,z:VIC.z+2,v:0})'); const sube = await B.hasta('VIC.s===2', 9000);
  di(sube && await A.hasta('!VIC.on||VIC.id!==' + a[2], 6000), 'lo sube Beto a la zodiac y a Ana se le quita');
  await A.js(`setPh('free');MOTOS[0].used=true;landAt(PLACES[1][1],PLACES[1][2])`); await espera(500); await A.js('NAD.entra(ZOD.c.x+2,ZOD.c.z+2,0)');
  const listo = await A.hasta('window.__sube=SH.cerca()', 8000); if (listo) await A.js('SH.empieza(window.__sube)'); await B.js('IN.kb.KeyW=true'); await B.juega(1500); await B.js('IN.kb.KeyW=false');
  di(listo && await A.js(`return WK.ph==='pass'&&CAR===ZOD.c`), 'Ana sube a la zodiac con Beto');
  if (hay('--foto')) for (const [p, n] of [[A, 'a'], [B, 'b']]) writeFileSync(`zodiac-${n}.jpg`, Buffer.from((await p.cdp('Page.captureScreenshot', { format: 'jpeg', quality: 85 })).data, 'base64'));
  di(A.errores.length + B.errores.length === e0, 'la zodiac, sin errores', [...A.unicos(), ...B.unicos()].join(' · '));
  for (const p of [A, B]) await p.js(`setPh('free');VIC.on=false;motoHome([MOTOS[0],ZOD.c]);const p=PLACES[0];landAt(p[1]+3,p[2])`);
}
// lo que no se debe poder hacer desde fuera: colar código en los récords, pegar de lejos, hablar estando silenciado
const CON_GUARDIA = `return typeof GUARDIA!=='undefined'`, TONO = `(()=>{const n=8000,o=new Uint8Array(44+n*2),v=new DataView(o.buffer),t=(p,s)=>{for(let i=0;i<s.length;i++)o[p+i]=s.charCodeAt(i)};
  t(0,'RIFF');v.setUint32(4,36+n*2,true);t(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);
  v.setUint16(34,16,true);t(36,'data');v.setUint32(40,n*2,true);for(let i=0;i<n;i++)v.setInt16(44+i*2,9000*Math.sin(i/6),true);return new Blob([o],{type:'audio/wav'})})()`;
// la guardia no puede estropear lo que manda un jugador normal. Se mira antes de que recarguen, que la cuenta empieza de cero
async function limpio(p, n) {
  if (!await p.js(CON_GUARDIA)) return;
  const I = await p.js('return {...GUARDIA.info,faltan:' + JSON.stringify(Object.keys(vista)) + '.filter(k=>!GUARDIA.FORMA[k])}');
  di(!Object.keys(I.quitado).length && !I.vetos && !I.errores, `a ${n} no le ha quitado nada bueno la guardia (${I.limpias} fichas)`, JSON.stringify(I));
  if (vieja && p === B) return;   // la versión publicada no puede conocer las claves nuevas: basta con que no le den errores
  if (I.faltan.length) di(false, 'todas las claves están en FORMA (guardia.js)', 'faltan: ' + I.faltan.join(' '));
}
const notas = () => Object.keys(datos.salas?.['kite-wing-tatanka']?.msgs || {}).length;
async function guardia() {
  const e0 = A.errores.length + B.errores.length, [a, b, dev] = [await A.js('return NET.id'), await B.js('return NET.id'), await B.js('return REC.dev')], malo = '<img src=x onerror="window.__colado=1">', REC_ = 'salas/kite-wing-records/players/';
  pon([[REC_ + dev, { ch: 'x', st: { nm: malo, best: 9, total: malo, bt: malo, btp: malo, ses: malo } }], [REC_ + 'dotro', { ch: 'x', st: { nm: malo, best: 7, total: 8, bt: malo } }]]);
  await espera(400); await B.js(`localStorage.removeItem('kite-rec');recLoad()`); await B.hasta('REC.data', 8000);
  di(await B.js(`return !window.__colado&&!document.querySelector('#recAll img,#recMine img')&&REC.data.best>=0&&typeof REC.data.total==='number'`), 'un récord manipulado no cuela código');
  await A.js(`setPh('free');{const p=PLACES[0];landAt(p[1],p[2])}`); await B.js(`setPh('free');{const p=PLACES[0];landAt(p[1]+60,p[2])}VID.V.v=100`); await A.juega(700);
  await A.js(`TR.manda('c','${b}',R.x,R.z,0,3);NET.sendT=0`); await espera(900); const lejos = await B.js('return VID.V.v');
  await B.js('{const p=PLACES[0];landAt(p[1]+1.5,p[2])}'); await B.juega(700); await A.js(`TR.manda('c','${b}',R.x,R.z,0,3);NET.sendT=0`); const cerca_ = await B.hasta('VID.V.v<100', 4000);
  di(lejos > 99 && cerca_, 'un golpe solo vale de cerca', `desde 60 m le deja ${Math.round(lejos)} de vida`);
  await B.js(`VID.V.v=100;EQUIPO.calla(NET.peers['${a}']);window.__oido=[];{const f=logVoice;logVoice=t=>{__oido.push(t);f(t)}}`);
  await A.js(`await enviaVoz(${TONO})`); await espera(1200); const mudo = await B.js('return __oido.length'); await B.js(`EQUIPO.calla(NET.peers['${a}'])`);
  await A.js(`await enviaVoz(${TONO})`); const oye = await B.hasta(`__oido.some(t=>t==='Habla Ana')`, 5000);
  di(!mudo && oye, 'silenciar a alguien y volver a oírle', JSON.stringify([mudo, oye, await A.js('return voiceLog.textContent')]));
  await A.juega(1500); di(A.errores.length + B.errores.length === e0, 'la guardia, sin errores', [...A.unicos(), ...B.unicos()].join(' · '));
}
// Beto se sube con Ana, van juntos, y cuando ella se baja lo lleva él
async function pasajero() {
  await A.js(`IN.kb.KeyW=IN.kb.KeyD=false;setPh('free');${conduce('JEEP')};JEEP.v=0`); await A.juega(1500);
  const listo = await B.hasta(`JEEP.who&&(landAt(JEEP.x+Math.sin(JEEP.h)*2.4,JEEP.z-Math.cos(JEEP.h)*2.4),window.__sube=SH.cerca())`, 9000); if (listo) await B.js('SH.empieza(window.__sube||SH.cerca())');
  await A.js('IN.kb.KeyW=true'); await A.juega(2500); const [a, b] = [await A.js('return [JEEP.x,JEEP.z]'), await B.js('return [R.x,R.z]')];
  di(listo && await B.js(`return WK.ph==='pass'`) && cerca(a, b, 12), 'Beto va de pasajero con Ana', listo ? `Ana ${a.map(Math.round)}, Beto ${b.map(Math.round)}` : 'no ha podido subir');
  await A.js(`IN.kb.KeyW=false;JEEP.v=0;JEEP.off=true`); await A.hasta(`WK.ph==='free'`, 9000); di(await B.hasta(`WK.ph==='drive'&&CAR===JEEP`, 9000) && await A.hasta('!!JEEP.who', 9000), 'Ana se baja y lo lleva Beto');
}
// quien llega tarde tiene que ver cómo están las cosas
async function tarde() {
  await B.js(`if(WK.ph==='drive'){JEEP.v=0;JEEP.off=true}`); await B.hasta(`WK.ph==='free'`, 9000); await A.hasta('!JEEP.who', 5000); await A.js(`${conduce('JEEP')};JEEP.v=0`); await A.juega(1500); await entra(B, casaB, 'Beto');
  const ok = await B.hasta(`(${ANA})&&JEEP.who===(${ANA}).id`, 12000); await espera(1500); const [a, b] = [await A.js('return [JEEP.x,JEEP.z]'), await B.js('return [JEEP.x,JEEP.z]')]; di(ok && cerca(a, b, 4), 'Beto vuelve a entrar y ve a Ana en el jeep', ok && cerca(a, b, 4) ? '' : JSON.stringify([await A.js('return [WK.ph,JEEP.who,JEEP.n]'), await B.js(`const P=${ANA};return [JEEP.who,JEEP.n,P&&P.st.j,P&&Math.round(performance.now()-P.seen)]`), a, b]));
}
async function seVa() {
  const voz = await A.js(CON_GUARDIA); if (voz) { await A.js(`await enviaVoz(${TONO})`); await espera(400); } const habia = notas();
  await A.cdp('Page.navigate', { url: 'about:blank' }); di(await B.hasta(`!(${ANA})&&!JEEP.who`, 9000), 'Ana se va y desaparece'); if (voz) di(habia > 0 && !notas(), 'y su nota de voz se borra con ella', `${habia} antes, ${notas()} después`);
  di(await B.js('return GAME.running') && !B.errores.length, 'Beto sigue jugando sin errores', B.unicos().join(' · ')); }

// EL RESCATE (rescate-partida.js): Ana y Beto. La avioneta, lo justo que es, coger a la víctima, chocar y que se caiga, y ganar
const PUL = (p, k, v = '') => p.js(`const b=document.querySelector('[data-p="${k}"]${v !== '' ? `[data-v="${v}"]` : ''}');if(!b||b.disabled)throw new Error('no se puede pulsar ${k}');b.click()`);
const FOTO = async (p, n) => { if (hay('--foto')) writeFileSync(`partida-${n}.jpg`, Buffer.from((await p.cdp('Page.captureScreenshot', { format: 'jpeg', quality: 85 })).data, 'base64')); };
async function denuevo(P) {
  for (const [p, n] of P) {
    await p.abre(nuevo.puerto);
    if (!await p.cargado(90000) || !await p.hasta('NET.connected', 15000)) throw new Error(n + ' no carga');
    await p.js(`$('nick').value='${n}';$('nick').dispatchEvent(new Event('input'))`);
  }
}
const EN_SALA = `location.search.includes('partida=')&&window.__game&&typeof PARTIDA!=='undefined'&&PARTIDA.C&&!$('go').disabled&&document.querySelector('[data-p="vale"]')`;
async function crea(j, n) {
  await A.js(`$('iPart').children[0].click()`);
  await PUL(A, 'j', j); await PUL(A, 'nj', n); await FOTO(A, 'crear-' + j); await PUL(A, 'crea');
  if (!await A.hasta(EN_SALA, 90000)) throw new Error('no se crea la partida');
  await FOTO(A, 'reglas-' + j); await PUL(A, 'vale'); await espera(300); await FOTO(A, 'sala-' + j);
}
const VOLANTE = (e, x, z, v = 0) => `{const M=MOTOS[${e}];M.n=(M.n||0)+1;Object.assign(M,{x:${x},z:${z},v:${v},vy:0,onT:false,used:true,seat:1,off:false,fold:0});CAR=MOTO=M;setPh('drive');}`;
async function rescate() {
  await denuevo([[A, 'Ana'], [B, 'Beto']]);
  await crea('rescate', 2);
  await B.js(`location.search='?partida='+${JSON.stringify(await A.js('return PARTIDA.id'))}`);
  if (!await B.hasta(EN_SALA, 90000)) throw new Error('Beto no entra');
  await PUL(B, 'vale');
  for (const p of [A, B]) { await p.hasta(`document.querySelector('[data-p="listo"]:not([disabled])')`, 9000); await PUL(p, 'listo'); }
  await A.hasta(`document.querySelector('[data-p="empieza"]:not([disabled])')`, 9000); await PUL(A, 'empieza');
  di(await A.hasta('SOCO.on&&SOCO.cine', 20000) && await B.hasta('SOCO.on&&SOCO.cine', 9000), 'los dos ven la avioneta');
  const m = await A.js('return SOCO.medidas()'), igual = m[0].map((v, i) => Math.abs(v - m[1][i]));
  di(igual.every(v => v < 3), 'las dos playas, a la misma distancia (ida, vuelta y carrera)', JSON.stringify(m.map(q => q.map(Math.round))));
  if (hay('--foto')) for (let i = 0; i < 5; i++) { await FOTO(A, 'avion' + i); await espera(2300); }
  di(await A.hasta('PARTIDA.salida<Date.now()+MIC.off&&!SOCO.cine', 30000) && await B.hasta('!SOCO.cine', 5000), 'cuenta atrás y a correr');
  const [ea, eb] = [await A.js('return PARTIDA.mio'), await B.js('return PARTIDA.mio')]; await FOTO(A, 'salida');
  // en una partida no se adelanta ni se rebobina nada: ni echar la moto al agua ni salir con la cometa
  const fijo = await A.js('return PARTIDA.mio'), quieto = `getComputedStyle($('bPasa')).display==='none'&&getComputedStyle($('bSalSi')).display==='none'&&getComputedStyle($('bSalNo')).display==='none'`;
  await A.js(`window.__M=RESMOT.de(${fijo})[0];landAt(__M.x+1,__M.z+3);CAR=__M;beginCar()`); await espera(1200); await A.js('IN.kb.Space=true'); await espera(500); await A.js('IN.kb.Space=false');
  di(await A.js(`return ['geton','push'].includes(WK.ph)&&!PASA.va()&&${quieto}`), 'echar la moto al agua no se puede saltar', await A.js('return WK.ph'));
  di(await A.hasta(`WK.ph==='drive'&&CAR===__M`, 60000), 'y la echa al agua con su animación entera');
  const LUZ = `(o=>o&&o.g.visible&&Math.hypot(o.g.position.x-SOCO.V[0].x,o.g.position.z-SOCO.V[0].z)<1)(RESLUZ.L[0])`;
  if (await B.js('return !!window.__SOC&&typeof RESLUZ!=="undefined"')) di(await A.hasta(LUZ, 3000) && await B.hasta(LUZ, 3000), 'la luz está encima de la víctima');
  if (hay('--foto')) for (const [n, d, y] of [['luz1', 9, 2.4], ['luz2', 45, 3], ['luz3', 250, 4]]) {
    await A.js(`window.__freeCam=true;clearInterval(window.__lz);window.__lz=setInterval(()=>{const v=SOCO.V[0];camera.position.set(v.x+${d * 0.5},${y},v.z-${d * 0.87});camera.lookAt(v.x,1.2,v.z)},5)`);
    await espera(1100); await FOTO(A, n);
  }
  await A.js('clearInterval(window.__lz);window.__freeCam=false');
  await A.js(`${VOLANTE(ea, 'SOCO.V[0].x+4', 'SOCO.V[0].z')}`);
  di(await A.hasta('SOCO.lleva(NET.id)===0', 6000) && await B.hasta('SOCO.V[0].s===1&&SOCO.V[0].e===1-PARTIDA.mio', 6000), 'Ana coge a la víctima y Beto lo ve'); await espera(4000); await FOTO(A, 'lleva');
  await A.juega(6000); await A.js('SOCO.V[0].g=0'); await B.js('SOCO.V[0].g=0');
  await B.js(`{const c=CARS[${2 + ea}];${VOLANTE(eb, 'c.x-9', 'c.z', 13)}MOTO.h=MOTO.vh=0;window.__k=setInterval(()=>{const c=CARS[${2 + ea}];MOTO.h=MOTO.vh=Math.atan2(c.z-MOTO.z,c.x-MOTO.x);if(SOCO.V[0].s)MOTO.v=12;else{MOTO.v=0;clearInterval(__k)}},40)}`);
  di(await A.hasta('SOCO.V[0].s===0', 9000) && await B.hasta('SOCO.V[0].s===0', 5000), 'Beto le choca y la víctima cae al agua'); await FOTO(B, 'choque'); await B.js('clearInterval(__k)');
  await A.js('MOTO.x-=60;MOTO.v=0'); await B.js('MOTO.x=SOCO.V[0].x+4;MOTO.z=SOCO.V[0].z;MOTO.v=0');
  di(await B.hasta('SOCO.lleva(NET.id)===0', 9000), 'la coge Beto'); await espera(4000);
  await B.js(`const m=SOCO.marcas[${eb}];let z=shoreZ(m[0])-3;Object.assign(MOTO,{x:m[0],z,h:Math.PI/2,vh:Math.PI/2,v:4});IN.kb.KeyW=true`); await espera(500); await FOTO(B, 'llega');
  di(await B.hasta('PARTIDA.gana', 9000) && await A.hasta('PARTIDA.gana', 5000) && await A.js('return PARTIDA.gana.e===1-PARTIDA.mio&&!SOCO.on'), 'llega a su marca y ganan los suyos', JSON.stringify(await A.js('return PARTIDA.gana')));
  await espera(400); await FOTO(A, 'fin-rescate'); await B.js('IN.kb.KeyW=false');
  await PUL(A, 'otra'); await PUL(B, 'otra'); await espera(600); for (const p of [A, B]) await PUL(p, 'listo');
  await A.hasta(`document.querySelector('[data-p="empieza"]:not([disabled])')`, 9000); await PUL(A, 'empieza');
  di(await A.hasta('SOCO.on&&SOCO.V[0].s===0&&PARTIDA.C.r===2', 9000) && await B.hasta('SOCO.on&&SOCO.V[0].s===0', 9000), 'otra partida, con la víctima otra vez en el agua');
  di(await A.hasta('MOTOS.every(M=>M.onT&&Math.hypot(M.x-M.home.x,M.z-M.home.z)<1)', 12000), 'y las motos, en sus remolques');
  di(!A.errores.length && !B.errores.length, 'el rescate, sin errores', [...A.unicos(), ...B.unicos()].join(' · '));
}
// LOS PAPELES del rescate: Ana conduce y Beto lleva la camilla y luego va detrás. Los rivales son de mentira: escritos en la sala
async function papeles() {
  await denuevo([[A, 'Ana'], [B, 'Beto']]);
  await crea('rescate', 6);
  const id = await A.js('return PARTIDA.id'), g = `salas/kite-wing-g-${id}/`, sala = `salas/kite-wing-p-${id}/players/`;
  await B.js(`location.search='?partida=${id}'`);
  if (!await B.hasta(EN_SALA, 90000)) throw new Error('Beto no entra');
  await PUL(B, 'vale');
  for (const p of [A, B]) { await p.hasta(`document.querySelector('[data-p="listo"]:not([disabled])')`, 9000); await p.js(`document.querySelector('[data-p="eq"][data-v="0"]')?.click()`); await espera(300); await PUL(p, 'listo'); }
  await A.js(`for(let i=0;i<4;i++)NET.db.ref('${g}players/kfalso'+i).set({ch:'leo',st:{n:'Falso'+i,e:i<3?1:0,l:1,t:Date.now()+1e6+i}})`);
  await A.hasta('PARTIDA.reparto().L[1].length===3', 5000);
  await FOTO(A, 'sala-seis');
  await A.hasta(`document.querySelector('[data-p="empieza"]:not([disabled])')`, 9000); await PUL(A, 'empieza');
  const va = 'SOCO.on&&!SOCO.cine&&PARTIDA.salida<Date.now()+MIC.off';
  di(await A.hasta(va, 50000) && await B.hasta(va, 9000) && await A.js('return SOCO.V.length===2'), 'tres contra tres: hay dos personas en el agua');
  await B.js('landAt(SVS[1].T.x,SVS[1].T.z)');
  di(await A.hasta(`PARTIDA.G['${await B.js('return NET.id')}'].cm===1`, 9000), 'Beto coge la camilla'); await B.juega(500); await FOTO(B, 'camilla');
  await B.js('landAt(...SOCO.marcas[0])');
  di(await A.hasta(`PARTIDA.G['${await B.js('return NET.id')}'].cm===2`, 9000), 'y la deja en la marca'); await FOTO(B, 'marca');
  await A.js(VOLANTE(0, '-150', '-420')); await espera(1500);
  const ana = await A.js('return NET.id');
  await B.js('landAt(-150,-418)').catch(() => {}); await B.hasta(`sledHost('${ana}')`, 9000); await B.js(`beginSled('${ana}')`);
  const st = JSON.stringify(datos.salas['kite-wing-p-' + id].players[ana].st);
  await A.js(`const st=${st};st.n='Falso0';delete st.sl;window.__r=setInterval(()=>{const j=st.j;j[0]=MOTO.x+4.4;j[2]=MOTO.z;j[8]=MOTO.v;j[10]=1;j[11]=3;j[13]=99;j[14]=1;j[15]=0;st.x=j[0];st.z=j[2];NET.db.ref('${sala}kfalso0').set({ch:'leo',st})},150)`);
  await A.hasta("CARS[3].who==='kfalso0'", 9000); await B.hasta("CARS[3].who==='kfalso0'", 9000);
  await A.js(`NET.db.ref('${g}players/v0').set({ch:'v',st:{r:PARTIDA.C.r,s:1,x:MOTO.x,z:MOTO.z,id:'kfalso0',e:1,t:Date.now()+MIC.off-5000,g:0}})`);
  di(await B.hasta("SOCO.boton()==='ROBAR'", 9000), 'detrás y en paralelo: sale ROBAR', await B.js("return WK.ph+' '+WK.sled+' '+JSON.stringify(SOCO.V[0])")); await FOTO(B, 'robar');
  await B.js('window.__p=setInterval(()=>{IN.btn.jump=true},10)');
  di(await A.hasta('SOCO.lleva(NET.id)===0', 9000), 'manteniéndolo pulsado, la víctima pasa a su moto'); await B.js('clearInterval(__p);IN.btn.jump=false'); await espera(300);
  di(await B.hasta("SOCO.boton()==='EMPUJAR'", 9000), 'con la víctima, sale EMPUJAR'); await FOTO(B, 'empujar');
  await B.js('IN.btn.jump=true'); await espera(400); await B.js('IN.btn.jump=false');
  di(Object.values(datos.salas['kite-wing-g-' + id].msgs || {}).some(m => /\|p\|kfalso0$/.test(m.tx)), 'y el empujón llega al rival'); await A.js('clearInterval(__r)');
  await A.js(`window.__h=MOTO.h;NET.db.ref('${g}msgs/1px').set({at:Date.now()+MIC.off,tx:PARTIDA.C.r+'|p|'+NET.id})`);
  di(await B.hasta("WK.ph!=='sled'", 6000) && await A.js('return Math.abs(MOTO.h-__h)>0.3'), 'si empujan a Ana, se le va la moto y Beto se cae al agua');
  await A.js('const m=SOCO.marcas[0];Object.assign(MOTO,{x:m[0],z:shoreZ(m[0])-3,h:Math.PI/2,vh:Math.PI/2,v:4});IN.kb.KeyW=true');
  di(await A.hasta('SOCO.V[0].s===2', 9000) && await B.hasta('SOCO.V[0].s===2&&!PARTIDA.gana', 5000), 'con la camilla en la marca, uno a salvo y falta otro'); await A.js('IN.kb.KeyW=false'); await espera(1200); await FOTO(A, 'uno');
  di(!A.errores.length && !B.errores.length, 'los papeles, sin errores', [...A.unicos(), ...B.unicos()].join(' · '));
}
// POLIS Y CACOS (cacos.js): Ana es poli y Beto caco. Ven el atraco, cada uno sale con lo que ha elegido, lo paran y queda detenido; luego, otra en la que llega
const PILLA = `(c=>Object.assign(CAR,{x:c.x-Math.cos(c.h)*(c.K.l+CAR.K.l+1),z:c.z-Math.sin(c.h)*(c.K.l+CAR.K.l+1),h:c.h,vh:c.h,v:0}))(CACOS.ladrones()[0].c)`;
const A_LISTO = async L => { for (const p of L) { await p.hasta(`document.querySelector('[data-p="listo"]:not([disabled])')`, 20000); await PUL(p, 'listo'); } };
async function cacos() {
  await denuevo([[A, 'Ana'], [B, 'Beto']]);
  await crea('cacos', 2);
  await B.js(`location.search='?partida='+${JSON.stringify(await A.js('return PARTIDA.id'))}`);
  if (!await B.hasta(EN_SALA, 90000)) throw new Error('Beto no entra');
  await PUL(B, 'vale');
  for (const [p, v] of [[A, 'b'], [B, 'n']]) { await p.hasta("document.querySelector('.paV')", 20000); await PUL(p, 've', v); }
  await A_LISTO([A, B]); await FOTO(A, 'sala-cacos2');
  const suyo = await A.js('return CACOS.cara()||RIDER_NAME');
  await A.hasta(`document.querySelector('[data-p="empieza"]:not([disabled])')`, 9000); await PUL(A, 'empieza');
  di(await A.hasta("CACOS.cine==='intro'", 20000) && await B.hasta("CACOS.cine==='intro'", 9000), 'los dos ven el atraco');
  await A.hasta('CACINE.letra(CACOS.INTRO-(PARTIDA.salida-Date.now()-MIC.off)/1000).includes("atraco")', 12000); await FOTO(A, 'atraco');
  di(await A.hasta('CACOS.yo.t>0.5', 30000) && await B.hasta('CACOS.yo.t>0.5', 9000), 'cuenta atrás y a correr');
  di(await A.js("return CAR.tipo==='b'&&CAR.cac==='poli'&&RIDER_NAME==='bruno'") && await B.js("return CAR.tipo==='n'&&CAR.cac==='caco'&&RIDER_NAME==='caco'"), 'cada uno, en lo que ha elegido y vestido de lo suyo');
  di(await A.hasta('CACOS.ladrones()[0]&&CACOS.ladrones()[0].c&&CACOS.ladrones()[0].c.ya', 9000) && await B.hasta('CACOS.polis()[0]&&CACOS.polis()[0].c', 9000), 'se ven el uno al otro');
  await A.hasta('CACOS.yo.t>3.5', 9000); await A.js(PILLA); await espera(900); await FOTO(A, 'caco-visto'); await FOTO(B, 'poli-detras');   // los polis salen tres segundos después
  di(await B.hasta('CACOS.yo.preso||PARTIDA.gana', 12000) && await A.hasta('PARTIDA.gana&&PARTIDA.gana.e===0', 9000) && await B.hasta('PARTIDA.gana&&PARTIDA.gana.e===0', 9000), 'parado un segundo con un poli al lado: detenido, y ganan los polis',
    JSON.stringify(await B.js('return [CACOS.yo.t,CACOS.yo.sin,CAR.v,CACOS.polis().map(p=>[p.x-R.x,p.z-R.z])]')));
  await espera(3900); await FOTO(A, 'esposado-a'); await FOTO(B, 'esposado-b');
  await PUL(A, 'otra'); await PUL(B, 'otra');
  di(await A.js('return RIDER_NAME') === suyo && await A.js("return !CACOS.cine&&!window.__freeCam&&localStorage.getItem('kite-rider')") === suyo, 'al acabar, cada uno vuelve a ser quien era');
  await espera(600); await A_LISTO([A, B]);
  await A.hasta(`document.querySelector('[data-p="empieza"]:not([disabled])')`, 9000); await PUL(A, 'empieza');
  di(await B.hasta('CACOS.on&&PARTIDA.C.r===2&&CACOS.yo.t>0.3', 45000), 'otra partida');
  for (let i = 0; i < 3; i++) {
    await B.js('const [x,z]=CACOS.meta();Object.assign(CAR,{x,z,v:0})'); if (i < 2) await B.hasta('CACOS.yo.i===' + (i + 1), 6000);
  }
  di(await B.hasta('PARTIDA.gana&&PARTIDA.gana.e===1', 9000) && await A.hasta("PARTIDA.gana&&PARTIDA.gana.e===1&&CACINE.modo==='botin'", 9000), 'le cambian dos veces de escondite y en el tercero gana');
  await espera(2500); await FOTO(A, 'botin-a');
  di(!A.errores.length && !B.errores.length, 'polis y cacos, sin errores', [...A.unicos(), ...B.unicos()].join(' · '));
}
// y contra la máquina: Ana de poli embiste al caco hasta pararlo, mientras Beto, de caco, se queda quieto y lo cogen
async function cacobot() {
  await denuevo([[A, 'Ana'], [B, 'Beto']]);
  for (const [p, e] of [[A, 0], [B, 1]]) {
    await p.js("$('iPart').children[0].click()"); await PUL(p, 'j', 'cacos'); await PUL(p, 'nj', 2); await PUL(p, 'crea');
    if (!await p.hasta(EN_SALA, 90000)) throw new Error('no se crea la partida');
    await PUL(p, 'vale'); await p.hasta("document.querySelector('.paV')", 20000);
    if (e) { await PUL(p, 'eq', 1); await p.hasta('PARTIDA.reparto().L[1].length', 9000); await espera(1200); }
    await PUL(p, 'conBot');
  }
  await A.hasta('CACOS.on&&CACOS.yo.t>4', 60000);
  di(await A.hasta('Math.hypot(CACOBOT.L[0].c.x+1141,CACOBOT.L[0].c.z-424)>90', 25000), 'el caco de la máquina huye');
  await A.js(`window.__k=setInterval(()=>{if(!CACOS.on)return;const c=CACOBOT.L[0].c,d=Math.hypot(c.x-CAR.x,c.z-CAR.z);
    if(d>12)Object.assign(CAR,{x:c.x-Math.cos(c.h)*9,z:c.z-Math.sin(c.h)*9,h:c.h,vh:c.h,v:c.v+6});CAR.h=CAR.vh=Math.atan2(c.z-CAR.z,c.x-CAR.x);CAR.v=Math.max(CAR.v,Math.min(d*2,Math.abs(c.v)+7))},30)`);
  di(await B.hasta('CACOBOT.L.length===2&&PARTIDA.gana&&PARTIDA.gana.e===0', 60000), 'los polis de la máquina cogen al que se queda quieto', JSON.stringify(await B.js('return CACOBOT.L.map(b=>[b.c.x|0,b.c.z|0])')));
  di(await A.hasta('PARTIDA.gana&&PARTIDA.gana.e===0', 60000), 'a embestidas, el caco se para y queda detenido', JSON.stringify(await A.js('return [CACOS.yo.t,CACOBOT.L.map(b=>[b.n,b.c.v,b.sin])]')));
  await A.js('clearInterval(__k)');
  di(!A.errores.length && !B.errores.length, 'contra la máquina, sin errores', [...A.unicos(), ...B.unicos()].join(' · '));
}
// EL MERCANTE (mercante.js): Ana es poli y Beto caco. Ven los sacos, Ana lo vuelca y él se vuelve a subir, salta al muelle, coge el 4x4 y entrega
async function mercante() {
  await denuevo([[A, 'Ana'], [B, 'Beto']]);
  await crea('mercante', 2);
  await B.js(`location.search='?partida='+${JSON.stringify(await A.js('return PARTIDA.id'))}`);
  if (!await B.hasta(EN_SALA, 90000)) throw new Error('Beto no entra');
  await PUL(B, 'vale'); await A_LISTO([A, B]);
  await A.hasta(`document.querySelector('[data-p="empieza"]:not([disabled])')`, 9000); await PUL(A, 'empieza');
  di(await A.hasta('MERCINE.modo', 30000) && await B.hasta('MERCINE.modo', 9000), 'los dos ven el barco');
  const u = 'MERC.INTRO-(PARTIDA.salida-Date.now()-MIC.off)/1000';
  await A.hasta(u + '>6', 12000); await FOTO(A, 'mercante-a'); await FOTO(B, 'mercante-b');
  di(await A.hasta('CACOS.yo.t>3.3', 30000) && await B.js("return CAR.mer==='caco'&&RIDER_NAME==='caco'") && await A.js("return CAR.mer==='poli'"), 'y salen cada uno en su moto de agua');
  di(await A.hasta('CACOS.ladrones()[0]&&CACOS.ladrones()[0].c&&CACOS.ladrones()[0].c.mer==="caco"', 9000) && await B.hasta('CACOS.polis()[0]&&CACOS.polis()[0].c', 9000), 'se ven el uno al otro');
  // Beto va en marcha y Ana le persigue hasta darle por detrás
  await B.js("window.__k=setInterval(()=>{if(!CAR.tq&&WK.ph==='drive')CAR.v=12},30)");
  await A.js(`window.__k=setInterval(()=>{const c=CACOS.ladrones()[0].c,d=Math.hypot(c.x-CAR.x,c.z-CAR.z);
    if(d>12){CAR.x=c.x-Math.cos(c.h)*7;CAR.z=c.z-Math.sin(c.h)*7}CAR.h=CAR.vh=Math.atan2(c.z-CAR.z,c.x-CAR.x);CAR.v=20},30)`);
  di(await B.hasta('CAR.tq', 15000), 'al darle, la moto se cruza', JSON.stringify(await B.js('return [CAR.v,CACOS.polis().map(p=>[p.x-R.x,p.z-R.z])]')));
  await A.js('clearInterval(__k)');
  await B.js("clearInterval(__k);CAR.v=10;CAR.tq={t:1,n:1,d:0.3,w:0};MERC.dado(CACOS.polis()[0].c)");
  di(await B.js("return MERC.tramo()==='agua'") && await A.hasta('MERC.vol.size===1', 5000), 'a la segunda vuelca, y el poli lo ve'); await FOTO(A, 'mercante-vuelca');
  await A.js('CAR.x+=60'); await B.hasta('!CAR.npc', 6000); await espera(300); await B.js('IN.btn.exit=true'); await espera(200); await B.js('IN.btn.exit=false');
  di(await B.hasta("WK.ph==='drive'", 6000) && !await B.js('return CACOS.yo.preso'), 'se vuelve a subir y sigue');
  await B.js("Object.assign(CAR,{x:-588,z:-90,h:Math.PI/2,vh:Math.PI/2,v:5});IN.kb.KeyW=true"); di(await B.hasta("WK.ph==='free'", 15000), 'en el Náutico salta al muelle'); await B.js('IN.kb.KeyW=false');
  await B.js("const c=CACOS.coche(1,0,'t');R.x=c.x+2.1;R.z=c.z"); await espera(600); await B.js('IN.btn.exit=true'); await espera(200); await B.js('IN.btn.exit=false');
  di(await B.hasta("WK.ph==='drive'&&CAR.tipo==='t'", 9000), 'y coge el 4x4');
  await B.js('const [x,z]=CACOS.meta();Object.assign(CAR,{x,z,v:0})'); await B.hasta('CACOS.yo.i===1', 6000); await B.js('const [x,z]=CACOS.meta();Object.assign(CAR,{x,z,v:0})');
  di(await B.hasta('PARTIDA.gana&&PARTIDA.gana.e===1', 9000) && await A.hasta("PARTIDA.gana&&PARTIDA.gana.e===1&&CACINE.modo==='botin'", 9000), 'le cambian el sitio una vez, entrega y gana');
  di(!A.errores.length && !B.errores.length, 'el mercante, sin errores', [...A.unicos(), ...B.unicos()].join(' · '));
}
// CONTRA UN BOT (bots.js): Ana, sola, en los dos juegos. No hace nada y el bot tiene que ganar por sí mismo
async function bots() {
  await denuevo([[A, 'Ana']]);
  await crea('rescate', 2); await A.hasta(`document.querySelector('[data-p="conBot"]:not([disabled])')`, 20000); await PUL(A, 'conBot');
  di(await A.hasta('SOCO.on&&BOTS.F', 20000), 'sola en la sala: juega contra un bot', await A.js('return SOCO.on&&BOTS.F?1:0') ? '' : JSON.stringify(await A.js('return [PARTIDA.C,PARTIDA.G,PARTIDA.juega,SOCO.on,!!BOTS.F,GAME.running,$("go").disabled]')) + A.unicos().join(' · ')); await A.hasta('!SOCO.cine&&PARTIDA.salida<Date.now()+MIC.off', 40000);
  const t0 = Date.now(), tarda = () => Math.round((Date.now() - t0) / 1000) + ' s';
  for (const [c, n] of [["BOTS.fase==='empuja'", 'corre hasta su moto'], ["BOTS.fase==='moto'&&BOTS.M.v>8", 'sale al mar'], ["SOCO.lleva('bot')===0", 'coge a la víctima']]) di(await A.hasta(c, 110000), 'el bot ' + n, tarda());
  if (hay('--foto')) { await A.js('window.__freeCam=true;window.__b=setInterval(()=>{if(!BOTS.M)return;const M=BOTS.M;camera.position.set(M.x+7,3.4,M.z-6);camera.lookAt(M.x,1,M.z)},16)'); await espera(4500); await FOTO(A, 'bot-lleva'); await A.js('clearInterval(__b);window.__freeCam=false'); }
  di(await A.hasta('PARTIDA.gana', 130000), 'y si no haces nada, gana', tarda() + ' ' + JSON.stringify(await A.js('return PARTIDA.gana')));
  await denuevo([[A, 'Ana']]); await crea('anfora', 2); await PUL(A, 'conBot');
  di(await A.hasta("PARTIDA.juega&&BOTS.fase==='nada'", 60000), 'en el ánfora, el bot se mete en el agua'); await A.js('BOTS.F.x=ANFORA.P.x+30;BOTS.F.z=ANFORA.P.z');
  await A.js('window.__f=setInterval(()=>{if(BOTS.F&&BOTS.fase==="bajo"){BOTS.F.x=ANFORA.P.x+5;BOTS.F.z=ANFORA.P.z}},50)'); di(await A.hasta('PARTIDA.gana&&!BOTS.F', 220000), 'y bajando donde está, la coge'); await A.js('clearInterval(__f)');
  di(!A.errores.length, 'contra el bot, sin errores', A.unicos().join(' · '));
}

// UNA PARTIDA (partida.js): Ana la crea, Beto la ve en la lista y entra, la empiezan, no se puede saltar por el mapa y Beto coge el ánfora
async function partida() {
  const pulsa = (p, k, v = '') => p.js(`const b=document.querySelector('[data-p="${k}"]${v !== '' ? `[data-v="${v}"]` : ''}');if(!b||b.disabled)throw new Error('no se puede pulsar ${k}');b.click()`);
  const foto = async (p, n) => { if (hay('--foto')) writeFileSync(`partida-${n}.jpg`, Buffer.from((await p.cdp('Page.captureScreenshot', { format: 'jpeg', quality: 85 })).data, 'base64')); };
  for (const [p, n] of [[A, 'Ana'], [B, 'Beto']]) {
    await p.abre(nuevo.puerto);
    if (!await p.cargado(90000) || !await p.hasta('NET.connected', 15000)) throw new Error(n + ' no carga');
    await p.js(`$('nick').value='${n}';$('nick').dispatchEvent(new Event('input'))`);
  }
  await A.js(`$('iPart').children[0].click();document.querySelector('.paN').value='Los <b>del</b>|Puerto'`);
  await pulsa(A, 'j', 'anfora'); await pulsa(A, 'nj', 2); await foto(A, 'crear');
  await A.js('NET.db.goOffline();return 1'); di(!await A.js('return NET.connected'), 'a Ana se le corta la conexión');   // como al volver de otra aplicación
  await pulsa(A, 'crea');
  const dentro = await A.hasta(`location.search.includes('partida=')&&window.__game&&typeof PARTIDA!=='undefined'&&PARTIDA.C&&PARTIDA.jefe()`, 60000);
  di(dentro && await A.js('return PARTIDA.C.tam===1&&PARTIDA.C.nj===2&&!/[<>|]/.test(PARTIDA.C.n)'), 'Ana crea una partida de 1 contra 1');
  // de cinco, tres contra dos, y el sexto se queda fuera; con ocho, cuatro contra cuatro
  const llena = (nj, m) => `const g='salas/kite-wing-g-'+PARTIDA.id+'/players/';NET.db.ref(g+'sala').set({ch:'sala',st:{n:'Los del Puerto',tam:${nj > 4 ? 4 : 1},nj:${nj},ab:1,f:'espera',t0:0,sem:1,r:0}});
    for(let i=0;i<8;i++){const r=NET.db.ref(g+'kfalso'+i);${m}<=i?r.remove():r.set({ch:'leo',st:{n:'Falso'+i,e:-1,l:0,t:Date.now()+1e6+i}})}`;
  const van = (a, b, c) => `(q=>q.L[0].length===${a}&&q.L[1].length===${b}&&q.fuera.length===${c})(PARTIDA.reparto())`;
  await A.js(llena(5, 5));
  const cinco = await A.hasta(van(3, 2, 1), 5000);
  await foto(A, 'cinco');
  await A.js(llena(8, 8));
  di(cinco && await A.hasta(van(4, 4, 1), 5000), 'los equipos se hacen solos: de cinco, 3 contra 2; de ocho, 4 contra 4');
  await A.js(llena(2, 0));
  await A.hasta('PARTIDA.reparto().L[0].length===1&&PARTIDA.C.nj===2', 5000);
  await B.js(`$('iPart').children[1].click()`);
  const ve = await B.hasta(`document.querySelector('[data-p="entra"]')`, 9000); await foto(B, 'lista');
  di(ve, 'Beto la ve en la lista'); await pulsa(B, 'entra');
  const los2 = await B.hasta(`location.search.includes('partida=')&&window.__game&&typeof PARTIDA!=='undefined'&&PARTIDA.reparto().L.every(l=>l.length===1)`, 60000);
  di(los2 && await A.hasta('PARTIDA.reparto().L.every(l=>l.length===1)', 5000), 'cada uno en un equipo');
  for (const p of [A, B]) { await p.cargado(90000); await p.hasta(`document.querySelector('[data-p="vale"]')`, 9000); await foto(p, 'reglas'); await pulsa(p, 'vale'); await p.hasta(`document.querySelector('[data-p="listo"]:not([disabled])')`, 9000); await p.js(`$('nick').value='${p === A ? 'Ana' : 'Beto'}'`); await pulsa(p, 'listo'); }
  await A.hasta(`document.querySelector('[data-p="empieza"]:not([disabled])')`, 9000); await foto(A, 'sala'); await pulsa(A, 'empieza');
  const sale = await A.hasta('PARTIDA.juega&&GAME.running', 15000) && await B.hasta('PARTIDA.juega&&GAME.running', 15000); await espera(4500); await foto(B, 'cuenta');
  const P_ = await Promise.all([A, B].map(p => p.js('return [ANFORA.P.x,ANFORA.P.z,Math.hypot(R.x-BASE.x,R.z-BASE.z),PARTIDA.mio]')));
  di(sale && P_[0][0] === P_[1][0] && P_[0][1] === P_[1][1] && P_[0][3] !== P_[1][3], 'empiezan los dos y el ánfora está en el mismo sitio', JSON.stringify(P_));
  await A.hasta('Date.now()+MIC.off>PARTIDA.salida+300', 20000); await B.hasta(`document.getElementById('paCuenta').hidden`, 20000); await espera(700); await foto(A, 'juega');
  const quieto = await A.js(`const x=R.x,z=R.z;travel(-1284,60);DESTINOS.ir('kite');EQUIPO.ve('quad',0,0);toWaves(false);toOpenSea();toJeep();toBeach();toCrew(false);irSitio(1);KET.salta();
    return Math.hypot(R.x-x,R.z-z)<1&&R.state==='walk'`);
  di(quieto, 'en la partida no se salta por el mapa');
  await A.js('openMap()'); await espera(600); await foto(A, 'mapa'); await A.js('closeMap()');
  di(!Object.keys(datos.salas['kite-wing-tatanka']?.players || {}).length && !Object.keys(datos.salas['kite-wing-partidas']?.players || {}).length,
    'los que juegan libres no ven a nadie de la partida, ni sale ya en la lista');
  di(await A.hasta(`Object.values(NET.peers).some(P=>P.st&&P.st.n==='Beto'&&P.vis&&PARTIDA.rival(P.id))`, 6000), 'entre ellos sí se ven');
  await B.js('landAt(BASE.x,BASE.z+7);NAD.entra(ANFORA.P.x+5,ANFORA.P.z+3,0)'); await B.hasta('APN.on.v||(APN.entra(),APN.on.v)', 9000); await B.js('APN.on.dn=1'); await B.juega(900); await B.js('APN.on.dn=0');
  await B.js('Object.assign(APN.on,{x:ANFORA.P.x+4,z:ANFORA.P.z+3,y:ANFORA.P.y+2,vx:0,vy:0,vz:0,cy:Math.atan2(-4,-3),h:Math.atan2(-4,-3),cp:-0.3})'); await B.juega(700); await foto(B, 'anfora');
  if (hay('--foto')) for (const d of [4, 12, 22]) {
    await B.js(`Object.assign(APN.on,{x:ANFORA.P.x+${d}*0.8,z:ANFORA.P.z+${d}*0.6,y:ANFORA.P.y+1.6,vx:0,vy:0,vz:0,k:0,p:0,cy:Math.atan2(-4,-3)+0.3,h:Math.atan2(-4,-3)+0.3,cp:-0.1})`);
    await B.juega(900); await foto(B, 'anfora' + d);
  }
  di(await B.js('return PARTIDA.juega'), 'a cuatro metros aún no la tiene');
  await B.js('Object.assign(APN.on,{x:ANFORA.P.x+0.8,z:ANFORA.P.z,y:ANFORA.P.y+0.8})');
  const gana = await B.hasta('PARTIDA.gana', 8000) && await A.hasta('PARTIDA.gana', 8000), G = await Promise.all([A, B].map(p => p.js('return [PARTIDA.gana&&PARTIDA.gana.n,PARTIDA.gana&&PARTIDA.gana.e,PARTIDA.mio]')));
  await espera(300); await foto(A, 'fin');
  di(gana && G[0][0] === 'Beto' && G[1][0] === 'Beto' && G[1][1] === G[1][2] && G[0][1] !== G[0][2], 'Beto la coge y los dos ven que gana su equipo', JSON.stringify(G));
  await pulsa(A, 'otra'); await pulsa(B, 'otra'); await espera(500); for (const p of [A, B]) await pulsa(p, 'listo');
  await A.hasta(`document.querySelector('[data-p="empieza"]:not([disabled])')`, 9000); await pulsa(A, 'empieza');
  di(await A.hasta('PARTIDA.juega&&PARTIDA.C.r===2', 9000) && await B.hasta('PARTIDA.juega&&!APN.on.v', 9000), 'otra partida, sin recargar');
  await B.js('PARTIDA.sal()'); di(await B.hasta(`!location.search.includes('partida')&&window.__game&&NET.connected`, 60000), 'Beto sale y vuelve a la playa de siempre');
  di(!A.errores.length && !B.errores.length, 'la partida, sin errores', [...A.unicos(), ...B.unicos()].join(' · '));
}

try { await juegan(); if (toca('partida') && !vieja) await partida(); if (toca('rescate') && !vieja) await rescate(); if (toca('papeles') && !vieja) await papeles(); if (toca('bots') && !vieja) await bots(); if (toca('cacos') && !vieja) await cacos(); if (toca('mercante') && !vieja) await mercante(); if (toca('cacobot') && !vieja) await cacobot(); } catch (e) { di(false, 'la prueba se ha parado', e.message.split('\n')[0]); }
console.log(`\n${cuantosFallos() ? 'HAY FALLOS: no lo publiques así' : 'TODO BIEN'}`);
await chrome.cierra(); nuevo.cierra(); if (otro !== nuevo) otro.cierra(); if (vieja) try { rmSync(vieja, { recursive: true, force: true }); } catch { /* Windows aún lo tiene cogido */ }
process.exit(cuantosFallos() ? 1 : 0);
