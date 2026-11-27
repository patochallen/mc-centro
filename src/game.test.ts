import { describe, expect, it } from 'vitest';
import { advanceGame, applyGameAction, createGame, defenseWaves, FIXED_STEP, gameRules, getSupportedUnitIds, guards, unitStats } from './game';
import type { GameAction, GameState, RouteId, Unit, UnitKind } from './game';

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

  describe('piloto de apoyo y control de grupos', () => {
    const length = 22 + Math.hypot(4, 1.3);
    const unit = (id: number, kind: UnitKind, metres: number): Unit => ({
      id, kind, route: 0, hp: unitStats[kind].hp, progress: metres / length,
    });
    const running = (units: Unit[]): GameState => ({
      ...createGame('attack', 'football'), phase: 'running', units, pending: [],
      guardCooldowns: guards.map(() => 100),
    });

    it('limita las compras al piloto, valida puestos y devuelve el coste de la defensa realmente desplegada', () => {
      for (const eventId of ['classic', 'demonstration', 'concert'] as const) {
        expect(applyGameAction(createGame('attack', eventId), { type: 'add', kind: 'support', route: 0 }).error).toBeTruthy();
        expect(applyGameAction(createGame('defense', eventId), { type: 'deploy', slotId: 'S1', kind: 'crowd' }).error).toBeTruthy();
      }
      const attack = act(createGame('attack', 'football'), { type: 'add', kind: 'support', route: 0 });
      expect(attack.budget).toBe(55);
      expect(act(attack, { type: 'remove', id: attack.plan[0]!.id }).budget).toBe(80);
      const initial = createGame('defense', 'football');
      expect(applyGameAction(initial, { type: 'deploy', slotId: 'V1', kind: 'crowd' }).error).toBeTruthy();
      expect(applyGameAction(initial, { type: 'deploy', slotId: 'S1', kind: 'barrier' }).error).toBeTruthy();
      const deployed = act(initial, { type: 'deploy', slotId: 'S1', kind: 'crowd' });
      expect(deployed.budget).toBe(50);
      expect(applyGameAction(deployed, { type: 'deploy', slotId: 'S1' }).error).toBeTruthy();
      const removed = act(deployed, { type: 'withdraw', slotId: 'S1' });
      expect(removed.budget).toBe(90);
      expect(applyGameAction(removed, { type: 'withdraw', slotId: 'S1' }).error).toBeTruthy();
      const launched = act(deployed, { type: 'launch' });
      expect(applyGameAction(launched, { type: 'withdraw', slotId: 'S1' }).error).toBeTruthy();
      const next = act({ ...launched, phase: 'between-waves' }, { type: 'next-wave' });
      expect(next.deployed).toEqual(deployed.deployed);
      expect(act(next, { type: 'withdraw', slotId: 'S1' }).budget).toBe(120);
    });

    it('aplica una sola bonificación radial a básicos/resistentes, sin afectar apoyos ni mantenerla fuera de alcance', () => {
      const units = [unit(1, 'support', 0), unit(2, 'support', 0), unit(3, 'basic', 1), unit(4, 'resistant', 2), unit(5, 'basic', 2.01)];
      expect([...getSupportedUnitIds(units)]).toEqual([3, 4]);
      const next = advanceGame(running(units), FIXED_STEP).state;
      expect(next.units.find((entry) => entry.id === 3)!.progress - units[2]!.progress)
        .toBeCloseTo(3.1 * 1.2 * FIXED_STEP / length);
      expect(next.units[0]!.progress).toBeCloseTo(2.6 * FIXED_STEP / length);
      expect(next.units.find((entry) => entry.id === 5)!.progress - units[4]!.progress)
        .toBeCloseTo(3.1 * FIXED_STEP / length);
      expect(getSupportedUnitIds([unit(1, 'support', 0), unit(3, 'basic', 3)])).toEqual(new Set());
      expect(getSupportedUnitIds([{ ...unit(1, 'support', 0), hp: 0 }, unit(3, 'basic', 1)])).toEqual(new Set());
      expect(getSupportedUnitIds([
        { ...unit(1, 'support', 0), progress: 0.9 },
        { ...unit(2, 'basic', 0), route: 2, progress: 0.85 },
      ])).toEqual(new Set([2]));
    });

    it('combina apoyo y vallado y elimina el efecto en el mismo tick en que detienen al apoyo', () => {
      const support = unit(1, 'support', 11);
      const basic = unit(2, 'basic', 10);
      const boosted = advanceGame(running([support, basic]), FIXED_STEP).state;
      expect(boosted.units[1]!.progress - basic.progress)
        .toBeCloseTo(3.1 * 0.45 * 1.2 * FIXED_STEP / length);
      const fixture = { ...running([{ ...support, hp: 4 }, basic]), guardCooldowns: guards.map(() => 0) };
      const stopped = advanceGame(fixture, FIXED_STEP).state;
      expect(stopped.stopped).toBe(1);
      expect(stopped.units).toHaveLength(1);
      expect(stopped.units[0]!.progress - basic.progress).toBeCloseTo(3.1 * 0.45 * FIXED_STEP / length);
      expect(fixture.units[0]!.hp).toBe(4);
    });

    it('controla hasta tres objetivos vivos en alcance por avance e ID y respeta el intervalo', () => {
      const prepared = act(createGame('defense', 'football'), { type: 'deploy', slotId: 'S1', kind: 'crowd' });
      const fixture = { ...act(prepared, { type: 'launch' }), pending: [], units: [
        unit(8, 'basic', 11), unit(4, 'basic', 11), unit(6, 'basic', 11),
        unit(2, 'basic', 11), unit(1, 'basic', 16), { ...unit(0, 'basic', 11), hp: 0 },
      ] };
      const next = advanceGame(fixture, FIXED_STEP).state;
      expect(next.guardTargets).toEqual([[2, 4, 6]]);
      expect(next.units.map(({ id, hp }) => [id, hp])).toEqual([[8, 14], [4, 10], [6, 10], [2, 10], [1, 14]]);
      const beforePulse = advanceGame(next, 0.8 - FIXED_STEP).state;
      expect(beforePulse.units.find((entry) => entry.id === 4)!.hp).toBe(10);
      const afterPulse = advanceGame(beforePulse, FIXED_STEP).state;
      expect(afterPulse.units.find((entry) => entry.id === 4)!.hp).toBe(6);
    });

    it('mantiene igualdad temporal con apoyo, vallado y control de grupos a 30, 60 y 144 FPS', () => {
      const prepared = act(createGame('defense', 'football'), { type: 'deploy', slotId: 'S1', kind: 'crowd' });
      const run = (fps: number) => {
        let state: GameState = { ...act(prepared, { type: 'launch' }), pending: [], units: [
          unit(1, 'support', 11), unit(2, 'resistant', 10), unit(3, 'basic', 10),
        ] };
        let remainder = 0;
        for (let frame = 0; frame < fps; frame++) ({ state, remainder } = advanceGame(state, 1 / fps, remainder));
        return state;
      };
      expect(run(60)).toEqual(run(30));
      expect(run(144)).toEqual(run(30));
    });

    it('cambia solo S4 en la defensa fija de Fútbol y conserva seguridad individual en los demás eventos', () => {
      for (const eventId of ['classic', 'football', 'demonstration', 'concert'] as const) {
        const fixture = { ...createGame('attack', eventId), phase: 'running' as const, pending: [],
          units: [3, 1, 2].map((id) => ({ ...unit(id, 'basic', 0), progress: 0.9 })) };
        const next = advanceGame(fixture, FIXED_STEP).state;
        expect(next.guardTargets[3]).toEqual(eventId === 'football' ? [1, 2, 3] : [1]);
        expect(next.units.map(({ id, hp }) => [id, hp])).toEqual(eventId === 'football'
          ? [[3, 10], [1, 10], [2, 10]] : [[3, 14], [1, 6], [2, 14]]);
      }
    });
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
      expect(next.deployed).toEqual([{ id: 'S4', kind: 'guard' }]);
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
