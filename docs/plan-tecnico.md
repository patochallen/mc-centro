# Plan técnico

Stack autorizado e instalado para el prototipo el 2026-11-26.

## Stack del prototipo

Para navegador en PC, con celular diferido: TypeScript + Vite, React para interfaz y
Three.js mediante React Three Fiber para la escena 3D.

Motivos: integración web, HUD adaptable y posibilidad de compartir una
simulación entre cámaras. Se autorizó este stack; su desempeño en celulares
reales todavía debe comprobarse.

Versiones instaladas en el manifiesto y fijadas por el lockfile. Se usa
OrbitControls de Three.js sin otra biblioteca de controles.
Vitest prueba interpolación de rutas y estadísticas del benchmark.
Comandos: `npm run dev`, `npm run build`, `npm test`, `npm run preview`.

## Separación de responsabilidades propuesta

- **Simulación:** entidades, movimiento, oleadas, recursos, integridad y resultado.
- **Contenido:** parámetros de unidades, escenarios y eventos.
- **Escena:** modelos, animaciones, efectos y cámaras.
- **Interfaz:** selección, presupuesto, colocación, pausa y resultados.
- **Entrada:** traducir mouse y gestos a las mismas acciones del juego.

No crear una jerarquía de servicios o un ECS antes de necesitarlo.
Actualizar la simulación con paso temporal fijo y renderizar independientemente.
Si se usa aleatoriedad, inyectar una semilla para pruebas reproducibles.

## Multijugador

Decisión: dos modos locales contra IA; multijugador futuro fuera del MVP.
El prototipo no incluye backend ni sincronización.

No construir red "por si acaso". Tampoco prometer que agregarla después será
trivial. Si se elige juego online, definir autoridad del servidor, sincronización,
desconexiones, alojamiento, latencia y costos antes del corte vertical.
Las interfaces de acciones ayudan a separar responsabilidades, pero no
garantizan determinismo ni sustituyen una arquitectura de red.

## Prueba de cámaras

Comparar:

- Ortográfica elevada con ángulo isométrico.
- Perspectiva elevada, con rotación acotada en el experimento.

Usar igual geometría, unidades, interfaz y acciones. Evaluar reconocimiento
de rutas, oclusión del local, selección y colocación, zoom, gestos y comodidad.
La versión final puede limitar rotación aunque el experimento la permita.

## Plataforma actual y soporte móvil diferido

D-17 prioriza navegador en PC. Mantener lo ya implementado de responsive y
touch, sin ampliar ni certificar móvil en las etapas actuales. Las metas y
pruebas de celular descritas abajo se retomarán al habilitar esa fase.

- Interfaz responsive y áreas táctiles propuestas de al menos 44 × 44 CSS px.
- Orientación horizontal aprobada; verificar el aviso y suspensión al girar
  a vertical.
- Limitar densidad de píxeles, sombras y efectos mediante calidad gráfica.
- Evitar un nodo React actualizado por cada entidad en cada fotograma.
- Considerar instancias de modelos repetidos solo cuando la medición lo justifique.
- Manejar pérdida de contexto gráfico, pestaña en segundo plano y falta de
  soporte con mensajes explícitos, no una pantalla vacía.
- Audio iniciado mediante interacción del usuario.

## Presupuesto de rendimiento propuesto

Metas aprobadas en etapa 0, sujetas a identificar dispositivo y navegador:

- PC de referencia: mediana de al menos 60 FPS.
- Celular de referencia: mediana de al menos 30 FPS.
- Medición de 60 segundos después del calentamiento, con 80 unidades visibles
  y 12 defensas activas; registrar también el percentil 95 del tiempo de frame.
- Tiempo de frame p95: como meta inicial, no más de 25 ms en PC y 50 ms en celular.
- Carga inicial utilizable en hasta 10 segundos con caché vacía y perfil de red
  acordado; medir y registrar el tamaño transferido.

Estos números son objetivos aprobados, no resultados obtenidos. El escenario
de carga es una prueba técnica, no la cantidad definitiva de unidades del juego.
Si no se cumplen, reducir costo gráfico y repetir antes de añadir contenido.

## Validación

Aplicar D-18 por bloques coherentes, no tras cada archivo: documentación sin
ejecución; estilos con revisión visual puntual; reglas con tests afectados;
tipos/imports con type-check cuando corresponda. Build y suite completa al cierre
de etapa. Playwright solo para flujos afectados y benchmark únicamente ante
cambios de coste gráfico o hitos de rendimiento.
Las pruebas móviles quedan diferidas por D-17, sin considerarlas aprobadas.

Cuando haya implementación:

- Type-check y build del stack elegido.
- Pruebas enfocadas de economía, colocación válida, avance de oleadas,
  daño abstracto, victoria/derrota y reinicio.
- Misma simulación con distintas frecuencias de renderizado.
- Pruebas de interacción PC/táctil: seleccionar, colocar, cancelar, zoom y pausa.
- Pruebas de ambos tipos de cámara sobre el mismo escenario.
- Medición en dispositivos reales; la emulación no acredita rendimiento móvil.
- Ausencia de errores no controlados y resultados que expliquen el fin de partida.

## Implementación de etapa 1

- Geometría propia y materiales simples, sin recursos externos.
- Dos cámaras sobre la misma escena, recentradas al cambiar proyección.
- Navegación y colocación como herramientas excluyentes.
- 80 unidades instanciadas con movimiento cosmético independiente del FPS;
  12 vallados base y zonas de colocación de prueba.
- Calidad baja sin sombras y DPR 1; normal con sombras y DPR máximo 1.5.
- Benchmark de 5 segundos de calentamiento + 60 segundos de muestras.
  Exporta mediana de FPS, p95 de frame, muestras, cámara, calidad, viewport,
  DPR, duración y navegador. No transmite datos a servidores.
- Medición interrumpida ante cambio de tamaño, pestaña oculta o giro a vertical.
- Sin reglas de combate, economía, IA ni progreso en esta etapa.

El build inicial informa un paquete JavaScript de aproximadamente 1.18 MB
minificado / 321 kB gzip y advierte que supera 500 kB. Esto no acredita ni
incumple por sí solo la meta de carga: falta medir con el perfil de red acordado.

### Validación inicial realizada el 2026-11-26

- Type-check y build de producción correctos.
- Seis pruebas enfocadas correctas: rutas, extremos, datos inválidos, mediana
  de FPS y percentil 95.
- Servidor local respondió por HTTP; escena observada en navegador integrado.
- La automatización de interacciones no fue autorizada y no se ejecutó.
  No se afirman verificadas selección táctil, colocación ni controles por ese medio.
- Pendientes: pruebas interactivas completas en PC y celular, benchmark de
  ambas cámaras, dispositivos físicos y medición de carga inicial.
- El navegador informó una deprecación de `THREE.Clock` usada internamente
  por React Three Fiber; no impidió renderizar. Las sombras del proyecto usan
  `PCFShadowMap` explícitamente para evitar el modo retirado de Three.js.

## Implementación de etapa 2

- `game.ts`: estado y acciones puros, presupuesto, entradas, control defensivo,
  ralentización, integridad, oleadas y resultado.
- `useGame.ts`: reloj con paso fijo de 1/30 s, separado de React Three Fiber;
  publica el HUD hasta diez veces por segundo.
- `GameScene.tsx`: consume el estado vivo para dibujar unidades instanciadas,
  barras de resistencia, seguridad, alcance y entradas.
- `PlayableGame.tsx`: preparación y seguimiento, pausa, resultado y reinicio.
  Reemplaza a `AttackGame.tsx` al compartir la interfaz entre ataque y defensa
  en etapa 3.
- El laboratorio anterior se conserva en `Laboratory.tsx`. Abrirlo suspende
  la partida sin reiniciar el estado. El render de la partida inactiva se detiene.
- La simulación también se suspende al ocultar la pestaña o girar a vertical.
  Las interrupciones visibles de más de un segundo generan pausa explícita.
- Cámara ortográfica aprobada para la partida. Sin backend ni red.

### Validación inicial de etapa 2 — 2026-11-26

Quince tests pasaron: seis del laboratorio y nueve del juego. Los del juego cubren
presupuesto, devoluciones, acciones fuera de fase, igualdad a 30/60/144 FPS,
ralentización, control defensivo, llegada, victoria, derrota y reinicio.
Se comprobaron partidas completas de la simulación antes de integrar el HUD.

El comando final de build, tests y revisión de whitespace no fue autorizado
por el entorno; no se ejecutó ni se sustituyó por otra forma de ejecutarlo.
La consulta de diagnósticos del editor tampoco estuvo disponible.
Pendientes: type-check/build del conjunto con interfaz, pruebas interactivas
de partida y laboratorio, emulación táctil y pruebas en hardware físico.
No se afirmó que el corte completo estuviera validado en esa revisión.

### Continuación de pruebas — 2026-11-26

Se probó el build de producción servido con `npm run preview`, sin modificar
la simulación desde el navegador ni forzar clics.

| Prueba | Resultado |
| --- | --- |
| Type-check/build | Correcto después de corregir el conflicto entre `Game.tsx` y `game.ts` en resolución de módulos insensible a mayúsculas |
| Vitest | 15 tests correctos |
| Revisión inicial de whitespace | Sin errores |
| Preparación en escritorio | Ruta C, agregar/retirar, devolución y límite de presupuesto correctos |
| Pausa en escritorio | Sin avance observable del HUD y sin compras |
| Cambio al laboratorio en pausa | Estado y pausa conservados al regresar |
| Partida ganadora en escritorio | Resistentes por C: victoria en oleada 2, integridad cero, reinicio correcto |
| Partida perdedora en escritorio | Un básico por oleada, rutas A/B/C: derrota tras oleada 3 y reinicio correcto |
| Transición entre oleadas | Presupuestos 90/100, composición limpia, sin reparación del local |
| Colocación de laboratorio en escritorio | Selección por ID, cancelar, clic sobre A1 en el mapa, confirmar y retirar correctos |
| Separación de gestos en laboratorio | Arrastrar desde A1 no seleccionó la zona; un clic sí la seleccionó |
| Botones de cámara en laboratorio | Automatización fallida: Playwright informó intercepción de clics por el canvas |
| Diagnóstico adicional de clics | No ejecutado: permiso rechazado |
| Contexto móvil con touch real emulado | No ejecutado: permiso rechazado antes de crear el contexto |
| Benchmark de 65 segundos por cámara | Pendiente |
| Hardware físico y carga con perfil de red | Pendientes |

Los flujos de escritorio completados no registraron errores JavaScript.
Sigue presente la advertencia de `THREE.Clock` de la biblioteca.
La consulta de hit-testing del DOM encontró el botón de zoom en su centro,
pero la automatización de clics no pudo activarlo. No se ha demostrado si la
intercepción proviene de la página o del navegador integrado: no se aplicó
un cambio especulativo ni se usó `force` para hacer pasar esa prueba.

El componente pasó a llamarse `AttackGame.tsx`, manteniendo `game.ts` para la
simulación. Así se elimina la colisión de resolución de imports sin cambiar
reglas ni estado. Build actual: aproximadamente 1.198 MB JS minificado /
326.5 kB gzip; continúa la advertencia de paquete mayor a 500 kB.
No equivale a una medición de carga ni a acreditar las metas de FPS.

Estas pruebas no aprueban la etapa completa: falta validación táctil, resolver
la prueba de controles de cámara y medir en dispositivos identificados.

### Nueva revisión de cámara — 2026-11-26

Build de producción nuevamente correcto, sin cambios de reglas ni interfaz.
Se utilizó un preview temporal en el puerto 5174 porque 5173 ya estaba ocupado;
no se alteró el servidor existente.

Playwright MCP verificó en escritorio de 1280 × 800:

- Botones de acercar, alejar, girar en ambos sentidos y centrar accesibles,
  sin `force` ni cambios de estilos de la página.
- Capturas del canvas distintas después del zoom y del giro, con el movimiento
  cosmético pausado: se comprobó el efecto visual, no solo el clic.
- Cambio a perspectiva y uso de zoom/centrado en esa proyección.
- Sin errores JavaScript registrados durante ese flujo.

Esto resuelve la prueba de botones de cámara que falló en el navegador integrado
anterior; no se encontró evidencia para justificar una corrección de la interfaz.

La prueba táctil se intentó en un contexto Chromium de 844 × 390 con
`isMobile` y `hasTouch`. El primer intento agotó el tiempo al tocar Ruta C.
Una inspección separada confirmó carga de la interfaz, orientación horizontal
y ausencia de errores JavaScript, pero no acredita interacción táctil.
El siguiente intento terminó con el navegador/contexto cerrado; la reapertura
no fue autorizada. No se afirma que el flujo móvil haya pasado.

Benchmark de 65 segundos por cámara, gestos táctiles, dispositivos físicos
y carga con perfil de red siguen pendientes. No se tomaron mediciones de FPS
ni se registraron resultados de rendimiento en esta revisión.

### Benchmarks aportados por el usuario — 2026-11-26

Jugabilidad y balance general de ataque aceptados para este corte (D-19).
Resultados del laboratorio, no de la partida con combate:

| Cámara | Mediana FPS | Frame p95 (ms) | Frames | Segundos medidos |
| --- | --- | --- | --- | --- |
| Ortográfica | 120.48192494215621 | 9.300000190734863 | 7037 | 60.00770000028611 |
| Perspectiva | 120.48192494215621 | 9.400000095367432 | 7050 | 60.00190000009536 |

Configuración común: calidad `standard`, viewport 754 × 696, DPR 1.5.
Navegador informado:
`Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36`.
No inferir el modelo del Mac ni la versión real de macOS a partir del user-agent.

Ambas mediciones superan la meta de mediana de 60 FPS y cumplen p95 ≤25 ms
de PC. La diferencia de p95 de aproximadamente 0.1 ms no justifica cambiar
la cámara aprobada. Son mediciones aportadas por el usuario, no ejecutadas por
el asistente.

El laboratorio utiliza 80 unidades cosméticas y 12 vallados: estos resultados
no certifican combate, IA o defensas activas ni la carga inicial.
Para completar el cierre técnico de etapa 2 queda identificar el PC y comprobar
una partida representativa con lógica real; no repetir los benchmarks de cámara
por esta actualización documental. Perfil de red y prueba de carga pendientes.

### Cierre de etapa 2 — 2026-11-26

D-20: el usuario confirmó el cierre por aceptación del corte jugable con
la medición de lógica real en PC identificado pendiente explícito.
El cierre no certifica esa medición, soporte móvil ni carga inicial.
No hubo cambios de código desde el último build/tests correctos; no se
repitieron ejecuciones por el cierre documental, conforme a D-18.

## Implementación de etapa 3 — 2026-11-26

`game.ts` amplía la simulación existente con modo, despliegue, defensas activas,
acciones de compra/retiro y oleadas prefijadas. Ataque sigue usando sus defensas
fijas, presupuesto por preparación y condiciones de victoria originales.
Defensa tiene créditos/despliegue persistentes y victoria por supervivencia.

`PlayableGame.tsx`, `useGame.ts` y `GameScene.tsx` se comparten entre modos.
Cada partida conserva su estado al cambiar de pantalla y detiene reloj/render
cuando está inactiva. Defensa se monta al abrirla por primera vez.
La escena obtiene seguridad/vallados de la misma selección usada por la
simulación, evitando defensas visuales sin efecto o efectos invisibles.
No se instalaron dependencias ni se añadieron servicios.

### Validación del bloque

- Type-check/build correctos.
- 20 tests correctos: los 15 existentes más cinco de defensa para zonas/costes,
  devolución, bloqueo fuera de preparación, composición prefijada, refuerzos
  únicos, persistencia, victoria/derrota, reinicio e igualdad temporal.
- Partida ganadora comprobada en simulación con despliegue progresivo.
  Partida sin defensas pierde; ninguna oleada de esos casos quedó en ejecución.
- En navegador de escritorio se activó defensa, canceló selección, compró,
  retiró y desplegó seguridad/vallados; la captura mostró el mapa, cobertura
  y HUD con costes y próxima oleada.
- La primera prueba detectó un delta negativo en el reloj: `requestAnimationFrame`
  puede entregar una marca anterior al `performance.now()` tomado en el efecto.
  Se corrigió inicializando el reloj con el primer callback; build/tests repetidos.
- Los siguientes intentos de flujo interactivo encontraron demoras/timeouts
  del navegador y la pausa automática por interrupción prolongada. El flujo
  completo de defensa en navegador queda pendiente, sin más reintentos en este bloque.
- No se midieron FPS ni se realizaron pruebas móviles en esta etapa.

Continúa la advertencia de bundle mayor a 500 kB (aproximadamente 1.205 MB JS
minificado / 328.2 kB gzip). No acredita ni invalida la meta de carga por sí sola.
Pendientes: revisión del usuario, flujo de defensa completo en PC y rendimiento
con lógica real en equipo identificado. No se considera cerrada etapa 3.

### Cierre de etapa 3 — 2026-11-26

Posteriormente, el usuario confirmó que jugó una partida completa y que el
corte se ve bien. D-25 registra su aceptación y el cierre explícito de etapa 3
con rendimiento en PC identificado pendiente, como en etapa 2.
La validación manual sustituye la necesidad de completar aquella automatización
para aceptar el corte; no se afirma que Playwright haya pasado ni que se hayan
probado individualmente todos los casos de interfaz.

No hubo cambios de código ni nuevas ejecuciones por este cierre documental.
Se mantienen el último build y los 20 tests correctos. Rendimiento, perfil de
red/carga inicial y soporte móvil no se consideran certificados.

## Etapa 4 — eventos y victorias locales

Primer bloque aprobado por D-26 a D-28, implementado el 2026-11-26:

- `events.ts`: catálogo tipado, presentación, ritmos y rotación de rutas.
- `game.ts`: conserva evento en el estado; reinicio puede elegir otro.
  El plan de ambos modos obtiene tiempos de aparición del mismo helper;
  las oleadas de defensa rotan rutas sin duplicar su contenido.
- `GameScene.tsx`: fondos y banderines propios; no cambia geometría de rutas.
- `PlayableGame.tsx`: selector provisional, nueva partida confirmada, aviso
  de ritmo y contador; registra victoria una sola vez por final de partida.
- `victories.ts`: formato versionado bajo `obelisco.victories.v1`, con validación
  de datos leídos y errores propagados. `App.tsx` los notifica y registra;
  no reinicia ni sobrescribe un registro corrupto como fallback.
- Solo contadores por evento/modo en `localStorage`; sin backend, cuentas,
  telemetría ni dependencias nuevas. No hay guardado de partidas.

### Validación del bloque

- Type-check/build y 28 tests correctos, ejecutados una vez para el bloque.
- Se mantienen los 20 tests previos de ataque, defensa y laboratorio.
- Cinco pruebas nuevas de eventos cubren tiempos anunciados, aplicación del mismo
  ritmo a ambos modos, concentración de entradas, rotación de rutas, reinicio
  y terminación de partidas con ataque ganador/defensa sin despliegue perdedora.
- Tres pruebas de registro local cubren contadores por evento/modo y lectura
  posterior, datos corruptos/incompatibles sin reemplazo y errores de acceso/escritura.
- En escritorio de 1280 × 900: selección Fútbol/Recital en ataque y Manifestación
  en defensa, aviso de ritmo, confirmación de partida nueva, cancelación sin
  perder composición ni evento y conservación del evento al cambiar de modo.
  Sin errores JavaScript registrados en ese flujo.
- Captura revisada del evento Recital; no se repitieron cámaras ni benchmarks.

Pendientes: revisión jugable comparativa de los eventos en ambos modos,
verificar contador tras una victoria y recarga en navegador, y balance para
evitar una composición dominante. No se considera cerrada etapa 4.
La composición resistente por C gana en todos los eventos de las pruebas;
eso acredita una ruta ganadora, no el equilibrio entre alternativas.

Continúa la advertencia de bundle >500 kB (aproximadamente 1.211 MB minificado /
330.1 kB gzip). Rendimiento en hardware y carga inicial siguen pendientes explícitos.

### Revisión manual de etapa 4 — 2026-11-26

El usuario informó una partida completa que se ve y guarda bien (D-29).
Se registra como aceptación manual del caso jugado y del guardado observado,
sin inferir evento/modo, recarga ni comparación de todas las variantes.
No hubo cambios de código ni nuevas pruebas por este registro.
El balance comparativo sigue abierto, especialmente la posibilidad de una
composición dominante. No se considera cerrada etapa 4.

### Cierre de etapa 4 — 2026-11-27

D-30: el usuario aceptó el balance entre eventos, confirmó que las victorias
se conservan después de recargar y autorizó el cierre de etapa 4 con rendimiento
en PC identificado pendiente explícito. Esta revisión manual completa la
aceptación del corte; no acredita equilibrio exhaustivo ni mediciones de FPS.
El criterio de balance se acepta por revisión del usuario, no como resultado
de una búsqueda automatizada de todas las composiciones.

No hubo cambios de código ni nuevas ejecuciones por el cierre documental.
Se mantienen el último build y los 28 tests correctos.

## Etapa 5 — primer bloque de arte, ayuda y audio

Alcance aprobado por D-31 a D-33, sin cambios en simulación, balance, rutas,
posiciones de despliegue ni alcance de defensas:

- `Scene.tsx`: Obelisco con cuerpo afilado, fachadas con ventanas/molduras,
  veredas, detalles del local, carteles propios y modelo de seguridad. Escenario
  compartido con laboratorio; etiquetas reutilizadas en `GameScene.tsx`.
- `GameScene.tsx`: cuerpos, extremidades y gorros instanciados; resistentes con
  mayor volumen y gorro más ancho. Animación cosmética basada en ticks de
  simulación, no en cantidad de frames. Barras y señales abstractas conservadas.
- `audio.ts`: un único AudioContext compartido desde `App.tsx`, creado y reanudado
  tras gesto explícito; osciladores triangulares con envolventes breves. Nodos
  desconectados al finalizar y contexto cerrado al desmontar. Volumen/silencio
  comunes, sin persistencia ni música. Las señales observan snapshots, sin
  dependencias de audio en `game.ts`; se agrupan detenciones/llegadas por snapshot.
  Pausar, salir de una partida u ocultar la pestaña corta los efectos pendientes.
- `PlayableGame.tsx`: ayuda en diálogo nativo, cierre mediante botón/Escape,
  foco contenido y pausa explícita al abrir durante una oleada. Reanudar manualmente.

### Procedencia y publicación

Geometría, materiales, textos y efectos generados dentro del proyecto, sin
descargar modelos, logos, fotos, texturas ni grabaciones. Uniformes y personajes
genéricos, sin insignias de terceros. McDonald's continúa como referencia textual:
esto no acredita permiso de marca; revisión editorial/legal pendiente.
El mapa continúa esquemático. D-33 mantiene ejecución local, sin hosting aprobado.

### Validación del bloque

- Type-check/build y 31 tests correctos: se conservan las 28 pruebas previas y
  se añaden tres enfocadas en señales por transición, agrupación de contadores
  y reinicio/cambio de evento sin reproducir resultados anteriores.
- El inicio del servidor temporal de validación no fue autorizado. No se probó
  el flujo visual, diálogo ni reproducción real en navegador y no se reiteró
  mediante otra vía. Revisión visual/auditiva por el usuario pendiente.
- No se hicieron pruebas móviles, partidas completas ni benchmarks nuevos.
  El arte modifica el coste gráfico: las mediciones anteriores permanecen como
  antecedentes, no certifican esta versión. Medición final en PC identificado,
  navegadores objetivo y carga con perfil de red siguen pendientes.
- Continúa el aviso de bundle >500 kB: aproximadamente 1.219 MB JS minificado /
  332.5 kB gzip en el build del bloque, sin nuevas dependencias.

Este bloque no cierra etapa 5 ni habilita publicación.

### Revisión manual de etapa 5 — 2026-11-27

D-34: el usuario confirmó que la revisión visual y auditiva está bien.
Arte y sonido aceptados por revisión manual; no se afirma que la automatización
previamente bloqueada haya pasado ni que se hayan probado individualmente
ayuda, accesibilidad, todos los navegadores o rendimiento.

Actualización solo documental, sin nuevas ejecuciones. Se mantienen el build
y las 31 pruebas del bloque, más el type-check final y las tres pruebas de audio
repetidas tras los últimos ajustes. Etapa 5 sigue abierta: revisión de marcas,
avisos, hosting y validación final pendientes; móvil continúa diferido.

## Preparación del cierre de etapa 5 — 2026-11-27

D-35 a D-38: GitHub Pages para `patochallen/mc-centro`, local ficticio McCentro
con paleta roja/amarilla y medición representativa del corte antes de cerrar.
No se autoriza publicar todavía ni se garantiza ausencia de conflicto de marca.
Ver [procedencia, publicación y medición](publicacion.md).

### Implementación

- Rótulo del local sustituido, título/descripcion del sitio actualizados,
  avisos de ficción, procedencia y falta de afiliación en ambos modos/laboratorio.
- `.github/workflows/pages.yml`: ejecución exclusivamente manual, build/tests
  con lockfile, base `/mc-centro/`, artefacto estático y despliegue en Pages.
  No se creó remoto, repositorio ni se subió código.
- Vite exporta licencias de dependencias a `dist/licenses.md`. React Three Fiber
  declara MIT pero el paquete instalado omite el texto; se incorpora el aviso
  de la etiqueta oficial v9.8.2 en `public/fiber-license.txt`, enlazado y copiado
  al build. No se elige una licencia para el código propio.
- `combatBenchmark.ts` y `GameBenchmark.tsx`: muestreo local de frames durante
  combate real, separado de la simulación. Acumula 5 s de calentamiento y 60 s
  medidos; no cuenta preparación, resultados ni primer intervalo al reiniciar
  combate. Admite varias oleadas/partidas del mismo modo/evento.
- Se informa entorno de build, viewport, DPR, navegador, audio y carga real
  máxima/promedio. Cambios de pantalla, pausa, tamaño, evento o audio/calidad
  interrumpen; cámara fija y calidad bloqueada durante la medición.

### Criterio de cierre actualizado

La meta inicial de 80 unidades y 12 defensas activas supera el corte actual.
El usuario aprobó diferir ese estrés y medir la carga representativa, sin
alterar reglas ni balance. Metas conservadas: mediana ≥60 FPS, p95 ≤25 ms.
Los resultados no certifican la carga futura de 80/12.

Referencia: MacBook Pro M1 Pro, 16 GB; Chrome 157.0.8103.79 oficial arm64;
macOS Tahoe 26.6.2 (25G83). Perfil de carga: conexión actual, caché desactivada;
meta utilizable ≤10 s desde Pages. Estos son datos del usuario, no resultados.

### Validación y límites

- Type-check/build con `/mc-centro/` y 34 tests correctos. Tres nuevas pruebas:
  excluir tiempos fuera de combate, exigir 5+60 s con carga registrada y rechazar
  reloj inválido. Simulación y sus pruebas conservadas.
- La primera comprobación de preview omitió `--base=/mc-centro/`: el HTML
  respondía pero los assets no cargaban correctamente. Corregido el comando
  de preview, JS/CSS/licencias respondieron 200 con tipos correctos y el juego
  cargó sin errores JavaScript.
- Navegador de automatización: Chromium/Chrome 158 según user-agent, no el
  Chrome 157 de referencia. Ayuda de ataque comprobó foco contenido, Tab, Escape
  y restauración. El clic de ayuda de defensa y una prueba acotada de medición
  agotaron el tiempo de la herramienta. No se forzaron clics ni se repitieron
  flujos largos; defensa, audio e interacción de medición quedan para revisión
  manual. No se afirma que esos flujos automatizados hayan pasado.
- No se midieron FPS en el navegador automatizado ni carga desde localhost
  como sustituto de Pages. Resultados en el equipo de referencia pendientes.
- Continúa el aviso de bundle >500 kB, aproximadamente 1.224 MB JS minificado /
  334 kB gzip. No demuestra por sí solo cumplimiento o incumplimiento de carga.
- Tras completar el aviso omitido de React Three Fiber, se repitió solo el build
  con type-check: correcto. Copia del aviso comprobada byte a byte y asset final/
  aviso servidos con HTTP 200 y tipos correctos. No se repitió la suite por estos
  enlaces/avisos; se mantienen las 34 pruebas del bloque.

Etapa sigue abierta hasta resultados, revisión final y autorización/comprobación
de publicación. Móvil diferido.

### Mediciones de combate aportadas por el usuario — 2026-11-27

Archivos `obelisco-combate-attack-classic.json` y
`obelisco-combate-defense-classic.json`. Ambas muestras identifican explícitamente
`benchmark: "combat"` y **`build: "development"`**:

| Modo | Mediana FPS | p95 (ms) | Frames | Unidades máx. / promedio | Segmentos |
| --- | --- | --- | --- | --- | --- |
| Ataque | 120.48192494215621 | 25.699999809265137 | 6109 | 8 / 3.897998333318999 | 6 |
| Defensa | 120.48192494215621 | 20.699999809265137 | 6188 | 10 / 4.1464166666268305 | 7 |

Configuración común: Clásico, cámara ortográfica, calidad `standard`, viewport
679 × 696, DPR 1.5; calentamiento 5 s y combate medido 60 s. Máximos: 4 guardias
y 3 vallados. Sonido desactivado, volumen configurado 0.35.
User-agent informado: Chrome/157.0.0.0 sobre Macintosh. El equipo de referencia
fue declarado en D-38; el JSON no identifica por sí solo hardware ni versión
real del sistema operativo.

Ambas medianas superan ≥60 FPS. Defensa cumple numéricamente p95 ≤25 ms;
ataque excede el límite por aproximadamente 0.70 ms. No redondear ese exceso
a un resultado aprobado ni modificar la meta.

Son diagnósticos de desarrollo, no validación de la candidata de producción.
Repetir únicamente ambos modos con el build y preview de `/mc-centro/`,
manteniendo configuración y carga comparables y verificando
`build: "production"` en los JSON. No ajustar balance, calidad o gráficos
basándose únicamente en estas muestras: si producción también incumple,
investigar el coste antes de cerrar.

Registro solo documental, sin repetir build, tests ni Playwright. Carga desde
Pages, revisión final y autorización de publicación siguen pendientes.

### Ataque en producción — 2026-11-27

El usuario proporcionó nuevamente `obelisco-combate-attack-classic.json`,
ahora con `build: "production"` y `benchmark: "combat"`:

- Mediana: 120.48192494215621 FPS; p95: 9.399999618530273 ms.
- 7200 frames; calentamiento 5 s y combate medido 60 s, en 5 segmentos.
- Máximo 8 unidades, promedio 3.8209150000095238; 4 guardias y 3 vallados máximos.
- Clásico, ataque, ortográfica, calidad `standard`, viewport 1167 × 696, DPR 1.5.
- Audio desactivado, volumen configurado 0.35; user-agent Chrome/157.0.0.0.

Cumple mediana ≥60 FPS y p95 ≤25 ms para esta muestra representativa de ataque.
No demuestra rendimiento con sonido activo, otras variantes ni estrés 80/12.
El viewport difiere del diagnóstico de desarrollo (679 × 696): no atribuir
la mejora exclusivamente al tipo de build.

No repetir ataque ni ejecutar tests/build por este registro. Defensa en
producción continúa pendiente: la ruta del JSON anterior ya no existe y no se
proporcionó una muestra nueva. No se reutiliza el dato de desarrollo como si
fuera producción. Publicación y carga desde Pages siguen pendientes.

### Autorización de publicación — 2026-11-27

D-39/D-40: el usuario difirió el JSON de defensa y pidió pasar a publicación.
No se aprueba rendimiento de defensa ni se vuelve a solicitar esa muestra.
Ataque en producción cumple; estrés 80/12 y móvil siguen diferidos.

Verificado repositorio público `patochallen/mc-centro`, rama `main`, `origin`
configurado y commit local/remoto coincidente:
`e54189ec0287474d193826cea0e7f2be064d234c`.
Flujo `pages.yml` activo y presente en GitHub; sin ejecuciones al comenzar
esta comprobación. No se creó repositorio ni se modificó visibilidad.

Publicación autorizada, pero no ejecutada aún. Las herramientas de GitHub
disponibles permiten consultar Actions, no iniciar el flujo ni configurar Pages.
El navegador de pruebas no tiene sesión iniciada y GitHub CLI no está instalado.
No se extraen credenciales ni se instala tooling para eludir esa limitación.
Activación inicial desde la sesión del usuario; después verificar ejecución,
URL, assets y carga. Sin nuevas pruebas/build por estos cambios documentales.

### Primera publicación en GitHub Pages — 2026-11-27

El usuario configuró Pages e inició el workflow manual. Ejecución
[45938728129](https://github.com/patochallen/mc-centro/actions/runs/45938728129):
`completed/success`, rama `main`, commit
`e54189ec0287474d193826cea0e7f2be064d234c`.
El flujo ejecuta tests/build antes de desplegar; no se repitieron localmente.

URL pública: [Obelisco · McCentro](https://patochallen.github.io/mc-centro/).
Comprobaciones:

- HTML HTTP 200 con título y base correctos.
- JS `index-GRHWzG8f.js` y CSS `index-CuH95B77.css`: HTTP 200 y tipos correctos.
- `licenses.md` y `fiber-license.txt`: HTTP 200.
- Escena 3D renderizada, rótulo McCentro y controles visibles en captura PC
  1280 × 900; botones de compra habilitados.
- Sin errores JavaScript de aplicación registrados. Primera navegación
  registró 404 del favicon raíz, no bloqueante, y sigue la advertencia conocida
  de `THREE.Clock` de React Three Fiber.
- Con caché desactivada y sin throttling, navegador automatizado informó
  338766 bytes para documento y JS/CSS, incluyendo sobrecarga de transferencia.
  Navegación 4455.30 ms; **no equivale a tiempo utilizable**.
- La espera automatizada de disponibilidad agotó 10 s. Una inspección posterior
  y captura mostraron el juego disponible, pero no se obtuvo una medición válida
  de tiempo utilizable. No se declara cumplida la meta ≤10 s ni se repite el
  intento como bucle. Comprobación en Chrome 157 del PC de referencia pendiente.

Publicación completada y persistente. Etapa 5 permanece abierta solo hasta
acreditar carga utilizable; defensa, estrés 80/12 y móvil siguen diferidos
explícitamente, sin certificar sus metas ni afirmar evaluación legal.

### Cierre de etapa 5 — 2026-11-27

D-41: el usuario pidió saltar la comprobación final de carga utilizable y
continuar. Se cierra la etapa por aceptación del corte publicado, con medición
de carga pendiente explícito; no se acredita la meta ≤10 s.

Ataque en producción cumple sus metas en la muestra aportada. Rendimiento de
defensa, estrés 80/12 y móvil siguen diferidos, sin aprobar esas mediciones.
Avisos/procedencia y publicación documentados no equivalen a evaluación legal.

Actualización solo documental: no se repiten tests, build, Playwright ni
despliegue por este cierre. Etapa 6 es una propuesta de profundidad jugable
en PC; falta aprobar alcance y reglas antes de implementarla.

## Etapa 6 — piloto de Fútbol, 2026-11-27

D-42/D-43 aprueban Apoyo y Control de grupos con valores provisionales,
solo en Fútbol y con sustituciones contra IA; no amplían campaña ni plataformas.

### Implementación

- `game.ts`: disponibilidad validada por evento y zona, apoyo radial no
  acumulable y control de hasta tres objetivos. Control y detenciones se resuelven
  antes de calcular beneficiarios sobre posiciones previas al movimiento.
  Reutilizar el mismo paso fijo; no introducir relojes ligados al render.
- Defensa desplegada guarda `{id, kind}` para conservar elección y retirar por
  coste real. Targets defensivos son listas por puesto; cooldowns y prioridades
  existentes conservados. Sin migración: las partidas no se persisten.
- Fútbol: primer básico sustituido en oleadas defensivas 2/3, cantidad/rutas
  conservadas; S4 de defensa fija sustituido por Control de grupos.
- `PlayableGame.tsx`: compras y selector de defensa, costes/retirada, próxima
  composición, ayuda y aviso del piloto. Helpers de disponibilidad compartidos
  con simulación, sin ofrecer compras que las reglas rechazan.
- `GameScene.tsx`: aura y silueta de apoyo instanciadas, señales de control de
  varios objetivos y modelo de puesto propio. Capacidad existente de 10 unidades
  suficiente; hasta 12 señales defensivas (4 puestos × 3 objetivos).
- Contadores de victorias y clave de almacenamiento conservados; sin nuevas
  dependencias, servicios, recursos externos ni despliegue automático.

### Validación del bloque

- Type-check/build para `/mc-centro/` y 41 tests correctos.
- Se conservan las 34 pruebas previas; siete nuevas cubren compras/ocupación/
  devolución, disponibilidad, radio y no acumulación, exclusión de apoyos,
  pérdida del efecto al detener la fuente y combinación con vallados,
  prioridad/límite/intervalo de control, igualdad a 30/60/144 FPS y sustituciones
  contra IA con preservación de otros eventos.
- HTTP del preview correcto. El intento acotado de comprobar selector/compras
  en PC agotó 5 s en el selector inicial; no se forzaron clics ni se reiteró el
  flujo. No se afirma que compras, retirada o presentación del piloto hayan
  pasado en navegador. Revisión manual jugable/visual pendiente.
- No se ejecutaron partidas largas, nuevos benchmarks ni pruebas móviles.
  Las mediciones históricas de etapa 5 no certifican el contenido nuevo.
- Continúa el aviso de bundle >500 kB: aproximadamente 1.229 MB JS minificado /
  335.4 kB gzip. No se repite build ni suite por la documentación del bloque.

Etapa 6 sigue abierta. La implementación está local; la publicación de etapa 5
permanece sin actualizar hasta revisión y despliegue posterior.

### Aceptación manual del piloto — 2026-11-27

D-44: el usuario confirmó «apoyo, control de grupos y eventos ok».
Primer bloque aceptado por revisión manual, sin inferir pruebas individuales
de todos los flujos, benchmarks nuevos ni balance definitivo.

Sin cambios de código ni nuevas ejecuciones por este registro; se mantienen
el build y las 41 pruebas correctas. El timeout de automatización sigue como
antecedente, no se convierte en un resultado aprobado de Playwright.
La versión publicada permanece en etapa 5. Publicar el piloto o ampliar
contenido requiere decisión posterior; etapa 6 no se cierra automáticamente.

### Publicación informada y maqueta del entorno — 2026-11-27

D-45: el usuario informó que publicó el piloto y pidió no ejecutar acciones;
no se volvió a consultar Pages ni GitHub para certificar el despliegue.
D-46: aprobó comenzar por una maqueta del escenario usando su captura oblicua.

- `prototype.ts`: dimensiones del terreno y huellas/alturas de los edificios
  compartidas con render y comprobación espacial; recorridos y zonas reflejados.
- `game.ts`: misma reflexión para puestos y vallados; A se rotula Corrientes
  este. La transformación conserva distancias, orden de segmentos, cobertura
  y tiempos; no se cambian estadísticas, economía ni ritmos de eventos.
- `Scene.tsx`: plaza longitudinal, calzadas separadas, cruces, prismas con esquinas
  recortadas y McCentro en planta baja. Pisos superiores del primer plano se
  transparentan según dirección de cámara, sin estado React por fotograma.
  Material compartido por edificio y liberado al desmontar.
- Cámara ortográfica con encuadre mayor y centro elevado; perspectiva conservada
  en laboratorio. Sus vallados cosméticos se sitúan fuera de los edificios.
- Sin dependencias nuevas ni recursos externos distribuidos. Captura usada solo
  como referencia; escala y arquitectura aproximadas, no reconstrucción medida.

Validación del bloque:

- Build/type-check con `/mc-centro/` correcto.
- 33 tests correctos de simulación, eventos e interpolación; nueva prueba
  comprueba que las tres rutas llegan a la vereda del local y sus muestras no
  atraviesan las huellas de edificios. Se conservan las pruebas de combate,
  apoyo y control de grupos con sus resultados anteriores.
- El servidor temporal de preview no fue autorizado. No se probó la maqueta
  en navegador ni se intentó eludir la denegación; revisión visual pendiente.
- Sin benchmark nuevo ni certificación móvil. El aviso de bundle >500 kB
  persiste: JS 1.229 MB minificado / 335.61 kB gzip aproximadamente.

La maqueta queda local, sin despliegue. Aprobar primero ubicación, proporciones,
encuadre y visibilidad al girar antes de incorporar fachadas y materiales.

### Actualización con referencia cenital — 2026-11-27

D-47: el usuario solicita armar la escena con su nueva captura de Google Maps.

- `prototype.ts`: superficies poligonales de calzadas, veredas y jardines,
  plaza de extremos en punta y huellas irregulares a ambos lados de las diagonales.
  Terreno de 62 × 42 unidades tácticas; no representa dimensiones verificadas.
- `Scene.tsx`: superficies propias por tipo, senderos y marcas viales por
  segmentos, explanadas circulares y canteros. Reutiliza la construcción de
  contornos para suelo y edificios. Fachada del local ajustada a la nueva huella
  y encuadre horizontal ampliado en ambas cámaras.
- Rutas, puestos, vallados y reglas de simulación sin cambios respecto de la
  primera maqueta. Vallados cosméticos del laboratorio fuera de los edificios.
- Prueba espacial existente ampliada para verificar que las muestras de las
  rutas pisan calzadas/veredas y no jardines, además de evitar edificios y
  terminar frente al local.
- Captura solo como referencia: no se importan imágenes, teselas, texturas
  ni modelos de Google Maps; sin nuevas dependencias ni servicios.

Validación pendiente: el usuario rechazó la ejecución de pruebas; el build
del mismo lote no se ejecutó. No se reintentó por otra herramienta.
Los 33 tests y el build anteriores corresponden a la primera maqueta, no
certifican esta actualización. Revisión visual en navegador también pendiente;
se conserva la denegación del servidor temporal. No se publicó esta versión.

### Exportación local GLB — 2026-11-27

D-48 aprueba un botón en el laboratorio para exportar solo el escenario estático.

- `Scene.tsx`: grupo referenciado que contiene solo `City`, sin hermanos de
  carga cosmética, rutas ni colocación. Nombres para edificios, superficies,
  monumento y rótulos; sin cambios visuales ni de simulación por esta herramienta.
- `sceneExport.ts`: copia del grupo y materiales independientes, con pisos
  superiores opacos. Sustituye sprites por mallas planas de doble cara con
  textura propia y transformación conservada; dejan de ser billboards.
- GLTFExporter cargado mediante importación diferida, salida binaria GLB.
  Libera materiales temporales y geometrías de rótulos también ante fallo;
  no dispone geometrías ni texturas de la escena activa.
- `Laboratory.tsx`: descarga `obelisco-mccentro.glb` como `model/gltf-binary`,
  indicador de actividad, errores visibles y `console.error`. URL temporal
  revocada; bloqueo mutuo con benchmark. No hay backend, subida ni publicación.
- Pruebas enfocadas añadidas: cabecera/chunk GLB, conversión de rótulos,
  exclusión de hermanos, opacidad sin mutación ni liberación de recursos vivos
  y propagación de fallo sin resultado vacío.

La ejecución de esas pruebas y del chequeo de tipos no fue autorizada.
No se reintentó; no se afirma validación del binario ni del build.
Descarga real, texturas embebidas e importación en Blender pendientes de revisión.

### Modelo de seguridad GLB — 2026-11-27

El usuario pide sustituir `GuardModel` por el modelo de `public` y confirma que
es propio. El archivo existente es `police.glb` (1,333,700 bytes), con rig,
convertido mediante FBX2glTF. No se reintroducen modificaciones deshechas
en el escenario; cambios limitados al modelo y su carga.

- `GameScene.tsx`: GLTFLoader con `import.meta.env.BASE_URL`, compatible con Pages.
  Carga en ambos modos antes de habilitar preparación; caché compartida.
- `guardModel.ts`: SkeletonUtils.clone para independizar esqueletos y conservar
  geometrías/materiales compartidos. Centrado horizontal, pies en Y=0 y altura
  de 1.46 unidades; dimensiones inválidas generan un error explícito.
- `Scene.tsx`: `GuardModel` renderiza la copia GLB, sin figuras procedurales.
  Libera esqueletos de cada instancia al desmontar, sin disponer recursos
  compartidos. Inicialmente se conservó la pose del archivo sin activar
  animaciones; ver la actualización siguiente.
- `PlayableGame.tsx`: estado de carga visible en el pie del mapa; fallos de
  carga o dimensiones llegan a SceneBoundary con alerta y registro existente.
- Puestos, alcance, reglas y señales adicionales de Control de grupos intactos.
  GLB del laboratorio sigue exportando solo City, sin defensores.

Pruebas enfocadas añadidas para el archivo real, altura/apoyo/centrado sin
mutar el original, esqueletos independientes y rechazo de modelo vacío.
Su ejecución y el chequeo de tipos no fueron autorizados; no se reintentó.
Render, orientación y carga real en navegador pendientes de revisión.
Sin nueva certificación de rendimiento ni despliegue.

### Animaciones de seguridad — 2026-11-27

El usuario solicita `CharacterArmature|Idle` en espera y
`CharacterArmature|Idle_Shoot` al disparar.

- Mixer independiente por instancia, con los clips compartidos del GLB.
  Clips ausentes o de duración inválida generan un error explícito.
- Disparo único por pulso defensivo: se recupera el tick a partir del cooldown
  y los IDs controlados, incluso si el objetivo ya desapareció en ese tick.
  Control de grupos también reproduce un solo clip por pulso.
- Pose de combate muestreada por tiempo de simulación, no por cantidad de
  renders. Espera en preparación avanza por segundos del render; se evita
  saltar tras interrupciones prolongadas.
- Al terminar el disparo vuelve a Idle. Nueva preparación, evento, oleada o
  reinicio limpian la señal anterior. Pausa, pantalla inactiva y las suspensiones
  existentes deshabilitan el avance; no se añaden relojes de daño.
- Se detienen las acciones y liberan bindings del mixer al desmontar,
  manteniendo la liberación de esqueletos y los recursos compartidos.

Tres pruebas enfocadas añadidas en el archivo existente: transiciones, pausa,
reinicio y nuevos disparos; misma pose a 30/60/144 FPS; clips faltantes.
Su ejecución y el chequeo de tipos no fueron autorizados, sin reintentos.
Revisión visual y validación técnica pendientes. Reglas, mapa y balance intactos.

### Orientación del guardia y tipos de Node — 2026-11-27

- Cada instancia conserva su orientación inicial y gira en Y hacia la posición
  de ruta del primer objetivo vivo de su pulso. En Control de grupos respeta
  el orden de IDs, no el orden del arreglo de unidades.
- Sin objetivo presente, cooldown activo o combate en marcha, recupera la
  orientación inicial. Pausar mantiene el giro actual; no modifica objetivos,
  alcance ni simulación.
- Dos pruebas de orientación añadidas: seguimiento, pausa, objetivo desaparecido,
  fin de oleada y prioridad de Control de grupos. La suite de animaciones se
  registró a nivel de archivo, no dentro del `finally` de una prueba asíncrona.
  Ejecución de esas pruebas no autorizada; revisión visual pendiente.

El usuario informa que TypeScript no encuentra `node:fs` en la prueba.
Es un módulo integrado en Node, pero faltaba su tipado: instalado `@types/node`
22 como dependencia de desarrollo y añadido `node` a `compilerOptions.types`.
Manifiesto y lockfile actualizados por npm; no se añade un módulo Node al bundle
del navegador. Diagnósticos de la prueba y configuración sin errores;
`npx tsc --noEmit` correcto. No se reejecutan pruebas previamente denegadas.
