# Guía transversal del proyecto

## Fuente de contexto

Leer [README](README.md), [decisiones](docs/decisiones.md) y la etapa vigente
en [etapas](docs/etapas.md) antes de implementar.
Consultar el [diseño](docs/diseno-juego.md) y el
[plan técnico](docs/plan-tecnico.md) cuando corresponda.

## Reglas

- No convertir propuestas o preguntas abiertas en requisitos aprobados.
- No elegir silenciosamente el primer bando, el motor ni el multijugador.
- Priorizar navegador en PC; implementación y validación móvil quedan diferidas.
  Conservar los controles táctiles existentes sin ampliar su alcance.
- Mantener el mundo en 3D. El primer corte jugable usa cámara ortográfica con
  ángulo isométrico; el laboratorio conserva ambas proyecciones.
- Separar reglas de simulación de renderizado e interfaz.
- Evitar depender de fotogramas por segundo para movimiento, tiempos o daño.
- Mantener sátira caricaturesca sin gore. No presentar como hechos las conductas
  ficticias atribuidas a personas, clubes o agrupaciones reales.
- Representar armas y efectos como mecánicas abstractas; no incluir instrucciones
  reales de fabricación o uso.
- No incorporar logos, música, fotos o modelos de terceros sin revisar su
  procedencia y condiciones de uso.
- No añadir cuentas, servicios pagos, backend o telemetría sin aprobación.
- Implementar por etapas y actualizar documentación directamente afectada.
- Validar por bloque: tests de reglas afectadas y revisión visual puntual en PC.
  Build y suite completa al cerrar etapa; Playwright solo para flujos afectados.
  Informar pendientes y errores; no encadenar reintentos tras permisos rechazados.
- Mantener este archivo breve; los detalles pertenecen a la documentación.
