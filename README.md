# Obelisco: proyecto de juego 3D

Nombre de trabajo, todavía no definitivo.

Juego de estrategia en tiempo real ambientado en Av. 9 de Julio y
Corrientes, alrededor del Obelisco de Buenos Aires. Una sátira caricaturesca
de las celebraciones y manifestaciones alrededor de un local de comida rápida.
El objetivo actual es **McCentro**, ficticio, con paleta roja y amarilla.

## Estado

Etapa 0 cerrada con dispositivos físicos de referencia todavía pendientes.
Etapa 1 implementada, con pruebas en hardware de referencia pendientes.
Etapa 2 cerrada por aceptación del usuario: primera partida de ataque contra
defensa prefijada, con medición de rendimiento de partida pendiente explícito.
Type-check, build y 15 tests correctos. Flujos de partida y colocación verificados
en navegador de escritorio, incluidos controles de cámara en ambas proyecciones.
El foco actual es navegador en PC; implementación y pruebas móviles diferidas.
Jugabilidad y balance general aceptados por el usuario; benchmarks del laboratorio
superan las metas numéricas de PC en ambas cámaras. Pendientes: identificar el
equipo y verificar rendimiento de la partida con lógica real;
ver el registro del plan técnico.

Etapa 3 cerrada tras aceptación del usuario de una partida completa de defensa:
zonas fijas, despliegue persistente y oleadas prefijadas. Build y 20 tests correctos.
Rendimiento en PC identificado continúa como pendiente técnico explícito.

Etapa 4 cerrada por aceptación del usuario: eventos Clásico, Fútbol, Manifestación
y Recital para ambos modos, con ritmos distintos y victorias locales.
Build y 28 tests correctos. El usuario confirmó una partida completa y guardado
correctos; balance entre eventos aceptado y victorias conservadas tras recarga.
Rendimiento en PC identificado permanece como pendiente técnico explícito.

Etapa 5 cerrada por aceptación del usuario, con carga utilizable pendiente
explícito. Arte low-poly propio para escenario y unidades,
ayuda breve para ambos modos y efectos originales sintetizados con volumen/silencio.
Sin cambios de reglas ni balance; sin música ni recursos artísticos externos.
Candidata publicada en [GitHub Pages](https://patochallen.github.io/mc-centro/).
Workflow de despliegue correcto; HTML, assets, licencias y escena comprobados.
Medición de
combate real disponible. Ataque en producción cumple las metas: mediana
120.48 FPS y p95 9.40 ms, con 60 s medidos. Defensa en producción diferida
por pedido del usuario, sin bloquear publicación;
su muestra anterior de desarrollo no acredita la candidata.
Comprobación final de carga utilizable diferida por pedido del usuario.
Type-check/build con `/mc-centro/` y 34 tests correctos. Revisión visual y auditiva aceptada
por el usuario el 2026-11-27. No equivale a validar rendimiento ni publicación.

Etapa 6 en curso: piloto solo en **Fútbol**, con Apoyo (+20% de velocidad
a básicos/resistentes cercanos, sin acumulación) y Control de grupos (hasta
tres objetivos). IA ajustada mediante sustituciones, sin cambiar cantidad/rutas.
Build/type-check y 41 tests correctos. El usuario aceptó Apoyo, Control de grupos
y eventos el 2026-11-27; primer bloque validado por revisión manual.
El usuario confirmó la publicación del piloto; no se volvió a verificar el
despliegue por su pedido de no ejecutar acciones.

Segundo bloque de etapa 6: maqueta del entorno actualizada con la vista cenital
de Google Maps aportada como referencia. Plaza con extremos en punta,
explanadas circulares, calzadas curvas, diagonales y manzanas irregulares.
McCentro permanece en planta baja; rutas y puestos conservan sus coordenadas
de la primera maqueta y A entra por Corrientes este.
La primera maqueta tenía build/type-check y 33 pruebas afectadas correctos.
Las pruebas de la actualización cenital no fueron autorizadas y el build no
se ejecutó; revisión visual y validación técnica de esta versión pendientes.
Esta maqueta es local, no se publicó.
Se ajustaron las proporciones del terreno al recorte declarado del OSM y se
añadió un semáforo a partir de una coordenada ya revisada. Origen en el centro
del recorte; no implica georreferenciación de las huellas manuales ni del Obelisco.
Datos © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
bajo [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).
Este ajuste se hizo sin nuevas lecturas ni ejecución, por pedido del usuario.
El laboratorio ofrece **Exportar escenario GLB**: descarga local del escenario
estático para editarlo en Blender. Implementado, con validación de exportación
y tipos pendiente por denegación de la ejecución.

Los defensores usan `public/police.glb`, modelo propio confirmado por el usuario
(el archivo disponible se llama `police.glb`, no `plice.glb`).
Carga compartida entre modos, esqueleto independiente por puesto y altura
normalizada a 1.46 unidades con los pies sobre el suelo.
Animaciones `CharacterArmature|Idle` en espera y `CharacterArmature|Idle_Shoot`
una vez por pulso de control, regresando a espera al terminar el clip.
Pausa y pantalla inactiva congelan las animaciones; tiempo de combate tomado
de los ticks de simulación, sin repetir el disparo en cada fotograma.
Los guardias giran hacia el primer objetivo vivo del pulso y recuperan su
orientación inicial al quedarse sin objetivo o terminar la oleada.
Sin cambios de reglas ni restauración de cambios deshechos en el escenario.
Pruebas del modelo y animaciones no autorizadas; chequeo de tipos correcto
tras incorporar `@types/node` para las pruebas con `node:fs`.
Revisión visual pendiente.

Está confirmado:

- Juego 3D para navegador en PC; celular en una fase posterior.
- Ataque y defensa como bandos contemplados en el diseño.
- Ataque primero contra defensa prefijada; luego defensa contra oleadas.
- Dos modos contra IA; multijugador futuro fuera del MVP.
- TypeScript + Vite + React + React Three Fiber para el prototipo.
- Unidades automáticas, preparación por oleadas, pausa para observar y compras
  solo durante la preparación. Vallados que ralentizan sin cambiar rutas.
- Controles táctiles y aviso de orientación existentes conservados, sin ampliar
  ni certificar soporte móvil durante las etapas actuales.
- Cámara ortográfica con ángulo isométrico para el corte jugable.
  El laboratorio conserva ortográfica y perspectiva.
- Sátira sin gore; local ficticio McCentro, sin logos de marcas reales.
- Desarrollo incremental, con validación antes de ampliar el alcance.

## Documentación

- [Visión y alcance](docs/vision.md): premisa, tono y límites.
- [Diseño del juego](docs/diseno-juego.md): propuesta de reglas y sistemas.
- [Plan técnico](docs/plan-tecnico.md): arquitectura candidata y pruebas.
- [Etapas](docs/etapas.md): entregables y criterios de aceptación.
- [Decisiones](docs/decisiones.md): acuerdos, propuestas y preguntas abiertas.
- [Guía de trabajo](AGENTS.md): reglas transversales para implementar.
- [Publicación y medición final](docs/publicacion.md): candidata de GitHub Pages,
  procedencia, límites de marca, comandos y comprobaciones de cierre.

Las propuestas no equivalen a decisiones aprobadas. Ante una contradicción,
consultar el registro de decisiones y confirmar con el usuario.

## Próximo paso

Revisar la maqueta: ubicación del local, proporciones y cámara, antes de detallar
fachadas y materiales. El servidor temporal de revisión no fue autorizado.
Clásico, Manifestación y Recital conservan el corte anterior.
No ampliar a otros eventos, campaña o progresión sin nueva aprobación.
Carga utilizable, rendimiento de defensa, estrés 80/12 y móvil quedan diferidos,
sin certificar cumplimiento.

## Ejecutar

Requiere Node compatible con Vite 8 (se utilizó Node 22.16.0) y npm.

```sh
npm ci
npm run dev
```

Abrir la dirección que informa Vite. Para validar:

```sh
npm run build
npm test
```

`npm run preview` sirve el build de producción después de `npm run build`.
No hay backend, cuentas ni telemetría.

## Qué probar

### Maqueta de la zona — etapa 6

- En ataque y defensa, comprobar el local en la planta baja del edificio oscuro
  de esquina, la plaza alargada y los volúmenes vecinos frente a la referencia.
- Comparar con la vista cenital: extremos en punta de la plaza, explanadas
  circulares, canteros con senderos, diagonales y calzadas alrededor del conjunto.
- A entra desde Corrientes este; B y C usan el lado del local. Los recorridos,
  puestos y vallados cambiaron de lado juntos, sin cambiar distancias ni reglas.
- Girar y recentrar: los pisos superiores del primer plano se vuelven
  transparentes; revisar que rutas, selección y fachada objetivo sean legibles.
- Laboratorio: comprobar ambas cámaras y las zonas de colocación.
- Las alturas y anchos son aproximaciones para esta maqueta, no medidas reales.
  No se importó la captura de Google Maps como textura ni ningún recurso externo.

### Piloto de Fútbol — etapa 6

- Seleccionar Fútbol y crear una partida nueva para acceder al contenido.
- Ataque: Apoyo cuesta 25, tiene resistencia 18 e impacto 6. El aura de radio 2
  acelera básicos/resistentes un 20%, sin afectar apoyos ni acumularse.
  S4 usa Control de grupos; los otros tres puestos conservan seguridad.
- Defensa: seleccionar un puesto S libre, elegir Seguridad (30) o Control de
  grupos (40) y confirmar. Retirar durante preparación devuelve el coste real.
- Control de grupos: alcance 3, control 4 cada 0.8 s a hasta tres objetivos.
  La IA incorpora un apoyo en oleadas 2 y 3; revisar composición anunciada.
- Probar ambos modos sin cambiar presupuestos, refuerzos ni reglas de pausa.
  Clásico, Manifestación y Recital no ofrecen las compras nuevas.

### Arte, ayuda y sonido — etapa 5

- El local se identifica como McCentro; paleta conservada, sin logo oficial.
- Revisar Obelisco, fachadas, veredas, carteles, seguridad y siluetas de atacantes,
  sin que tapen rutas ni puestos de defensa.
- Abrir **Cómo jugar** en ataque y defensa; se puede cerrar con **Entendido**
  o Escape. Una oleada en curso queda pausada: reanudar desde el panel al cerrar.
- Pulsar **Activar sonido**: el audio comienza solo tras ese gesto, inicialmente
  está silenciado. Ajustar **Volumen** y probar **Silenciar**.
- Señales breves de compra, inicio/fin de oleada, llegada, detención y resultado.
  Pausar, cambiar pantalla u ocultar la pestaña corta los efectos pendientes.
- Sin música, audio externo ni persistencia de ajustes; los fallos de activación
  se informan y no impiden jugar.

### Partida de ataque

- Elegir ruta A, B o C y agregar básicos o resistentes.
- Retirar unidades durante preparación devuelve su coste completo.
- Iniciar la oleada: las unidades entran gradualmente y avanzan automáticamente.
- Seguridad fija detiene unidades; los vallados ralentizan sin redirigir.
- Quienes llegan reducen la integridad del local.
- Pausar permite observar, no comprar ni cambiar la composición.
- Preparar la siguiente oleada con nuevo presupuesto, sin reparar el local.
- Ganar al agotar la integridad o perder al completar tres oleadas.
- Reiniciar desde el resultado sin recargar la página.

### Eventos y victorias locales

- Seleccionar un evento en **Evento para partida nueva** y pulsar **Nueva partida**.
- Si hay progreso, confirmar descartarlo o conservar la partida actual.
  Elegir una opción del selector por sí sola no cambia la partida.
- **Clásico:** mantiene el corte aceptado; una entrada cada 0.6 s.
- **Fútbol:** grupos de tres cada 2 s, separados 0.12 s dentro del grupo.
- **Manifestación:** una entrada por segundo; foco de rutas de defensa rotado.
- **Recital:** pulsos de dos cada 3.2 s, separados 0.12 s; otro foco de rutas.
- Todos disponibles, sin desbloqueos. No se usan clubes, partidos o artistas concretos.
- Las victorias se cuentan por evento y modo en este navegador. Reiniciar
  una partida no borra victorias; recargar sí descarta la partida no terminada.
- El registro usa `localStorage`, sin backend ni telemetría. Cambiar origen/puerto,
  usar otro perfil o borrar datos del navegador produce un registro independiente.
- Si el almacenamiento está bloqueado o contiene datos incompatibles, se muestra
  un error y no se reemplaza silenciosamente. Se puede seguir jugando sin guardado.

Abrir el laboratorio suspende la partida y conserva su progreso. Ocultar la
pestaña o girar el celular a vertical también suspende la simulación.
Las estadísticas y cantidades son parámetros provisionales de balance.

### Laboratorio 3D

- **Exportar escenario GLB** descarga `obelisco-mccentro.glb`: terreno, edificios,
  plaza, vegetación, materiales y rótulos propios. Edificios opacos y rótulos
  convertidos en planos fijos de doble cara con sus texturas incluidas.
- No incluye unidades, marcas de rutas, vallados de prueba, cámaras, luces,
  interfaz ni reglas. Los rótulos dejan de orientarse hacia la cámara.
- En Blender: **Archivo → Importar → glTF 2.0**. Grupos identificados por edificio
  y superficie; escala en unidades tácticas, no metros acreditados.
  Exportación deshabilitada durante benchmark y viceversa; errores visibles
  y registrados en consola. No se comprobó todavía la descarga ni la importación.
- Alternar ortográfica y perspectiva; cada cambio recentra la vista.
- Explorar con arrastre, rueda o dos dedos; girar y hacer zoom con botones.
- Elegir **Colocar**, tocar una zona o seleccionarla por su ID, confirmar,
  cancelar o retirar el vallado.
- En modo Colocar la cámara queda fija para evitar gestos ambiguos.
- Comparar calidad normal/baja y pausar el movimiento cosmético.
- Medir cada cámara: 5 segundos de calentamiento y 60 segundos de muestras,
  con 80 unidades y 12 vallados base. Se limpian los vallados de prueba y se
  bloquean controles durante la medición. Descargar el resultado en JSON.
- Cambiar tamaño, ocultar la pestaña o girar a vertical interrumpe la medición.

### Partida de defensa

- Elegir **Partida de defensa** en la navegación.
- Seleccionar puesto S1–S4 (seguridad) o zona V1–V3 (vallado), por ID o en el mapa
  con **Colocar**, y confirmar o cancelar.
- Presupuesto inicial 90; seguridad cuesta 30 y vallado 10.
- Retirar durante preparación devuelve el 100% del coste.
- Revisar composición/rutas de la oleada e iniciarla.
- Conservar defensas y créditos entre oleadas; recibir refuerzos de 30.
- Sobrevivir tres oleadas con integridad positiva para ganar.
- Probar pausa y reinicio; compras/retiros bloqueados durante la acción.

Ataque y defensa tienen estados independientes y se suspenden al cambiar de modo.
Parámetros de defensa provisionales, sujetos a revisión.

El mapa es una maqueta aproximada basada en una referencia visual; ubicación,
escala y fachada exactas todavía deben validarse. Los vallados
del laboratorio siguen siendo cosméticos; los de la partida sí ralentizan.
Todos los recursos visuales
son geometría, materiales y rótulos generados en el proyecto, sin logos ni recursos
externos. Los efectos se generan con Web Audio; el nombre ficticio y los avisos
no garantizan ausencia de conflicto de marca. El nuevo arte cambia la carga gráfica: los benchmarks anteriores
son históricos y no certifican este bloque.
