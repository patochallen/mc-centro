export type EventId = 'classic' | 'football' | 'demonstration' | 'concert';

export const gameEvents = [
  {
    id: 'classic', name: 'Clásico', heading: 'Noche de campeonato.',
    label: 'FESTEJO FUTBOLERO / ESCENA FICTICIA',
    description: 'El corte original: entradas regulares cada 0.6 s, sin cambios de balance.',
    rhythm: 'Regular · una unidad cada 0.6 s',
    groupSize: 1, groupInterval: 0.6, withinGroupInterval: 0.6, routeRotation: 0,
    accent: '#edca7c', background: '#a9c5c5',
  },
  {
    id: 'football', name: 'Fútbol', heading: 'La vuelta al Obelisco.',
    label: 'CELEBRACIÓN DEPORTIVA / ESCENA FICTICIA',
    description: 'Grupos de tres: la concentración puede saturar la cobertura; revisá composición y rutas.',
    rhythm: 'Grupos de tres · 0.12 s entre unidades, un grupo cada 2 s',
    groupSize: 3, groupInterval: 2, withinGroupInterval: 0.12, routeRotation: 0,
    accent: '#f2c56f', background: '#becdb7',
  },
  {
    id: 'demonstration', name: 'Manifestación', heading: 'La plaza no se vacía.',
    label: 'MANIFESTACIÓN GENÉRICA / ESCENA FICTICIA',
    description: 'Presión sostenida: unidades separadas y rutas rotadas. La seguridad tiene más tiempo entre entradas.',
    rhythm: 'Sostenido · una unidad cada 1 s',
    groupSize: 1, groupInterval: 1, withinGroupInterval: 1, routeRotation: 1,
    accent: '#e6a2a4', background: '#c6bdc8',
  },
  {
    id: 'concert', name: 'Recital', heading: 'Un bis en la avenida.',
    label: 'EVENTO MUSICAL GENÉRICO / ESCENA FICTICIA',
    description: 'Pulsos de dos y pausas largas: cambian las ventanas de control y el foco de las rutas.',
    rhythm: 'Pulsos de dos · 0.12 s entre unidades, un pulso cada 3.2 s',
    groupSize: 2, groupInterval: 3.2, withinGroupInterval: 0.12, routeRotation: 2,
    accent: '#bca9ee', background: '#a8b8ce',
  },
] as const;

export function isEventId(value: string): value is EventId {
  return gameEvents.some((event) => event.id === value);
}

export function getGameEvent(id: EventId) {
  const event = gameEvents.find((entry) => entry.id === id);
  if (!event) throw new Error('El evento seleccionado no existe.');
  return event;
}

export function eventSpawnTime(eventId: EventId, index: number) {
  if (!Number.isSafeInteger(index) || index < 0) throw new Error('El índice de entrada no es válido.');
  const event = getGameEvent(eventId);
  return Math.floor(index / event.groupSize) * event.groupInterval
    + (index % event.groupSize) * event.withinGroupInterval;
}
