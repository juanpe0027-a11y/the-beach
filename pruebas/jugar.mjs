// PRUEBA RÁPIDA: abre el juego en un Chrome invisible, entra, viaja, se sube a todo y mira si hay errores. No instala nada (Node 22 o más y Chrome).
//   node pruebas/jugar.mjs                 una partida corta (menos de un minuto)
//   node pruebas/jugar.mjs --movil         lo mismo con pantalla, dedo y ajustes de móvil (no imita su potencia)
//   node pruebas/jugar.mjs --lento         conexión lenta: retiene los últimos archivos uno a uno y entra a jugar sin ellos (unos minutos)
//   node pruebas/jugar.mjs --lento pesca.js      solo ese archivo;  --lento --parte 1/2, la mitad (para lanzar dos a la vez)
//   node pruebas/jugar.mjs --ver           deja el juego abierto en http://localhost:8124, sin sala, para probarlo a mano
// NUNCA entra en la sala real: la página no puede conectarse a nada de fuera, y si aun así cargara Firebase, la prueba se para.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = normalize(join(dirname(fileURLToPath(import.meta.url)), '..')), hay = a => process.argv.includes(a), espera = ms => new Promise(r => setTimeout(r, ms));
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webmanifest': 'application/manifest+json', '.jpg': 'image/jpeg', '.png': 'image/png', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' };
const SIN_SALA = "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; connect-src 'self' data: blob:";

// ---- el servidor: sirve la carpeta del juego y puede retener un archivo hasta que se le diga
const reten = { archivo: '', suelta: null, promesa: null };
function retiene(archivo) { reten.archivo = archivo; reten.promesa = new Promise(r => { reten.suelta = r; }); }
const servidor = createServer(async (req, res) => {
  let ruta; try { ruta = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { res.writeHead(400).end(); return; }
  const archivo = normalize(join(RAIZ, ruta === '/' ? 'index.html' : ruta));
  if (!archivo.startsWith(RAIZ) || archivo.split(sep).includes('.git')) { res.writeHead(403).end(); return; }
  let info; try { info = statSync(archivo); } catch { res.writeHead(404).end(); return; }
  if (!info.isFile()) { res.writeHead(404).end(); return; }
  if (reten.archivo && ruta === '/' + reten.archivo) await reten.promesa;
  res.writeHead(200, { 'Content-Type': TIPOS[extname(archivo).toLowerCase()] || 'application/octet-stream', 'Content-Length': info.size, 'Cache-Control': 'no-store', 'Content-Security-Policy': SIN_SALA });
  createReadStream(archivo).pipe(res);
});
await new Promise((ok, mal) => { servidor.on('error', mal); servidor.listen(hay('--ver') ? 8124 : 0, '127.0.0.1', ok); });
const PUERTO = servidor.address().port;
if (hay('--ver')) { console.log(`The Beach, sin sala, en http://localhost:${PUERTO} (Ctrl+C para cerrar)`); await new Promise(() => {}); }

// ---- Chrome
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(p => p && existsSync(p));
if (!CHROME) { console.error('No encuentro Chrome: pon su ruta en la variable CHROME'); process.exit(2); }
const perfil = mkdtempSync(join(tmpdir(), 'playa-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run', '--no-default-browser-check', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--window-size=1280,720', 'about:blank'], { stdio: 'ignore' });

let ws, id = 0, errores = [], fallos = 0; const pend = new Map();
const cdp = (method, params = {}) => new Promise((ok, mal) => { const n = ++id, t = setTimeout(() => { pend.delete(n); mal(new Error('el navegador no responde: ' + method)); }, 60000); pend.set(n, { ok, mal, t }); ws.send(JSON.stringify({ id: n, method, params })); });
const js = async codigo => { const r = await cdp('Runtime.evaluate', { expression: `(async()=>{${codigo}})()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const hasta = async (cond, ms) => { const f = Date.now() + ms; while (Date.now() < f) { try { if (await js(`return !!(${cond})`)) return true; } catch { /* aún no existe */ } await espera(150); } return false; };
// tiempo del juego, no del reloj: en un ordenador cargado el juego va más lento y las pruebas fallarían sin motivo
const juega = async ms => { const t = await js('return GAME.t'); if (!await hasta(`GAME.t>=${t + ms / 1000}`, ms * 8 + 5000)) throw new Error('el juego se ha quedado parado'); };
const di = (ok, que, nota = '') => { if (!ok) fallos++; console.log(`${ok ? 'BIEN ' : 'FALLO'}  ${que}${nota ? '  ' + nota : ''}`); };

async function conecta() {
  const f = join(perfil, 'DevToolsActivePort'); for (let i = 0; i < 150 && !existsSync(f); i++) await espera(100); await espera(200);
  const puerto = readFileSync(f, 'utf8').split('\n')[0], pestana = (await (await fetch(`http://127.0.0.1:${puerto}/json`)).json()).find(p => p.type === 'page');
  ws = new WebSocket(pestana.webSocketDebuggerUrl); await new Promise((ok, mal) => { ws.onopen = ok; ws.onerror = mal; });
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id) { const p = pend.get(m.id); if (p) { pend.delete(m.id); clearTimeout(p.t); m.error ? p.mal(new Error(m.error.message)) : p.ok(m.result); } }
    else if (m.method === 'Runtime.exceptionThrown') { const d = m.params.exceptionDetails; errores.push((d.exception?.description || d.text).split('\n').slice(0, 2).join(' ').slice(0, 260)); }
    else if (m.method === 'Network.responseReceived' && m.params.response.status >= 400 && !/favicon/.test(m.params.response.url)) errores.push(m.params.response.status + ' ' + m.params.response.url);
  };
  for (const d of ['Runtime', 'Page', 'Network']) await cdp(d + '.enable');
  if (hay('--movil')) {
    await cdp('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 16; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36' });
  }
}
const abre = async () => { errores = []; await cdp('Page.navigate', { url: `http://localhost:${PUERTO}/?revisa&t=${Date.now()}` }); };
const entra = () => js(`const n=document.getElementById('nick');n.value='Prueba';n.dispatchEvent(new Event('input'));document.getElementById('go').click()`);
const unicos = () => [...new Set(errores)];

async function partida() {
  await abre();
  if (!await hasta(`document.readyState==='complete'&&window.__game&&window.__RCG&&!document.getElementById('go').disabled`, 60000)) { di(false, 'cargar', unicos().join(' · ')); return; }
  if (await js('return !!window.firebase')) throw new Error('se ha cargado Firebase: la prueba tiene que ir sin sala');
  di(!errores.length, 'cargar', unicos().join(' · '));
  await entra(); di(await hasta('GAME.running&&GAME.t>0.2', 15000), 'entrar a jugar'); await espera(1500);
  // los barcos van y vienen: se intenta desde al lado, a pie y nadando, hasta que se dejan coger
  const sube = (sitio, barco) => `for(let i=0;i<40&&!${barco}.on.v;i++){const[dx,dz]=[[2,0],[0,2],[-3,3],[3,-3]][i%4];R.state==='walk'&&WK.ph!=='free'&&setPh('free');landAt(${sitio}.x+dx,${sitio}.z+dz);if(i&4)NAD.entra(${sitio}.x+dx,${sitio}.z+dz,0,'',0);${barco}.getOn();await new Promise(r=>setTimeout(r,200))}`;
  // cada prueba: qué se hace, cuánto se espera y qué tiene que cumplirse
  const P = [
    ['andar por la playa', `const p=PLACES[0];landAt(p[1],p[2])`, 1200, `WK.ph==='free'`],
    ['kitesurf', `setMode('kite');const p=nearestSpot(900,-420,seaOK,1500);sailAt(...p)`, 2500, `R.state!=='walk'&&Number.isFinite(R.x)&&R.v>0.5`],
    ['wing foil', `setMode('wing');const p=nearestSpot(900,-420,seaOK,1500);sailAt(...p)`, 2500, `R.state!=='walk'&&Number.isFinite(R.x)&&R.v>0.5`],
    ['pádel surf', `setMode('sup');const p=nearestSpot(900,-420,seaOK,1500);sailAt(...p)`, 1500, `R.state!=='walk'&&Number.isFinite(R.x)`],
    ['nadar', `setMode('kite');const p=PLACES[0],q=nearestSpot(p[1],p[2]-150,seaOK,900);landAt(p[1],p[2]);NAD.entra(q[0],q[1],0)`, 1200, `WK.ph==='nado'`],
    ['kayak', `KAY.coge(PIR.L[0]);const q=nearestSpot(900,-420,seaOK,1500);Object.assign(KAY.S.k.o,{x:q[0],z:q[1]});IN.kb.KeyW=true`, 2500, `WK.ph==='kayak'&&KAY.S.v>0.5`],
    // detrás de otro kayak más lento: se tiene que apartar, sin frenazo
    ['kayak detrás de otro', `const o=KAY.S.k.o,b=PIR.L[1];o.x=b.x-Math.sin(b.a)*8;o.z=b.z-Math.cos(b.a)*8;R.h=Math.PI/2-b.a;KAY.S.v=3;window.__mn=9;
      window.__va=setInterval(()=>{R.h=Math.atan2(b.z-o.z,b.x-o.x);__mn=Math.min(__mn,KAY.S.v)},20)`, 5000, `(clearInterval(__va),__mn>2)`],
    ['bajar del kayak', `IN.kb.KeyW=false;IN.kb.Enter=true`, 700, `WK.ph!=='kayak'`],
    ['velero', `IN.kb.Enter=false;${sube('KET.S', 'KET')}`, 2500, `WK.ph==='ketch'&&KET.on.v`],
    ['barca de pesca', `KET.leave();${sube('PES.S', 'PES')}`, 2500, `WK.ph==='pesca'&&PES.on.v`],
    ['barca de buceo', `PES.leave();const p=PLACES[0];landAt(p[1],p[2]);BUC.monta(BUC.B[0])`, 2500, `WK.ph==='bbuc'&&BUC.on.v`],
    ['barca de wake', `BUC.leave();${sube('__TW.TRK', '__TW')}`, 2500, `WK.ph==='boat'&&__TW.on.v`],
    ['jeep', `__TW.leave();landAt(JEEP.x+Math.sin(JEEP.h)*2.4,JEEP.z-Math.cos(JEEP.h)*2.4);CAR=JEEP;Object.assign(JEEP,{used:true,seat:1,v:0});setPh('drive');IN.kb.KeyW=true;window.__x0=[JEEP.x,JEEP.z]`, 2500, `WK.ph==='drive'&&CAR===JEEP&&Math.hypot(JEEP.x-__x0[0],JEEP.z-__x0[1])>1`],
    // un volantazo a toda velocidad lo tumba y te tira; y al volver a subirte se pone de pie
    ['volcar con el quad', `IN.kb.KeyW=false;const c=QUAD,p=nearestSpot(-1600,-5,canWalk,300);landAt(...p);Object.assign(c,{x:p[0],z:p[1],h:0,vh:0,v:13,used:true,seat:1});CAR=c;
      setPh('drive');settleCar(-1);IN.kb.KeyW=IN.kb.KeyD=true`, 6500, `(IN.kb.KeyW=IN.kb.KeyD=false,WK.ph==='free'&&VUELCO.tumbado(QUAD))`],
    ['darle la vuelta al quad', `R.x=QUAD.x+Math.sin(QUAD.h)*2;R.z=QUAD.z-Math.cos(QUAD.h)*2;CAR=QUAD;beginCar()`, 6500, `WK.ph==='drive'&&!VUELCO.tumbado(QUAD)`],
    // entre un coche aparcado y un quad no se queda uno encerrado
    ['salir de entre los coches', `setPh('free');R.state='walk';Object.assign(QUAD,{x:408.45,z:238.32,h:5.84,vh:5.84,v:0});VUELCO.quita(QUAD);R.x=408.1;R.z=236.19;R.y=groundH(R.x,R.z);
      IN.kb.KeyW=true`, 3500, `(IN.kb.KeyW=false,canWalk(R.x,R.z)&&!encerrado(R.x,R.z)&&Math.hypot(R.x-408.1,R.z-236.19)>1)`],
  ];
  for (const [n, haz, ms, bien] of P) {
    const antes = errores.length; let ok = false, nota = '';
    try { await js(haz); await juega(ms); ok = await js(`return !!(${bien})`); if (!ok) nota = 'no ha pasado lo esperado: ' + await js(`return [R.state,WK.ph,R.v&&R.v.toFixed(1)].join(' ')`); } catch (e) { nota = e.message.split('\n')[0]; }
    if (errores.length > antes) { ok = false; nota += ' ' + [...new Set(errores.slice(antes))].join(' · '); }
    di(ok, n, nota);
  }
  di(await js('return MAQ.est.n===1&&FLU.info.bloques>0&&!!NIT.info'), 'gráficos y fluidez encendidos');
  await menus();
  const e0 = errores.length; await js('IN.kb.KeyW=false;setPh("free")');
  for (const i of await js('return PLACES.map((p,i)=>i)')) { await js(`const p=PLACES[${i}];if(p[3])landAt(p[1],p[2]);else travel(p[1],p[2])`); await espera(450); }
  const t = await js('return GAME.t'); await espera(500); di(errores.length === e0 && await js('return GAME.t') > t, 'viajar a todos los sitios del mapa', [...new Set(errores.slice(e0))].join(' · '));
}

// la pausa y los equipos, con un amigo de mentira: se le mete en la sala a mano, sin conectarse a nada
async function menus() {
  const antes = errores.length, abierta = id => `getComputedStyle(document.getElementById('${id}')).display!=='none'`;
  await js(`setPh('free');landAt(PLACES[0][1],PLACES[0][2]);document.getElementById('hMenu').click()`);
  di(await js(`return GAME.paused&&${abierta('pausa')}`), 'abrir la pausa');
  await js(`document.querySelector('#pausa .cx').click()`); di(await js(`return !GAME.paused&&!(${abierta('pausa')})`), 'seguir jugando');
  await js(`window.__mc=NET.connected;NET.connected=true;const p=PLACES[0];
    window.__am={ch:'sergi',st:{n:'Amigo',m:'kite',kb:GEAR.kb,fb:GEAR.fb,sb:GEAR.sb,w:'roja',no:1,p:1,sc:10,x:p[1]+4,y:1,z:p[2]+3,vx:0,vy:0,vz:0,
      q:[0,0,0,1],yw:0,s:3,wk:[0,0,0,0,0,1,1,0,0,0,0,0],vd:80,v:0,pw:.5,c:0,t:1,fi:'amigoamigo'}};
    window.__ma=()=>peerData('amigo',JSON.parse(JSON.stringify(__am)));__ma();window.__mi=setInterval(__ma,400)`);
  await js(`document.getElementById('hAmigos').click()`); await espera(500);
  di(await hasta(`document.querySelector('#amigos [data-i="amigo"]')`, 3000), 'ver quién está conectado');
  await js(`document.querySelector('#amigos [data-i="amigo"]').click();__am.st.eq=[EQUIPO.mio.e,Date.now()]`);
  di(await js(`return EQUIPO.net().iv.some(a=>a[1]==='amigo'&&a[2]==='e')`), 'invitar al equipo');
  di(await hasta('EQUIPO.otros().length===1', 4000), 'el amigo entra en el equipo');
  await js(`document.querySelector('#amigos .cx').click();__am.st.iv=[[1,EQUIPO.mio.e,'a','buceo',0,0]]`);
  const llega = await hasta(`document.querySelector('#aviso .ya')`, 9000); if (llega) await js(`document.querySelector('#aviso .ya').click()`);
  di(llega && await hasta('BUC.on.v', 5000), 'aceptar una invitación a bucear');
  await js(`clearInterval(__mi);EQUIPO.sal();BUC.leave();NET.connected=__mc;peerGone('amigo')`);
  await mandos();
  if (errores.length > antes) di(false, 'menús y equipos sin errores', [...new Set(errores.slice(antes))].join(' · '));
}

// volante, pedales y palanca (mandos.js) y la pantalla Actividades (destinos.js), pulsando de verdad cada botón
async function mandos() {
  const pulsa = (s, v) => js(`document.querySelector('${s}').dispatchEvent(new PointerEvent('pointer${v ? 'down' : 'up'}',{bubbles:true,pointerId:9}))`);
  await js(`setPh('free');const p=nearestSpot(-1600,-5,canWalk,300);landAt(...p);Object.assign(JEEP,{x:p[0],z:p[1],h:0,vh:0,used:true,seat:1,v:0});
    CAR=JEEP;setPh('drive');settleCar(-1)`);
  di(await hasta(`document.querySelector('#pFre b').textContent==='Marcha atrás'`, 3000), 'parado, el freno es la marcha atrás');
  await pulsa('#pGas', 1); di(await hasta('JEEP.v>3', 6000), 'pedal de acelerar'); await pulsa('#pGas', 0);
  await pulsa('#pFre', 1); di(await hasta('JEEP.v<-.5', 9000), 'pedal de frenar y marcha atrás'); await pulsa('#pFre', 0);
  for (const [k, va] of [['velero', 'KET.on.v'], ['mar', `R.state==='ride'&&!KET.on.v`], ['playa', `R.toShore||R.state==='walk'`]]) {
    await js(`document.getElementById('hMenu').click();document.getElementById('paActs').click();document.querySelector('#destinos [data-k=${k}]').click()`);
    di(await hasta(`!GAME.paused&&(${va})`, 8000), 'Actividades: ' + k);
    if (k === 'velero') {
      await js('KET.timon();KET.on.sails=false'); await hasta(`document.getElementById('hud').dataset.mando==='pal'`, 3000);
      await js(`const b=document.getElementById('mPal');b.setPointerCapture=()=>{};const e=(t,y)=>b.dispatchEvent(new PointerEvent(t,{pointerId:9,clientY:y}));
        e('pointerdown',300);e('pointermove',200);await new Promise(r=>setTimeout(r,400));e('pointerup',200)`);
      await espera(600); di(await js('return KET.on.vT>4'), 'la palanca del velero se queda puesta');
    }
  }
}

// con conexión lenta se puede entrar a jugar antes de que llegue el último archivo: no puede dar error
async function lento() {
  const L = readFileSync(join(RAIZ, 'index.html'), 'utf8').match(/for \(const \w+ of \[([^\]]+)\]/)[1].match(/'([^']+)'/g).map(s => s.slice(1, -1)), solo = process.argv[process.argv.indexOf('--lento') + 1];
  const [parte, partes] = (process.argv[process.argv.indexOf('--parte') + 1].match(/^\d+\/\d+$/)?.[0] || '1/1').split('/').map(Number);
  for (const f of L.slice(L.indexOf('juego.js') + 1).filter(f => !solo?.endsWith('.js') || f === solo).filter((_, i) => i % partes === parte - 1)) {
    retiene(f); await abre();
    const puede = await hasta(`document.getElementById('go')&&!document.getElementById('go').disabled&&typeof document.getElementById('go').onclick==='function'`, 60000);
    if (puede) await entra(); await espera(1500); reten.archivo = ''; reten.suelta();
    const llega = await hasta(`window.__RCG&&window.__game&&document.readyState==='complete'&&GAME.t>0`, 60000); if (llega && !await js('return GAME.running')) await entra();
    const anda = llega && await hasta('GAME.running&&GAME.t>0.5', 15000); await espera(800);
    di(anda && !errores.length, `${f} llega tarde`, [anda ? '' : 'el juego no arranca', ...unicos()].filter(Boolean).join(' · '));
  }
}

try { await conecta(); await (hay('--lento') ? lento() : partida()); } catch (e) { di(false, 'la prueba se ha parado', e.message.split('\n')[0]); }
console.log(`\n${fallos ? 'HAY FALLOS: no lo publiques así' : 'TODO BIEN'}`);
try { await Promise.race([cdp('Browser.close'), espera(2000)]); } catch { /* ya cerrado */ }
chrome.kill(); servidor.closeAllConnections(); servidor.close(); await espera(500);
try { rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { /* Windows aún lo tiene cogido */ }
process.exit(fallos ? 1 : 0);
