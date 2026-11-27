import { describe, expect, it } from 'vitest';
import { createGame } from './game';
import { createCombatMeasurement, recordCombatFrame, summarizeCombat } from './combatBenchmark';

describe('medición de combate real', () => {
  it('excluye preparación, resultado y el primer intervalo al reanudar combate', () => {
    const measurement = createCombatMeasurement();
    const preparation = createGame();
    const running = { ...preparation, phase: 'running' as const };
    recordCombatFrame(measurement, 0, preparation);
    recordCombatFrame(measurement, 100_000, running);
    for (let second = 1; second <= 7; second++) recordCombatFrame(measurement, 100_000 + second * 1000, running);
    expect(measurement.warmupSeconds).toBe(5);
    expect(measurement.measuredSeconds).toBe(2);
    recordCombatFrame(measurement, 108_000, { ...running, phase: 'won' });
    recordCombatFrame(measurement, 600_000, preparation);
    recordCombatFrame(measurement, 700_000, running);
    expect(measurement.measuredSeconds).toBe(2);
    expect(measurement.segments).toBe(2);
  });

  it('no acepta una muestra incompleta y termina exactamente a los 60 segundos', () => {
    const measurement = createCombatMeasurement();
    const game = { ...createGame('defense'), phase: 'running' as const,
      deployed: [{ id: 'S1', kind: 'guard' as const }, { id: 'S2', kind: 'guard' as const }, { id: 'V1', kind: 'barrier' as const }],
      units: [{ id: 1, kind: 'basic' as const, route: 0 as const, progress: 0.2, hp: 14 }] };
    expect(() => summarizeCombat(measurement)).toThrow('60 segundos');
    for (let second = 0; second <= 66; second++) recordCombatFrame(measurement, second * 1000, game);
    expect(summarizeCombat(measurement)).toMatchObject({
      measuredSeconds: 60, warmupSeconds: 5, frames: 60,
      averageUnits: 1, maxUnits: 1, maxGuards: 2, maxBarriers: 1, combatSegments: 1,
    });
  });

  it('rechaza marcas de tiempo inválidas sin producir un resultado exitoso', () => {
    const measurement = createCombatMeasurement();
    const game = createGame();
    recordCombatFrame(measurement, 100, game);
    expect(() => recordCombatFrame(measurement, 99, game)).toThrow('monotónico');
    expect(() => recordCombatFrame(measurement, Number.NaN, game)).toThrow('finito');
  });
});
