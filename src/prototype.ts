export type CameraMode = 'orthographic' | 'perspective';
export type Tool = 'navigate' | 'place';
export type CameraAction = 'home' | 'zoom-in' | 'zoom-out' | 'left' | 'right';
export type Point = readonly [number, number];

export const routes: readonly (readonly Point[])[] = [
  [[-17, -3.7], [-6, -3.7], [5, -3.7], [9, -5]],
  [[4.8, 17], [4.8, 5], [7, -3.7], [9, -5]],
  [[4.8, -17], [4.8, -9], [7, -5], [9, -5]],
];

export const pads = [
  { id: 'A1', position: [-9, -5.5] },
  { id: 'A2', position: [-4.8, -5.5] },
  { id: 'B1', position: [6.8, 9] },
  { id: 'B2', position: [6.8, 4.5] },
  { id: 'C1', position: [6.8, -14] },
  { id: 'C2', position: [6.8, -10] },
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
