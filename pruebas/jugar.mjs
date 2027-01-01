// PRUEBA RÁPIDA: abre el juego en un Chrome invisible, entra, viaja, se sube a todo y mira si hay errores. No instala nada (Node 22 o más y Chrome).
//   node pruebas/jugar.mjs                 una partida que lo prueba todo, en dos pestañas a la vez (unos minutos);  --fila, en una sola
//   node pruebas/jugar.mjs --solo motos,padel   solo esos trozos: mandos, buggys, motos, padel, pico, muelle, vuelve (salir de Chrome y volver) o puerto
//   node pruebas/jugar.mjs --pasos horno,surf      solo los pasos de la partida que lleven esas palabras en el nombre
//   node pruebas/jugar.mjs --iphone        como --movil, pero con lo que se quita en los móviles de poca memoria (FLOJO)
//   node pruebas/jugar.mjs --movil         lo mismo con pantalla, dedo y ajustes de móvil (no imita su potencia)
//   node pruebas/jugar.mjs --lento         conexión lenta: retiene los últimos archivos uno a uno y entra a jugar sin ellos (unos minutos)
//   node pruebas/jugar.mjs --lento pesca.js      solo ese archivo;  --lento --parte 1/2, la mitad (para lanzar dos a la vez)
//   node pruebas/jugar.mjs --colgado       un personaje que no acaba de descargarse: se tiene que poder jugar igual (medio minuto)
//   node pruebas/jugar.mjs --ver           deja el juego abierto en http://localhost:8124, sin sala, para probarlo a mano
// NUNCA entra en la sala real: la página no puede conectarse a nada de fuera, y si aun así cargara Firebase, la prueba se para.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RAIZ, cuantosFallos, di, espera, hay, navegador, sirve, sube } from './navegador.mjs';

const servidor = await sirve({ puerto: hay('--ver') ? 8124 : 0 });
if (hay('--ver')) { console.log(`The Beach, sin sala, en http://localhost:${servidor.puerto} (Ctrl+C para cerrar)`); await new Promise(() => {}); }
const chrome = await navegador(), pag = await chrome.pagina(), { js, hasta, entra, unicos, errores } = pag, abre = () => pag.abre(servidor.puerto);
const MOVIL = hay('--movil') || hay('--iphone');
if (MOVIL) await pag.movil(hay('--iphone'));

// La partida entera se reparte en dos pestañas, cada una con su mitad: en fila eran siete minutos y medio. Las dos en el mismo Chrome, que con dos
// abiertos se colgó un ordenador. Lo de dentro va sin sangría para que el cambio del otro encaje. Sin mitad, una sola pestaña lo hace todo.
function partida(pag, mitad = 0) {
const { js, hasta, juega, entra, unicos, errores } = pag, abre = () => pag.abre(servidor.puerto);
async function empieza() {
  await abre();
  if (!await pag.cargado(60000)) { di(false, 'cargar', unicos().join(' · ')); return; }
  if (await js('return !!window.firebase')) throw new Error('se ha cargado Firebase: la prueba tiene que ir sin sala');
  di(!errores.length, 'cargar', unicos().join(' · '));
  await entra();
  if (hay('--solo')) {
    await hasta('GAME.running&&GAME.t>0.4', 15000);
    for (const n of process.argv[process.argv.indexOf('--solo') + 1].split(',')) await TROZOS[n]();
    di(!errores.length, 'sin errores', unicos().join(' · '));
    return;
  }
  // lo primero que se ve ya son los mandos de a pie, sin esperar a que se dibuje nada: antes salía un momento la barra del kite
  const ya = await js(`return window.__ya||''`); di(ya === 'walk', 'nada más entrar, los mandos de a pie', ya);
  di(await hasta('!TELON.puesto()', 15000), 'el telón de carga se levanta', await js('return JSON.stringify(TELON.info)'));
  di(await hasta('GAME.running&&GAME.t>0.2', 15000), 'entrar a jugar'); await espera(1500);
  // cada prueba: qué se hace, cuánto se espera y qué tiene que cumplirse
  const P = [
    ['andar por la playa', `const p=PLACES[0];landAt(p[1],p[2])`, 1200, `WK.ph==='free'`],
    ['kitesurf', `setMode('kite');const p=nearestSpot(900,-420,seaOK,1500);sailAt(...p)`, 2500, `R.state!=='walk'&&Number.isFinite(R.x)&&R.v>0.5`],
    // media vuelta con el dedo, levantarlo y otra media no es una vuelta entera; una vuelta seguida, sí
    ['girar el dedo en el círculo', `const b=$('stR').getBoundingClientRect(),X=b.left+b.width/2,Y=b.top+b.height/2,r=b.width*.42;IN.R.circleEv=0;
      const ev=(t,a)=>$('stR').dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:7,clientX:X+r*Math.cos(a),clientY:Y+r*Math.sin(a)}));
      const arco=(a,b)=>{ev('pointerdown',a);for(let i=1;i<=12;i++)ev('pointermove',a+(b-a)*i/12);ev('pointerup',b);const c=IN.R.circleEv;IN.R.circleEv=0;return c};
      window.__gi=[arco(0,3.4),arco(3.4,6),arco(0,6.2)]`, 300, `__gi.join()==='0,0,1'`],
    ['wing foil', `setMode('wing');const p=nearestSpot(900,-420,seaOK,1500);sailAt(...p)`, 2500, `R.state!=='walk'&&Number.isFinite(R.x)&&R.v>0.5`],
    // el círculo lleva la tabla a donde se señala, y la barra cruza la cometa: a la vez, cambio perfecto
    ['kite: tabla y cometa por separado', `setMode('kite');const p=nearestSpot(1400,-1500,seaOK,3000);sailAt(...p);R.leave=0;window.__n0=RUMBO.perfectos;
      setTimeout(()=>{const d=Math.cos(R.h)*WIND.E0.x+Math.sin(R.h)*WIND.E0.z>0;IN.kb[d?'ArrowLeft':'ArrowRight']=IN.kb[d?'KeyA':'KeyD']=true;window.__l0=d},900)`, 3400,
      `(IN.kb.ArrowLeft=IN.kb.ArrowRight=IN.kb.KeyA=IN.kb.KeyD=false,RUMBO.perfectos===__n0+1&&Math.cos(R.h)*WIND.E0.x+Math.sin(R.h)*WIND.E0.z>0!==__l0)`],
    // la tabla de Juanpe: contra el viento nada, ceñida media, través buena, largo la máxima y empopada la menor
    ['kite y wing: velocidad según el rumbo', '', 100, `(([a,b,c,d,e])=>a<.3&&d>c&&c>b&&b>e&&e>a)([25,50,90,128,178].map(polarTabla))`],
    ['volver al wing', `setMode('wing');sailAt(...nearestSpot(900,-420,seaOK,1500))`, 2500, `R.state==='ride'&&RUMBO.acuerdo()>.9`],
    // cargar hasta el momento verde y tirar justo antes de caer: aterrizaje perfecto
    ['salto con aterrizaje perfecto', `SALTO.ultimo=null;IN.kb.Space=true;window.__sa=setInterval(()=>{if(SALTO.momento()==='verde'&&IN.kb.Space){IN.kb.Space=false;IN.kbRel=true}
      if(R.air&&R.air.pide)IN.kb.KeyR=true},15)`, 6500, `(clearInterval(__sa),IN.kb.KeyR=IN.kb.Space=false,SALTO.ultimo&&SALTO.ultimo.como==='perfecto')`],
    // de camino al agua: cancelar lo deja todo como estaba, e ir directo te pone navegando
    ['cancelar de camino al agua', `beginShore();updateBase();const i=BASE.items.find(i=>i.m==='wing'&&i.g.visible);R.x=i.x+1.2;R.z=i.z+1.2;window.__a0=[R.x,R.z,BASE.items.filter(i=>i.g.visible).length];takeItem(i);
      window.__a1=0;window.__ai=setInterval(()=>{if(WK.ph!=='in'||WK.t<.3)return;clearInterval(__ai);window.__a1=1;
      $('bSalNo').dispatchEvent(new PointerEvent('pointerdown'));$('bSalNo').click()},30)`, 6000,
      `(clearInterval(__ai),__a1===1)&&WK.ph==='free'&&WK.none&&!WK.gear&&!WING.g.visible&&Math.hypot(R.x-__a0[0],R.z-__a0[1])<.1&&BASE.items.filter(i=>i.g.visible).length===__a0[2]`],
    ['directo al agua', `takeItem(BASE.items.find(i=>i.m==='kite'&&i.g.visible));setTimeout(()=>{$('bSalSi').dispatchEvent(new PointerEvent('pointerdown'));$('bSalSi').click()},700)`, 2600,
      `R.state==='ride'&&GAME.mode==='kite'&&!R.leave&&groundH(R.x,R.z)<-1&&R.v>1&&!$('hud').classList.contains('sal')`],
    // el material también se coge desde la cometa o el ala tumbadas, y el de los grupos de kiters se presta
    ...[['nueva del puesto', `(()=>{const i=BASE.items.find(i=>i.kt&&i.post===BASE);window.__es=()=>BASE.mine===i;return[i.ks.p.x,i.ks.p.z,i.kd]})()`],
      ['de siempre', `[BASE.ks.p.x,BASE.ks.p.z,'']`],
      ['kiter del Puerto', `(()=>{const k=GMAR.L.find(k=>k.g===0&&PRESTA.libre(k));return[...KITERS.G[0].K[k.n],k.p.cometa]})()`],
      ['kiter de Canet', `(()=>{const k=GMAR.L.find(k=>k.g===1&&PRESTA.libre(k));return[...KITERS.G[1].K[k.n],k.p.cometa]})()`, 'BASE2']].map(([n, p, b = 'BASE']) => [`coger desde la cometa: ${n}`,
      `beginShore();goBase(${b});updateBase();window.__es=null;window.__c=0;window.__d=99;setTimeout(()=>{window.__c=${p};R.x=__c[0]+1.5;R.z=__c[1]+1},2500);
      window.__q='';
      window.__ai=setInterval(()=>{if(__c&&!__q&&WK.item&&/KITE/.test($('bJump').textContent)){__q=$('bJump').textContent;IN.btn.jump=true}if(WK.ph!=='free')IN.btn.jump=false;if(WK.ph==='pick'&&__d>90)__d=Math.hypot(R.x-WK.gear.x,R.z-WK.gear.z)},15)`, 14500,
      `(clearInterval(__ai),/KITE/.test(__q)&&GEAR.kd===__c[2]&&WK.ph==='launch'&&Math.hypot(WK.ks.p.x-__c[0],WK.ks.p.z-__c[1])<.1&&__d<1.5&&boardGroup.visible)`,
      'JSON.stringify([__q,GEAR.kd,__c,WK.ph,WK.t,__d,WK.ks&&[WK.ks.p.x,WK.ks.p.z]])']),
    ['y con la prestada, al agua', `window.__m=BASE.mine&&BASE.mine.de;$('bSalSi').dispatchEvent(new PointerEvent('pointerdown'));$('bSalSi').click()`, 2500, `!!__m&&R.state==='ride'&&KITE.g.visible&&GMAR.L.filter(k=>PRESTA.mia(k)).length===1`],
    // girar es cosa del jugador: mantener el círculo y soltarlo en lo verde es un mortal limpio; no soltarlo es caerse
    // los seis vientos de Juanpe: por la orilla o entrando del mar (N a NE y SE a S), nunca de tierra ni de levante; y todos salen
    ['los vientos, solo del norte y del sur', ``, 100, `(()=>{const v=new Set(),mal=[];for(let b=0;b<300;b++){const w=windOf(b).w;v.add(w[0]);if(!(w[2]>=0&&w[2]<=45||w[2]>=125&&w[2]<=180))mal.push(w[0])}
      return v.size===6&&!mal.length&&WINDS.length===6})()`],
    // el color de cada cuerda tiene que llegar a la gráfica: si no, salen negras (pasó en la 183)
    ['las cuerdas de todas las cometas, con su color', ``, 300, `(()=>{let n=0,mal=0;scene.traverse(o=>{const c=o.isLineSegments&&o.visible&&o.material.vertexColors&&o.geometry.attributes.color;
      if(!c)return;n++;if(!c.version&&o.geometry.attributes.position.version)mal++});return n>=2&&!mal})()`],
    ['kite: un empujón, un mortal entero y solo uno', `setMode('kite');sailAt(...nearestSpot(1400,-1500,seaOK,3000));R.leave=0;SALTO.ultimo=null;startAir(12,.6);window.__g=0;
      window.__tr=setInterval(()=>{const A=R.air;if(!A||!A.tr||A.t<.1)return;IN.R.x=IN.R.y=.7;__g=Math.max(__g,A.roll.v);IN.kb.KeyR=!!A.pide},8)`, 5000,
      `(clearInterval(__tr),IN.R.x=IN.R.y=0,IN.kb.KeyR=false,!!SALTO.ultimo&&SALTO.ultimo.N.join()==='Back Roll'&&__g<7&&SALTO.ultimo.como!=='feo')`],
    // la tabla fuera de los pies, con un toque del círculo a un lado: se la pasa y se la calza sola; si se aguanta hasta abajo, al agua
    ['kite: la tabla por la espalda', `sailAt(...nearestSpot(1400,-1500,seaOK,3000));R.leave=0;SALTO.ultimo=null;startAir(12,.6);window.__q=[0,0];window.__tr=setInterval(()=>{const A=R.air;if(!A)return;
      IN.R.x=A.t>.2&&A.t<.32?1:0;if(A.tf){__q[0]=Math.max(__q[0],boardGroup.position.y);__q[1]=Math.max(__q[1],A.tf.u)}},8)`, 5000,
      `(clearInterval(__tr),IN.R.x=0,__q[0]>.6&&__q[1]>=1&&boardGroup.position.length()===0&&SALTO.ultimo&&SALTO.ultimo.N.join()==='Por la espalda'&&R.state==='ride')`],
    ['kite: con la tabla en la mano, al agua', `sailAt(...nearestSpot(1400,-1500,seaOK,3000));R.leave=0;SALTO.ultimo=null;window.__c=0;startAir(8,.5);
      window.__tr=setInterval(()=>{IN.R.x=R.air&&R.air.t>.2?1:0;if(R.state==='fallen')__c=1},8)`, 4000, `(clearInterval(__tr),IN.R.x=0,__c===1&&!SALTO.ultimo)`],
    // bajando: barra tirada, en potencia (cometa baja y rápido); empujada, suave (cometa arriba y más despacio)
    ...[['en potencia', -1], ['suave', 1]].map(([n, y]) => [`kite: caer ${n}`, `sailAt(...nearestSpot(1400,-1500,seaOK,3000));R.leave=0;SALTO.ultimo=null;R.v=8;startAir(10,.55);window.__d=[0,0,0];
      window.__tr=setInterval(()=>{const A=R.air;if(!A)return;IN.L.y=R.vy<0?${y}:0;__d=[A.cae||0,KITE.el,R.vy]},8)`, 4600,
      `(clearInterval(__tr),IN.L.y=0,(window.__ca2||={})[${y}]=[...__d,R.v,SALTO.ultimo.tiempo],R.state==='ride'&&(${y}<0?__d[0]>.8&&__d[1]<.75:__d[0]<-.8&&__d[1]>1.1&&__ca2[-1][2]<__d[2]-1&&__ca2[-1][3]>R.v))`,
      'JSON.stringify(__ca2)']),
    // en los mortales se gira alrededor de las líneas: la tabla no las cruza nunca
    ...[['Back Roll', .7, 0], ['Front Roll', -.7, 0], ['Back Mobe', .7, -1]].map(([n, x, by]) => [`kite: ${n} sin cruzar las líneas`,
      `sailAt(...nearestSpot(1400,-1500,seaOK,3000));R.leave=0;SALTO.ultimo=null;R.v=8;startAir(11,.55);window.__m=9;{const P=V3(),O=V3(),D=V3();window.__tr=setInterval(()=>{const A=R.air;if(!A)return;
      const on=A.t>.2&&A.t<.5;IN.R.x=on?${x}:0;IN.R.y=on?.7:0;IN.L.y=on?${by}:0;riderRoot.updateMatrixWorld(true);KITE.g.getWorldPosition(D);trick.getWorldPosition(O);D.sub(O).normalize();
      for(let u=-.65;u<.7;u+=.13){boardGroup.localToWorld(P.set(u,.05,0)).sub(O);const l=P.dot(D);if(l>.1)__m=Math.min(__m,Math.sqrt(Math.max(0,P.lengthSq()-l*l)))}},8)}`, 5000,
      `(clearInterval(__tr),IN.R.x=IN.R.y=IN.L.y=0,__m>.45&&!!SALTO.ultimo&&SALTO.ultimo.N.includes('${n}'))`, 'JSON.stringify([__m,SALTO.ultimo&&SALTO.ultimo.N])']),
    // cruzando la cometa en el aire, o justo al caer, se sale navegando hacia el lado al que apunta
    ...[['en el aire', 'A&&A.t>.3'], ['justo al caer', '!A&&__sa']].map(([n, c]) => [`kite: cruzar la cometa ${n}`,
      `sailAt(...nearestSpot(1400,-1500,seaOK,3000));R.leave=0;SALTO.ultimo=null;R.v=8;window.__sa=0;window.__l0=sideOfS(R.s);window.__mv=99;startAir(10,.55);window.__tr=setInterval(()=>{const A=R.air;
      if(A)__sa=1;IN.L.x=${c}&&KITE.kx*-__l0<.3?-__l0:0;if(!A&&__sa)__mv=Math.min(__mv,R.v)},8)`, 7500,
      `(clearInterval(__tr),IN.L.x=0,R.state==='ride'&&sideOfS(R.s)===-__l0&&KITE.kx*-__l0>.3&&__mv>3.5&&R.v>5)`,
      'JSON.stringify([__l0,sideOfS(R.s),KITE.kx,__mv,R.v,R.twa,SALTO.ultimo.N])']),
    ['kite: megaloop', `sailAt(...nearestSpot(1400,-1500,seaOK,3000));R.leave=0;SALTO.ultimo=null;startAir(13,.65);window.__q=0;window.__tr=setInterval(()=>{const A=R.air;if(!A){IN.L.x=0;return}
      __q=Math.max(__q,A.tum||0);IN.L.x=A.maxY>5.5&&!A.megas&&!(A.lp&&A.lp.f>.95)?A.lado:0},8)`, 6000,
      `(clearInterval(__tr),IN.L.x=0,__q>.6&&!!SALTO.ultimo&&SALTO.ultimo.N.join().includes('Megaloop'))`],
    // el círculo entero: hacia dónde se empuja [x, y], cómo está la barra [a los lados, arriba (+) o tirada (-)] y qué tiene que salir
    ...[['Raley', 0, 1, 0, 0], ['Blind Judge', 0, 1, 0, -1], ['S-Loop', 0, 1, 1, 0], ['Handle Pass 313', 0, -1, 0, 0], ['Front Mobe', 0, -1, 0, -1], ['KGB', 0, -1, -1, 0],
      ['Back Mobe', .7, .7, 0, -1], ['Front to Blind', -.7, .7, 0, -1], ['Front Roll,Kiteloop', -.7, .7, 1, 0], ['Superman', -1, 0, 0, -1], ['Nose', .7, -.7, 0, -1],
      ['Kiteloop,Melon', .7, -.7, 1, 0]].map(([n, x, y, bx, by]) => [`kite, círculo: ${n}`,
      `sailAt(...nearestSpot(1400,-1500,seaOK,3000));R.leave=0;SALTO.ultimo=null;window.__pa=0;startAir(12,.6);IN.L.x=IN.L.y=0;
      window.__tr=setInterval(()=>{const A=R.air,d=A&&A.t>.2&&A.t<.6;IN.R.x=d?${x}:0;IN.R.y=d?${y}:0;IN.L.x=d?${bx}:0;IN.L.y=d?${by}:0;if(R.pasa)__pa=1},8)`, 5400,
      `(clearInterval(__tr),IN.R.x=IN.R.y=IN.L.x=IN.L.y=0,SALTO.ultimo&&SALTO.ultimo.N.join().replace('Mega','Kite')==='${n}'&&SALTO.ultimo.como!=='caida'&&R.state==='ride'&&!R.pasa&&!!__pa===${/Blind|313/.test(n)}&&boardGroup.position.length()<.01)`,
      'JSON.stringify(SALTO.ultimo)']),
    // empujar el círculo otra vez, hacia todos lados, con un truco a medias: no pasa nada raro
    ...[['raley', 0, 1], ['mortal', .7, .7], ['tabla', 1, 0], ['agarre', .7, -.7]].map(([n, x, y]) => [`kite: empujar el círculo a medio truco: ${n}`,
      `sailAt(...nearestSpot(1400,-1500,seaOK,3000));R.leave=0;SALTO.ultimo=null;window.__e0=GUARDIA.info.errores;window.__nv=0;startAir(12,.6);
      window.__tr=setInterval(()=>{const A=R.air;if(!A){IN.R.x=IN.R.y=0;return}if(A.t>.7&&(A.giro||A.tf||A.ra||A.ag))__nv++;const u=(A.t-.7)/.35,i=Math.floor(u),d=A.t>.2&&A.t<.6,e=A.t>.7&&u-i<.6;
        IN.R.x=d?${x}:e?Math.sin(i*2.4):0;IN.R.y=d?${y}:e?Math.cos(i*2.4):0},8)`, 5000,
      `(clearInterval(__tr),IN.R.x=IN.R.y=0,GUARDIA.info.errores===__e0&&__nv>5&&!R.air)`, 'JSON.stringify([GUARDIA.info.errores-__e0,__nv,R.state])']),
    ['kite: con la vuelta a medias, te caes', `sailAt(...nearestSpot(1400,-1500,seaOK,3000));R.leave=0;window.__ca=0;startAir(7,.4);
      window.__tr=setInterval(()=>{if(R.air&&R.air.t>.1)IN.R.y=1;if(R.air&&R.vy<-3)R.air.roll.a=TAU*1.4;if(R.state==='fallen')__ca=2},8)`, 4500, `(clearInterval(__tr),IN.R.y=0,__ca===2)`],
    // el tutorial avanza solo al hacer lo que pide, y «Salir» lo quita
    ['tutorial de kite', `APRENDER.ve('kite');window.__tt=setInterval(()=>{IN.L.x=Math.sin(GAME.t*2)*.9},16)`, 6500, `(clearInterval(__tt),IN.L.x=0,APRENDER.on==='kite'&&APRENDER.i>=1&&!$('aprende').hidden)`],
    ['salir del tutorial', `document.querySelector('#aprende .no').click()`, 400, `!APRENDER.on&&$('aprende').hidden`],
    // el electrofoil: cuatro por puesto, se coge, despega con gas, gira volando, se posa al soltarlo, surfea sin gas y se deja para bucear
    ['electrofoil: cuatro en cada puesto de kite', `setMode('kite');beginShore();updateBase()`, 300,
      `[BASE,BASE2].every(P=>{const L=BASE.items.filter(i=>i.post===P&&isFoilE(i.id));return L.length===4&&L.every(i=>i.g.visible&&!i.wo&&canWalk(i.x+1,i.z+1))})`],
    ['cogerlo de la arena y al agua', `takeItem(BASE.items.find(i=>i.id==='e_azul'));setTimeout(()=>{$('bSalSi').dispatchEvent(new PointerEvent('pointerdown'));$('bSalSi').click()},900)`, 2600,
      `R.state==='ride'&&foilE()&&GEAR.sb==='e_azul'&&!PADDLE.visible&&supBoard.visible`],
    ['andando, si tocas el agua en el mapa sales en electrofoil', `setMode('kite');beginShore();setTimeout(()=>travel(900,-420),600)`, 2600,
      `R.state==='ride'&&foilE()&&supBoard.visible&&!PADDLE.visible&&!KITE.g.visible&&R.foil<.05`],
    ['con gas, despega y corre', `IN.btn.jump=true`, 7000, `R.foilOn&&R.foil>.95&&R.v>7&&R.v<13&&$('bJump').textContent.includes('GAS')&&EFOIL.mando.visible`],
    ['gira tumbándose', `window.__h=R.h;IN.L.x=1`, 1200, `angDiff(__h,R.h)>.4&&EFOIL.S.lean>.3`],
    ['al soltar, planea y se posa', `IN.btn.jump=false;IN.L.x=0;window.__p=0;setTimeout(()=>{__p=R.foil},900)`, 14000, `__p>.9&&R.foil<.05&&R.v<3.4`],
    ['surfea la ola sin gas, junto al tubo', `toWaves(true);window.__o={n:0,x:R.x,t:0,l:GAME.t};window.__oi=setInterval(()=>{const d=GAME.t-__o.l;__o.l=GAME.t;if(R.surf>.6&&R.foilOn&&EFOIL.S.gas<.05){__o.t+=d;const u=waveUnder(R.x,R.z);if(u&&__o.t>3)__o.e=waveAl(R.x,R.z)-u.w.pp}
      else if(!(R.surf>.1)&&__o.t<.5&&++__o.n%40===0)toWaves(true)},50)`, 12000, `(clearInterval(__oi),__o.t>4&&__o.e>-3&&__o.e<25)`],
    ['y se tira al agua a bucear', `sailAt(...nearestSpot(900,-420,seaOK,1500));R.v=0;setTimeout(()=>APN.entra(),1600)`, 3600, `WK.ph==='apnea'&&APN.tabla()&&supBoard.visible`],
    ['y vuelve a subirse a él', `APN.sal();setTimeout(()=>APN.vuelve(),700)`, 14000, `R.state==='ride'&&foilE()&&(setSup('menta'),true)`],
    ['pádel surf', `setSup('menta');setMode('sup');const p=nearestSpot(900,-420,seaOK,1500);sailAt(...p)`, 1500, `R.state!=='walk'&&Number.isFinite(R.x)`],
    // el surf: coger la ola, un giro abajo y otro arriba tumbándose, y que quede la estela
    ['surf: giros con el canto y estela', `setMode('sup');setSup('s_fina');sailAt(1500,40);window.__su={c:0,ln:0,e:0,t:0};const go=()=>{if(!R.sw&&!(R.wipe>0)){toWaves(true);IN.L.y=1}};
      setTimeout(go,300);window.__si=setInterval(()=>{const q=R.sw;if(!q){__su.t=0;if(Math.random()<.02)go();return}__su.t+=.05;__su.c++;const f=__su.t%2.4;IN.L.x=.5*q.D;IN.L.y=f<.8?-1:f<1.7?.8:-1;
      __su.ln=Math.max(__su.ln,Math.abs(q.ln||0));if(ESTELA.o.visible)__su.e++},50)`, 11000,
    `(clearInterval(__si),IN.L.x=IN.L.y=0,surfEnd(),__su.c>30&&__su.ln>.4&&__su.e>20&&Number.isFinite(R.x+R.y+R.z))`],
    // la primera ola de la partida daba una altura sin definir y la sala lo rechazaba; y se empezaba dentro del tubo, sin poder hacer nada
    ['surf: cogida dentro del tubo, sales a la pared limpia, saltas con el botón y todo son números', `setMode('sup');setSup('s_fina');delete R.pv;window.__sj={n:0,mal:0,e:-99,air:0,o:0};
      toWaves(true);window.__si=setInterval(()=>{const q=R.sw,S=__sj;S.n++;inner.getWorldPosition(nt.p);if(!Number.isFinite(nt.p.x+nt.p.y+nt.p.z))S.mal++;
        if(!q){if(!S.o&&!(R.wipe>0)&&S.n%25===0)toWaves(true);return}const w=WAVES.list.find(v=>v.at===q.at);if(!w)return;
        if(!S.o){S.o=1;q.L=q.D*(w.pp-12);q.arr=3;return}if(!q.arr)S.e=Math.max(S.e,q.D*q.L-w.pp);if(q.air){S.air++;IN.btn.jump=false}else if(!q.arr)IN.btn.jump=!(q.hold>.5)},25)`,
      9000, `(clearInterval(__si),IN.btn.jump=false,R.sw&&surfEnd(),__sj.mal===0&&__sj.e>9&&__sj.air>10)`],
    ['surf: al acabar, el botón te pone en otra ola', `if(R.sw)surfEnd();R.wipe=0;R.otra=10;IN.btn.jump=false;R.otraL=false;setTimeout(()=>{IN.btn.jump=true},300);setTimeout(()=>{IN.btn.jump=false},700)`,
      5000, `(window.__ot=!!R.sw,R.sw&&surfEnd(),R.otra=0,__ot)`],
    ['surf: el tubo por dentro', `updateWaves();window.__tu={m:0,cam:0};window.__si=setInterval(()=>{const q=R.sw;if(!q){if(!(R.wipe>0)&&Math.random()<.05)toWaves(true);IN.L.y=1;IN.L.x=0;return}
      IN.L.y=0;IN.L.x=q.tk>.5?0:-q.D;__tu.m=Math.max(__tu.m,q.tk);if(CAM.tubo)__tu.cam++},50)`, 14000, `(clearInterval(__si),IN.L.x=IN.L.y=0,R.sw&&surfEnd(),__tu.m>.9&&__tu.cam>10)`],
    ['nadar', `setMode('kite');const p=PLACES[0],q=nearestSpot(p[1],p[2]-150,seaOK,900);landAt(p[1],p[2]);NAD.entra(q[0],q[1],0)`, 1200, `WK.ph==='nado'`],
    // la zodiac: se coge desde el muelle, se sale del Náutico, se rescata a uno y se le deja en la arena
    ['coger la zodiac desde el muelle', `landAt(ZOD.pie[0],ZOD.pie[1]);setTimeout(()=>{window.__cz=WK.car&&CAR===ZOD.c;beginCar()},600)`, 3600,
      `__cz&&WK.ph==='drive'&&CAR===ZOD.c&&VIC.on`],
    ['rescatar con la zodiac', `const c=ZOD.c,p=nearestSpot(-1200,-120,seaOK,900);Object.assign(c,{x:p[0],z:p[1],v:0});Object.assign(VIC,{x:p[0]+3,z:p[1]+3})`, 5200, `VIC.s===2&&!/AHOGA|SUBE/.test($('trick').textContent)`],
    ['dejarlo en la arena', `const c=ZOD.c;c.h=c.vh=inland(c.x,c.z);IN.kb.KeyW=true`, 14000, `(IN.kb.KeyW=false,WK.ph==='free'&&groundH(R.x,R.z)>-1.2&&VIC.n>0)`],
    ['kayak', `KAY.coge(PIR.L[0]);const q=nearestSpot(900,-420,seaOK,1500);Object.assign(KAY.S.k.o,{x:q[0],z:q[1]});IN.kb.KeyW=true`, 2500, `WK.ph==='kayak'&&KAY.S.v>0.5`],
    // detrás de otro kayak más lento: se tiene que apartar, sin frenazo
    ['kayak detrás de otro', `const o=KAY.S.k.o,b=PIR.L[1];o.x=b.x-Math.sin(b.a)*8;o.z=b.z-Math.cos(b.a)*8;R.h=Math.PI/2-b.a;KAY.S.v=3;window.__mn=9;
      window.__va=setInterval(()=>{R.h=Math.atan2(b.z-o.z,b.x-o.x);__mn=Math.min(__mn,KAY.S.v)},20)`, 5000, `(clearInterval(__va),__mn>2)`],
    ['por una calle con coches a los dos lados, el jeep pasa sin tocar el volante', `CAR=JEEP;Object.assign(JEEP,{x:-1057.2,z:229,h:1.51,vh:1.51,v:4,st:0,rx:0,rzz:0,used:true,seat:1,sal:null,ap:null,off:false});
      Object.assign(R,{state:'walk',x:-1058,z:229});setPh('drive');IN.kb.KeyW=true`, 5000, `(IN.kb.KeyW=false,JEEP.z>253)`],
    ['los kayaks de la arena están en seco y se puede andar a su lado', `R.x=911;R.z=140`, 900,
      `PIR.L.filter(k=>k.solo).length===8&&PIR.L.filter(k=>k.playa).every(k=>groundH(k.playa[0],k.playa[1])>.3&&canWalk(k.playa[0],k.playa[1]))`],
    ['de la arena al agua en kayak', `KAY.suelta();const k=PIR.L.find(k=>k.solo&&k.cx===911);R.state='walk';R.x=k.playa[0]+1;R.z=k.playa[1]+1.5;setPh('free');window.__ky=0;const e=setInterval(()=>{if(WK.ky!==k)return;clearInterval(e);window.__ky=1;KAY.coge(k)},50)`, 11000,
      `__ky&&WK.ph==='kayak'&&!KAY.S.bota&&groundH(R.x,R.z)<-.22`],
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
    ['girar el móvil sin aviso: el dibujo llena la pantalla', `renderer.setSize(200,500)`, 900, `canvas.clientWidth===innerWidth&&canvas.clientHeight===innerHeight&&Math.abs(camera.aspect-innerWidth/innerHeight)<.01`],
    // a quién llevas se mira nada más elegir: luego el juego te pasa a la que coja el balón o a la más cercana
    ['elegir futbolista', `setPh('free');FUT.llega();document.querySelector('.fCam .ca').click();window.__dor=FUT.yo().dor;IN.kb.KeyW=true`, 4500, `(IN.kb.KeyW=false,WK.ph==='futbol'&&FIGFUT.D.length===22&&__dor===15&&!GAME.paused)`],
    // lo que hay debajo del dedo en cada botón es el botón
    ['los botones del fútbol se dejan tocar', ``, 300, `[...document.querySelectorAll('#futB button,#bExit')].every(b=>{const r=b.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e&&b.contains(e)})`],
    ['cambiar de futbolista sin haber tocado el balón', `FUT.sal();FUT.entra(4);FUT.S.tuvo=-9;__PAR.M.fase='juego';__PAR.coge(__PAR.J[20]);FUT.pulsa('cambia',true)`, 200,
      `(FUT.yo().i!==4&&(FUT.entra(5),FUT.yo().dor===15))`],
    ['fútbol: al pasar, eres quien recibe', `const P=__PAR;FUT.entra(5);FUT.S.fijo=0;P.M.fase='juego';P.J.forEach((q,i)=>Object.assign(q,{u:i<11?-20:30,v:-28+i*2.4,stun:0}));
      const p=P.J[5],r=P.J[7];Object.assign(p,{u:0,v:0,h:0,cd:0});Object.assign(r,{u:12,v:0,h:0,sp:0});P.coge(p);window.__f=[];FUT.pulsa('pase',true);FUT.pulsa('pase',false);__f.push(P.B.esp)`,
    2600, `__f[0]===7&&FUT.yo().i===7&&(__PAR.B.who===7||__PAR.B.ult===7)`],
    ['fútbol: sin balón, te cambia a una cercana', `const P=__PAR;FUT.entra(5);Object.assign(FUT.S,{fijo:0,espera:0,tuvo:-9});P.M.fase='juego';Object.assign(P.J[5],{u:-40,v:-25});
      Object.assign(P.J[8],{u:8,v:9,stun:0});Object.assign(P.J[20],{u:12,v:10});Object.assign(P.B,{u:12,v:10});P.coge(P.J[20])`, 400, `(FUT.yo().i!==5&&!FUT.yo().por&&Math.hypot(FUT.yo().u-__PAR.B.u,FUT.yo().v-__PAR.B.v)<12)`],
    ['fútbol: la que eliges con el botón no se te va', `FUT.entra(5);FUT.S.tuvo=-9;const P=__PAR;P.M.fase='juego';Object.assign(P.J[20],{u:12,v:10});P.coge(P.J[20]);FUT.pulsa('cambia',true);window.__k=FUT.yo().i`, 300,
      `(__k!==5&&FUT.yo().i===__k)&&(FUT.entra(5),1)`],
    ['tirar a puerta y marcar', `const P=__PAR,p=FUT.yo();P.J[11].v=20;Object.assign(p,{u:36,v:0,h:0,cd:0,stun:0});P.M.fase='juego';P.coge(p);P.tiro(p,.5,-.6)`, 1500, `__PAR.M.g[0]===1&&__PAR.M.fase==='gol'`],
    ['tras el gol, el partido sigue', `window.__r0=__PAR.M.reloj`, 11000, `__PAR.M.reloj<__r0-1&&__PAR.J.every(p=>Number.isFinite(p.u+p.v+p.h))`],
    ['salir del campo', `IN.kb.Enter=true`, 700, `(IN.kb.Enter=false,WK.ph==='free'&&body.visible)`],
    ['el botón de jugar al fútbol se deja tocar', ``, 700, `(()=>{const b=document.getElementById('bFut'),r=b.getBoundingClientRect();return r.width>0&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()`],
    ['tenis: sacar y que bote en su cuadro', `TENIS.llega();document.querySelector('#tenis .jugar').click();TENIS.saca(0,.6,0)`, 1300,
      `WK.ph==='tenis'&&TENIS.M.falta===0&&(TENIS.M.botes===1||TENIS.M.de===1)`],
    ['los botones del tenis se dejan tocar', ``, 300, `[...document.querySelectorAll('#tenB button:not(.no),#bExit')].every(b=>{const r=b.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e&&b.contains(e)})`],
    ['salir del tenis', `IN.kb.Enter=true`, 900, `(IN.kb.Enter=false,WK.ph==='free'&&body.visible&&camera.near<1&&canWalk(R.x,R.z))`],
    ['vóley: entrar en el partido y sacar', `VOLEY.llega(1)`, 5000, `VOLEY.S.listo&&(VOLEY.entra(),WK.ph==='voley'&&VOLEY.S.yo===0)`],
    ['vóley: el partido se juega', `const V=VOLEY;window.__n=V.S.N;window.__v=setInterval(()=>{if(V.M.fase==='saque'&&V.M.saca===V.S.yo||V.M.a===V.S.yo)V.pulsa('corre')},120)`, 14000,
      `(clearInterval(__v),VOLEY.S.N>__n+4&&VOLEY.P.every(p=>Number.isFinite(p.u+p.v)))`],
    ['los botones del vóley se dejan tocar', ``, 300, `[...document.querySelectorAll('#volB button:not(.no),#bExit')].every(b=>{const r=b.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e&&b.contains(e)})`],
    ['salir del vóley', `IN.kb.Enter=true`, 900, `(IN.kb.Enter=false,WK.ph==='free'&&body.visible&&!VOLEY.S.on&&canWalk(R.x,R.z))`],
    ['minigolf: entrar por la taquilla y tirar', `MINIGOLF.llega();MINIGOLF.entra();MINIGOLF.empieza(3);MINIGOLF.tira(0,.62)`, 6500,
      `WK.ph==='golf'&&(MINIGOLF.S.P.h===1||MINIGOLF.S.P.b[0][2]===1&&MINIGOLF.S.P.b[0][0]>4)&&Number.isFinite(R.x+R.z+R.y)`],
    ['minigolf: estirar con el dedo y soltar', `MINIGOLF.sal();MINIGOLF.entra();MINIGOLF.empieza(3);{const c=document.getElementById('golT'),e=(n,y)=>c.dispatchEvent(new PointerEvent(n,{pointerId:9,clientX:200,clientY:y,bubbles:true}));
      e('pointerdown',150);e('pointermove',230);window.__p=MINIGOLF.S.tira&&MINIGOLF.S.tira.p;e('pointerup',230)}`, 700, `__p>.2&&MINIGOLF.S.P.b[0][2]===1`],
    ['minigolf: tirar con el botón', `MINIGOLF.sal();MINIGOLF.entra();MINIGOLF.empieza(3);{const b=document.querySelector('#golB .ti'),e=n=>b.dispatchEvent(new PointerEvent(n,{pointerId:8,bubbles:true}));setTimeout(()=>e('pointerdown'),300);
      setTimeout(()=>{window.__p=MINIGOLF.S.tira&&MINIGOLF.S.tira.p;e('pointerup')},1300)}`, 2000, `__p>.2&&MINIGOLF.S.P.b[0][2]===1`],
    ['los botones del minigolf se dejan tocar', ``, 300, `[...document.querySelectorAll('#golB button,#bExit')].every(b=>{const r=b.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e&&b.contains(e)})`],
    ['salir del minigolf', `IN.kb.Enter=true`, 900, `(IN.kb.Enter=false,WK.ph==='free'&&body.visible&&!MINIGOLF.S.on&&canWalk(R.x,R.z))`],
    ['cruzar la puerta del Alto Horno', `HORNO.llega();HORNO.entra()`, 9000, `HORNO.dentro()&&WK.ph==='horno'&&HORNO.S.f===0&&riderRoot.parent===HORNO.H().sc`],
    ['Alto Horno: el jugador, con sus manos y su cuerpo entero', `window.__ma=0;{const v=poseHuman;poseHuman=(h,j)=>{if(h===HUMAN)__ma=Number.isFinite(j.gF+j.gB)?1:-1;v(h,j)};setTimeout(()=>{poseHuman=v},400)}`, 600,
      `(()=>{let n=0;HUMAN.sc.traverse(o=>{if(o.name==='Human')n=o.geometry.index.count});return __ma===1&&n>20000})()`],
    ['Alto Horno: el último paso también da puntos', `{const S=HORNO.S,p=R.score;Object.assign(S,{f:7,e:1,mio:true,ac:true,t:99,hice:0});setTimeout(()=>{window.__ul=R.score-p;S.coladas=0},300)}`, 600, `__ul===100&&HORNO.S.f===0`],
    ['Alto Horno: la colada entera', `{const S=HORNO.S,b=IN.btn;window.__hf=[];const yo=setInterval(()=>{const P=HORNO.PASOS[S.f];S.ci=null;S.t+=.35;if(!__hf.includes(S.f))__hf.push(S.f);if(S.f===0&&__hf.length>7){clearInterval(yo);b.jump=false;return}if(P.p&&!S.e){R.x=2000+P.p[0];R.z=2400+P.p[1]}b.jump=!S.e&&(P.man?S.f!==3||S.temp<1030:!b.jump)},60)}`, 60000,`__hf.length===8&&HORNO.S.f===0&&HORNO.S.coladas===1`],
    ['Alto Horno: ocupar el puesto de un obrero y hacer su faena', `{const b=IN.btn;let f;window.__of=0;HORNOF.S.hechas=0;window.__hi=setInterval(()=>{HORNO.S.ci=null;
      f=f||HORNOG.FIG.find(q=>q.w.of==='pala');if(!f)return;if(!HORNOF.on&&!HORNOF.S.hechas){R.x=f.x+.9;R.z=f.z+.9;b.jump=!b.jump&&HORNO.S.hov&&!!HORNO.S.hov.of;}else{__of=__of||(HORNOF.on&&!!f.cede&&HORNOF.S.yo.ap.parent===body);b.jump=HORNOF.on}},80)}`, 17000,
      `(clearInterval(__hi),IN.btn.jump=false,__of&&HORNOF.S.hechas===1&&!HORNOF.on&&!HORNOG.FIG.some(f=>f.cede))`],
    ['volver del Alto Horno', `IN.btn.jump=false;clearInterval(__hi);IN.btn.exit=true`, 2600, `(IN.btn.exit=false,WK.ph==='free'&&riderRoot.parent===scene&&Math.hypot(R.x-HORNO.D0.x,R.z-HORNO.D0.z)<30&&canWalk(R.x,R.z))`],
    ['saltar la valla del paseo', `setPh('free');landAt(...PASEO.at(100,-6.75));R.h=WK.cy=Math.atan2(-.3467,-.938);setTimeout(()=>{IN.btn.exit=true;setTimeout(()=>{IN.btn.exit=false},120)},900)`, 3200,
      `WK.ph==='free'&&PASEO.de(R.x,R.z)[1]<-7.6&&canWalk(R.x,R.z)`],
    ['y volver trepando el muro', `R.h=WK.cy=R.h+Math.PI;setTimeout(()=>{IN.btn.exit=true;setTimeout(()=>{IN.btn.exit=false},120)},900)`, 3800,
      `WK.ph==='free'&&PASEO.de(R.x,R.z)[1]>-7.4&&canWalk(R.x,R.z)`],
    ['las tres chicas: elegir a cada una', `window.__ch=[];(async()=>{for(const n of ['vera','marina','noa']){setRider(n);
      for(let i=0;i<80&&RIDER_NAME!==n;i++)await new Promise(r=>setTimeout(r,250));__ch.push(RIDER_NAME)}setRider('kai');__ch.fin=1})()`, 9000,
      `__ch.fin&&__ch.join()==='vera,marina,noa'&&RIDER_NAME==='kai'`],
    ['remolques: enganchar la moto de agua al quad', `REM.llega();{const q=REM.TUG[REM.TUG.length-1],m=REM.moto.tr2;q.x=m.x;q.z=m.z+m.L+2.6;q.h=q.vh=Math.PI/2;[R.x,R.z]=[q.x+1.2,q.z];CAR=q;beginCar();setPh('drive');q.v=0;q.seat=1;q.p0=[R.x,R.z];REM.engancha(REM.moto.tr2)}`, 900,
      `!!REM.lleva(CAR)`],
    ['remolques: marcha atrás se va al lado contrario del volante', `{const x=REM.lleva(CAR);x.k=1;IN.kb.KeyS=IN.kb.KeyD=true;window.__g0=angDiff(CAR.h,x.h);window.__h0=CAR.h}`, 1800,
      `(IN.kb.KeyS=IN.kb.KeyD=false,(angDiff(CAR.h,REM.lleva(CAR).h)-__g0)*angDiff(__h0,CAR.h)<-.01)`],
    ['remolques: las cámaras', `CAR.v=0;REM.otraCam();REM.otraCam()`, 1500, `REM.C.m===2&&Math.hypot(camera.position.x-REM.lleva(CAR).x,camera.position.z-REM.lleva(CAR).z)<11&&(REM.otraCam(),REM.otraCam(),REM.C.m===0)`],
    ['remolques: echarla al mar', `{const s=nearestSpot(CAR.x,CAR.z,(x,z)=>groundC(x,z)===0&&groundH(x,z)<-.05,500,2),a=seaward(...s),x=REM.lleva(CAR);CAR.h=CAR.vh=a+Math.PI;
      CAR.x=s[0]-Math.cos(a);CAR.z=s[1]-Math.sin(a);CAR.v=0;x.eje=x.pt=null;x.x=s[0]+Math.cos(a)*3;x.z=s[1]+Math.sin(a)*3}setTimeout(()=>REM.agua(),500)`, 4600, `!REM.moto.onT&&!!REM.lleva(CAR)`],
    ['remolques: recogerla con el remolque vacío y soltarlo', `REM.agua();setTimeout(()=>{window.__rm=REM.moto.onT;REM.suelta(REM.moto.tr2)},3600)`, 4600, `__rm&&!REM.lleva(CAR)`],
    ['Náutico: las dos puertas abiertas y el muro cerrado', `window.__pu=(()=>{const L=(x0,z0,x1,z1)=>{for(let i=0;i<=40;i++)if(!canWalk(x0+(x1-x0)*i/40,z0+(z1-z0)*i/40))return false;return true};
      return [L(-441,-74,-430,-74),L(-441,-62,-430,-62),L(-600.3,-24,-600.3,-9)]})()`, 300, `__pu[0]&&!__pu[1]&&__pu[2]`],
    ['rampa del Náutico: la barca solo baja al agua desde la rampa', `RAMPA.llega();{const q=RAMPA.quad,x=RAMPA.c.tr2,h=RAMPA.h,pon=d=>{const p=RAMPA.en(d);Object.assign(x,{x:p[0],z:p[1],h,k:1,eje:null,pt:null});q.h=q.vh=h;q.x=p[0]+Math.cos(h)*(x.L+1.3);q.z=p[1]+Math.sin(h)*(x.L+1.3)};
      pon(-5);[R.x,R.z]=[q.x+1,q.z];CAR=q;beginCar();setPh('drive');q.v=0;q.seat=1;q.p0=[R.x,R.z];REM.engancha(x);setTimeout(()=>{window.__r0=REM.S.b;pon(6);CAR.v=0},900);setTimeout(()=>REM.agua(),1900)}`, 6000,
      `__r0===0&&!RAMPA.c.onT&&marAt(RAMPA.c.x,RAMPA.c.z)===1`],
    ['rampa del Náutico: el remolque topa al final y sale hacia delante', `IN.kb.KeyS=true;setTimeout(()=>{const x=REM.lleva(CAR),e=()=>(x.x-MAR.ra.o[0])*MAR.ra.n[0]+(x.z-MAR.ra.o[1])*MAR.ra.n[1];window.__d1=e();IN.kb.KeyS=false;IN.kb.KeyW=true;setTimeout(()=>{IN.kb.KeyW=false;CAR.v=0;window.__d2=e()},900)},4000)`, 5600,
      `__d1>7&&__d1<7.95&&__d2<__d1-.5&&__d2>2.5`],
    ['rampa del Náutico: y se recoge', `REM.agua();setTimeout(()=>{window.__rb=RAMPA.c.onT;REM.suelta(RAMPA.c.tr2)},4200)`, 5000, `__rb===true`],
    ['la valla del final del mapa no se atraviesa y las casas de Canet están', `setPh('free');landAt(-1690,622);WK.cy=R.h=Math.PI/2;IN.kb.KeyW=true`, 3500,
      `(IN.kb.KeyW=false,R.z<633&&!canWalk(-1690,634)&&canWalk(-1690,620)&&CASAS.B.length>TERR.B.length+4000)`],
    ['centro de Canet: se pasea por la gasolinera, las terrazas y la plaza', `landAt(-1137,461)`, 1500,
      `[[-1133,435],[-1205.6,440],[-1230,386],[-1196,367],[-1255,505]].every(p=>canWalk(...p))&&![[-1260,436],[-1152,420],[-1086.7,494.7]].some(p=>canWalk(...p))`],
    ['bar de la esquina del paseo: se entra desde el paseo y por la puerta de la calle', `landAt(-1338,103)`, 1200,
      `[[-0.4,3],[3.3,3.8],[12,.9],[21.2,0],[21.2,3],[21.2,-.8]].every(p=>canWalk(...ESQUINA.en(...p)))&&![[27,0],[27,8],[56,9]].some(p=>canWalk(...ESQUINA.en(...p)))`],
    ['por debajo del Pantalán en pádel, de lado a lado', `setPh('free');setMode('sup');sailAt(PIER.x+PIER.ax*1089-PIER.az*14,PIER.z+PIER.az*1089+PIER.ax*14);R.h=Math.atan2(-PIER.ax,PIER.az);R.v=3;IN.kb.KeyW=IN.kb.ShiftLeft=true`, 9500,
      `(IN.kb.KeyW=IN.kb.ShiftLeft=false,(R.z-PIER.z)*PIER.ax-(R.x-PIER.x)*PIER.az<-6)`],
    ['el remolque tirado: viene uno en quad, lo engancha y se lo lleva', `{const [a,b]=nearestSpot(-2300,30,(x,z)=>canWalk(x,z)&&groundC(x,z)===G_.SAND,200),x=REM.zod.tr2,p={x:a+16,z:b,h:2.6};landAt(a,b);REM.zod.onT=true;Object.assign(x,p,{tug:-1,va:null,n:x.n+1,tir:24});Object.assign(REM.zod,p,{n:(REM.zod.n||0)+1});window.__ar=0;const T=setInterval(()=>{if(x.tug>=0&&ARR.S.f===5){__ar=1;clearInterval(T)}},100)}`, 45000, `__ar===1`],
    ['todo lo que se conduce tiene quien lo devuelva', ``, 300, `CARS.every(c=>c.apa||c.pol||c.ctl||c.papel||c.sola!==undefined||RCG.L.some(q=>q.c===c))`],
    ['el velero, al devolver el timón lejos, vuelve navegando y sin saltos', `KET.salta();KET.S.anc=null;KET.on.seat&&KET.timon();KET.put(900,-620);KET.S.v=4;KET.S.anc=null;KET.on.seat||KET.timon();window.__kv=0;let a=KET.S,p=[a.x,a.z],t=GAME.t;window.__ki=setInterval(()=>{const d=GAME.t-t;if(d>.05){__kv=Math.max(__kv,Math.hypot(a.x-p[0],a.z-p[1])/d);p=[a.x,a.z];t=GAME.t}},100)`, 6000, `(clearInterval(__ki),__kv>1&&__kv<9&&KET.on.seat>0&&!KET.S.moor)`],
    ['la pareja de la torre 1 habla con el socorrista', `setPh('free');landAt(-876,-81)`, 5000, `!!PAREJA.F.v&&!!PAREJA.F.m&&PAREJA.Q.i>=0`],
    ['coches aparcados: uno de cada cinco se coge', `if(PL.on)pierQuit();setPh('free');{const p=URB.libres.find(p=>p.k<3&&!p.us&&p.x<-1300&&p.x>-1450),q=nearestSpot(p.x-Math.sin(p.h)*2,p.z+Math.cos(p.h)*2,canWalk,9);window.__pl=p;landAt(...q)}
      setTimeout(()=>{const c=APARCADOS.LUG.map(i=>CARS[i]).find(c=>c.pk===__pl);window.__co=c;if(c){CAR=c;beginCar()}},900)`, 5500, `__co&&CAR===__co&&WK.ph==='drive'&&__pl.us===1`],
    ['y al dejarlo lejos vuelve a su plaza', `IN.kb.KeyW=true;setTimeout(()=>{IN.kb.KeyW=false;CAR.v=0;setPh('free');landAt(-700,20);__co.sola=60},1500)`, 3500, `!__co.pk&&__pl.us===0&&__co.hid`],
    ['la gente de la playa se aparta del coche y no hay atropellos', `{const g=GENTE.filter(g=>!g.no&&!g.la&&canWalk(g.o.x+14,g.o.z)&&canWalk(g.o.x+7,g.o.z))[3],c=JEEP;window.__g=g;window.__gx=[g.o.x,g.o.z];window.__gm=0;landAt(g.o.x+14,g.o.z);
      Object.assign(c,{x:g.o.x+14,z:g.o.z+.1,h:Math.PI,vh:Math.PI,v:9,used:true,seat:1,off:false});CAR=c;setPh('drive');IN.kb.KeyW=true;
      window.__gi=setInterval(()=>{__gm=Math.max(__gm,Math.hypot(g.o.x-__gx[0],g.o.z-__gx[1]))},30)}`, 2600, `(clearInterval(__gi),IN.kb.KeyW=false,__gm>.8&&!(__g.ko>0)&&!(__g.kk>0))`],
    ['un golpe fuerte tira al de la moto, y la moto se queda', `{const c=CARS.find(c=>c.tra&&c.onT&&c.K.bike&&!c.K.pie),j=JEEP;window.__mo=c;const a=c.h;Object.assign(j,{x:c.x-Math.cos(a)*7,z:c.z-Math.sin(a)*7,h:a,vh:a,v:17,used:true,seat:1});CAR=j;R.x=j.x;R.z=j.z;setPh('drive');IN.kb.KeyW=true}`,
      2500, `(IN.kb.KeyW=false,!__mo.onT&&__mo.tum&&TR.ECH.some(f=>f.c===__mo&&f.est))`],
    ['y al de la bici, que deja la bici para quien la quiera', `setPh('free');JEEP.v=0;landAt(...URB.pc[Math.floor(URB.pc.length/2)]);window.__w=null;let ve=0;window.__bi=setInterval(()=>{
      if(__w){if(__w.no>0){clearInterval(__bi);IN.kb.KeyW=false;return}}else __w=PASEANTES.V.filter(w=>w.bici&&w.d<9e8).sort((a,b)=>a.d-b.d)[0];
      if(!__w)return;const f=__w.cu;if(!f){setPh('free');landAt(__w.x+4,__w.z+4);return}if(--ve>0)return;ve=12;const j=JEEP,a=f.a;
      Object.assign(j,{x:f.x-Math.cos(a)*5,z:f.z-Math.sin(a)*5,h:a,vh:a,v:15,used:true,seat:1});CAR=j;setPh('drive');IN.kb.KeyW=true},100)`, 11000,
      `(clearInterval(__bi),IN.kb.KeyW=false,JEEP.v=0,__w&&__w.no>0&&APARCADOS.LUG.some(i=>CARS[i].pk&&CARS[i].pk.k===3))`],
    ['y se monta en bici', `setPh('free');{const c=APARCADOS.LUG.map(i=>CARS[i]).find(c=>c.pk&&c.pk.k===3);window.__b=c;JEEP.x+=40;landAt(...nearestSpot(c.x+1,c.z+1,canWalk,9));CAR=c;beginCar();window.__bv=0;window.__bi=setInterval(()=>{__bv=Math.max(__bv,c.v)},50);setTimeout(()=>IN.kb.KeyW=true,3200)}`, 7500,
      `(IN.kb.KeyW=false,clearInterval(__bi),CAR===__b&&WK.ph==='drive'&&__bv>.5)`],
    ['nadando hasta la escalera del Pantalán: sale SUBIR y se trepa', `if(PL.on)pierQuit();setPh('free');{const p=pw(LADS[2].u+6,LADS[2].e+8);NAD.entra(p[0],p[1],0,'',0)}PL.wait=0;setTimeout(()=>{window.__es=!bLad.hidden;bLad.click()},900)`,
      17000, `__es&&PL.on&&PL.s==='top'&&R.y>7`],
    ['y de un salto, otra vez al agua y a nadar', `PL.a=VDIR;R.h=VDIR;[R.x,R.z]=pw(LADS[2].u,LADS[2].e+2.6);NADO.salta(VDIR,(x,z)=>surfaceH(x,z,GAME.t),{hondo:2});setPl('dive')`, 7000, `!PL.on&&WK.ph==='nado'`],
    // el Pantalán desde el mapa, los mortales, y que al caer te quedes libre
    ['en coche, si tocas el agua en el mapa vas al agua y el coche se queda', `if(PL.on)pierQuit();setPh('free');setMode('kite');{const j=JEEP;landAt(j.x+2,j.z);CAR=j;j.used=true;j.seat=1;setPh('drive')}setTimeout(()=>{window.__j=[JEEP.x,JEEP.z];travel(900,-420)},900)`, 1500,
      `R.state==='ride'&&foilE()&&Math.hypot(JEEP.x-__j[0],JEEP.z-__j[1])<.5`],
    ['en coche, si tocas el Pantalán te deja encima y el coche se queda', `{const j=JEEP;landAt(j.x+2,j.z);CAR=j;j.seat=1;setPh('drive')}setTimeout(()=>{window.__j=[JEEP.x,JEEP.z];BIG.m=2;travel(...pw(1000,2))},500)`, 1500,
      `PL.on&&PL.s==='top'&&R.y>7&&Math.hypot(JEEP.x-__j[0],JEEP.z-__j[1])<.5&&!EFOIL.mando.visible`],
    ['mortal atrás: da la vuelta entera y entra de pies', `[R.x,R.z]=pw(1000,8.8);R.h=WK.cy=VDIR;window.__mt=[];setTimeout(()=>document.querySelector('#mortales [data-k=atras]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})),700);
      window.__mi=setInterval(()=>{if(NADO.C.on&&NADO.C.f===1)__mt.push(NADO.C.th)},16)`, 6500, `Math.min(...__mt)<-5.9&&WK.ph==='nado'&&!NAD.S.clava&&!PL.on`],
    ['mortal adelante: vuelta y media y de cabeza', `pierSobre(...pw(1000,8.8));R.h=WK.cy=VDIR;__mt.length=0;setTimeout(()=>MORTAL.pide('adelante'),900)`, 6800, `(clearInterval(__mi),Math.max(...__mt)>8.3&&WK.ph==='nado'&&!NAD.S.clava)`],
    ['subiendo con tu electrofoil, andas de frente, y al saltar nadas libre y él te espera', `setSup('e_negra');setMode('sup');sailAt(...pw(1031,40));pierBegin(LADS[2]);[R.x,R.z]=[PL.mx,PL.mz];R.h=PL.h1;dropAfloat();[R.x,R.z]=pw(1031,11.1);R.y=7.7;setPl('top');R.yaw=0;setTimeout(()=>window.__yw=R.yaw,800);
      R.h=WK.cy=UDIR;[R.x,R.z]=pw(1010,8.8);R.h=WK.cy=VDIR;setTimeout(()=>MORTAL.pide('atras'),900)`, 8000, `WK.ph==='nado'&&!PL.on&&PL.wet&&!!WK.gear&&GEAR.sb==='e_negra'&&Math.abs(__yw-Math.PI/2)<.01`],
    ['y vuelve a él cuando quiere', `APN.vuelve()`, 24000, `R.state==='ride'&&GEAR.sb==='e_negra'&&foilE()`],
    ['los camiones del muelle dan la vuelta en un solo sentido', `if(PL.on)pierQuit();setPh('free');landAt(...MUELLE.mundo(-60,-24));window.__tk=null;window.__tu=[];{const q=MUELLE.TRU[1];Object.assign(q.T2[q.n],{r:q.ent,s:q.ent.L,v:0,box:null})}
      window.__ti=setInterval(()=>{const q=MUELLE.TRU[1];if(__tk)__tu.push(__tk.cn[0]);else if(MUELLE.listo(1)&&q.T2[q.n].cn){__tk=q.T2[q.n];MUELLE.vete(1,1010);__tu.t=GAME.t}},200)`, 52000, `(__tu.length>5&&(L=>L.every((u,i)=>!i||u<=L[i-1]+.2)&&L[0]-L.at(-1)>15)(__tu.slice(0,__tu.findIndex(u=>u<-266)>>>0))&&MUELLE.TRU.every(q=>!q.sU||q.ent.en(q.sU)[1]<-80&&q.sal.en(q.sG)[1]<-80)&&(clearInterval(__ti),true))`],
    ['en el faro del Pantalán hay un fusil de pesca para cada uno', `{const p=pw(PIER.h1+106.6,8.4);Object.assign(R,{x:p[0],z:p[1],y:7.4,state:'walk'});Object.assign(PL,{on:true,L:LADS[0],moto:false,libre:true,wet:false,way:[]});setPh('pier');setPl('top')}
      setTimeout(()=>{const b=document.getElementById('bArp');window.__ar=b.style.display==='block';b.click()},1200)`, 2000, `__ar&&VID.V.inv.includes(9)&&VID.V.mano===9&&VID.kind()===0&&(pierQuit(),setPh('free'),landAt(PLACES[0][1],PLACES[0][2]),true)`],
    ['por debajo del Pantalán, a lo largo, en moto de agua', `{const m=MOTOS[0];CAR=MOTO=m;m.onT=false;R.state='walk';m.v=0;[m.x,m.z]=pw(1118,0);m.h=m.vh=UDIR+Math.PI;m.seat=1;m.p0=[m.x,m.z];setPh('drive');VIC.wait=1e9;IN.kb.KeyW=true}`, 6000,
      `(IN.kb.KeyW=false,CAR.v=0,pl(CAR.x,CAR.z)[0]<1098&&Math.abs(pl(CAR.x,CAR.z)[1])<4&&camera.position.y<4.8&&(setPh('free'),true))`],
    ['y el velero no cabe por debajo, ni la moto atraviesa un pilar', ``, 100, `KET.hits(...pw(1000,0),0)&&PIER.pies.every(q=>solidAt(...pw(...q),'moto'))`],
    ['los de la moto roja chocan con el pilar y salen volando', `sailAt(...pw(1125,-9));TUBOS.S.vez=0;TUBOS.empieza();TUBOS.S.s=TUBOS.VAN.getLength()-20`, 2600,
      `TUBOS.S.f===2&&TUBOS.S.L.every(f=>f.inn.visible)&&Math.hypot(...pl(TUBOS.S.M.x,TUBOS.S.M.z).map((q,i)=>q-TUBOS.PILAR[i]))<9`],
    ['se ríen, vuelven a la moto y se van', ``, 19000, `TUBOS.S.f===6&&TUBOS.S.L.every(f=>f.mk===1)`],
    ['el Pantalán cubre 8 metros a la mitad y 16 en la punta', ``, 100, `Math.abs(APN.base(...pw(1195,0))+16)<.6&&Math.abs(APN.base(...pw(600,0))+8)<.6`],
    ['mar adentro el fondo baja por escalones: 40 metros donde la boya, y los sitios de buceo a 20', `window.__fd=[-300,-900,-1330,-1653,-2350].map(z=>APN.base(1310,z))`, 100,
      `__fd.every((y,i)=>!i||y<__fd[i-1]-3)&&Math.abs(__fd[3]+40)<3&&BUC.SIT.every(s=>Math.abs(APN.base(s.x,s.z)+20)<1)`],
    ['por cualquier sitio de mar adentro pasan delfines y rorcuales', `R.x=1310;camera.position.set(1310,3,-1500);window.__ce=[1e9,1e9];{const T0=Date.now,c=camera.position.clone();
      for(let i=0;i<400;i++){Date.now=()=>1e12+i*1500;camera.position.copy(c);CETA.tick(0);CETA.mar.forEach((q,k)=>{if(q)__ce[k]=Math.min(__ce[k],Math.hypot(q[0]-1310,q[1]+1500))})}Date.now=T0}`, 100, `__ce[0]<90&&__ce[1]<90`],
    ['bucear junto a los pilares del Pantalán', `{const q=APN.PILAR.find(q=>APN.base(q[0],q[1])<-7);NAD.entra(q[0]+6,q[1]+3,0)}setTimeout(()=>APN.entra(),4500)`, 6500,
      `WK.ph==='apnea'&&APN.bajo()&&AG.act().pil.length>0`],
    ['el círculo derecho: hacia abajo baja y hacia arriba sube', `window.__ci=(t,y)=>{const e=document.getElementById('apVer'),b=e.getBoundingClientRect();
      e.dispatchEvent(new PointerEvent(t,{pointerId:77,bubbles:true,clientX:b.left+b.width/2,clientY:b.top+b.height/2+y}))};__ci('pointerdown',55);window.__a=[APN.on.dn>.8&&!APN.on.up,APN.on.y];
      setTimeout(()=>{__a.push(APN.on.y);__ci('pointermove',-55);__a.push(APN.on.up>.8&&!APN.on.dn);__ci('pointerup',0)},1500)`, 2200, `__a[0]&&__a[2]<__a[1]-.5&&__a[3]&&!APN.on.up&&!APN.on.dn`],
    ['bajar a pulmón: gasta aire', `APN.on.dn=true`, 3000, `APN.on.y<-2&&APN.on.air<89.9&&APN.on.sub`],
    ['a toques en el centro del círculo va deprisa, y al subir mira hacia arriba', `APN.on.dn=0;APN.on.cp=0;APN.on.y=-4;APN.on.vx=APN.on.vz=0;window.__tp=[];{let i=0;const f=()=>{__ci('pointerdown',0);__ci('pointerup',0);__tp.push(APN.on.k);if(++i<8)setTimeout(f,250);else{__cp=APN.on.cp;__ci('pointerdown',-50);setTimeout(()=>{__tp.push(APN.on.cp-__cp);__ci('pointerup',0)},700)}};window.__cp=0;f()}`, 3600,
      `__tp[7]>2&&__tp[8]>.2`],
    ['el fusil de pesca no hace nada si no lo llevas en la mano', `VID.V.mano=0;VID.caja()`, 200, `!FUSIL.dispara()&&document.getElementById('fusM').hidden`],
    ['con el fusil: un disparo al aire falla y el arpón vuelve', `VID.V.inv.includes(9)||VID.V.inv.push(9);VID.V.mano=9;VID.caja();APN.on.dn=false;APN.on.air=60;APN.on.y=-5;FUSIL.S.n=0;
      setTimeout(()=>{APN.on.cp=.6;APN.on.air=60},400);setTimeout(()=>{const t=Date.now()/1000%86400;FUSIL.bancos((A,q)=>{q.no=t+2});window.__di=FUSIL.dispara()},1200)`, 5500, `__di&&FUSIL.S.f===0&&FUSIL.S.n===0&&!document.getElementById('fusM').hidden`],
    ['las cuatro cámaras del fusil', `APN.on.air=60;APN.on.cp=0;window.__cs=[];{const b=document.getElementById('fusC');let i=0;const f=()=>{__cs.push(camera.position.clone());if(++i<5){b.click();setTimeout(f,1100)}};setTimeout(f,300)}`, 5400,
      `__cs.length===5&&__cs.slice(1).every((p,i)=>p.distanceTo(__cs[i])>.8)&&__cs[4].distanceTo(__cs[0])<1.5`],
    ['quieto en el fondo, los peces van más despacio', `APN.on.air=60;APN.on.up=0;APN.on.y=AG.suelo(APN.on.x,APN.on.z)+.6;APN.on.vx=APN.on.vy=APN.on.vz=0`, 4000, `FUSIL.S.cal<.4&&APN.on.sub`],
    ['el círculo de subir, escondido con el dedo puesto, no rompe nada', `{const e=document.querySelector('.prof'),h=e.hidden,b=e.getBoundingClientRect(),
      p=(n,x,y)=>e.dispatchEvent(new PointerEvent(n,{pointerId:77,clientX:x,clientY:y,bubbles:true}));e.hidden=false;p('pointerdown',300,200);p('pointermove',330,150);
      e.hidden=true;p('pointermove',340,140);p('pointerup',340,140);e.hidden=h}`, 700,
      `[R.x,R.z,R.h,WK.cy,IN.R.x,IN.R.y,camera.position.x].every(Number.isFinite)&&IN.R.x===0&&!GUARDIA.info.rotos`],
    ['apuntando bien se pesca', `{const f=()=>{let m=null,d=9e9;const o=APN.on;o.air=60;FUSIL.bancos((A,q,L)=>{if(q.y0>-1.2)return;const e=Math.hypot(L.X+q.x-o.x,q.y0-o.y,L.Z+q.z-o.z);if(e<d){d=e;m=[A,q,L]}});if(!m)return;const [A,q,L]=m,x=L.X+q.x,z=L.Z+q.z;
      if(d>6){const k=Math.min(.5,(d-4)/d);o.x+=(x-o.x)*k;o.y+=(q.y0-o.y)*k;o.z+=(z-o.z)*k}const p=camera.position;o.cy=Math.atan2(x-p.x,z-p.z);o.cp=Math.atan2(q.y0-p.y,Math.hypot(x-p.x,z-p.z));if(!FUSIL.S.f&&FUSIL.S.ve)FUSIL.dispara()};
      window.__lu=window.__f5=0;APN.on.up=0;window.__en=0;window.__ei=setInterval(()=>{if(FUSIL.S.f===6&&camera.position.y>0&&FUSIL.S.pez&&FUSIL.S.pez.parent===scene)__en++},100);window.__fi=setInterval(()=>{if(FUSIL.S.f===4)__lu++;if(FUSIL.S.f===5){__f5=1;clearInterval(__fi)}if(FUSIL.S.f<4&&!FUSIL.S.pez)f()},60)}`, 15000,
      `__f5&&__lu>20&&FUSIL.S.n>0&&FUSIL.S.kg>0`],
    ['con el pez sube solo y lo enseña a la cámara', ``, 12000,
      `(__en>25&&!FUSIL.S.pez&&WK.ph==='nado'&&(clearInterval(__ei),true))`],
    ['un número roto en tu sitio se cura solo', `window.__rx=R.x;R.x=NaN;APN.on.x=NaN;WK.cy=NaN;CAM.pos.x=NaN`, 700,
      `[R.x,WK.cy,CAM.pos.x,camera.position.x].every(Number.isFinite)&&GUARDIA.info.rotos>0`],
    ['y se vuelve a bajar', `APN.on.air=60;APN.entra();setTimeout(()=>{APN.on.dn=1},600)`, 3500, `WK.ph==='apnea'&&APN.on.sub`],
    ['sin aire se sube solo y se sale a nadar', `VID.V.mano=0;VID.caja();APN.on.dn=false;APN.on.air=.5;0`, 8000, `WK.ph==='nado'&&body.visible&&KET.g.parent===scene`],
    ['desde el mapa, el velero te deja a bordo', `KET.salta()`, 1500, `WK.ph==='ketch'&&KET.on.v&&KET.on.seat>0`],
    ['el ancla cae y la cámara baja con ella', `KET.put(...nearestSpot(900,-420,seaOK,1500));KET.timon();KET.S.v=0;ANCLA.pulsa()`, 3800, `KET.S.anc.f===1&&ANCLA.bajo()&&ANCLA.hierro.position.y<-1`],
    ['con el ancla echada no se acelera', `IN.kb.KeyW=true`, 6000, `(IN.kb.KeyW=false,KET.S.v===0&&KET.on.vT===0&&!ANCLA.cam.v&&KET.g.parent===scene)`],
    ['subir el ancla y salir navegando', `ANCLA.pulsa();setTimeout(()=>{IN.kb.KeyW=true},7500)`, 9500, `(IN.kb.KeyW=false,!KET.S.anc&&KET.on.vT>0)`],
    ['del velero, al agua', `document.querySelector('#ketBar [data-a=off]').click()`, 3500, `WK.ph==='nado'&&!KET.on.v&&(landAt(KET.DOCK[0],KET.DOCK[1]),true)`],
    ['subir al coche eléctrico, con su batería', `setPh('free');ELEC.llegada();CAR=ELEC.c;[R.x,R.z]=carPt(CAR.K.door[0],-1.6);beginCar()`, 4500, `WK.ph==='drive'&&ELEC.c.bat<30&&ELEC.c.bat>20`],
    ['y se sale del parking a la calle', `Object.assign(ELEC.c,{x:-1289,z:170,h:Math.PI/2,vh:Math.PI/2,v:0,bat:20});IN.kb.KeyW=true`, 4000, `(IN.kb.KeyW=false,ELEC.c.z>184)`],
    ['se queda sin batería y te bajas solo', `Object.assign(ELEC.c,{x:-1321,z:150,bat:.5})`, 5000, `ELEC.c.gast&&WK.ph==='free'`],
    ['vienen a por él y vuelve a su sitio', ``, 36000, `!ELEC.c.gast&&Math.hypot(ELEC.c.x-ELEC.casa.x,ELEC.c.z-ELEC.casa.z)<.1`],
    ['varadero: al llegar desde el mapa sale el botón', `VARADERO.ve()`, 1200, `document.getElementById('bVar').style.display==='block'`],
    ['varadero: subirse a la grúa y que venga una lancha', `VARADERO.ve();VARADERO.entra()`, 2600, `WK.ph==='varadero'&&VARADERO.S.sl>0`],
    ['varadero: sacar la lancha del agua', `{const S=VARADERO.S;S.slT=99;Object.assign(S,{x:-6.3,z:0,h:Math.PI,y:VARMOD.GAN-VARMOD.H});VARADERO.accion();S.y=4}`, 700, `VARADERO.S.box>=0&&VARADERO.S.sl===0`],
    ['varadero: con el mando hacia atrás sale del foso con el barco, sin pillarse', `IN.kb.KeyS=true`, 6500,
      `(IN.kb.KeyS=false,VARADERO.S.x>4.5&&Math.abs(VARADERO.S.z)<.1)`],
    ['varadero: no se cae por el borde', `IN.kb.KeyW=true`, 6500, `(IN.kb.KeyW=false,VARADERO.S.x>-9.5&&!VARADERO.choca(VARADERO.S.x,VARADERO.S.z,VARADERO.S.h))`],
    ['varadero: al bajarse sigue el operario', `VARADERO.sal();window.__b=VARADERO.S.box;for(let i=0;i<9000&&VARADERO.S.ia;i++)VARADERO.tick(.05,GAME.t)`, 900,
      `WK.ph==='free'&&canWalk(R.x,R.z)&&!VARADERO.S.ia&&VARADERO.S.box<0&&VARADERO.S.P.filter(b=>b>=0).length===3&&Math.abs(VARADERO.S.x-5.2)<.2`],
    ['las furgonetas de surf: están las seis, su gente prepara las tablas callada y no se atraviesan',
      `window.__sf=new Set(scene.children.filter(o=>o.isSprite));const p=PLACES.find(p=>p[0]==='Furgonetas de surf');landAt(...p.slice(1))`, 9000,
      `FURGOS.S.n===FURGOS.PASOS.length&&FURGOS.GENTE.every(p=>p.f&&p.f.inn.visible&&!p.f.label)&&!!ROTONDAS.S.f&&!ROTONDAS.S.f.label&&WK.ph==='free'&&canWalk(R.x,R.z)
        &&APARCA.SURF.mas.length===5&&[APARCA.SURF.furgo,...APARCA.SURF.mas].every(o=>!canWalk(o.x,o.z))&&FURGOS.GENTE.every(p=>!canWalk(p.x,p.z))`, 'FURGOS.S.n'],
    // el botón SALTAR (pasa.js): se salta lo que el muñeco hace solo, y acaba donde acabaría
    ['saltar la animación: al salir del agua, y sin arnés a pie', `window.__a=null;setMode('kite');sailAt(...nearestSpot(300,-60,seaOK,3000));toBeach(300);{const z=setInterval(()=>{if(WK.ph!=='up'||WK.t<.5)return;clearInterval(z);
      window.__a=[HUMAN.arnes.g.visible,PASA.va()];document.getElementById('bPasa').dispatchEvent(new PointerEvent('pointerdown'));document.getElementById('bPasa').click()},30)}`, 9000,
      `!!__a&&__a[0]&&__a[1]&&WK.ph==='free'&&!!WK.gear&&!HUMAN.arnes.g.visible&&!PASA.va()&&canWalk(R.x,R.z)`],
    ['saltar la animación: subirse a la moto de agua', `landAt(MOTOS[0].x,MOTOS[0].z+4);CAR=MOTOS[0];beginCar();setTimeout(()=>PASA.ya(),500)`, 1100, `WK.ph==='drive'&&CAR===MOTOS[0]&&!MOTOS[0].onT&&groundH(CAR.x,CAR.z)<-.5`, 'WK.ph'],
    ['saltar la animación: colocarse en la cucaña', `{const p=CUCANA.en(-4);landAt(...p);R.y=CUCANA.alto(-1)}setTimeout(()=>{const p=CUCANA.en(-4);[R.x,R.z]=p;R.y=Math.max(R.y,1.6);window.__c=[CUCANA.pulsa(),PASA.va()];PASA.ya();__c.push(CUCANA.S.f,PASA.va())},900)`, 1300,
      `__c.join()==='true,true,4,false'`, 'JSON.stringify(window.__c)'],
    ['saltar la animación: ponerse el equipo de buceo', `landAt(PLACES[0][1],PLACES[0][2]);BUC.monta(BUC.B[0]);setTimeout(()=>{BUC.equipa();window.__c=[PASA.va()];PASA.ya();__c.push(BUC.on.eq,BUC.on.eqT);BUC.leave();WK.ph='free'},900)`, 1300,
      `__c.join()==='true,3,0'`, 'JSON.stringify(window.__c)'],
    ['el skate está entre las plantas y se coge', `landAt(...PASEO.at(66.9,-1.5));setTimeout(()=>document.getElementById('bSka').click(),900)`, 1600, `WK.ph==='skate'&&SKATE.S.on`],
    ['los botones del skate se dejan tocar', ``, 300, `[...document.querySelectorAll('#skaC,#bExit')].every(b=>{const r=b.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e&&b.contains(e)})`],
    // con el dedo: apretar y soltar en un trozo da solo el ollie; ya en el aire, tocar el trozo hace su truco, y no se cae
    ['el círculo del skate hace los ocho trucos y el ollie', `{const b=document.getElementById('skaC'),r=b.getBoundingClientRect(),q=PASEO.at(140,1),a=PASEO.at(150,1);window.__n=[];
      const ev=(t,i)=>b.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:7,clientX:r.x+r.width/2*(1+(i<0?0:.7*Math.sin(i*Math.PI/4))),clientY:r.y+r.height/2*(1-(i<0?0:.7*Math.cos(i*Math.PI/4)))}));
      let i=-1;const f=()=>{if(i>7){window.__fin=1;return}const k=SKATE.S.k=SKF.nuevo({x:q[0],z:q[1],y:groundH(...q),h:Math.atan2(a[1]-q[1],a[0]-q[0]),v:4});ev('pointerdown',i);
        setTimeout(()=>{ev('pointerup',i);const z=setInterval(()=>{if(!k.air||k.ta<.12)return;clearInterval(z);const s=k.com.length||k.fl||k.sh||k.gi;ev('pointerdown',i);ev('pointerup',i);
          setTimeout(()=>{__n.push((s?'ANTES ':'')+k.com.join('+')+(k.cae?'!CAE':''));i++;f()},950)},15)},200)};f()}`, 13500,
      `window.__fin===1&&['','KICKFLIP','HEELFLIP','180','MANUAL','SHOVE-IT','NOSE MANUAL','180','360 FLIP'].every((n,i)=>__n[i].includes(n)&&!/CAE|ANTES/.test(__n[i]))`, 'JSON.stringify(__n)'],
    ['kickflip por las escaleras', `window.__sk=(u,v,vv)=>{const q=PASEO.at(u,v),a=PASEO.at(0,v);SKATE.S.k=SKF.nuevo({x:q[0],z:q[1],y:groundH(...q),h:Math.atan2(a[1]-q[1],a[0]-q[0]),v:vv})};window.__r=R.score;__sk(44,-2,5);setTimeout(()=>{SKATE.pulsa('salta',true);SKATE.pulsa('salta',false)},250);setTimeout(()=>SKATE.pulsa(0,true),560)`, 2600, `R.score>__r+140&&!SKATE.S.k.cae`],
    ['deslizar por el pasamanos', `window.__g=0;__sk(45,.6,5.5);setTimeout(()=>{SKATE.pulsa('salta',true);setTimeout(()=>SKATE.pulsa('salta',false),60)},280);window.__v=setInterval(()=>{if(SKATE.S.k.rail)__g++},30)`, 2400, `(clearInterval(__v),__g>3)`],
    ...[['CROOKED', 1], ['NOSESLIDE', 7], ['SMITH', 5]].map(([n, i]) => [`deslizar en ${n}`, `window.__g=0;__sk(45,.6,5.5);setTimeout(()=>{SKATE.pulsa('salta',true);SKATE.pulsa('salta',false)},200);setTimeout(()=>SKATE.pulsa(${i},true),430);
      window.__v=setInterval(()=>{const r=SKATE.S.k.rail;if(r&&r.k==='${n}')__g++},30)`, 2400, `(clearInterval(__v),__g>3)`]),
    ['el skate sube al banco en zigzag', `{const p=PASEO.at(352.6,-6.2),q=PASEO.at(356.2,-3.7),k=Object.assign(SKATE.S.k,SKF.nuevo({x:p[0],z:p[1],y:groundH(...p),h:Math.atan2(q[1]-p[1],q[0]-p[0]),v:3.2}));window.__gri=0;const z=setInterval(()=>{if(!k.air&&!k.rail&&!window.__gri&&SKF.apunta(k)){window.__gri=1;SKATE.pulsa('salta',true);SKATE.pulsa('salta',false)}if(k.rail){window.__gri=2;clearInterval(z)}},15);setTimeout(()=>clearInterval(z),2400)}`, 2500, `window.__gri===2`],
    ['dejar el skate', `IN.kb.Enter=true`, 900, `(IN.kb.Enter=false,WK.ph==='free'&&body.visible&&!SKATE.S.on&&canWalk(R.x,R.z))`],
    ['gente, perros y bicis por los paseos', `landAt(...PASEO.at(112,0))`, 9000, `PASEANTES.V.length>40&&PASEANTES.CU.some(f=>f.w)&&PASEANTES.V.every(w=>Number.isFinite(w.x+w.z))&&PASEANTES.CU.every(f=>Number.isFinite(f.x+f.z+f.a))`],
    ['la playa de perros', `const p=PLACES.find(p=>p[0]==='Playa de perros');landAt(p[1],p[2])`, 9000, `PERROS.S.hecho&&PERROS.S.D.every(d=>Number.isFinite(d.x+d.z+d.a)&&d.o.visible)`],
    ['la chica llama a los perros, se sientan y hacen piruetas', `landAt(...PERROS.sitio(-31,PERROS.hasta(-31,0)-11));window.__pe=new Set();window.__tr=0;window.__se=0;
      window.__pi=setInterval(()=>{MANADA.M.s=Math.min(MANADA.M.s,0);MANADA.M.q=60;__pe.add(MANADA.M.e);__tr=Math.max(__tr,MANADA.M.D.filter(d=>d.tr).length);__se=Math.max(__se,MANADA.M.D.filter(d=>d.sent>.8).length)},100)`, 38000,
      `(clearInterval(__pi),['llama','sienta','trucos','premio'].every(e=>__pe.has(e))&&__tr>1&&__se>=MANADA.M.D.length-1)`],
    ['tenis en la pista del complejo', `TENIS.llega(3);document.querySelector('#tenis .jugar').click();TENIS.saca(0,.6,0)`, 1300, `WK.ph==='tenis'&&TENIS.M.falta===0&&(TENIS.M.botes===1||TENIS.M.de===1)&&(TENIS.sal(),1)`],
    ['básquet: tirar y que entre', `BASQUET.llega();document.querySelector('#basquet .jugar').click()`, 2200, `(BASQUET.pulsa('corre',true),WK.ph==='basquet')`],
    ['básquet: la pelota sale hacia el aro', `setTimeout(()=>BASQUET.pulsa('corre',false),600)`, 900, `BASQUET.M.fase!=='bola'||BASQUET.B.y>1`],
    ['los botones del básquet se dejan tocar', ``, 300, `[...document.querySelectorAll('#basB button:not(.no),#bExit')].every(b=>{const r=b.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e&&b.contains(e)})`],
    ['salir del básquet', `IN.kb.Enter=true`, 900, `(IN.kb.Enter=false,WK.ph==='free'&&body.visible&&canWalk(R.x,R.z))`],
    ['tirarse de cabeza a la piscina', `COMPLEJO.llega();setTimeout(()=>document.getElementById('bPis').click(),700)`, 4500, `WK.ph==='nado'&&COMPLEJO.piscina(R.x,R.z)&&!NAD.S.clava`],
    ['nadar hasta el borde de la piscina', `IN.kb.KeyW=true`, 6000, `(IN.kb.KeyW=false,WK.ph==='nado'&&NAD.S.lab==='SALIR DEL AGUA')`],
    ['salir de la piscina', `IN.kb.Enter=true`, 1800, `(IN.kb.Enter=false,WK.ph==='free'&&body.visible&&!COMPLEJO.piscina(R.x,R.z)&&canWalk(R.x,R.z))`],
    ['sentarse en el bar y que venga la camarera', `const p=nearestSpot(...TERRAZA.W(5.9,8.2),canWalk,20);landAt(...p);MAREO.t=0;SENTAR.sienta(TERRAZA.asientos.findIndex(a=>a.i===2&&a.k===3))`, 22000,
      `WK.ph==='mesa'&&TERRAZA.K.st==='nota'&&!document.getElementById('barPide').hidden`],
    ['pedir una cerveza y que la traiga con olivas', `document.querySelector('#barPide [data-k=cerveza]').click()`, 24000, `SENTAR.S.k==='cerveza'&&SENTAR.S.q===3`],
    ['un trago marea un minuto y se pasa', `SENTAR.trago();setTimeout(()=>{window.__m=MAREO.t;MAREO.t=.5},3600)`, 6000, `(__m>55&&MAREO.t===0&&SENTAR.S.q===2)`],
    ['levantarse del bar', `IN.btn.exit=true`, 700, `(IN.btn.exit=false,WK.ph==='free'&&canWalk(R.x,R.z))`],
    ['las terrazas de la avenida se pintan y cierran el paso', `landAt(...nearestSpot(815,300,footOK,60))`, 900, `URB.near.some(([m,x,z])=>m.visible&&Math.hypot(x-818,z-322)<25)&&OBST.some(o=>Math.hypot(o[0]-818,o[1]-319)<9)`],
  ];
  // cada mitad empieza desde cero, así que la primera de la segunda no puede contar con lo que haya hecho otra antes
  const corte = P.findIndex(p => p[0] === 'la playa de perros');
  const pasos = hay('--pasos') && process.argv[process.argv.indexOf('--pasos') + 1].toLowerCase().split(',');   // solo los pasos que lleven esas palabras
  for (const [n, haz, ms, bien] of pasos ? P.filter(p => pasos.some(q => p[0].toLowerCase().includes(q))) : mitad === 1 ? P.slice(0, corte) : mitad === 2 ? P.slice(corte) : P) {
    const antes = errores.length; let ok = false, nota = '';
    try { await js(haz); await juega(ms); ok = await js(`return !!(${bien})`);
      if (!ok) ok = await hasta(`(${bien})`, 6000);   // con dos pestañas a la vez, montar los modelos tarda más
      if (!ok) nota = 'no ha pasado lo esperado: ' + await js(`return [R.state,WK.ph,R.v&&R.v.toFixed(1),'en',R.x.toFixed(1),R.z.toFixed(1),'horno',HORNO.S.on,HORNO.S.f,HORNOF.S.t.toFixed(1),HORNOF.S.hechas,'fps',(1/(FLU.info.dt||1)).toFixed(0)].join(' ')`); } catch (e) { nota = e.message.split('\n')[0]; }
    if (errores.length > antes) { ok = false; nota += ' ' + [...new Set(errores.slice(antes))].join(' · '); }
    di(ok, n, nota);
  }
  if (pasos) return;
  di(await js('return MAQ.est.n===1&&FLU.info.bloques>0&&!!NIT.info'), 'gráficos y fluidez encendidos' + (mitad ? ` (mitad ${mitad})` : ''));
  if (mitad === 1) return;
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
    window.__ma=()=>peerData('kamigo',JSON.parse(JSON.stringify(__am)));__ma();window.__mi=setInterval(__ma,400)`);
  await js(`document.getElementById('hAmigos').click()`); await espera(500);
  di(await hasta(`document.querySelector('#amigos [data-i="kamigo"]')`, 3000), 'ver quién está conectado');
  await js(`document.querySelector('#amigos [data-i="kamigo"]').click();__am.st.eq=[EQUIPO.mio.e,Date.now()]`);
  di(await js(`return EQUIPO.net().iv.some(a=>a[1]==='kamigo'&&a[2]==='e')`), 'invitar al equipo');
  di(await hasta('EQUIPO.otros().length===1', 4000), 'el amigo entra en el equipo');
  await js(`document.querySelector('#amigos .cx').click();__am.st.iv=[[1,EQUIPO.mio.e,'a','buceo',0,0]]`);
  const llega = await hasta(`document.querySelector('#aviso .ya')`, 9000); if (llega) await js(`document.querySelector('#aviso .ya').click()`);
  di(llega && await hasta('BUC.on.v', 5000), 'aceptar una invitación a bucear');
  await js(`clearInterval(__mi);EQUIPO.sal();BUC.leave();NET.connected=__mc;peerGone('kamigo')`);
  await mandos();
  await buggys();
  await motos();
  await padel();
  await pico();
  await vuelve();
  await puerto();
  await muelle();
  if (errores.length > antes) di(false, 'menús y equipos sin errores', [...new Set(errores.slice(antes))].join(' · '));
}

// con el pádel también se cogen olas: remar hacia la playa hasta que empuja, ir por la pared y girar cerrado clavando el remo
async function padel() {
  await js(`setPh('free');APRENDER.hechos.sup=2;setSup('menta');setMode('sup');toWaves(true);IN.L.y=1`);   // la de surf deja puesta su tabla
  di(await hasta(`R.sw&&R.sw.pad`, 25000), 'el pádel coge una ola');
  await js(`window.__pm=0;window.__po=setInterval(()=>{const q=R.sw;if(!q)return;IN.L.x=.9*q.D;IN.L.y=-.2;if(q.pala)__pm=Math.max(__pm,Math.abs(q.om))},16)`);
  di(await hasta(`R.sw&&R.sw.t>2.5&&R.sw.V>3`, 9000), 'y sigue en ella');
  await js(`clearInterval(__po);IN.btn.jump=true;window.__po=setInterval(()=>{const q=R.sw;if(!q)return;IN.L.x=.2*q.D;IN.L.y=Math.sin(GAME.t*3);if(q.pala)__pm=Math.max(__pm,Math.abs(q.om))},16)`);
  di(await hasta(`__pm>1`, 6000), 'clavando el remo gira cerrado', String(await js(`return __pm`)));
  await js(`clearInterval(__po);IN.btn.jump=false;IN.L.x=IN.L.y=0`);
}
// desde el puesto de surf: se coge el pádel de al lado, «Al agua» deja donde rompen las olas y, sin tocar nada, la tabla coge una
async function pico() {
  for (const [n, id] of [['pádel', 'menta'], ['surf', 's_rayo']]) {
    await js(`IN.L.x=IN.L.y=0;if(R.sw)surfEnd();R.wipe=0;beginShore();updateBase();const i=BASE.items.find(i=>i.post===BASE4&&i.id==='${id}');R.x=i.x+1;R.z=i.z+1;updateWaves();takeItem(i)`);
    await espera(500); await js('SALIDA.directo()');
    di(await hasta(`R.state==='ride'&&WAVES.far<30`, 2000), `${n}: al agua, donde rompen las olas`);
    di(await hasta('R.sw', 40000), `${n}: esperando sin tocar nada, coge una ola`);
    di(await hasta('R.sw&&R.sw.t>4', 9000), `${n}: y sigue en ella`);
  }
  await js('if(R.sw)surfEnd();R.wipe=0');
}
// salir de Chrome y volver: el móvil apaga la gráfica y al volver hay que repetir lo que se dibuja una sola vez, sin perder calidad
async function vuelve() {
  await js(`landAt(PLACES[0][1],PLACES[0][2])`); await espera(4000);   // que acabe de cargar el sitio y de llegar la cámara
  // la media de color de cada cuarto de la pantalla
  const media = () => js(`renderer.render(scene,camera);const g=renderer.getContext(),W=g.drawingBufferWidth,H=g.drawingBufferHeight,b=new Uint8Array(W*H*4);
    g.readPixels(0,0,W,H,g.RGBA,g.UNSIGNED_BYTE,b);const m=Array(12).fill(0);let n=0;
    for(let y=0;y<H;y+=6)for(let x=0;x<W;x+=6){const k=(y<H/2?0:6)+(x<W/2?0:3),i=(y*W+x)*4;for(let c=0;c<3;c++)m[k+c]+=b[i+c];n++}return JSON.stringify(m.map(v=>Math.round(v*4/n)))`).then(JSON.parse);
  const a = await media(), pr = await js('return QUAL.pr');
  await js(`const v=h=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>h});document.dispatchEvent(new Event('visibilitychange'))};window.__ve=v;
    localStorage.removeItem('kite-flojo');window.__lc=renderer.getContext().getExtension('WEBGL_lose_context');v(true);__lc.loseContext()`);
  await espera(1200); await js(`__lc.restoreContext()`); await espera(300); await js(`__ve(false)`);
  di(await hasta(`!renderer.getContext().isContextLost()`, 6000), 'al volver a Chrome, el dibujo vuelve'); await espera(3000);
  const b = await media(), dif = Math.max(...a.map((v, i) => Math.abs(v - b[i])));
  di(dif < 26, 'y se ve igual que antes de salir', `diferencia ${dif}: ${a} → ${b}`);
  di(await js(`delete document.hidden;return QUAL.pr>=${pr}&&!localStorage.getItem('kite-flojo')`), 'sin bajar la calidad');
}
// las motos de motocross: subirse, saltar solo con el gas y con impulso, un mortal que se clava, caerse por pasarse de vuelta, «Otra vez» y levantarla
async function motos() {
  await js(`landAt(...PLACES.find(p=>/motocross/.test(p[0])).slice(1))`);
  di(await hasta(`WK.ph==='free'&&MOTOX.L.some(c=>Math.hypot(c.x-R.x,c.z-R.z)<6)`, 3000), 'el sitio del mapa deja al lado de las motos');
  await js(`CAR=MOTOX.L[0];beginCar()`); di(await hasta(`WK.ph==='drive'&&CAR.K.cross`, 12000), 'subirse a la moto de motocross');
  // la lleva recta a la rampa grande; con impulso, se encoge antes y suelta en el borde. En el aire echa el peso atrás los segundos que se le digan
  const salta = (imp, peso) => js(`return JSON.stringify(await new Promise(fin=>{
    const c=CAR,j=TRAZO.SALTOS[3],[x,z,h]=TRAZO.punto(j.s-27);Object.assign(c,{x,z,h,vh:h,v:14,st:0,off:false});MOTOX.quita(c);
    const u0=MOTOX.ultimo,t0=GAME.t;let ta=0;IN.btn.gas=true;
    const p=()=>{const aire=MOTOX.volando(c),q=TRAZO.donde(c.x,c.z);
      if(!aire&&q){const o=TRAZO.punto(q[0]+7);ta=IN.L.y=0;IN.L.x=clamp(angDiff(c.h,Math.atan2(o[1]-c.z,o[0]-c.x))*2.2,-1,1);const l=MOTOX.labio(c);IN.btn.caba=${imp}&&l!==null&&l<.7&&l>.07;}
      else{ta=ta||GAME.t;IN.btn.caba=false;IN.L.x=0;IN.L.y=GAME.t-ta<${peso}?-1:0;}
      if(MOTOX.ultimo!==u0||GAME.t-t0>9){IN.btn.gas=IN.btn.caba=false;IN.L.x=IN.L.y=0;setTimeout(()=>fin(MOTOX.ultimo!==u0?MOTOX.ultimo:null),400);}else requestAnimationFrame(p);};p();}))`)
    .then(JSON.parse);
  const g = await salta(false, 0); di(g && g.met > 9 && g.como === 'perfecto', 'salta la rampa solo con el gas', g && g.met + ' m');
  const a = await salta(true, 0.55); di(a && a.imp > 0.6 && a.met > g.met + 5, 'y mucho más con impulso', a && a.met + ' m');
  di(a && a.como !== 'caida' && a.N.includes('Backflip'), 'mortal hacia atrás', JSON.stringify(a));
  // sin volver a empezar: el impulso se puede cargar otra vez
  const carga = async () => { await js('IN.btn.caba=true'); const c = await hasta('CAR.mx.f&&CAR.mx.f.carga>.5', 2500); await js('IN.btn.caba=false'); await espera(500); return c; };
  di(await carga() && await carga(), 'el impulso se carga una y otra vez');
  await js(`const c=CAR,q=nearestSpot(-1450,-26,canWalk,200);Object.assign(c,{x:q[0],z:q[1],h:0,vh:0,v:13,st:0,off:false});MOTOX.quita(c);IN.kb.KeyW=IN.kb.KeyD=true;0`);
  di(await hasta(`Math.abs(CAR.mx.dr)>.2&&HUMAN.mxT&&HUMAN.mxT.o&&HUMAN.mxT.o.visible`, 3000), 'en la curva se cruza, con la camiseta puesta', await js(`return [CAR.slip,CAR.v,CAR.pw].join()`));
  await js(`IN.kb={};CAR.v=0;0`); await espera(500);
  const b = await salta(true, 0.95); di(b && b.como === 'caida' && await hasta(`WK.ph==='free'&&MOTOX.L[0].mx.tum`, 3000), 'si no suelta a tiempo, se cae y la moto queda tumbada', JSON.stringify(b));
  di(await hasta(`!document.getElementById('mxO').hidden`, 4000), 'después de caerse sale «Otra vez»'); await js(`document.getElementById('mxO').click()`);
  di(await hasta(`WK.ph==='drive'&&CAR.K.cross&&!CAR.mx.tum&&CAR.v>1&&document.getElementById('mxO').hidden`, 3000), 'y vuelve a la moto, antes de la rampa');
  await salta(true, 0.95); await hasta(`WK.ph==='free'`, 3000);
  await espera(1800); await js(`CAR=MOTOX.L[0];landAt(...nearestSpot(CAR.x+1.6,CAR.z+1,canWalk,9));beginCar()`); di(await hasta(`WK.ph==='drive'&&!CAR.mx.tum`, 15000), 'la levanta y vuelve a subirse'); await js(`CAR.v=0;setPh('free')`);
}
// las rocas: se coge un todoterreno andando, entra la reductora, hace los seis pasos solo, una pared lo para y el winch lo sube
const enRocas = (q, n = 0) => `{const c=TREPA.L[${n}],[u_,v_,h_]=${q};Object.assign(c,{x:ROCAM.X+u_,z:ROCAM.Z+v_,h:h_,vh:h_,v:0,ap2:null,used:true,seat:1,off:false,n:(c.n||0)+1});CAR=c;settleCar(-1);setPh('drive')}`;
async function rocas() {
  di(await js(`return !PLACES.some(p=>/roca|todoterreno/i.test(p[0]))`), 'las rocas no salen en el mapa');
  await js(`setPh('free');R.state='walk';{const c=CAR=TREPA.L[0],[x,z]=carPt(.15,-1.9);landAt(x,z,c.h)}`); await hasta(`/SUBIR AL TODOTERRENO/.test($('bExit').textContent)`, 8000); await espera(1500);
  await js('IN.btn.exit=true'); await hasta(`WK.ph!=='free'`, 3000); await js('IN.btn.exit=false');
  di(await hasta(`WK.ph==='drive'&&CAR===TREPA.L[0]`, 9000), 'se sube uno al todoterreno', await js('return [WK.ph,CAR.K.n].join()'));
  // cada paso, desde un poco antes de su puerta
  await js(`window.__pil=setInterval(()=>{if(WK.ph!=='drive')return;const c=CAR,[,s]=ROCAS.lejosDe(c.x,c.z),[u,v]=ROCAS.punto(s+3.2),a=angDiff(c.h,Math.atan2(v+ROCAM.Z-c.z,u+ROCAM.X-c.x));
    IN.L.x=clamp(a*2.2,-1,1);IN.btn.gas=true;__vm=Math.max(__vm,c.v)},50);window.__vm=0`);
  const P = await js('return ROCAS.PASOS.map(p=>p.s)'), L = [16, 14, 19, 14, 16, 14];
  for (let i = 0; i < 6; i++) {
    await js(`TREPA.M.n=${i};${enRocas(`ROCAS.punto(${P[i] - 3})`, i % 3)}`);
    di(await hasta(`ROCAS.lejosDe(CAR.x,CAR.z)[1]>${P[i] + L[i]}&&TREPA.M.n===${i + 1}`, 32000), 'paso ' + (i + 1) + ', superado', await js('return [ROCAS.lejosDe(CAR.x,CAR.z).map(v=>v.toFixed(1)),CAR.v.toFixed(2),TREPA.M.n].join()'));
  }
  di(await js(`const [u,v,h]=ROCAS.punto(ROCAS.PASOS[3].s+6);let m=0;for(const c of TREPA.L)for(let d=-3;d<3;d+=.3){const q=ROCAS.punto(ROCAS.PASOS[3].s+6+d);
    m=Math.max(m,TREPA.cruce(TREPA.apoyo(q[0]+ROCAM.X,q[1]+ROCAM.Z,q[2],c.K)))}return m>.45`), 'en los puentes, los ejes se cruzan mucho');
  di(await js('clearInterval(__pil);IN.L.x=0;IN.btn.gas=false;return __vm<2.6'), 'siempre despacito', await js('return __vm.toFixed(2)'));
}
async function winch() {
  // la pared del cañón: a gas no se para, vuelca; con el winch se endereza y, tirando de él, sube
  await js(enRocas('[-19.5,4,-.02]') + `TREPA.marcha('corta');IN.btn.gas=true`);
  di(await hasta('CAR.vu&&!CAR.vu.l', 15000), 'por la pared, a gas, vuelca y se queda volcado', await js('return [CAR.vu&&CAR.vu.a,CAR.v,CAR.y].join()'));
  const a = await js('IN.btn.gas=false;return [CAR.x-ROCAM.X,CAR.y]');
  await js('IN.btn.caba=true');
  di(await hasta('!CAR.vu&&!TREPA.W.on', 12000), 'el winch lo pone sobre las ruedas'); await js('IN.btn.caba=false');
  await js(`$('mMar').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))`); await espera(400);
  di(await js(`return TREPA.M.g==='larga'&&$('mMar').classList.contains('larga')&&getComputedStyle($('mMar')).display==='flex'`), 'el botón cambia a la marcha larga');
  await js(enRocas('ROCAS.punto(ROCAS.PASOS[3].s-6)') + 'IN.btn.gas=true;window.__vm=0;window.__pil=setInterval(()=>{__vm=Math.max(__vm,CAR.v)},50)'); await juega(2500);
  di(await js('clearInterval(__pil);IN.btn.gas=false;return __vm>2.6&&__vm<7'), 'la larga corre más', await js('return __vm.toFixed(1)'));
  // las cinco cámaras, y al bajarse vuelve la de siempre
  const cam = [];
  for (let i = 0; i < 5; i++) {
    await js(`document.getElementById('bCaT').click()`); await espera(1100);
    cam.push(await js(`return [TREPA.V.m,Math.hypot(camera.position.x-CAR.x,camera.position.z-CAR.z)<16&&camera.position.y>groundH(camera.position.x,camera.position.z)+.2,TREPA.L[0].m.cris.visible].join()`));
  }
  di(cam.join(' ') === '1,true,false 2,true,true 3,true,true 4,true,true 0,true,true', 'el botón pasa por las cinco cámaras', cam.join(' '));
  await js(`document.getElementById('bCaT').click()`);   // se baja con la de dentro puesta
  // y a pie también se le da la vuelta
  await js(enRocas('[24,-20,2.6]') + `TREPA.tumba(CAR,1,{r:-1,p:0});CAR.vu.w=3.6`); await hasta('CAR.vu&&!CAR.vu.l', 15000);
  await js('IN.btn.exit=true'); await espera(300); await js('IN.btn.exit=false');
  di(await hasta(`/DARLE LA VUELTA AL TODOTERRENO/.test($('bExit').textContent)`, 8000), 'volcado, a pie, se ofrece darle la vuelta', await js(`return $('bExit').textContent`));
  di(await js(`return TREPA.V.m===0&&TREPA.L[0].m.cris.visible&&$('bCaT').hidden`), 'al bajarse, la cámara de siempre');
  await espera(400); await js('IN.btn.exit=true'); await espera(300); await js('IN.btn.exit=false');
  di(await hasta(`WK.ph==='drive'&&!CAR.vu`, 12000), 'y se le da', await js('return WK.ph'));
  await js(`TREPA.marcha('corta')`);
  await js(enRocas('[-19.5,4,-.02]')); await juega(600);
  di(await js(`return !$('mCab').hidden&&getComputedStyle($('mCab')).display!=='none'&&/Winch/.test($('mCab').textContent)`), 'se ve el botón del winch');
  await js('IN.btn.caba=true'); await juega(9000); await js('window.__w=[TREPA.W.on,CAR.x-ROCAM.X,CAR.y]'); await hasta('!TREPA.W.on', 9000);
  const b = await js('IN.btn.caba=false;return [CAR.x-ROCAM.X,CAR.y]');
  di(b[1] > 8, 'con el winch puesto sube la pared', JSON.stringify([a, b, await js('return __w')]));
  // los demás coches no entran
  await js(`setPh('free');{const c=JEEP,[u,v]=[24,-4];Object.assign(c,{x:ROCAM.X+38,z:ROCAM.Z+4,h:Math.PI,vh:Math.PI,v:0,used:true,seat:1,off:false,n:(c.n||0)+1});CAR=c;settleCar(-1);setPh('drive')}IN.btn.gas=true`); await juega(5000);
  di(await js(`IN.btn.gas=false;return ROCAS.alto(JEEP.x,JEEP.z)<1.3`), 'el jeep de la playa no trepa', await js('return ROCAS.alto(JEEP.x,JEEP.z).toFixed(2)'));
}
// los espigones: los tres coches suben a las piedras desde la arena, entra la corta, y si vuelcan el winch los endereza
async function espigones() {
  for (const [i, q] of [[428.6, 47.2, 2.8], [446.5, 29, 4.4], [-406.1, -127, 4.8]].entries()) {
    await js(`setPh('free');{const c=TREPA.L[${i}];Object.assign(c,{x:${q[0]},z:${q[1]},h:${q[2]},vh:${q[2]},v:0,vu:null,ap2:null,used:true,seat:1,off:false,n:(c.n||0)+1});
      CAR=c;settleCar(-1);setPh('drive');window.__y=c.y;IN.btn.gas=true}`);
    di(await hasta(`CAR.y>__y+.7&&TREPA.M.g==='corta'&&ESPIGON.piedra(CAR.x,CAR.z)>-5`, 14000), 'sube a las piedras del espigón ' + (i + 1), await js('return [CAR.y-__y,CAR.v,TREPA.M.g].join()'));
    await js('IN.btn.gas=false;CAR.v=0;CAR.vu={a:1.55,w:0,l:false,t:true,eje:1,tt:0,q:0}'); await espera(700);
    di(await js('return CAR.m.S.e.flat().every(h=>Math.abs(h)<.2)'), 'volcado, los ejes siguen en su sitio', await js('return CAR.m.S.e.flat().map(h=>h.toFixed(2)).join()'));
    await js('IN.btn.caba=true'); di(await hasta('!CAR.vu', 9000), 'y el winch lo endereza'); await js('IN.btn.caba=false'); await espera(300);
  }
}
// la moto negra: se coge en el parque con el botón y sirve para correr; los rivales van mezclados; por la calle se coge la aparcada y la que va circulando
async function negras() {
  const boton = async () => { await js('IN.btn.exit=true'); await espera(160); await js('IN.btn.exit=false'); };
  const junto = q => js(`setPh('free');R.state='walk';{const c=${q};CAR=c;const [x,z]=carPt(-.2,.8);landAt(x,z,c.h-Math.PI/2)}`), sube = 'WK.ph==="drive"&&CAR.K===MOTILLO.K';
  di(await js('return MOTILLO.L.length===4&&MINI.L.length===16&&MINI.L.every(c=>(CAR=c,[-1,1].some(s=>canWalk(...carPt(-.1,s*.62)))))'), 'cuatro motos negras entre doce minimotos, y se llega a todas');
  await junto('MOTILLO.L[2]'); await espera(2500); await boton();
  di(await hasta(sube + '&&CAR===MOTILLO.L[2]', 9000), 'se coge una negra del parque', await js('return [WK.ph,CAR.K.n].join()'));
  await js(`{const p=MCIR.punto(6);Object.assign(CAR,{x:p[0],z:p[1],h:p[2],vh:p[2],v:0})}MINI.S.fresco=true`);
  di(await hasta('MINI.S.f===1', 3000), 'con ella, a la parrilla'); await js('MINI.S.q=Math.min(MINI.S.q,4)');
  di(await hasta('MINI.S.f===2', 9000), 'y corre'); await js(PILOTO); await juega(5000);
  di(await js(`const B=RIVAL.mini.S.B;return CAR.v>7&&B.some(b=>b.c&&b.c.K===MOTILLO.K)&&B.some(b=>b.c&&b.c.K===MINI.K)&&B.every(b=>b.c!==CAR)`),
    'los rivales llevan de las dos clases', await js('return [CAR.v.toFixed(1),RIVAL.mini.S.B.map(b=>b.c&&b.c.K.n)].join()'));
  await js('clearInterval(__pil);IN.btn.gas=IN.btn.jump=false;IN.L.x=0;CAR.v=0;MINI.para()');
  for (const [q, n] of [[5, 'aparcada'], [0, 'que va circulando']]) {
    if (q) await junto(`MOTILLO.CALLE[${q}]`);
    else await js(`setPh('free');R.state='walk';{const c=MOTILLO.CALLE[0],r=c.ruta,p=TR.en(r,Date.now()/1000+c.fase*r.T+4);landAt(p[0]-Math.sin(p[2])*1.6,p[1]+Math.cos(p[2])*1.6,p[2])}`);
    if (!q) await hasta('Math.hypot(MOTILLO.CALLE[0].x-R.x,MOTILLO.CALLE[0].z-R.z)<2.6', 9000);
    if (q) await espera(500);
    for (let i = 0; !q && i < 3; i++) {   // te pones en su camino, para al verte y se la quitas
      await js(`{const c=MOTILLO.CALLE[0],p=TR.en(c.ruta,c.tt+1.4);R.x=p[0];R.z=p[1]}`);
      if (await hasta('MOTILLO.CALLE[0].v<.3&&Math.hypot(MOTILLO.CALLE[0].x-R.x,MOTILLO.CALLE[0].z-R.z)<4', 4000)) break;
    }
    if (!q) await js('{const c=CAR=MOTILLO.CALLE[0],[x,z]=carPt(-.2,-.9);R.x=x;R.z=z}');
    await boton();
    di(await hasta(sube + `&&CAR===MOTILLO.CALLE[${q}]`, 11000), 'se coge la ' + n, await js(`const c=MOTILLO.CALLE[${q}];return [WK.ph,CARS.indexOf(CAR),c.onT,c.v,c.x-R.x,c.z-R.z,R.state].join()`));
    await js('IN.btn.gas=true;window.__p=[CAR.x,CAR.z]'); await juega(2000);
    di(await js('IN.btn.gas=false;return Math.hypot(CAR.x-__p[0],CAR.z-__p[1])>3'), 'y anda', await js('return CAR.v.toFixed(1)'));
    await js('CAR.v=0');
  }
}
// las minimotos: la parrilla, el semáforo, un trozo de carrera conduciendo solo, la rodilla, la meta, las calles cortadas y el caballito con el dedo
const enMini = (i, s, v = 0) => `setPh('free');R.state='walk';{const c=MINI.L[${i}],p=MCIR.punto(${s});
  Object.assign(c,{x:p[0],z:p[1],h:p[2],vh:p[2],v:${v},used:true,seat:1,off:false,hb:0,sal:null,ap:null,rx:0,rzz:0});CAR=c;settleCar(-1);setPh('drive')}`;
const PILOTO = `window.__pil=setInterval(()=>{const c=CAR,q=c.K.mini&&WK.ph==='drive'&&MCIR.donde(c.x,c.z);if(!q)return;const p=MCIR.punto(q[0]+3+c.v*.55);let k=0;
  for(let i=0;i<30;i+=3)k=Math.max(k,Math.abs(MCIR.SK[Math.round((q[0]+i)/.5)%MCIR.M]));const vm=Math.min(17,Math.sqrt(9/Math.max(k,.01)));
  IN.L.x=clamp(angDiff(c.h,Math.atan2(p[1]-c.z,p[0]-c.x))*2.2,-1,1);IN.btn.gas=c.v<vm;IN.btn.jump=c.v>vm+1.2;__ro=Math.max(__ro,Math.abs(c.lean))},16);window.__ro=0`;
async function minis() {
  await js(`landAt(...PLACES.find(p=>/minimotos/.test(p[0])).slice(1))`);
  di(await hasta(`WK.ph==='free'&&MINI.L.some(c=>Math.hypot(c.x-R.x,c.z-R.z)<4)`, 3000), 'el sitio del mapa deja al lado de las minimotos');
  await js(`setPh('free');MINI.S.fresco=true;${enMini(0, 6)};MINI.S.fresco=true`);
  di(await hasta('MINI.S.f===1', 2500), 'al salir a la calle, a la parrilla');
  await js(`for(let i=0;i<8;i++)document.querySelector('#riB button').dispatchEvent(new PointerEvent('pointerdown'));document.querySelectorAll('#riB button')[1].dispatchEvent(new PointerEvent('pointerdown'))`);
  di(await hasta(`MINI.S.nb===1&&MINI.S.h===1&&/^1 rival$/.test(document.querySelector('#riB span').textContent)`, 1500), 'se eligen los rivales con los botones');
  await js(`for(let i=0;i<3;i++)document.querySelectorAll('#riB button')[1].dispatchEvent(new PointerEvent('pointerdown'))`);
  di(await hasta('MINI.S.f===2', 14000), 'y con el semáforo empieza la carrera');
  await juega(4000); di(await js(`return RIVAL.mini.S.B.length===4&&RIVAL.mini.S.B.every(b=>b.c&&b.v>4&&Math.hypot(b.c.m.g.position.x-b.x,b.c.m.g.position.z-b.z)<.1)&&MINI.S.de===5&&MINI.S.pos===5`), 'los cuatro rivales salen corriendo y cuentan en el puesto');
  await js(PILOTO);
  di(await hasta('MINI.S.pr>330', 60000), 'se da casi media vuelta corriendo', await js(`return [MINI.S.pr|0,CAR.v.toFixed(1),WK.ph].join()`));
  di(await js('return __ro>.6&&__ro<1'), 'tumba hasta la rodilla', await js('return __ro'));
  // pegado a la rueda de un rival en plena carrera, el rebufo entra
  await js(`{const b=RIVAL.mini.S.B[3];window.__re=setInterval(()=>{const p=MCIR.donde(b.x,b.z);if(!p)return;const q=MCIR.punto(p[0]-3,p[1]);Object.assign(CAR,{x:q[0],z:q[1],h:q[2],vh:q[2],v:Math.max(b.v,6.5)})},8)}`);
  di(await hasta('CAR.reb>.6', 9000), 'pegado detrás de un rival, coge rebufo', await js('return clearInterval(__re),CAR.reb'));
  await js(`${enMini(0, 890, 9)};MINI.S.pr=3*MCIR.LARGO-15;MINI.S.v=[60,60]`);
  di(await hasta('MINI.S.f===3&&MINI.S.v.length===3', 8000), 'a las tres vueltas, la meta');
  await js(`clearInterval(__pil);IN.btn.gas=IN.btn.jump=false;IN.L.x=0;MINI.para()`);
  await juega(400); di(await js(`return !RIVAL.mini.S.on&&MINI.L.slice(1).every(c=>Math.hypot(c.m.g.position.x-c.x,c.m.g.position.z-c.z)<.2)`), 'al acabar, sus motos vuelven al parque');
  // el rebufo: detrás de otra moto corre un poco más que sola; al lado, no
  await js(`window.__rb=l=>{const c={K:MINI.K,x:0,z:0,h:0,v:14,reb:0},o=MINI.L[5],g={x:o.x,z:o.z,v:o.v,who:o.who},f=WK.ph;WK.ph='drive';
    Object.assign(o,{x:4,z:l,v:14,who:'yo'});for(let i=0;i<120;i++)MINI.rebufo(c,1/60);Object.assign(o,g);WK.ph=f;return[c.reb,MINI.tope(c)]}`);
  const [r1, r2] = await js('return[__rb(0),__rb(3)]');
  di(r1[0] > 0.9 && r2[0] < 0.05 && r1[1] > r2[1] + 1 && r1[1] < r2[1] + 1.8, 'el rebufo da un poco más de velocidad', JSON.stringify([r1, r2]));
  // no gira sola: en recta y a gas, y frenando antes de una curva, mantiene el rumbo; y a gas todo el rato, girando a lo bruto, no toca las vallas
  await js(`${enMini(0, 58, 9)};CAR.mg=0;window.__h0=CAR.h;IN.btn.gas=true`); await juega(1500); const rec = await js('return Math.abs(angDiff(CAR.h,__h0))');
  await js(`IN.btn.gas=false;${enMini(0, 560, 14)};CAR.mg=0;window.__h0=CAR.h;IN.btn.jump=true`); await juega(900);
  di(rec < 0.02 && await js('return Math.abs(angDiff(CAR.h,__h0))<.02'), 'sin tocar la palanca, la minimoto no gira sola', String(rec));
  await js(`IN.btn.jump=false;${enMini(0, 340, 8)};IN.btn.gas=true;window.__dm=0;window.__tor=setInterval(()=>{const q=MCIR.donde(CAR.x,CAR.z);__dm=Math.max(__dm,q?Math.abs(q[1]):9);if(!q)return;
    const p=MCIR.punto(q[0]+3+CAR.v*.5),a=angDiff(CAR.h,Math.atan2(p[1]-CAR.z,p[0]-CAR.x));IN.L.x=Math.abs(a)<.12?0:Math.sign(a)*.9},300)`); await juega(9000);
  di(await js('clearInterval(__tor);IN.L.x=0;IN.btn.gas=false;return __dm<3.4&&CAR.v>6'), 'a gas y girando a lo bruto, no se va a las vallas', await js('return __dm.toFixed(2)'));
  // por ninguna calle cortada se entra ni se sale en coche
  const pasa = await js(`const o=[];for(const [i,[a,b,c,d]] of MCIR.CORTES.entries()){const L=Math.hypot(c-a,d-b);for(let q=0;q<=L;q+=.4){
    const x=a+(c-a)*q/L,z=b+(d-b)*q/L;if(URB.cls(x,z)===1&&!CALLEJA.roza(x,z)){o.push(i);break}}}return o`);
  di(!pasa.length, 'las calles están cortadas de lado a lado', JSON.stringify(pasa));
  di(await js(`return URB.near.length>0&&!APARCA.AUTOS.some(o=>o.k!=='furgo'&&MCIR.libre(o.x,o.z)&&URB.autos.get(URB.kAuto(o.x,o.z))?.length>50)`), 'sin coches aparcados en el circuito');
  await js(`${enMini(1, 440, 9)};{const g=document.getElementById('pGas'),e=(t,y)=>g.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:77,clientX:300,clientY:y}));
    window.__dedo=e;e('pointerdown',200);e('pointermove',245)}`);
  const cab = await hasta('CAR.wh>.5', 2500); await js(`__dedo('pointermove',205)`); const baja = await hasta('CAR.wh<.15', 2500); await js(`__dedo('pointerup',205)`);
  di(cab && baja, 'acelerando y bajando el dedo, caballito; al subirlo, baja', JSON.stringify([cab, baja])); await js(`IN.btn.gas=false;CAR.v=0;setPh('free')`);
}
// los paramotores: despegar de la explanada, subir y bajar, la vuelta en el borde, el golpe contra un edificio, aterrizar y que lo devuelvan; y los delfines con la moto
const VUELA = (x, z, h, y, v, po) => `{const c=PARA.L[2];Object.assign(c,{x:${x},z:${z},h:${h},vh:${h},y:${y},v:${v},used:true,seat:1,off:false,n:(c.n||0)+1});
  Object.assign(PARA.de(c),{m:'aire',k:1,po:${po},vy:0,ro:0,ca:0,vu:null,aire:20});CAR=c;setPh('drive');WK.press=true;IN.L.x=IN.L.y=0}`;
async function paramotor() {
  await js(`setPh('free');landAt(...PLACES.find(p=>p[0]==='Paramotores').slice(1))`);
  di(await hasta(`/PARAMOTOR/.test($('bExit').textContent)`, 4000), 'al lado del paramotor pone subir'); await juega(900); await js(`IN.btn.exit=true`); await juega(200); await js(`IN.btn.exit=false`);
  di(await hasta(`WK.ph==='drive'&&CAR.K.para`, 8000), 'te subes al carro'); await js(`IN.btn.gas=true`);
  di(await hasta(`CAR.pm.m==='aire'&&CAR.y>9`, 16000), 'con más potencia sube la vela y despega', await js('return JSON.stringify(CAR.pm)')); await js(`IN.btn.gas=false;IN.L.y=1`);
  const y0 = await js('return CAR.y'); await juega(3000); const y1 = await js('return CAR.y'); await js(`IN.L.y=-1;IN.btn.jump=true`); await juega(3500);
  const y2 = await js('return CAR.y'); di(y1 > y0 + 6 && y2 < y1 - 4, 'palanca arriba sube y abajo baja', [y0, y1, y2].map(v => v.toFixed(0)).join());
  await js(`IN.btn.jump=false;${VUELA(2250, -300, 0, 80, 20, 0.6)};window.__mx=0;window.__b=setInterval(()=>{__mx=Math.max(__mx,PARA.L[2].x)},50)`);
  di(await hasta('Math.cos(CAR.h)<-.5', 30000) && await js('return clearInterval(__b),__mx<2470'), 'en el borde del mapa da la vuelta solo', await js('return [__mx|0,CAR.h.toFixed(1)].join()'));
  const ed = await js(`const B=CASAS.B;let q=0;while(q<B.length){const n=B[q++],pl=B[q++]&255;let x=0,z=0;for(let i=0;i<n;i++){x+=B[q++]/10/n;z+=B[q++]/10/n}
    if(pl>=6&&Math.abs(x)>250&&z<440&&!CANET.suyo(x,z)&&groundC(x,z)===G_.BUILD&&ALTURAS.de(x,z)>18)return [x,z]}`);
  await js(`VID.V.v=100;${VUELA(ed[0], ed[1] - 75, 'Math.PI/2', 45, 18, 0.55)}`); await juega(6500);
  di(await js(`return PARA.L[2].pm.m==='aire'&&VID.V.v===100&&PARA.L[2].z>${ed[1]}`), 'por encima de los edificios se pasa');
  await js(VUELA(ed[0], ed[1] - 75, 'Math.PI/2', 15, 18, 0.5)); di(await hasta(`WK.ph==='free'&&VID.V.v<=82`, 15000), 'si chocas con un edificio, te caes y te quita vida', await js('return [WK.ph,VID.V.v].join()'));
  await js(`VID.V.v=100;VID.V.cae=0;${VUELA(-122, 350, 'Math.PI/2', 14, 12, 0)}`);
  di(await hasta(`CAR.pm.m==='suelo'`, 12000) && await js(`return WK.ph==='drive'&&VID.V.v===100`), 'quitando potencia, aterriza sin hacerse daño');
  await js(`CAR.v=0;setPh('free');const q=RCG.L.find(q=>q.c===PARA.L[2]);window.__q=q;landAt(q.c.x+60,q.c.z);q.sol=44`);
  di(await hasta(`RCG.enCasa(__q)&&!__q.v`, 60000), 'si lo dejas por ahí, alguien lo lleva a su sitio', await js(`return [__q.c.x|0,__q.c.z|0].join()`));
  di(await js(`return CETA.RUTAS.every(r=>[0,1,2].every(i=>{for(let t=0;t<900;t+=7){const p=CETA.ruta(r,4.6,i,t);if(p[2]>25&&(groundC(p[0],p[1])!==G_.SEA||marAt(p[0],p[1])||APN.base(p[0],p[1])>-4.8))return false}return true}))&&!CETA.dibuja`), 'los delfines y los rorcuales van por dentro del mar, lejos de la orilla, y no salen en el mapa');
  await js(`CETA.fuerza=1;{const c=CARS.find(c=>c.K.ski&&!c.agua);CAR=MOTO=c;Object.assign(c,{x:300,z:-420,h:0,vh:0,v:8,used:true,seat:1,off:false,onT:false,fold:0,n:(c.n||0)+1})}setPh('drive');IN.btn.gas=true`);
  di(await hasta('!!CETA.V', 8000), 'los delfines vienen a jugar con la moto de agua'); await juega(4000); await js(`IN.btn.gas=false;CETA.fuerza=0;CAR.v=0;setPh('free')`);
}
// los buggys del circuito: subirse, saltar, el barro, la crono de tres vueltas, y el control, que los denuncia por el tubo de escape
const enPista = (i, s, v = 0) => `setPh('free');R.state='walk';{const c=BUGGYS.L[${i}],p=TRAZO.punto(${s});
  Object.assign(c,{x:p[0],z:p[1],h:p[2],vh:p[2],v:${v},used:true,seat:1,off:false,hb:0});c.bu=null;CAR=c;BUGGYS.posa(c,-1);setPh('drive')}`;
async function buggys() {
  await js(`landAt(...PLACES.find(p=>/buggys/.test(p[0])).slice(1))`);
  di(await hasta(`WK.ph==='free'&&BUGGYS.L.some(c=>Math.hypot(c.x-R.x,c.z-R.z)<6)`, 3000), 'el sitio del mapa deja al lado de los buggys');
  await js(`${enPista(1, 262, 14)};IN.kb.KeyW=true`);
  di(await hasta('BUGGYS.L[1].bu.air>.25', 6000), 'el buggy salta');
  // a gas y girando se cruza; al soltar el volante se endereza solo. Se mide en la curva cerrada, girando hacia donde gira ella
  await js(`IN.kb.KeyW=false;${enPista(1, 248, 11)};window.__gi=TRAZO.SK[510]>0?'KeyD':'KeyA';IN.kb.KeyW=IN.kb[__gi]=true`);
  const cruza = await hasta('Math.abs(CAR.slip)>.35&&Math.abs(CAR.slip)<.8', 2500); await js('IN.kb[__gi]=false');
  di(cruza && await hasta('Math.abs(CAR.slip)<.12', 2500), 'el buggy derrapa a gas y se endereza al soltar', await js('return CAR.slip.toFixed(2)'));
  await js(`IN.kb.KeyW=false;${enPista(0, 318, 9)};IN.kb.KeyW=true`);
  di(await hasta('BUGGYS.L[0].bu.lodo>.05', 6000), 'el buggy se llena de barro');
  await js(`IN.kb.KeyW=false;${enPista(1, -4)};CRONO.S.sale=false`);
  di(await hasta(`CRONO.S.f==='corre'`, 9000), 'parado en la salida empieza la crono');
  await juega(3000); di(await js(`return RIVAL.bug.S.B.length===3&&RIVAL.bug.S.B.every(b=>b.v>3)&&/de 4/.test(document.getElementById('croM').textContent)`), 'los tres buggys rivales corren');
  await js(`${enPista(1, -14, 8)};CRONO.S.pr=3*TRAZO.LARGO-15;IN.kb.KeyW=true`);
  di(await hasta(`CRONO.S.f==='fin'&&CRONO.S.v.length===3`, 6000), 'a las tres vueltas acaba');
  await js(`IN.kb.KeyW=false;${enPista(0, -4)};CRONO.para();CRONO.S.sale=false`); await hasta(`CRONO.S.f==='corre'`, 9000);
  await js(`CRONO.S.pr=60;{const p=TRAZO.punto(130);Object.assign(CAR,{x:p[0],z:p[1],v:0})}`);
  di(await hasta(`!document.getElementById('croV').hidden&&/\\d+ m/.test(document.getElementById('croV').textContent)`, 5000), 'si atajas, una señal y los metros para volver');
  await js(`Object.assign(CAR,{x:-60,z:290,v:3})`);
  di(await hasta(`CRONO.S.f==='no'`, 6000), 'si te alejas del recorrido, la crono para');
  await js(`const S=CTL.SITIOS[0];CTL.coloca(S);S.imm=0;setPh('free');Object.assign(BUGGYS.L[0],{x:S.x-32,z:S.z,h:0,vh:0,v:4,den:0,used:true,seat:1,off:false});
    CAR=BUGGYS.L[0];BUGGYS.posa(CAR,-1);setPh('drive')`);
  const alto = await hasta(`CTL.SITIOS[0].f==='alto'`, 5000); await js('window.__fr=setInterval(()=>{CAR.v=0},30)');
  const pide = alto && await hasta(`CTL.SITIOS[0].f==='pide'&&CTL.SITIOS[0].q`, 25000); if (pide) await js('CTL.da()');
  di(pide && await hasta('BUGGYS.L[0].den===1', 12000), 'en el control lo denuncian por el tubo de escape', await js('return CTL.SITIOS[0].f'));
  // las persecuciones acaban al minuto, y antes si te pones a jugar
  await js(`clearInterval(__fr);{const S=CTL.SITIOS[0];CTL.coloca(S);setPh('free');landAt(...nearestSpot(S.x-30,S.z,canWalk,60));CTL.fuga(S,'prueba');S.t=59.5;S.far=0}`);
  di(await hasta(`CTL.SITIOS[0].f==='vuelve'`, 4000), 'la persecución del control acaba al minuto', await js('return CTL.SITIOS[0].f'));
  await js(`{const S=CTL.SITIOS[0];CTL.coloca(S);CTL.fuga(S,'prueba');FUT.entra(5)}`); di(await hasta(`CTL.SITIOS[0].f!=='caza'`, 6000), 'si te pones a jugar, dejan de buscarte'); await js('FUT.sal()');
  await js(`{const u=UNITS[1],c=u.cars[0];polSnap(u);const p=nearestSpot(c.x+20,c.z,canWalk,60);landAt(...p);Object.assign(u,{m:'chase',c,free:false,tc:59.5,imm:0});for(const q of u.cops){[q.x,q.z]=copDoor(q.car,1);setCop(q,'run')}Object.assign(c,{used:true,seat:1,off:false});CAR=c;setPh('drive')}`);
  di(await hasta('UNITS[1].paz', 4000) && (await espera(1500), await js(`return WK.ph==='drive'`)), 'y la del quad robado, también'); await js(`setPh('free');polSnap(UNITS[1])`);
  // con una cerveza encima: positivo, multa, y no te dejan seguir hasta que se pasa
  await js(`const S=CTL.SITIOS[0],c=BUGGYS.L[0];clearInterval(__fr);CTL.coloca(S);S.imm=0;setPh('free');Object.assign(c,{x:S.x-32,z:S.z,h:0,vh:0,v:4,used:true,seat:1,off:false});CAR=c;setPh('drive');MAREO.bebe();R.score=1000`);
  const alto2 = await hasta(`CTL.SITIOS[0].f==='alto'`, 5000); await js('window.__fr=setInterval(()=>{CAR.v=0},30)');
  const pide2 = alto2 && await hasta(`CTL.SITIOS[0].f==='pide'&&CTL.SITIOS[0].q`, 25000); if (pide2) await js('MAREO.t=40;CTL.da()');
  const posi = pide2 && await hasta('CTL.SITIOS[0].sop===2&&R.score===700', 14000); await espera(6500);
  const sigue = await js(`return CTL.SITIOS[0].f==='mira'&&(MAREO.t=.3,true)`); di(posi && sigue && await hasta(`CTL.SITIOS[0].f==='vuelve'||CTL.SITIOS[0].f==='libre'`, 5000), 'con cerveza da positivo y espera a que se le pase', await js('return CTL.SITIOS[0].f'));
  await js(`clearInterval(__fr);setPh('free');landAt(PLACES[0][1],PLACES[0][2])`);
}

// el puerto: la grúa coge del barco y carga el camión, las tres carretillas cogen y cargan lo suyo, y despachado el barco entra otro
async function puerto() {
  await js(`landAt(...PLACES.find(p=>/Grúas/.test(p[0])).slice(1))`);
  di(await hasta(`WK.ph==='free'&&RIDERS.leo&&MUELLE.listo(1)`, 60000), 'el sitio del mapa deja en el muelle',
    await js('return JSON.stringify([WK.ph,!!RIDERS.leo,!!MUELLE.listo(1),R.x|0,R.z|0,MUELLE.TRU[1].T2.map(t=>[t.s|0,t.box])])'));
  await js(`GRUAS.entra(1);GRUAS.G[1].box=0;{const G=GRUAS,q=G.G[1],i=[...Array(80).keys()].reverse().find(i=>!G.falta(i)&&Math.abs(G.donde(i)[0]-G.CU[1])<9),p=G.donde(i);
    window.__pg=(u,v,y)=>{Object.assign(q,{a:Math.atan2(v+12,u-G.CU[1]),r:Math.hypot(u-G.CU[1],v+12),y,su:0,sv:0,va:0,vr:0})};__pg(p[0],p[1],p[2]+2.62)}`);
  const co = await hasta('GRUAS.S.cand', 3000); await js('GRUAS.accion()'); const lleva = await js('return GRUAS.G[1].box>0');
  di(co && lleva, 'la grúa engancha un contenedor del barco');
  await hasta('MUELLE.listo(1)', 45000); await js('__pg(MUELLE.TRU[1].cu+MUELLE.CX,-4,MUELLE.PLAT-MUELLE.Y+2.62);GRUAS.accion()');
  di(await hasta('GRUAS.S.n===1&&!GRUAS.G[1].box', 2000), 'y lo deja en el camión');
  await js('GRUAS.G[1].box=5;window.__c0=CARGA.S.L.length;__pg(MUELLE.TRU[1].cu+MUELLE.CX,-4,2.62);GRUAS.accion()');
  di(await js('return !MUELLE.listo(1)&&GRUAS.G[1].box===5&&CARGA.S.L.length===__c0'), 'sin camión no suelta el contenedor'); await js('GRUAS.G[1].box=0');
  await hasta('!TELON.puesto()', 15000); await espera(500);   // suelta, llega aquí con el telón de carga puesto
  const tapa = await js(`return [...document.querySelectorAll('#gruB button,#bExit')].flatMap(b=>{const r=b.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    return e&&b.contains(e)?[]:[b.textContent.trim()+' < '+(e?e.id||e.className||e.tagName:'nada')+' '+[r.x|0,r.y|0,r.width|0]]})`);
  di(!tapa.length, 'los botones de la grúa se dejan tocar', tapa.join(' · '));
  await js('GRUAS.sal()'); await espera(400);
  // los camiones no se atraviesan, y la gente del muelle tampoco: trabaja, se le pega y se le ayuda con las cajas
  await hasta('MUELLE.listo(1)', 45000);
  di(await js(`const q=MUELLE.TRU[1].sit;landAt(...MUELLE.mundo(q[0],q[1]-5));for(let i=0;i<200;i++){const p=MUELLE.mundo(q[0],q[1]+4);stepTo(Math.atan2(p[1]-R.z,p[0]-R.x),.05)}
    return Math.abs(MUELLE.local(R.x,R.z)[1]-q[1])>.9`), 'andando no se atraviesa un camión');
  if (hay('--iphone')) di(await js(`let n=0;for(const k in CARAS)n+=CARAS[k].x.image.width>512;return FLOJO&&Object.keys(CARAS).length<9&&!n&&MEMO.info.apretado[1]*2<MEMO.info.apretado[0]`), 'en el iPhone, las caras son compartidas y las piezas van apretadas', await js('return JSON.stringify([MEMO.info,Object.keys(CARAS)])'));
  await js(`GRUAS.llega()`); di(await hasta(`ESTIB.FIG.some(f=>f.lleva)`, 30000), 'los estibadores llevan cajas');
  await js(`const q=ESTIB.PIL.find(q=>q.l.length);landAt(...MUELLE.mundo(q.u,q.v+1.2))`); await hasta(`$('bCaj').style.display==='block'`, 3000); await js(`$('bCaj').click()`);
  const caja = await js('return !!ESTIB.mia'); await js(`const q=ESTIB.PIL.find(q=>q.l.length<8);landAt(...MUELLE.mundo(q.u,q.v+1.4))`); await espera(500); await js(`$('bCaj').click()`);
  di(caja && await js('return !ESTIB.mia'), 'coges una caja y la colocas en un palé');
  di(await js(`return !RNAMES.cuello&&!document.querySelector('[data-r=cuello]')&&ESTIB.FIG.some(f=>f.fuerte)`), 'el Cuello, en el muelle y no entre los personajes');
  await js(`const f=ESTIB.FIG[2];landAt(f.x+.9,f.z);R.h=Math.PI`); await espera(200); await js('TR.pega()');
  di(await hasta('ESTIB.FIG[2].zs0', 3000), 'a un portuario se le puede pegar'); await js(`setRider('tono')`); await espera(300);
  di(await js(`return RIDER_NAME==='tono'&&HUMAN===RIDERS.tono&&!RNAMES.cuello`), 'un portuario, de personaje'); await js(`setRider('kai')`);
  for (const [k, t, m, n] of [[0, 0, 0, 'la portacontenedores'], [1, 1, 3, 'la de bobinas'], [2, 2, 3, 'la de palés'], [3, 0, 4, 'la roja del patio'], [4, 1, 4, 'la del gancho']]) {   // t, lo que lleva; m, su camión
    await js(`CARRES.entra(${k});{const c=CARRES.L[${k}],e=CARGA.S.L.find(e=>e.t===${t}&&!CARGA.encima(e)&&e.v>300===${k > 2});Object.assign(c,{h:-Math.PI/2,u:e.u,v:e.v+c.q.d,y:e.y${t ? '' : '+CARGA.ALTO'},vel:0})}`);
    const v = await hasta('CARRES.E.cand', 3000); await js('CARRES.accion()');
    const espera1 = await hasta(`MUELLE.listo(${m})`, 45000);
    await js(`{const c=CARRES.L[${k}],t=MUELLE.TRU[${m}].sit,l=${m === 4 ? 1 : -1};Object.assign(c,{h:-l*Math.PI/2,u:t[0],v:t[1]+l*c.q.d,y:MUELLE.PLAT-MUELLE.Y+.1${t ? '' : '+CARGA.ALTO'},vel:0});window.__n0=MUELLE.TRU[${m}].n}`);
    await espera(150); await js('CARRES.accion()'); di(v && espera1 && await js('return CARRES.E.n===1&&!CARRES.L[CARRES.E.k].tr'), n + ' coge su carga y la sube al camión'); await js('CARRES.sal()'); await espera(300);
    if (k === 4) di(await hasta(`MUELLE.TRU[4].n!==__n0&&MUELLE.TRU[4].T2[__n0].s>20&&MUELLE.listo(4)`, 45000), 'el camión cargado sale y entra el siguiente, que para y espera');
  }
  // la carretilla que se deja por ahí: viene uno, la aparca y se va (carretillas-aparca.js)
  await js(`{const c=CARRES.L[2],p=MUELLE.mundo(-62,-30);Object.assign(c,{u:-84,v:-26,h:-.6});CARRES.aparca(c);landAt(...p);RETIRA.solo[2]=29;window.__ap=0}`);
  di(await hasta(`(RETIRA.A.c===CARRES.L[2]&&RETIRA.A.st===2&&(__ap=1),__ap&&!RETIRA.fuera(CARRES.L[2]))`, 75000), 'la carretilla abandonada: viene uno y la aparca en su sitio');
  // el segundo barco, el del oeste: su grúa, su camión y sus carretillas
  await js(`PLACES.find(p=>/oeste/.test(p[0]))[3]()`);
  di(await hasta(`WK.ph==='free'&&MUELLE.listo(6)&&MUELLE.zona(R.x,R.z)==='MUELLE DE CARGA'`, 45000), 'el sitio del mapa deja en el barco del oeste');
  await js(`GRUAS.entra(3);GRUAS.G[3].box=0;{const G=GRUAS,q=G.G[3],i=[...Array(50).keys()].map(i=>149-i).find(i=>!G.falta(i)&&Math.abs(G.donde(i)[0]-G.CU[3])<9),p=G.donde(i);
    window.__pg=(u,v,y)=>{Object.assign(q,{a:Math.atan2(v+12,u-G.CU[3]),r:Math.hypot(u-G.CU[3],v+12),y,su:0,sv:0,va:0,vr:0})};__pg(p[0],p[1],p[2]+2.62)}`);
  const c3 = await hasta('GRUAS.S.cand', 3000); await js('GRUAS.accion()'); await hasta('MUELLE.listo(6)', 45000); await js('__pg(MUELLE.TRU[6].cu+MUELLE.CX,-4,MUELLE.PLAT-MUELLE.Y+2.62);GRUAS.accion()');
  di(c3 && await hasta('GRUAS.S.n===1&&!GRUAS.G[3].box&&GRUAS.cuenta(GRUAS.BQ[1])>0', 2000), 'su grúa carga su camión'); await js('GRUAS.sal()'); await espera(300);
  for (const k of [5, 6]) {
    await js(`CARRES.entra(${k})`); const de = await hasta(`WK.ph==='carretilla'&&CARRES.E.k===${k}`, 3000); await js('CARRES.sal()'); await espera(300); di(de, 'la carretilla ' + k + ' se deja llevar');
  }
  await js('MUELLE.cambia()'); await espera(1500);
  di(await js('return MUELLE.relevo.t<MUELLE.relevo.T&&!!MUELLE.relevo.va&&[MUELLE.nave.position.x,MUELLE.nave.position.z].every(Number.isFinite)'), 'sale el barco y entra otro navegando');
}

// volante, pedales y palanca (mandos.js) y la pantalla Actividades (destinos.js), pulsando de verdad cada botón
async function mandos() {
  const pulsa = (s, v) => js(`document.querySelector('${s}').dispatchEvent(new PointerEvent('pointer${v ? 'down' : 'up'}',{bubbles:true,pointerId:9}))`);
  await js(`setPh('free');const p=nearestSpot(-1600,-5,canWalk,300);landAt(...p);Object.assign(JEEP,{x:p[0],z:p[1],h:0,vh:0,used:true,seat:1,v:0});
    CAR=JEEP;setPh('drive');settleCar(-1)`);
  di(await hasta(`document.getElementById('hud').dataset.mando==='ped'&&document.querySelector('#pFre b').textContent==='Marcha atrás'`, 3000), 'parado, el freno es la marcha atrás');
  await pulsa('#pGas', 1); di(await hasta('JEEP.v>3', 6000), 'pedal de acelerar'); await pulsa('#pGas', 0);
  await pulsa('#pFre', 1); di(await hasta('JEEP.v<-.5', 9000), 'pedal de frenar y marcha atrás'); await pulsa('#pFre', 0);
  // correr no se mueve de su esquina cuando sale el de coger, y se dejan tocar los dos
  const caja = id => js(`const r=document.getElementById('${id}').getBoundingClientRect();return [r.x,r.y,r.width].map(Math.round).join()`);
  await js('landAt(-1500,-3)'); await hasta(`!document.getElementById('bRun').hidden`, 2000); const c0 = await caja('bRun');
  await js(`const it=BASE.items.find(q=>q.m==='kite');landAt(it.x+.6,it.z+.6)`);
  di(await hasta(`document.getElementById('bJump').classList.contains('take')`, 3000) && c0 === await caja('bRun') && await js(`return ['bRun','bJump'].every(i=>{
    const b=document.getElementById(i),r=b.getBoundingClientRect();return r.width>60&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})`),
    'correr se queda en su sitio y coger sale al lado', c0 + ' / ' + await caja('bRun'));
  // y el gas, en ese mismo círculo, se lleve lo que se lleve (cr: el sitio de correr)
  const cr = await caja('bRun'), otros = [];
  for (const [n, id, haz] of [['electrofoil', 'bJump', `setSup('e_blanca');setMode('sup');sailAt(...nearestSpot(900,-420,seaOK,900))`], ['pádel', 'bJump', `setSup('menta');setMode('sup');sailAt(...nearestSpot(900,-420,seaOK,900))`],
    ['jeep', 'pGas', `landAt(JEEP.x+2,JEEP.z);CAR=JEEP;JEEP.seat=1;setPh('drive')`], ['nadando', 'bJump', `setPh('free');NAD.entra(...nearestSpot(900,-420,seaOK,900),0,'',0)`]]) {
    await js(haz); await espera(1400); const c = await caja(id); if (c !== cr) otros.push(n + ' ' + c);
  }
  await js(`APN.sal();setPh('free');setMode('kite');beginShore()`); await espera(700);
  di(!otros.length, 'el gas siempre en el sitio de correr', cr + (otros.length ? ' / ' + otros.join(' / ') : ''));
  // el mapa grande: el IR de cada ficha funciona, y el de los barcos te deja ya subido
  const elige = n => js(`openMap();[...document.querySelectorAll('#bigmap button')].length;MAPA.lista().find(o=>o.n===${JSON.stringify(n)}).ir()`);
  // todos: el mapa se cierra y apareces donde dice (o a bordo de lo que has elegido)
  const sitios = await js('return MAPA.lista().map(o=>[o.id,o.n,o.x,o.z])'), mal = [];
  for (const [id, n, x, z] of sitios) {
    await js(`GAME.running&&landAt(${Math.abs(x + 1600) < 150 ? -700 : -1600},-5);openMap();0`);
    await js(`MAPA.lista().find(o=>o.id==='${id}').ir()`);
    const bien = await hasta(`!BIG.on&&(Math.hypot(R.x-(${x}),R.z-(${z}))<30||KET.on.v||PES.on.v||BUC.on.v||__TW.on.v||(CAR.K.zod&&WK.ph!=='free'))`, 9000);
    if (!bien) mal.push(n + ' ' + await js(`return [WK.ph,BIG.on,R.x|0,R.z|0].join()`));
    await js(`document.querySelectorAll('button[aria-label^="Cerrar"],.cx').forEach(b=>b.offsetParent&&b.click());0`);
    await js(`if(GAME.paused)GAME.paused=false;KET.on.v&&KET.leave();PES.on.v&&PES.leave();BUC.on.v&&BUC.leave();__TW.on.v&&__TW.leave();setPh('free')`);
  }
  di(!mal.length, `el mapa: el IR de los ${sitios.length} sitios te lleva`, mal.join(' | '));
  for (const [n, va, sal] of [['Remolques', `WK.ph==='free'&&Math.hypot(R.x-REM.PX,R.z-REM.PZ)<25`, ''], ['Wakeboard', '__TW.on.v', '__TW.leave&&__TW.leave()'],
    ['Barca de pesca', 'PES.on.v', 'PES.leave()'], ['Zodiac de rescate', `WK.ph==='drive'&&CAR===ZOD.c`, `setPh('free')`], ['Buceo', 'BUC.on.v', 'BUC.leave()'], ['Velero', 'KET.on.v', 'KET.leave()']]) {
    await js(`landAt(PLACES[1][1],PLACES[1][2])`);
    await elige(n);
    di(await hasta(`!GAME.paused&&!BIG.on&&(${va})`, 9000), 'el mapa: IR a ' + n, await js(`return [WK.ph,BIG.on,GAME.paused,R.x|0,R.z|0].join()`));
    await js(sal + ';0');
  }
  await js(`setPh('free');landAt(...KET.DOCK);WK.cy=1.57;WK.look=null;WK.camT=0`);   // mirando a tierra
  di(await hasta('KET.S.moor&&Math.hypot(KET.S.x-KET.BERTH[0],KET.S.z-KET.BERTH[1])<1&&!KET.on.v', 4000), 'en el puerto, el velero está en su amarre');
  for (const [k, va] of [['velero', 'KET.on.v'], ['mar', `R.state==='ride'&&!KET.on.v`], ['playa', `R.toShore||R.state==='walk'`]]) {
    await js(`document.getElementById('hMenu').click();document.getElementById('paActs').click();document.querySelector('#destinos [data-k=${k}]').click()`);
    di(await hasta(`!GAME.paused&&(${va})`, 8000), 'Actividades: ' + k);
    if (k === 'velero') {
      await js('KET.timon();KET.on.sails=false'); await hasta(`document.getElementById('hud').dataset.mando==='pal'`, 3000);
      await js(`const b=document.getElementById('mPal');b.setPointerCapture=()=>{};const e=(t,y)=>b.dispatchEvent(new PointerEvent(t,{pointerId:9,clientY:y}));
        e('pointerdown',300);e('pointermove',200);await new Promise(r=>setTimeout(r,400));e('pointerup',200)`);
      di(await hasta('KET.on.vT>4', 4000), 'la palanca del velero se queda puesta');
    }
  }
}

async function muelle() {   // el muelle de tierra adentro, el tren y la puerta del alto horno
  for (const [n, haz, ms, mira] of [
    ['muelle nuevo: se anda por él, y sus naves y la valla no se atraviesan', `setPh('free');landAt(1745,905)`, 1500,
      `R.x>1700&&R.z>880&&[[1600,700],[1745,905],[1800,985],[1950,945],[2065,1040],[2110,960],[1690,740]].every(p=>canWalk(...p))&&![[1590,860],[1841,988],[1460,800],[1700,1020],[2140,1110]].some(p=>canWalk(...p))`],
    ['el mapa grande te lleva allí', `landAt(1500,300);travel(1900,985)`, 1200, `Math.hypot(R.x-1900,R.z-985)<30`],
    ['el tren llega, para ante la puerta y los portones se abren', `HORNO.llega();{const c=MUTREN.CICLO,t=Date.now()/1000%c;MUTREN.S.desfase=MUTREN.PARA/8+3-t}`, 4500,
      `MUTREN.S.par>0&&MUTREN.tren().v[0].m.visible&&MUTREN.tren().v.length>3`],
    ['y pasa por dentro de la nave', `MUTREN.S.desfase+=19`, 2600, `MUPUERTA.bocas[0].k>.9&&MUTREN.S.v>4&&MUTREN.S.s>MUTREN.SA`],
    ['al cruzar el arco andando se está en 1965', `MUTREN.S.desfase+=60;{const p=MUPUERTA.puertas[0];landAt(p.x+Math.cos(p.h)*1.5,p.z+Math.sin(p.h)*1.5);WK.cy=R.h=p.h+Math.PI;setTimeout(()=>{IN.kb.KeyW=true},1200)}`, 12000,
      `(IN.kb.KeyW=false,HORNO.dentro()&&WK.ph==='horno')`],
    ['los obreros hacen los pasos ellos solos', `window.__pa=[];window.__ac=setInterval(()=>{const S=HORNO.S;if(!__pa.includes(S.f))__pa.push(S.f);S.t+=.3},60);R.x=HORNOM.O[0]+4;R.z=HORNOM.O[2]+34`, 32000,
      `(clearInterval(__ac),__pa.includes(1)&&__pa.includes(2)&&HORNO.S.cargas+(HORNO.S.f>2?3:0)>0&&!HORNO.S.ci&&!HORNO.S.hice)`],
    ['y te puedes meter: el paso que haces tú cuenta', `{const S=HORNO.S;window.__p0=R.score;window.__me=setInterval(()=>{const P=HORNO.PASOS[S.f];S.ci=null;if(R.score>__p0){IN.btn.jump=false;return}if(P.p){R.x=HORNOM.O[0]+P.p[0];R.z=HORNOM.O[2]+P.p[1]}IN.btn.jump=!S.e&&!S.sube&&(P.man?S.f!==3||S.temp<1030:!IN.btn.jump)},70)}`, 30000,
      `(clearInterval(__me),IN.btn.jump=false,R.score>=__p0+100)`],
    ['«Salir», arriba a la izquierda', `0`, 600, `(()=>{const b=$('bExit').getBoundingClientRect();return /salir/i.test($('bExit').textContent)&&b.left<innerWidth*.2&&b.top<innerHeight*.45&&b.width>40})()`],
    ['y al volver, fuera y mirando a la calle', `HORNO.deja()`, 2600, `WK.ph==='free'&&Math.hypot(R.x-HORNO.D0.x,R.z-HORNO.D0.z)<9&&canWalk(R.x,R.z)&&!HORNO.S.on`],
    ['los camiones paran en el paso a nivel', `MUTREN.S.desfase=0`, 300, `(()=>{const c=MUTREN.cruces[3],S=MUTREN.S,g={...S};S.s=c.s+5;S.par=0;const a=MUTREN.corta(c.x,c.z);S.s=c.s-300;const b=MUTREN.corta(c.x,c.z);Object.assign(S,g);return a&&!b})()`],
  ]) {
    await js(haz);
    await espera(ms);
    const ok = await js(`return ${mira}`);
    di(ok, n, ok ? '' : "no ha pasado lo esperado: " + await js(`return [WK.ph,R.x.toFixed(0),R.z.toFixed(0),window.__MTR&&JSON.stringify(MUTREN.S)].join(' ')`));
  }
}
// el espigón del puerto, los muelles, la cucaña, la pesca desde tierra y el muro de la desembocadura
async function espigon() {
  const boton = async () => { await js('IN.btn.exit=true'); await espera(160); await js('IN.btn.exit=false'); await espera(120); };
  // desde cualquier punto del agua pegado a un muelle o a las piedras hay por dónde salir
  const sin = JSON.parse(await js(`const E=ESPIGON,g=[R.x,R.z,R.h],mal=[];let n=0;const pr=(x,z,w)=>{if(!NAD.agua(x,z)||groundH(x,z)>-.75)return;n++;Object.assign(R,{x,z,h:0});if(!BRINCO.orilla())mal.push(w+':'+(x|0)+','+(z|0))};
    E.QUAI.forEach((q,i)=>{for(let u=1;u<q.L-1;u+=4)for(const v of [-1.2,-.6])pr(q.a[0]+q.c*u+q.s*v,q.a[1]+q.s*u-q.c*v,'muelle'+i)});
    for(const [L,w] of [[E.EJE,'espigon'],[E.DIQUE,'dique']])for(let d=4;d<L.L-4;d+=12)for(const s of [1,-1]){for(let v=4;v<40;v+=.5){const [x,z]=L.en(d,s*v);if(NAD.agua(x,z)&&groundH(x,z)<-.75&&!BRINCO.busca.x){pr(x,z,w);break}}}
    [R.x,R.z,R.h]=g;return JSON.stringify([n,mal])`));
  di(sin[0] > 60 && sin[1].length < 3, 'del agua se sale por todos los muelles y por las piedras', sin[0] + ' sitios; sin salida: ' + sin[1].slice(0, 12).join(' '));
  await js(`setPh('free');{const q=ESPIGON.QUAI[0],u=24,v=-1;NAD.entra(q.a[0]+q.c*u+q.s*v,q.a[1]+q.s*u-q.c*v,0,'',0)}`); await espera(2600); await boton();
  di(await hasta(`WK.ph==='free'&&R.y>1.5&&canWalk(R.x,R.z)`, 4000), 'el botón sube del agua al muelle', await js(`return [WK.ph,R.y].join()`));
  // de las piedras al camino, trepando
  await js(`{const [x,z]=ESPIGON.EJE.en(ESPIGON.INI+150,21);NAD.entra(x,z,0,'',0);const [a,b]=ESPIGON.EJE.en(ESPIGON.INI+150,9);WK.cy=R.h=Math.atan2(b-z,a-x);window.__tr=setInterval(()=>{const [a,b]=ESPIGON.EJE.en(ESPIGON.INI+150,10);WK.cy=Math.atan2(b-R.z,a-R.x);IN.kb.KeyW=true;IN.btn.exit=!IN.btn.exit},420)}`);
  di(await hasta(`WK.ph==='free'&&R.y>2&&ESPIGON.EJE.de(R.x,R.z)[1]<12`, 25000), 'del mar al camino, trepando por las piedras', await js(`return [WK.ph,R.y.toFixed(1),ESPIGON.EJE.de(R.x,R.z)[1].toFixed(1)].join()`));
  await js(`clearInterval(__tr);IN.kb={};IN.btn.exit=false;setPh('free')`);
  // el coche y la moto, por encima
  for (const [n, c] of [['el coche', 'CARS.find(c=>!c.K.cross&&!c.K.mini&&!c.K.quad&&!c.K.pol&&c.K.l>1)'], ['la moto', 'MOTOX.L[1]']]) {
    await js(`setPh('free');R.state='walk';{const c=${c},p=ESPIGON.EJE.en(ESPIGON.INI+20,0);window.__c0=[c.x,c.z,c.h];Object.assign(c,{x:p[0],z:p[1],h:p[2],vh:p[2],v:6,st:0,off:false,used:true,seat:1});CAR=c;settleCar(-1);setPh('drive');
      window.__co=setInterval(()=>{const [d]=ESPIGON.EJE.de(c.x,c.z),q=ESPIGON.EJE.en(d+9,0);IN.L.x=clamp(angDiff(c.h,Math.atan2(q[1]-c.z,q[0]-c.x))*2.2,-1,1);IN.btn.gas=c.v<13},16)}`);
    di(await hasta(`ESPIGON.EJE.de(CAR.x,CAR.z)[0]>ESPIGON.INI+190&&CAR.v>5`, 30000), n + ' va por encima del espigón', await js(`return [CAR.K.n,WK.ph,CAR.x|0,CAR.z|0,CAR.v.toFixed(1)].join()`));
    await js(`clearInterval(__co);IN.btn.gas=false;IN.L.x=0;CAR.v=0;setPh('free');[CAR.x,CAR.z,CAR.h]=__c0;settleCar(-1)`);
  }
  // la cucaña: sin equilibrio se cae; equilibrándose se llega, y lanzándose se coge la bandera
  await js(`landAt(...CUCANA.en(-.6))`); await espera(5500);
  di(await js(`return CUCANA.letrero()==='JUGAR A LA CUCAÑA'`), 'junto al palo pone jugar'); await boton();
  di(await hasta(`WK.ph==='cucana'`, 2000), 'entra a jugar');
  di(await hasta(`CUCANA.S.f===4&&Math.abs(CUCANA.S.d-CUCANA.INI)<.1`, 4000), 'se coloca enfrente del palo'); await js('IN.btn.jump=true');
  di(await hasta(`CUCANA.S.f===1`, 12000), 'corriendo se sube al palo');
  di(await hasta(`WK.ph!=='cucana'`, 26000), 'sin guardar el equilibrio, al agua'); await js('IN.btn.jump=false');
  let g = 0; const dd = [];
  for (let i = 0; i < 4; i++) {
    await js(`setPh('free');R.state='walk';landAt(...CUCANA.en(-.6))`); await espera(900); await boton();
    await js(`window.__s0=R.score;window.__eq=setInterval(()=>{const S=CUCANA.S;if(WK.ph!=='cucana')return;IN.btn.jump=true;if(S.f!==1)return;IN.L.x=clamp(-S.b*2.6-S.vb*.7,-1,1);if(S.d>CUCANA.L-3.4)IN.btn.exit=true},150)`);
    await hasta(`WK.ph!=='cucana'`, 26000); if (await js('return R.score>=__s0+500')) g++; dd.push(await js('return CUCANA.S.d.toFixed(1)'));
    await js('clearInterval(__eq);IN.btn.jump=IN.btn.exit=false;IN.L.x=0');
  }
  di(g > 0, 'con equilibrio y lanzándose, se coge la bandera', g + ' de 4: ' + dd.join(' '));
  // perder pie cerca de la punta y saltar entonces
  await js(`setPh('free');R.state='walk';landAt(...CUCANA.en(-.6))`); await espera(900); await boton(); await hasta('CUCANA.S.f===4', 4000);
  await js(`window.__s0=R.score;Object.assign(CUCANA.S,{f:1,d:CUCANA.L-3.6,v:3,b:.98,vb:3})`); await hasta('CUCANA.S.f===3', 3000); await espera(150); await js('IN.btn.exit=true');
  di(await hasta('R.score>=__s0+500', 3000), 'si se cae y salta, llega a la bandera'); await js('IN.btn.exit=false');
  // pescar con la caña que te deja un pescador
  await js(`setPh('free');{const e=ESPIGON.EJE.en(ESPIGON.INI+85.4,10.6),f=ESPIGON.EJE.en(ESPIGON.INI+85,20);landAt(...e);R.h=WK.cy=Math.atan2(f[1]-e[1],f[0]-e[0])}`);
  di(await hasta(`PESTI.letrero()==='COGER LA CAÑA'`, 9000), 'el pescador te deja la caña'); await boton(); di(await hasta(`WK.ph==='pescatierra'`, 2000), 'y te pones en su sitio'); await espera(400);
  await js('PESTI.pulsa(true)'); await espera(500); await js('PESTI.pulsa(false)');
  di(await hasta('PESTI.F.st===5', 14000), 'pica'); await espera(300); await js(`PESTI.pulsa(true);window.__re=setInterval(()=>{PESTI.F.btn=PESTI.F.ten<.6},60)`);
  di(await hasta('PESTI.F.st===7||PESTI.F.st===1', 70000) && await js('return PESTI.F.st===7'), 'y se saca sin romper el sedal', await js('return JSON.stringify([PESTI.F.st,PESTI.F.k,PESTI.F.kg])'));
  await js(`clearInterval(__re);PESTI.guarda()`); await espera(300); di(await js(`return WK.ph==='free'&&$('pesAcc').hidden`), 'se guarda la caña');
  // el muro y el vado
  await js(`landAt(...ACEQUIA.l.en(39,-8))`); await espera(1200); await boton(); di(await hasta(`WK.ph==='muro'`, 1500), 'te sientas en el muro'); await espera(900); await boton();
  di(await hasta(`WK.ph==='free'`, 1500), 'y te levantas');
  di(await js(`const l=ACEQUIA.l;let ok=true;for(let v=-9;v<9;v+=.5)ok=ok&&canWalk(...l.en(76,v));return ok`), 'la acequia se cruza por la playa');
}
// la nave de las bobinas: cogerla con la pinza, subirla al camión, moverla de hueco y que el operario siga solo
async function nave() {
  await js(`PUENTE.llega()`); await espera(5000);
  di(await js(`return canWalk(R.x,R.z)&&getComputedStyle($('bPue')).display!=='none'`), 'el mapa deja dentro de la nave y sale el botón'); await js(`$('bPue').click()`);
  di(await hasta(`WK.ph==='puente'`, 2000), 'se sube al puente');
  await js(`window.__pil=setInterval(()=>{const S=PUENTE.S,o=S.tr>=0&&window.__hu||S.guia;if(!S.on||!o)return;const dx=o[0]-S.x,dz=o[1]-S.z,a=S.az,c=Math.cos(a),s=Math.sin(a),d=Math.hypot(dx,dz),k=S.y>4.4||d<.5?Math.min(1,d*.5):0;
    IN.L.y=d<.5?0:(c*dx+s*dz)/d*k;IN.L.x=d<.5?0:(-s*dx+c*dz)/d*k;S.sube=d<.25?-1:d<.6?0:1;
    if((S.cand>=0&&S.tr<0||S.tr>=0&&d<.4&&S.y<(window.__hu?__hu[2]+.15:PUENTE.P0+.2))&&!window.__pu){window.__pu=1;PUENTE.pulsa('coge',true);setTimeout(()=>window.__pu=0,700)}},50)`);
  di(await hasta('PUENTE.S.tr>=0', 45000), 'la pinza coge una bobina', await js(`return [PUENTE.S.x,PUENTE.S.y,PUENTE.S.z].join()`));
  di(await hasta('PUENTE.S.n===1', 90000) && await js(`return MUELLE.TRU[8].T2.some(t=>t.box>1000)`), 'y la sube al camión, que se va con ella');
  await js(`window.__c0=PUENTE.cuantas()`); di(await hasta('PUENTE.S.tr>=0', 45000), 'coge otra');
  await js(`{const i=PUENTE.HU.findIndex((h,i)=>PUENTE.vale(i));window.__hu=PUENTE.HU[i];window.__hi=i}`);
  di(await hasta('PUENTE.S.L[__hi]>=0&&PUENTE.S.tr<0', 60000) && await js('return PUENTE.cuantas()===__c0'), 'y la deja en otro hueco', await js(`return [PUENTE.S.x,PUENTE.S.y,PUENTE.S.z,__hu].join()`));
  await js(`clearInterval(__pil);window.__hu=null;IN.L.x=IN.L.y=0;PUENTE.S.sube=0;PUENTE.sal()`); await espera(400);
  di(await js(`return WK.ph==='free'&&canWalk(R.x,R.z)&&$('gruB').hidden`), 'al bajar, a pie en la nave');
  await js(`window.__c1=PUENTE.cuantas()`); di(await hasta('PUENTE.S.bot.f==="lleva"&&PUENTE.cuantas()<__c1', 60000), 'y el operario sigue solo');
}
// el circuito de drift: la puerta, la valla, el freno de mano, recto si no guías y cruzado si giras, el puente, el humo y un duelo de dos mangas (drift.js)
async function drift() {
  await hasta('!TELON.puesto()', 20000);
  await js(`setPh('free');landAt(1510.5,576.5);WK.cy=R.h=.17;IN.kb.KeyW=true`);
  di(await hasta('DRPISTA.PU.k>.9', 9000) && await hasta('DRPISTA.dentro(R.x,R.z)', 20000), 'la puerta se abre y se entra andando');
  await js(`landAt(1518,540);WK.cy=R.h=0;IN.kb.KeyW=true`); await espera(5000);
  di(!await js('IN.kb.KeyW=false;return DRPISTA.dentro(R.x,R.z)'), 'por la valla no se pasa');
  await js(`{const c=CAR=DRIFT.L[2],a=c.h-Math.PI/2;landAt(1535,585);R.x=c.x+Math.cos(a)*1.9;R.z=c.z+Math.sin(a)*1.9}`); await espera(500); await js('CAR=DRIFT.L[2];beginCar()');
  di(await hasta(`WK.ph==='drive'&&CAR.K.dft`, 12000), 'subirse al cupé del circuito');
  di(await hasta(`!$('bMano').hidden&&!$('bDrC').hidden`, 5000), 'salen FRENO DE MANO y COMPETIR');
  const enc = await js(`const a=$('bMano').getBoundingClientRect(),b=$('pGas').getBoundingClientRect(),x=a.left+a.width/2,y=a.top+a.height/2;
    return [document.elementFromPoint(x,y)?.id,b.width?a.bottom<=b.top+4&&Math.abs(x-b.left-b.width/2)<12:true]`);
  di(enc[0] === 'bMano' && enc[1], 'el freno de mano, encima del acelerador y sin nada que lo tape', enc.join());
  // sin tocar la dirección va recto, aunque venga cruzado de una curva
  await js(`{const q=DRPISTA.enEje(-58,0);Object.assign(CAR,{x:q[0],z:q[1],h:Math.atan2(DRPISTA.TG[40].z,DRPISTA.TG[40].x),v:8});CAR.vh=CAR.h;CAR.dw=0;window.__h0=CAR.h;IN.L.x=0;IN.R.gas=true}`);
  await espera(1500);
  const rec = await js(`return [Math.abs(CAR.df.be),Math.abs(angDiff(CAR.vh,__h0))]`); di(rec[0] < 0.03 && rec[1] < 0.03, 'con el gas a fondo y sin girar va recto', rec.map(v => v.toFixed(3)).join());
  await js(`IN.L.x=.9`); await espera(450);
  const g1 = await js('return CAR.df.be'); await js('IN.L.x=0'); await espera(1000);
  const g2 = await js('return CAR.df.be'); await js('IN.R.gas=false;CAR.v=0');
  await js(`IN.R.gas=true;IN.L.x=.9;{const q=DRPISTA.enEje(-58,0);Object.assign(CAR,{x:q[0],z:q[1],h:__h0,vh:__h0,v:9,dw:0})}`); await espera(450); const sin = await js('return CAR.df.be');
  await js(`{const q=DRPISTA.enEje(-58,0);Object.assign(CAR,{x:q[0],z:q[1],h:__h0,vh:__h0,v:9,dw:0});CAR.df=null;IN.btn.mano=true}`); await espera(450); const con = await js('return CAR.df.be');
  await js('IN.btn.mano=IN.R.gas=false;IN.L.x=0;CAR.v=0'); di(con > sin + 0.12, 'con el freno de mano se va más de atrás', [sin, con].map(v => v.toFixed(2)).join());
  di(g1 > 0.25 && Math.abs(g2) < 0.06, 'al girar se cruza y al soltar se endereza', [g1, g2].map(v => v.toFixed(2)).join());
  // un piloto con los mandos de verdad da la vuelta
  await js(`window.__hy=[99,-9];window.__cz=[];window.__pi=setInterval(()=>{const C=DRIFT.C,q=C.donde(CAR.x,CAR.z);if(!q||DRIFT.S.f!==2){IN.R.gas=IN.btn.jump=false;IN.L.x=0;return}
    const v=Math.abs(CAR.v),i=k=>((Math.floor((q[0]+k)/C.PASO))%C.M+C.M)%C.M,j=i(4+v*.55),dir=Math.atan2(C.SZ[j]-CAR.z,C.SX[j]-CAR.x);let vm=99;
    for(let m=0;m<30;m+=2){const c=Math.abs(C.SK[i(m)]);if(c>.01)vm=Math.min(vm,Math.sqrt(7/c+12*Math.max(0,m-3)))}
    IN.L.x=clamp(angDiff(CAR.vh,dir)*2.2,-1,1);IN.R.gas=v<vm;IN.btn.jump=v>vm*1.15;const k=C.SK[i(0)],be=CAR.df.be;__hy=[Math.min(__hy[0],CAR.y),Math.max(__hy[1],CAR.y)];
    if(v>7&&Math.abs(k)>.06&&Math.abs(C.SK[i(-6)])>.06)__cz.push(be*k>0&&Math.abs(be)>.3?1:0)},16)`);
  await js(`$('bDrC').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))`);
  di(await hasta('DRIFT.S.f===2&&DRIFT.RI.S.B.length===1', 9000), 'sale el duelo, uno contra uno');
  di(await hasta('DRIFT.S.f===3', 70000), 'primera manga entera', await js('return [DRIFT.S.f,DRIFT.S.pr|0].join()'));
  const cz = await js('return __cz.reduce((a,b)=>a+b,0)/__cz.length'); di(cz > 0.7, 'en las curvas va cruzado hacia donde giras', (cz * 100 | 0) + ' %');
  const hy = await js('return [__hy[0]-DRPISTA.Y,__hy[1]-DRPISTA.Y]'); di(hy[0] < 0.4 && hy[1] > 3.8, 'pasa por encima y por debajo del puente', hy.map(v => v.toFixed(1)).join(' · '));
  const p = await js('return [DRIFT.S.pts,DRIFT.S.el]'); di(p[0] > 800 && p[1] > 800, 'los dos suman puntos', p.join(' · '));
  di(await js('return DRHUMO.o.visible'), 'hay humo');
  di(await hasta('DRIFT.S.f===2&&DRIFT.S.m===1', 12000), 'y luego se cambian los puestos');
  // le das de lado: se tocan, lo mueves un poco, no pega saltos y vuelve a su trazada
  await espera(4500);
  await js(`clearInterval(__pi);IN.R.gas=IN.btn.jump=false;IN.L.x=0;{const b=DRIFT.RI.S.B[0],l=-Math.sign(b.d||1),h=b.h;window.__gn=CHOQUE.S.n;
    Object.assign(CAR,{x:b.x-Math.sin(h)*2.6*l,z:b.z+Math.cos(h)*2.6*l,h,v:Math.hypot(b.v,5),vh:h-l*Math.atan2(5,b.v),dw:0,y:b.y});
    window.__ch={mx:0,salto:0,dentro:0,ve:true,p:null};window.__ci=setInterval(()=>{const b=DRIFT.RI.S.B[0],q=__ch;if(!b||!b.g)return;const t=GAME.t;
      q.mx=Math.max(q.mx,Math.hypot(b.g.ox,b.g.oz));q.fin=Math.hypot(b.g.ox,b.g.oz);q.ve=q.ve&&b.c.m.g.visible;const k=CHOQUE.toca(CAR.x,CAR.z,CAR.h,b.x,b.z,b.h);
      if(k)q.dentro=Math.max(q.dentro,k.p);if(q.p&&t>q.t)q.salto=Math.max(q.salto,Math.hypot(b.x-q.p[0],b.z-q.p[1])/(t-q.t));if(!q.p||t>q.t){q.p=[b.x,b.z];q.t=t}},16)}`);
  await espera(700); await espera(5000);
  const ch = await js('clearInterval(__ci);return {...__ch,n:CHOQUE.S.n-__gn,p:0}');
  di(ch.n > 0 && ch.mx > 0.15 && ch.mx < 4.2 && ch.ve, 'se chocan, y el rival se mueve un poco', JSON.stringify(ch)); di(ch.salto < 32 && ch.dentro < 0.6, 'sin saltos ni meterse uno dentro del otro'); di(ch.fin < 0.35, 'y vuelve a su trazada');
  await js(`IN.R.gas=IN.btn.jump=false;IN.R.gas=IN.btn.jump=false;IN.L.x=0;CAR.v=0;setPh('free')`);
  di(await hasta('DRIFT.S.f===0', 4000), 'si te bajas, se acaba');
}
// la escuela de la playa de perros y el botón de bajar, siempre arriba a la izquierda (escuela.js y bajar.js)
async function escuela() {
  await hasta('!TELON.puesto()', 20000);
  await js(`landAt(...PERROS.sitio(-14,PERROS.hasta(-14,0)-15))`);
  di(await hasta('ESCUELA.S.hecho', 30000), 'llegan las monitoras y los niños');
  di(await js(`return ESCUELA.S.F.filter(f=>f.p.moni).length===3&&['surf','kayak','sup'].every(q=>ESCUELA.S.F.some(f=>!f.p.moni&&f.p.que===q))`),
    'surf, kayak y paddle surf, cada uno con su monitora');
  await js(`window.__es=ESCUELA.S.F.map(f=>[f.x,f.z]);window.__al=[9,0];window.__pi=setInterval(()=>{const y=ESCUELA.S.F.find(f=>f.p.que==='surf').h.b.Head.getWorldPosition(V3()).y;
    __al=[Math.min(__al[0],y),Math.max(__al[1],y)]},100)`); await espera(18000);
  di(await js('clearInterval(__pi);return __al[1]-__al[0]>.7'), 'la del surf se tumba y se pone de pie', await js('return __al.map(v=>v.toFixed(2)).join()'));
  di(await js(`return ESCUELA.S.F.every((f,i)=>Number.isFinite(f.x+f.z+f.a)&&(f.p.que!=='sup'||Math.hypot(f.x-__es[i][0],f.z-__es[i][1])>2))`), 'los del paddle surf avanzan');
  const sitio = () => js(`const b=$('bExit'),r=b.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return [r.x|0,r.y|0,e===b]`);
  for (const [n, k] of [['la moto de motocross', 'MOTOX.L[0]'], ['el cupé de drift', 'DRIFT.L[2]']]) {
    await js(`const c=CAR=${k},a=c.h-Math.PI/2;landAt(c.x,c.z);R.x=c.x+Math.cos(a)*1.9;R.z=c.z+Math.sin(a)*1.9`); await espera(700); await js(`CAR=${k};beginCar()`);
    await hasta(`WK.ph==='drive'`, 12000); await espera(700);
    const [x, y, e] = await sitio(); di(x < 60 && y < 200 && e, 'bajar, arriba a la izquierda: ' + n, [x, y, e].join());
    await js(`CAR.v=0;setPh('free')`); await espera(300);
  }
}
async function senda() {   // la bici de montaña (bici.js): se coge arriba, baja, salta, se cae, se levanta y se deja
  await js('landAt(BICI.PU.x + 1, BICI.PU.z + 1)');
  await hasta('document.getElementById("bBic").style.display === "block"', 9000);
  await js('document.getElementById("bBic").click()');
  await js('IN.btn.gas = true');
  await espera(5000);
  const a = await js('const k = BICI.S.k; return [WK.ph, MONTE.donde(k.x - MONTE.X, k.z - MONTE.Z), k.v]');
  di(a[0] === 'bici' && a[1] > 22 && a[2] > 2, 'la bici baja por la senda', String(a));
  await js('IN.btn.caba = true');
  await espera(500);
  await js('IN.btn.caba = false; window.__vu = 0; window.__iv = setInterval(() => { __vu = Math.max(__vu, BICI.S.k.air); }, 10)');
  await espera(900);
  const v = await js('clearInterval(__iv); return __vu');
  di(v > 0.2, 'con impulso salta', String(v));
  await js('IN.btn.gas = false; IN.btn.jump = true');
  await espera(2500);
  const f = await js('return BICI.S.k.v');
  di(Math.abs(f) < 0.5, 'frena cuesta abajo', String(f));
  await js('IN.btn.jump = false; IN.btn.exit = true');
  await espera(300);
  await js('IN.btn.exit = false');
  await espera(300);
  const s = await js('return [WK.ph, BICI.S.on, trick.position.y, inner.position.y]');
  await js('document.getElementById("bBic").click()');   // la suelta está al lado: se coge otra vez, y abajo del todo vuelve a la playa
  await espera(300);
  await js('const q = MONTE.punto(MONTE.LARGO - 3); Object.assign(BICI.S.k, { x: q[0] + MONTE.X, z: q[1] + MONTE.Z, wd: null })');
  await espera(800);
  const p = await js('return [WK.ph, Math.hypot(R.x - BICI.PU.x, R.z - BICI.PU.z)]');
  di(p[0] === 'free' && p[1] < 4, 'al final de la senda vuelve a la playa', String(p));
  di(s[0] === 'free' && !s[1] && s[2] === 0.9 && s[3] === -0.9, 'se baja y vuelve a andar', String(s));
}
const TROZOS = { senda, escuela, drift, nave, espigon, paramotor, muelle, mandos, minis, negras, rocas, winch, espigones, buggys, motos, padel, pico, vuelve, puerto };
return empieza();
}
async function mitades() {
  const otra = await chrome.pagina(); if (MOVIL) await otra.movil(hay('--iphone')); else await otra.cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await Promise.all([pag, otra].map((p, i) => partida(p, i + 1).catch(e => di(false, `la mitad ${i + 1} se ha parado`, e.message.split('\n')[0]))));
}

// con conexión lenta se puede entrar a jugar antes de que llegue el último archivo: no puede dar error
async function lento() {
  // pantalla pequeña: aquí solo importa que cargue y arranque, y así se dibuja mucho más rápido
  const L = readFileSync(join(RAIZ, 'index.html'), 'utf8').match(/for \(const \w+ of \[([^\]]+)\]/)[1].match(/'([^']+)'/g).map(s => s.slice(1, -1)), solo = process.argv[process.argv.indexOf('--lento') + 1];
  const [parte, partes] = (process.argv[process.argv.indexOf('--parte') + 1].match(/^\d+\/\d+$/)?.[0] || '1/1').split('/').map(Number);
  const cola = (solo?.endsWith('.js') ? [solo] : L.slice(L.indexOf('juego.js') + 1)).filter((_, i) => i % partes === parte - 1);
  // tres a la vez, en pestañas del mismo Chrome y cada una con su servidor: cada una retiene su archivo
  await Promise.all([0, 1, 2].slice(0, cola.length).map(async k => {
    const s = k ? await sirve({ puerto: 0 }) : servidor, p = k ? await chrome.pagina() : pag;
    await p.cdp('Emulation.setDeviceMetricsOverride', { width: 320, height: 180, deviceScaleFactor: 1, mobile: false });
    while (cola.length) {
      const f = cola.shift(); s.retiene(f); await p.abre(s.puerto);
      const puede = await p.hasta(`document.getElementById('go')&&!document.getElementById('go').disabled&&typeof document.getElementById('go').onclick==='function'`, 60000);
      if (puede) await p.entra(); await espera(1500); s.suelta();
      const llega = await p.hasta(`window.__RCG&&window.__game&&document.readyState==='complete'&&GAME.t>0`, 60000); if (llega && !await p.js('return GAME.running')) await p.entra();
      const anda = llega && await p.hasta('GAME.running&&GAME.t>0.5', 15000); await espera(800);
      di(anda && !p.errores.length, `${f} llega tarde`, [anda ? '' : 'el juego no arranca', ...p.unicos()].filter(Boolean).join(' · '));
    }
    if (k) s.cierra();
  }));
}

// un personaje que no acaba de descargarse, o que falla al montarlo, no puede dejar el botón JUGAR apagado para siempre
async function colgado() {
  const carga = async (n, f, veces, romper, espero) => {
    if (f) servidor.retiene(f, veces); await abre(); await hasta(`typeof loadGLB==='function'`, 20000);
    await js(`loadGLB.tope=2500;${romper}`);
    const bien = await hasta(espero, 30000); if (f) servidor.suelta();
    di(bien, n, bien ? '' : await js(`return document.getElementById('loadLine').textContent`));
  };
  const go = `!document.getElementById('go').disabled&&typeof document.getElementById('go').onclick==='function'`, dice = t => `document.getElementById('loadLine').textContent.includes('${t}')`;
  // un archivo del principio que tarda: sin errores en rojo, con aviso y botón, y luego arranca solo
  servidor.retiene('calles.js'); await abre(); await hasta(`document.getElementById('loadPct')&&window.AVANCE`, 10000); await js('AVANCE.tope=2500');
  di(await hasta(`document.querySelector('#loadAy button')`, 9000), 'un archivo no llega: lo dice y deja reintentar'); await espera(5000);
  di(!errores.length && !await js(`return document.getElementById('err').textContent`), 'y mientras espera no salen errores', unicos().join(' · '));
  servidor.suelta(); di(await hasta(go, 60000), 'cuando llega, sigue solo');
  await carga('personaje colgado una vez: se pide otra vez', 'rider2.glb', 1, '', `${go}&&${dice('Personajes listos')}`);
  await carga('personaje colgado del todo: se juega con el otro', 'rider2.glb', Infinity, '', `${go}&&${dice('No han cargado todos')}`);
  await entra(); di(await hasta('GAME.running&&GAME.t>0.5', 15000), 'y se puede jugar');
  await carga('si falla al montarlos, avisa y deja reintentar', 'banista.glb', 1, `T.SkeletonUtils.clone=()=>{throw new Error('de prueba')}`, `document.querySelector('#loadLine button')||${go}`);
}

try { await (hay('--colgado') ? colgado() : hay('--lento') ? lento() : hay('--solo') || hay('--fila') || hay('--pasos') ? partida(pag) : mitades()); } catch (e) { di(false, 'la prueba se ha parado', e.message.split('\n')[0]); }
console.log(`\n${cuantosFallos() ? 'HAY FALLOS: no lo publiques así' : 'TODO BIEN'}`);
await chrome.cierra(); servidor.cierra(); process.exit(cuantosFallos() ? 1 : 0);
