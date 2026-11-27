import { describe, expect, it } from 'vitest';
import { pointOnRoute, summarizeFrames } from './prototype';

describe('movimiento visual por rutas', () => {
  it('recorre por distancia, no por cantidad de segmentos', () => {
    expect(pointOnRoute([[0, 0], [2, 0], [2, 6]], 0.5)).toEqual([2, 2]);
  });

  it('limita los extremos y admite segmentos de longitud cero', () => {
    const route = [[0, 0], [0, 0], [4, 0]] as const;
    expect(pointOnRoute(route, -1)).toEqual([0, 0]);
    expect(pointOnRoute(route, 2)).toEqual([4, 0]);
    expect(pointOnRoute([[2, 3], [2, 3]], 0.5)).toEqual([2, 3]);
  });

  it('rechaza rutas incompletas y progreso inválido', () => {
    expect(() => pointOnRoute([[0, 0]], 0)).toThrow();
    expect(() => pointOnRoute([[0, 0], [1, 1]], NaN)).toThrow();
  });
});

describe('resumen del benchmark', () => {
  it('calcula mediana FPS y percentil 95 sin alterar las muestras', () => {
    const samples = [40, 10, 30, 20];
    const summary = summarizeFrames(samples);
    expect(summary.medianFps).toBeCloseTo((50 + 1000 / 30) / 2);
    expect(summary.p95Ms).toBe(40);
    expect(summary.frames).toBe(4);
    expect(samples).toEqual([40, 10, 30, 20]);
  });

  it('usa el rango más cercano para p95', () => {
    const samples = Array.from({ length: 100 }, (_, index) => index + 1);
    expect(summarizeFrames(samples).p95Ms).toBe(95);
  });

  it('rechaza muestras vacías, no finitas o no positivas', () => {
    for (const samples of [[], [0], [-1], [NaN], [Infinity]]) {
      expect(() => summarizeFrames(samples)).toThrow();
    }
  });
});
