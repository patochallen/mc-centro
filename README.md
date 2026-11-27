# Obelisco: proyecto de juego 3D

Nombre de trabajo, todavía no definitivo.

Juego de estrategia en tiempo real ambientado en Av. 9 de Julio y
Corrientes, alrededor del Obelisco de Buenos Aires. Una sátira caricaturesca
de las celebraciones y manifestaciones que rodean al local de McDonald's.

## Estado

Etapa 0 cerrada con dispositivos físicos de referencia todavía pendientes.
Etapa 1 implementada: prototipo espacial para comparar cámaras y controles.
No es todavía una partida de ataque o defensa.

Está confirmado:

- Juego 3D para navegador en PC y celular desde el inicio.
- Ataque y defensa como bandos contemplados en el diseño.
- Ataque primero contra defensa prefijada; luego defensa contra oleadas.
- Dos modos contra IA; multijugador futuro fuera del MVP.
- TypeScript + Vite + React + React Three Fiber para el prototipo.
- Unidades automáticas, preparación por oleadas, pausa para observar y compras
  solo durante la preparación. Vallados que ralentizan sin cambiar rutas.
- Celular horizontal, con aviso para girar en vertical.
- Comparación de cámara ortográfica/isométrica y perspectiva antes de elegir.
- Sátira sin gore, con McDonald's y referencias reales.
- Desarrollo incremental, con validación antes de ampliar el alcance.

## Documentación

- [Visión y alcance](docs/vision.md): premisa, tono y límites.
- [Diseño del juego](docs/diseno-juego.md): propuesta de reglas y sistemas.
- [Plan técnico](docs/plan-tecnico.md): arquitectura candidata y pruebas.
- [Etapas](docs/etapas.md): entregables y criterios de aceptación.
- [Decisiones](docs/decisiones.md): acuerdos, propuestas y preguntas abiertas.
- [Guía de trabajo](AGENTS.md): reglas transversales para implementar.

Las propuestas no equivalen a decisiones aprobadas. Ante una contradicción,
consultar el registro de decisiones y confirmar con el usuario.

## Próximo paso

Probar ambas cámaras y elegir una antes de la etapa 2. Identificar celulares y PC
de referencia para medir rendimiento real. No comenzar ambos bandos en paralelo.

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

El mapa es esquemático; la esquina exacta todavía debe validarse. Los vallados
no tienen efecto sobre las unidades en esta etapa. Todos los recursos visuales
son geometría y materiales generados en el proyecto, sin logos ni audio externo.
