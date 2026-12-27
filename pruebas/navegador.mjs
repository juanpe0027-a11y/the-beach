// LO QUE COMPARTEN LAS PRUEBAS (jugar.mjs y sala.mjs): servir el juego en este ordenador y manejarlo en un Chrome invisible.
// No instala nada: Node 22 o más y Chrome. La página no puede conectarse a nada de fuera, así que nunca entra en la sala real.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
export const hay = a => process.argv.includes(a), espera = ms => new Promise(r => setTimeout(r, ms));
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' };
const SIN_SALA = "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; connect-src 'self' data: blob:";

// ---- el resultado de cada prueba
let fallos = 0;
export const di = (ok, que, nota = '') => { if (!ok) fallos++; console.log(`${ok ? 'BIEN ' : 'FALLO'}  ${que}${nota ? '  ' + nota : ''}`); };
export const cuantosFallos = () => fallos;

// ---- el servidor: sirve la carpeta del juego y puede retener un archivo hasta que se le diga. «antes» atiende otras direcciones (la sala de mentira)
export async function sirve({ raiz = RAIZ, puerto = 0, antes, permiso = SIN_SALA } = {}) {
  const reten = { archivo: '', suelta: null, promesa: null, veces: 0 };
  const servidor = createServer(async (req, res) => {
    if (antes && antes(req, res)) return;
    let ruta; try { ruta = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { res.writeHead(400).end(); return; }
    const archivo = normalize(join(raiz, ruta === '/' ? 'index.html' : ruta));
    if (!archivo.startsWith(raiz) || archivo.split(sep).includes('.git')) { res.writeHead(403).end(); return; }
    let info; try { info = statSync(archivo); } catch { res.writeHead(404).end(); return; }
    if (!info.isFile()) { res.writeHead(404).end(); return; }
    if (reten.archivo && ruta === '/' + reten.archivo && reten.veces-- > 0) await reten.promesa;
    res.writeHead(200, { 'Content-Type': TIPOS[extname(archivo).toLowerCase()] || 'application/octet-stream', 'Content-Length': info.size, 'Cache-Control': 'no-store', 'Content-Security-Policy': permiso });
    createReadStream(archivo).pipe(res);
  });
  await new Promise((ok, mal) => { servidor.on('error', mal); servidor.listen(puerto, '127.0.0.1', ok); });
  return {
    puerto: servidor.address().port,
    // veces: cuántas peticiones se quedan esperando; las siguientes pasan
    retiene(archivo, veces = Infinity) { reten.archivo = archivo; reten.veces = veces; reten.promesa = new Promise(r => { reten.suelta = r; }); },
    suelta() { reten.archivo = ''; reten.suelta(); },
    cierra() { servidor.closeAllConnections(); servidor.close(); },
  };
}

// ---- Chrome
export async function navegador() {
  const exe = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(p => p && existsSync(p));
  if (!exe) { console.error('No encuentro Chrome: pon su ruta en la variable CHROME'); process.exit(2); }
  const perfil = mkdtempSync(join(tmpdir(), 'playa-'));
  // con la gráfica integrada, si hay dos: con la buena, dos pruebas a la vez coincidieron con un pantallazo azul (25-12-2026). Mejor de una en una
  const chrome = spawn(exe, ['--headless=new', '--force_low_power_gpu', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run', '--no-default-browser-check', '--mute-audio', '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--window-size=1280,720', 'about:blank'], { stdio: 'ignore' });
  const f = join(perfil, 'DevToolsActivePort'); for (let i = 0; i < 150 && !existsSync(f); i++) await espera(100); await espera(200);
  const [puerto, camino] = readFileSync(f, 'utf8').split('\n'), lista = async () => (await (await fetch(`http://127.0.0.1:${puerto}/json`)).json()).filter(p => p.type === 'page');
  const jefe = await conecta(`ws://127.0.0.1:${puerto}${camino.trim()}`); let primera = true;
  return {
    // una pestaña más, cada una en su ventana: una pestaña tapada por otra se para
    async pagina() {
      if (primera) { primera = false; return prepara(await conecta((await lista())[0].webSocketDebuggerUrl)); }
      const { targetId } = await jefe.cdp('Target.createTarget', { url: 'about:blank', newWindow: true }); return prepara(await conecta((await lista()).find(p => p.id === targetId).webSocketDebuggerUrl));
    },
    async cierra() {
      try { await Promise.race([jefe.cdp('Browser.close'), espera(2000)]); } catch { /* ya cerrado */ }
      chrome.kill(); await espera(500); try { rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { /* Windows aún lo tiene cogido */ }
    },
  };
}
async function conecta(url) {
  const ws = new WebSocket(url), pend = new Map(), oyen = []; let id = 0; await new Promise((ok, mal) => { ws.onopen = ok; ws.onerror = mal; });
  ws.onmessage = e => { const m = JSON.parse(e.data), p = m.id && pend.get(m.id); if (p) { pend.delete(m.id); clearTimeout(p.t); m.error ? p.mal(new Error(m.error.message)) : p.ok(m.result); } else if (!m.id) for (const f of oyen) f(m); };
  const cdp = (method, params = {}) => new Promise((ok, mal) => { const n = ++id, t = setTimeout(() => { pend.delete(n); mal(new Error('el navegador no responde: ' + method)); }, 60000); pend.set(n, { ok, mal, t }); ws.send(JSON.stringify({ id: n, method, params })); });
  return { cdp, oye: f => oyen.push(f) };
}
// una página del juego: lo que se le puede pedir
async function prepara({ cdp, oye }) {
  const P = { cdp, oye, errores: [] };
  oye(m => {
    if (m.method === 'Runtime.exceptionThrown') { const d = m.params.exceptionDetails; P.errores.push((d.exception?.description || d.text).split('\n').slice(0, 2).join(' ').slice(0, 260)); }
    else if (m.method === 'Network.responseReceived' && m.params.response.status >= 400 && !/favicon/.test(m.params.response.url)) P.errores.push(m.params.response.status + ' ' + m.params.response.url);
  });
  P.js = async codigo => { const r = await cdp('Runtime.evaluate', { expression: `(async()=>{${codigo}})()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  // el plazo cuenta el tiempo del juego: con el ordenador cargado va más lento, y se le da hasta el triple antes de decir que no pasa
  const reloj = () => P.js(`return typeof GAME==='object'&&GAME.running?GAME.t:-1`).catch(() => -1);
  P.hasta = async (cond, ms) => {
    const t0 = Date.now(), g0 = await reloj();
    for (;;) {
      try { if (await P.js(`return !!(${cond})`)) return true; } catch { /* aún no existe */ }
      const d = Date.now() - t0;
      if (d > ms) { const g = g0 < 0 || d > ms * 3 ? -1 : await reloj(); if (g < 0 || (g - g0) * 1000 >= ms) return false; }
      await espera(150);
    }
  };
  // tiempo del juego, no del reloj: en un ordenador cargado el juego va más lento y las pruebas fallarían sin motivo
  P.juega = async ms => { const t = await P.js('return GAME.t'); if (!await P.hasta(`GAME.t>=${t + ms / 1000}`, ms * 8 + 5000)) throw new Error('el juego se ha quedado parado'); };
  P.abre = async puerto => { P.errores.length = 0; await cdp('Page.navigate', { url: `http://localhost:${puerto}/?revisa&t=${Date.now()}` }); };
  P.cargado = ms => P.hasta(`document.readyState==='complete'&&window.__game&&window.__RCG&&!document.getElementById('go').disabled`, ms);
  P.entra = (nombre = 'Prueba') => P.js(`const n=document.getElementById('nick');n.value='${nombre}';n.dispatchEvent(new Event('input'));document.getElementById('go').click();
    { const h = document.getElementById('hud'), b = document.getElementById('barG').getBoundingClientRect().width; window.__ya = h.hidden ? 'sin mandos' : b ? 'barra del kite' : h.classList.contains('walk') ? 'walk' : h.className; }`);
  P.unicos = (desde = 0) => [...new Set(P.errores.slice(desde))];
  P.movil = async (iphone = false) => {
    await cdp('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await cdp('Emulation.setUserAgentOverride', { userAgent: iphone ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1'
      : 'Mozilla/5.0 (Linux; Android 16; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36' });
  };
  for (const d of ['Runtime', 'Page', 'Network']) await cdp(d + '.enable');
  return P;
}
// los barcos van y vienen: se intenta desde al lado, a pie y nadando, hasta que se dejan coger
export const sube = (sitio, barco) => `for(let i=0;i<40&&!${barco}.on.v;i++){const[dx,dz]=[[2,0],[0,2],[-3,3],[3,-3]][i%4];R.state==='walk'&&WK.ph!=='free'&&setPh('free');landAt(${sitio}.x+dx,${sitio}.z+dz);if(i&4)NAD.entra(${sitio}.x+dx,${sitio}.z+dz,0,'',0);${barco}.getOn();await new Promise(r=>setTimeout(r,200))}`;
