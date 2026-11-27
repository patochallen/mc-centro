import { describe, expect, it } from 'vitest';
import { cityBuildings, citySurfaces, pointOnRoute, routes, summarizeFrames } from './prototype';
import type { Point } from './prototype';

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

  it('lleva las tres entradas a la vereda del local por superficies transitables, sin atravesar edificios ni jardines', () => {
    const inside = ([x, z]: Point, polygon: readonly Point[]) => {
      let contained = false;
      for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index++) {
        const [ax, az] = polygon[index]!;
        const [bx, bz] = polygon[previous]!;
        if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) contained = !contained;
      }
      return contained;
    };
    const shop = cityBuildings.find((building) => building.shop)!;
    const front = Math.max(...shop.footprint.map(([, z]) => z));
    const xs = shop.footprint.map(([x]) => x);
    for (const route of routes) {
      for (let sample = 0; sample <= 200; sample++) {
        const point = pointOnRoute(route, sample / 200);
        expect(cityBuildings.some((building) => inside(point, building.footprint))).toBe(false);
        expect(citySurfaces.some((surface) => surface.kind !== 'garden' && inside(point, surface.footprint))).toBe(true);
        expect(citySurfaces.some((surface) => surface.kind === 'garden' && inside(point, surface.footprint))).toBe(false);
      }
      const [x, z] = pointOnRoute(route, 1);
      expect(x).toBeGreaterThan(Math.min(...xs));
      expect(x).toBeLessThan(Math.max(...xs));
      expect(z - front).toBeGreaterThan(0);
      expect(z - front).toBeLessThan(1);
    }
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
