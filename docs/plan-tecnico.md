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
- Orientación inicial por decidir; probar horizontal y el aviso correspondiente
  si finalmente se requiere esa orientación.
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

### Validación realizada el 2026-11-26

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
