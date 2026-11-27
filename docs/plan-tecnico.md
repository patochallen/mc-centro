# Plan técnico

Stack autorizado e instalado para el prototipo el 2026-11-26.

## Stack del prototipo

Para navegador en PC y celular: TypeScript + Vite, React para interfaz y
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

## PC y celular desde el inicio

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
- `AttackGame.tsx`: preparación y seguimiento responsive, pausa, resultado y reinicio.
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
