# Candidata de publicación — etapa 5

GitHub Pages elegido para `patochallen/mc-centro`. Publicación autorizada el
2026-11-27 (D-40), ejecutada correctamente ese mismo día.
URL: [Obelisco · McCentro](https://patochallen.github.io/mc-centro/).
Repositorio público existente con `main`; `origin` configurado y commit remoto
coincidente con el local. No se creó el repositorio ni se cambió su visibilidad
desde el asistente.

## Identidad, recursos y avisos

- El objetivo ahora es **McCentro**, un local ficticio aprobado por el usuario.
  Se conserva la paleta roja/amarilla y el aspecto estilizado, sin copiar logos,
  arcos, tipografía ni insignias oficiales.
- Escenario, unidades, rótulos, materiales y efectos sintetizados se generan
  dentro del proyecto. No se descargaron fotos, modelos, texturas, música
  ni grabaciones de terceros.
- Personajes y eventos genéricos, sin nombres de personas, clubes, partidos
  o artistas. Sin gore, daño a civiles ni instrucciones de armas reales.
- Avisos de ficción, falta de afiliación/patrocinio y procedencia visibles
  en ambos modos y en el laboratorio.
- Dependencias de software y avisos de licencia exportados por Vite a
  `dist/licenses.md` en cada build; enlazados desde la interfaz de producción.
  El paquete instalado de React Three Fiber 9.8.2 omite su archivo de licencia:
  `public/fiber-license.txt` incorpora el aviso MIT de la etiqueta oficial
  v9.8.2, verificado en su repositorio. Se copia al build y tiene enlace propio.
  Revisar ese aviso si se actualiza la dependencia.
  La licencia del código propio no se ha elegido; no se presume permiso
  de reutilización por publicar el juego.

**Límite:** nombre ficticio parecido y colores conservados no garantizan ausencia
de conflicto de marca o presentación comercial. Los avisos no reemplazan una
evaluación legal. No se declara autorización de terceros ni seguridad jurídica.

## Build y comprobación local

```sh
npm run build -- --base=/mc-centro/
npm run preview -- --base=/mc-centro/ --port 5181 --strictPort
```

Abrir `http://127.0.0.1:5181/mc-centro/`. El flag `--base` debe coincidir
en build y preview; un HTTP 200 del HTML no basta: verificar los assets JS/CSS,
el juego renderizado y el enlace a licencias. Detener preview con Ctrl+C.
No usar el servidor de desarrollo para acreditar rendimiento de producción.

## Medición representativa del corte

Referencia aportada por el usuario:

- MacBook Pro M1 Pro, 16 GB.
- Chrome 157.0.8103.79, compilación oficial arm64.
- macOS Tahoe 26.6.2 (25G83).
- Carga inicial: conexión actual, caché desactivada.

1. Ejecutar los comandos de build/preview de arriba y abrir exactamente
   `http://127.0.0.1:5181/mc-centro/`, no la pestaña del servidor de desarrollo.
   Usar ese Chrome, con ventana fija y calidad Normal.
   Configurar sonido antes de medir; conservar volumen y activación.
2. En ataque, preparar una composición representativa y pulsar **Medir combate
   real** antes de iniciar. Jugar oleadas completas; preparación y resultados
   no cuentan. Si falta tiempo, iniciar otra partida del mismo evento y modo.
3. Se acumulan 5 segundos de calentamiento y 60 segundos de combate activo.
   Cambiar tamaño, modo, evento, audio/calidad, pausar u ocultar la pestaña
   interrumpe y descarta la muestra. La cámara queda centrada y fija.
4. Descargar **JSON de combate** y repetir en defensa con despliegue representativo.
   Registrar evento, viewport, carga y sonido. No ejecutar pruebas vacías
   intencionalmente para hacer pasar el rendimiento.
5. Metas: mediana ≥60 FPS y p95 ≤25 ms, con `build: "production"`.
   El JSON incluye cantidad de frames, duración, máximos de unidades/guardias/
   vallados, promedio temporal de unidades y número de segmentos de combate.

La prueba de estrés original de 80 unidades/12 defensas está diferida por
aprobación explícita. No se modifica el límite ni balance para medir; aprobar
el corte actual no certifica esa carga futura.

Primeros JSON aportados el 2026-11-27: ambos indican `build: "development"`.
Mediana 120.48 FPS; p95 ataque 25.70 ms (supera 25 ms), defensa 20.70 ms.
Se conservan como diagnóstico, no como aprobación de producción. Repetir solo
ambos modos en preview y comprobar el campo `build` antes de dar la prueba
por terminada. No se requiere repetir cámaras del laboratorio ni tests por ello.

Posteriormente se recibió ataque con `build: "production"`: mediana 120.48 FPS,
p95 9.40 ms y 60 s de combate medidos; cumple ambas metas. No repetir ataque.
El usuario difirió la muestra de defensa en producción (D-39) y autorizó
continuar a publicación; no se considera medido ni aprobado ese rendimiento.

## Publicación manual

1. Autorización de publicar confirmada por D-40.
2. Verificar que `patochallen/mc-centro` exista, que GitHub Pages esté disponible
   para su visibilidad/plan y que el código que se suba pueda ser divulgado.
   No asumir cambios de visibilidad, creación de cuentas ni servicios pagos.
3. Subir los cambios aprobados a la rama predeterminada mediante el flujo
   habitual del usuario. Actualmente `main` local y remoto coinciden y contienen
   el flujo de publicación; no hace falta volver a subir la candidata para iniciarlo.
4. En GitHub, **Settings → Pages → Source: GitHub Actions**.
5. En **Actions → Publicar en GitHub Pages → Run workflow**,
   elegir la rama predeterminada. El flujo instala el lockfile, ejecuta tests,
   genera el build con `/mc-centro/`, incorpora licencias y despliega.
   No se publica automáticamente al hacer push.
6. URL publicada y verificada tras el despliegue exitoso:
   `https://patochallen.github.io/mc-centro/`.

Primera publicación: [workflow 45938728129](https://github.com/patochallen/mc-centro/actions/runs/45938728129),
correcto, rama `main`, commit `e54189ec0287474d193826cea0e7f2be064d234c`.
HTML, JS/CSS y ambos avisos de licencia respondieron 200; escena 3D y controles
visibles comprobados en navegador automatizado.
La medición automatizada de tiempo utilizable agotó el plazo sin producir
un resultado de cierre. El usuario difirió esa medición mediante D-41;
no se considera cumplida la meta de carga.

## Comprobación de la URL publicada

- JS/CSS y licencias accesibles desde `/mc-centro/`, sin errores de carga.
- Ayuda por botón/Escape, foco contenido/restaurado, acciones esenciales
  disponibles desde botones; contraste y legibilidad revisados en PC.
- Ataque/defensa hasta resultado; pausa, reinicio, sonido y victorias locales.
  El registro en localhost no se migra: GitHub Pages es otro origen.
- En DevTools → Network, activar **Disable cache**, usar **No throttling**
  para la conexión actual y recargar. Registrar tamaño transferido y tiempo
  hasta mapa visible y controles utilizables; meta ≤10 s.
  Los bytes de localhost no certifican la transferencia de GitHub Pages.
- Esta comprobación de tiempo utilizable quedó diferida por D-41. Etapa 5
  cerrada por aceptación del corte publicado, sin certificar la meta ≤10 s.
  Móvil sigue diferido.
