import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PCFShadowMap } from 'three';
import GameScene from './GameScene';
import SceneBoundary from './SceneBoundary';
import useGame from './useGame';
import { crowdRules, defenseRules, defenseSlots, defenseStats, gameRules, getDefenseKinds, getDefenseWave, getGuards, getUnitKinds, routeOptions, supportRules, unitStats } from './game';
import type { DefenseKind, GameAction, GameMode, RouteId } from './game';
import type { CameraAction, Tool } from './prototype';
import { gameEvents, getGameEvent, isEventId } from './events';
import type { EventId } from './events';
import type { VictoryCounts } from './victories';
import { gameSounds } from './audio';
import type { GameSound } from './audio';
import GameBenchmark from './GameBenchmark';
import type { CombatBenchmarkResult } from './combatBenchmark';

export default function PlayableGame({ active, mode, counts, onVictory, onSound, onSilence, audioEnabled, audioVolume }: {
  active: boolean;
  mode: GameMode;
  counts: VictoryCounts | null;
  onVictory: (eventId: EventId, mode: GameMode) => void;
  onSound: (sound: GameSound) => void;
  onSilence: () => void;
  audioEnabled: boolean;
  audioVolume: number;
}) {
  const defending = mode === 'defense';
  const [route, setRoute] = useState<RouteId>(0);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [selectedDefense, setSelectedDefense] = useState<DefenseKind>('guard');
  const [tool, setTool] = useState<Tool>('navigate');
  const [command, setCommand] = useState({ id: 0, action: 'home' as CameraAction });
  const [quality, setQuality] = useState<'low' | 'standard'>('standard');
  const [ready, setReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [paused, setPaused] = useState(false);
  const [draftEvent, setDraftEvent] = useState<EventId>('classic');
  const [confirmNewGame, setConfirmNewGame] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const helpDialog = useRef<HTMLDialogElement>(null);
  const [measuring, setMeasuring] = useState(false);
  const [measuredSeconds, setMeasuredSeconds] = useState(0);
  const [benchmarkResult, setBenchmarkResult] = useState<CombatBenchmarkResult | null>(null);
  const victoryRecorded = useRef(false);
  const [hidden, setHidden] = useState(document.hidden);
  const [portrait, setPortrait] = useState(matchMedia('(max-width: 900px) and (orientation: portrait)').matches);
  const [message, setMessage] = useState(defending
    ? 'Elegí una zona y confirmá la defensa. Revisá la próxima oleada antes de iniciar.'
    : 'Elegí una entrada y agregá unidades. Cuando estés listo, iniciá la oleada.');
  const onReady = useCallback(() => setReady(true), []);
  const onLag = useCallback(() => {
    setPaused(true);
    setMessage('Pausa automática por una interrupción prolongada. Reanudá cuando estés listo.');
  }, []);
  const enabled = active && !hidden && !portrait && !contextLost && ready;
  const { snapshot: game, stateRef, dispatch } = useGame(enabled, paused, onLag, mode);
  const preparing = game.phase === 'preparation';
  const terminal = game.phase === 'won' || game.phase === 'lost';
  const slot = defenseSlots.find((entry) => entry.id === selectedSlot);
  const deployedDefense = game.deployed.find((entry) => entry.id === selectedSlot);
  const slotOccupied = !!deployedDefense;
  const defenseChoices = slot ? getDefenseKinds(game.eventId, slot) : [];
  const previewKind = deployedDefense?.kind
    ?? (defenseChoices.includes(selectedDefense) ? selectedDefense : slot?.kind ?? 'guard');
  const availableUnits = getUnitKinds(game.eventId);
  const activeGuards = getGuards(game);
  const supportBoost = Math.round((supportRules.speedMultiplier - 1) * 100);
  const upcomingWave = getDefenseWave(game);
  const event = getGameEvent(game.eventId);
  const previousAudioState = useRef(game);
  const onBenchmarkInterrupted = useCallback(() => {
    setMeasuring(false);
    setTool('navigate');
    setMessage('Medición interrumpida: mantené pantalla, tamaño, evento, audio y calidad fijos, sin pausar ni ocultar la pestaña. Volvé a iniciarla.');
  }, []);
  const onBenchmarkResult = useCallback((result: CombatBenchmarkResult) => {
    setMeasuring(false);
    setTool('navigate');
    setBenchmarkResult(result);
    setMessage('Medición de combate terminada. Descargá el JSON; no acredita la prueba de estrés de 80/12 ni la carga inicial.');
  }, []);

  useEffect(() => {
    if (measuring && (!enabled || paused)) onBenchmarkInterrupted();
  }, [measuring, enabled, paused, onBenchmarkInterrupted]);

  useEffect(() => {
    if (!enabled || paused) onSilence();
  }, [enabled, paused, onSilence]);

  useEffect(() => {
    if (enabled && !paused) {
      for (const sound of gameSounds(previousAudioState.current, game)) onSound(sound);
    }
    previousAudioState.current = game;
  }, [game, enabled, paused, onSound]);

  useEffect(() => {
    if (!active) setHelpOpen(false);
  }, [active]);

  useEffect(() => {
    const dialog = helpDialog.current;
    if (helpOpen) dialog?.showModal();
    else if (dialog?.open) dialog.close();
  }, [helpOpen]);

  useEffect(() => {
    if (game.phase !== 'won') {
      victoryRecorded.current = false;
    } else if (!victoryRecorded.current) {
      victoryRecorded.current = true;
      onVictory(game.eventId, mode);
    }
  }, [game.phase, game.eventId, mode, onVictory]);

  useEffect(() => {
    const query = matchMedia('(max-width: 900px) and (orientation: portrait)');
    const orientation = () => setPortrait(query.matches);
    const visibility = () => setHidden(document.hidden);
    query.addEventListener('change', orientation);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      query.removeEventListener('change', orientation);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, []);

  const act = (action: GameAction) => {
    const error = dispatch(action);
    if (error) {
      setMessage(error);
      return;
    }
    if (action.type === 'add') setMessage(`${unitStats[action.kind].name} agregado a la ruta ${routeOptions[action.route]!.name}.`);
    if (action.type === 'add' || action.type === 'deploy') onSound('place');
    if (action.type === 'remove') setMessage('Unidad retirada; créditos devueltos a esta preparación.');
    if (action.type === 'deploy') {
      setSelectedSlot(null);
      setMessage('Defensa desplegada. Se conserva entre oleadas.');
    }
    if (action.type === 'withdraw') {
      setSelectedSlot(null);
      setMessage('Defensa retirada; coste completo devuelto.');
    }
    if (action.type === 'launch') {
      setPaused(false);
      setTool('navigate');
      setSelectedSlot(null);
      setMessage('Oleada en marcha. La preparación está bloqueada hasta que termine.');
    }
    if (action.type === 'next-wave') setMessage(defending
      ? 'Refuerzos recibidos. Defensas y créditos conservados; el local no se repara.'
      : 'Nueva preparación. La integridad del local no se repara.');
    if (action.type === 'restart') {
      setPaused(false); setRoute(0); setTool('navigate');
      setSelectedSlot(null);
      setSelectedDefense('guard');
      setConfirmNewGame(false);
      setMessage(defending ? 'Partida reiniciada. Prepará la defensa.' : 'Partida reiniciada. Armá una nueva composición.');
    }
  };
  const cameraAction = (action: CameraAction) => setCommand((value) => ({ id: value.id + 1, action }));
  const phaseLabel = terminal ? 'PARTIDA TERMINADA' : preparing ? 'PREPARACIÓN'
    : game.phase === 'between-waves' ? 'FIN DE OLEADA' : paused || !enabled ? 'EN PAUSA' : 'OLEADA EN CURSO';

  return (
    <main className={`app game ${mode}-game`}>
      <header className="topbar">
        <div className="brand"><span className="brand-mark" aria-hidden="true">▲</span><div><h1>OBELISCO</h1><p>9 DE JULIO × CORRIENTES</p></div></div>
        <div className="stage-label"><span className="status-dot" /> ETAPA 06 <span className="stage-detail">/ {event.name.toUpperCase()} · {defending ? 'DEFENSA' : 'ATAQUE'}</span></div>
        <span className="prototype-badge">CORTE JUGABLE · BALANCE PROVISIONAL</span>
      </header>
      <div className="workspace">
        <section className="viewport" aria-label={defending ? 'Partida 3D de defensa del local' : 'Partida 3D de ataque al local'}>
          <SceneBoundary>
            <Canvas shadows={quality === 'standard' ? { type: PCFShadowMap } : false}
              dpr={quality === 'low' ? 1 : [1, 1.5]} frameloop={active && !hidden && !portrait && !contextLost ? 'always' : 'never'}
              fallback={<div className="scene-error" role="alert">El navegador no admite WebGL. Probá con Chrome o Safari actualizado.</div>}
              onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', (event) => {
                event.preventDefault();
                setContextLost(true);
                setPaused(true);
                setMessage('Se perdió el contexto gráfico. Volvé a cargar para continuar.');
              })}>
              <GameScene snapshot={game} stateRef={stateRef} command={command} tool={measuring ? 'place' : tool} route={route}
                animateGuards={enabled && !paused}
                selectedSlot={selectedSlot} onSlot={(id) => { setSelectedSlot(id); setSelectedDefense('guard'); }}
                selectable={preparing} quality={quality} onRoute={setRoute} onReady={onReady} />
              {measuring && <GameBenchmark stateRef={stateRef} quality={quality} audioEnabled={audioEnabled} audioVolume={audioVolume}
                onProgress={setMeasuredSeconds} onResult={onBenchmarkResult} onInterrupted={onBenchmarkInterrupted} />}
            </Canvas>
          </SceneBoundary>
          {contextLost && <div className="scene-error" role="alert"><h2>Se perdió el contexto gráfico</h2><button onClick={() => location.reload()}>Volver a cargar</button></div>}
          <div className="map-caption"><span>{event.label}</span><strong>{event.heading}</strong><small role={ready ? undefined : 'status'}>{ready ? 'Mapa esquemático · cámara ortográfica' : 'Cargando escenario y modelo de seguridad…'}</small></div>
          <div className="integrity-card">
            <span>INTEGRIDAD DEL LOCAL</span><strong>{game.integrity}<small> / {gameRules.integrity}</small></strong>
            <progress aria-label="Integridad del local" max={gameRules.integrity} value={game.integrity} />
          </div>
          <div className="map-legend"><span><i className="route-a" /> Ruta A</span><span><i className="route-b" /> Ruta B</span><span><i className="route-c" /> Ruta C</span><span>Anillos celestes: alcance de seguridad</span>{game.eventId === 'football' && <span>Aura verde: apoyo +{supportBoost}%</span>}</div>
          <div className="camera-toolbar" aria-label="Controles de cámara">
            <button disabled={measuring} aria-label="Alejar cámara" onClick={() => cameraAction('zoom-out')}>−</button>
            <button disabled={measuring} aria-label="Acercar cámara" onClick={() => cameraAction('zoom-in')}>+</button>
            <button disabled={measuring} aria-label="Girar cámara a la izquierda" onClick={() => cameraAction('left')}>↶</button>
            <button disabled={measuring} aria-label="Girar cámara a la derecha" onClick={() => cameraAction('right')}>↷</button>
            <button disabled={measuring} onClick={() => cameraAction('home')}>Centrar</button>
          </div>
          {paused && game.phase === 'running' && <div className="pause-label" role="status">PAUSA · sin compras ni cambios de composición</div>}
          {terminal && <div className="result-overlay"><section className="result-card" aria-label="Resultado de la partida">
            <span className="eyebrow">RESULTADO / MODO {defending ? 'DEFENSA' : 'ATAQUE'}</span>
            <h2>{defending ? game.phase === 'won' ? 'Local protegido.' : 'La defensa cedió.' : game.phase === 'won' ? 'Ganaste.' : 'La defensa resistió.'}</h2>
            <p>{defending
              ? game.phase === 'won' ? `Sobreviviste las ${gameRules.budgets.length} oleadas con ${game.integrity} de integridad.` : 'La integridad llegó a cero. Probá otra distribución de defensas.'
              : game.phase === 'won' ? 'La integridad llegó a cero. El caos fue puramente caricaturesco.' : `Terminaste las ${gameRules.budgets.length} oleadas sin agotar la integridad del local.`}</p>
            <div className="result-stats"><span>{game.arrived} llegaron</span><span>{game.stopped} detenidos</span></div>
            <p>{event.name} · {counts ? `${counts[game.eventId][mode]} victorias locales en este modo.` : 'Registro local no disponible.'}</p>
            <button className="primary" onClick={() => act({ type: 'restart' })}>Volver a jugar</button>
          </section></div>}
        </section>
        <aside className="panel" aria-label="Preparación y seguimiento de oleadas">
          <button className="help-button" onClick={() => { setHelpOpen(true); if (game.phase === 'running') setPaused(true); }}>Cómo jugar · {defending ? 'Defensa' : 'Ataque'}</button>
          <section className="event-selector" aria-label="Selección de evento">
            <label htmlFor={`${mode}-event`}>EVENTO PARA PARTIDA NUEVA</label>
            <select id={`${mode}-event`} value={draftEvent} onChange={(change) => {
              const value = change.target.value;
              if (!isEventId(value)) {
                setMessage('El evento seleccionado no es válido.');
                return;
              }
              setDraftEvent(value);
              setConfirmNewGame(false);
            }}>
              {gameEvents.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
            </select>
            <p className="hint">{getGameEvent(draftEvent).description}</p>
            <p className="hint">{counts ? `${counts[draftEvent][mode]} victorias locales · ${defending ? 'defensa' : 'ataque'}` : 'Registro local no disponible.'} Todos los eventos están habilitados.</p>
            <button onClick={() => {
              const hasProgress = game.phase !== 'preparation' || game.wave !== 1
                || game.plan.length > 0 || game.deployed.length > 0;
              if (hasProgress && !terminal) {
                setConfirmNewGame(true);
                setPaused(true);
              } else {
                act({ type: 'restart', eventId: draftEvent });
              }
            }}>Nueva partida</button>
            {confirmNewGame && <div className="new-game-confirm" role="group" aria-label="Confirmar nueva partida">
              <p>Se perderá el progreso de esta partida, no las victorias guardadas.</p>
              <button className="primary" onClick={() => act({ type: 'restart', eventId: draftEvent })}>Confirmar nueva partida</button>
              <button onClick={() => { setConfirmNewGame(false); setMessage('Cambio cancelado. Si la oleada estaba activa, reanudala cuando quieras.'); }}>Conservar partida</button>
            </div>}
          </section>
          <div className="panel-heading"><span className="eyebrow">MODO {defending ? 'DEFENSA' : 'ATAQUE'} / {phaseLabel}</span>
            <h2>{defending ? <>Cuidá la esquina.<br />Armá la defensa.</> : <>Armá el caos.<br />Elegí por dónde.</>}</h2>
            <p>{defending ? 'Protegé el local durante tres oleadas. Comprá seguridad y vallados antes de iniciar.' : `Agotá la integridad del local en hasta ${gameRules.budgets.length} oleadas. Seguridad y vallados ya están desplegados.`}</p>
          </div>
          <div className="event-rhythm"><strong>{event.name}</strong><p>{event.rhythm}</p></div>
          {game.eventId === 'football' && <div className="tactical-note">
            <strong>Piloto · Apoyo y control de grupos</strong>
            <p>Apoyo acelera básicos/resistentes cercanos un {supportBoost}% en radio {supportRules.radius}, sin acumulación.
              {defending ? ' La IA incorpora un apoyo en oleadas 2 y 3. Los puestos S permiten elegir seguridad o control de grupos.'
                : ' La defensa fija de S4 controla hasta tres objetivos; el resto conserva seguridad normal.'}</p>
          </div>}
          <div className="game-summary">
            <div><span>OLEADA</span><strong>{game.wave} / {gameRules.budgets.length}</strong></div>
            <div><span>PRESUPUESTO</span><strong>{game.budget}<small> créditos</small></strong></div>
          </div>
          {defending ? <>
            <fieldset disabled={!preparing || !ready || contextLost}>
              <legend>01 / ZONAS DE DEFENSA</legend>
              <div className="pad-list" aria-label="Zonas de defensa">
                {defenseSlots.map((entry) => <button key={entry.id} aria-pressed={entry.id === selectedSlot}
                  onClick={() => { setSelectedSlot(entry.id); setSelectedDefense('guard'); setTool('place'); }}>
                  {entry.id}{game.deployed.some((deployed) => deployed.id === entry.id) ? ' ✓' : ''}
                </button>)}
              </div>
              <p className="hint">S: seguridad · V: vallado. Elegí por ID o desde el mapa con la herramienta Colocar.</p>
              {slot && <div className="defense-preview" aria-label="Vista previa de defensa">
                {!slotOccupied && defenseChoices.length > 1 && <div className="segmented" role="group" aria-label="Tipo de defensa">
                  {defenseChoices.map((kind) => <button key={kind} aria-pressed={previewKind === kind}
                    onClick={() => setSelectedDefense(kind)}>{defenseStats[kind].name}</button>)}
                </div>}
                <strong>{slot.id} · {defenseStats[previewKind].name}</strong>
                <p className="hint">{previewKind === 'crowd'
                  ? `Alcance ${crowdRules.range} · control ${crowdRules.damage} a hasta ${crowdRules.maxTargets} objetivos cada ${crowdRules.interval} s. Prioriza mayor avance.`
                  : slot.kind === 'guard' ? 'Alcance 3 · control 8 cada 0.8 s. El anillo muestra cobertura.'
                  : `Ruta ${routeOptions[slot.route!]!.name} · velocidad al 45% en radio 1.3.`}</p>
                <span>{slotOccupied ? 'Desplegado' : `Coste: ${defenseStats[previewKind].cost} créditos`}</span>
                <div className="placement-actions">
                  {slotOccupied
                    ? <button onClick={() => act({ type: 'withdraw', slotId: slot.id })}>Retirar defensa</button>
                    : <button className="primary" disabled={game.budget < defenseStats[previewKind].cost}
                      onClick={() => act({ type: 'deploy', slotId: slot.id, kind: previewKind })}>Confirmar defensa</button>}
                  <button onClick={() => { setSelectedSlot(null); setMessage('Vista previa cancelada.'); }}>Cancelar</button>
                </div>
              </div>}
            </fieldset>
            <section className="tactical-note" aria-label="Próxima oleada">
              <strong>Oleada {game.wave} · {upcomingWave.length} atacantes</strong>
              <ul className="wave-preview">
                {routeOptions.map((option) => <li key={option.id}>Ruta {option.name}: {availableUnits.map((kind) =>
                  `${upcomingWave.filter((unit) => unit.route === option.id && unit.kind === kind).length} ${unitStats[kind].name.toLowerCase()}`
                ).join(' · ')}</li>)}
              </ul>
              <p>{event.rhythm}. Orden: {upcomingWave.map((unit) => `${unitStats[unit.kind].name} ${routeOptions[unit.route]!.name}`).join(' → ')}.</p>
            </section>
          </> : <>
          <fieldset disabled={!preparing || !ready || contextLost}>
            <legend>01 / ENTRADA PARA LA PRÓXIMA UNIDAD</legend>
            <div className="route-select">
              {routeOptions.map((option) => <button key={option.id} aria-pressed={route === option.id} onClick={() => setRoute(option.id)}>Ruta {option.name}</button>)}
            </div>
            <p className="hint">{routeOptions[route]!.description}. Las unidades ya agregadas conservan su ruta.</p>
            <legend className="sublegend">02 / COMPOSICIÓN</legend>
            <div className="unit-cards">
              {availableUnits.map((kind) => {
                const stats = unitStats[kind];
                return <div className={`unit-card ${kind}`} key={kind}>
                  <div><strong>{stats.name}</strong><span>{stats.hp} resistencia · {stats.damage} impacto</span><small>{kind === 'basic' ? 'Rápido y económico.' : kind === 'support'
                    ? `Apoyo: +${supportBoost}% de velocidad a básicos/resistentes en radio ${supportRules.radius}; no se acumula.`
                    : 'Más lento; soporta más control.'}</small></div>
                  <button disabled={game.budget < stats.cost} aria-label={`Agregar ${stats.name} (${stats.cost} créditos)`} onClick={() => act({ type: 'add', kind, route })}>+ {stats.cost}</button>
                </div>;
              })}
            </div>
          </fieldset>
          <section className="composition" aria-label="Composición de la oleada">
            <div className="section-line"><span className="eyebrow">EN PREPARACIÓN</span><span>{game.plan.length} unidades</span></div>
            {game.plan.length === 0 ? <p className="hint">Agregá unidades usando los botones de arriba.</p> : <ul>
              {game.plan.map((unit) => <li key={unit.id}><span>{unitStats[unit.kind].name} <small>#{unit.id} · Ruta {routeOptions[unit.route]!.name}</small></span>
                <button disabled={!preparing} aria-label={`Retirar ${unitStats[unit.kind].name} ${unit.id} de ruta ${routeOptions[unit.route]!.name}`} onClick={() => act({ type: 'remove', id: unit.id })}>−</button></li>)}
            </ul>}
            <p className="hint">Durante preparación, retirar devuelve el coste completo. No se guardan créditos entre oleadas.</p>
          </section>
          </>}
          {preparing && <button className="primary launch-button" disabled={!ready || contextLost || (!defending && game.plan.length === 0)} onClick={() => act({ type: 'launch' })}>Iniciar oleada {game.wave}</button>}
          {game.phase === 'running' && <>
            <div className="live-stats"><span>{game.units.length} en calle</span><span>{game.pending.length} por entrar</span></div>
            <button className="primary launch-button" onClick={() => { setPaused((value) => !value); setMessage(paused ? 'Oleada reanudada.' : 'Pausa para observar. La preparación sigue bloqueada.'); }}>{paused ? 'Reanudar oleada' : 'Pausar oleada'}</button>
          </>}
          {game.phase === 'between-waves' && <div className="wave-result" role="status"><strong>Oleada {game.wave} terminada.</strong><p>Integridad restante: {game.integrity}. Prepará otra composición.</p><button className="primary" onClick={() => act({ type: 'next-wave' })}>Preparar oleada {game.wave + 1}</button></div>}
          {terminal && <button className="primary launch-button" onClick={() => act({ type: 'restart' })}>Reiniciar partida</button>}
          <div className="tactical-note"><strong>{defending ? `${game.deployed.length} defensas desplegadas` : 'Defensa fija'}</strong>
            <p>{defending
              ? `Las defensas y créditos se conservan. Refuerzo: ${defenseRules.reinforcements[1]} créditos por nueva oleada. Retirar devuelve el 100%; no hay reparación ni mejoras.`
              : `${activeGuards.filter((guard) => guard.kind === 'guard').length} guardias${game.eventId === 'football' ? ' y control de grupos en S4' : ''}, ${gameRules.slowFactor * 100}% de velocidad al pasar un vallado. Los anillos muestran alcance; las barras verdes, resistencia.`}</p>
          </div>
          <fieldset>
            <legend>03 / CÁMARA Y CALIDAD</legend>
            <div className="segmented"><button disabled={measuring} aria-pressed={tool === 'navigate'} onClick={() => { setTool('navigate'); setSelectedSlot(null); }}>Explorar</button><button disabled={!preparing || measuring} aria-pressed={tool === 'place'} onClick={() => setTool('place')}>{defending ? 'Colocar' : 'Elegir ruta'}</button></div>
            <p className="hint">{measuring ? 'Cámara fija durante la medición; la preparación y las oleadas siguen disponibles.' : tool === 'navigate' ? 'Arrastrá para desplazar; rueda o dos dedos para zoom. Los botones permiten girar.' : defending ? 'Elegí una zona marcada. Cámara fija; confirmá o cancelá la vista previa.' : 'Tocá una entrada del mapa. Cámara fija para evitar gestos ambiguos.'}</p>
            <label className="quality-label">Calidad <select disabled={measuring} value={quality} onChange={(event) => setQuality(event.target.value === 'low' ? 'low' : 'standard')}><option value="standard">Normal</option><option value="low">Baja</option></select></label>
          </fieldset>
          <section className="benchmark" aria-label="Medición de combate real">
            <span className="eyebrow">COMBATE REAL / 5 s + 60 s</span>
            <button className="primary" disabled={measuring || !enabled || paused} onClick={() => {
              setBenchmarkResult(null); setMeasuredSeconds(0); setMeasuring(true);
              setTool('place'); cameraAction('home');
              setMessage('Jugá normalmente: se acumula solo combate activo. Preparación y resultados no cuentan; podés continuar con otra partida del mismo evento y modo.');
            }}>{measuring ? measuredSeconds < 5 ? `Calentando… ${measuredSeconds}/5 s` : `Combate medido… ${measuredSeconds - 5}/60 s` : 'Medir combate real'}</button>
            {measuring && <button onClick={() => { setMeasuring(false); setTool('navigate'); setMessage('Medición cancelada; partida conservada.'); }}>Cancelar medición</button>}
            {benchmarkResult && <div className="benchmark-result">
              <strong>{benchmarkResult.medianFps.toFixed(1)} FPS <small>mediana</small></strong>
              <span>Frame p95: {benchmarkResult.p95Ms.toFixed(1)} ms</span>
              <span>{benchmarkResult.maxUnits} atacantes · {benchmarkResult.maxGuards} guardias · {benchmarkResult.maxBarriers} vallados (máximos)</span>
              <button onClick={() => {
                const url = URL.createObjectURL(new Blob([JSON.stringify(benchmarkResult, null, 2)], { type: 'application/json' }));
                const link = document.createElement('a');
                link.href = url; link.download = `obelisco-combate-${mode}-${benchmarkResult.eventId}.json`;
                link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
              }}>Descargar JSON de combate</button>
            </div>}
            <p className="hint">Jugá oleadas completas, sin cambiar pantalla, cámara, tamaño, sonido ni calidad. Solo cuenta combate; no mide estrés 80/12 ni carga inicial.</p>
          </section>
          <p className="feedback" role="status">{message}</p>
          <footer className="panel-footer">McCentro es un local ficticio. Sátira sin afiliación ni patrocinio de marcas, clubes o agrupaciones reales. Sin gore ni daño a civiles.<br />Arte y efectos generados en este proyecto; sin logos, música ni recursos externos.<br />{import.meta.env.PROD && <><a href={`${import.meta.env.BASE_URL}licenses.md`}>Licencias de software</a> · <a href={`${import.meta.env.BASE_URL}fiber-license.txt`}>Aviso de React Three Fiber</a><br /></>}Abrir el laboratorio, ocultar la pestaña o girar a vertical suspende la partida sin perder progreso.</footer>
        </aside>
      </div>
      <div className="rotate-notice" role={portrait ? 'alert' : undefined}><span aria-hidden="true">↻</span><h2>Giralo y mirá el cruce.</h2><p>Jugá con el celular en horizontal. La partida queda suspendida mientras lo girás.</p></div>
      <dialog ref={helpDialog} className="help-dialog" aria-labelledby={`${mode}-help-title`} onClose={() => setHelpOpen(false)} onCancel={() => setHelpOpen(false)}>
        <span className="eyebrow">GUÍA RÁPIDA / {defending ? 'DEFENSA' : 'ATAQUE'}</span>
        <h2 id={`${mode}-help-title`}>{defending ? 'Que la esquina aguante.' : 'Prepará la próxima oleada.'}</h2>
        <ol>{defending ? <>
          <li>Protegé el local: ganás al sobrevivir tres oleadas con integridad positiva.</li>
          <li>Elegí un puesto S para seguridad o V para vallado, revisá cobertura y confirmá. Retirar devuelve el coste completo.</li>
          <li>Revisá las rutas y el ritmo de la próxima oleada. Las defensas y los créditos se conservan; recibís refuerzos entre oleadas.</li>
        </> : <>
          <li>Agotá la integridad del local antes de terminar tres oleadas.</li>
          <li>Elegí ruta y agregá básicos o resistentes con el presupuesto disponible. Retirar devuelve créditos durante preparación.</li>
          <li>Iniciá la oleada: avanzan automáticamente y seguridad puede detenerlos. Tu orden de preparación sigue el ritmo del evento.</li>
        </>}</ol>
        <p>Los vallados ralentizan, no bloquean rutas. Durante una oleada no podés comprar ni retirar; la pausa permite observar.</p>
        {game.eventId === 'football' && <p>En Fútbol, Apoyo acelera un {supportBoost}% a básicos/resistentes a distancia ≤{supportRules.radius}, sin afectar apoyos ni acumularse. Se combina con vallados y termina al salir de alcance o ser detenido. Control de grupos aplica {crowdRules.damage} de control a hasta {crowdRules.maxTargets} objetivos cada {crowdRules.interval} s; en defensa ocupa un puesto S en lugar de seguridad.</p>}
        <p>Arrastrá para desplazar la cámara; rueda para zoom o usá los botones. Una partida nueva pide confirmación si ya tenés progreso.</p>
        <p className="hint">Sátira ficticia, sin gore ni daño a civiles. Referencias esquemáticas, sin afiliación ni patrocinio. Abrir esta ayuda pausa una oleada en curso; reanudala desde el panel al cerrar.</p>
        <button className="primary" autoFocus onClick={() => setHelpOpen(false)}>Entendido</button>
      </dialog>
    </main>
  );
}
