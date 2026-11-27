import { useCallback, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PCFShadowMap } from 'three';
import GameScene from './GameScene';
import SceneBoundary from './SceneBoundary';
import useGame from './useGame';
import { gameRules, guards, routeOptions, unitKinds, unitStats } from './game';
import type { GameAction, RouteId } from './game';
import type { CameraAction, Tool } from './prototype';

export default function AttackGame({ active }: { active: boolean }) {
  const [route, setRoute] = useState<RouteId>(0);
  const [tool, setTool] = useState<Tool>('navigate');
  const [command, setCommand] = useState({ id: 0, action: 'home' as CameraAction });
  const [quality, setQuality] = useState<'low' | 'standard'>('standard');
  const [ready, setReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(document.hidden);
  const [portrait, setPortrait] = useState(matchMedia('(max-width: 900px) and (orientation: portrait)').matches);
  const [message, setMessage] = useState('Elegí una entrada y agregá unidades. Cuando estés listo, iniciá la oleada.');
  const onReady = useCallback(() => setReady(true), []);
  const onLag = useCallback(() => {
    setPaused(true);
    setMessage('Pausa automática por una interrupción prolongada. Reanudá cuando estés listo.');
  }, []);
  const enabled = active && !hidden && !portrait && !contextLost && ready;
  const { snapshot: game, stateRef, dispatch } = useGame(enabled, paused, onLag);
  const preparing = game.phase === 'preparation';
  const terminal = game.phase === 'won' || game.phase === 'lost';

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
    if (action.type === 'remove') setMessage('Unidad retirada; créditos devueltos a esta preparación.');
    if (action.type === 'launch') {
      setPaused(false);
      setTool('navigate');
      setMessage('Oleada en marcha. La preparación está bloqueada hasta que termine.');
    }
    if (action.type === 'next-wave') setMessage('Nueva preparación. La integridad del local no se repara.');
    if (action.type === 'restart') {
      setPaused(false); setRoute(0); setTool('navigate');
      setMessage('Partida reiniciada. Armá una nueva composición.');
    }
  };
  const cameraAction = (action: CameraAction) => setCommand((value) => ({ id: value.id + 1, action }));
  const phaseLabel = terminal ? 'PARTIDA TERMINADA' : preparing ? 'PREPARACIÓN'
    : game.phase === 'between-waves' ? 'FIN DE OLEADA' : paused || !enabled ? 'EN PAUSA' : 'OLEADA EN CURSO';

  return (
    <main className="app game">
      <header className="topbar">
        <div className="brand"><span className="brand-mark" aria-hidden="true">▲</span><div><h1>OBELISCO</h1><p>9 DE JULIO × CORRIENTES</p></div></div>
        <div className="stage-label"><span className="status-dot" /> ETAPA 02 <span className="stage-detail">/ ATAQUE CONTRA IA FIJA</span></div>
        <span className="prototype-badge">CORTE JUGABLE · BALANCE PROVISIONAL</span>
      </header>
      <div className="workspace">
        <section className="viewport" aria-label="Partida 3D de ataque al local">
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
              <GameScene stateRef={stateRef} command={command} tool={tool} route={route}
                selectable={preparing} quality={quality} onRoute={setRoute} onReady={onReady} />
            </Canvas>
          </SceneBoundary>
          {contextLost && <div className="scene-error" role="alert"><h2>Se perdió el contexto gráfico</h2><button onClick={() => location.reload()}>Volver a cargar</button></div>}
          <div className="map-caption"><span>FESTEJO FUTBOLERO / ESCENA FICTICIA</span><strong>Noche de campeonato.</strong><small>Mapa esquemático · cámara ortográfica</small></div>
          <div className="integrity-card">
            <span>INTEGRIDAD DEL LOCAL</span><strong>{game.integrity}<small> / {gameRules.integrity}</small></strong>
            <progress aria-label="Integridad del local" max={gameRules.integrity} value={game.integrity} />
          </div>
          <div className="map-legend"><span><i className="route-a" /> Ruta A</span><span><i className="route-b" /> Ruta B</span><span><i className="route-c" /> Ruta C</span><span>Anillos celestes: alcance de seguridad</span></div>
          <div className="camera-toolbar" aria-label="Controles de cámara">
            <button aria-label="Alejar cámara" onClick={() => cameraAction('zoom-out')}>−</button>
            <button aria-label="Acercar cámara" onClick={() => cameraAction('zoom-in')}>+</button>
            <button aria-label="Girar cámara a la izquierda" onClick={() => cameraAction('left')}>↶</button>
            <button aria-label="Girar cámara a la derecha" onClick={() => cameraAction('right')}>↷</button>
            <button onClick={() => cameraAction('home')}>Centrar</button>
          </div>
          {paused && game.phase === 'running' && <div className="pause-label" role="status">PAUSA · sin compras ni cambios de composición</div>}
          {terminal && <div className="result-overlay"><section className="result-card" aria-label="Resultado de la partida">
            <span className="eyebrow">RESULTADO / MODO ATAQUE</span>
            <h2>{game.phase === 'won' ? 'Ganaste.' : 'La defensa resistió.'}</h2>
            <p>{game.phase === 'won' ? 'La integridad llegó a cero. El caos fue puramente caricaturesco.' : `Terminaste las ${gameRules.budgets.length} oleadas sin agotar la integridad del local.`}</p>
            <div className="result-stats"><span>{game.arrived} llegaron</span><span>{game.stopped} detenidos</span></div>
            <button className="primary" onClick={() => act({ type: 'restart' })}>Volver a jugar</button>
          </section></div>}
        </section>
        <aside className="panel" aria-label="Preparación y seguimiento de oleadas">
          <div className="panel-heading"><span className="eyebrow">MODO ATAQUE / {phaseLabel}</span><h2>Armá el caos.<br />Elegí por dónde.</h2><p>Agotá la integridad del local en hasta {gameRules.budgets.length} oleadas. Seguridad y vallados ya están desplegados.</p></div>
          <div className="game-summary">
            <div><span>OLEADA</span><strong>{game.wave} / {gameRules.budgets.length}</strong></div>
            <div><span>PRESUPUESTO</span><strong>{game.budget}<small> créditos</small></strong></div>
          </div>
          <fieldset disabled={!preparing || !ready || contextLost}>
            <legend>01 / ENTRADA PARA LA PRÓXIMA UNIDAD</legend>
            <div className="route-select">
              {routeOptions.map((option) => <button key={option.id} aria-pressed={route === option.id} onClick={() => setRoute(option.id)}>Ruta {option.name}</button>)}
            </div>
            <p className="hint">{routeOptions[route]!.description}. Las unidades ya agregadas conservan su ruta.</p>
            <legend className="sublegend">02 / COMPOSICIÓN</legend>
            <div className="unit-cards">
              {unitKinds.map((kind) => {
                const stats = unitStats[kind];
                return <div className={`unit-card ${kind}`} key={kind}>
                  <div><strong>{stats.name}</strong><span>{stats.hp} resistencia · {stats.damage} impacto</span><small>{kind === 'basic' ? 'Rápido y económico.' : 'Más lento; soporta más control.'}</small></div>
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
          {preparing && <button className="primary launch-button" disabled={!ready || contextLost || game.plan.length === 0} onClick={() => act({ type: 'launch' })}>Iniciar oleada {game.wave}</button>}
          {game.phase === 'running' && <>
            <div className="live-stats"><span>{game.units.length} en calle</span><span>{game.pending.length} por entrar</span></div>
            <button className="primary launch-button" onClick={() => { setPaused((value) => !value); setMessage(paused ? 'Oleada reanudada.' : 'Pausa para observar. La preparación sigue bloqueada.'); }}>{paused ? 'Reanudar oleada' : 'Pausar oleada'}</button>
          </>}
          {game.phase === 'between-waves' && <div className="wave-result" role="status"><strong>Oleada {game.wave} terminada.</strong><p>Integridad restante: {game.integrity}. Prepará otra composición.</p><button className="primary" onClick={() => act({ type: 'next-wave' })}>Preparar oleada {game.wave + 1}</button></div>}
          {terminal && <button className="primary launch-button" onClick={() => act({ type: 'restart' })}>Reiniciar partida</button>}
          <div className="tactical-note"><strong>Defensa fija</strong><p>{guards.length} guardias, {gameRules.slowFactor * 100}% de velocidad al pasar un vallado. Los anillos muestran alcance; las barras verdes, resistencia.</p></div>
          <fieldset>
            <legend>03 / CÁMARA Y CALIDAD</legend>
            <div className="segmented"><button aria-pressed={tool === 'navigate'} onClick={() => setTool('navigate')}>Explorar</button><button disabled={!preparing} aria-pressed={tool === 'place'} onClick={() => setTool('place')}>Elegir ruta</button></div>
            <p className="hint">{tool === 'navigate' ? 'Arrastrá para desplazar; rueda o dos dedos para zoom. Los botones permiten girar.' : 'Tocá una entrada del mapa. Cámara fija para evitar gestos ambiguos.'}</p>
            <label className="quality-label">Calidad <select value={quality} onChange={(event) => setQuality(event.target.value === 'low' ? 'low' : 'standard')}><option value="standard">Normal</option><option value="low">Baja</option></select></label>
          </fieldset>
          <p className="feedback" role="status">{message}</p>
          <footer className="panel-footer">Sin gore ni daño a civiles. Balance experimental.<br />Abrir el laboratorio, ocultar la pestaña o girar a vertical suspende la partida sin perder progreso.</footer>
        </aside>
      </div>
      <div className="rotate-notice" role={portrait ? 'alert' : undefined}><span aria-hidden="true">↻</span><h2>Giralo y mirá el cruce.</h2><p>Jugá con el celular en horizontal. La partida queda suspendida mientras lo girás.</p></div>
    </main>
  );
}
