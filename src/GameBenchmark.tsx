import { useRef } from 'react';
import type { RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { createCombatMeasurement, recordCombatFrame, summarizeCombat } from './combatBenchmark';
import type { CombatBenchmarkResult } from './combatBenchmark';
import type { GameState } from './game';

type Props = {
  stateRef: RefObject<GameState>;
  quality: 'low' | 'standard';
  audioEnabled: boolean;
  audioVolume: number;
  onProgress: (seconds: number) => void;
  onResult: (result: CombatBenchmarkResult) => void;
  onInterrupted: () => void;
};

export default function GameBenchmark({ stateRef, quality, audioEnabled, audioVolume, onProgress, onResult, onInterrupted }: Props) {
  const { size, gl } = useThree();
  const measurement = useRef(createCombatMeasurement());
  const initial = useRef({
    width: size.width, height: size.height, pixelRatio: gl.getPixelRatio(),
    eventId: stateRef.current.eventId, mode: stateRef.current.mode, quality,
    audioEnabled, audioVolume,
  });
  const progress = useRef(-1);
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    const setup = initial.current;
    const game = stateRef.current;
    const now = performance.now();
    if (size.width !== setup.width || size.height !== setup.height || gl.getPixelRatio() !== setup.pixelRatio
      || quality !== setup.quality || audioEnabled !== setup.audioEnabled || audioVolume !== setup.audioVolume
      || game.eventId !== setup.eventId || game.mode !== setup.mode
      || (measurement.current.wasRunning && measurement.current.previous !== null && now - measurement.current.previous > 1000)) {
      done.current = true;
      onInterrupted();
      return;
    }
    recordCombatFrame(measurement.current, now, game);
    const seconds = Math.floor(measurement.current.warmupSeconds + measurement.current.measuredSeconds);
    if (seconds !== progress.current) {
      progress.current = seconds;
      onProgress(seconds);
    }
    if (measurement.current.measuredSeconds >= 60) {
      done.current = true;
      onResult({
        ...summarizeCombat(measurement.current), ...setup,
        benchmark: 'combat', build: import.meta.env.PROD ? 'production' : 'development',
        camera: 'orthographic', userAgent: navigator.userAgent,
      });
    }
  });
  return null;
}
