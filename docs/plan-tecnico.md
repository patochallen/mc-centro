# Plan técnico

No hay stack aprobado ni dependencias instaladas.

## Candidato recomendado

Para navegador en PC y celular: TypeScript + Vite, React para interfaz y
Three.js mediante React Three Fiber para la escena 3D.

Motivos: integración web, HUD adaptable y posibilidad de compartir una
simulación entre cámaras. Es una recomendación, no una decisión tomada.
Godot con exportación web es una alternativa si se prioriza su editor;
la elección debe considerar pruebas en los navegadores móviles objetivo.

No fijar versiones hasta autorizar el prototipo. Elegir versiones compatibles
y documentar entonces los comandos reales de desarrollo y validación.

## Separación de responsabilidades propuesta

- **Simulación:** entidades, movimiento, oleadas, recursos, integridad y resultado.
- **Contenido:** parámetros de unidades, escenarios y eventos.
- **Escena:** modelos, animaciones, efectos y cámaras.
- **Interfaz:** selección, presupuesto, colocación, pausa y resultados.
- **Entrada:** traducir mouse y gestos a las mismas acciones del juego.

No crear una jerarquía de servicios o un ECS antes de necesitarlo.
Actualizar la simulación con paso temporal fijo y renderizar independientemente.
Si se usa aleatoriedad, inyectar una semilla para pruebas reproducibles.

## Multijugador: decisión previa al código de producción

Opciones abiertas:

1. Modos locales contra IA, sin multijugador.
2. Modos locales primero y multijugador futuro explícitamente fuera del MVP.
3. Multijugador en el MVP, con alcance y presupuesto propios.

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

Validar estas metas en la etapa 0, indicando modelos de dispositivo y navegador:

- PC de referencia: mediana de al menos 60 FPS.
- Celular de referencia: mediana de al menos 30 FPS.
- Medición de 60 segundos después del calentamiento, con 80 unidades visibles
  y 12 defensas activas; registrar también el percentil 95 del tiempo de frame.
- Tiempo de frame p95: como meta inicial, no más de 25 ms en PC y 50 ms en celular.
- Carga inicial utilizable en hasta 10 segundos con caché vacía y perfil de red
  acordado; medir y registrar el tamaño transferido.

Estos números son objetivos propuestos, no resultados obtenidos. El escenario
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

No hay validación de ejecución disponible en esta etapa documental.
