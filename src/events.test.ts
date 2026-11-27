import { describe, expect, it } from 'vitest';
import { eventSpawnTime, gameEvents } from './events';
import { advanceGame, applyGameAction, createGame, getDefenseWave, unitStats } from './game';
import type { GameAction, GameState } from './game';

function act(state: GameState, action: GameAction) {
  const result = applyGameAction(state, action);
  if (result.error) throw new Error(result.error);
  return result.state;
}

describe('variación de eventos', () => {
  it('genera entradas regulares, agrupadas, sostenidas y por pulsos con los tiempos anunciados', () => {
    const times = (event: GameState['eventId']) => Array.from({ length: 6 }, (_, index) => eventSpawnTime(event, index));
    expect(times('classic')).toEqual([0, 0.6, 1.2, 1.7999999999999998, 2.4, 3]);
    expect(times('football')).toEqual([0, 0.12, 0.24, 2, 2.12, 2.24]);
    expect(times('demonstration')).toEqual([0, 1, 2, 3, 4, 5]);
    expect(times('concert')).toEqual([0, 0.12, 3.2, 3.3200000000000003, 6.4, 6.5200000000000005]);
  });

  it('aplica los mismos ritmos al plan de ataque y al de defensa', () => {
    for (const event of gameEvents) {
      let attack = createGame('attack', event.id);
      for (let index = 0; index < 4; index++) attack = act(attack, { type: 'add', kind: 'basic', route: 0 });
      attack = act(attack, { type: 'launch' });
      const defense = act(createGame('defense', event.id), { type: 'launch' });
      expect(attack.pending.map((unit) => unit.spawnAt))
        .toEqual(defense.pending.slice(0, 4).map((unit) => unit.spawnAt));
    }
    const grouped = advanceGame(act(createGame('defense', 'football'), { type: 'launch' }), 0.3).state;
    const sustained = advanceGame(act(createGame('defense', 'demonstration'), { type: 'launch' }), 0.3).state;
    expect(grouped.units).toHaveLength(3);
    expect(sustained.units).toHaveLength(1);
  });

  it('rota el foco de rutas de defensa sin alterar cantidad ni tipos', () => {
    const classic = getDefenseWave({ eventId: 'classic', wave: 2 });
    const demonstration = getDefenseWave({ eventId: 'demonstration', wave: 2 });
    const concert = getDefenseWave({ eventId: 'concert', wave: 2 });
    expect(classic[0]!.route).toBe(2);
    expect(demonstration[0]!.route).toBe(0);
    expect(concert[0]!.route).toBe(1);
    expect(demonstration.map((unit) => unit.kind)).toEqual(classic.map((unit) => unit.kind));
    expect(concert.map((unit) => unit.kind)).toEqual(classic.map((unit) => unit.kind));
  });

  it('mantiene el evento al reiniciar y permite cambiarlo solo creando una partida limpia', () => {
    let state = act(createGame('defense', 'concert'), { type: 'deploy', slotId: 'S1' });
    state = act(state, { type: 'launch' });
    expect(act(state, { type: 'restart' })).toEqual(createGame('defense', 'concert'));
    expect(act(state, { type: 'restart', eventId: 'football' })).toEqual(createGame('defense', 'football'));
  });

  it('sustituye un básico por apoyo solo en oleadas 2 y 3 de Fútbol sin cambiar cantidades ni rutas', () => {
    for (const wave of [1, 2, 3]) {
      const original = getDefenseWave({ eventId: 'classic', wave });
      const pilot = getDefenseWave({ eventId: 'football', wave });
      expect(pilot).toHaveLength(original.length);
      expect(pilot.map((unit) => unit.route)).toEqual(original.map((unit) => unit.route));
      expect(pilot.filter((unit) => unit.kind === 'support')).toHaveLength(wave === 1 ? 0 : 1);
      expect(pilot.filter((unit) => unit.kind === 'resistant')).toHaveLength(original.filter((unit) => unit.kind === 'resistant').length);
    }
  });

  it('termina las partidas sin defensa y permite una victoria atacante en cada evento', () => {
    for (const event of gameEvents) {
      let defense = createGame('defense', event.id);
      let attack = createGame('attack', event.id);
      for (let wave = 1; wave <= 3; wave++) {
        if (defense.phase !== 'lost') {
          defense = advanceGame(act(defense, { type: 'launch' }), 60).state;
          expect(defense.phase).not.toBe('running');
          if (defense.phase === 'between-waves') defense = act(defense, { type: 'next-wave' });
        }
        if (attack.phase !== 'won') {
          while (attack.budget >= unitStats.resistant.cost) attack = act(attack, { type: 'add', kind: 'resistant', route: 2 });
          attack = advanceGame(act(attack, { type: 'launch' }), 60).state;
          expect(attack.phase).not.toBe('running');
          if (attack.phase === 'between-waves') attack = act(attack, { type: 'next-wave' });
        }
      }
      expect(defense.phase).toBe('lost');
      expect(attack.phase).toBe('won');
    }
  });
});
