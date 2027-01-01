'use strict';
// =====================================================================================
//  LAS FICHAS: cada cosa a la que te subes cuenta aquí lo suyo, y el resto del juego pregunta a la ficha en vez de preguntar «¿va en kayak?».
//  La ficha la apunta el archivo de la actividad, al final: ACT.kayak = { … }. El nombre es el valor de WK.ph.
//  Tienen ficha todas: conducir (drive), pasajero (pass), camilla (sled), nadar (nado), kayak, velero (ketch), barca de pesca (pesca),
//  barca de buceo (bbuc), buceo (buzo) y barca de wake (boat). No la tienen ir a pie (free), el pantalán (pier) ni lo que se hace solo:
//  subirse, recoger el material, lanzar la cometa… Cómo se hace una: docs/RECETAS.md.
//  Donde pone «o función», vale un valor fijo o una función que lo devuelve.
//
//    paso(dt)    moverse (obligatorio)
//    pon(t)      colocar el cuerpo. Sin ella, va de pie donde diga R
//    cam         a qué distancia va la cámara de a pie (o función), y camAgua: true para que no se meta bajo las olas (o función)
//    ojos()      a qué altura mira esa cámara. Con cámara propia no hace falta ninguna de las tres
//    camara(dt)  si lleva la suya propia, esta la coloca entera
//    mando       qué pone en el círculo izquierdo (texto o función). Vacío, nada; sin ella, ANDAR
//    bajar       qué pone en el botón de bajar, si usa el de siempre (texto o función)
//    pasajero    true si te llevan: no tienes mandos
//    accion      qué pone en el botón de acción (si no, CORRER)
//    marcador()  escribe el marcador de arriba a la izquierda
//    musica      de qué estilo suena (o función)
//    solo()      true mientras va sola una animación: sale el botón SALTAR (pasa.js)
//    sinMaterial true si ahí no pueden traerte el material (recoge.js)
// =====================================================================================
const ACT = {}, ficha = () => ACT[WK.ph];
const actTexto = v => typeof v === 'function' ? v() : v;
const kmh = v => { $('spd').innerHTML = `${(v * 3.6).toFixed(0)}<em>KM/H</em>`; }, puntos = () => { $('score').textContent = R.score.toLocaleString('es-ES'); };
// lo que comparten casi todos los marcadores: qué estás haciendo y dónde
const marca = (que, sitio) => { $('sail').textContent = que; $('sail').className = ''; $('place').textContent = sitio || zoneName(R.x, R.z); };
