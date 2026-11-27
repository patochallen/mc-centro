import { useState } from 'react';
import PlayableGame from './PlayableGame';
import Laboratory from './Laboratory';
import { readVictories, recordVictory } from './victories';
import type { VictoryCounts } from './victories';
import type { EventId } from './events';
import type { GameMode } from './game';
import useGameAudio from './audio';

function loadRecord(): { counts: VictoryCounts | null; error: string | null } {
  try {
    return { counts: readVictories(localStorage), error: null };
  } catch (error) {
    console.error('No se pudo leer el registro local de victorias.', error);
    return { counts: null, error: 'No se pudo leer el registro local de victorias. Los datos no se reemplazaron.' };
  }
}

export default function App() {
  const [screen, setScreen] = useState<'game' | 'defense' | 'lab'>('game');
  const [defenseStarted, setDefenseStarted] = useState(false);
  const [record, setRecord] = useState(loadRecord);
  const audio = useGameAudio();
  const onVictory = (eventId: EventId, mode: GameMode) => {
    try {
      setRecord({ counts: recordVictory(localStorage, eventId, mode), error: null });
    } catch (error) {
      console.error('No se pudo guardar la victoria local.', error);
      setRecord({ counts: null, error: 'Victoria lograda, pero no se pudo guardar el registro local. Los datos previos no se reemplazaron.' });
    }
  };
  return (
    <>
      <nav className="mode-nav" aria-label="Modo de aplicación">
        <button aria-pressed={screen === 'game'} onClick={() => setScreen('game')}>Partida de ataque</button>
        <button aria-pressed={screen === 'defense'} onClick={() => { setDefenseStarted(true); setScreen('defense'); }}>Partida de defensa</button>
        <button aria-pressed={screen === 'lab'} onClick={() => setScreen('lab')}>Laboratorio 3D</button>
        <div className="audio-controls" aria-label="Sonido">
          <button onClick={() => { if (audio.muted) void audio.activate(); else audio.silence(); }}>{audio.muted ? 'Activar sonido' : 'Silenciar'}</button>
          <label>Volumen <input type="range" min="0" max="100" value={Math.round(audio.volume * 100)}
            onChange={(event) => audio.changeVolume(Number(event.target.value) / 100)} /></label>
        </div>
      </nav>
      {audio.error && <div className="storage-error" role="alert">{audio.error}</div>}
      {record.error && <div className="storage-error" role="alert">{record.error}
        <button onClick={() => setRecord(loadRecord())}>Releer registro</button>
      </div>}
      <div hidden={screen !== 'game'}><PlayableGame mode="attack" active={screen === 'game'} counts={record.counts} onVictory={onVictory} onSound={audio.play} onSilence={audio.stop} audioEnabled={!audio.muted && audio.volume > 0} audioVolume={audio.volume} /></div>
      {defenseStarted && <div hidden={screen !== 'defense'}><PlayableGame mode="defense" active={screen === 'defense'} counts={record.counts} onVictory={onVictory} onSound={audio.play} onSilence={audio.stop} audioEnabled={!audio.muted && audio.volume > 0} audioVolume={audio.volume} /></div>}
      {screen === 'lab' && <Laboratory />}
    </>
  );
}
