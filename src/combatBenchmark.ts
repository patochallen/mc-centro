import { getBarriers, getGuards } from './game';
import type { GameState } from './game';
import { summarizeFrames } from './prototype';
import type { BenchmarkResult } from './prototype';

export type CombatMeasurement = {
  previous: number | null;
  wasRunning: boolean;
  warmupSeconds: number;
  measuredSeconds: number;
  samples: number[];
  unitsSeconds: number;
  maxUnits: number;
  maxGuards: number;
  maxBarriers: number;
  segments: number;
};

export type CombatBenchmarkResult = BenchmarkResult & {
  benchmark: 'combat';
  build: 'production' | 'development';
  mode: GameState['mode'];
  eventId: GameState['eventId'];
  audioEnabled: boolean;
  audioVolume: number;
  warmupSeconds: number;
  maxUnits: number;
  averageUnits: number;
  maxGuards: number;
  maxBarriers: number;
  combatSegments: number;
};

export function createCombatMeasurement(): CombatMeasurement {
  return {
    previous: null, wasRunning: false, warmupSeconds: 0, measuredSeconds: 0,
    samples: [], unitsSeconds: 0, maxUnits: 0, maxGuards: 0, maxBarriers: 0, segments: 0,
  };
}

export function recordCombatFrame(measurement: CombatMeasurement, now: number, game: GameState) {
  if (!Number.isFinite(now) || (measurement.previous !== null && now < measurement.previous)) {
    throw new Error('El reloj de medición debe ser finito y monotónico.');
  }
  const running = game.phase === 'running';
  const previous = measurement.previous;
  const wasRunning = measurement.wasRunning;
  measurement.previous = now;
  measurement.wasRunning = running;
  if (running && !wasRunning) measurement.segments++;
  if (!running || !wasRunning || previous === null || measurement.measuredSeconds >= 60) return;
  const seconds = (now - previous) / 1000;
  if (seconds === 0) return;
  const warmup = Math.min(seconds, Math.max(0, 5 - measurement.warmupSeconds));
  measurement.warmupSeconds += warmup;
  const measured = Math.min(seconds - warmup, 60 - measurement.measuredSeconds);
  if (measured <= 0) return;
  measurement.measuredSeconds += measured;
  measurement.samples.push(seconds * 1000);
  measurement.unitsSeconds += game.units.length * measured;
  measurement.maxUnits = Math.max(measurement.maxUnits, game.units.length);
  measurement.maxGuards = Math.max(measurement.maxGuards, getGuards(game).length);
  measurement.maxBarriers = Math.max(measurement.maxBarriers, getBarriers(game).length);
}

export function summarizeCombat(measurement: CombatMeasurement) {
  if (measurement.measuredSeconds < 60 || measurement.warmupSeconds < 5) {
    throw new Error('Se requieren 5 segundos de calentamiento y 60 segundos de combate medido.');
  }
  return {
    ...summarizeFrames(measurement.samples),
    warmupSeconds: measurement.warmupSeconds,
    measuredSeconds: measurement.measuredSeconds,
    maxUnits: measurement.maxUnits,
    averageUnits: measurement.unitsSeconds / measurement.measuredSeconds,
    maxGuards: measurement.maxGuards,
    maxBarriers: measurement.maxBarriers,
    combatSegments: measurement.segments,
  };
}
