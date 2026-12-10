import { describe, expect, it } from 'vitest';
import { anchors, outside, SIDE, trailDots } from './trail.ts';

describe('anchors', () => {
  const width = 1000;

  it('pasa por el lado interior de cada caja, no por su centro', () => {
    const left = { left: 40, top: 0, right: 460, bottom: 60 };
    const right = { left: 540, top: 120, right: 960, bottom: 180 };
    const [a, b] = anchors([left, right], width);
    expect(a).toEqual({ x: 460 - 420 * SIDE, y: 30 });
    expect(b).toEqual({ x: 540 + 420 * SIDE, y: 150 });
  });

  it('usa el centro en nodos centrados (hito, meta, móvil)', () => {
    const [m] = anchors([{ left: 400, top: 0, right: 600, bottom: 100 }], width);
    expect(m).toEqual({ x: 500, y: 50 });
  });
});

describe('trailDots', () => {
  it('reparte los puntos a distancia casi constante a lo largo de todo el camino', () => {
    const pts = [
      { x: 400, y: 0 },
      { x: 600, y: 150 },
      { x: 420, y: 300 },
      { x: 580, y: 450 },
    ];
    const dots = trailDots(pts, 24).flat();
    const gaps = dots.slice(1).map((p, i) => Math.hypot(p.x - dots[i]!.x, p.y - dots[i]!.y));
    expect(dots.length).toBeGreaterThan(15);
    expect(Math.max(...gaps)).toBeLessThan(24.5);
    expect(Math.min(...gaps)).toBeGreaterThan(22);
  });

  it('devuelve un array por tramo', () => {
    expect(trailDots([{ x: 0, y: 0 }, { x: 0, y: 100 }, { x: 0, y: 200 }], 10)).toHaveLength(2);
  });
});

describe('outside', () => {
  it('descarta los puntos que caen bajo una caja o en su margen', () => {
    const rects = [{ left: 0, top: 0, right: 100, bottom: 50 }];
    expect(outside({ x: 50, y: 25 }, rects, 10)).toBe(false);
    expect(outside({ x: 50, y: 58 }, rects, 10)).toBe(false);
    expect(outside({ x: 50, y: 70 }, rects, 10)).toBe(true);
  });
});
