import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PCFShadowMap } from 'three';
import type { Group } from 'three';
import Scene from './Scene';
import SceneBoundary from './SceneBoundary';
import { pads } from './prototype';
import type { BenchmarkResult, CameraAction, CameraMode, Tool } from './prototype';
import { exportCityGlb } from './sceneExport';

export default function Laboratory() {
  const [mode, setMode] = useState<CameraMode>('orthographic');
  const [tool, setTool] = useState<Tool>('navigate');
  const [command, setCommand] = useState({ id: 0, action: 'home' as CameraAction });
  const [selected, setSelected] = useState<string | null>(null);
  const [placed, setPlaced] = useState<string[]>([]);
  const [moving, setMoving] = useState(true);
  const [quality, setQuality] = useState<'low' | 'standard'>('standard');
  const [ready, setReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const cityRef = useRef<Group | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [benchmarkId, setBenchmarkId] = useState(0);
  const benchmarkSequence = useRef(0);
  const [measuring, setMeasuring] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [result, setResult] = useState<BenchmarkResult | null>(null);
  const [message, setMessage] = useState('Elegí una cámara y explorá el cruce.');
  const [hidden, setHidden] = useState(document.hidden);
  const [mobilePortrait, setMobilePortrait] = useState(
    matchMedia('(max-width: 900px) and (orientation: portrait)').matches,
  );

  const onReady = useCallback(() => setReady(true), []);
  const onResult = useCallback((value: BenchmarkResult) => {
    setResult(value);
    setMeasuring(false);
    setMessage('Medición terminada. Podés descargar el resultado.');
  }, []);
  const onInterrupted = useCallback(() => {
    setMeasuring(false);
    setBenchmarkId(0);
    setMessage('Medición interrumpida: mantené la pestaña visible, el tamaño de ventana fijo y el celular horizontal. Volvé a iniciarla.');
  }, []);

  useEffect(() => {
    const query = matchMedia('(max-width: 900px) and (orientation: portrait)');
    const onOrientation = () => {
      setMobilePortrait(query.matches);
      if (query.matches && measuring) onInterrupted();
    };
    const onVisibility = () => setHidden(document.hidden);
    query.addEventListener('change', onOrientation);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      query.removeEventListener('change', onOrientation);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [onInterrupted, measuring]);

  const cameraAction = (action: CameraAction) => setCommand((value) => ({ id: value.id + 1, action }));
  const choosePad = (id: string) => {
    setSelected(id);
    setMessage(placed.includes(id) ? `Zona ${id} ocupada. Podés retirar el vallado.` : `Vista previa en ${id}. Confirmá o cancelá.`);
  };
  const confirmPlacement = () => {
    if (!selected || placed.includes(selected)) {
      setMessage('Elegí una zona libre antes de confirmar.');
      return;
    }
    setPlaced((current) => [...current, selected]);
    setSelected(null);
    setMessage('Vallado de prueba colocado. No modifica rutas ni tiene efecto de juego todavía.');
  };
  const cancelPlacement = () => {
    setSelected(null);
    setMessage('Vista previa cancelada.');
  };
  const downloadResult = () => {
    if (!result) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `obelisco-benchmark-${result.camera}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const downloadCity = async () => {
    setExporting(true);
    setExportError(null);
    setMessage('Preparando el escenario estático en GLB…');
    try {
      if (!cityRef.current) throw new Error('El escenario todavía no está listo para exportar.');
      const data = await exportCityGlb(cityRef.current);
      const url = URL.createObjectURL(new Blob([data], { type: 'model/gltf-binary' }));
      try {
        const link = document.createElement('a');
        link.href = url;
        link.download = 'obelisco-mccentro.glb';
        link.click();
        setMessage('Descarga GLB iniciada: escenario estático con edificios opacos y rótulos planos.');
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch (error) {
      console.error('No se pudo exportar el escenario GLB.', error);
      setExportError('No se pudo exportar el escenario GLB. Volvé a intentarlo; si persiste, revisá la consola.');
      setMessage('La exportación GLB falló.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <main className="app">
      <header className="topbar">
        <div className="brand"><span className="brand-mark" aria-hidden="true">▲</span><div><h1>OBELISCO</h1><p>9 DE JULIO × CORRIENTES</p></div></div>
        <div className="stage-label"><span className="status-dot" /> ETAPA 01 <span className="stage-detail">/ LABORATORIO 3D</span></div>
        <span className="prototype-badge">PROTOTIPO · NO ES UNA PARTIDA</span>
      </header>

      <div className="workspace">
        <section className="viewport" aria-label="Escenario 3D del Obelisco">
          <SceneBoundary>
            <Canvas shadows={quality === 'standard' ? { type: PCFShadowMap } : false} dpr={quality === 'low' ? 1 : [1, 1.5]}
              frameloop={hidden || mobilePortrait || contextLost ? 'never' : 'always'}
              fallback={<div className="scene-error" role="alert">Tu navegador no tiene soporte WebGL. Probá con Chrome o Safari actualizado.</div>}
              onCreated={({ gl }) => {
                gl.domElement.addEventListener('webglcontextlost', (event) => {
                  event.preventDefault();
                  setContextLost(true);
                  onInterrupted();
                });
              }}>
              <Scene mode={mode} tool={tool} command={command} selected={selected} placed={placed}
                cityRef={cityRef}
                moving={moving && !hidden && !mobilePortrait} quality={quality} benchmarkId={benchmarkId} locked={measuring}
                onSelect={choosePad} onReady={onReady} onProgress={setSeconds}
                onResult={onResult} onBenchmarkInterrupted={onInterrupted} />
            </Canvas>
          </SceneBoundary>
          {contextLost && <div className="scene-error" role="alert"><h2>Se perdió el contexto gráfico</h2><p>Volvé a cargar para reiniciar la escena.</p><button onClick={() => location.reload()}>Volver a cargar</button></div>}
          <div className="map-caption"><span>BUENOS AIRES, AR</span><strong>El cruce de siempre.</strong><small>Geometría esquemática · esquina por validar</small></div>
          <div className="map-legend" aria-label="Referencias del escenario">
            <span><i className="route-a" /> Ruta A</span><span><i className="route-b" /> Ruta B</span><span><i className="route-c" /> Ruta C</span>
            <span>Local: bloque con franja roja</span>
          </div>
          <div className="camera-toolbar" aria-label="Controles de cámara">
            <button disabled={measuring} aria-label="Alejar cámara" onClick={() => cameraAction('zoom-out')}>−</button>
            <button disabled={measuring} aria-label="Acercar cámara" onClick={() => cameraAction('zoom-in')}>+</button>
            <button disabled={measuring} aria-label="Girar cámara a la izquierda" onClick={() => cameraAction('left')}>↶</button>
            <button disabled={measuring} aria-label="Girar cámara a la derecha" onClick={() => cameraAction('right')}>↷</button>
            <button disabled={measuring} onClick={() => cameraAction('home')}>Centrar</button>
          </div>
        </section>

        <aside className="panel" aria-label="Laboratorio de cámaras y controles">
          <div className="panel-heading"><span className="eyebrow">PRUEBA ESPACIAL</span><h2>Una esquina.<br />Dos miradas.</h2><p>Compará la lectura del mapa antes de elegir la cámara del juego.</p></div>
          <fieldset disabled={measuring}>
            <legend>01 / PROYECCIÓN</legend>
            <div className="segmented">
              <button aria-pressed={mode === 'orthographic'} onClick={() => setMode('orthographic')}>Ortográfica</button>
              <button aria-pressed={mode === 'perspective'} onClick={() => setMode('perspective')}>Perspectiva</button>
            </div>
            <p className="hint">{mode === 'orthographic' ? 'Ángulo isométrico, sin reducción por distancia.' : 'Profundidad y reducción por distancia.'} Cambiar proyección recentra la cámara.</p>
          </fieldset>
          <fieldset disabled={measuring}>
            <legend>02 / INTERACCIÓN</legend>
            <div className="segmented">
              <button aria-pressed={tool === 'navigate'} onClick={() => { setTool('navigate'); cancelPlacement(); }}>Explorar</button>
              <button aria-pressed={tool === 'place'} onClick={() => setTool('place')}>Colocar</button>
            </div>
            <p className="hint">{tool === 'navigate' ? 'Arrastrá para desplazar. Rueda o dos dedos para zoom; botones para girar.' : 'Tocá una zona turquesa o elegila abajo. La cámara no se mueve al colocar.'}</p>
            {tool === 'place' && <>
              <div className="pad-list" aria-label="Zonas de colocación">
                {pads.map(({ id }) => <button key={id} aria-pressed={selected === id} onClick={() => choosePad(id)}>{id}{placed.includes(id) ? ' ✓' : ''}</button>)}
              </div>
              <div className="placement-actions">
                <button className="primary" disabled={!selected || placed.includes(selected)} onClick={confirmPlacement}>Confirmar</button>
                <button disabled={!selected} onClick={cancelPlacement}>Cancelar</button>
                {selected && placed.includes(selected) && <button onClick={() => { setPlaced((current) => current.filter((id) => id !== selected)); setSelected(null); setMessage('Vallado retirado.'); }}>Retirar</button>}
              </div>
            </>}
          </fieldset>
          <fieldset disabled={measuring}>
            <legend>03 / CARGA VISUAL</legend>
            <div className="load-stats"><div><strong>80</strong><span>unidades</span></div><div><strong>12</strong><span>vallados base</span></div><div><strong>{placed.length}</strong><span>colocados</span></div></div>
            <div className="load-controls">
              <button aria-pressed={!moving} onClick={() => setMoving((value) => !value)}>{moving ? 'Pausar movimiento' : 'Reanudar'}</button>
              <label>Calidad <select value={quality} onChange={(event) => setQuality(event.target.value === 'low' ? 'low' : 'standard')}><option value="standard">Normal</option><option value="low">Baja</option></select></label>
            </div>
            <p className="hint">Movimiento cosmético. Sin daño, IA, economía ni oleadas todavía.</p>
          </fieldset>
          <section className="benchmark" aria-label="Medición de rendimiento">
            <span className="eyebrow">BENCHMARK / 5 s + 60 s</span>
            <button className="primary" disabled={measuring || exporting || !ready || contextLost} onClick={() => {
              setResult(null); setSeconds(0); setMeasuring(true); setMoving(true);
              setPlaced([]); setSelected(null); setTool('place');
              cameraAction('home'); setBenchmarkId(++benchmarkSequence.current);
              setMessage('Medición en curso: cámara fija, 80 unidades y 12 vallados. No cambies el tamaño de la ventana.');
            }}>{measuring ? seconds < 5 ? `Calentando… ${seconds}/5 s` : `Midiendo… ${seconds - 5}/60 s` : 'Medir esta cámara'}</button>
            {measuring && <button onClick={() => { setMeasuring(false); setBenchmarkId(0); setMessage('Medición cancelada.'); }}>Cancelar medición</button>}
            {result && <div className="benchmark-result"><strong>{result.medianFps.toFixed(1)} FPS <small>mediana</small></strong><span>Frame p95: {result.p95Ms.toFixed(1)} ms</span><button onClick={downloadResult}>Descargar JSON</button></div>}
            <p className="hint">Medición local, no certifica celulares reales ni velocidad de carga inicial.</p>
          </section>
          <section className="benchmark" aria-label="Exportación del escenario">
            <span className="eyebrow">ESCENARIO / GLB</span>
            <button disabled={exporting || measuring || !ready || contextLost} onClick={() => void downloadCity()}>
              {exporting ? 'Exportando…' : 'Exportar escenario GLB'}
            </button>
            <p className="hint">Para Blender: edificios opacos y rótulos planos fijos con texturas incluidas.
              Sin unidades, rutas marcadas, vallados de prueba, cámaras ni reglas de juego. Descarga local.</p>
            {exportError && <p role="alert">{exportError}</p>}
          </section>
          <p className="feedback" role="status">{message}</p>
          <footer className="panel-footer">McCentro es un local ficticio, sin afiliación ni patrocinio de marcas reales. Arte propio, sin logos ni recursos externos.<br />{import.meta.env.PROD && <><a href={`${import.meta.env.BASE_URL}licenses.md`}>Licencias de software</a> · <a href={`${import.meta.env.BASE_URL}fiber-license.txt`}>Aviso de React Three Fiber</a></>}</footer>
        </aside>
      </div>
      <div className="rotate-notice" role={mobilePortrait ? 'alert' : undefined}>
        <span aria-hidden="true">↻</span><h2>Giralo y mirá el cruce.</h2><p>El prototipo se juega con el celular en horizontal.</p>
      </div>
    </main>
  );
}
