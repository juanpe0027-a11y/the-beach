'use strict';
// =====================================================================================
//  LAS FICHAS: cada cosa a la que te subes cuenta aquí lo suyo, y el resto del juego pregunta a la ficha en vez de preguntar «¿va en kayak?».
//  La ficha la apunta el archivo de la actividad, al final: ACT.kayak = { … }. El nombre es el valor de WK.ph.
//  Ya tienen ficha: kayak, velero (ketch), barca de pesca (pesca), barca de buceo (bbuc) y buceo (buzo). Lo demás sigue como siempre
//  (WK.ph === '…') y se irá pasando de una en una. Cómo se hace una: docs/RECETAS.md.
//
//    paso(dt)    moverse (obligatorio)
//    pon(t)      colocar el cuerpo. Sin ella, va de pie donde diga R
//    cam         a qué distancia va la cámara de a pie, y camAgua: true para que no se meta bajo las olas. Con cámara propia no hacen falta
//    mando       qué pone en el círculo izquierdo (texto o función)
//    bajar       qué pone en el botón de bajar, si usa el de siempre
//    accion      qué pone en el botón de acción (si no, CORRER)
//    marcador()  escribe el marcador de arriba a la izquierda
//    musica      de qué estilo suena
// =====================================================================================
const ACT = {}, ficha = () => ACT[WK.ph];
const actTexto = v => typeof v === 'function' ? v() : v;
// lo que comparten casi todos los marcadores: qué estás haciendo y dónde
const marca = (que, sitio) => { $('sail').textContent = que; $('sail').className = ''; $('place').textContent = sitio || zoneName(R.x, R.z); };
