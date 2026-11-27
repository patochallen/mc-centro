import { useCallback, useEffect, useRef, useState } from 'react';
import { advanceGame, applyGameAction, createGame } from './game';
import type { GameAction } from './game';

export default function useGame(enabled: boolean, paused: boolean, onLag: () => void) {
  const [snapshot, setSnapshot] = useState(createGame);
  const stateRef = useRef(snapshot);

  const dispatch = useCallback((action: GameAction) => {
    const result = applyGameAction(stateRef.current, action);
    if (result.error) return result.error;
    stateRef.current = result.state;
    setSnapshot(result.state);
    return null;
  }, []);

  useEffect(() => {
    if (!enabled || paused || snapshot.phase !== 'running') return;
    let previous = performance.now();
    let published = previous;
    let remainder = 0;
    let frameId = 0;
    const frame = (now: number) => {
      const seconds = (now - previous) / 1000;
      previous = now;
      if (seconds > 1) {
        onLag();
        return;
      }
      const advanced = advanceGame(stateRef.current, seconds, remainder);
      stateRef.current = advanced.state;
      remainder = advanced.remainder;
      if (now - published >= 100 || advanced.state.phase !== 'running') {
        setSnapshot(advanced.state);
        published = now;
      }
      if (advanced.state.phase === 'running') frameId = requestAnimationFrame(frame);
    };
    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, [enabled, paused, snapshot.phase, onLag]);

  return { snapshot, stateRef, dispatch };
}
