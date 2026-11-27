import { useCallback, useEffect, useRef, useState } from 'react';
import { advanceGame, applyGameAction, createGame } from './game';
import type { GameAction, GameMode } from './game';

export default function useGame(enabled: boolean, paused: boolean, onLag: () => void, mode: GameMode = 'attack') {
  const [snapshot, setSnapshot] = useState(() => createGame(mode));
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
    let previous: number | null = null;
    let published = 0;
    let remainder = 0;
    let frameId = 0;
    const frame = (now: number) => {
      if (previous === null) {
        previous = published = now;
        frameId = requestAnimationFrame(frame);
        return;
      }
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
