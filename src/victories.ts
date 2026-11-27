import { gameEvents } from './events';
import type { EventId } from './events';
import type { GameMode } from './game';

export const VICTORY_STORAGE_KEY = 'obelisco.victories.v1';
export type VictoryCounts = Record<EventId, Record<GameMode, number>>;
export type VictoryStorage = Pick<Storage, 'getItem' | 'setItem'>;

export function emptyVictories(): VictoryCounts {
  return {
    classic: { attack: 0, defense: 0 },
    football: { attack: 0, defense: 0 },
    demonstration: { attack: 0, defense: 0 },
    concert: { attack: 0, defense: 0 },
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function readVictories(storage: VictoryStorage): VictoryCounts {
  const raw = storage.getItem(VICTORY_STORAGE_KEY);
  if (raw === null) return emptyVictories();
  const data: unknown = JSON.parse(raw);
  if (!isObject(data) || data.version !== 1 || !isObject(data.counts)) {
    throw new Error('El registro local de victorias tiene un formato incompatible.');
  }
  const counts = emptyVictories();
  for (const event of gameEvents) {
    const stored = data.counts[event.id];
    if (!isObject(stored)) throw new Error('El registro local de victorias está incompleto.');
    for (const mode of ['attack', 'defense'] as const) {
      const count = stored[mode];
      if (typeof count !== 'number' || !Number.isSafeInteger(count) || count < 0) {
        throw new Error('El registro local contiene una cantidad de victorias inválida.');
      }
      counts[event.id][mode] = count;
    }
  }
  return counts;
}

export function recordVictory(storage: VictoryStorage, eventId: EventId, mode: GameMode): VictoryCounts {
  const counts = readVictories(storage);
  if (counts[eventId][mode] === Number.MAX_SAFE_INTEGER) {
    throw new Error('El contador local alcanzó su máximo permitido.');
  }
  counts[eventId][mode]++;
  storage.setItem(VICTORY_STORAGE_KEY, JSON.stringify({ version: 1, counts }));
  return counts;
}
