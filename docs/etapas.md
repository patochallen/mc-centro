# Desarrollo por etapas

Cada etapa requiere revisar el resultado con el usuario antes de ampliar alcance.
Las etapas indican dependencias y entregables, no fechas prometidas.

## Alcance vigente — 2026-11-26

D-17 prioriza navegador en PC. Implementación, pruebas táctiles y acreditación
de rendimiento móvil pasan a una fase posterior aún sin fecha. Las referencias
a celular en los entregables originales quedan diferidas, no aprobadas.
No se retiran controles existentes. PC, revisión jugable y rendimiento de
escritorio mantienen sus criterios de aceptación.

Validación por bloques según D-18: tests de reglas afectadas; revisión visual
puntual; Playwright solo para flujos nuevos/corregidos; build y suite completa
al cierre de etapa. No repetir benchmarks por cambios sin coste gráfico.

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
en escritorio. Los controles de cámara se verificaron posteriormente con
Playwright MCP: zoom y giro efectivos, sin clics forzados, en ambas proyecciones.
Benchmarks de ambas cámaras aportados por el usuario: metas numéricas de PC
cumplidas en esa configuración. Modelo de equipo pendiente; pruebas táctiles diferidas.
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

**Estado:** cerrada por aceptación del usuario el 2026-11-26 (D-20), con
rendimiento de partida pendiente explícito. Type-check, build
y 15 tests correctos. Verificados en escritorio: preparación, presupuesto,
pausa sin compras, conservación de la pausa entre modos, victoria, derrota,
presupuesto entre oleadas y reinicio. Jugabilidad y balance general aceptados
por el usuario el 2026-11-26. Benchmarks del laboratorio satisfactorios.
La medición de rendimiento con lógica real en PC identificado queda como pendiente
técnico aceptado para este cierre, no como prueba realizada; móvil diferido.
No se necesitan ajustes ni repetir tests por esta aprobación.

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

**Estado:** cerrada por aceptación del usuario el 2026-11-26 (D-25), tras jugar
una partida completa de defensa y aprobar el corte. D-21 a D-24 aprobadas.
Type-check/build y 20 tests correctos, incluidas partidas ganadas/perdidas de
defensa y regresión de ataque. Despliegue revisado visualmente en escritorio.
La automatización del flujo completo se interrumpió por demoras del navegador
y pausas automáticas; no se afirma completada. La revisión manual del usuario
permite cerrar el corte sin repetirla. Rendimiento con lógica real en PC
identificado queda como pendiente técnico explícito aceptado, no como medición
realizada. Móvil sigue diferido.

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

**Estado:** cerrada por aceptación del usuario el 2026-11-27 (D-30):
tres eventos genéricos
para ambos modos, corte clásico preservado y victorias locales. Type-check/build
y 28 tests correctos; selector y confirmación de partida nueva verificados
en escritorio. El usuario informó una partida completa que se ve y guarda bien
(D-29). Después aceptó el balance entre eventos y confirmó que las victorias
se conservan tras recargar. Rendimiento en PC identificado sigue como pendiente
técnico explícito aceptado; móvil diferido. No se afirma balance definitivo.

**Depende de:** etapa 3.

**Entregable:** conjunto pequeño de eventos con diferencias comprobables.

- Variantes futbolística, política y musical si se aprueban sus referencias.
- Unidades o dispositivos nuevos solo si aportan decisiones diferentes.
- Ajustes de economía, dificultad y duración mediante partidas de prueba.
- Progresión y persistencia únicamente si se aprobaron.

Alcance aprobado del bloque: todos los eventos disponibles, sin desbloqueos ni
nuevas unidades. Persistir solo contadores de victorias por evento/modo; no
guardar partidas ni datos personales. Arte y audio final siguen en etapa 5.

**Aceptación:** cada evento modifica al menos una decisión jugable, no solo
colores; ninguna composición domina todas las pruebas representativas.
Registrar resultados y ajustes, sin afirmar balance definitivo.

## Etapa 5 — Arte, audio y preparación de publicación

**Estado:** cerrada por aceptación del usuario (D-41), con carga utilizable
pendiente explícito. Primer bloque aprobado por D-31 a D-33 e implementado:
arte low-poly propio en escenario/unidades, ayuda breve para ambos modos y efectos
sintetizados con volumen/silencio, sin música. Reglas y mapa lógico sin cambios.
GitHub Pages publicado en `https://patochallen.github.io/mc-centro/`;
workflow manual correcto y escena comprobada. Local ficticio McCentro,
paleta conservada y avisos visibles.

Type-check/build para `/mc-centro/` y 34 tests correctos. El usuario aceptó la revisión visual
y auditiva el 2026-11-27 (D-34). No acredita pruebas individuales de ayuda,
accesibilidad, navegadores ni rendimiento.
Medición de combate real incorporada; usuario optó por medir antes de cerrar.
Primeros resultados aportados el 2026-11-27 corresponden a desarrollo.
Nueva muestra de ataque en producción cumple: mediana 120.48 FPS, p95 9.40 ms,
5 s de calentamiento y 60 s medidos. Defensa en producción diferida por pedido
del usuario (D-39), sin aprobar sus metas; no condiciona esta publicación.
Estrés 80/12 diferido explícitamente (D-37), sin modificar reglas del corte.
El usuario pidió saltar la medición de carga utilizable y continuar.
El cierre no certifica la meta ≤10 s; ese pendiente se conserva.
No se declara evaluación legal
ni ausencia de conflicto de marca por usar un nombre ficticio parecido.
Ver [guía de publicación](publicacion.md).

**Depende de:** etapa 4; revisión de derechos antes de integrar recursos finales.

**Entregable:** versión candidata a publicar.

- Arte y audio autorizados, manteniendo legibilidad.
- Tutorial breve, configuración de sonido y calidad.
- Validación de navegadores, accesibilidad básica y rendimiento final.
- Revisión del uso de marcas y referencias; créditos y avisos correspondientes.
- Hosting y forma de distribución aprobados.

**Aceptación:** flujo desde carga hasta resultado en la matriz acordada;
sin errores bloqueantes, derechos de recursos documentados y metas verificadas.
El cierre por D-41 acepta el corte publicado con las mediciones diferidas
identificadas; no equivale a acreditar íntegramente este criterio técnico.

## Etapa 6 — Profundidad jugable en PC

**Estado:** en curso. Piloto aprobado por D-42/D-43 e implementado solo en Fútbol:
Apoyo y Control de grupos, compras durante preparación y sustituciones contra IA.
Type-check/build y 41 tests correctos. Primer bloque aceptado por revisión manual
del usuario: Apoyo, Control de grupos y eventos correctos (D-44).
La prueba automatizada del selector agotó el tiempo; no se afirma que pasó
ni se repite por la aceptación manual.
El usuario informó que publicó el piloto (D-45); sin nueva verificación
automatizada del despliegue.

**Depende de:** etapa 5.

Primer bloque: reglas y valores provisionales del
[diseño](diseno-juego.md#piloto-de-fútbol--etapa-6), disponibles solo en Fútbol.
El apoyo no se acumula ni acelera otros apoyos; control de grupos ocupa un
puesto S en lugar de seguridad, con retirada por su coste real.
IA: sustituir el primer básico en oleadas 2 y 3 y cambiar S4 en defensa fija
de ataque. Misma cantidad de atacantes y mismas rutas.

**Aceptación del bloque:** compras/retiros e información correctas en ambos modos,
apoyo/área legibles, ausencia de regresiones en los otros eventos y revisión
jugable del balance provisional. No cerrar ni extender el piloto por pasar tests.

Clásico, Manifestación y Recital conservan sus reglas. Ampliar a otros eventos
y, después, campaña corta requieren nueva aprobación.
La aceptación del piloto no autoriza esa ampliación ni cierra automáticamente
la etapa completa. El siguiente bloque aprobado es la maqueta del escenario.
No asumir desbloqueos, mejoras permanentes ni cambios de persistencia.
PC sigue como foco; móvil y multijugador no se habilitan automáticamente.

### Segundo bloque — maqueta del entorno

D-46 autoriza empezar a aproximar el escenario a la captura del usuario.
Implementados plaza alargada, calzadas y cruces, volúmenes altos con esquinas
recortadas y local en planta baja. Cámara recentrada para la nueva altura;
pisos superiores del primer plano transparentes según orientación.

Rutas, puestos y vallados reflejados juntos: mismas distancias, cobertura,
costes y simulación. La entrada A cambia su descripción a Corrientes este.
Laboratorio conserva ambas proyecciones y sus controles.

Primera maqueta: build/type-check y 33 pruebas afectadas correctos.
Servidor temporal de revisión no autorizado: presentación en navegador pendiente.

D-47 actualiza la planta con la segunda referencia cenital: plaza con extremos
en punta, explanadas circulares, canteros y senderos, calzadas curvas, diagonales
y manzanas irregulares. Terreno más ancho y encuadre adaptado; edificio objetivo
en planta baja, con fachada ajustada a su nueva huella.
Las coordenadas jugables y reglas de la primera maqueta se conservan.
Las pruebas de esta actualización fueron rechazadas y el build no se ejecutó;
no se considera validada por los resultados de la primera versión.
Sin reintentos por otra vía.
La maqueta no se publicó. No se certifica rendimiento con los benchmarks previos.

**Aceptación:** revisar ubicación y proporciones frente a la referencia,
visibilidad del objetivo, unidades y puestos al girar, y controles en ambos
modos y cámaras del laboratorio. Solo después avanzar a fachadas y materiales.
No implica escala real ni importación de modelos/texturas de terceros.

### Herramienta del laboratorio — exportación GLB

D-48: botón para descargar el escenario estático y editarlo en Blender.
Copia con edificios opacos y rótulos convertidos en planos fijos; materiales
y texturas propios. Sin unidades, rutas marcadas, vallados de prueba, cámaras,
luces, reglas ni interfaz. No modifica la escena activa.

Implementado con GLTFExporter de Three.js, carga diferida y errores explícitos.
No se permite exportar durante benchmark ni medir durante exportación.
Validación pendiente: pruebas y chequeo de tipos no autorizados; descarga real,
texturas e importación en Blender todavía sin comprobar. No se publicó.

## Regla de alcance

Un problema de rendimiento o de claridad se resuelve antes de ampliar contenido.
Cambios de plataforma, modo o multijugador obligan a revisar las dependencias
y criterios afectados. No asignar estimaciones de calendario hasta cerrar
etapa 0 y medir la complejidad del primer prototipo.
