import { useState } from 'react';
import PlayableGame from './PlayableGame';
import Laboratory from './Laboratory';

export default function App() {
  const [screen, setScreen] = useState<'game' | 'defense' | 'lab'>('game');
  const [defenseStarted, setDefenseStarted] = useState(false);
  return (
    <>
      <nav className="mode-nav" aria-label="Modo de aplicación">
        <button aria-pressed={screen === 'game'} onClick={() => setScreen('game')}>Partida de ataque</button>
        <button aria-pressed={screen === 'defense'} onClick={() => { setDefenseStarted(true); setScreen('defense'); }}>Partida de defensa</button>
        <button aria-pressed={screen === 'lab'} onClick={() => setScreen('lab')}>Laboratorio 3D</button>
      </nav>
      <div hidden={screen !== 'game'}><PlayableGame mode="attack" active={screen === 'game'} /></div>
      {defenseStarted && <div hidden={screen !== 'defense'}><PlayableGame mode="defense" active={screen === 'defense'} /></div>}
      {screen === 'lab' && <Laboratory />}
    </>
  );
}
