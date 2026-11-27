import { describe, expect, it } from 'vitest';
import { gameSounds } from './audio';
import { createGame } from './game';

describe('señales de audio de partida', () => {
  it('prioriza inicio y resultado, sin repetirlos si la fase no cambia', () => {
    const before = createGame();
    const running = { ...before, phase: 'running' as const };
    expect(gameSounds(before, running)).toEqual(['wave']);
    const won = { ...running, phase: 'won' as const, arrived: 4 };
    expect(gameSounds(running, won)).toEqual(['won']);
    expect(gameSounds(won, won)).toEqual([]);
  });

  it('resume llegadas y detenciones sin emitir un sonido por cada unidad', () => {
    const before = { ...createGame(), phase: 'running' as const };
    expect(gameSounds(before, { ...before, arrived: 4, stopped: 3 })).toEqual(['arrival', 'stop']);
  });

  it('no reproduce resultados anteriores al reiniciar o cambiar evento', () => {
    const previous = { ...createGame(), phase: 'won' as const, arrived: 4 };
    expect(gameSounds(previous, createGame())).toEqual([]);
    expect(gameSounds(previous, createGame('attack', 'concert'))).toEqual([]);
  });
});
