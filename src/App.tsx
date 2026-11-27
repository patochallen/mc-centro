import { useState } from 'react';
import AttackGame from './AttackGame';
import Laboratory from './Laboratory';

export default function App() {
  const [screen, setScreen] = useState<'game' | 'lab'>('game');
  return (
    <>
      <nav className="mode-nav" aria-label="Modo de aplicación">
        <button aria-pressed={screen === 'game'} onClick={() => setScreen('game')}>Partida de ataque</button>
        <button aria-pressed={screen === 'lab'} onClick={() => setScreen('lab')}>Laboratorio 3D</button>
      </nav>
      <div hidden={screen !== 'game'}><AttackGame active={screen === 'game'} /></div>
      {screen === 'lab' && <Laboratory />}
    </>
  );
}
