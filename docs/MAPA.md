# Mapa del código

> Lo escribe `node pruebas/revisar.mjs`. No lo edites a mano.

Los archivos van en el orden en que se cargan. «Lo usan» dice a quién puedes romper si cambias algo.

## iconos.js

LOS ICONOS: un solo juego de dibujos, todos con el mismo trazo, en lugar de emojis (que en cada móvil salen distintos). Se usan por su nombre: ICO.svg('kite') da el dibujo para meterlo en una página; ICO.pon(el, 'kite', 'Kite') lo pone en un botón con su…

- Ofrece: `ICO` (26)
- Lo usan: papel.js, mortales.js, inicio.js, notas.js, viaje.js, palanca-agua.js, buceo.js, menus.js, mandos.js, futbol-mando.js, tenis.js, voley.js, minigolf.js, basquet.js, gruas.js, fusil-captura.js, equipo.js, partida.js, remolques.js, motocross.js, salida.js, pasa.js, destinos.js, aprender.js, trepador.js, mejoras/mapa.js
- Depende de: nada

## mapa.js (datos generados: no leer ni editar)

- Ofrece: `MAPA_DATA` (1)
- Lo usan: escenario.js
- Depende de: nada

## siles.js (datos generados: no leer ni editar)

- Ofrece: `SILES` (3)
- Lo usan: escenario.js, nautico.js, club-dibujo.js
- Depende de: nada

## pista-trazado.js

EL TRAZADO DEL CIRCUITO DE BUGGYS (39.669390, -0.206728, en el claro de la desembocadura): por dónde va y qué relieve tiene. Se carga antes que escenario.js porque groundH le suma TRAZO.alto: así saltan por él todos los vehículos y se anda por encima. Lo que…

- Ofrece: `TRAZO` (12)
- Lo usan: escenario.js, calles.js, casas-puerto.js, tierra.js, jeep.js, estado.js, pista.js, buggys.js, crono.js, motocross.js, rivales.js, aprender.js
- Depende de: nada

## minimotos-trazado.js

EL CIRCUITO DE MINIMOTOS, por las calles cortadas del Puerto (la plaza de los ficus y las cuatro calles de alrededor): por dónde va, qué altura tiene, dónde están las vallas y por dónde se puede cruzar. Va antes que calles.js, que le pide el suelo (alto) y las…

- Ofrece: `MCIR` (10)
- Lo usan: calles.js, aparcamiento.js, minimotos-calles.js, casas-puerto.js, tierra.js, andar.js, calleja.js, estado.js, minimotos-carrera.js, rivales.js
- Depende de: nada

## escenario.js

ESCENARIO: cielo, luz, agua y piezas básicas. La tierra (playas, edificios, puertos) está en tierra.js, hecha con el mapa real (mapa.js). Todo en metros, a escala 1:1: la costa corre a lo largo de X, el mar está en -Z y la tierra en +Z. +X = sur (Pantalán), -X…

- Ofrece: `clamp` (187), `T` (179), `lerp` (155), `V3` (144), `TAU` (143), `MAT` (124), `groundH` (113), `camera` (110), `IS_MOBILE` (107), `smooth` (105), `scene` (93), `canvasTex` (89), `$` (64), `G_` (53), `UP` (48), `groundC` (43), `surfaceH` (34), `FLOJO` (26), `TERR` (22), `marAt` (18), `renderer` (18), `shoreZ` (17), `U` (14), `MAR` (11), `rnd` (11) y 28 más
- Lo usan: faro.js, vias.js, vias-dibujo.js, calles.js, casas.js, club.js, paseo.js, aparcamiento.js, canet.js, minigolf-campo.js, minigolf-dibujo.js, finca.js, complejo.js, rotondas.js, centro.js, esquina.js, minimotos-calles.js, plazas.js, avenida.js, fachadas.js, caminos.js, fincas.js, espigon.js, escolleras.js, acequia.js, tierra.js, espigon-dibujo.js, borde.js, nautico.js, club-dibujo.js, humano.js, pelo.js, actividades.js, mareo.js, andar.js, vuelco.js, toque.js, jeep.js, moto.js, surf.js, efoil.js, estela.js, olas.js, surfeo.js, base.js, rescate.js, voces.js, motores.js, torre.js, puesto.js, socorro.js, ambulancia.js, salvamento.js, pantalan.js, policia.js, quad.js, apoyo.js, coches.js, formas.js, cupe.js, control.js, trafico.js, malabares.js, plataformas.js, acuaticas.js, bar.js, nado.js, sentarse.js, vallas.js, salto-pie.js, cucana.js, publico.js, acequia-dibujo.js, barcos.js, papel.js, pelea.js, chicas.js, viento.js, material.js, cometas.js, arnes.js, estado.js, pico.js, controles.js, saltos.js, trucos.js, rueda.js, circulo.js, tabla-fuera.js, desenganchado.js, impulso.js, rumbo.js, fisica.js, postura.js, mortales.js, camara.js, minimapa.js, sonido.js, inicio.js, sala.js, notas.js, juego.js, mapa-lejos.js, viaje.js, wake-agua.js, wake-tabla.js, wake-postura.js, wake-efectos.js, wake-mandos.js, wake.js, kayak.js, velero.js, fiesta.js, pesca.js, pesca-tierra.js, fondo.js, buceo.js, kiters.js, coge-cometa.js, gente.js, compartir.js, recoge.js, musica.js, menus.js, mandos.js, futbol-campo.js, futbol.js, futbol-figuras.js, futbol-sala.js, futbol-mando.js, tenis.js, perros.js, manada.js, escuela.js, voley.js, minigolf.js, basquet.js, pista.js, camiseta.js, buggys-modelo.js, buggys.js, crono.js, camion-modelo.js, muelle.js, astillero.js, practicos.js, carpas.js, gruas-modelo.js, carga.js, gruas.js, carretillas-modelo.js, carretillas.js, carretillas-aparca.js, nave-modelo.js, nave.js, varadero-modelo.js, varadero.js, skate-figura.js, skate-fisica.js, skate.js, paseantes.js, estibadores.js, venta.js, pareja.js, apnea.js, fusil.js, fusil-captura.js, ancla.js, tubos.js, electrico-modelo.js, electrico.js, puertas.js, equipo.js, anfora.js, avioneta.js, bots.js, rescate-partida.js, rescate-luz.js, partida.js, tren-modelo.js, horno-modelo.js, muelle-nuevo.js, horno-gente.js, horno-oficio.js, muelle-puerta.js, muelle-tren.js, horno.js, zodiac.js, remolques.js, arrastre.js, motocross-modelo.js, motocross.js, rampa.js, aparcados.js, minimotos-modelo.js, minimotos-carrera.js, alturas.js, paramotor-modelo.js, paramotor.js, cetaceos-modelo.js, cetaceos.js, rivales.js, salida.js, pasa.js, destinos.js, aprender.js, drift-humo.js, drift-modelo.js, drift-pista.js, drift-choque.js, drift.js, motillo-modelo.js, rocas.js, trepador-modelo.js, escarabajo-modelo.js, trepador.js, bajar.js, cacos-rutas.js, cacos-gente.js, cacos.js, cacos-cine.js, cacos-choque.js, cacos-bots.js, rescate-motos.js, mercante-barco.js, mercante.js, mercante-cine.js, mercante-bots.js, mejoras/graficos.js, mejoras/coches.js, mejoras/vehiculos.js, mejoras/todoterreno.js, mejoras/agua.js, mejoras/personas.js, mejoras/pasos.js, mejoras/plantas.js, mejoras/rejas.js, mejoras/fluidez.js, mejoras/nitidez.js, mejoras/mapa.js, mejoras/previa.js, mejoras/memoria.js, mejoras/lejanos.js, mejoras/ligero.js, furgos-chapa.js, furgos.js, arranque.js
- Depende de: estado.js, mapa.js, siles.js, pista-trazado.js

## urbe.js (datos generados: no leer ni editar)

- Ofrece: `URBE_DATA` (3)
- Lo usan: vias.js, calles.js, nautico.js
- Depende de: nada

## rutas.js (datos generados: no leer ni editar)

- Ofrece: `RUTAS` (3)
- Lo usan: calles.js, trafico.js, paseantes.js
- Depende de: nada

## faro.js

EL FARO DE CANET, a partir de la foto que mandó el usuario: torre redonda de piedra clara, alta y estrecha, con sus cuatro ventanitas en fila, el anillo de abajo, el balcón sobre ménsulas con su barandilla y la linterna negra de cúpula roja con veleta. La casa…

- Ofrece: `FARO` (2)
- Lo usan: calles.js, tierra.js
- Depende de: escenario.js, tierra.js

## vias.js

LA CARRETERA DE DOS ALTURAS (de la rotonda del Náutico hacia dentro) Y EL CAMINO DEL MAR (del Puerto a Canet): el suelo y los árboles. Arriba, pegada a las casas, la calle de Canet; abajo, pegada al bosque, la que va al Puerto. Entre las dos, un talud de…

- Ofrece: `VIAS` (5)
- Lo usan: vias-dibujo.js, calles.js, tierra.js, acequia-dibujo.js, mejoras/plantas.js
- Depende de: escenario.js, urbe.js

## vias-dibujo.js

LA CARRETERA DE DOS ALTURAS, dibujada: el asfalto nuevo, el talud de tierra, los bordillos, las rayas y la isleta de la rotonda del Náutico. Las medidas y las alturas están en vias.js. pon() la llama calles.js con su asfalto, para que lo nuevo y lo viejo sean…

- Ofrece: `VIADIB` (1)
- Lo usan: calles.js
- Depende de: vias.js, escenario.js, calles.js, tierra.js

## calles.js

LA CALLE: calzadas, aceras, los dos paseos marítimos, tapias, piscinas, coches aparcados y terrazas, con sus medidas reales (urbe.js). Va antes de tierra.js: el suelo sube en las aceras y las tapias y los coches paran a quien anda y conduce. cuadrícula de 1 m:…

- Ofrece: `URB` (33), `gH0` (16), `enAuto` (6), `urbSolid` (6), `nearAcc` (2), `buildCalles` (1), `updateCalles` (1)
- Lo usan: vias-dibujo.js, casas.js, club.js, paseo.js, aparcamiento.js, canet.js, minigolf-dibujo.js, finca.js, complejo.js, rotondas.js, centro.js, minimotos-calles.js, plazas.js, avenida.js, caminos.js, fincas.js, tierra.js, borde.js, nautico.js, club-dibujo.js, andar.js, vuelco.js, jeep.js, calleja.js, motores.js, salvamento.js, trafico.js, vallas.js, juego.js, recoge.js, tenis.js, voley.js, buggys.js, skate-fisica.js, paseantes.js, motocross.js, aparcados.js, cacos.js, cacos-bots.js, mejoras/coches.js, furgos.js
- Depende de: urbe.js, escenario.js, vias.js, minimotos-trazado.js, pista-trazado.js, aparcamiento.js, paseo.js, tierra.js, canet.js, vias-dibujo.js, fincas.js, centro.js, faro.js, caminos.js, rutas.js, minimotos-calles.js, fachadas.js

## casas-datos.js (datos generados: no leer ni editar)

- Ofrece: `CASAS_DATA` (1)
- Lo usan: casas.js
- Depende de: nada

## casas.js

LAS CASAS DEL INTERIOR DE CANET: en mapa.js solo estaban los edificios altos y los de cerca de la playa. Aquí se suman las casas, los adosados y los bajos que faltaban (casas-datos.js), con su contorno, sus plantas y su tejado de verdad. tierra.js las levanta…

- Ofrece: `CASAS` (9)
- Lo usan: centro.js, esquina.js, minimotos-calles.js, muelle-plano.js, casas-puerto.js, fachadas.js, tierra.js, borde.js, alturas.js
- Depende de: casas-datos.js, calles.js, escenario.js

## club.js

EL RECINTO DEL NÁUTICO: por dónde va el muro y dónde están las puertas (siempre abiertas), y el suelo de dentro, llano hasta el muro. Sacado de la foto aérea y de las capturas de Juanpe. Va después de calles.js y antes de tierra.js: aquí se nivela el relieve y…

- Ofrece: `CLUB` (3)
- Lo usan: escolleras.js, tierra.js, club-dibujo.js
- Depende de: escenario.js, calles.js

## paseo.js

EL PASEO DEL PANTALÁN: sale de la última rotonda y va por encima de la escollera hasta el Pantalán, sacado de las fotos de satélite de Juanpe. Gradas de entrada, rampa, jardineras con palmeras, seis pérgolas de lamas, chiringuito (sin nombre), sombrillas de…

- Ofrece: `PASEO` (9)
- Lo usan: calles.js, escolleras.js, tierra.js, estado.js, viaje.js, voley.js, skate-fisica.js, skate.js, paseantes.js
- Depende de: escenario.js, calles.js, tierra.js, aparcamiento.js

## aparcamiento.js

EL PARKING DE LA AVENIDA DEL PUERTO (39.665786, -0.208043): la isleta de asfalto con sus plazas en diagonal, como en la foto aérea, y lo que hay aparcado: autocaravanas, campers tipo furgón y coches. Modelos hechos aquí, sin marcas. Y los otros dos parkings:…

- Ofrece: `APARCA` (13)
- Lo usan: calles.js, paseo.js, canet.js, finca.js, complejo.js, rotondas.js, centro.js, plazas.js, avenida.js, tenis.js, venta.js, furgos-chapa.js, furgos.js
- Depende de: escenario.js, calles.js, minimotos-trazado.js, tierra.js, plazas.js

## canet.js

EL PASEO DE CANET, sacado de las fotos de satélite de Juanpe y de la foto aérea del IGN: palmeras y adelfas en flor en sus alcorques, el murete con el seto, los puestos blancos, el edificio blanco con sus dos casetas y su explanada gris, el parking de los…

- Ofrece: `CANET` (4)
- Lo usan: calles.js, fincas.js, tierra.js, alturas.js
- Depende de: aparcamiento.js, calles.js, escenario.js, tierra.js

## minigolf-campo.js

EL MINIGOLF, los nueve hoyos y cómo rueda la bola. Aquí no se dibuja nada (minigolf-dibujo.js) ni se manda nada (minigolf.js). Está en el claro que hay tierra adentro del circuito de buggys. La bola rueda igual en todos los móviles: a pasos fijos de 1/240 s.…

- Ofrece: `GOLF` (3)
- Lo usan: minigolf-dibujo.js, estado.js, minigolf.js
- Depende de: escenario.js

## minigolf-dibujo.js

EL MINIGOLF, lo que se ve: el solar con su valla, la taquilla, los nueve hoyos con sus bordes de colores y sus cosas (la cueva, el molino, las boyas, el looping, el volcán, el embarcadero). Por dónde rueda la bola está en minigolf-campo.js; el juego, en…

- Ofrece: `GOLFD` (2)
- Lo usan: tierra.js, minigolf.js
- Depende de: minigolf-campo.js, escenario.js, tierra.js, calles.js

## finca.js

LA FINCA LARGA de la entrada de la playa y sus bares, sin nombres: la pizzería de la esquina con su tarima y sus cortinas, el bar blanco de los paneles negros, la terraza negra de madera y la pérgola blanca del final. tierra.js levanta las paredes (son cinco…

- Ofrece: `FINCA` (2)
- Lo usan: avenida.js, tierra.js
- Depende de: escenario.js, tierra.js, calles.js, aparcamiento.js

## complejo.js

EL COMPLEJO de las fincas de la avenida: la piscina con su césped y sus sombrillas, la pista azul de tenis, la de básquet, la verde de fútbol sala, la zona de columpios y los setos de alrededor, cada cosa donde está de verdad. Va antes de avenida.js, que le…

- Ofrece: `COMPLEJO` (7)
- Lo usan: avenida.js, nado.js, barcos.js, juego.js, tenis.js, basquet.js, apnea.js
- Depende de: calles.js, estado.js, escenario.js, aparcamiento.js, tierra.js, andar.js, barcos.js, viaje.js, nado.js

## rotondas.js

LAS DOS ROTONDAS DEL PUERTO Y LA FURGONETA DEL SURFISTA · la del control: mosaico blanco de trozos, grava, seto en herradura y un montículo de piedra blanca (las dos palmeras, en tierra.js) · la de cerca del espigón: cantos, mosaico de olas y el ancla vieja…

- Ofrece: `ROTONDAS` (3)
- Lo usan: centro.js, plazas.js, juego.js
- Depende de: escenario.js, calles.js, tierra.js, aparcamiento.js, surf.js, postura.js, puesto.js, material.js

## centro.js

EL CENTRO DE CANET, medido sobre la foto aérea del IGN y mirando la calle: la rotonda grande de las palmeras, la chica del suelo verde, la gasolinera con su tienda y sus lavaderos, el supermercado con sus marquesinas, las terrazas de los restaurantes, el hotel…

- Ofrece: `CENTRO` (7)
- Lo usan: calles.js, esquina.js, minimotos-calles.js, plazas.js, fincas.js, tierra.js, alturas.js
- Depende de: calles.js, escenario.js, casas.js, aparcamiento.js, tierra.js, rotondas.js

## esquina.js

EL BAR DE LA ESQUINA DEL PASEO DE CANET y las tres casas blancas que tiene detrás, junto al parking de los árboles. Medido sobre la foto aérea y mirando la calle: pérgola de madera oscura con toldos claros, mesas de mantel blanco y sillas negras, el muro gris…

- Ofrece: `ESQUINA` (1)
- Lo usan: plazas.js
- Depende de: centro.js, escenario.js, casas.js, tierra.js

## minimotos-calles.js

LAS CALLES CORTADAS PARA LAS MINIMOTOS, lo que se ve: el asfalto nuevo con sus pasos de cebra, las vallas, las balas de paja y los neumáticos de las curvas, las calles cerradas, el público, el arco de salida con su semáforo, el parque con el furgón, la plaza…

- Ofrece: `CALLEMOTO` (5)
- Lo usan: calles.js, plazas.js, fachadas.js, tierra.js, minimotos-carrera.js
- Depende de: minimotos-trazado.js, escenario.js, calles.js, casas.js, tierra.js, centro.js

## muelle-plano.js

EL MUELLE DE TIERRA ADENTRO, el plano: el trozo de puerto que hay detrás de la dársena, con sus rotondas, sus naves y la vía del tren. Aquí solo hay medidas (sacadas de la ortofoto del IGN); el suelo y las naves los pone muelle-nuevo.js, y la vía y la puerta,…

- Ofrece: `PLANOM` (6)
- Lo usan: tierra.js, borde.js, muelle.js, muelle-nuevo.js, muelle-puerta.js, muelle-tren.js
- Depende de: casas.js

## casas-puerto-datos.js

Los edificios que faltaban en el Puerto y en Canet, con sus tejados. Generado con trabajo/mapa/casas214.py: no se edita a mano. Fuentes: Dirección General del Catastro; color de las tejas, ortofoto PNOA © IGN.

- Ofrece: `CASASP_DATA` (1)
- Lo usan: casas-puerto.js
- Depende de: nada

## casas-puerto.js

LOS EDIFICIOS QUE FALTABAN: las casas de pueblo del Puerto tierra adentro, las del lado de Almardà, las dos fincas curvas de Canet y las naves sueltas (casas-puerto-datos.js, del Catastro y de la foto aérea). Van detrás de todos los demás, para que ninguno…

- Ofrece: `CASASP` (4)
- Lo usan: fachadas.js, tierra.js, alturas.js, drift-pista.js
- Depende de: casas.js, minimotos-trazado.js, pista-trazado.js, casas-puerto-datos.js

## plazas.js

LA AVENIDA DEL PUERTO, de las fincas del complejo al parque: los bares de los bajos con sus terrazas, el restaurante rojo, la plaza de las velas con sus juegos, los quioscos del paseo, el restaurante de las carpas y las calles de alrededor del complejo. Ningún…

- Ofrece: `PLAZAS` (4)
- Lo usan: aparcamiento.js, avenida.js, tierra.js, alturas.js
- Depende de: minimotos-calles.js, escenario.js, calles.js, aparcamiento.js, tierra.js, fachadas.js, rotondas.js, centro.js, esquina.js

## paramotor-campo.js

LA EXPLANADA DE LOS PARAMOTORES: dónde está, dónde va aparcado cada uno y dónde no puede crecer nada (tierra.js lo pregunta). Está en el campo de tierra que hay detrás del minigolf, junto al cruce de caminos. Se despega hacia el mar. El dibujo (la tierra…

- Ofrece: `CAMPOV` (3)
- Lo usan: tierra.js, estado.js, paramotor.js
- Depende de: nada

## rocas-campo.js

EL CAMPO DE ROCAS, donde trepan los todoterrenos: dónde está, por dónde va el camino y dónde no puede crecer nada (tierra.js lo pregunta). Está en el descampado de detrás del minigolf, hacia el mar de los paramotores. Las piedras y lo que se ve las hace…

- Ofrece: `ROCAM` (3)
- Lo usan: tierra.js, rocas.js, trepador.js
- Depende de: nada

## avenida.js

LA AVENIDA y lo que rodea a los dos parkings: el bar azul de la esquina, la casa salmón con su tapia, el edificio blanco, las casas bajas, el mural, el parque de la fuente, las vallas del tenis y cómo es cada finca (FIN, por su número en tierra.js). Todo hecho…

- Ofrece: `AVENIDA` (3)
- Lo usan: fachadas.js, tierra.js, tenis.js
- Depende de: finca.js, plazas.js, escenario.js, calles.js, complejo.js, caminos.js, fincas.js, tierra.js, aparcamiento.js

## fachadas-datos.js

LOS COLORES DE TODAS LAS FINCAS, de Canet al Puerto, que fachadas.js reparte por los edificios: [números en CASAS.B, pared, barandilla, toldos, cuántos de cada siete]. Los de las que se ven desde alguna calle están mirados uno a uno al pie de la finca; las que…

- Ofrece: `COLORES` (1), `MIRADAS` (1)
- Lo usan: fachadas.js
- Depende de: nada

## bares-calle.js

LOS BARES DE LAS CALLES DE DENTRO, del Puerto y de Canet, que plazas.js dibuja con los suyos: cada uno en su fachada y con los colores que tiene de verdad. Sin sus nombres: solo lo que son. [fachada, de u, a u, rótulo, [pared, zócalo, marco, cartel, letra],…

- Ofrece: `BARESC` (1)
- Lo usan: fachadas.js
- Depende de: nada

## fachadas.js

LA FACHADA DE CADA EDIFICIO: de qué color es y qué lleva, mirando la calle. FIN (avenida.js) dice el tipo de pared (kind, los de tierra.js), las barandillas y los toldos; aquí se añade col, el color de verdad de esa finca, que tiñe la pared. · VISTAS: las…

- Ofrece: `FACHADAS` (2)
- Lo usan: calles.js, plazas.js
- Depende de: avenida.js, casas.js, escenario.js, bares-calle.js, casas-puerto.js, fachadas-datos.js, minimotos-calles.js

## caminos.js

LOS CAMINOS, LAS PISTAS Y LOS PARQUES de dentro de los barrios: los paseos peatonales entre fincas, las sendas de los pinares, las piscinas que faltaban, las pistas de tenis, de básquet y de futbito de las urbanizaciones, con su red y su valla, los bancos y…

- Ofrece: `CAMINOS` (3)
- Lo usan: calles.js, avenida.js, tierra.js
- Depende de: escenario.js, calles.js, tierra.js

## fincas-datos.js

LAS FINCAS, en datos (generado; no se edita a mano): de qué es el suelo de cada parcela, metro a metro, y las tapias que les faltaban. Sacado de la foto aérea del IGN. Lo usa fincas.js, que explica el formato.

- Ofrece: `FINCAS_D` (1)
- Lo usan: fincas.js
- Depende de: nada

## fincas.js

EL SUELO Y LAS TAPIAS DE LAS FINCAS, en Canet y en el Puerto. Antes, dentro de las parcelas se veía la foto aérea estirada y parecían descampados: aquí se dice dónde hay césped y dónde baldosa, y tierra.js lo pinta con su dibujo y con el color que tiene en la…

- Ofrece: `FINCAS` (4)
- Lo usan: calles.js, avenida.js, tierra.js, alturas.js
- Depende de: fincas-datos.js, escenario.js, canet.js, centro.js, calles.js, tierra.js

## espigon.js

EL ESPIGÓN DEL PUERTO Y LA DÁRSENA PEQUEÑA: el suelo. Medido sobre la foto aérea. El espigón largo sale de la explanada, tuerce dos veces y acaba en el dique de cajones. Por encima va una carretera (coches y motos); del lado del mar, el murete de bloques, el…

- Ofrece: `ESPIGON` (14), `PISA` (6)
- Lo usan: escolleras.js, acequia.js, espigon-dibujo.js, borde.js, andar.js, jeep.js, vallas.js, salto-pie.js, cucana.js, publico.js, acequia-dibujo.js, estado.js, viaje.js, pesca-tierra.js, nave.js, trepador.js
- Depende de: escenario.js

## escolleras.js

LAS ESCOLLERAS: el espigón de Canet, las dos del Náutico y la del Pantalán, piedra a piedra y sin huecos (las del puerto, en espigon.js). El espigón de Canet va por donde está de verdad en la foto aérea: sale de la playa, tuerce y acaba en gancho. La acequia…

- Ofrece: `ESCOLL` (4)
- Lo usan: acequia.js, acequia-dibujo.js, pesca-tierra.js, trepador.js
- Depende de: espigon.js, escenario.js, club.js, paseo.js

## acequia.js

LA DESEMBOCADURA DE LA SALIDA DEL PUERTO HACIA CANET (39.665929, -0.207173): el suelo. Una acequia recta con piedras a los lados, desde el paso de la carretera hasta la playa, y el muro bajo donde se sienta la gente. Trazada sobre la foto aérea. El dibujo y el…

- Ofrece: `ACEQUIA` (2)
- Lo usan: acequia-dibujo.js, trepador.js
- Depende de: espigon.js, escolleras.js, escenario.js

## tierra.js

LA TIERRA: el Puerto de Sagunto y Canet d'En Berenguer con sus datos reales (mapa.js, a escala 1:1) · suelo: ortofoto del IGN sobre el relieve de la playa · edificios: contorno y plantas del Catastro · árboles: las manchas verdes de la foto · paseos, dársena y…

- Ofrece: `mergeParts` (104), `OBST` (70), `world` (49), `Geo` (28), `inst` (16), `Obj` (6), `PIER` (6), `TILES` (6), `instChunks` (5), `along` (4), `GENTE` (3), `JEEP_HOME` (3), `MOTO2_HOME` (3), `MOTO_HOME` (3), `MUEB` (3), `QUAD_HOME` (3), `SOLAR` (3), `TOWERS` (3), `TILE` (2), `enCampo` (2), `suelto` (2), `BASE2_AT` (1), `BASE_AT` (1), `LEJOS_T` (1), `TOWER1` (1) y 3 más
- Lo usan: faro.js, vias-dibujo.js, calles.js, paseo.js, aparcamiento.js, canet.js, minigolf-dibujo.js, finca.js, complejo.js, rotondas.js, centro.js, esquina.js, minimotos-calles.js, plazas.js, avenida.js, caminos.js, fincas.js, espigon-dibujo.js, borde.js, nautico.js, club-dibujo.js, andar.js, vuelco.js, jeep.js, moto.js, efoil.js, base.js, torre.js, puesto.js, socorro.js, ambulancia.js, salvamento.js, pantalan.js, policia.js, quad.js, apoyo.js, coches.js, cupe.js, control.js, trafico.js, malabares.js, plataformas.js, acuaticas.js, bar.js, sentarse.js, vallas.js, cucana.js, publico.js, acequia-dibujo.js, papel.js, pelea.js, chicas.js, material.js, cometas.js, arnes.js, estado.js, minimapa.js, mapa-lejos.js, viaje.js, velero.js, fiesta.js, pesca.js, pesca-tierra.js, buceo.js, kiters.js, gente.js, recoge.js, futbol-campo.js, futbol-sala.js, futbol-mando.js, tenis.js, perros.js, manada.js, escuela.js, voley.js, minigolf.js, pista.js, buggys-modelo.js, crono.js, camion-modelo.js, muelle.js, astillero.js, practicos.js, carpas.js, gruas-modelo.js, carga.js, carretillas-modelo.js, carretillas.js, nave-modelo.js, nave.js, varadero-modelo.js, varadero.js, skate-fisica.js, paseantes.js, estibadores.js, venta.js, pareja.js, apnea.js, fusil.js, ancla.js, tubos.js, electrico-modelo.js, electrico.js, puertas.js, avioneta.js, tren-modelo.js, horno-modelo.js, muelle-nuevo.js, horno-gente.js, muelle-puerta.js, muelle-tren.js, zodiac.js, remolques.js, motocross-modelo.js, motocross.js, rampa.js, minimotos-modelo.js, paramotor-modelo.js, paramotor.js, drift-modelo.js, drift-pista.js, motillo-modelo.js, rocas.js, trepador-modelo.js, escarabajo-modelo.js, cacos-gente.js, cacos-cine.js, mercante-barco.js, mejoras/graficos.js, mejoras/coches.js, mejoras/plantas.js, mejoras/fluidez.js, mejoras/memoria.js, furgos.js
- Depende de: escenario.js, fincas.js, finca.js, casas.js, calles.js, plazas.js, casas-puerto.js, canet.js, centro.js, avenida.js, caminos.js, club.js, paramotor-campo.js, rocas-campo.js, minimotos-trazado.js, vias.js, pista-trazado.js, minimotos-calles.js, muelle-plano.js, paseo.js, minigolf-dibujo.js, faro.js

## espigon-dibujo.js

EL ESPIGÓN DEL PUERTO Y LA DÁRSENA PEQUEÑA, dibujados: la escollera piedra a piedra, los cubos de hormigón, la carretera, el murete, el camino de los pescadores con su barandilla, el dique de cajones, y los muelles con sus norays y sus neumáticos colgados. Las…

- Ofrece: `ESPDIB` (5)
- Lo usan: acequia-dibujo.js, juego.js, pesca-tierra.js, muelle.js, astillero.js
- Depende de: espigon.js, escenario.js, tierra.js, estado.js, humano.js

## borde.js

LA VALLA DEL FINAL DEL MAPA: malla de metal con postes por todo el borde de tierra, y por detrás de los muelles del puerto. Donde corta una calle lleva un panel de rayas. Los camiones del muelle (muelle.js) salen por tres puertas: cada una tiene su garita y…

- Ofrece: `BORDE` (5)
- Lo usan: andar.js, jeep.js, juego.js, viaje.js, muelle.js
- Depende de: muelle-plano.js, escenario.js, espigon.js, casas.js, tierra.js, calles.js, estado.js, muelle.js

## nautico.js

EL NÁUTICO: Puerto Siles por dentro, con las medidas de verdad. Muelles de hormigón a plomo con sus norays, los cinco pantalanes por los que se puede andar, los barcos amarrados como en la foto aérea, el varadero con su grúa y el pantalán de la barca de wake…

- Ofrece: `NAUT` (4), `marDibuja` (1)
- Lo usan: plataformas.js, juego.js, viaje.js, varadero-modelo.js, rampa.js
- Depende de: escenario.js, tierra.js, siles.js, urbe.js, calles.js, estado.js

## club-dibujo.js

EL NÁUTICO, lo que se ve del recinto: el muro blanco con su valla, el espaldón del dique, las puertas abiertas, el patio de hormigón, la terraza de losa de barro con sus mesas, los toldos azules, los kayaks, las porterías del césped y las marcas de la calzada.…

- Ofrece: nada
- Lo usan: nadie
- Depende de: escenario.js, club.js, tierra.js, calles.js, siles.js

## humano.js

PIEZAS COPIADAS DEL JUEGO DEL WAKE: la tabla de wake, las salpicaduras, la estela de espuma de la tabla y el montaje del personaje (esqueleto de MakeHuman) con su postura por articulaciones

- Ofrece: `poseHuman` (50), `emit` (47), `RIDER` (28), `setupHuman` (12), `loader` (10), `humanoDe` (8), `trail` (5), `relQuat` (3), `setBoneRelQuat` (3), `setRod` (3), `aimBone` (2), `hM` (2), `loadGLB` (2), `sprayMat` (2), `encogeDibujo` (1), `hq` (1), `relPos` (1), `updateSpray` (1), `updateTrail` (1)
- Lo usan: espigon-dibujo.js, andar.js, vuelco.js, toque.js, jeep.js, moto.js, efoil.js, olas.js, surfeo.js, rescate.js, torre.js, puesto.js, salvamento.js, pantalan.js, policia.js, control.js, trafico.js, acuaticas.js, bar.js, nado.js, sentarse.js, vallas.js, salto-pie.js, cucana.js, acequia-dibujo.js, barcos.js, papel.js, chicas.js, desenganchado.js, impulso.js, fisica.js, postura.js, telon.js, inicio.js, sala.js, juego.js, viaje.js, wake.js, kayak.js, velero.js, fiesta.js, pesca.js, pesca-tierra.js, buceo.js, kiters.js, gente.js, compartir.js, recoge.js, futbol-campo.js, futbol-figuras.js, futbol-mando.js, tenis.js, perros.js, escuela.js, voley.js, minigolf.js, basquet.js, gruas-modelo.js, gruas.js, carretillas.js, nave.js, varadero.js, skate.js, paseantes.js, venta.js, pareja.js, apnea.js, fusil.js, fusil-captura.js, ancla.js, tubos.js, avioneta.js, bots.js, rescate-partida.js, horno.js, zodiac.js, paramotor.js, cetaceos.js, rivales.js, salida.js, drift.js, trepador.js, cacos-gente.js, cacos.js, cacos-cine.js, cacos-bots.js, mercante.js, mercante-cine.js, mejoras/personas.js, mejoras/pasos.js, mejoras/ligero.js
- Depende de: escenario.js, material.js, pelea.js

## pelo.js

EL PELO: capas finas de mechones que salen del cuero cabelludo (con su largo, color y peinado) en vez de la peluca lisa, y la piel arreglada debajo: la línea del pelo en las sienes y el color de la raíz. Sirve para cualquier cuerpo con esta piel. ponPelo(h, {…

- Ofrece: `ponPelo` (3)
- Lo usan: rescate.js, puesto.js, inicio.js
- Depende de: escenario.js

## actividades.js

LAS FICHAS: cada cosa a la que te subes cuenta aquí lo suyo, y el resto del juego pregunta a la ficha en vez de preguntar «¿va en kayak?». La ficha la apunta el archivo de la actividad, al final: ACT.kayak = { … }. El nombre es el valor de WK.ph. Tienen ficha…

- Ofrece: `ACT` (27), `marca` (22), `puntos` (18), `ficha` (8), `kmh` (4), `actTexto` (3)
- Lo usan: andar.js, jeep.js, moto.js, sentarse.js, vallas.js, salto-pie.js, cucana.js, acequia-dibujo.js, barcos.js, controles.js, postura.js, camara.js, juego.js, wake.js, kayak.js, velero.js, pesca.js, pesca-tierra.js, buceo.js, compartir.js, recoge.js, musica.js, futbol-mando.js, tenis.js, voley.js, minigolf.js, basquet.js, gruas.js, carretillas.js, nave.js, varadero.js, skate.js, apnea.js, horno.js, pasa.js
- Depende de: andar.js, escenario.js, estado.js

## mareo.js

EL MAREO DE LA CERVEZA: un minuto justo desde el último trago. La cámara se balancea, a pie vas haciendo eses y al volante el coche se te va. Si te paran en un control (control.js), das positivo; pasado el minuto, como si nada. gira cuánto se te va el rumbo…

- Ofrece: `MAREO` (5)
- Lo usan: andar.js, jeep.js, control.js, sentarse.js, juego.js
- Depende de: voces.js, estado.js, escenario.js

## andar.js

A LA ARENA: al llegar a la playa el rider se baja de la tabla, sube andando con el material, posa la cometa (o el ala), deja la tabla en la arena y pasea a pie. Al volver, lo recoge todo, levanta la cometa y entra al agua. Se carga antes que estado.js,…

- Ofrece: `WK` (99), `ease` (49), `setPh` (40), `poseWalk` (38), `canWalk` (35), `gaitRate` (23), `kneeIK` (20), `placeGear` (20), `wkLast` (19), `wkT` (10), `basisQ` (8), `inland` (6), `toBeach` (6), `camWalk` (4), `walkOff` (4), `footfall` (3), `kiteSpot` (3), `stepTo` (3), `AUTO` (2), `moveGear` (2), `updateWalk` (2), `JR` (1), `Q_KHAND` (1), `beginBack` (1), `beginBeach` (1) y 8 más
- Lo usan: complejo.js, actividades.js, vuelco.js, jeep.js, moto.js, surf.js, efoil.js, base.js, rescate.js, motores.js, torre.js, puesto.js, socorro.js, ambulancia.js, salvamento.js, pantalan.js, policia.js, apoyo.js, coches.js, control.js, trafico.js, malabares.js, bar.js, nado.js, sentarse.js, vallas.js, salto-pie.js, cucana.js, acequia-dibujo.js, barcos.js, papel.js, pelea.js, cometas.js, estado.js, controles.js, impulso.js, fisica.js, postura.js, mortales.js, camara.js, minimapa.js, inicio.js, guardia.js, sala.js, juego.js, viaje.js, wake.js, kayak.js, velero.js, pesca.js, pesca-tierra.js, buceo.js, kiters.js, coge-cometa.js, gente.js, compartir.js, recoge.js, musica.js, menus.js, mandos.js, futbol.js, futbol-figuras.js, futbol-mando.js, tenis.js, perros.js, manada.js, escuela.js, voley.js, minigolf.js, basquet.js, buggys.js, crono.js, muelle.js, gruas.js, carretillas.js, carretillas-aparca.js, nave.js, varadero.js, skate-fisica.js, skate.js, paseantes.js, estibadores.js, venta.js, apnea.js, fusil.js, fusil-captura.js, ancla.js, tubos.js, electrico.js, puertas.js, equipo.js, bots.js, rescate-partida.js, partida.js, horno-oficio.js, muelle-tren.js, horno.js, zodiac.js, remolques.js, arrastre.js, motocross.js, rampa.js, aparcados.js, minimotos-carrera.js, paramotor.js, cetaceos.js, rivales.js, salida.js, pasa.js, destinos.js, aprender.js, drift-pista.js, drift.js, trepador.js, cacos-gente.js, cacos.js, cacos-cine.js, cacos-choque.js, mercante.js, mercante-cine.js, mejoras/personas.js, mejoras/pasos.js, mejoras/nitidez.js, mejoras/mapa.js
- Depende de: escenario.js, actividades.js, espigon.js, calles.js, minimotos-trazado.js, borde.js, jeep.js, tierra.js, puesto.js, trafico.js, bar.js, rocas.js, estado.js, viaje.js, viento.js, material.js, sonido.js, salida.js, coge-cometa.js, pantalan.js, base.js, camara.js, partida.js, humano.js, postura.js, cometas.js, efoil.js, surf.js, barcos.js, policia.js, kiters.js, papel.js, controles.js, compartir.js, moto.js, control.js, kayak.js, mareo.js, vallas.js, cucana.js, acequia-dibujo.js, pesca-tierra.js, salto-pie.js, pico.js, drift-pista.js, trepador.js

## vuelco.js

EL VUELCO DE LOS QUADS: si giras fuerte y rápido se levantan dos ruedas, puedes aguantar así contravolanteando y, si te pasas, vuelca. No hay motor de física: el quad es una sección (ruedas, aletas, manillar) que gira apoyada en el punto que toca el suelo. De…

- Ofrece: `VUELCO` (4)
- Lo usan: jeep.js, controles.js, sala.js, juego.js
- Depende de: remolques.js, escenario.js, humano.js, sonido.js, estado.js, jeep.js, andar.js, calles.js, viaje.js, papel.js, tierra.js, viento.js, sala.js

## toque.js

EL TOQUE DE LA POLICÍA: dan con el morro en la esquina de atrás del que huye y el coche se cruza. Si le dan en la esquina izquierda, el culo se va a la derecha y el morro a la izquierda; en la otra, al revés. No lo para: sigue resbalando por donde iba, con su…

- Ofrece: `TOQUE` (7)
- Lo usan: jeep.js, moto.js, control.js, cacos.js, cacos-bots.js, mercante.js, mercante-bots.js
- Depende de: escenario.js, viento.js, sonido.js, humano.js

## jeep.js

EL JEEP DE LA PLAYA: aparcado junto al espigón. Te acercas andando, subes, conduces por la arena, las dunas y las calles, y te bajas donde quieras. Si tu material está al lado, se carga en la baca y viaja contigo. Fases (WK.ph): geton (ir a la puerta) → sit →…

- Ofrece: `CAR` (58), `CARS` (48), `inCar` (35), `mkCar` (22), `poseSeat` (13), `settleCar` (13), `JEEP` (12), `carPt` (11), `QUAD` (8), `carHit` (7), `carLocal` (6), `dressJeep` (6), `makeQuad` (5), `inCarBox` (4), `PED` (3), `showGear` (3), `CARU` (2), `LOAD` (2), `beginCar` (2), `carLook` (2), `pedals` (2), `placeDriver` (2), `toJeep` (2), `aparcadoYa` (1), `bota` (1) y 8 más
- Lo usan: andar.js, vuelco.js, moto.js, base.js, rescate.js, motores.js, salvamento.js, pantalan.js, policia.js, quad.js, apoyo.js, coches.js, control.js, trafico.js, plataformas.js, acuaticas.js, barcos.js, papel.js, pelea.js, controles.js, minimapa.js, inicio.js, sala.js, juego.js, viaje.js, kayak.js, velero.js, gente.js, compartir.js, recoge.js, musica.js, mandos.js, buggys.js, crono.js, gruas.js, carretillas.js, carretillas-aparca.js, nave.js, varadero-modelo.js, varadero.js, skate-fisica.js, paseantes.js, apnea.js, tubos.js, electrico.js, puertas.js, equipo.js, bots.js, rescate-partida.js, zodiac.js, remolques.js, arrastre.js, motocross.js, rampa.js, aparcados.js, minimotos-carrera.js, paramotor.js, cetaceos.js, rivales.js, salida.js, aprender.js, drift-pista.js, drift-choque.js, drift.js, trepador.js, cacos-gente.js, cacos.js, cacos-cine.js, cacos-choque.js, cacos-bots.js, rescate-motos.js, mercante.js, mercante-bots.js, mejoras/vehiculos.js, mejoras/todoterreno.js, mejoras/mapa.js, mejoras/memoria.js
- Depende de: escenario.js, tierra.js, andar.js, paramotor.js, compartir.js, buggys.js, motocross.js, trepador.js, moto.js, drift-pista.js, vuelco.js, estado.js, calleja.js, rocas.js, espigon.js, borde.js, material.js, base.js, sonido.js, acuaticas.js, zodiac.js, remolques.js, control.js, papel.js, policia.js, trafico.js, pelea.js, barcos.js, partida.js, controles.js, mareo.js, viento.js, minimotos-carrera.js, calles.js, pista-trazado.js, toque.js, drift.js, cacos.js, cacos-choque.js, humano.js, coches.js, postura.js, actividades.js, pantalan.js, musica.js, rescate.js

## calleja.js

LO QUE ROZA EL COCHE al pasar por una calle: tapias, vallas y coches aparcados. Lo llama jeep.js al conducir. La forma de los aparcados es la suya, no la de la cuadrícula de 1 m: por ella se perdía hasta un metro de paso a cada lado. Aquí no hay ninguna ayuda…

- Ofrece: `CALLEJA` (1)
- Lo usan: jeep.js
- Depende de: calles.js, minimotos-trazado.js

## moto.js

LA MOTO DE AGUA (blanca, amarillo lima y asiento verde) del puesto de Canet, sobre su remolque de arena. Te acercas, COGER, la empujas hasta el agua, el remolque se queda en la orilla, subes y a correr. Para bajarte, llévala a la arena despacio. Encima lleva…

- Ofrece: `MOTOS` (13), `motoHome` (11), `MOTO` (9), `MOTO_K` (7), `MOTO_T` (6), `recolor` (4), `settleMoto` (4), `beginSled` (3), `makeMoto` (3), `poseProne` (3), `dressSled` (2), `nearSled` (2), `seaward` (2), `sledHost` (2), `sledPose` (2), `makeMoto2` (1), `pantalanJunto` (1), `placeSleds` (1), `slT` (1), `updateMoto` (1)
- Lo usan: andar.js, jeep.js, base.js, rescate.js, motores.js, salvamento.js, pantalan.js, policia.js, plataformas.js, acuaticas.js, nado.js, barcos.js, juego.js, viaje.js, velero.js, gente.js, compartir.js, recoge.js, tubos.js, bots.js, rescate-partida.js, zodiac.js, remolques.js, rampa.js, cacos-gente.js, rescate-motos.js, mercante-barco.js, mercante.js
- Depende de: tierra.js, jeep.js, escenario.js, andar.js, sala.js, estado.js, controles.js, humano.js, viaje.js, base.js, compartir.js, viento.js, rescate-partida.js, rescate.js, material.js, postura.js, plataformas.js, sonido.js, pantalan.js, toque.js, barcos.js, actividades.js

## surf.js

TABLAS DE SURF: el puesto de la arena junto al Pantalán. Se rema tumbado y, al coger la ola, se pone de pie de lado. Por dentro es el mismo modo que el pádel surf ('sup'), con una tabla cuyo nombre empieza por «s_» y sin remo.

- Ofrece: `bodyLie` (21), `surfB` (10), `isSurf` (7), `makeSurf` (4), `surfLie` (3), `BASE3` (2), `BASE4` (2), `poseSurf` (2), `SURFS` (1)
- Lo usan: rotondas.js, andar.js, efoil.js, surfeo.js, base.js, pantalan.js, sentarse.js, vallas.js, salto-pie.js, cucana.js, acequia-dibujo.js, barcos.js, estado.js, controles.js, fisica.js, postura.js, inicio.js, sala.js, juego.js, viaje.js, kayak.js, pesca-tierra.js, gente.js, musica.js, futbol-mando.js, tenis.js, escuela.js, voley.js, minigolf.js, basquet.js, gruas.js, skate.js, equipo.js, horno.js, aprender.js
- Depende de: estado.js, material.js, escenario.js, postura.js, andar.js, tabla-fuera.js

## efoil.js

EL ELECTROFOIL: una tabla con un ala debajo del agua y una hélice eléctrica. En la mano, el gatillo del gas. Con gas coge velocidad, despega y navega volando; si lo sueltas, planea un rato y se posa. En la cara de una ola vuela sin gas. Por dentro es el modo…

- Ofrece: `foilE` (8), `isFoilE` (6), `EFOIL` (5), `sinRemo` (3)
- Lo usan: andar.js, base.js, estado.js, controles.js, fisica.js, postura.js, inicio.js, sala.js, juego.js, viaje.js, equipo.js, aprender.js
- Depende de: estado.js, material.js, surf.js, escenario.js, tierra.js, postura.js, sonido.js, viento.js, olas.js, controles.js, base.js, andar.js, humano.js

## estela.js

LA ESTELA DEL SURF: el agua blanca que deja la tabla por donde pasa y el abanico que levanta el canto en los giros. Son copos blandos que crecen y se deshacen. Los de la estela van con la ola, así se quedan dibujados en la pared.

- Ofrece: `ESTELA` (3)
- Lo usan: surfeo.js, fisica.js, juego.js
- Depende de: escenario.js, viento.js

## olas.js

LAS OLAS QUE ROMPEN Y EL SURF. Cada ola empieza a romper en un sitio y la rotura corre por un solo lado, en paralelo a la playa: delante, la pared limpia; donde rompe, el labio que cae y hace el tubo; detrás, la espuma. El cuerpo de la ola es el del agua…

- Ofrece: `SURF_VP` (6), `SURF_TB` (4), `wallY` (2), `updateTubes` (1), `wallAt` (1)
- Lo usan: efoil.js, surfeo.js, estado.js, pico.js, inicio.js, juego.js, viaje.js, gente.js
- Depende de: escenario.js, viento.js, estado.js, camara.js, humano.js

## surfeo.js

SURFEAR UNA OLA, al estilo de los juegos de surf de recreativa. Coger la ola está en pico.js y base.js; dibujarla, en olas.js

- Ofrece: `surfRide` (1), `surfStart` (1), `surfWord` (1)
- Lo usan: base.js, juego.js
- Depende de: estado.js, sonido.js, humano.js, sala.js, escenario.js, surf.js, trucos.js, camara.js, olas.js, viento.js, estela.js

## base.js

LA BASE EN LA ARENA: aquí empieza el juego, a pie, con todo el material delante: tablas de kite con su cometa, equipos de wing foil, tablas de pádel surf con su remo y, al lado, el jeep. Te acercas a algo y lo coges. Y EL PÁDEL SURF: remar de pie, girar y…

- Ofrece: `BASE` (16), `PADDLE` (6), `nude` (6), `POSTS` (5), `BASE2` (4), `beginShore` (4), `handObj` (3), `postNear` (3), `setSup` (3), `supBoard` (3), `makeSup` (2), `updateBase` (2), `GEARS` (1), `equip` (1), `goBase` (1), `initBase` (1), `layKite` (1), `nearItem` (1), `poseSup` (1), `supIn` (1), `takeItem` (1), `updateSup` (1)
- Lo usan: andar.js, jeep.js, moto.js, efoil.js, salvamento.js, pantalan.js, policia.js, papel.js, material.js, estado.js, fisica.js, postura.js, telon.js, inicio.js, sala.js, juego.js, viaje.js, kayak.js, velero.js, kiters.js, coge-cometa.js, gente.js, compartir.js, recoge.js, escuela.js, anfora.js, bots.js, partida.js, salida.js, aprender.js
- Depende de: tierra.js, surf.js, estado.js, escenario.js, efoil.js, material.js, andar.js, sala.js, cometas.js, moto.js, kiters.js, viento.js, trafico.js, coge-cometa.js, jeep.js, salida.js, inicio.js, controles.js, surfeo.js, sonido.js, pico.js, postura.js

## rescate.js

EL RESCATE: al coger la moto de agua aparece un círculo rojo en el mapa, cerca de la orilla (en Canet o en el Puerto, según la moto) y cada vez en un sitio. Es alguien que se ahoga: te acercas despacio, nada hasta la camilla y se sube (si llevas a otro detrás,…

- Ofrece: `STILL` (25), `mixJ` (9), `saveJ` (9), `BANISTA` (5), `VIC` (4), `banBuild` (4), `vicDots` (3), `VCOL` (2), `VLOOK` (2), `poseSled` (2), `sledSeat` (2), `vicData` (2), `vicDrop` (2), `vicShow` (2), `BAN_P` (1), `VV` (1), `avisoR` (1), `poseHelp` (1), `updateRescue` (1), `vicAll` (1), `vicBuild` (1), `vicHud` (1), `vicId` (1), `vicQuien` (1)
- Lo usan: jeep.js, moto.js, torre.js, puesto.js, salvamento.js, pantalan.js, policia.js, bar.js, nado.js, vallas.js, salto-pie.js, cucana.js, acequia-dibujo.js, barcos.js, papel.js, material.js, mortales.js, minimapa.js, inicio.js, sala.js, juego.js, viaje.js, velero.js, pesca-tierra.js, futbol-figuras.js, tenis.js, voley.js, minigolf.js, basquet.js, camiseta.js, nave.js, ancla.js, tubos.js, bots.js, rescate-partida.js, rescate-luz.js, horno.js, cacos-gente.js, mercante-cine.js, mejoras/mapa.js
- Depende de: escenario.js, material.js, rescate-partida.js, sala.js, moto.js, zodiac.js, salvamento.js, andar.js, viaje.js, humano.js, inicio.js, pelo.js, avioneta.js, jeep.js, estado.js, sonido.js, viento.js, postura.js, nado.js

## voces.js

Las voces, ya grabadas (voz-*.mp3): suenan desde quien habla, por su lado, y se apagan al alejarte (también a media frase)

- Ofrece: `VOZ` (12)
- Lo usan: mareo.js, torre.js, policia.js, control.js, bar.js, juego.js, manada.js, venta.js, pareja.js, cacos.js, cacos-bots.js, mercante-bots.js
- Depende de: sonido.js, estado.js, escenario.js, notas.js

## motores.js

LOS MOTORES: cada explosión de cada cilindro, con su escape, su admisión y su ruido mecánico. Se calculan una vez tres grabaciones por motor (ralentí, medio y alto) y al andar se mezclan y se aceleran con las vueltas. Con cambio de marchas, arranque,…

- Ofrece: `Motor` (3), `sfxJeep` (1)
- Lo usan: juego.js, pesca.js, buceo.js, varadero.js
- Depende de: sonido.js, escenario.js, andar.js, jeep.js, paramotor.js, calles.js, motocross.js, policia.js, control.js, trafico.js, moto.js, tubos.js, sala.js, estado.js

## torre.js

EL SOCORRISTA DE LA TORRE DEL ESPIGÓN: vigila el mar y, cuando te acercas, viene por el balcón hasta tu lado, se asoma por la barandilla mirándote y te pide mechero a gritos. Personaje inventado: el cuerpo de los riders con otra ropa.

- Ofrece: `GRD_FIT` (3), `updateTorre` (1)
- Lo usan: policia.js, juego.js, avioneta.js, horno-gente.js
- Depende de: material.js, tierra.js, humano.js, escenario.js, inicio.js, voces.js, estado.js, viento.js, andar.js, rescate.js, postura.js, sonido.js

## puesto.js

CANET, RACÓ DE MAR: el puesto de los socorristas (el de más arriba) y el punto accesible, para gente con discapacidad (el de junto al agua), donde están de verdad (39.680240, -0.202348). Casetas de franjas rojas, toldos blancos sobre postes de madera, tarima y…

- Ofrece: `psSay` (18), `psPose` (15), `psTurn` (14), `psBuild` (13), `psElb` (12), `PARM` (5), `psGo` (5), `PSV` (3), `psKnees` (3), `psTela` (3), `psViste` (3), `PST` (2), `psChair` (2), `PS_MAR` (1), `PS_ROSA` (1), `PS_WHO` (1), `ponGorra` (1), `psSolid` (1), `updatePuesto` (1)
- Lo usan: rotondas.js, andar.js, socorro.js, salvamento.js, policia.js, apoyo.js, trafico.js, malabares.js, bar.js, sentarse.js, papel.js, pelea.js, material.js, inicio.js, juego.js, kayak.js, velero.js, fiesta.js, pesca-tierra.js, kiters.js, recoge.js, perros.js, manada.js, escuela.js, voley.js, minigolf.js, skate.js, paseantes.js, estibadores.js, venta.js, pareja.js, ancla.js, tubos.js, avioneta.js, horno-gente.js, rivales.js, cacos-gente.js, furgos.js
- Depende de: escenario.js, tierra.js, chicas.js, material.js, humano.js, inicio.js, pelo.js, viento.js, estado.js, salvamento.js, andar.js, postura.js, rescate.js, socorro.js, pelea.js

## socorro.js

EL PUERTO: el puesto de los socorristas, donde está de verdad (39.661405, -0.209716), con la torre de madera enfrente. Módulos blancos con marco gris y techo blanco que hace de porche hacia el mar; fuera, sillas, mesa, camilla, boyas y los quads rojos. Gente…

- Ofrece: `SOC` (3), `QCA_HOME` (2), `SOC_WHO` (2), `SOC_LIMA` (1), `SOC_NEG` (1), `SOC_QUADS` (1), `svCaballetes` (1), `svCamilla` (1)
- Lo usan: puesto.js, salvamento.js, policia.js, quad.js, papel.js, pelea.js, material.js
- Depende de: escenario.js, tierra.js, puesto.js, estado.js, postura.js, andar.js

## ambulancia.js

LAS AMBULANCIAS, aparcadas donde están de verdad: la del Puerto (39.661391, -0.210040), blanca con franjas verdes y naranjas, y la de Canet (39.680398, -0.203441), blanca con damero verde y un emblema inventado. Los rótulos son garabatos. No pisan la arena.…

- Ofrece: `AMBS` (1), `ambPt` (1), `ambShow` (1)
- Lo usan: salvamento.js
- Depende de: tierra.js, escenario.js, andar.js

## salvamento.js

LOS RESCATES DE LOS SOCORRISTAS (Puerto y Canet), nada más acercarte y luego cada 5 minutos: alguien pide socorro; dos corren a la moto de agua y lo sacan en la camilla flotante, otro baja la camilla naranja a la orilla, lo pasan de una a otra y entre dos lo…

- Ofrece: `nadaFig` (4), `svEspuma` (4), `AV` (3), `AQ` (2), `SVS` (2), `svBracea` (1), `svCola` (1), `svReset` (1), `updateSalvamento` (1)
- Lo usan: rescate.js, puesto.js, kayak.js, tubos.js, bots.js, rescate-partida.js, cacos.js, mercante.js, mercante-cine.js, mercante-bots.js
- Depende de: escenario.js, socorro.js, moto.js, ambulancia.js, puesto.js, tierra.js, jeep.js, base.js, calles.js, estado.js, viento.js, postura.js, viaje.js, rescate.js, andar.js, humano.js, nado.js, sonido.js, sala.js, apoyo.js, rescate-partida.js, compartir.js

## pantalan.js

LAS ESCALERAS DEL PANTALÁN: te acercas con lo que lleves (kite, wing, tabla o moto de agua), SUBIR, y amarras al lado, nadas hasta la escalera y trepas. Arriba se anda por el tablero, la plataforma y la pasarela hasta el faro; en el borde te asomas y SALTAR AL…

- Ofrece: `PL` (18), `pw` (5), `LADS` (3), `pl` (3), `gearH` (2), `onMoto` (2), `pierQuit` (2), `dropAfloat` (1), `pierArriba` (1), `pierCam` (1), `pierCamMin` (1), `pierHud` (1), `pierNet` (1), `pierSobre` (1), `pierTecho` (1), `pierWatch` (1), `pisoPier` (1), `placePier` (1), `poseClimb` (1), `poseLean` (1), `posePL` (1), `pqt` (1), `setPl` (1), `splash` (1), `updatePier` (1)
- Lo usan: andar.js, jeep.js, moto.js, barcos.js, papel.js, pelea.js, controles.js, postura.js, mortales.js, minimapa.js, sala.js, juego.js, viaje.js, velero.js, buceo.js, compartir.js, recoge.js, musica.js, menus.js, apnea.js, fusil.js, tubos.js, salida.js, pasa.js, mercante.js
- Depende de: tierra.js, escenario.js, estado.js, andar.js, jeep.js, moto.js, barcos.js, controles.js, material.js, viaje.js, base.js, viento.js, cometas.js, humano.js, sonido.js, postura.js, mortales.js, nado.js, rescate.js, surf.js

## policia.js

LA POLICÍA DE LA PLAYA: un buggy con dos agentes en Canet y dos quads azules en el Puerto. Patrullan de un lado a otro; si te acercas, frenan. ROBAR: abres la puerta, los sacas y te lo llevas. Te persiguen corriendo; si te paras y te alcanzan, te detienen. Si…

- Ofrece: `UNITS` (6), `copDoor` (4), `copShow` (4), `PQ_K` (3), `copGo` (3), `mkCop` (3), `polOcc` (3), `setCop` (3), `OUT_T` (2), `POL_K` (2), `copFace` (2), `copOut` (2), `copPull` (2), `makeBuggy` (2), `makePQ` (2), `polWalk` (2), `POL_V` (1), `copBuild` (1), `copDodge` (1), `pS` (1), `polAt` (1), `polDir` (1), `polDots` (1), `polHud` (1), `polMueve` (1) y 10 más
- Lo usan: andar.js, jeep.js, motores.js, apoyo.js, control.js, papel.js, pelea.js, controles.js, minimapa.js, sala.js, juego.js, viaje.js, compartir.js, musica.js, cacos-gente.js, cacos.js, cacos-cine.js, cacos-bots.js, mercante-cine.js, mercante-bots.js, mejoras/vehiculos.js
- Depende de: jeep.js, escenario.js, tierra.js, moto.js, socorro.js, base.js, andar.js, viento.js, estado.js, voces.js, papel.js, apoyo.js, sala.js, control.js, humano.js, controles.js, sonido.js, partida.js, material.js, puesto.js, inicio.js, torre.js, postura.js, rescate.js

## quad.js

EL QUAD DE LA POSTA DE CANET: grande, de dos plazas, blanco y negro, con damero, bandas amarillas y baúl con respaldo. Aparcado delante de la caseta de los socorristas. Se coge como los demás. Rótulos y emblema inventados. Ejes: +X = hacia delante, +Z = su…

- Ofrece: `QCA` (1)
- Lo usan: viaje.js
- Depende de: jeep.js, escenario.js, socorro.js, tierra.js

## apoyo.js

LA POLICÍA ACUDE A LOS RESCATES: cuando los socorristas sacan a alguien, la patrulla de esa playa viene por la arena con las luces y la sirena, para al lado de la camilla, se bajan, uno acompaña a los socorristas y el otro habla por la emisora. Cuando se lo…

- Ofrece: `apLetreros` (2), `apSay` (2), `apPide` (1), `apPosa` (1), `apStep` (1), `apVuelve` (1), `sirena` (1)
- Lo usan: salvamento.js, policia.js, control.js, pelea.js
- Depende de: sonido.js, cacos.js, control.js, papel.js, policia.js, escenario.js, puesto.js, andar.js, jeep.js, tierra.js, postura.js

## coches.js

LOS COCHES Y LAS MOTOS DE LA CALLE: utilitario de rally de los 80, furgoneta de reparto, compacto deportivo, furgoneta familiar, moto, ciclomotor de pedales, minimoto y patinete. Hechos aquí, sin marcas ni logotipos. Ejes: +X = hacia delante, +Z = su derecha,…

- Ofrece: `COCHES` (37), `poseRide` (1)
- Lo usan: jeep.js, cupe.js, control.js, trafico.js, pista.js, buggys-modelo.js, camion-modelo.js, muelle.js, astillero.js, practicos.js, carpas.js, gruas-modelo.js, carga.js, carretillas-modelo.js, nave-modelo.js, nave.js, varadero-modelo.js, skate-fisica.js, paseantes.js, electrico-modelo.js, puertas.js, tren-modelo.js, horno-modelo.js, muelle-nuevo.js, muelle-puerta.js, muelle-tren.js, motocross-modelo.js, minimotos-modelo.js, minimotos-carrera.js, drift-modelo.js, motillo-modelo.js, motillo.js, rocas.js, trepador-modelo.js, escarabajo-modelo.js, mercante-barco.js, mejoras/coches.js, mejoras/vehiculos.js
- Depende de: escenario.js, tierra.js, postura.js, jeep.js, andar.js

## formas.js

LAS HERRAMIENTAS DE HACER CURVAS, para que los modelos no salgan a base de cajas: una curva que pasa por unos puntos, una superficie, un cuerpo redondeado y un tubo que engorda. Las usan las minimotos (minimotos-modelo.js) y el tren (tren-modelo.js). Dan…

- Ofrece: `FORMAS` (13)
- Lo usan: nave-modelo.js, tren-modelo.js, muelle-nuevo.js, muelle-puerta.js, muelle-tren.js, minimotos-modelo.js, paramotor-modelo.js, paramotor.js, cetaceos-modelo.js, motillo-modelo.js, rocas.js, trepador-modelo.js, escarabajo-modelo.js
- Depende de: escenario.js

## cupe.js

EL CUPÉ ROJO DE DERRAPES: dos puertas, las dos aletas de delante y la puerta derecha negras, de recambio, llantas de diez radios, jaula y dos baquets. Sin marcas ni pegatinas. Las chapas son superficies curvas calculadas a partir de su perfil. Ejes: +X = hacia…

- Ofrece: `CUPE` (3)
- Lo usan: trafico.js, drift-modelo.js, drift.js
- Depende de: coches.js, escenario.js, tierra.js

## control.js

LOS CONTROLES DE POLICÍA: uno en una rotonda de Canet (39.672587, -0.203898) y otro en una del Puerto (39.659158, -0.213584). Dos coches y cuatro agentes de uniforme largo en cada uno: uno alto, uno gordo, uno flaco y uno bajo. Si llegas conduciendo te dan el…

- Ofrece: `CTL` (12)
- Lo usan: andar.js, jeep.js, motores.js, policia.js, apoyo.js, papel.js, pelea.js, sala.js, juego.js, viaje.js, musica.js, cacos-gente.js
- Depende de: escenario.js, coches.js, tierra.js, policia.js, postura.js, jeep.js, andar.js, estado.js, apoyo.js, voces.js, sala.js, partida.js, sonido.js, viento.js, humano.js, toque.js, papel.js, trafico.js, mareo.js, compartir.js

## trafico.js

EL TRÁFICO Y LA GENTE DEL PASEO Los coches y las motos dan vueltas por las calles (rutas.js) según la hora: todos los de la sala los ven en el mismo sitio. Se les puede quitar el vehículo (pasa a ser uno de los de todos, compartir.js), chocar contra ellos (se…

- Ofrece: `TR` (20), `TRA` (2)
- Lo usan: andar.js, jeep.js, base.js, motores.js, control.js, papel.js, pelea.js, sala.js, juego.js, kiters.js, gente.js, compartir.js, recoge.js, escuela.js, carretillas-aparca.js, paseantes.js, estibadores.js, venta.js, pareja.js, electrico.js, arrastre.js, motillo.js
- Depende de: escenario.js, calles.js, estado.js, jeep.js, andar.js, sala.js, tierra.js, rutas.js, puesto.js, papel.js, postura.js, material.js, pelea.js, coches.js, cupe.js, sonido.js, humano.js, compartir.js, guardia.js

## malabares.js

LOS MALABARISTAS del césped del Puerto, junto al paseo: uno con mazas en un monociclo alto, con dilataciones en las orejas, y otros dos a pie, uno con pelotas y otro con aros. Son inventados. Cada jugador ve los suyos; por la sala no va nada. La cascada de…

- Ofrece: `MALABARES` (1)
- Lo usan: juego.js
- Depende de: escenario.js, tierra.js, andar.js, postura.js, puesto.js, material.js, estado.js

## plataformas.js

LAS PLATAFORMAS FLOTANTES de las motos de agua: cubos de plástico enganchados unos a otros y, en cada plaza, una cuna con rodillos rojos. Se entra de proa con un golpe de gas (la cuna la endereza y la sube) y se sale marcha atrás. Hay más plazas que motos:…

- Ofrece: `PLAT` (6)
- Lo usan: moto.js, acuaticas.js, barcos.js, viaje.js, kayak.js, recoge.js
- Depende de: escenario.js, jeep.js, acuaticas.js, viento.js, estado.js, sonido.js, tierra.js, nautico.js, moto.js

## acuaticas.js

LAS SIETE MOTOS DE AGUA DEL NÁUTICO, cada una en su plataforma flotante (plataformas.js). Marcas inventadas y cuatro formas distintas. Se sube desde la plataforma, se sacan marcha atrás y se bajan en la arena, en el agua o en cualquier plaza vacía.

- Ofrece: `SILMOT` (5)
- Lo usan: jeep.js, plataformas.js, juego.js, viaje.js, gente.js
- Depende de: moto.js, escenario.js, tierra.js, plataformas.js, jeep.js, humano.js

## bar.js

EL BAR DE LA ESQUINA, en la avenida del Puerto: la finca de franjas rosas y crema, el toldo granate, las tres sombrillas blancas, las mesas de madera con sus sillas negras (se vuelcan si les das), el bordillo amarillo, la gente de la terraza y la camarera, que…

- Ofrece: `TERRAZA` (4)
- Lo usan: andar.js, sentarse.js, pelea.js, juego.js
- Depende de: escenario.js, tierra.js, puesto.js, humano.js, estado.js, andar.js, rescate.js, postura.js, voces.js, sonido.js, sentarse.js, material.js

## nado.js

NADAR Y TIRARSE DE CABEZA: la postura del crol y el salto, para quien los necesite (el pantalán, el mar, la piscina, un rescate…). poseSwim(h, t, f): crol. f es la brazada (una vuelta entera, de 0 a 1); sin ella, la saca del reloj, y así nadan los demás.…

- Ofrece: `NADO` (6), `poseSwim` (4), `poseDive` (1)
- Lo usan: complejo.js, rescate.js, salvamento.js, pantalan.js, cucana.js, barcos.js, sala.js, juego.js
- Depende de: escenario.js, postura.js, moto.js, estado.js, andar.js, complejo.js, sonido.js, humano.js, mortales.js, rescate.js

## sentarse.js

SENTARSE EN EL BAR DE LA ESQUINA (bar.js): te sientas en cualquier silla libre, viene la camarera, pides y te lo bebes. La camarera es de cada jugador, como el resto de la gente; los demás te ven sentado, con lo que has pedido y dando tragos. A la sala va…

- Ofrece: `SENTAR` (3)
- Lo usan: bar.js, sala.js, juego.js
- Depende de: bar.js, escenario.js, sala.js, tierra.js, andar.js, estado.js, sonido.js, viaje.js, material.js, mareo.js, papel.js, puesto.js, postura.js, surf.js, humano.js, controles.js, viento.js, actividades.js

## vallas.js

SALTAR VALLAS: a pie, de cara a una baranda baja, sale «Saltar la valla» en el botón de subir. Apoya la mano, pasa las piernas y cae al otro lado. Una valla se puede saltar si sus bloques de OBST llevan «va», la altura a la que tiene el pasamanos (paseo.js,…

- Ofrece: `VALLAS` (3)
- Lo usan: andar.js, salto-pie.js, controles.js
- Depende de: escenario.js, calles.js, tierra.js, estado.js, espigon.js, andar.js, sonido.js, viento.js, humano.js, rescate.js, material.js, postura.js, surf.js, actividades.js

## salto-pie.js

SALTAR Y TREPAR A PIE: el botón naranja, cuando no hay nada a lo que subirse. «Saltar» da un brinco hacia delante; si hay agua delante, se tira de cabeza; si hay un escalón alto, un muro o el canto de un muelle, trepa. Desde el agua, lo mismo: se agarra al…

- Ofrece: `BRINCO` (3)
- Lo usan: andar.js, barcos.js, controles.js
- Depende de: espigon.js, andar.js, estado.js, barcos.js, escenario.js, vallas.js, sonido.js, controles.js, viento.js, humano.js, material.js, surf.js, rescate.js, postura.js, actividades.js

## cucana.js

LA CUCAÑA DE LA DÁRSENA: un palo largo y engrasado que sale del muelle por encima del agua, con una bandera en la punta. Siempre hay gente jugando, por turnos: corren por el palo, resbalan, caen al agua, salen por la escala y vuelven a la cola. Su turno sale…

- Ofrece: `CUCANA` (4)
- Lo usan: andar.js, publico.js, controles.js, juego.js
- Depende de: espigon.js, escenario.js, tierra.js, viento.js, rescate.js, andar.js, postura.js, nado.js, chicas.js, estado.js, humano.js, sonido.js, publico.js, barcos.js, controles.js, material.js, surf.js, actividades.js

## publico.js

EL PÚBLICO: mucha gente mirando sin que cueste casi nada. Son figuras de verdad (los bañistas y las chicas del juego, ya con su postura) bajadas a unas 1.900 caras y guardadas en publico.bin; de cada postura se dibujan todas de una vez, cada una con su piel,…

- Ofrece: `PUBLICO` (3)
- Lo usan: cucana.js, acequia-dibujo.js, juego.js
- Depende de: espigon.js, escenario.js, tierra.js, cucana.js

## acequia-dibujo.js

LA DESEMBOCADURA, dibujada: el agua quieta, las piedras, el muro de hormigón, la barandilla de troncos del paso, el palmito y la gente sentada. Tú también te sientas en el muro: el botón naranja, a su lado.

- Ofrece: `MURO` (3)
- Lo usan: andar.js, controles.js, juego.js
- Depende de: acequia.js, espigon.js, espigon-dibujo.js, escolleras.js, escenario.js, vias.js, tierra.js, publico.js, estado.js, andar.js, controles.js, viento.js, humano.js, material.js, surf.js, rescate.js, postura.js, actividades.js

## barcos.js

LOS BARCOS CON SU GENTE, NADAR Y PASAR DE UNO A OTRO · BOTB: la ruta de la barca de wake y de la de pesca cuando no las lleva nadie. Va con la hora, así que todos las ven en el mismo sitio · NAD: nadar (WK.ph === 'nado'): te bajas de la moto o de un barco en…

- Ofrece: `NAD` (17), `BOTB` (5), `CRUCE` (5), `ABO` (4), `fija` (2), `ANU` (1), `anula` (1)
- Lo usan: complejo.js, andar.js, jeep.js, moto.js, pantalan.js, salto-pie.js, cucana.js, controles.js, sala.js, wake.js, kayak.js, velero.js, pesca.js, buceo.js, recoge.js, varadero.js, apnea.js, equipo.js, rescate-partida.js, paramotor.js, mercante.js
- Depende de: viento.js, escenario.js, velero.js, material.js, estado.js, camara.js, andar.js, controles.js, jeep.js, moto.js, salida.js, pantalan.js, complejo.js, nado.js, humano.js, sonido.js, plataformas.js, salto-pie.js, kayak.js, compartir.js, apnea.js, surf.js, postura.js, rescate.js, viaje.js, buceo.js, actividades.js

## papel.js

EL PAPEL DE CADA UNO, LA VIDA Y LOS OBJETOS - Se puede salir de socorrista (desde la torre o desde la posta) o de policía (al volante del buggy o del quad). - Vida de 0 a 100: la quitan los golpes. Con poca, viene un socorrista y te cura; a cero, despiertas en…

- Ofrece: `VID` (22), `RPOLIS` (2), `poliViste` (1)
- Lo usan: andar.js, vuelco.js, jeep.js, policia.js, apoyo.js, control.js, trafico.js, sentarse.js, pelea.js, material.js, controles.js, inicio.js, sala.js, juego.js, viaje.js, recoge.js, menus.js, estibadores.js, fusil.js, motocross.js, paramotor.js, cacos.js, mercante.js
- Depende de: chicas.js, control.js, escenario.js, estado.js, material.js, tierra.js, jeep.js, policia.js, andar.js, viaje.js, sonido.js, base.js, controles.js, viento.js, humano.js, postura.js, rescate.js, trafico.js, puesto.js, recoge.js, sala.js, pantalan.js, compartir.js, pelea.js, guardia.js, fisica.js, socorro.js, iconos.js, inicio.js, cacos.js

## pelea.js

LAS PELEAS · impacto(h, a, H, p): el gesto de recibir, encima de cualquier postura (lo aplica poseHuman): la cabeza y el pecho van hacia donde empuja el golpe, rebotan, las rodillas ceden y la mano sube a la cara. · dale(f, a, k, mio): ha recibido un golpe. Da…

- Ofrece: `PEL` (9)
- Lo usan: humano.js, jeep.js, puesto.js, trafico.js, papel.js, sala.js, gente.js, recoge.js, estibadores.js
- Depende de: escenario.js, estado.js, jeep.js, andar.js, trafico.js, papel.js, sonido.js, material.js, tierra.js, puesto.js, apoyo.js, control.js, paseantes.js, pantalan.js, estibadores.js, recoge.js, socorro.js, bar.js, policia.js, gente.js, sala.js

## chicas.js

LAS CHICAS: tres personajes para elegir en el menú (policía, en bañador y con neopreno) y las que juegan al vóley en biquini. Todas adultas e inventadas. El cuerpo sale de modelos que ya están en el juego: fiesta.glb (bañador y biquini, con tres peinados) y…

- Ofrece: `CHICAS` (6)
- Lo usan: puesto.js, cucana.js, papel.js, material.js, inicio.js, fiesta.js
- Depende de: humano.js, escenario.js, tierra.js, kiters.js, material.js, inicio.js

## viento.js

EL VIENTO Y LOS MODOS: de dónde sopla, con qué fuerza, y lo que cambia entre kite, wing y pádel surf. Es el primero de los que antes formaban juego.js. Aquí están también los vectores de usar y tirar (tmp).

- Ofrece: `angDiff` (80), `WIND` (29), `DEG` (16), `tmp` (5), `FOIL_H` (4), `MODES` (4), `WCH` (2), `windRnd` (2), `WINDS` (1), `compass` (1), `polar` (1), `polarTabla` (1), `sailName` (1), `sombraDelante` (1), `updateWind` (1), `windOf` (1)
- Lo usan: andar.js, vuelco.js, toque.js, jeep.js, moto.js, efoil.js, estela.js, olas.js, surfeo.js, base.js, rescate.js, torre.js, puesto.js, salvamento.js, pantalan.js, policia.js, control.js, plataformas.js, sentarse.js, vallas.js, salto-pie.js, cucana.js, acequia-dibujo.js, barcos.js, papel.js, arnes.js, estado.js, pico.js, controles.js, trucos.js, circulo.js, desenganchado.js, impulso.js, rumbo.js, fisica.js, postura.js, camara.js, minimapa.js, inicio.js, sala.js, juego.js, viaje.js, wake.js, kayak.js, velero.js, pesca.js, pesca-tierra.js, fondo.js, buceo.js, kiters.js, coge-cometa.js, gente.js, compartir.js, recoge.js, futbol.js, futbol-sala.js, futbol-mando.js, tenis.js, perros.js, voley.js, minigolf.js, basquet.js, buggys.js, crono.js, practicos.js, gruas.js, carretillas.js, carretillas-aparca.js, nave.js, varadero.js, skate-fisica.js, skate.js, paseantes.js, venta.js, pareja.js, apnea.js, fusil-captura.js, tubos.js, bots.js, horno-oficio.js, muelle-tren.js, horno.js, remolques.js, arrastre.js, motocross.js, minimotos-carrera.js, paramotor.js, cetaceos.js, rivales.js, aprender.js, drift-humo.js, drift.js, trepador.js, cacos-cine.js, cacos-bots.js, mercante-bots.js
- Depende de: escenario.js, estado.js

## material.js

EL MATERIAL QUE SE VE: el esqueleto de grupos del rider, las tablas, el ala de mano y la cometa con sus líneas. Solo los modelos; cómo se mueven está en fisica.js y postura.js. EL RIDER: riderRoot (posición y rumbo) → trick (giros en el aire) → inner (altura…

- Ofrece: `RIDERS` (39), `body` (35), `HUMAN` (34), `riderRoot` (31), `trick` (30), `inner` (24), `KITE` (20), `RIDER_NAME` (15), `GEAR` (11), `boardGroup` (11), `WING` (8), `RNAMES` (6), `$el` (4), `makeFoilBoard` (4), `makeKiteBoard` (4), `WING_DESIGNS` (3), `KITE_BOARDS` (2), `LINE` (2), `RESTIB` (2), `RSOCOS` (2), `drawWing` (2), `kiteBoard` (2), `wingBoard` (2), `FOIL_BOARDS` (1)
- Lo usan: rotondas.js, humano.js, andar.js, jeep.js, moto.js, surf.js, efoil.js, base.js, rescate.js, torre.js, puesto.js, pantalan.js, policia.js, trafico.js, malabares.js, bar.js, sentarse.js, vallas.js, salto-pie.js, cucana.js, acequia-dibujo.js, barcos.js, papel.js, pelea.js, chicas.js, cometas.js, arnes.js, estado.js, saltos.js, trucos.js, circulo.js, tabla-fuera.js, desenganchado.js, rumbo.js, fisica.js, postura.js, camara.js, sonido.js, inicio.js, sala.js, juego.js, viaje.js, wake.js, kayak.js, velero.js, fiesta.js, pesca.js, pesca-tierra.js, buceo.js, kiters.js, gente.js, compartir.js, futbol-mando.js, tenis.js, voley.js, minigolf.js, basquet.js, gruas-modelo.js, gruas.js, carretillas.js, nave.js, varadero-modelo.js, varadero.js, skate.js, paseantes.js, estibadores.js, apnea.js, equipo.js, partida.js, horno-gente.js, horno-oficio.js, horno.js, motocross.js, rivales.js, salida.js, aprender.js, cacos-gente.js, cacos.js, mejoras/personas.js, mejoras/nitidez.js, mejoras/previa.js, mejoras/memoria.js, furgos.js
- Depende de: escenario.js, tierra.js, base.js, rescate.js, puesto.js, socorro.js, papel.js, chicas.js

## cometas.js

LAS COMETAS: los diseños de la tela (colores inventados, sin marcas), las tablas nuevas y cómo se posa una cometa: tumbada en la arena sobre el borde de ataque, de pie mientras alguien la sujeta, y volando. Lo usan la tuya y las de los kiters.

- Ofrece: `COMETAS` (8)
- Lo usan: andar.js, base.js, pantalan.js, sala.js, kiters.js, coge-cometa.js, gente.js, salida.js
- Depende de: material.js, escenario.js, tierra.js, estado.js, andar.js

## arnes.js

EL ARNÉS, LA BARRA Y LAS LÍNEAS DEL KITE. El arnés se talla sobre el cuerpo de cada uno (se mide su cintura por todo alrededor) y va cosido a los mismos huesos, así que se dobla con él: faja acolchada, barra de acero curva y gancho. Del gancho sale el lazo, y…

- Ofrece: `ARNES` (3)
- Lo usan: postura.js, sala.js, gente.js
- Depende de: escenario.js, viento.js, tierra.js, material.js

## estado.js

EL ESTADO DE LA PARTIDA: el jugador (R), la pausa y el reloj (GAME), las olas, la costa con sus obstáculos y los mensajes en pantalla.

- Ofrece: `R` (127), `GAME` (124), `say` (72), `msg` (23), `solidAt` (16), `SPOT` (9), `WAVES` (7), `setMode` (6), `waveTo` (4), `zoneName` (4), `SPOTS` (3), `waveRide` (3), `waveSet` (3), `waveUnder` (3), `updateWaves` (2), `waveAl` (2), `waveSide` (2), `rodeaPilar` (1)
- Lo usan: escenario.js, complejo.js, espigon-dibujo.js, borde.js, nautico.js, actividades.js, mareo.js, andar.js, vuelco.js, jeep.js, moto.js, surf.js, efoil.js, olas.js, surfeo.js, base.js, rescate.js, voces.js, motores.js, torre.js, puesto.js, socorro.js, salvamento.js, pantalan.js, policia.js, control.js, trafico.js, malabares.js, plataformas.js, bar.js, nado.js, sentarse.js, vallas.js, salto-pie.js, cucana.js, acequia-dibujo.js, barcos.js, papel.js, pelea.js, viento.js, cometas.js, pico.js, controles.js, saltos.js, trucos.js, circulo.js, tabla-fuera.js, desenganchado.js, impulso.js, rumbo.js, fisica.js, postura.js, mortales.js, camara.js, minimapa.js, sonido.js, telon.js, inicio.js, guardia.js, sala.js, juego.js, viaje.js, wake-postura.js, wake-mandos.js, wake.js, kayak.js, velero.js, fiesta.js, pesca.js, pesca-tierra.js, palanca-agua.js, buceo.js, kiters.js, coge-cometa.js, gente.js, compartir.js, recoge.js, musica.js, menus.js, mandos.js, futbol-sala.js, futbol-mando.js, tenis.js, perros.js, manada.js, escuela.js, voley.js, minigolf.js, basquet.js, camiseta.js, buggys.js, crono.js, muelle.js, practicos.js, gruas.js, carretillas.js, carretillas-aparca.js, nave.js, varadero.js, skate.js, paseantes.js, estibadores.js, venta.js, pareja.js, apnea.js, fusil.js, fusil-captura.js, ancla.js, tubos.js, electrico.js, puertas.js, equipo.js, bots.js, rescate-partida.js, partida.js, horno-gente.js, horno-oficio.js, muelle-tren.js, horno.js, zodiac.js, remolques.js, arrastre.js, motocross.js, rampa.js, aparcados.js, minimotos-carrera.js, paramotor.js, cetaceos.js, rivales.js, salida.js, pasa.js, destinos.js, aprender.js, drift-pista.js, drift.js, trepador.js, cacos.js, cacos-choque.js, cacos-bots.js, mercante.js, mercante-bots.js, mejoras/graficos.js, mejoras/fluidez.js, mejoras/nitidez.js, mejoras/mapa.js, mejoras/previa.js, mejoras/memoria.js, mejoras/ligero.js, arranque.js
- Depende de: viento.js, material.js, base.js, andar.js, escenario.js, surf.js, efoil.js, inicio.js, olas.js, muelle.js, tierra.js, espigon.js, minigolf-campo.js, paramotor-campo.js, pista-trazado.js, minimotos-trazado.js, paseo.js

## pico.js

EL PICO: llegar hasta las olas y cogerlas, con tabla de surf o con pádel. Antes, desde la arena se tardaba más de un minuto en coger una. 1. al entrar al agua cerca de las olas se sale ya en dirección a donde rompen, y se rema más deprisa mientras no se vaya…

- Ofrece: `PICO` (3)
- Lo usan: andar.js, base.js, salida.js
- Depende de: estado.js, escenario.js, viento.js, olas.js

## controles.js

LOS CONTROLES: círculos, botones y teclado. Lo apuntan todo en IN, y drawSticks dibuja qué pone en cada botón.

- Ofrece: `IN` (50), `touches` (4), `drawSticks` (2), `readSticks` (2), `stickWords` (2)
- Lo usan: andar.js, jeep.js, moto.js, efoil.js, base.js, pantalan.js, policia.js, sentarse.js, salto-pie.js, cucana.js, acequia-dibujo.js, barcos.js, papel.js, trucos.js, circulo.js, rumbo.js, fisica.js, inicio.js, guardia.js, juego.js, viaje.js, kayak.js, velero.js, pesca.js, pesca-tierra.js, palanca-agua.js, buceo.js, compartir.js, menus.js, mandos.js, futbol-mando.js, tenis.js, voley.js, minigolf.js, basquet.js, gruas.js, carretillas.js, nave.js, varadero.js, skate.js, apnea.js, fusil-captura.js, rescate-partida.js, horno.js, motocross.js, paramotor.js, salida.js, pasa.js, aprender.js, drift.js, trepador.js
- Depende de: escenario.js, rumbo.js, estado.js, andar.js, jeep.js, trepador.js, camara.js, inicio.js, fisica.js, viento.js, papel.js, efoil.js, pantalan.js, actividades.js, pesca.js, velero.js, barcos.js, compartir.js, policia.js, vuelco.js, vallas.js, cucana.js, acequia-dibujo.js, pesca-tierra.js, salto-pie.js, surf.js

## saltos.js

SALTOS de kite y wing: soltar en el momento justo, aterrizaje perfecto, normal o feo, y trucos encadenados

- Ofrece: `SALTO` (4)
- Lo usan: trucos.js, fisica.js, juego.js, aprender.js
- Depende de: estado.js, escenario.js, material.js

## trucos.js

LOS TRUCOS EN EL AIRE: girar encogido y abrirse a tiempo, agarrar la tabla y dar la vuelta a la cometa

- Ofrece: `TRUCO` (11)
- Lo usan: surfeo.js, circulo.js, tabla-fuera.js, desenganchado.js, rumbo.js, fisica.js, postura.js, camara.js, juego.js, wake.js, motocross.js
- Depende de: escenario.js, viento.js, controles.js, estado.js, saltos.js, circulo.js, tabla-fuera.js, desenganchado.js, sonido.js, material.js, impulso.js

## rueda.js

LA RUEDA DE TRUCOS: el círculo partido en ocho que se dibuja en la pantalla. Lo usan el kite (circulo.js) y el skate (skate.js)

- Ofrece: `RUEDA` (2)
- Lo usan: circulo.js, skate.js
- Depende de: escenario.js

## circulo.js

EL CÍRCULO DE TRUCOS DEL KITE: en el aire, todos los trucos salen del círculo derecho, y la barra decide de qué manera se hacen

- Ofrece: `CIRC` (2)
- Lo usan: trucos.js, fisica.js
- Depende de: controles.js, desenganchado.js, estado.js, trucos.js, tabla-fuera.js, escenario.js, rueda.js, postura.js, material.js, viento.js, rumbo.js

## tabla-fuera.js

QUITARSE LA TABLA en el aire con el kite: pasarla por la espalda, lanzarla, enseñarla o volar tumbado con ella en la mano

- Ofrece: `TABF` (8)
- Lo usan: surf.js, trucos.js, circulo.js, desenganchado.js, impulso.js, postura.js, sala.js, skate-fisica.js
- Depende de: escenario.js, sonido.js, trucos.js, estado.js, material.js

## desenganchado.js

LOS TRUCOS DESENGANCHADO: el raley y sus cinco variantes, como en el vídeo que mandó Juanpe

- Ofrece: `RAL` (5)
- Lo usan: trucos.js, circulo.js, fisica.js, postura.js, sala.js
- Depende de: escenario.js, sonido.js, trucos.js, estado.js, viento.js, tabla-fuera.js, material.js, postura.js, humano.js

## impulso.js

EL IMPULSO del kite antes de saltar: sentado a ras de agua contra el canto, y estirón

- Ofrece: `IMPULSO` (3)
- Lo usan: trucos.js, fisica.js, postura.js
- Depende de: escenario.js, estado.js, tabla-fuera.js, andar.js, humano.js, viento.js

## rumbo.js

LOS MANDOS de kite y wing: la barra lleva la cometa (o el ala), el círculo lleva la tabla y el dedo en el centro mueve la cámara

- Ofrece: `RUMBO` (8)
- Lo usan: controles.js, circulo.js, fisica.js, postura.js, camara.js, inicio.js, juego.js, aprender.js
- Depende de: estado.js, viento.js, material.js, escenario.js, camara.js, trucos.js, controles.js, postura.js

## fisica.js

LA FÍSICA de navegar: acelerar, ceñir, planear, saltar, caer y salir a la arena.

- Ofrece: `getUp` (2), `fall` (1), `updateRider` (1)
- Lo usan: papel.js, controles.js, juego.js
- Depende de: viento.js, estado.js, material.js, saltos.js, sonido.js, andar.js, escenario.js, controles.js, base.js, rumbo.js, postura.js, camara.js, sala.js, impulso.js, humano.js, trucos.js, desenganchado.js, surf.js, efoil.js, estela.js, circulo.js

## postura.js

LA POSTURA del cuerpo navegando (J) y el vuelo de la cometa y del ala, con sus líneas.

- Ofrece: `J` (69), `snapKite` (6), `sideOfS` (4), `computePose` (3), `placeRider` (1), `updateKite` (1)
- Lo usan: rotondas.js, andar.js, jeep.js, moto.js, surf.js, efoil.js, base.js, rescate.js, torre.js, puesto.js, socorro.js, salvamento.js, pantalan.js, policia.js, apoyo.js, coches.js, control.js, trafico.js, malabares.js, bar.js, nado.js, sentarse.js, vallas.js, salto-pie.js, cucana.js, acequia-dibujo.js, barcos.js, papel.js, circulo.js, desenganchado.js, rumbo.js, fisica.js, mortales.js, inicio.js, sala.js, juego.js, viaje.js, kayak.js, pesca-tierra.js, buceo.js, kiters.js, gente.js, compartir.js, futbol-figuras.js, tenis.js, perros.js, manada.js, escuela.js, voley.js, minigolf.js, basquet.js, gruas-modelo.js, nave.js, skate-fisica.js, skate.js, paseantes.js, estibadores.js, fusil.js, fusil-captura.js, ancla.js, tubos.js, bots.js, horno-gente.js, horno.js, zodiac.js, motocross.js, paramotor.js, rivales.js, cacos-gente.js, cacos-cine.js, mercante-cine.js, mejoras/personas.js, mejoras/pasos.js, furgos.js
- Depende de: escenario.js, estado.js, andar.js, base.js, tabla-fuera.js, rumbo.js, material.js, trucos.js, viento.js, desenganchado.js, impulso.js, efoil.js, surf.js, humano.js, actividades.js, pantalan.js, arnes.js

## mortales.js

LOS MORTALES AL SALTAR AL AGUA desde el Pantalán: hacia atrás, estirado y con la espalda arqueada, y entra de pies; hacia delante, vuelta y media: agrupado, se abre en el salto del ángel y entra de cabeza. El salto (la altura, el agua, la espuma) es el de…

- Ofrece: `MORTAL` (4)
- Lo usan: pantalan.js, nado.js, sala.js, juego.js
- Depende de: escenario.js, postura.js, andar.js, rescate.js, iconos.js, pantalan.js, estado.js

## camara.js

LAS CÁMARAS de navegar y lo que las acerca o las cambia. La de a pie está en andar.js.

- Ofrece: `CAM` (32), `amort` (30), `engancha` (6), `nextCam` (3), `setCam` (2), `updateCamera` (1)
- Lo usan: andar.js, olas.js, surfeo.js, barcos.js, controles.js, rumbo.js, fisica.js, inicio.js, guardia.js, sala.js, juego.js, viaje.js, wake.js, velero.js, pesca.js, pesca-tierra.js, buceo.js, futbol-mando.js, tenis.js, perros.js, manada.js, voley.js, minigolf.js, basquet.js, gruas.js, carretillas.js, nave.js, varadero-modelo.js, varadero.js, skate-fisica.js, skate.js, paseantes.js, apnea.js, fusil.js, fusil-captura.js, ancla.js, horno.js, remolques.js, salida.js, trepador.js, mejoras/nitidez.js
- Depende de: escenario.js, remolques.js, trepador.js, estado.js, ancla.js, velero.js, pesca.js, buceo.js, actividades.js, viento.js, material.js, rumbo.js, andar.js, trucos.js

## minimapa.js

EL MINIMAPA de la esquina. El mapa grande está en viaje.js.

- Ofrece: `drawMap` (3), `MAP` (2), `mapBg` (2), `mapCv` (1)
- Lo usan: inicio.js, juego.js, mapa-lejos.js, viaje.js, mejoras/fluidez.js
- Depende de: escenario.js, tierra.js, estado.js, jeep.js, andar.js, partida.js, sala.js, pantalan.js, velero.js, pesca.js, buceo.js, rescate.js, policia.js, viento.js

## sonido.js

EL SONIDO hecho a mano: viento, agua, golpes y salpicaduras. La música está en musica.js, y los motores, en motores.js.

- Ofrece: `sfxThump` (66), `sfxBurst` (59), `sfxSplash` (32), `SFX` (23), `sfxUpdate` (4), `sfxSkid` (3), `sfxInit` (2)
- Lo usan: andar.js, vuelco.js, toque.js, jeep.js, moto.js, efoil.js, surfeo.js, base.js, rescate.js, voces.js, motores.js, torre.js, salvamento.js, pantalan.js, policia.js, apoyo.js, control.js, trafico.js, plataformas.js, bar.js, nado.js, sentarse.js, vallas.js, salto-pie.js, cucana.js, barcos.js, papel.js, pelea.js, trucos.js, tabla-fuera.js, desenganchado.js, fisica.js, inicio.js, notas.js, juego.js, viaje.js, wake.js, kayak.js, velero.js, pesca.js, pesca-tierra.js, buceo.js, gente.js, compartir.js, recoge.js, musica.js, menus.js, futbol-mando.js, tenis.js, perros.js, voley.js, minigolf.js, basquet.js, buggys.js, crono.js, muelle.js, gruas.js, carretillas.js, nave.js, varadero.js, skate.js, estibadores.js, venta.js, apnea.js, fusil.js, fusil-captura.js, ancla.js, tubos.js, electrico.js, puertas.js, equipo.js, avioneta.js, bots.js, rescate-partida.js, partida.js, horno-gente.js, muelle-tren.js, horno.js, remolques.js, arrastre.js, motocross.js, minimotos-carrera.js, paramotor.js, cetaceos.js, salida.js, pasa.js, aprender.js, drift-pista.js, drift.js, trepador.js, cacos.js, cacos-cine.js, cacos-choque.js, mercante.js, mercante-cine.js, mercante-bots.js
- Depende de: estado.js, notas.js, escenario.js, material.js

## telon.js

EL TELÓN: al pulsar JUGAR, una pantalla de carga hasta que la playa está de verdad lista. Lo que da parones al empezar (llegan los cuerpos de los kiters de al lado, se preparan sus materiales, se buscan los caminos de los paseantes) pasa detrás, y con más…

- Ofrece: `TELON` (4)
- Lo usan: inicio.js, juego.js, paseantes.js, mejoras/previa.js
- Depende de: humano.js, estado.js, base.js, mejoras/previa.js

## inicio.js

LA PANTALLA DE INICIO: elegir modo, material y personaje, y el botón JUGAR. Cargar los personajes (loadModels). La pausa y los botones de la partida están en menus.js.

- Ofrece: `faceSkin` (6), `setRider` (3), `showPanel` (3), `toWaves` (3), `setBoard` (2), `toOpenSea` (2), `gearSum` (1), `goTxt` (1), `loadModels` (1), `salen` (1), `sigue` (1), `togglePause` (1)
- Lo usan: base.js, rescate.js, torre.js, puesto.js, policia.js, papel.js, chicas.js, estado.js, controles.js, sala.js, juego.js, menus.js, gruas-modelo.js, equipo.js, partida.js, salida.js, destinos.js, aprender.js, cacos-gente.js, cacos.js, arranque.js
- Depende de: viento.js, escenario.js, iconos.js, estado.js, material.js, andar.js, base.js, papel.js, camara.js, sonido.js, partida.js, humano.js, postura.js, olas.js, efoil.js, jeep.js, sala.js, controles.js, juego.js, salida.js, rumbo.js, minimapa.js, menus.js, telon.js, rescate.js, puesto.js, gruas-modelo.js, chicas.js, surf.js, pelo.js

## guardia.js

LA GUARDIA: todo lo que llega de otros jugadores pasa por aquí antes de que el juego lo use. Por qué: en la sala escribe cada uno desde su móvil. Si a uno le falla el juego (o hace el gamberro), a los demás no les puede pasar nada. 1. ficha(st): deja cada dato…

- Ofrece: `GUARDIA` (5)
- Lo usan: trafico.js, papel.js, sala.js, juego.js, horno.js
- Depende de: sala.js, estado.js, andar.js, camara.js, controles.js, apnea.js

## sala.js

LA SALA: lo que cada uno manda (netSend), cómo se dibuja a los demás (updatePeers, posePeer), ir con ellos y los récords. Lo que viaja no cambia de forma: conviven versiones distintas. Si tocas algo, pasa pruebas/sala.mjs. ONLINE: una sala para todos los que…

- Ofrece: `NET` (54), `esc` (11), `SALA_P` (5), `makeLabel` (5), `myName` (4), `REC` (3), `makeWingFor` (2), `netEspera` (1), `netSend` (1), `peerData` (1), `peerGone` (1), `recSave` (1), `recShow` (1), `roomJoinOrCreate` (1), `updatePeers` (1)
- Lo usan: vuelco.js, moto.js, surfeo.js, base.js, rescate.js, motores.js, salvamento.js, policia.js, control.js, trafico.js, sentarse.js, papel.js, pelea.js, fisica.js, minimapa.js, inicio.js, guardia.js, notas.js, juego.js, viaje.js, wake.js, kayak.js, velero.js, pesca.js, buceo.js, gente.js, compartir.js, recoge.js, menus.js, futbol-sala.js, futbol-mando.js, tenis.js, voley.js, minigolf.js, crono.js, gruas.js, carretillas.js, carretillas-aparca.js, nave.js, varadero.js, skate.js, estibadores.js, apnea.js, puertas.js, equipo.js, bots.js, rescate-partida.js, partida.js, horno-modelo.js, horno.js, zodiac.js, remolques.js, motocross.js, aparcados.js, minimotos-carrera.js, paramotor.js, rivales.js, drift.js, cacos.js, cacos-bots.js, rescate-motos.js, mercante.js, mercante-bots.js
- Depende de: escenario.js, material.js, notas.js, guardia.js, estado.js, andar.js, viento.js, jeep.js, pantalan.js, compartir.js, aparcados.js, pesca.js, apnea.js, ancla.js, buceo.js, velero.js, nado.js, barcos.js, kayak.js, policia.js, control.js, vuelco.js, motocross.js, futbol-mando.js, crono.js, minimotos-carrera.js, drift.js, gruas.js, carretillas.js, nave.js, varadero.js, skate.js, paramotor.js, remolques.js, estibadores.js, rescate.js, tenis.js, voley.js, sentarse.js, minigolf.js, horno.js, papel.js, fusil.js, trafico.js, base.js, tabla-fuera.js, desenganchado.js, humano.js, cometas.js, arnes.js, efoil.js, postura.js, mortales.js, pelea.js, surf.js, partida.js, camara.js, inicio.js

## notas.js

LAS NOTAS DE VOZ: mantener pulsado el micro, hablar y soltar. Las oyen todos los de la sala.

- Ofrece: `MIC` (9), `onVoice` (1), `voceaVieja` (1)
- Lo usan: voces.js, sonido.js, sala.js, musica.js, venta.js, equipo.js, bots.js, rescate-partida.js, partida.js
- Depende de: iconos.js, escenario.js, sala.js, musica.js, sonido.js

## juego.js

THE BEACH — kitesurf, wing foil y mucho más, en mundo libre por la bahía del Puerto de Sagunto. El escenario es el real a escala 1:1 (mapa.js, escenario.js y tierra.js); andar por la arena está en andar.js. Mar en -Z. Rumbos: +X = sur (Pantalán), -X = norte…

- Ofrece: `frame` (5), `clock` (4), `qualVuelve` (4), `QUAL` (3), `PANT` (1), `PREP` (1), `hud` (1), `quality` (1), `sombras` (1)
- Lo usan: inicio.js, menus.js, tenis.js, voley.js, minigolf.js, horno.js, mejoras/fluidez.js, mejoras/nitidez.js, mejoras/previa.js, mejoras/memoria.js, mejoras/ligero.js, arranque.js
- Depende de: escenario.js, estado.js, humano.js, controles.js, material.js, viento.js, actividades.js, pantalan.js, andar.js, jeep.js, efoil.js, surfeo.js, surf.js, guardia.js, telon.js, aparcados.js, compartir.js, vuelco.js, fisica.js, postura.js, acuaticas.js, zodiac.js, mareo.js, sentarse.js, bar.js, rotondas.js, furgos.js, malabares.js, velero.js, pesca.js, buceo.js, nautico.js, sala.js, partida.js, mortales.js, kiters.js, futbol-mando.js, tenis.js, voley.js, perros.js, escuela.js, minigolf.js, complejo.js, nado.js, basquet.js, ancla.js, apnea.js, fusil.js, tubos.js, crono.js, minimotos-carrera.js, rescate-luz.js, horno.js, paramotor.js, cetaceos.js, muelle-tren.js, muelle.js, borde.js, astillero.js, espigon-dibujo.js, cucana.js, publico.js, acequia-dibujo.js, pesca-tierra.js, practicos.js, gruas.js, carretillas.js, nave.js, varadero.js, skate.js, paseantes.js, estibadores.js, venta.js, pareja.js, puertas.js, policia.js, control.js, trafico.js, papel.js, recoge.js, arrastre.js, remolques.js, electrico.js, drift.js, trepador.js, cacos.js, buggys.js, motocross.js, rivales.js, pista.js, moto.js, rescate.js, torre.js, puesto.js, motores.js, calles.js, base.js, olas.js, estela.js, salida.js, pasa.js, saltos.js, trucos.js, rumbo.js, aprender.js, minimapa.js, sonido.js, voces.js, camara.js, rescate-partida.js, inicio.js

## mapa-lejos.js

EL MAPA, MÁS ALLÁ DE LO DETALLADO: lo que queda tierra adentro y a los lados sale de la foto de lejos (lejos.jpg, PNOA © IGN), la misma que se ve en el suelo, para que no se note dónde acaba una parte y empieza otra. En el mapa grande se pone la foto (dibuja,…

- Ofrece: `MAPALEJOS` (1)
- Lo usan: viaje.js
- Depende de: tierra.js, minimapa.js, escenario.js

## viaje.js

EL MAPA EN GRANDE: se abre al tocar el pequeño. Se arrastra, se acerca con dos dedos (o la rueda, o + y −) y, al pinchar un sitio, te lleva: a la arena o a la calle, andando y con tu material; al agua, en electrofoil si ibas a pie; y si vas en el jeep o en el…

- Ofrece: `nearestSpot` (34), `landAt` (26), `PLACES` (25), `bigEl` (20), `footOK` (7), `seaOK` (7), `BIG` (5), `sailAt` (3), `bigClamp` (1), `bigCv` (1), `bigG` (1), `bigXY` (1), `closeMap` (1), `drawBig` (1), `irSitio` (1), `openMap` (1), `travel` (1)
- Lo usan: complejo.js, andar.js, vuelco.js, moto.js, rescate.js, salvamento.js, pantalan.js, sentarse.js, barcos.js, papel.js, wake.js, kayak.js, velero.js, pesca.js, buceo.js, compartir.js, recoge.js, menus.js, futbol-mando.js, tenis.js, perros.js, voley.js, minigolf.js, basquet.js, crono.js, gruas.js, carretillas.js, carretillas-aparca.js, nave.js, varadero.js, skate.js, apnea.js, electrico.js, equipo.js, anfora.js, bots.js, rescate-partida.js, partida.js, horno.js, zodiac.js, remolques.js, arrastre.js, motocross.js, rampa.js, minimotos-carrera.js, paramotor.js, salida.js, destinos.js, aprender.js, cacos.js, cacos-cine.js, mejoras/mapa.js, furgos.js
- Depende de: base.js, surf.js, tierra.js, escenario.js, paseo.js, pantalan.js, iconos.js, minimapa.js, mapa-lejos.js, muelle-nuevo.js, nautico.js, estado.js, olas.js, plataformas.js, acuaticas.js, zodiac.js, moto.js, jeep.js, papel.js, policia.js, control.js, quad.js, partida.js, sala.js, velero.js, pesca.js, buceo.js, rescate.js, sonido.js, controles.js, andar.js, espigon.js, borde.js, humano.js, efoil.js, material.js, viento.js, camara.js, postura.js

## wake-pantalla.js

LA PANTALLA DEL WAKE: sus marcadores y sus botones, con sus estilos. Lo usa solo wake.js, que le pasa lo que necesita: ahí dentro R, IN, CAM… son los del wake, no los del resto del juego.

- Ofrece: `WAKE_PANTALLA` (1)
- Lo usan: wake.js
- Depende de: nada

## wake-agua.js

EL AGUA DEL WAKE: el circuito de la barca y la forma de la estela que deja, que es por donde se salta. Lo usa solo wake.js, que le pasa lo que necesita: ahí dentro R, IN, CAM… son los del wake, no los del resto del juego.

- Ofrece: `WAKE_AGUA` (1)
- Lo usan: wake.js
- Depende de: escenario.js

## wake-tabla.js

LAS TABLAS DE WAKE: las cuatro, con sus botas. Primero de cajas y, cuando llega equipo.glb, las de Blender. Lo usa solo wake.js, que le pasa lo que necesita: ahí dentro R, IN, CAM… son los del wake, no los del resto del juego.

- Ofrece: `WAKE_TABLA` (1)
- Lo usan: wake.js
- Depende de: escenario.js

## wake-postura.js

LA POSTURA HACIENDO WAKE: cómo dobla las piernas, coge la maneta y agarra la tabla. Lo usa solo wake.js, que le pasa lo que necesita: ahí dentro R, IN, CAM… son los del wake, no los del resto del juego.

- Ofrece: `WAKE_POSTURA` (1)
- Lo usan: wake.js
- Depende de: estado.js, escenario.js

## wake-efectos.js

EL AGUA QUE LEVANTA LA TABLA: las cortinas del canto y el rastro de espuma. Lo usa solo wake.js, que le pasa lo que necesita: ahí dentro R, IN, CAM… son los del wake, no los del resto del juego.

- Ofrece: `WAKE_EFECTOS` (1)
- Lo usan: wake.js
- Depende de: escenario.js

## wake-mandos.js

LOS MANDOS DEL WAKE: los dos círculos (con sus vueltas y toques) y las teclas, y cómo se dibujan. Lo usa solo wake.js, que le pasa lo que necesita: ahí dentro R, IN, CAM… son los del wake, no los del resto del juego.

- Ofrece: `WAKE_MANDOS` (1)
- Lo usan: wake.js
- Depende de: escenario.js, estado.js

## wake-trucos.js

LOS TRUCOS: qué agarre es según hacia dónde va el dedo, cuánto vale cada truco y cómo se llama. Lo usa solo wake.js, que le pasa lo que necesita: ahí dentro R, IN, CAM… son los del wake, no los del resto del juego.

- Ofrece: `WAKE_TRUCOS` (1)
- Lo usan: wake.js
- Depende de: nada

## wake.js

LA BARCA Y EL WAKE: la barca amarrada en el náutico. Te subes, y o la conduces o haces wake detrás de ella. La física de la estela, la cuerda, los saltos y los trucos es la del juego de wakeboard, tal cual (este archivo lo monta trabajo/mapa/wake.py a partir…

- Ofrece: nada
- Lo usan: nadie
- Depende de: escenario.js, andar.js, estado.js, material.js, sonido.js, camara.js, sala.js, wake-pantalla.js, wake-agua.js, wake-tabla.js, wake-postura.js, wake-efectos.js, wake-mandos.js, humano.js, wake-trucos.js, trucos.js, viento.js, barcos.js, viaje.js, actividades.js

## kayak.js

LOS KAYAKS (los pinta PIR, en velero.js): SE COGEN LOS QUE VAN REMANDO, NADANDO, Y LOS QUE ESPERAN EN LA ARENA, A PIE El de la arena no tiene dueño (k.solo): te sientas, se desliza hasta el agua (S.bota) y, si te vas lejos, vuelve a su sitio. Su dueño cae al…

- Ofrece: `KAY` (5)
- Lo usan: andar.js, barcos.js, sala.js, velero.js, compartir.js
- Depende de: escenario.js, velero.js, estado.js, puesto.js, sonido.js, jeep.js, andar.js, plataformas.js, recoge.js, salvamento.js, viaje.js, viento.js, barcos.js, base.js, controles.js, humano.js, material.js, surf.js, postura.js, sala.js, compartir.js, actividades.js

## velero.js

EL VELERO: un Endurance 44, ketch de dos palos, copiado de las fotos (13,40 × 4,00 m; modelo en trabajo/mapa/ketch_modelo.js). Vive en el náutico, al otro lado del pantalán de la barca de wake: sale marcha atrás, iza las velas, sube hasta Canet, baja por la…

- Ofrece: `KET` (17), `PIR` (6)
- Lo usan: barcos.js, controles.js, camara.js, minimapa.js, sala.js, juego.js, viaje.js, kayak.js, fiesta.js, pesca.js, buceo.js, gente.js, recoge.js, mandos.js, escuela.js, apnea.js, ancla.js, equipo.js, cetaceos.js
- Depende de: escenario.js, tierra.js, viento.js, pantalan.js, ancla.js, estado.js, controles.js, sonido.js, humano.js, puesto.js, sala.js, material.js, jeep.js, viaje.js, barcos.js, andar.js, camara.js, moto.js, partida.js, base.js, kayak.js, rescate.js, actividades.js

## fiesta.js

LA FIESTA DEL VELERO: cinco invitadas (inventadas, adultas) en bañador, con su copa, bailando por la cubierta mientras el patrón navega. El cuerpo es fiesta.glb (herramientas/fiesta73.py): dos bañadores y tres peinados. Bailan con la hora, así que todos las…

- Ofrece: `FIESTA` (1)
- Lo usan: ancla.js
- Depende de: velero.js, escenario.js, tierra.js, chicas.js, humano.js, material.js, estado.js, puesto.js

## pesca.js

LA BARCA DE PESCA: una cabinada de 5 metros como la de las fotos (casco de tingladillo, cabina baja, parabrisas ahumado en pico, tapas de madera), amarrada en el sitio que marcó en el mapa. Se lleva, se para, se saca la caña, se lanza y pican doradas (cerca),…

- Ofrece: `PES` (13)
- Lo usan: controles.js, camara.js, minimapa.js, sala.js, juego.js, viaje.js, pesca-tierra.js, buceo.js, gente.js, mandos.js, apnea.js, equipo.js, cetaceos.js
- Depende de: escenario.js, tierra.js, sala.js, material.js, barcos.js, andar.js, estado.js, humano.js, viento.js, controles.js, sonido.js, velero.js, camara.js, motores.js, viaje.js, actividades.js

## pesca-tierra.js

PESCAR DESDE TIERRA: en los espigones y los muelles hay siempre gente con su caña, su cubo y su caja. Te acercas a uno y te deja la suya: con el botón naranja la coges, te pones en su sitio y él se queda al lado mirando. Al devolverla, sigue pescando. Es la…

- Ofrece: `PESTI` (3)
- Lo usan: andar.js, controles.js, juego.js
- Depende de: espigon.js, escenario.js, pesca.js, tierra.js, andar.js, rescate.js, postura.js, estado.js, material.js, sonido.js, humano.js, viento.js, controles.js, surf.js, camara.js, escolleras.js, espigon-dibujo.js, puesto.js, actividades.js

## fondo.js

EL FONDO DEL MAR: lo que se ve buceando (buceo.js). Es una escena aparte que se dibuja en lugar de la otra cuando la cámara está bajo el agua: fondo moreno de roca y arena, posidonia, gorgonias, esponjas, bancos de peces, delfines, mantas, caballitos, tortuga,…

- Ofrece: `AG` (6)
- Lo usan: buceo.js, apnea.js, fusil.js, fusil-captura.js, ancla.js, partida.js
- Depende de: escenario.js, cetaceos-modelo.js, viento.js

## palanca-agua.js

EL CÍRCULO DE SUBIR Y BAJAR: el de la derecha al bucear, con botella (buceo.js), a pulmón (apnea.js) o con el fusil. Hacia arriba subes y hacia abajo bajas, más deprisa cuanto más lejos lleves el dedo; a los lados, gira la vista. La vista va siempre con el…

- Ofrece: `PROFUNDO` (2)
- Lo usan: buceo.js, apnea.js
- Depende de: iconos.js, controles.js, estado.js

## buceo.js

EL CENTRO DE BUCEO: el edificio del náutico, dos neumáticas abarloadas al muelle, junto al primer pantalán, y veinte personas con traje. Cargan botellas y aletas, salen las dos juntas, fondean en un sitio (cada viaje en uno distinto), se tiran, bucean y…

- Ofrece: `BUC` (9)
- Lo usan: barcos.js, camara.js, minimapa.js, sala.js, juego.js, viaje.js, gente.js, apnea.js, fusil.js
- Depende de: escenario.js, tierra.js, barcos.js, humano.js, postura.js, andar.js, fondo.js, viento.js, sonido.js, pantalan.js, estado.js, sala.js, velero.js, pesca.js, palanca-agua.js, material.js, camara.js, viaje.js, fusil.js, fusil-captura.js, controles.js, iconos.js, apnea.js, ancla.js, motores.js, actividades.js

## kiters.js

LOS GRUPOS DE KITERS, donde está el material: descansan en la arena, cogen su tabla, uno les sujeta la cometa por el borde de ataque y la suelta cuando le hacen la señal, entran al agua, navegan y saltan, salen, les recogen la cometa y vuelven a sentarse. Todo…

- Ofrece: `KITERS` (12)
- Lo usan: andar.js, base.js, chicas.js, juego.js, coge-cometa.js, gente.js, perros.js, escuela.js, venta.js, pareja.js, salida.js, furgos.js
- Depende de: escenario.js, viento.js, tierra.js, cometas.js, andar.js, base.js, humano.js, puesto.js, postura.js, estado.js, material.js, trafico.js

## coge-cometa.js

COGER EL MATERIAL DESDE LA COMETA (o el ala) que está en la arena, y no solo desde su tabla

- Ofrece: `PRESTA` (3)
- Lo usan: andar.js, base.js, gente.js
- Depende de: estado.js, kiters.js, viento.js, escenario.js, base.js, cometas.js, andar.js, gente.js

## gente.js

LA GENTE DEL MAR: riders de cometa, de wing, surfistas y motos de agua que andan solos por toda la costa. Su sitio sale de la hora (y del viento, que también sale de la hora): en todos los móviles de la sala se ven en el mismo punto. Los de cometa y wing van y…

- Ofrece: `GMAR` (2)
- Lo usan: pelea.js, coge-cometa.js
- Depende de: viento.js, escenario.js, kiters.js, estado.js, olas.js, tierra.js, cometas.js, material.js, sala.js, surf.js, acuaticas.js, andar.js, base.js, jeep.js, postura.js, humano.js, velero.js, pesca.js, buceo.js, moto.js, zodiac.js, pelea.js, sonido.js, trafico.js, arnes.js, coge-cometa.js

## compartir.js

LOS VEHÍCULOS SON DE TODOS: en la sala hay un solo jeep, un quad, una moto… Quien lo conduce manda dónde está y los demás mueven el suyo con él. Lo que uno deja, otro lo coge donde esté; y si alguien conduce, otro se sube detrás o al lado. c.who = quién de la…

- Ofrece: `SH` (17)
- Lo usan: andar.js, jeep.js, moto.js, salvamento.js, control.js, trafico.js, barcos.js, papel.js, controles.js, sala.js, juego.js, kayak.js, recoge.js, zodiac.js, remolques.js, aparcados.js, minimotos-carrera.js
- Depende de: sala.js, escenario.js, jeep.js, andar.js, pantalan.js, estado.js, viaje.js, base.js, trafico.js, moto.js, viento.js, sonido.js, policia.js, humano.js, controles.js, postura.js, kayak.js, material.js, recoge.js, actividades.js

## recoge.js

LOS AYUDANTES: lo que se queda tirado vuelve a su sitio · Motos de agua, jeep, quads, buggys, zodiacs, el cupé y los del tráfico (que vuelven a su ruta): si nadie los usa ni está cerca, un ayudante se sube y los lleva de vuelta. En la sala lo hace uno solo (el…

- Ofrece: `RCG` (14)
- Lo usan: papel.js, pelea.js, juego.js, kayak.js, compartir.js, buggys.js, carretillas-aparca.js, electrico.js, zodiac.js, remolques.js, arrastre.js, motocross.js, paramotor.js, drift.js
- Depende de: jeep.js, sala.js, compartir.js, estado.js, escenario.js, trafico.js, papel.js, pelea.js, velero.js, calles.js, plataformas.js, andar.js, remolques.js, pantalan.js, moto.js, sonido.js, barcos.js, viaje.js, tierra.js, viento.js, humano.js, puesto.js, actividades.js, base.js

## musica.js

LA MÚSICA DE FONDO: canciones de Kevin MacLeod (incompetech.com), licencia CC BY 4.0: hay que nombrarle siempre (trabajo/musica/macleod.py) Cada cosa que coges tiene su estilo: al cambiar, la que suena se apaga y entra la otra, por donde se quedó. en Pausa se…

- Ofrece: `MUS` (3), `musCoche` (1)
- Lo usan: jeep.js, notas.js, menus.js, electrico.js
- Depende de: jeep.js, policia.js, estado.js, control.js, actividades.js, pantalan.js, andar.js, surf.js, sonido.js, notas.js, electrico.js, escenario.js

## menus.js

LOS MENÚS: los botones de la partida con su dibujo, la pausa (música, sonido, cámara, voz…), los accesos del inicio y la ayuda por temas. Los botones de antes siguen en la página, sin verse (.bb): aquí se pulsan ellos, y así el resto del juego no cambia. Los…

- Ofrece: `MENUS` (7)
- Lo usan: inicio.js, futbol-mando.js, tenis.js, basquet.js, equipo.js, partida.js, destinos.js
- Depende de: estado.js, escenario.js, controles.js, sonido.js, juego.js, iconos.js, musica.js, inicio.js, viaje.js, sala.js, papel.js, andar.js, pantalan.js

## mandos.js

LOS MANDOS de lo que se conduce: un pulgar dirige (volante) y el otro hace cosas (pedales, palanca del motor, soltar la vela). Antes eran dos círculos para todo. Ahora, para mirar, se desliza el dedo por la mitad derecha de la pantalla. ped coches, quads y…

- Ofrece: nada
- Lo usan: nadie
- Depende de: escenario.js, iconos.js, controles.js, estado.js, trepador.js, andar.js, velero.js, pesca.js, jeep.js, motocross.js

## futbol-campo.js

EL CAMPO DE FÚTBOL, en el solar que hay junto a la rotonda del control del Puerto (SOLAR, en tierra.js). Aquí está lo que se ve: el césped con sus líneas, las porterías con red, las vallas, los banquillos, el marcador, el balón y las 22 futbolistas con su…

- Ofrece: `CAMPO` (4)
- Lo usan: futbol.js, futbol-figuras.js, futbol-sala.js, futbol-mando.js
- Depende de: tierra.js, escenario.js, humano.js

## futbol.js

EL PARTIDO DE FÚTBOL: once contra once en el campo de futbol-campo.js. Aquí está cómo se juega: el balón, los pases, los tiros, las porteras, lo que piensa cada bot y las reglas (saques, córner, goles y tiempo). No hay faltas ni fuera de juego. Los botones y…

- Ofrece: `PARTIDO` (3)
- Lo usan: futbol-figuras.js, futbol-sala.js, futbol-mando.js
- Depende de: futbol-campo.js, escenario.js, viento.js, andar.js

## futbol-figuras.js

LAS FUTBOLISTAS EN MARCHA: coloca a las 22 donde dice PARTIDO (futbol.js) y les pone la postura: correr, chutar, meter el pie, estirarse, cabecear, sacar con las manos y celebrar. También pinta el balón rodando y las señales del suelo. Las que están lejos de…

- Ofrece: `FIGFUT` (1)
- Lo usan: futbol-mando.js
- Depende de: futbol.js, futbol-campo.js, rescate.js, escenario.js, andar.js, postura.js, humano.js

## futbol-sala.js

EL PARTIDO POR LA SALA: quién lleva a cada futbolista, quién mueve a los bots y dónde está el balón, para que todos vean el mismo partido. Son tres claves nuevas: fu tu jugadora: [cuál, u, v, hacia dónde mira, velocidad, gesto, pide el balón, desde cuándo] fj…

- Ofrece: `FUTSALA` (1)
- Lo usan: futbol-mando.js
- Depende de: futbol.js, escenario.js, sala.js, tierra.js, estado.js, viento.js, futbol-campo.js

## futbol-mando.js

JUGAR AL FÚTBOL: eliges a una de las 22 y juegas con ella; las demás son bots o gente de la sala. Aquí están la pantalla para elegir, los botones, la cámara y los sonidos. Cómo se juega está en futbol.js, y lo que va por la sala, en futbol-sala.js.

- Ofrece: `FUT` (2)
- Lo usan: sala.js, juego.js
- Depende de: futbol.js, futbol-campo.js, futbol-sala.js, sonido.js, escenario.js, estado.js, iconos.js, sala.js, menus.js, andar.js, tierra.js, viaje.js, mejoras/memoria.js, material.js, controles.js, viento.js, humano.js, surf.js, camara.js, actividades.js, futbol-figuras.js

## tenis.js

EL TENIS: las tres pistas que hay junto al parking (avenida.js) y la azul del complejo (complejo.js). En la del centro y en esa se juega un partido contra un rival que lleva el juego: a individuales, el primero que gana cuatro juegos. u va de fondo a fondo y v…

- Ofrece: `TENIS` (2)
- Lo usan: sala.js, juego.js
- Depende de: avenida.js, complejo.js, escenario.js, calles.js, estado.js, tierra.js, aparcamiento.js, sonido.js, viento.js, camara.js, andar.js, controles.js, sala.js, rescate.js, postura.js, material.js, humano.js, iconos.js, menus.js, viaje.js, juego.js, surf.js, actividades.js

## perros.js

LA PLAYA DE PERROS, junto al Náutico: gente en el agua tirándoles la pelota, una pareja bañándose con el suyo, dos que se persiguen por la orilla, uno de paseo y otro tumbado con su dueña. Si te acercas a los que van sueltos, vienen a saludarte. Son inventados…

- Ofrece: `PERROS` (4)
- Lo usan: juego.js, manada.js, escuela.js, paseantes.js
- Depende de: escenario.js, tierra.js, viento.js, camara.js, humano.js, estado.js, sonido.js, kiters.js, puesto.js, postura.js, andar.js, manada.js, viaje.js

## manada.js

LA CHICA DE LOS PERROS, en la playa de perros (perros.js): morena, bajita y con una manada de todas las razas. Va de la arena al agua y del agua a la arena, y ellos con ella: unos nadan, otros corretean por la orilla, otros se sientan a esperarla y todos se…

- Ofrece: `MANADA` (1)
- Lo usan: perros.js
- Depende de: perros.js, camara.js, estado.js, escenario.js, tierra.js, postura.js, puesto.js, voces.js, andar.js

## escuela.js

LA ESCUELA DE LA PLAYA DE PERROS: tres monitoras, con camiseta azul y MONITORA en la espalda, enseñan a los niños. En la arena, con las tablas, a ponerse de pie para hacer surf; en la orilla, a subirse al kayak y dar una vuelta; y más adentro, al paddle surf.…

- Ofrece: `ESCUELA` (1)
- Lo usan: juego.js
- Depende de: perros.js, escenario.js, postura.js, andar.js, tierra.js, kiters.js, surf.js, base.js, velero.js, puesto.js, humano.js, estado.js, trafico.js

## voley.js

EL VÓLEY PLAYA: las redes del Pantalán, del Puerto y de Canet. En una de cada sitio siempre hay un partido de dos contra dos; si te acercas, te metes y ocupas el puesto de uno del juego. Si vienen más de la sala, van quitando a los demás y, cuando ya no…

- Ofrece: `VOLEY` (2)
- Lo usan: sala.js, juego.js
- Depende de: paseo.js, calles.js, escenario.js, tierra.js, estado.js, sonido.js, sala.js, viento.js, camara.js, andar.js, controles.js, postura.js, puesto.js, rescate.js, material.js, iconos.js, juego.js, viaje.js, humano.js, surf.js, actividades.js

## minigolf.js

EL MINIGOLF, el juego: la taquilla, los turnos, los mandos, la cámara y el marcador. Los hoyos y cómo rueda la bola están en minigolf-campo.js, y lo que se ve, en minigolf-dibujo.js. En la taquilla sale el botón de entrar. Los que se juntan en ella salen en la…

- Ofrece: `MINIGOLF` (2)
- Lo usan: sala.js, juego.js
- Depende de: minigolf-campo.js, escenario.js, sala.js, estado.js, minigolf-dibujo.js, sonido.js, andar.js, tierra.js, rescate.js, postura.js, viento.js, controles.js, humano.js, material.js, surf.js, camara.js, iconos.js, juego.js, viaje.js, actividades.js, puesto.js

## basquet.js

EL BÁSQUET: uno contra uno a media pista, en la roja del complejo (su sitio y sus canastas están en complejo.js). El primero que llega a 11: de fuera del arco vale dos y de dentro, uno; quien encaja saca, y tras un rebote ganado al otro hay que salir del arco.…

- Ofrece: `BASQUET` (1)
- Lo usan: juego.js
- Depende de: complejo.js, escenario.js, estado.js, sonido.js, camara.js, viento.js, andar.js, controles.js, rescate.js, postura.js, material.js, humano.js, iconos.js, menus.js, viaje.js, surf.js, actividades.js

## pista.js

EL CIRCUITO DE BUGGYS, lo que se ve: la tierra con sus rodadas, el barro y los charcos, el arco de salida con su semáforo, los neumáticos de las curvas, los carteles y el aparcamiento. Por dónde va y qué altura tiene cada sitio está en pista-trazado.js…

- Ofrece: `PISTA` (6)
- Lo usan: juego.js, buggys.js, crono.js, motocross.js, paramotor.js, rivales.js
- Depende de: pista-trazado.js, escenario.js, coches.js, tierra.js

## motocross-fisica.js

LA FÍSICA DE LAS MOTOS DE MOTOCROSS Y DE LOS BUGGYS: un cuerpo que sube, baja y cabecea sobre dos ruedas (o dos ejes), cada una con su muelle. Sin dibujo ni mandos (motocross.js y buggys.js), así que se puede probar sola: solo pregunta por la altura del suelo.…

- Ofrece: `MXFIS` (2)
- Lo usan: buggys.js, motocross.js
- Depende de: nada

## camiseta.js

LA CAMISETA DE IR EN MOTO: suelta y movida por el viento. La lleva quien va en las motos de motocross (motocross.js), con el casco. Se hace con el torso de banista.glb, que ya está cargado y tiene los mismos huesos que los personajes: se hincha un poco y el…

- Ofrece: `CAMISETA` (1)
- Lo usan: motocross.js
- Depende de: escenario.js, rescate.js, estado.js

## buggys-modelo.js

CÓMO SON LOS DOS BUGGYS DEL CIRCUITO, de dos plazas: el de la lona morada con los muelles naranjas y el negro de la uve amarilla con la rueda de repuesto en el techo. Nombres y emblemas inventados. Cómo se mueven está en buggys.js. Ejes: +X = hacia delante, +Z…

- Ofrece: `BUGMOD` (1)
- Lo usan: buggys.js
- Depende de: coches.js, escenario.js, tierra.js

## buggys.js

CÓMO SE MUEVEN LOS BUGGYS: la suspensión, los saltos, el barro que se les pega y el escape, que petardea con el corte de encendido y echa fuego. Su forma está en buggys-modelo.js y la pista en pista.js. Son de dos plazas (compartir.js: K.pl). Pesan más que las…

- Ofrece: `BUGGYS` (3)
- Lo usan: jeep.js, juego.js, rivales.js
- Depende de: escenario.js, andar.js, motocross-fisica.js, viento.js, sonido.js, pista.js, estado.js, pista-trazado.js, buggys-modelo.js, jeep.js, recoge.js, calles.js

## crono.js

LA CRONO DEL CIRCUITO: con un buggy te paras en la salida, el semáforo cuenta tres y son tres vueltas. Solo contra el reloj o, si hay otro jugador parado también en la salida, uno contra otro: los dos con el mismo semáforo y gana quien haga menos tiempo. El…

- Ofrece: `CRONO` (3)
- Lo usan: sala.js, juego.js, rivales.js
- Depende de: pista-trazado.js, escenario.js, sala.js, jeep.js, andar.js, estado.js, pista.js, viento.js, rivales.js, sonido.js, tierra.js, viaje.js

## camion-modelo.js

LOS CAMIONES DEL PUERTO: la cabeza tractora y la plataforma portacontenedores. +X, hacia delante. Sin marcas. La cabina va a lo suyo, sin tocar la caja: por detrás acaba en x = 0,38. Cada pieza lleva su color en los vértices. Dos dibujos: la chapa (con lo…

- Ofrece: `CAMOD` (1)
- Lo usan: muelle.js
- Depende de: coches.js, escenario.js, tierra.js

## muelle.js

EL MUELLE DE CARGA DEL PUERTO: el portacontenedores que se descarga, los demás barcos atracados, los camiones que se llevan los contenedores, y las grúas viejas de pórtico. Las grúas que se manejan están en gruas-modelo.js y gruas.js; las carretillas, en…

- Ofrece: `MUELLE` (15)
- Lo usan: borde.js, estado.js, juego.js, astillero.js, practicos.js, carpas.js, carga.js, gruas.js, carretillas.js, carretillas-aparca.js, nave-modelo.js, nave.js, estibadores.js, mercante-barco.js, mercante.js
- Depende de: coches.js, escenario.js, tierra.js, estado.js, sonido.js, espigon-dibujo.js, muelle-plano.js, camion-modelo.js, muelle-tren.js, andar.js, nave-modelo.js, borde.js

## astillero.js

EL ASTILLERO DEL PUERTO, detrás de la dársena pequeña (la de las cucañas): megayates en seco sobre calzos, dos amarrados y el elevador, que sube y baja uno entre sus dos muelles Se guía por fotos públicas del astillero; los barcos, los nombres y los colores…

- Ofrece: `ASTILLERO` (2)
- Lo usan: juego.js, gruas.js
- Depende de: coches.js, muelle.js, escenario.js, tierra.js, espigon-dibujo.js

## practicos.js

LOS PRÁCTICOS Y LOS AMARRADORES (39.646982, -0.213466): su caseta con las placas solares, los dos espigones y las lanchas, naranjas y verdes. Cuando entra o sale un mercante, una naranja va a buscarlo y lo acompaña, y una verde le lleva los cabos; luego…

- Ofrece: `PRACTICOS` (1)
- Lo usan: juego.js
- Depende de: coches.js, muelle.js, escenario.js, tierra.js, viento.js, estado.js

## carpas.js

LAS CARPAS DEL PUERTO: naves de lona blanca, abiertas por el lateral que da al muelle, donde se guarda el material: bobinas y perfiles de acero, sacas, tubos y palés. Dos en el muelle del sur y dos en el del fondo Cada una va en el sistema de su muelle: u a lo…

- Ofrece: `CARPAS` (2)
- Lo usan: carretillas.js, muelle-nuevo.js
- Depende de: muelle.js, coches.js, escenario.js, tierra.js

## gruas-modelo.js

CÓMO SON LAS TRES GRÚAS DEL MUELLE, según las fotos del puerto y sin los nombres de las marcas: 400 torre y pluma de celosía azul celeste, caseta roja y contrapeso negro de rombos blancos 420 torre gris oscura, pluma blanca con la rueda de radios en la punta,…

- Ofrece: `GRUMOD` (7)
- Lo usan: inicio.js, gruas.js, carretillas-modelo.js, carretillas.js, nave.js, varadero-modelo.js, estibadores.js
- Depende de: coches.js, escenario.js, tierra.js, material.js, humano.js, inicio.js, postura.js

## carga.js

LA CARGA QUE HAY POR EL MUELLE: contenedores, bobinas de acero y palés, que se cogen con las grúas (gruas.js) y las carretillas (carretillas.js). Cada cosa: t (0 contenedor · 1 bobina · 2 palé · 9 carretilla aparcada), id, u, v, y (el suelo de la cosa) y h…

- Ofrece: `CARGA` (4)
- Lo usan: gruas.js, carretillas.js, nave.js, mercante-barco.js
- Depende de: muelle.js, coches.js, escenario.js, tierra.js

## gruas.js

MANEJAR LAS GRÚAS DEL MUELLE: subes a una de las cinco, giras, alargas el brazo, bajas el enganche hasta un contenedor del barco, lo coges y lo dejas en el camión. A los veinte, el barco se va y entra otro. Cada uno lleva una grúa y todos descargan el mismo…

- Ofrece: `GRUAS` (6)
- Lo usan: sala.js, juego.js, carretillas.js, nave.js, varadero.js, estibadores.js
- Depende de: muelle.js, gruas-modelo.js, carretillas.js, carga.js, escenario.js, sala.js, estado.js, andar.js, mejoras/memoria.js, material.js, viaje.js, iconos.js, sonido.js, viento.js, controles.js, humano.js, surf.js, camara.js, actividades.js, jeep.js, astillero.js

## carretillas-modelo.js

CÓMO SON LAS CARRETILLAS DEL MUELLE (las que se conducen están en carretillas.js). Miran a +X, con el origen en el suelo. pesada: la frontal grande, de mástil, con espolón para bobinas o con uñas para palés. brazo: la de brazo telescópico, con marco o gancho.…

- Ofrece: `CARMOD` (1)
- Lo usan: carretillas.js
- Depende de: coches.js, escenario.js, tierra.js, gruas-modelo.js

## carretillas.js

LAS CARRETILLAS DEL MUELLE, que se conducen: la verde coge contenedores por arriba, los apila y los sube al camión; la roja mete el espolón por el agujero de las bobinas y la azul, con uñas, lleva palés: las dos, al camión de la punta. En el patio de las…

- Ofrece: `CARRES` (4)
- Lo usan: sala.js, juego.js, gruas.js, carretillas-aparca.js
- Depende de: muelle.js, carga.js, gruas.js, carretillas-modelo.js, tierra.js, sala.js, estado.js, andar.js, mejoras/memoria.js, material.js, viaje.js, escenario.js, sonido.js, carpas.js, controles.js, humano.js, camara.js, actividades.js, carretillas-aparca.js, viento.js, gruas-modelo.js, jeep.js

## carretillas-aparca.js

QUIEN RETIRA LAS CARRETILLAS que se dejan por ahí: pasado un rato, viene uno andando, se sube, la lleva a su sitio y se marcha. En la sala lo hace uno solo (el mismo que devuelve los coches, recoge.js) y los demás la ven moverse (st.cz: número, u, v, h, y). Si…

- Ofrece: `RETIRA` (1)
- Lo usan: carretillas.js
- Depende de: carretillas.js, muelle.js, recoge.js, viento.js, viaje.js, andar.js, trafico.js, escenario.js, estado.js, jeep.js, sala.js

## nave-modelo.js

LA NAVE DE LAS BOBINAS, cómo es: la nave de acero oscuro con sus cerchas y sus focos, el puente grúa amarillo con la cabina colgada y su escalera, el carro con el gancho de rayas y la pinza que coge las bobinas por los dos lados del agujero. El manejo está en…

- Ofrece: `NAVEMOD` (2)
- Lo usan: muelle.js, nave.js
- Depende de: coches.js, formas.js, muelle.js, escenario.js, tierra.js

## nave.js

EL PUENTE GRÚA DE LAS BOBINAS: se maneja desde la cabina. La pinza abraza una bobina, la levanta y la deja en el camión o en otro hueco de la nave. Si no lo lleva nadie, lo lleva el operario, que va cargando los camiones. Cómo es la nave está en…

- Ofrece: `PUENTE` (2)
- Lo usan: sala.js, juego.js
- Depende de: nave-modelo.js, muelle.js, espigon.js, escenario.js, carga.js, tierra.js, sonido.js, estado.js, sala.js, andar.js, mejoras/memoria.js, gruas.js, material.js, controles.js, humano.js, viento.js, camara.js, actividades.js, gruas-modelo.js, jeep.js, coches.js, rescate.js, postura.js, viaje.js

## varadero-modelo.js

CÓMO SON la grúa del varadero, sus eslingas, los calzos y la lancha de proa abierta. Quien los mueve es varadero.js. Todo va en el sistema del varadero (grupo g): x hacia tierra por el eje del foso, z hacia el sur, y desde el suelo; el foso es x < 0. h: hacia…

- Ofrece: `VARMOD` (1)
- Lo usan: varadero.js
- Depende de: escenario.js, coches.js, tierra.js, nautico.js, gruas-modelo.js, camara.js, material.js, jeep.js

## varadero.js

LA GRÚA DEL VARADERO, lo que hace: te subes, llega una lancha al foso, la coges con las eslingas, la sacas y la dejas en un calzo libre; o coges una de las que están en tierra y la bajas al agua. Al bajarte, un operario sigue con ella: deja lo que cuelgue,…

- Ofrece: `VARADERO` (2)
- Lo usan: sala.js, juego.js
- Depende de: varadero-modelo.js, gruas.js, viento.js, barcos.js, tierra.js, escenario.js, jeep.js, sonido.js, estado.js, sala.js, andar.js, mejoras/memoria.js, material.js, viaje.js, controles.js, humano.js, camara.js, actividades.js, motores.js

## skate-figura.js

EL QUE PATINA: las zapatillas (nadie va en skate descalzo) y la cabeza, que mira hacia donde va y no hacia donde apunta el pecho

- Ofrece: `SKFIG` (1)
- Lo usan: skate.js
- Depende de: escenario.js

## skate-fisica.js

EL SKATE, cómo rueda: empujar, girar, saltar, los trucos en el aire, deslizar por barandillas y bordillos, el manual y las caídas. Vale igual para ti y para los que patinan solos (skate.js): paso(k, c, dt) mueve a k según lo que pida c. También hace la tabla y…

- Ofrece: `SKF` (1)
- Lo usan: skate.js
- Depende de: paseo.js, escenario.js, viento.js, camara.js, calles.js, jeep.js, tierra.js, coches.js, postura.js, andar.js, tabla-fuera.js

## skate.js

EL SKATE DEL PASEO DEL PANTALÁN: hay uno escondido entre las plantas de una jardinera. No sale en el mapa ni se avisa: hay que encontrarlo. Siempre queda uno para el siguiente, así que lo pueden llevar todos a la vez. Y en las gradas de la entrada patinan tres…

- Ofrece: `SKATE` (2)
- Lo usan: sala.js, juego.js
- Depende de: skate-fisica.js, escenario.js, paseo.js, rueda.js, estado.js, andar.js, viaje.js, material.js, skate-figura.js, sonido.js, controles.js, humano.js, surf.js, postura.js, viento.js, camara.js, actividades.js, puesto.js, sala.js

## paseantes.js

LA GENTE DE LOS PASEOS: andando, corriendo, con el perro atado y en bici, por el Paseo del Pantalán, los paseos marítimos, las pasarelas a la playa, la calle peatonal y las aceras. Son inventados. Van por el reloj, así que todos los jugadores los ven en el…

- Ofrece: `PASEANTES` (3)
- Lo usan: pelea.js, juego.js, aparcados.js
- Depende de: escenario.js, paseo.js, calles.js, rutas.js, tierra.js, andar.js, coches.js, postura.js, puesto.js, humano.js, material.js, perros.js, aparcados.js, trafico.js, jeep.js, estado.js, camara.js, viento.js, telon.js

## estibadores.js

LA GENTE DEL MUELLE: estibadores con cuerpo que trabajan poco a poco. Unos llevan cajas de un palé a otro, otro hace señas a la grúa, otro barre y otro apunta. Se choca con ellos, y se les puede pegar, saludar y detener como a los del paseo (pelea.js, con…

- Ofrece: `ESTIB` (3)
- Lo usan: pelea.js, sala.js, juego.js
- Depende de: muelle.js, escenario.js, tierra.js, estado.js, postura.js, gruas-modelo.js, papel.js, pelea.js, puesto.js, material.js, trafico.js, andar.js, sonido.js, gruas.js, sala.js

## venta.js

EL VENDEDOR DE COCHES, un golpe de humor en el parking (aparcamiento.js): le vende a un cliente una furgoneta con el morro roto. Al acercarte empieza la charla; se sube, la arranca, sale humo blanco por todas partes, lo cuenta desde dentro, se baja y descansan…

- Ofrece: `VENTA` (1)
- Lo usan: juego.js
- Depende de: aparcamiento.js, escenario.js, tierra.js, viento.js, sonido.js, voces.js, estado.js, notas.js, humano.js, kiters.js, trafico.js, puesto.js, andar.js

## pareja.js

LA PAREJA DE LA TORRE 1 DE CANET: un matrimonio de unos 65 años, él calvo, de pie delante de la silla, de charla con el socorrista: qué buen día, qué bonito está el mar… Ella, mientras, hace círculos con el pie en la arena. Son inventados…

- Ofrece: `PAREJA` (1)
- Lo usan: juego.js
- Depende de: tierra.js, escenario.js, humano.js, voces.js, puesto.js, viento.js, kiters.js, trafico.js, estado.js

## apnea.js

A PULMÓN: siempre que nadas tienes BAJAR (y ya abajo, el círculo de palanca-agua.js); te pones unas gafas de bucear (con la ropa de tu personaje) y aguantas un minuto y medio. También desde la tabla, si estás parado: BUCEAR. Arriba se nada como siempre…

- Ofrece: `APN` (10)
- Lo usan: barcos.js, guardia.js, sala.js, juego.js, buceo.js, fusil.js, fusil-captura.js, ancla.js, anfora.js, partida.js
- Depende de: escenario.js, pantalan.js, fondo.js, buceo.js, tierra.js, anfora.js, complejo.js, palanca-agua.js, estado.js, viaje.js, barcos.js, andar.js, material.js, camara.js, sonido.js, humano.js, fusil.js, fusil-captura.js, controles.js, viento.js, velero.js, pesca.js, jeep.js, ancla.js, sala.js, actividades.js

## fusil.js

EL FUSIL DE PESCA SUBMARINA - Está apoyado en el faro de la punta del Pantalán. No sale en el mapa ni se avisa, y siempre hay uno para quien llegue (como el skate). - Al cogerlo queda en «Objetos» (papel.js, OB[9]). Fuera del agua no hace nada; debajo, si lo…

- Ofrece: `FUSIL` (5)
- Lo usan: sala.js, juego.js, buceo.js, apnea.js, fusil-captura.js
- Depende de: escenario.js, tierra.js, papel.js, pantalan.js, estado.js, sonido.js, andar.js, apnea.js, buceo.js, fondo.js, fusil-captura.js, postura.js, humano.js, camara.js

## fusil-captura.js

LA CAPTURA: lo que pasa desde que el arpón toca un pez (fusil.js) hasta que lo enseñas arriba, y las cámaras del fusil - S.f = 4: el pez lucha en el cabo unos segundos y tira de ti. Después S.f = 2: el cabo lo trae. - S.f = 5: lo llevas colgando de la mano y…

- Ofrece: `CAPTURA` (3)
- Lo usan: buceo.js, apnea.js, fusil.js
- Depende de: fusil.js, escenario.js, iconos.js, estado.js, fondo.js, camara.js, viento.js, sonido.js, apnea.js, humano.js, controles.js, andar.js, postura.js

## ancla.js

EL ANCLA DEL VELERO: el botón ECHAR EL ANCLA lo para, arría las velas y baja el ancla con su cadena hasta el fondo (se ve también buceando). Con el barco fondeado, tres de las chicas de la fiesta (fiesta.js) se tiran al agua, nadan y juegan con una pelota. Al…

- Ofrece: `ANCLA` (6)
- Lo usan: camara.js, sala.js, juego.js, velero.js, buceo.js, apnea.js
- Depende de: velero.js, escenario.js, tierra.js, apnea.js, sonido.js, estado.js, humano.js, andar.js, camara.js, fondo.js, rescate.js, postura.js, fiesta.js, puesto.js

## tubos.js

LOS DOS SOCORRISTAS DE LA MOTO ROJA: entran por debajo del Pantalán desde la punta, se comen un pilar, salen los dos por el aire, se parten de risa, vuelven a la moto y se van. La primera vez al acercarte y luego cada 5 minutos por el reloj, así los amigos lo…

- Ofrece: `TUBOS` (2)
- Lo usan: motores.js, juego.js
- Depende de: pantalan.js, escenario.js, viento.js, tierra.js, moto.js, rescate.js, jeep.js, sonido.js, humano.js, salvamento.js, puesto.js, postura.js, andar.js, estado.js

## electrico-modelo.js

EL COCHE ELÉCTRICO: un cinco puertas alto, blanco nacarado, con los pasos de rueda y los bajos negros y llantas grandes de radios cruzados en negro y plata. Sin marcas. También sus cargadores. Las chapas son superficies curvas calculadas a partir de su perfil.…

- Ofrece: `ELEMOD` (1)
- Lo usan: electrico.js
- Depende de: coches.js, escenario.js, tierra.js

## electrico.js

EL COCHE ELÉCTRICO del parking de Canet: enchufado a su cargador. Al subirte suena su melodía y la batería dura 30 segundos; cuando se acaba, se para solo, te bajas y un ayudante (recoge.js) viene andando, lo devuelve a su plaza marcha atrás y lo enchufa. Su…

- Ofrece: `ELEC` (2)
- Lo usan: juego.js, musica.js
- Depende de: jeep.js, electrico-modelo.js, recoge.js, escenario.js, tierra.js, sonido.js, musica.js, andar.js, estado.js, trafico.js, viaje.js

## puertas.js

LAS PUERTAS DE LOS COCHES: al subir o bajar se abre la de tu lado y se cierra sola. La primera vez que se usa un coche se recorta su puerta de la propia carrocería (chapa, cristal, tirador y dibujo) y se cuelga de su bisagra. Los de policía ya traen las suyas.…

- Ofrece: `PUERTAS` (1)
- Lo usan: juego.js
- Depende de: escenario.js, coches.js, tierra.js, jeep.js, andar.js, estado.js, sala.js, sonido.js

## equipo.js

LOS AMIGOS: quién está conectado, equipos de hasta cuatro, invitaciones (al equipo o a una actividad), el enlace para mandar y la voz del equipo. Todos siguen en la misma sala. Cada uno manda en sus datos (sala.js, netSend) tres claves nuevas, que las…

- Ofrece: `EQUIPO` (3)
- Lo usan: partida.js, destinos.js, aprender.js
- Depende de: sala.js, material.js, estado.js, jeep.js, surf.js, efoil.js, notas.js, sonido.js, menus.js, inicio.js, escenario.js, partida.js, viaje.js, andar.js, barcos.js, velero.js, mejoras/mapa.js, pesca.js, iconos.js

## anfora.js

EL ÁNFORA: dónde está escondida en cada partida (partida.js), cómo se ve en el fondo y las pistas del mapa. El sitio sale de un número que es el mismo para todos, así que no hace falta mandarlo. Se busca a pulmón (apnea.js): junto a una roca o a un pilar del…

- Ofrece: `ANFORA` (3)
- Lo usan: apnea.js, bots.js, partida.js
- Depende de: apnea.js, escenario.js, base.js, viaje.js, partida.js

## avioneta.js

LA AVIONETA del rescate (rescate-partida.js): vuela sobre el mar, se le para el motor, cae al agua y se queda flotando con la cola fuera. Ala baja y cúpula oscura, blanca con la cola y las puntas rojas; sin nombre, ni matrícula, ni anuncios. Y el piloto, con…

- Ofrece: `AVIONETA` (3)
- Lo usan: rescate.js, rescate-partida.js, partida.js
- Depende de: escenario.js, tierra.js, puesto.js, torre.js, sonido.js, humano.js

## bots.js

LOS BOTS de las partidas (partida.js): el rival cuando estás solo en la sala. Juega con las mismas reglas y casi tan rápido como tú. · El ánfora: nada hasta dentro del círculo del mapa y va bajando a mirar, un sitio detrás de otro. No sabe dónde está. · El…

- Ofrece: `BOTS` (2)
- Lo usan: rescate-partida.js, partida.js
- Depende de: notas.js, escenario.js, moto.js, rescate.js, sala.js, andar.js, salvamento.js, jeep.js, humano.js, postura.js, viento.js, sonido.js, base.js, anfora.js, viaje.js, rescate-partida.js, estado.js

## rescate-partida.js

EL RESCATE, como partida entre dos equipos (partida.js): cae una avioneta (avioneta.js) entre las dos playas y hay que salvar a los que iban dentro. Los rojos salen de la caseta de Canet y los azules de la del Puerto. Gana el primero que llega con la víctima a…

- Ofrece: `SOCO` (7)
- Lo usan: moto.js, rescate.js, salvamento.js, juego.js, bots.js, rescate-luz.js, partida.js
- Depende de: moto.js, salvamento.js, rescate-motos.js, notas.js, escenario.js, estado.js, viaje.js, andar.js, rescate.js, jeep.js, bots.js, avioneta.js, sala.js, sonido.js, humano.js, controles.js, barcos.js

## rescate-luz.js

LA LUZ DE QUIEN PIDE AYUDA: una columna dorada que sube del agua, como la del ánfora, con su resplandor y unos aros que se abren. Sale en la partida del rescate (rescate-partida.js) y cuando se juega libre (rescate.js). En la partida, si alguien lleva a la…

- Ofrece: `RESLUZ` (1)
- Lo usan: juego.js
- Depende de: escenario.js, cacos.js, rescate-partida.js, rescate.js

## partida.js

LAS PARTIDAS: crear una con su nombre y cuántos entran (de 2 a 8: los equipos se hacen solos, por orden de llegada), entrar en las que hay abiertas o con un enlace, y jugar. Cuatro juegos: EL ÁNFORA (anfora.js), escondida en el fondo del mar; EL RESCATE…

- Ofrece: `PARTIDA` (18)
- Lo usan: andar.js, jeep.js, policia.js, control.js, minimapa.js, inicio.js, sala.js, juego.js, viaje.js, velero.js, equipo.js, anfora.js, horno.js, salida.js, pasa.js, destinos.js, aprender.js, mejoras/mapa.js
- Depende de: sala.js, notas.js, cacos.js, material.js, rescate-partida.js, estado.js, escenario.js, sonido.js, equipo.js, fondo.js, anfora.js, menus.js, inicio.js, base.js, bots.js, viaje.js, andar.js, avioneta.js, apnea.js, iconos.js

## tren-modelo.js

EL TREN DEL MINERAL, su forma: locomotora de vapor de vía estrecha con su ténder y los vagones tolva. La usan el alto horno (horno-modelo.js) y la vía del muelle (muelle-tren.js). Todo a torno y con curvas: caldera con remaches y zunchos, domos, chimenea,…

- Ofrece: `TREN` (3)
- Lo usan: horno-modelo.js, muelle-puerta.js, muelle-tren.js
- Depende de: coches.js, formas.js, escenario.js, horno-modelo.js, tierra.js

## horno-modelo.js

EL ALTO HORNO DE 1965, lo que se ve. Está hecho mirando fotos de archivo del horno n.º 2 del puerto, sin nombres de empresas. Es una escena aparte (sc), como el fondo del mar: mientras estás dentro se dibuja esta y no la playa. Se construye la primera vez que…

- Ofrece: `HORNOM` (7)
- Lo usan: tren-modelo.js, muelle-nuevo.js, horno-gente.js, horno-oficio.js, horno-turno.js, muelle-puerta.js, horno.js
- Depende de: escenario.js, coches.js, tierra.js, sala.js, tren-modelo.js

## muelle-nuevo.js

EL MUELLE DE TIERRA ADENTRO, lo que se ve: el suelo con su ortofoto (PNOA © IGN), las naves de chapa, las farolas, el acero apilado y el Alto Horno nº 2, que está de verdad en esa rotonda. Las medidas están en muelle-plano.js; la vía, el tren y la puerta de la…

- Ofrece: `MUNUEVO` (3)
- Lo usan: viaje.js, muelle-puerta.js, muelle-tren.js
- Depende de: muelle-plano.js, coches.js, formas.js, escenario.js, tierra.js, carpas.js, horno-modelo.js

## horno-gente.js

LA GENTE DEL ALTO HORNO: los hombres que trabajan en la fábrica de 1965 (horno-modelo.js y horno.js). Cada uno tiene su oficio y su herramienta: el fundidor prueba el hierro con la vara, otros palean, barren, golpean la vía con la maza, llevan la carretilla,…

- Ofrece: `HORNOG` (4)
- Lo usan: horno-oficio.js, horno-turno.js, muelle-tren.js, horno.js
- Depende de: horno-modelo.js, escenario.js, tierra.js, torre.js, postura.js, puesto.js, estado.js, horno.js, sonido.js, material.js

## horno-oficio.js

EL PUESTO DE UN OBRERO: en el alto horno (horno.js) te acercas a uno de los que trabajan (horno-gente.js), se aparta y te deja su herramienta. Manteniendo el botón haces su faena: paladas, mazazos, barrer, tantear el hierro con la vara, abrir la válvula o…

- Ofrece: `HORNOF` (1)
- Lo usan: horno.js
- Depende de: horno-modelo.js, escenario.js, horno-gente.js, estado.js, material.js, viento.js, andar.js

## horno-turno.js

EL TURNO DEL ALTO HORNO: los obreros hacen la colada ellos solos, paso tras paso y sin parar (los pasos están en horno.js; los hombres, en horno-gente.js). A cada paso le toca al que trabaja más cerca: va a su sitio, lo hace y vuelve a lo suyo. El jugador se…

- Ofrece: `HORNOT` (1)
- Lo usan: horno.js
- Depende de: horno-modelo.js, horno-gente.js

## muelle-puerta.js

LA PUERTA DEL ALTO HORNO: una nave de ladrillo de 1965 en el muelle, atravesada por la vía, con un arco y un portón de dos hojas en cada punta. Al cruzar cualquiera de los dos se está en la fábrica (horno.js). La portada es la de horno-modelo.js; el tren y los…

- Ofrece: `MUPUERTA` (1)
- Lo usan: muelle-tren.js
- Depende de: muelle-plano.js, coches.js, formas.js, escenario.js, horno-modelo.js, tierra.js, tren-modelo.js, muelle-nuevo.js

## muelle-tren.js

EL TREN DEL MUELLE Y LA PUERTA DEL ALTO HORNO. La vía viene del pueblo, cruza las calles del puerto y atraviesa una nave de ladrillo de 1965 (muelle-puerta.js): por cualquiera de sus dos arcos se entra andando en la fábrica (horno.js). Cada pocos minutos llega…

- Ofrece: `MUTREN` (3)
- Lo usan: juego.js, muelle.js, horno.js
- Depende de: muelle-plano.js, coches.js, formas.js, muelle-puerta.js, escenario.js, tierra.js, tren-modelo.js, estado.js, andar.js, viento.js, horno.js, sonido.js, muelle-nuevo.js, horno-gente.js

## horno.js

EL ALTO HORNO, por dentro del año 1965. En el muelle de tierra adentro está la puerta por la que entra el tren (muelle-tren.js); al cruzarla se está en la fábrica, y el jugador hace la colada con ellos, paso a paso: llega el tren, descarga, sube la carga, mete…

- Ofrece: `HORNO` (4)
- Lo usan: sala.js, juego.js, horno-gente.js, muelle-tren.js
- Depende de: horno-modelo.js, rescate.js, estado.js, muelle-tren.js, escenario.js, sonido.js, andar.js, partida.js, juego.js, guardia.js, material.js, mejoras/fluidez.js, sala.js, horno-oficio.js, viaje.js, horno-turno.js, horno-gente.js, controles.js, viento.js, surf.js, humano.js, postura.js, camara.js, actividades.js

## zodiac.js

LA ZODIAC DE RESCATE del Náutico, amarrada al muelle junto a las motos de agua: roja y negra, con el fueraborda a popa y la caña. Se lleva desde atrás y caben cuatro: quien la lleva y tres más (compartir.js). Va con lo de las motos (moto.js): K.ski y, además,…

- Ofrece: `ZOD` (7)
- Lo usan: jeep.js, rescate.js, juego.js, viaje.js, gente.js, remolques.js, rampa.js
- Depende de: moto.js, postura.js, andar.js, escenario.js, tierra.js, jeep.js, humano.js, sala.js, viaje.js, estado.js, compartir.js, recoge.js

## remolques.js

LOS REMOLQUES: el jeep y los quads llevan bola detrás. Se enganchan al volante, con un botón, los remolques de las dos motos de rescate y los dos del parking de Canet (la zodiac y otra moto de agua). Junto al mar se echa al agua lo que lleven y, vacíos, se…

- Ofrece: `REM` (8)
- Lo usan: vuelco.js, jeep.js, camara.js, sala.js, juego.js, recoge.js, arrastre.js, rampa.js
- Depende de: moto.js, escenario.js, tierra.js, jeep.js, recoge.js, zodiac.js, estado.js, viaje.js, andar.js, sonido.js, viento.js, sala.js, compartir.js, iconos.js, camara.js

## arrastre.js

EL DEL QUAD: los remolques que se quedan tirados Si dejas por ahí un remolque (con la zodiac, con la moto o vacío) y te apartas un poco, viene alguien en otro quad, se pone delante, lo engancha y se lo lleva a su aparcamiento. Es un quad de los de siempre que…

- Ofrece: `ARR` (1)
- Lo usan: juego.js
- Depende de: recoge.js, jeep.js, remolques.js, escenario.js, viaje.js, estado.js, trafico.js, andar.js, viento.js, sonido.js

## motocross-modelo.js

LAS MOTOS DE MOTOCROSS, su forma: chasis, motor, plásticos con dorsal, ruedas de tacos con radios y suspensión larga que se mueve. Cómo se conducen, saltan y hacen trucos está en motocross.js. Se hacen con las piezas de coches.js (COCHES). Medidas en metros: x…

- Ofrece: `MXMOD` (2)
- Lo usan: motocross.js, rivales.js
- Depende de: coches.js, escenario.js, tierra.js

## motocross.js

LAS MOTOS DE MOTOCROSS del circuito de buggys: cómo se llevan, los trucos y las caídas. La física está en motocross-fisica.js y su forma, en motocross-modelo.js. El gas, el freno y el volante son los de siempre, en jeep.js. Aquí está lo que las hace distintas:…

- Ofrece: `MOTOX` (6)
- Lo usan: jeep.js, motores.js, sala.js, juego.js, mandos.js, aprender.js
- Depende de: escenario.js, motocross-fisica.js, jeep.js, andar.js, controles.js, pista-trazado.js, viento.js, estado.js, trucos.js, sonido.js, pista.js, viaje.js, papel.js, tierra.js, sala.js, postura.js, motocross-modelo.js, iconos.js, calles.js, camiseta.js, material.js, minimotos-modelo.js, recoge.js

## rampa.js

LA RAMPA DEL NÁUTICO, al final del dique: la losa que baja al agua y, arriba, un remolque con su barca y un quad para llevarlo. Se engancha y se echa al agua como la zodiac de Canet (remolques.js): marcha atrás por la rampa y «Echar al agua». La altura de la…

- Ofrece: nada
- Lo usan: nadie
- Depende de: escenario.js, moto.js, tierra.js, nautico.js, remolques.js, zodiac.js, jeep.js, viaje.js, andar.js, estado.js

## aparcados.js

LOS COCHES APARCADOS QUE SE PUEDEN COGER: uno de cada cinco de los que hay en las calles (URB.libres, calles.js). No caben cientos de coches de verdad, así que hay unos cuantos «huecos» en CARS (LUG), vacíos y escondidos. Al acercarte andando a uno de los que…

- Ofrece: `APARCADOS` (3)
- Lo usan: sala.js, juego.js, paseantes.js
- Depende de: paseantes.js, calles.js, escenario.js, jeep.js, mejoras/graficos.js, andar.js, estado.js, sala.js, compartir.js

## minimotos-modelo.js

LAS MINIMOTOS, su forma: carenado de curvas con su cúpula, dorsal pegado a la chapa, colín, ruedas lisas y gordas, horquilla, motor de dos tiempos con su tubarro y chasis de tubo. Cómo se corre con ellas está en minimotos-carrera.js. Sin marcas: los dibujos…

- Ofrece: `MINIMOD` (4)
- Lo usan: motocross.js, minimotos-carrera.js, rivales.js, motillo.js
- Depende de: coches.js, formas.js, escenario.js, tierra.js

## minimotos-carrera.js

LA CARRERA DE MINIMOTOS: las minimotos junto al furgón. Te subes, sales a la calle cortada y te coloca en la parrilla. Si hay más gente por allí, la salida espera un poco para que se apunten; luego el semáforo y tres vueltas, todos a la vez. El recorrido está…

- Ofrece: `MINI` (5)
- Lo usan: jeep.js, sala.js, juego.js, rivales.js, motillo.js
- Depende de: minimotos-trazado.js, escenario.js, coches.js, jeep.js, minimotos-modelo.js, sala.js, andar.js, estado.js, minimotos-calles.js, rivales.js, sonido.js, viento.js, compartir.js, viaje.js

## alturas.js

LO ALTO QUE ES CADA EDIFICIO, para quien pasa por encima volando (paramotor.js). ALTURAS.de(x, z) da a qué altura está el tejado, o 0 si no hay nada. La primera vez que se pregunta se rellena una cuadrícula de 2 m: los edificios del plano (casas-datos.js, con…

- Ofrece: `ALTURAS` (1)
- Lo usan: paramotor.js
- Depende de: escenario.js, casas.js, plazas.js, casas-puerto.js, canet.js, centro.js, fincas.js

## paramotor-modelo.js

EL PARAMOTOR, el dibujo: el carro de tres ruedas con dos asientos y la hélice dentro de su jaula redonda, y la vela con sus cajones y sus cordinos. Ejes del carro: +X hacia delante, +Y arriba, +Z a su derecha; el cero, en el suelo. La vela se dibuja entera con…

- Ofrece: `PARAMOD` (1)
- Lo usan: paramotor.js
- Depende de: escenario.js, formas.js, tierra.js

## paramotor.js

LOS PARAMOTORES: cinco en su explanada (paramotor-campo.js), detrás del minigolf. Te subes al carro, das potencia, la vela sube y despegas. Son un vehículo más de CARS (subir, bajar, la sala y el pasajero ya vienen hechos); aquí está cómo vuelan. El dibujo, en…

- Ofrece: `PARA` (4)
- Lo usan: jeep.js, motores.js, sala.js, juego.js
- Depende de: escenario.js, jeep.js, andar.js, estado.js, postura.js, paramotor-campo.js, paramotor-modelo.js, viento.js, alturas.js, controles.js, humano.js, tierra.js, sonido.js, papel.js, viaje.js, barcos.js, pista.js, sala.js, formas.js, recoge.js

## cetaceos-modelo.js

LOS DELFINES Y EL RORCUAL COMÚN, el dibujo. El cuerpo es una sola piel redonda, con las aletas en hoja (gordas delante y finas detrás) y el color por zonas: el delfín, lomo oscuro, costado gris y panza clara; el rorcual, pizarra por arriba, blanco por abajo,…

- Ofrece: `CETAMOD` (2)
- Lo usan: fondo.js, cetaceos.js
- Depende de: escenario.js, formas.js

## cetaceos.js

DELFINES Y RORCUAL COMÚN en la superficie: los que se ven navegando, en moto de agua, con la cometa o desde el aire. · Por todo el mar, nunca en la orilla: van en fila por unas rutas a lo largo de la costa, cada una más lejos (RUTAS), así que por cualquier…

- Ofrece: `CETA` (1)
- Lo usan: juego.js
- Depende de: escenario.js, cetaceos-modelo.js, humano.js, sonido.js, estado.js, viento.js, jeep.js, andar.js, velero.js, pesca.js, cacos.js

## rivales.js

LOS RIVALES: corredores que lleva el juego en la carrera de minimotos (minimotos-carrera.js) y en el circuito de buggys (crono.js). Montado en la máquina, arriba salen los botones para elegir contra cuántos: de 0 a los que queden libres. Se guarda para la…

- Ofrece: `RIVAL` (4)
- Lo usan: juego.js, crono.js, minimotos-carrera.js, drift.js
- Depende de: escenario.js, viento.js, jeep.js, andar.js, drift-pista.js, pista.js, material.js, puesto.js, motocross-modelo.js, minimotos-modelo.js, humano.js, postura.js, minimotos-trazado.js, minimotos-carrera.js, pista-trazado.js, buggys.js, sala.js, estado.js, crono.js

## salida.js

EL CAMINO AL AGUA: desde que coges el material hasta que navegas va todo solo (andar.js: go, pick, launch, in, mount; y unos segundos más ya en el agua, R.leave). Mientras dura hay dos botones: CANCELAR, que lo deja todo como estaba antes de cogerlo, y AL…

- Ofrece: `SALIDA` (6)
- Lo usan: andar.js, base.js, barcos.js, inicio.js, juego.js, pasa.js
- Depende de: estado.js, andar.js, material.js, base.js, jeep.js, pantalan.js, inicio.js, cometas.js, kiters.js, escenario.js, humano.js, pico.js, viaje.js, camara.js, controles.js, sonido.js, iconos.js, partida.js

## pasa.js

SALTARSE LA ANIMACIÓN: mientras el muñeco hace algo él solo (se sube a un coche, a una moto o al paramotor, empuja la moto de agua, sale a la arena y recoge la cometa, trepa al Pantalán, se coloca para la cucaña, se pone el equipo de buceo…) sale el botón…

- Ofrece: `PASA` (1)
- Lo usan: juego.js
- Depende de: estado.js, partida.js, salida.js, actividades.js, pantalan.js, andar.js, sonido.js, controles.js, iconos.js, escenario.js

## destinos.js

ACTIVIDADES: la pantalla «¿Qué hacemos?». Tocas una y apareces allí, sin saber en qué parte del mapa está. Se abre desde el inicio y desde la pausa. Los sitios son los mismos que al invitar al equipo (EQUIPO.ACTS y EQUIPO.ve) y salen del mapa. Aquí están…

- Ofrece: nada
- Lo usan: nadie
- Depende de: estado.js, andar.js, viaje.js, inicio.js, equipo.js, escenario.js, iconos.js, partida.js, menus.js

## aprender.js

APRENDER: un tutorial corto y opcional por deporte. Una frase, el mando iluminado, un dedo que enseña el gesto y una barra que se llena

- Ofrece: `APRENDER` (1)
- Lo usan: juego.js
- Depende de: saltos.js, estado.js, viento.js, rumbo.js, inicio.js, surf.js, escenario.js, efoil.js, controles.js, andar.js, jeep.js, equipo.js, material.js, base.js, viaje.js, motocross.js, pista-trazado.js, partida.js, sonido.js, iconos.js

## drift-fisica.js

LA FÍSICA DE LOS COCHES DE DRIFT: masa, inercia de giro y lo que agarra cada eje, como en un coche de verdad. Nada va por raíles: el derrape sale de que las ruedas de atrás patinan (por el gas, que solo tira de ellas, o por el FRENO DE MANO, que las bloquea) y…

- Ofrece: `DRFIS` (1)
- Lo usan: drift.js
- Depende de: nada

## drift-humo.js

EL HUMO DE LAS RUEDAS de los coches de drift: bocanadas blandas que salen a ras de suelo, crecen, suben despacio y se las lleva el viento. DRHUMO.echa(x, y, z, vx, vz, k, polvo): k, cuánto (0 a 1); polvo: de tierra, no de goma

- Ofrece: `DRHUMO` (1)
- Lo usan: drift.js
- Depende de: escenario.js, viento.js

## drift-modelo.js

CÓMO SON LOS COCHES DE DRIFT: el coupé cuadrado de los ochenta (el 325), el corto y alto de tres colores, el bajo de morro afilado (inventado) y los que salen del cupé rojo (cupe.js) pintados de otra manera. Aletas atornilladas, alerones, llantas hondas, jaula…

- Ofrece: `DRMOD` (1)
- Lo usan: drift.js
- Depende de: coches.js, escenario.js, tierra.js, cupe.js

## drift-pista.js

EL CIRCUITO DE DERRAPES, escondido en el solar entre la calle estrecha y la carretera del Puerto: una valla ciega de chapa lo rodea entero y desde fuera no se ve nada. No lleva carteles ni sale en el mapa. Se entra por la calle estrecha: la puerta corredera se…

- Ofrece: `DRPISTA` (4)
- Lo usan: andar.js, jeep.js, rivales.js, drift.js
- Depende de: casas-puerto.js, escenario.js, estado.js, tierra.js, jeep.js, andar.js, sonido.js

## drift-choque.js

EL CHOQUE CON EL RIVAL DEL DRIFT: dos coches que pesan lo mismo. Se tocan por la carrocería (dos rectángulos girados), y según a cuánto y por dónde se den, cada uno se lleva su parte del empujón y del giro. Al rival lo descoloca unos palmos y él solo, con su…

- Ofrece: `CHOQUE` (1)
- Lo usan: drift.js
- Depende de: escenario.js, jeep.js

## drift.js

LOS COCHES DE DRIFT Y SU COMPETICIÓN, en el circuito escondido (drift-pista.js). Ocho para coger; cada uno con su peso y su motor (K.fi). Los que llevan K.dft (estos y los cupés de la calle) no van con la conducción de los demás: jeep.js llama a conduce(), que…

- Ofrece: `DRIFT` (3)
- Lo usan: jeep.js, sala.js, juego.js
- Depende de: drift-pista.js, escenario.js, cupe.js, jeep.js, drift-modelo.js, recoge.js, controles.js, drift-fisica.js, sonido.js, drift-humo.js, estado.js, drift-choque.js, humano.js, rivales.js, andar.js, sala.js, viento.js

## motillo-modelo.js

LA MOTO PEQUEÑA DE CHASIS DE CHAPA, su forma: cuadro negro de una pieza que hace de depósito, asiento largo con costuras, faro redondo, manillar alto con espejos, guardabarros y portabultos cromados, ruedas de doce pulgadas y el escape alto con su rejilla por…

- Ofrece: `MOTILLOMOD` (1)
- Lo usan: motillo.js
- Depende de: coches.js, formas.js, escenario.js, tierra.js

## motillo.js

LA MOTO PEQUEÑA NEGRA (motillo-modelo.js): cuatro en el parque de las minimotos, mezcladas con ellas (y cuatro minimotos más), y otras por las calles de las dos clases, unas con alguien que las lleva y otras aparcadas. Con cualquiera se puede correr (K.mini) o…

- Ofrece: nada
- Lo usan: nadie
- Depende de: coches.js, motillo-modelo.js, minimotos-carrera.js, minimotos-modelo.js, trafico.js

## rocas.js

LAS ROCAS: el monte de arenisca con sus cañones, los seis pasos y las puertas de estacas. Cada piedra es una forma distinta, cortada a golpes, y de esas mismas piedras sale la altura que pisan las ruedas y los pies (ALT): se pisa justo lo que se ve. Todo sale…

- Ofrece: `ROCAS` (3)
- Lo usan: andar.js, jeep.js, trepador.js
- Depende de: rocas-campo.js, escenario.js, tierra.js, coches.js, formas.js

## trepador-modelo.js

CÓMO ES EL TODOTERRENO DE TREPAR: el moderno de cuatro puertas, cuadrado pero con todo redondeado: frente negro con los faros de aro metidos dentro y la barra blanca que los une, aletas de goma negra, paragolpes de acero, techo negro y la de repuesto colgada…

- Ofrece: `TREPAMOD` (3)
- Lo usan: escarabajo-modelo.js, trepador.js, cacos-gente.js
- Depende de: coches.js, formas.js, escenario.js, tierra.js, trepador.js

## escarabajo-modelo.js

EL ESCARABAJO DE TREPAR: carrocería negra de escarabajo, recortada por abajo, subida sobre ruedas enormes de barro. Brazos, manguetas y estribos morados, amortiguadores largos con el pie dorado, luz morada dentro y los dos faros redondos blancos azulados. Sin…

- Ofrece: `ESCARA` (1)
- Lo usan: trepador.js
- Depende de: coches.js, formas.js, escenario.js, tierra.js, trepador-modelo.js, trepador.js

## trepador.js

TREPAR POR LAS ROCAS: los dos todoterrenos (trepador-modelo.js), el escarabajo (escarabajo-modelo.js) y cómo van por el campo de piedras (rocas.js). Dentro del campo llevan la REDUCTORA: van a paso de persona, con mucha fuerza, y sin gas se quedan clavados en…

- Ofrece: `TREPA` (8)
- Lo usan: andar.js, jeep.js, controles.js, camara.js, juego.js, mandos.js, trepador-modelo.js, escarabajo-modelo.js
- Depende de: trepador-modelo.js, escarabajo-modelo.js, escenario.js, espigon.js, rocas.js, andar.js, jeep.js, viento.js, escolleras.js, acequia.js, estado.js, sonido.js, humano.js, iconos.js, camara.js, rocas-campo.js, controles.js

## bajar.js

BAJAR, SIEMPRE ARRIBA A LA IZQUIERDA, debajo del nombre del sitio y de la velocidad: en los coches, las motos, los barcos y todo lo demás. El dibujo lo coloca menus.css; aquí se mide dónde acaba lo de arriba (--baja) y se marca cuándo el botón es de bajarse…

- Ofrece: nada
- Lo usan: nadie
- Depende de: escenario.js

## cacos-rutas.js

LOS ESCONDITES DE PUERTO CITY Y CÓMO SE LLEGA, para la partida de polis y cacos (cacos.js). Lo usa el caco de la máquina (cacos-bots.js) para huir por la calzada. Calculado una vez sobre el mapa del juego (calles.js), por el centro de las calles y sin tocar…

- Ofrece: `CACORUT` (3)
- Lo usan: cacos.js, cacos-bots.js, mercante.js
- Depende de: escenario.js

## cacos-gente.js

LA GENTE Y LAS COSAS DE POLIS Y CACOS (cacos.js): el caco, con pasamontañas, sudadera y guantes; el dependiente de la gasolinera, con su gorra; los agentes, que son los de siempre (control.js); los sacos de dinero, los billetes que vuelan, las esposas y los…

- Ofrece: `CACOSAS` (5)
- Lo usan: cacos.js, cacos-cine.js, cacos-bots.js, mercante-barco.js, mercante-cine.js
- Depende de: escenario.js, tierra.js, material.js, humano.js, puesto.js, inicio.js, control.js, andar.js, rescate.js, postura.js, policia.js, trepador-modelo.js, jeep.js, moto.js

## cacos.js

POLIS Y CACOS, como partida entre dos equipos (partida.js). Atracan la gasolinera de Canet (cacos-cine.js) y el caco tiene que llevar el botín a un escondite de Puerto City, que le cambian de sitio cuando ya está llegando. Los polis lo paran: si su coche se…

- Ofrece: `CACOS` (11)
- Lo usan: jeep.js, apoyo.js, papel.js, juego.js, rescate-luz.js, partida.js, cetaceos.js, cacos-cine.js, cacos-bots.js, mercante.js, mercante-bots.js
- Depende de: mercante.js, material.js, cacos-gente.js, escenario.js, sala.js, jeep.js, calles.js, viaje.js, cacos-bots.js, papel.js, inicio.js, policia.js, estado.js, andar.js, cacos-rutas.js, cacos-cine.js, sonido.js, humano.js, mercante-cine.js, cacos-choque.js, voces.js, toque.js, salvamento.js

## cacos-cine.js

LAS ESCENAS DE POLIS Y CACOS (cacos.js): el atraco a la gasolinera, que se ve antes de salir, y los dos finales: el caco esposado entre los agentes, o de fiesta con los sacos del dinero. El atraco va con el reloj de la partida: todos ven lo mismo a la vez. No…

- Ofrece: `CACINE` (1)
- Lo usan: cacos.js
- Depende de: cacos-gente.js, escenario.js, postura.js, cacos.js, jeep.js, andar.js, sonido.js, humano.js, policia.js, viento.js, viaje.js, tierra.js

## cacos-choque.js

LOS COCHES DE LA PERSECUCIÓN NO SE ATRAVIESAN (polis y cacos, cacos.js, y las motos de agua de el mercante). Cada uno es una caja girada, con su largo y su ancho; si dos se meten, se separan por donde menos se hayan metido y se reparten el golpe: el que viene…

- Ofrece: `CACHOQ` (3)
- Lo usan: jeep.js, cacos.js, cacos-bots.js
- Depende de: jeep.js, andar.js, estado.js, cacos-bots.js, escenario.js, sonido.js

## cacos-bots.js

LOS DE LA MÁQUINA EN POLIS Y CACOS (cacos.js), cuando estás solo en la sala. Si eres poli, un caco huye por las calles (cacos-rutas.js) hasta su escondite; si eres caco, te siguen un coche patrulla y un quad por donde vas pasando, y se te echan encima. Van por…

- Ofrece: `CACOBOT` (4)
- Lo usan: cacos.js, cacos-choque.js, mercante.js, mercante-bots.js
- Depende de: escenario.js, calles.js, cacos.js, policia.js, mercante-bots.js, cacos-rutas.js, toque.js, humano.js, jeep.js, cacos-choque.js, viento.js, estado.js, voces.js, sala.js, mercante.js, cacos-gente.js

## rescate-motos.js

LAS MOTOS DE AGUA DE MÁS PARA EL RESCATE (rescate-partida.js): una por persona en cada playa, en fila junto a la de siempre y cada una en su remolque. Solo existen en la página de una partida: van al final de CARS, esperan escondidas y se sacan al empezar,…

- Ofrece: `RESMOT` (1)
- Lo usan: rescate-partida.js
- Depende de: sala.js, moto.js, escenario.js, jeep.js

## mercante-barco.js

EL BARCO Y LAS MOTOS DE AGUA DE «EL MERCANTE» (mercante.js): el portacontenedores que pasa mar adentro, con su pasillo por la borda desde donde tiran los sacos, y las motos de los dos equipos: las de la policía, blancas y azules con sus luces, y las de los…

- Ofrece: `MERBAR` (2)
- Lo usan: mercante.js, mercante-cine.js
- Depende de: muelle.js, coches.js, escenario.js, tierra.js, carga.js, moto.js, cacos-gente.js

## mercante.js

EL MERCANTE, como partida entre dos equipos (partida.js). Desde un portacontenedores, mar adentro, les tiran unos sacos de dinero a los cacos, que esperan en motos de agua (mercante-cine.js). Tienen que llegar al muelle del Náutico, saltar a tierra, coger el…

- Ofrece: `MERC` (4)
- Lo usan: cacos.js, cacos-bots.js, mercante-cine.js, mercante-bots.js
- Depende de: moto.js, sala.js, jeep.js, escenario.js, mercante-barco.js, muelle.js, estado.js, humano.js, cacos.js, pantalan.js, andar.js, mercante-cine.js, cacos-rutas.js, sonido.js, toque.js, barcos.js, papel.js, salvamento.js, cacos-bots.js

## mercante-cine.js

LA PRESENTACIÓN DE «EL MERCANTE» (mercante.js): el barco de contenedores mar adentro, dos marineros que tiran los sacos por la borda a los cacos, que los cogen al vuelo desde las motos, y la policía que aparece por la popa. Va con el reloj de la partida: todos…

- Ofrece: `MERCINE` (2)
- Lo usan: cacos.js, mercante.js
- Depende de: cacos-gente.js, escenario.js, mercante.js, salvamento.js, mercante-barco.js, andar.js, postura.js, rescate.js, humano.js, sonido.js, policia.js

## mercante-bots.js

LOS DE LA MÁQUINA EN «EL MERCANTE» (mercante.js), cuando estás solo en la sala: cómo van por el agua, cómo vuelcan y cómo saltan al muelle y se suben al coche. En tierra conducen igual que en polis y cacos: los lleva cacos-bots.js, que también los dibuja.…

- Ofrece: `MERBOT` (1)
- Lo usan: cacos-bots.js
- Depende de: estado.js, escenario.js, mercante.js, policia.js, salvamento.js, toque.js, viento.js, cacos-bots.js, jeep.js, cacos.js, sonido.js, voces.js, sala.js

## mejoras/graficos.js

LOS GRÁFICOS NUEVOS. Se cargan después de todo lo demás y cambian el juego en marcha, sin tocar sus archivos. MAQ.pon(n) los enciende o los apaga (con ?revisa en la dirección, también la tecla F8): Las demás piezas (coches.js, plantas.js) se enganchan con…

- Ofrece: `MAQ` (15)
- Lo usan: aparcados.js, mejoras/coches.js, mejoras/vehiculos.js, mejoras/todoterreno.js, mejoras/agua.js, mejoras/personas.js, mejoras/plantas.js, mejoras/rejas.js, mejoras/fluidez.js, mejoras/nitidez.js, mejoras/previa.js, mejoras/memoria.js, mejoras/lejanos.js, mejoras/ligero.js, mejoras/encendido.js
- Depende de: escenario.js, tierra.js, estado.js

## mejoras/coches.js

LOS COCHES APARCADOS. Pieza de los gráficos nuevos: se carga detrás de graficos.js. Tres carrocerías curvas (compacto, familiar y todoterreno). Solo se dibujan así los que están cerca de la cámara; de lejos quedan los de siempre. Cada coche es una sola malla:…

- Ofrece: nada
- Lo usan: nadie
- Depende de: escenario.js, coches.js, mejoras/graficos.js, calles.js, tierra.js

## mejoras/vehiculos.js

LAS MOTOS DE AGUA Y LOS QUADS. Pieza de los gráficos nuevos: se carga detrás de graficos.js. Chapas curvas y continuas en lugar de planchas, con las mismas medidas, asiento y manillar que las del juego: el piloto cae en su sitio. Ejes: +X delante, +Z derecha,…

- Ofrece: nada
- Lo usan: nadie
- Depende de: mejoras/graficos.js, escenario.js, coches.js, jeep.js, policia.js

## mejoras/todoterreno.js

EL 4x4 DE LA PLAYA. Pieza de los gráficos nuevos: se carga detrás de vehiculos.js. Carrocería curva en lugar de planchas, aletas que abrazan la rueda, barras dobladas, asientos con forma, bajos y ruedas nuevas. Respeta las medidas del de siempre (jeep.js):…

- Ofrece: nada
- Lo usan: nadie
- Depende de: mejoras/graficos.js, escenario.js, jeep.js

## mejoras/agua.js

EL AGUA Y EL CIELO. Pieza de los gráficos nuevos: se carga detrás de graficos.js. El cielo: las nubes se dibujan UNA vez en una textura (con volumen y su cara al sol) y luego solo se consultan; el original las calcula en cada píxel de cada imagen. El agua:…

- Ofrece: nada
- Lo usan: nadie
- Depende de: escenario.js, mejoras/graficos.js

## mejoras/personas.js

LAS PERSONAS. Pieza de los gráficos nuevos: se carga detrás de graficos.js. 1. Andar y correr con la mecánica de verdad: cuánto tiempo apoya cada pie, el impulso con la punta, el talón que sube al glúteo, la fase en el aire al correr, los codos doblados y el…

- Ofrece: nada
- Lo usan: nadie
- Depende de: escenario.js, andar.js, postura.js, humano.js, material.js, mejoras/graficos.js

## mejoras/pasos-datos.js

Movimientos grabados: andar, trotar y correr. Generado con saca-pasos.py (lo tiene Leo): no se edita a mano. Son de personas reales: "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217."…

- Ofrece: `PASOS_DATOS` (1)
- Lo usan: mejoras/pasos.js
- Depende de: nada

## mejoras/pasos.js

PASOS: el andar y el correr de personas reales, grabadas con sensores (pasos-datos.js), en vez de fórmulas.

- Ofrece: nada
- Lo usan: nadie
- Depende de: mejoras/pasos-datos.js, escenario.js, humano.js, andar.js, postura.js

## mejoras/plantas.js

LOS ÁRBOLES. Pieza de los gráficos nuevos: se carga detrás de graficos.js. Tres especies en vez de una bola repetida: pino piñonero (copa en sombrilla), árbol de paseo y olmo alto. De cerca, con ramas y movimiento; de lejos, una copa irregular con los mismos…

- Ofrece: nada
- Lo usan: nadie
- Depende de: escenario.js, tierra.js, mejoras/graficos.js, vias.js

## mejoras/rejas.js

LAS REJAS Y LAS REDES. Pieza de los gráficos nuevos: se carga detrás de plantas.js. Las barandillas, las verjas y las redes (tenis, vóley, básquet, porterías) son un dibujo con agujeros. De lejos, cada alambre es más fino que un punto de la pantalla: unos…

- Ofrece: nada
- Lo usan: nadie
- Depende de: escenario.js, mejoras/graficos.js

## mejoras/fluidez.js

FLUIDEZ: lo mismo en pantalla con menos trabajo. Se apaga con MAQ.pon(0), como el resto de las mejoras. 1. las piezas sueltas de la ciudad y la playa que nunca se mueven se juntan por material y por zona: cientos de órdenes de dibujo menos 2. lo que está…

- Ofrece: `FLU` (3)
- Lo usan: horno.js, mejoras/lejanos.js, arranque.js
- Depende de: escenario.js, tierra.js, mejoras/ligero.js, juego.js, minimapa.js, estado.js, mejoras/graficos.js

## mejoras/nitidez.js

NITIDEZ EN MOVIMIENTO: que el personaje no se vea borroso al andar y al correr. Nada de esto se nota en una foto fija. 1. la cámara acompaña el sube y baja del cuerpo (antes el cuerpo botaba 15 puntos en la pantalla, tres veces por segundo) 2. las sombras se…

- Ofrece: nada
- Lo usan: nadie
- Depende de: escenario.js, estado.js, andar.js, material.js, camara.js, juego.js, mejoras/graficos.js

## mejoras/mapa.js

EL MAPA GRANDE, MÁS CLARO: una lista con cada actividad (nombre, dónde está y a qué distancia) y marcadores con nombre en el mapa. Se toca una actividad, en la lista o en el mapa, y sale el botón IR. Tocar cualquier otro punto del mapa te lleva allí, como…

- Ofrece: `MAPA` (1)
- Lo usan: equipo.js
- Depende de: partida.js, viaje.js, andar.js, estado.js, jeep.js, iconos.js, escenario.js, rescate.js

## mejoras/previa.js

PREVIA: manda a la tarjeta gráfica, poco a poco y antes de que las mires, las piezas que aún no se han dibujado nunca. Al llegar a un sitio con muchas cosas (Puerto Siles) se mandaban todas de golpe al girarte: el juego se paraba varias veces. 1. se piden los…

- Ofrece: `PREVIA` (2)
- Lo usan: telon.js, mejoras/memoria.js
- Depende de: escenario.js, mejoras/graficos.js, material.js, estado.js, telon.js, juego.js

## mejoras/memoria.js

MEMORIA: que la tarjeta gráfica de los móviles justos (un iPhone X, por ejemplo) no se llene y apague el dibujo. 1. MEMO.suelta() borra de la gráfica las piezas y los dibujos que no están al lado: lo que se ve se vuelve a mandar solo, y lo de la otra punta del…

- Ofrece: `MEMO` (5)
- Lo usan: futbol-mando.js, gruas.js, carretillas.js, nave.js, varadero.js
- Depende de: escenario.js, jeep.js, material.js, mejoras/previa.js, juego.js, mejoras/graficos.js, tierra.js, estado.js

## mejoras/lejanos.js

LEJANOS: en el móvil, una persona a más de 24 m se dibuja de una vez, no en siete piezas (piel, traje, pelo, ojos, zapatos…). Se juntan sus mallas ligeras (las de fluidez.js) en una, con los mismos huesos y el color de cada textura pasado a los vértices. Lo…

- Ofrece: `LEJANOS` (1)
- Lo usan: mejoras/ligero.js
- Depende de: escenario.js, mejoras/fluidez.js, mejoras/graficos.js

## mejoras/ligero.js

LIGERO: menos órdenes de dibujo, que es lo que frena a los móviles (medido: el procesador, no los puntos de la pantalla). 1. en el móvil, una bruma al fondo; lo que queda detrás de ella ya no se dibuja Si el móvil va justo (QUAL.k), la bruma se acerca despacio…

- Ofrece: `LIG` (1)
- Lo usan: mejoras/fluidez.js
- Depende de: escenario.js, mejoras/lejanos.js, humano.js, juego.js, estado.js, mejoras/graficos.js

## mejoras/encendido.js

Enciende los gráficos nuevos al terminar de cargar los archivos, antes de la primera imagen.

- Ofrece: nada
- Lo usan: nadie
- Depende de: mejoras/graficos.js

## furgos-chapa.js

LAS CARROCERÍAS DE LAS FURGONETAS DE SURF: de la clásica redonda a la camper moderna. Cada una es una pila de anillos con las esquinas, el morro y el techo curvos, y encima lleva pintados sus costados (el dibujo lo hace APARCA.hoja). Inventadas, sin marcas.…

- Ofrece: `FURGOCHAPA` (1)
- Lo usan: furgos.js
- Depende de: aparcamiento.js, escenario.js

## furgos.js

LAS FURGONETAS DE SURF: cinco, cada una de un tipo, en el aparcamiento de la travesía, junto a la del surfista (rotondas.js), y su gente preparando las tablas: encerándolas en los caballetes o de rodillas, y rascándoles la cera vieja. Nadie habla ni te mira:…

- Ofrece: `FURGOS` (1)
- Lo usan: juego.js
- Depende de: aparcamiento.js, escenario.js, furgos-chapa.js, tierra.js, calles.js, postura.js, puesto.js, kiters.js, material.js, viaje.js

## arranque.js

EL ARRANQUE: pone el juego en marcha. Es SIEMPRE el último archivo de la lista de index.html: el bucle (frame, en juego.js) usa cosas de todos los demás, y con una conexión lenta empezaba antes de que hubieran llegado los barcos y daba error. Antes de la…

- Ofrece: nada
- Lo usan: nadie
- Depende de: estado.js, inicio.js, mejoras/fluidez.js, escenario.js, juego.js
