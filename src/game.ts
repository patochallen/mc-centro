import { pointOnRoute, routes } from './prototype';
import type { Point } from './prototype';
import { eventSpawnTime, getGameEvent } from './events';
import type { EventId } from './events';

export type RouteId = 0 | 1 | 2;
export type UnitKind = 'basic' | 'resistant' | 'support';
export type Phase = 'preparation' | 'running' | 'between-waves' | 'won' | 'lost';
export type GameMode = 'attack' | 'defense';
export type DefenseKind = 'guard' | 'crowd' | 'barrier';
export type GuardKind = Exclude<DefenseKind, 'barrier'>;
export type Guard = {
  id: string; position: Point; kind: GuardKind;
  range: number; damage: number; interval: number; maxTargets: number;
};
export type DeployedDefense = { id: string; kind: DefenseKind };

export const routeOptions: readonly { id: RouteId; name: string; description: string }[] = [
  { id: 0, name: 'A', description: 'Corrientes este · recorrido largo' },
  { id: 1, name: 'B', description: '9 de Julio sur · recorrido medio' },
  { id: 2, name: 'C', description: '9 de Julio norte · recorrido corto' },
];
export const unitStats = {
  basic: { name: 'Básico', cost: 10, hp: 14, speed: 3.1, damage: 8, color: '#e6ac60' },
  resistant: { name: 'Resistente', cost: 20, hp: 40, speed: 2.2, damage: 18, color: '#b999df' },
  support: { name: 'Apoyo', cost: 25, hp: 18, speed: 2.6, damage: 6, color: '#81d1ad' },
} satisfies Record<UnitKind, { name: string; cost: number; hp: number; speed: number; damage: number; color: string }>;
const baseUnitKinds: readonly UnitKind[] = ['basic', 'resistant'];
export const unitKinds: readonly UnitKind[] = [...baseUnitKinds, 'support'];
export const supportRules = { radius: 2, speedMultiplier: 1.2 };
export const crowdRules = { range: 3, damage: 4, interval: 0.8, maxTargets: 3 };

export function getUnitKinds(eventId: EventId) {
  return eventId === 'football' ? unitKinds : baseUnitKinds;
}
export const gameRules = {
  integrity: 100,
  budgets: [80, 90, 100] as const,
  spawnInterval: 0.6,
  slowFactor: 0.45,
  slowRadius: 1.3,
};
export const FIXED_STEP = 1 / 30;

export const guards: readonly Guard[] = [
  { id: 'S1', position: [6, -5.2], kind: 'guard', range: 3, damage: 8, interval: 0.8, maxTargets: 1 },
  { id: 'S2', position: [-6.3, 6], kind: 'guard', range: 3, damage: 8, interval: 0.8, maxTargets: 1 },
  { id: 'S3', position: [-6.3, -10], kind: 'guard', range: 3, damage: 8, interval: 0.8, maxTargets: 1 },
  { id: 'S4', position: [-8, -3.5], kind: 'guard', range: 3, damage: 8, interval: 0.8, maxTargets: 1 },
];
export const slowingBarriers: readonly { route: RouteId; position: Point }[] = [
  { route: 0, position: [6, -3.7] },
  { route: 1, position: [-4.8, 6] },
  { route: 2, position: [-4.8, -10] },
];

export const defenseRules = { initialBudget: 90, reinforcements: [0, 30, 30] as const };
export const defenseStats = {
  guard: { name: 'Seguridad', cost: 30 },
  crowd: { name: 'Control de grupos', cost: 40 },
  barrier: { name: 'Vallado', cost: 10 },
};
export const defenseSlots: readonly { id: string; kind: 'guard' | 'barrier'; position: Point; route: RouteId | null }[] = [
  ...guards.map((guard) => ({ id: guard.id, kind: 'guard' as const, position: guard.position, route: null })),
  ...slowingBarriers.map((barrier, index) => ({
    id: `V${index + 1}`, kind: 'barrier' as const, position: barrier.position, route: barrier.route,
  })),
];
export const defenseWaves: readonly (readonly { kind: UnitKind; route: RouteId }[])[] = [
  [
    { kind: 'basic', route: 0 }, { kind: 'basic', route: 1 }, { kind: 'basic', route: 2 },
    { kind: 'basic', route: 0 }, { kind: 'basic', route: 1 }, { kind: 'basic', route: 2 },
  ],
  [
    { kind: 'resistant', route: 2 }, { kind: 'basic', route: 1 }, { kind: 'basic', route: 0 },
    { kind: 'resistant', route: 1 }, { kind: 'basic', route: 2 }, { kind: 'basic', route: 0 },
    { kind: 'basic', route: 1 }, { kind: 'basic', route: 2 },
  ],
  [
    { kind: 'resistant', route: 0 }, { kind: 'resistant', route: 1 }, { kind: 'resistant', route: 2 },
    { kind: 'basic', route: 0 }, { kind: 'basic', route: 1 }, { kind: 'basic', route: 2 },
    { kind: 'resistant', route: 2 }, { kind: 'basic', route: 1 }, { kind: 'basic', route: 0 },
    { kind: 'basic', route: 2 },
  ],
];

export function getGuards(state: GameState) {
  if (state.mode === 'attack' && state.eventId !== 'football') return guards;
  const active = state.mode === 'attack' ? guards
    : guards.filter((guard) => state.deployed.some((entry) => entry.id === guard.id));
  return active.map((guard): Guard => {
    const crowd = state.mode === 'attack'
      ? state.eventId === 'football' && guard.id === 'S4'
      : state.deployed.some((entry) => entry.id === guard.id && entry.kind === 'crowd');
    return crowd ? { ...guard, ...crowdRules, kind: 'crowd' } : guard;
  });
}

export function getBarriers(state: GameState) {
  return state.mode === 'attack' ? slowingBarriers : slowingBarriers.filter(
    (_, index) => state.deployed.some((entry) => entry.id === `V${index + 1}`),
  );
}

export function getDefenseKinds(eventId: EventId, slot: Pick<typeof defenseSlots[number], 'kind'>): readonly DefenseKind[] {
  if (slot.kind === 'barrier') return ['barrier'];
  return eventId === 'football' ? ['guard', 'crowd'] : ['guard'];
}

const routeLengths = routes.map((route) => route.slice(1).reduce((sum, point, index) => {
  const from = route[index]!;
  return sum + Math.hypot(point[0] - from[0], point[1] - from[1]);
}, 0));

export type PlannedUnit = { id: number; kind: UnitKind; route: RouteId };
export type Unit = PlannedUnit & { progress: number; hp: number };
export type PendingUnit = PlannedUnit & { spawnAt: number };
export type GameState = {
  eventId: EventId;
  mode: GameMode;
  deployed: DeployedDefense[];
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
  guardTargets: number[][];
  arrived: number;
  stopped: number;
};
export type GameAction =
  | { type: 'add'; kind: UnitKind; route: RouteId }
  | { type: 'remove'; id: number }
  | { type: 'deploy'; slotId: string; kind?: DefenseKind }
  | { type: 'withdraw'; slotId: string }
  | { type: 'launch' }
  | { type: 'next-wave' }
  | { type: 'restart'; eventId?: EventId };
export type ActionResult = { state: GameState; error?: string };

export function createGame(mode: GameMode = 'attack', eventId: EventId = 'classic'): GameState {
  getGameEvent(eventId);
  return {
    mode, eventId, deployed: [], phase: 'preparation', wave: 1,
    budget: mode === 'attack' ? gameRules.budgets[0] : defenseRules.initialBudget,
    integrity: gameRules.integrity, plan: [], pending: [], units: [],
    nextId: 1, ticks: 0, guardCooldowns: mode === 'attack' ? guards.map(() => 0) : [],
    guardTargets: mode === 'attack' ? guards.map(() => []) : [], arrived: 0, stopped: 0,
  };
}

export function applyGameAction(state: GameState, action: GameAction): ActionResult {
  if (action.type === 'restart') return { state: createGame(state.mode, action.eventId ?? state.eventId) };
  if (action.type === 'next-wave') {
    if (state.phase !== 'between-waves') return { state, error: 'La oleada todavía no terminó.' };
    const budget = gameRules.budgets[state.wave];
    if (budget === undefined) return { state, error: 'No quedan oleadas disponibles.' };
    const nextBudget = state.mode === 'attack' ? budget
      : state.budget + defenseRules.reinforcements[state.wave]!;
    return {
      state: { ...state, phase: 'preparation', wave: state.wave + 1,
        plan: [], pending: [], units: [], ticks: 0,
        guardCooldowns: getGuards(state).map(() => 0), guardTargets: getGuards(state).map(() => []),
        budget: nextBudget },
    };
  }
  if (state.phase !== 'preparation') {
    return { state, error: 'Solo podés preparar o editar unidades antes de iniciar la oleada.' };
  }
  if (action.type === 'deploy' || action.type === 'withdraw') {
    if (state.mode !== 'defense') return { state, error: 'El despliegue pertenece al modo defensa.' };
    const slot = defenseSlots.find((entry) => entry.id === action.slotId);
    if (!slot) return { state, error: 'La zona de defensa no es válida.' };
    const occupied = state.deployed.find((entry) => entry.id === slot.id);
    if (action.type === 'deploy' && occupied) return { state, error: 'Esa zona ya está ocupada.' };
    if (action.type === 'withdraw' && !occupied) return { state, error: 'No hay una defensa en esa zona.' };
    const kind = action.type === 'withdraw' ? occupied!.kind : action.kind ?? slot.kind;
    if (!getDefenseKinds(state.eventId, slot).includes(kind)) {
      return { state, error: 'Esa defensa no está disponible en esta zona o evento.' };
    }
    const cost = defenseStats[kind].cost;
    if (action.type === 'deploy' && state.budget < cost) return { state, error: 'No alcanza el presupuesto para esa defensa.' };
    const deployed = action.type === 'deploy' ? [...state.deployed, { id: slot.id, kind }]
      : state.deployed.filter((entry) => entry.id !== slot.id);
    const next = { ...state, deployed, budget: state.budget + (action.type === 'deploy' ? -cost : cost) };
    return { state: { ...next, guardCooldowns: getGuards(next).map(() => 0), guardTargets: getGuards(next).map(() => []) } };
  }
  if (state.mode === 'defense') {
    if (action.type !== 'launch') return { state, error: 'La composición atacante es prefijada en defensa.' };
    const wave = getDefenseWave(state);
    const plan = wave.map((unit, index) => ({ ...unit, id: state.nextId + index }));
    return { state: { ...state, phase: 'running', ticks: 0, plan, nextId: state.nextId + plan.length,
      pending: plan.map((unit, index) => ({ ...unit, spawnAt: eventSpawnTime(state.eventId, index) })) } };
  }
  if (action.type === 'add') {
    const stats = unitStats[action.kind];
    if (!stats || !routes[action.route]) return { state, error: 'La unidad o la ruta no es válida.' };
    if (!getUnitKinds(state.eventId).includes(action.kind)) {
      return { state, error: 'Esa unidad no está disponible en este evento.' };
    }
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
    pending: state.plan.map((unit, index) => ({ ...unit, spawnAt: eventSpawnTime(state.eventId, index) })) } };
}

export function getDefenseWave(state: Pick<GameState, 'eventId' | 'wave'>) {
  const rotation = getGameEvent(state.eventId).routeRotation;
  const wave = defenseWaves[state.wave - 1];
  if (!wave) throw new Error('La oleada solicitada no existe.');
  const supportIndex = state.eventId === 'football' && state.wave >= 2
    ? wave.findIndex((unit) => unit.kind === 'basic') : -1;
  return wave.map((unit, index) => ({
    ...unit, kind: index === supportIndex ? 'support' as const : unit.kind,
    route: routeOptions[(unit.route + rotation) % routeOptions.length]!.id,
  }));
}

function distance(a: Point, b: Point) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

export function getSupportedUnitIds(units: readonly Unit[]) {
  if (!units.some((unit) => unit.kind === 'support' && unit.hp > 0)) return new Set<number>();
  const positions = units.map((unit) => ({ unit, position: pointOnRoute(routes[unit.route]!, unit.progress) }));
  const supports = positions.filter(({ unit }) => unit.kind === 'support' && unit.hp > 0);
  return new Set(positions.filter(({ unit, position }) => unit.kind !== 'support' && unit.hp > 0
    && supports.some((source) => distance(position, source.position) <= supportRules.radius))
    .map(({ unit }) => unit.id));
}

function tickGame(state: GameState): GameState {
  const activeGuards = getGuards(state);
  const activeBarriers = getBarriers(state);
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
    guardTargets[index] = [];
    const guard = activeGuards[index]!;
    const targets = units.filter((unit) => unit.hp > 0
      && distance(pointOnRoute(routes[unit.route]!, unit.progress), guard.position) <= guard.range)
      .sort((a, b) => b.progress - a.progress || a.id - b.id).slice(0, guard.maxTargets);
    if (targets.length === 0) return 0;
    for (const target of targets) target.hp -= guard.damage;
    guardTargets[index] = targets.map((target) => target.id);
    return guard.interval;
  });
  const stopped = state.stopped + units.filter((unit) => unit.hp <= 0).length;
  units = units.filter((unit) => unit.hp > 0);
  const supported = getSupportedUnitIds(units);
  let integrity = state.integrity;
  let arrived = state.arrived;
  units = units.filter((unit) => {
    const position = pointOnRoute(routes[unit.route]!, unit.progress);
    const slowed = activeBarriers.some((barrier) => barrier.route === unit.route
      && distance(position, barrier.position) <= gameRules.slowRadius);
    unit.progress = Math.min(1, unit.progress
      + unitStats[unit.kind].speed * (slowed ? gameRules.slowFactor : 1)
      * (supported.has(unit.id) ? supportRules.speedMultiplier : 1) * FIXED_STEP / routeLengths[unit.route]!);
    if (unit.progress < 1) return true;
    integrity = Math.max(0, integrity - unitStats[unit.kind].damage);
    arrived++;
    return false;
  });
  let phase: Phase = 'running';
  if (integrity === 0) phase = state.mode === 'attack' ? 'won' : 'lost';
  else if (pending.length === 0 && units.length === 0) {
    phase = state.wave === gameRules.budgets.length
      ? state.mode === 'attack' ? 'lost' : 'won'
      : 'between-waves';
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
