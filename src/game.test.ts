import { describe, expect, it } from 'vitest';
import { advanceGame, applyGameAction, createGame, defenseWaves, FIXED_STEP, gameRules, guards, unitStats } from './game';
import type { GameAction, GameState, RouteId, UnitKind } from './game';

function act(state: GameState, action: GameAction) {
  const result = applyGameAction(state, action);
  if (result.error) throw new Error(result.error);
  return result.state;
}

function prepare(kind: UnitKind, route: RouteId, state = createGame()) {
  let next = state;
  while (next.budget >= unitStats[kind].cost) next = act(next, { type: 'add', kind, route });
  return act(next, { type: 'launch' });
}

describe('preparación y recursos', () => {
  it('cobra, devuelve una sola vez y rechaza gastos excesivos sin cambiar el estado', () => {
    const prepared = act(createGame(), { type: 'add', kind: 'resistant', route: 2 });
    expect(prepared.budget).toBe(60);
    const removed = act(prepared, { type: 'remove', id: prepared.plan[0]!.id });
    expect(removed.budget).toBe(80);
    expect(applyGameAction(removed, { type: 'remove', id: 1 })).toMatchObject({ state: removed, error: expect.any(String) });
    const full = prepare('resistant', 2);
    const noBudget = { ...full, phase: 'preparation' as const };
    expect(applyGameAction(noBudget, { type: 'add', kind: 'basic', route: 0 }).state).toBe(noBudget);
    expect(noBudget.budget).toBe(0);
  });

  it('rechaza oleadas vacías, compras y cambios de oleada durante la acción', () => {
    expect(applyGameAction(createGame(), { type: 'launch' }).error).toBeTruthy();
    const running = prepare('basic', 0);
    for (const action of [
      { type: 'add', kind: 'basic', route: 0 },
      { type: 'remove', id: 1 },
      { type: 'next-wave' },
    ] satisfies GameAction[]) {
      const result = applyGameAction(running, action);
      expect(result.state).toBe(running);
      expect(result.error).toBeTruthy();
    }
  });
});

describe('simulación con paso fijo', () => {
  it('produce el mismo estado con renderizados de 30, 60 y 144 FPS', () => {
    const run = (fps: number) => {
      let state = prepare('resistant', 2);
      let remainder = 0;
      for (let frame = 0; frame < fps * 8; frame++) {
        ({ state, remainder } = advanceGame(state, 1 / fps, remainder));
      }
      return state;
    };
    expect(run(60)).toEqual(run(30));
    expect(run(144)).toEqual(run(30));
  });

  it('ralentiza en un vallado sin cambiar de ruta', () => {
    const state = prepare('resistant', 2);
    const length = 8 + Math.hypot(2.2, 4) + 2;
    const unit = { id: 1, kind: 'resistant' as const, route: 2 as const, hp: 40, progress: 7 / length };
    const fixture = { ...state, units: [unit], pending: [], guardCooldowns: guards.map(() => 100) };
    const next = advanceGame(fixture, FIXED_STEP).state.units[0]!;
    expect(next.route).toBe(2);
    expect(next.progress - unit.progress).toBeCloseTo(unitStats.resistant.speed * gameRules.slowFactor * FIXED_STEP / length);
  });

  it('la seguridad detiene unidades y no daña al local', () => {
    const state = prepare('basic', 2);
    const length = 8 + Math.hypot(2.2, 4) + 2;
    const fixture = { ...state, pending: [], units: [
      { id: 1, kind: 'basic' as const, route: 2 as const, hp: 8, progress: 7 / length },
    ] };
    const next = advanceGame(fixture, FIXED_STEP).state;
    expect(next.units).toHaveLength(0);
    expect(next.stopped).toBe(1);
    expect(next.integrity).toBe(100);
    expect(next.phase).toBe('between-waves');
    expect(fixture.units[0]!.hp).toBe(8);
  });

  it('resuelve llegada, victoria y detiene la simulación terminal', () => {
    const state = prepare('resistant', 2);
    const fixture = { ...state, integrity: 10, pending: [], guardCooldowns: guards.map(() => 100), units: [
      { id: 1, kind: 'resistant' as const, route: 2 as const, hp: 40, progress: 0.9999 },
    ] };
    const next = advanceGame(fixture, FIXED_STEP).state;
    expect(next.phase).toBe('won');
    expect(next.integrity).toBe(0);
    expect(next.arrived).toBe(1);
    expect(advanceGame(next, 10).state).toBe(next);
  });

  it('no avanza durante la preparación y rechaza tiempos inválidos', () => {
    const state = createGame();
    expect(advanceGame(state, 1).state).toBe(state);
    for (const seconds of [-1, NaN, Infinity]) expect(() => advanceGame(state, seconds)).toThrow();
  });
});

describe('partidas completas', () => {
  it('permite ganar con una composición resistente y termina cada oleada', () => {
    let state = createGame();
    for (let wave = 1; wave <= 3; wave++) {
      state = advanceGame(prepare('resistant', 2, state), 60).state;
      expect(state.phase).not.toBe('running');
      if (state.phase === 'won') break;
      if (state.phase === 'between-waves') state = act(state, { type: 'next-wave' });
    }
    expect(state.phase).toBe('won');
  });

  describe('modo defensa', () => {
    it('valida zonas, ocupación, presupuesto y devolución sin duplicación', () => {
      let state = createGame('defense');
      const empty = state;
      expect(applyGameAction(state, { type: 'deploy', slotId: 'X' }).error).toBeTruthy();
      for (const slotId of ['S1', 'S2', 'S3']) state = act(state, { type: 'deploy', slotId });
      expect(state.budget).toBe(0);
      for (const slotId of ['S1', 'S4']) {
        const result = applyGameAction(state, { type: 'deploy', slotId });
        expect(result.state).toBe(state);
        expect(result.error).toBeTruthy();
      }
      state = act(state, { type: 'withdraw', slotId: 'S2' });
      expect(state.budget).toBe(30);
      expect(state.guardCooldowns).toHaveLength(2);
      expect(applyGameAction(state, { type: 'withdraw', slotId: 'S2' }).error).toBeTruthy();
      expect(act(state, { type: 'restart' })).toEqual(empty);
      expect(applyGameAction(createGame(), { type: 'deploy', slotId: 'S1' }).error).toBeTruthy();
    });

    it('lanza la composición prevista y bloquea despliegue y retiro durante la acción', () => {
      const prepared = act(createGame('defense'), { type: 'deploy', slotId: 'V1' });
      const running = act(prepared, { type: 'launch' });
      expect(running.plan.map(({ kind, route }) => ({ kind, route }))).toEqual(defenseWaves[0]);
      for (const action of [
        { type: 'deploy', slotId: 'S1' }, { type: 'withdraw', slotId: 'V1' },
        { type: 'add', kind: 'basic', route: 0 },
      ] satisfies GameAction[]) {
        expect(applyGameAction(running, action)).toMatchObject({ state: running, error: expect.any(String) });
      }
    });

    it('conserva defensas y créditos, suma el refuerzo una sola vez y no repara', () => {
      let state = act(createGame('defense'), { type: 'deploy', slotId: 'S4' });
      state = advanceGame(act(state, { type: 'launch' }), 60).state;
      expect(state.phase).toBe('between-waves');
      const integrity = state.integrity;
      const next = act(state, { type: 'next-wave' });
      expect(next.deployed).toEqual(['S4']);
      expect(next.budget).toBe(90);
      expect(next.integrity).toBe(integrity);
      expect(next.guardCooldowns).toEqual([0]);
      expect(applyGameAction(next, { type: 'next-wave' }).error).toBeTruthy();
    });

    it('permite ganar con un despliegue progresivo y perder sin defensas', () => {
      let defended = createGame('defense');
      for (const slotId of ['S4', 'S3', 'V3', 'V2']) defended = act(defended, { type: 'deploy', slotId });
      for (let wave = 1; wave <= 3; wave++) {
        defended = advanceGame(act(defended, { type: 'launch' }), 60).state;
        expect(defended.phase).toBe(wave === 3 ? 'won' : 'between-waves');
        if (wave < 3) {
          defended = act(defended, { type: 'next-wave' });
          defended = act(defended, { type: 'deploy', slotId: wave === 1 ? 'S2' : 'S1' });
        }
      }
      expect(defended.integrity).toBeGreaterThan(0);
      let empty = createGame('defense');
      for (let wave = 1; wave <= 3; wave++) {
        empty = advanceGame(act(empty, { type: 'launch' }), 60).state;
        if (empty.phase === 'lost') break;
        empty = act(empty, { type: 'next-wave' });
      }
      expect(empty.phase).toBe('lost');
      expect(empty.integrity).toBe(0);
      expect(act(defended, { type: 'restart' })).toEqual(createGame('defense'));
    });

    it('mantiene igualdad temporal en defensa con distintas frecuencias de renderizado', () => {
      const run = (fps: number) => {
        let state = act(createGame('defense'), { type: 'deploy', slotId: 'S4' });
        state = act(state, { type: 'launch' });
        let remainder = 0;
        for (let index = 0; index < fps * 8; index++) ({ state, remainder } = advanceGame(state, 1 / fps, remainder));
        return state;
      };
      expect(run(144)).toEqual(run(30));
    });
  });

  it('permite perder, repone solo el presupuesto de cada fase y reinicia toda la partida', () => {
    let state = createGame();
    for (let wave = 1; wave <= 3; wave++) {
      state = act(state, { type: 'add', kind: 'basic', route: 0 });
      state = advanceGame(act(state, { type: 'launch' }), 60).state;
      if (wave < 3) {
        expect(state.phase).toBe('between-waves');
        const integrity = state.integrity;
        state = act(state, { type: 'next-wave' });
        expect(state.budget).toBe(gameRules.budgets[wave]);
        expect(state.integrity).toBe(integrity);
        expect(state.plan).toHaveLength(0);
      }
    }
    expect(state.phase).toBe('lost');
    expect(act(state, { type: 'restart' })).toEqual(createGame());
  });
});
