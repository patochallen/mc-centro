export type CameraMode = 'orthographic' | 'perspective';
export type Tool = 'navigate' | 'place';
export type CameraAction = 'home' | 'zoom-in' | 'zoom-out' | 'left' | 'right';
export type Point = readonly [number, number];

const osmBounds = {
  minlat: -34.604656, minlon: -58.382796,
  maxlat: -34.602952, maxlon: -58.38035,
};
const osmCenterLatitude = (osmBounds.minlat + osmBounds.maxlat) / 2;
const osmCenterLongitude = (osmBounds.minlon + osmBounds.maxlon) / 2;
const longitudeScale = Math.cos(osmCenterLatitude * Math.PI / 180);
export const citySize = {
  width: 62,
  depth: 62 * (osmBounds.maxlat - osmBounds.minlat)
    / ((osmBounds.maxlon - osmBounds.minlon) * longitudeScale),
};
// Local coordinates are centered on the OSM crop, not a surveyed monument position.
const unitsPerLongitudeDegree = citySize.width / (osmBounds.maxlon - osmBounds.minlon);
export const osmTrafficSignalPosition: Point = [
  (-58.3821572 - osmCenterLongitude) * unitsPerLongitudeDegree,
  -(-34.6034825 - osmCenterLatitude) * unitsPerLongitudeDegree / longitudeScale,
];
const northEdge = -citySize.depth / 2;
const southEdge = citySize.depth / 2;
export const citySurfaces: readonly {
  id: string; footprint: readonly Point[]; kind: 'road' | 'pavement' | 'garden'; color: string;
}[] = [
  { id: '9-de-julio', kind: 'road', color: '#50585b', footprint: [
    [-9, northEdge], [8, northEdge], [9, -14], [9.5, -7], [9.6, 1], [10, 8],
    [8, 15], [5, southEdge], [-7, southEdge], [-10, 14], [-11, 6], [-9.5, -2], [-7.4, -6], [-7.8, -10],
  ] },
  { id: 'corrientes', kind: 'road', color: '#50585b', footprint: [
    [-31, -4.3], [-10, -5.4], [0, -4.4], [10, -3.8], [31, -5.8],
    [31, -0.2], [10, 1.2], [0, 1.7], [-10, 0.7], [-31, 1.5],
  ] },
  { id: 'diagonal-noroeste', kind: 'road', color: '#50585b',
    footprint: [[-31, -21], [-28, -21], [-11.4, -8], [-11.4, -5], [-31, -17]] },
  { id: 'diagonal-sureste', kind: 'road', color: '#50585b',
    footprint: [[10, 3], [31, 16], [31, 20], [10, 7]] },
  { id: 'vereda-corrientes-norte', kind: 'pavement', color: '#cfc6b2',
    footprint: [[-8, -5.7], [10, -5.5], [31, -7], [31, -5.8], [10, -3.8], [-8, -5.2]] },
  { id: 'vereda-local', kind: 'pavement', color: '#d4cab5',
    footprint: [[-11, -5.5], [-7.5, -5.5], [-7.5, -3], [-11, -3]] },
  { id: 'vereda-oeste', kind: 'pavement', color: '#d4cab5',
    footprint: [[-6.9, -21], [-6.5, -14], [-6.5, -6], [-6, -6], [-6, -14], [-6.4, -21]] },
  { id: 'vereda-suroeste', kind: 'pavement', color: '#d4cab5',
    footprint: [[-7, 3], [-7, 12], [-5.8, 21], [-5.3, 21], [-6.5, 12], [-6.5, 3]] },
  { id: 'plaza-norte', kind: 'pavement', color: '#d7cdb8', footprint: [
    [-2.4, -5.5], [-3.2, -7], [-3, -11], [-1.6, -16], [0, -21],
    [1.8, -16], [3.8, -11], [3.8, -7], [2.5, -5.5],
  ] },
  { id: 'plaza-obelisco', kind: 'pavement', color: '#d7cdb8', footprint: [
    [-2.5, -1.1], [2.5, -1.1], [2.7, 2.5], [4, 5], [3.5, 7.4],
    [2, 9], [-1.7, 9], [-3.3, 7], [-3.5, 4], [-2.7, 2.5],
  ] },
  { id: 'plaza-sur', kind: 'pavement', color: '#d7cdb8',
    footprint: [[-3.3, 7], [3.5, 7.4], [4, 9], [2.2, 15], [0.5, 21], [-1.2, 12]] },
  { id: 'jardin-norte', kind: 'garden', color: '#819567',
    footprint: [[-2.3, -11], [-1.3, -15.7], [0, -19.5], [1.3, -15.7], [3, -11]] },
  { id: 'jardin-sur', kind: 'garden', color: '#819567',
    footprint: [[-2.5, 9.5], [3.1, 9.5], [1.7, 14.5], [0.5, 19], [-0.7, 12]] },
];

export const cityBuildings: readonly {
  id: string; footprint: readonly Point[]; height: number; color: string; shop?: boolean;
}[] = [
  { id: 'local', footprint: [[-23, -21], [-10, -21], [-8, -9], [-8, -5.5],
    [-11, -5.5], [-11, -9], [-23, -19]],
    height: 15, color: '#56636b', shop: true },
  { id: 'oeste-norte', footprint: [[-31, -15], [-13, -6.1], [-31, -6.1]],
    height: 11, color: '#c1b9a7' },
  { id: 'oeste-sur', footprint: [[-30, 3], [-12, 3], [-11, 4],
    [-11, 20], [-30, 20]], height: 12, color: '#d2c8b4' },
  { id: 'este-norte', footprint: [[11, -21], [30, -21], [30, -6.8], [12, -5.6], [11, -6.4]],
    height: 14, color: '#b9b3a4' },
  { id: 'este-sur', footprint: [[12, 3], [30, 3], [30, 15], [14, 5]],
    height: 12, color: '#c9beb0' },
  { id: 'fondo-sureste', footprint: [[12, 8.7], [30, 20], [30, 21], [12, 21]],
    height: 10, color: '#afb7b4' },
];

export const routes: readonly (readonly Point[])[] = [
  [[17, -3.7], [6, -3.7], [-5, -3.7], [-9, -5]],
  [[-4.8, 17], [-4.8, 5], [-7, -3.7], [-9, -5]],
  [[-4.8, -17], [-4.8, -9], [-7, -5], [-9, -5]],
];

export const pads = [
  { id: 'A1', position: [9, -5.5] },
  { id: 'A2', position: [4.8, -5.5] },
  { id: 'B1', position: [-6.8, 9] },
  { id: 'B2', position: [-6.8, 4.5] },
  { id: 'C1', position: [-6.8, -14] },
  { id: 'C2', position: [-6.8, -10] },
] satisfies { id: string; position: Point }[];

export function pointOnRoute(route: readonly Point[], progress: number): Point {
  if (route.length < 2 || !Number.isFinite(progress)) {
    throw new Error('La ruta necesita dos puntos y un progreso finito.');
  }
  const lengths = route.slice(1).map((point, index) => {
    const previous = route[index]!;
    return Math.hypot(point[0] - previous[0], point[1] - previous[1]);
  });
  let remaining = Math.max(0, Math.min(1, progress)) * lengths.reduce((sum, length) => sum + length, 0);
  for (let index = 0; index < lengths.length; index++) {
    const length = lengths[index]!;
    if (length === 0) continue;
    if (remaining <= length) {
      const from = route[index]!;
      const to = route[index + 1]!;
      const fraction = remaining / length;
      return [from[0] + (to[0] - from[0]) * fraction, from[1] + (to[1] - from[1]) * fraction];
    }
    remaining -= length;
  }
  return route[route.length - 1]!;
}

export function summarizeFrames(samples: readonly number[]) {
  if (samples.length === 0 || samples.some((sample) => !Number.isFinite(sample) || sample <= 0)) {
    throw new Error('La medición necesita tiempos de frame positivos y finitos.');
  }
  const sorted = [...samples].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const medianFps = sorted.length % 2
    ? 1000 / sorted[middle]!
    : (1000 / sorted[middle - 1]! + 1000 / sorted[middle]!) / 2;
  return {
    medianFps,
    p95Ms: sorted[Math.ceil(sorted.length * 0.95) - 1]!,
    frames: samples.length,
  };
}

export type FrameSummary = ReturnType<typeof summarizeFrames>;
export type BenchmarkResult = FrameSummary & {
  camera: CameraMode;
  quality: 'low' | 'standard';
  width: number;
  height: number;
  pixelRatio: number;
  userAgent: string;
  measuredSeconds: number;
};
