import { pointOnRoute, routes } from './prototype';
import type { Point } from './prototype';

export type RouteId = 0 | 1 | 2;
export type UnitKind = 'basic' | 'resistant';
export type Phase = 'preparation' | 'running' | 'between-waves' | 'won' | 'lost';

export const routeOptions: readonly { id: RouteId; name: string; description: string }[] = [
  { id: 0, name: 'A', description: 'Corrientes oeste · recorrido largo' },
  { id: 1, name: 'B', description: '9 de Julio sur · recorrido medio' },
  { id: 2, name: 'C', description: '9 de Julio norte · recorrido corto' },
];
export const unitStats = {
  basic: { name: 'Básico', cost: 10, hp: 14, speed: 3.1, damage: 8, color: '#e6ac60' },
  resistant: { name: 'Resistente', cost: 20, hp: 40, speed: 2.2, damage: 18, color: '#b999df' },
} satisfies Record<UnitKind, { name: string; cost: number; hp: number; speed: number; damage: number; color: string }>;
export const unitKinds: readonly UnitKind[] = ['basic', 'resistant'];
export const gameRules = {
  integrity: 100,
  budgets: [80, 90, 100] as const,
  spawnInterval: 0.6,
  slowFactor: 0.45,
  slowRadius: 1.3,
};
export const FIXED_STEP = 1 / 30;

export const guards: readonly { id: string; position: Point; range: number; damage: number; interval: number }[] = [
  { id: 'S1', position: [-6, -5.2], range: 3, damage: 8, interval: 0.8 },
  { id: 'S2', position: [6.3, 6], range: 3, damage: 8, interval: 0.8 },
  { id: 'S3', position: [6.3, -10], range: 3, damage: 8, interval: 0.8 },
  { id: 'S4', position: [8, -3.5], range: 3, damage: 8, interval: 0.8 },
];
export const slowingBarriers: readonly { route: RouteId; position: Point }[] = [
  { route: 0, position: [-6, -3.7] },
  { route: 1, position: [4.8, 6] },
  { route: 2, position: [4.8, -10] },
];

const routeLengths = routes.map((route) => route.slice(1).reduce((sum, point, index) => {
  const from = route[index]!;
  return sum + Math.hypot(point[0] - from[0], point[1] - from[1]);
}, 0));

export type PlannedUnit = { id: number; kind: UnitKind; route: RouteId };
export type Unit = PlannedUnit & { progress: number; hp: number };
export type PendingUnit = PlannedUnit & { spawnAt: number };
export type GameState = {
  phase: Phase;
  wave: number;
  budget: number;
  integrity: number;
  plan: PlannedUnit[];
  pending: PendingUnit[];
  units: Unit[];
  nextId: number;
  ticks: number;
  guardCooldowns: number[];
  guardTargets: (number | null)[];
  arrived: number;
  stopped: number;
};
export type GameAction =
  | { type: 'add'; kind: UnitKind; route: RouteId }
  | { type: 'remove'; id: number }
  | { type: 'launch' }
  | { type: 'next-wave' }
  | { type: 'restart' };
export type ActionResult = { state: GameState; error?: string };

export function createGame(): GameState {
  return {
    phase: 'preparation', wave: 1, budget: gameRules.budgets[0],
    integrity: gameRules.integrity, plan: [], pending: [], units: [],
    nextId: 1, ticks: 0, guardCooldowns: guards.map(() => 0),
    guardTargets: guards.map(() => null), arrived: 0, stopped: 0,
  };
}

export function applyGameAction(state: GameState, action: GameAction): ActionResult {
  if (action.type === 'restart') return { state: createGame() };
  if (action.type === 'next-wave') {
    if (state.phase !== 'between-waves') return { state, error: 'La oleada todavía no terminó.' };
    const budget = gameRules.budgets[state.wave];
    if (budget === undefined) return { state, error: 'No quedan oleadas disponibles.' };
    return {
      state: { ...state, phase: 'preparation', wave: state.wave + 1, budget,
        plan: [], pending: [], units: [], ticks: 0,
        guardCooldowns: guards.map(() => 0), guardTargets: guards.map(() => null) },
    };
  }
  if (state.phase !== 'preparation') {
    return { state, error: 'Solo podés preparar o editar unidades antes de iniciar la oleada.' };
  }
  if (action.type === 'add') {
    const stats = unitStats[action.kind];
    if (!stats || !routes[action.route]) return { state, error: 'La unidad o la ruta no es válida.' };
    if (state.budget < stats.cost) return { state, error: 'No alcanza el presupuesto para esa unidad.' };
    return { state: { ...state, budget: state.budget - stats.cost, nextId: state.nextId + 1,
      plan: [...state.plan, { id: state.nextId, kind: action.kind, route: action.route }] } };
  }
  if (action.type === 'remove') {
    const unit = state.plan.find((entry) => entry.id === action.id);
    if (!unit) return { state, error: 'Esa unidad ya no está en la preparación.' };
    return { state: { ...state, budget: state.budget + unitStats[unit.kind].cost,
      plan: state.plan.filter((entry) => entry.id !== action.id) } };
  }
  if (state.plan.length === 0) return { state, error: 'Agregá al menos una unidad antes de iniciar.' };
  return { state: { ...state, phase: 'running', ticks: 0,
    pending: state.plan.map((unit, index) => ({ ...unit, spawnAt: index * gameRules.spawnInterval })) } };
}

function distance(a: Point, b: Point) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function tickGame(state: GameState): GameState {
  const ticks = state.ticks + 1;
  const elapsed = ticks * FIXED_STEP;
  const spawning = state.pending.filter((unit) => unit.spawnAt <= elapsed + 1e-9);
  let units: Unit[] = [
    ...state.units.map((unit) => ({ ...unit })),
    ...spawning.map(({ id, kind, route }) => ({ id, kind, route, progress: 0, hp: unitStats[kind].hp })),
  ];
  const pending = state.pending.slice(spawning.length);
  const guardTargets = [...state.guardTargets];
  const guardCooldowns = state.guardCooldowns.map((cooldown, index) => {
    const remaining = Math.max(0, cooldown - FIXED_STEP);
    if (remaining > 1e-9) return remaining;
    guardTargets[index] = null;
    const guard = guards[index]!;
    const target = units.filter((unit) => unit.hp > 0
      && distance(pointOnRoute(routes[unit.route]!, unit.progress), guard.position) <= guard.range)
      .sort((a, b) => b.progress - a.progress || a.id - b.id)[0];
    if (!target) return 0;
    target.hp -= guard.damage;
    guardTargets[index] = target.id;
    return guard.interval;
  });
  const stopped = state.stopped + units.filter((unit) => unit.hp <= 0).length;
  units = units.filter((unit) => unit.hp > 0);
  let integrity = state.integrity;
  let arrived = state.arrived;
  units = units.filter((unit) => {
    const position = pointOnRoute(routes[unit.route]!, unit.progress);
    const slowed = slowingBarriers.some((barrier) => barrier.route === unit.route
      && distance(position, barrier.position) <= gameRules.slowRadius);
    unit.progress = Math.min(1, unit.progress
      + unitStats[unit.kind].speed * (slowed ? gameRules.slowFactor : 1) * FIXED_STEP / routeLengths[unit.route]!);
    if (unit.progress < 1) return true;
    integrity = Math.max(0, integrity - unitStats[unit.kind].damage);
    arrived++;
    return false;
  });
  let phase: Phase = 'running';
  if (integrity === 0) phase = 'won';
  else if (pending.length === 0 && units.length === 0) {
    phase = state.wave === gameRules.budgets.length ? 'lost' : 'between-waves';
  }
  return { ...state, ticks, units, pending, guardCooldowns, guardTargets, stopped, arrived, integrity, phase };
}

export function advanceGame(state: GameState, seconds: number, remainder = 0) {
  if (!Number.isFinite(seconds) || seconds < 0 || !Number.isFinite(remainder) || remainder < 0 || remainder >= FIXED_STEP) {
    throw new Error('El avance necesita tiempo finito no negativo y un resto menor al paso fijo.');
  }
  if (state.phase !== 'running') return { state, remainder: 0 };
  let remaining = remainder + seconds;
  let next = state;
  while (remaining + 1e-9 >= FIXED_STEP && next.phase === 'running') {
    next = tickGame(next);
    remaining = Math.max(0, remaining - FIXED_STEP);
  }
  return { state: next, remainder: next.phase === 'running' ? remaining : 0 };
}
