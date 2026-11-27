# Desarrollo por etapas

Cada etapa requiere revisar el resultado con el usuario antes de ampliar alcance.
Las etapas indican dependencias y entregables, no fechas prometidas.

## Etapa 0 — Cerrar decisiones de arranque

**Estado:** cerrada el 2026-11-26 con autorización del prototipo. Dispositivos
físicos y perfil de red pendientes; no bloquean el prototipo, sí la acreditación
de rendimiento y carga. Ver D-08 a D-14 en el registro.

**Entregable:** actualización del registro de decisiones.

Resolver:

- Primer bando jugable y relación futura entre ambos.
- Multijugador en MVP, futuro o descartado.
- Stack autorizado para el prototipo.
- Orientación móvil y dispositivos/navegadores de referencia.
- Bucle base: oleadas, preparación, pausa y tipo de control.
- Alcance mínimo y metas de rendimiento aceptadas.

**Aceptación:** decisiones explícitas, pendientes restantes identificados y
alcance del prototipo aprobado. La cámara puede seguir abierta hasta la etapa 1.

## Etapa 1 — Prototipo espacial y comparación de cámaras

**Estado:** implementada; cámara ortográfica elegida para el corte jugable.
Selección 3D, rechazo de arrastres, colocación, cancelación y retiro comprobados
en escritorio. Los clics automatizados de los botones de cámara fallaron por
intercepción del canvas; no se consideran verificados. Pruebas táctiles y
rendimiento en hardware de referencia pendientes.
El usuario autorizó avanzar con esas limitaciones documentadas; no se consideran
aprobadas las validaciones pendientes.

**Depende de:** etapa 0.

**Entregable:** escena web en graybox, sin arte final.

- Obelisco, local y rutas representados con geometría simple.
- Alternancia ortográfica/perspectiva en la misma escena.
- Selección y colocación de prueba con mouse y touch.
- Zoom, desplazamiento y experimento de rotación.
- Carga sintética de unidades para medir rendimiento.
- HUD básico adaptable a PC y celular.

**Aceptación:** completar selección, colocación y cancelación en ambas plataformas;
sin interferencias entre gestos de cámara y acciones. Registrar comparación
de cámaras y rendimiento según el protocolo aprobado.
Elegir cámara y confirmar o corregir el stack con esa evidencia.

## Etapa 2 — Corte vertical de un bando

**Estado:** implementada para ataque, con balance provisional. Type-check, build
y 15 tests correctos. Verificados en escritorio: preparación, presupuesto,
pausa sin compras, conservación de la pausa entre modos, victoria, derrota,
presupuesto entre oleadas y reinicio. Pruebas táctiles y hardware físico pendientes.
La etapa sigue pendiente de revisión del usuario y validación móvil.

**Depende de:** etapa 1 y decisión del primer bando.

**Entregable:** una partida completa reiniciable contra un oponente prefijado.

- Un mapa, un tema ambiental y conjunto mínimo de unidades.
- Preparación, presupuesto, oleadas y objetivo con integridad.
- Una regla de defensa/obstáculo legible.
- Victoria, derrota y reinicio sin recargar la página.
- Pruebas de las reglas implementadas.

**Aceptación:** una sesión completa en PC y celular; recursos no negativos,
rutas válidas, unidades sin bloqueos permanentes y resultado consistente.
Verificar otra vez el rendimiento con lógica real, no solo entidades de prueba.

## Etapa 3 — Segundo bando y forma final de los modos

**Depende de:** etapa 2.

**Entregable:** ataque y defensa jugables según la modalidad aprobada.

- Reutilizar reglas de unidades, rutas y resultado.
- Incorporar las decisiones específicas del segundo bando.
- Si son modos locales, integrar un oponente guionado o IA de alcance acotado.
- Si se aprobó online, ejecutar primero un hito de red: dos clientes, autoridad,
  sincronización y comportamiento ante desconexión; luego integrar la partida.

**Aceptación:** bucle completo para ambos roles y explicación clara de sus
objetivos. Para online, no avanzar sin validar sincronización y desconexiones.
No tratar el multijugador como un agregado menor dentro de esta etapa.

## Etapa 4 — Variedad, balance y progresión

**Depende de:** etapa 3.

**Entregable:** conjunto pequeño de eventos con diferencias comprobables.

- Variantes futbolística, política y musical si se aprueban sus referencias.
- Unidades o dispositivos nuevos solo si aportan decisiones diferentes.
- Ajustes de economía, dificultad y duración mediante partidas de prueba.
- Progresión y persistencia únicamente si se aprobaron.

**Aceptación:** cada evento modifica al menos una decisión jugable, no solo
colores; ninguna composición domina todas las pruebas representativas.
Registrar resultados y ajustes, sin afirmar balance definitivo.

## Etapa 5 — Arte, audio y preparación de publicación

**Depende de:** etapa 4; revisión de derechos antes de integrar recursos finales.

**Entregable:** versión candidata a publicar.

- Arte y audio autorizados, manteniendo legibilidad.
- Tutorial breve, configuración de sonido y calidad.
- Validación de navegadores, accesibilidad básica y rendimiento final.
- Revisión del uso de marcas y referencias; créditos y avisos correspondientes.
- Hosting y forma de distribución aprobados.

**Aceptación:** flujo desde carga hasta resultado en la matriz acordada;
sin errores bloqueantes, derechos de recursos documentados y metas verificadas.

## Regla de alcance

Un problema de rendimiento o de claridad se resuelve antes de ampliar contenido.
Cambios de plataforma, modo o multijugador obligan a revisar las dependencias
y criterios afectados. No asignar estimaciones de calendario hasta cerrar
etapa 0 y medir la complejidad del primer prototipo.
