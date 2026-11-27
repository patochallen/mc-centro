# Diseño del juego

Salvo las decisiones identificadas en el [registro](decisiones.md), las reglas
de este documento son propuestas para discutir y probar.

## Bandos

### Ataque: tower offense

- Preparar una oleada con presupuesto limitado.
- Elegir composición y entradas habilitadas.
- Enviar unidades; estas avanzan y actúan automáticamente.
- Usar habilidades abstractas y observar cómo responde la defensa.

### Defensa: tower defense

- Colocar seguridad, vallados y dispositivos en ubicaciones válidas.
- Administrar presupuesto, cobertura y mejoras.
- Resistir oleadas y proteger la integridad del local.

Confirmado para el primer corte: unidades automáticas, sin control individual;
pausa para observar y sin compras durante la oleada. Habilidades activas
quedan pendientes.

## Bucle base aprobado

1. Presentar evento, mapa, objetivo y dificultad.
2. Preparación: distribuir recursos y ver entradas conocidas.
3. Ejecución: avanzar la simulación y resolver interacciones.
4. Balance de oleada: mostrar pérdidas abstractas, recursos y estado del local.
5. Nueva preparación o resultado final.

El primer corte será de ataque con defensa prefijada. Después se implementará
un modo de defensa contra oleadas. Esto permite probar
el bucle sin construir primero una IA estratégica completa.

## Victoria, derrota y economía

Base aprobada:

- El local tiene una barra de integridad; llegar a cero representa una derrota
  caricaturesca de la defensa, sin afectar personas dentro del edificio.
- Ataque gana al agotar la integridad dentro de un número limitado de oleadas.
- Defensa gana al sobrevivir esas oleadas.
- Cada bando tiene presupuesto acotado por preparación.
- No hay recursos infinitos ni reposición ilimitada durante una oleada.

Faltan aprobar: cantidad de oleadas, duración, recursos por fase, devolución
por retirar defensas, reparación, dificultad y condiciones de empate.
No asignar valores definitivos antes de probar el bucle.
El corte de etapa 2 utiliza parámetros provisionales para permitir esas pruebas.

## Unidades y dispositivos candidatos

| Elemento | Función jugable propuesta | Contrajuego |
| --- | --- | --- |
| Atacante básico | Avance cercano, barato | Cobertura sostenida |
| Atacante resistente | Lento, aguanta más | Concentrar cobertura |
| Lanzador de proyectiles | Presión a distancia con piedras caricaturescas | Alcance o intercepción |
| Unidad de efecto de área | Molotov estilizada como efecto temporal abstracto | Separación y mitigación |
| Seguridad privada | Defensa básica de alcance corto | Presión desde otra ruta |
| Policía | Control temporal del avance | Composición y tiempos |
| Vallado | Canalizar o ralentizar | Ruta alternativa |
| Dispositivo de control | Zona de ralentización con enfriamiento | Evitar o saturar su ventana |

Palos, caras cubiertas, piedras y molotov forman parte de las ideas del usuario;
su inclusión exacta, presentación y balance siguen pendientes.
Las "trampas" se proponen como dispositivos no gráficos de control de zona.
No se simula elaboración de armas ni tácticas reales.

Para el primer corte jugable: una unidad por función indispensable, sin mejoras
complejas. El listado completo no es un compromiso de alcance del prototipo.

## Mapa y rutas

- Un solo mapa compacto: Obelisco, avenidas, veredas y local objetivo.
- Entradas y rutas legibles, con zonas de colocación claramente marcadas.
- Propuesta inicial: rutas predeterminadas y lugares de defensa acotados.
- Los vallados no pueden dejar todas las rutas sin salida.
- Si luego se permite colocación libre, validar conectividad antes de aceptar
  cada obstáculo y explicar visualmente los rechazos.

Confirmado para el primer corte: los vallados ralentizan, sin cambiar rutas.
No introducir búsqueda de caminos dinámica. En el laboratorio son solo
objetos visuales; en la partida implementada sí ralentizan.

## Eventos y progresión

| Tema candidato | Variación ambiental | Variación mecánica posible |
| --- | --- | --- |
| Campeonato de fútbol | Banderas, cánticos autorizados, confeti | Oleadas agrupadas |
| Manifestación política | Carteles, bombos, colores | Presión sostenida |
| Evento musical | Iluminación y música propia o licenciada | Pulsos de aparición |

Las mecánicas no deben quedar ligadas obligatoriamente a un colectivo real.
Propuesta: desbloquear variantes, no aumentos permanentes necesarios para ganar.
Campaña, selección libre de niveles y progreso guardado quedan pendientes.

## Controles y legibilidad

- PC: selección y colocación con mouse; atajos opcionales.
- Celular: tocar para seleccionar, vista previa y confirmar/cancelar colocación.
- Desplazamiento y zoom no deben disparar colocaciones accidentales.
- No depender de hover ni distinguir unidades solamente por color.
- Mostrar alcance, coste, estado del local, oleada y motivo de acción inválida.
- Celular horizontal con aviso en vertical, pausa para observar.
  Velocidad ajustable todavía pendiente.

## Sonido

Propuesta: ambiente porteño, efectos cómicos y señales claras de oleada y peligro.
Controles de volumen y silencio. No usar canciones, transmisiones deportivas
o cánticos grabados de terceros sin revisar derechos.

## Corte jugable de ataque — etapa 2

Implementado, pendiente validación del conjunto y revisión de balance.
Evento piloto: festejo futbolero genérico y ficticio; sin club, canción o logo
de terceros. El local se identifica por texto como McDonald's, sin logo.

Parámetros provisionales:

| Regla | Valor del corte |
| --- | --- |
| Integridad | 100 |
| Oleadas máximas | 3 |
| Presupuesto por oleada | 80 / 90 / 100 |
| Básico | Coste 10, resistencia 14, velocidad 3.1, impacto 8 |
| Resistente | Coste 20, resistencia 40, velocidad 2.2, impacto 18 |
| Entrada de unidades | Una cada 0.6 segundos, en orden de preparación |
| Seguridad | 4 guardias, alcance 3, control 8 cada 0.8 segundos |
| Vallados | 3 zonas, radio 1.3, velocidad al 45% |

Las distancias y estadísticas son unidades abstractas de juego.
Cada atacante causa su impacto una sola vez al llegar y sale de la simulación.
Los detenidos desaparecen sin heridas ni gore. La seguridad prioriza al atacante
más avanzado dentro de alcance; los empates se resuelven por orden de incorporación.
El control defensivo se resuelve antes de las llegadas en cada paso temporal.

Se devuelve el coste completo al retirar unidades antes de iniciar. El presupuesto
no se acumula entre oleadas y el local no se repara. No hay habilidades activas,
mejoras ni control directo. Estas reglas son propuestas de balance, no decisiones
definitivas de campaña.

La pausa manual y la suspensión por laboratorio, pestaña oculta o vertical
no permiten editar una oleada en curso. Una interrupción visible de más de un
segundo produce pausa automática explícita, evitando resolver combate de golpe.

## Corte jugable de defensa — etapa 3

Reglas aprobadas por D-21 a D-24. Corte aceptado por el usuario tras una partida
completa; etapa 3 cerrada por D-25. Rendimiento en PC identificado pendiente.

- Mismo escenario, cámara ortográfica, rutas, unidades y reglas de interacción.
- Puestos S1–S4 para seguridad; zonas V1–V3 para vallados sobre rutas A/B/C.
- Selección por ID o clic en el mapa, vista previa y confirmación/cancelación.
- Cada zona admite una defensa de su tipo, sin superposición ni colocación libre.
- Defensas y créditos persistentes. Refuerzo fijo al abrir la siguiente preparación.
- Retiro con devolución completa, solamente durante preparación.
- Aviso de composición, rutas y orden de entrada de cada oleada.
- Victoria al sobrevivir las tres oleadas con integridad positiva; derrota al
  llegar a cero. Reinicio limpia despliegue, créditos, oleadas e integridad.
- Sin mejoras ni reparación. La pausa no permite comprar ni retirar.
- Cada modo conserva su propia partida al cambiar entre ataque, defensa y laboratorio.

Balance provisional: integridad 100, presupuesto inicial 90, refuerzos 30/30,
seguridad 30 y vallado 10. La seguridad conserva alcance 3, control 8 cada 0.8 s;
vallados conservan radio 1.3 y velocidad al 45%. No se cambió el balance de ataque.

| Oleada | Composición por ruta |
| --- | --- |
| 1 | A/B/C: dos básicos por ruta |
| 2 | A: dos básicos; B/C: un resistente y dos básicos por ruta |
| 3 | A: un resistente y dos básicos; B: un resistente y dos básicos; C: dos resistentes y dos básicos |

Las unidades entran cada 0.6 s según el orden mostrado en el HUD.
Los refuerzos se entregan una sola vez por transición; los retiros no crean
créditos adicionales. La defensa inicial está vacía: iniciar sin despliegue
es posible, pero deja el objetivo desprotegido.
