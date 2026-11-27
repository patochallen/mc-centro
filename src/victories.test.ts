import { describe, expect, it } from 'vitest';
import { emptyVictories, readVictories, recordVictory, VICTORY_STORAGE_KEY } from './victories';
import type { VictoryStorage } from './victories';

function memoryStorage(): VictoryStorage {
  const entries = new Map<string, string>();
  return { getItem: (key) => entries.get(key) ?? null, setItem: (key, value) => { entries.set(key, value); } };
}

describe('victorias locales', () => {
  it('persiste por evento y modo, y vuelve a leer los datos guardados', () => {
    const storage = memoryStorage();
    expect(readVictories(storage)).toEqual(emptyVictories());
    recordVictory(storage, 'football', 'attack');
    recordVictory(storage, 'concert', 'defense');
    recordVictory(storage, 'football', 'attack');
    const loaded = readVictories(storage);
    expect(loaded.football).toEqual({ attack: 2, defense: 0 });
    expect(loaded.concert).toEqual({ attack: 0, defense: 1 });
    expect(loaded.classic).toEqual({ attack: 0, defense: 0 });
  });

  it('rechaza datos corruptos o incompatibles sin reemplazarlos', () => {
    const storage = memoryStorage();
    const invalid = [
      '{', '{"version":2,"counts":{}}', '{"version":1,"counts":{}}',
      JSON.stringify({ version: 1, counts: { ...emptyVictories(), football: { attack: -1, defense: 0 } } }),
    ];
    for (const value of invalid) {
      storage.setItem(VICTORY_STORAGE_KEY, value);
      expect(() => recordVictory(storage, 'football', 'attack')).toThrow();
      expect(storage.getItem(VICTORY_STORAGE_KEY)).toBe(value);
    }
  });

  it('propaga errores de acceso/escritura, sin devolver un resultado de guardado exitoso', () => {
    const blocked: VictoryStorage = {
      getItem: () => { throw new Error('Acceso bloqueado'); },
      setItem: () => { throw new Error('Escritura bloqueada'); },
    };
    expect(() => readVictories(blocked)).toThrow('Acceso bloqueado');
    expect(() => recordVictory({ getItem: () => null, setItem: blocked.setItem }, 'classic', 'attack'))
      .toThrow('Escritura bloqueada');
  });
});
