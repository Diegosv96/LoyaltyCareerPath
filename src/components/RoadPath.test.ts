import { describe, expect, it } from 'vitest';
import { segmentDots } from './RoadPath.tsx';

describe('segmentDots', () => {
  const base = { left: 0, top: 0 };

  it('reparte los puntos entre el borde inferior de A y el superior de B', () => {
    const a = { left: 0, top: 0, width: 200, bottom: 60 };
    const b = { left: 300, top: 160, width: 200, bottom: 220 };
    const dots = segmentDots(a, b, base);
    expect(dots.length).toBeGreaterThan(3);
    expect(dots[0]!.y).toBeGreaterThan(60);
    expect(dots.at(-1)!.y).toBeLessThan(160);
    expect(Math.abs(dots.at(-1)!.x - 400)).toBeLessThan(5);
  });

  it('separa los puntos a distancia casi constante', () => {
    const a = { left: 0, top: 0, width: 200, bottom: 60 };
    const b = { left: 0, top: 260, width: 200, bottom: 320 };
    const dots = segmentDots(a, b, base);
    const gaps = dots.slice(1).map((p, i) => Math.hypot(p.x - dots[i]!.x, p.y - dots[i]!.y));
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(1);
  });

  it('no dibuja nada si las cajas están pegadas', () => {
    const a = { left: 0, top: 0, width: 200, bottom: 60 };
    const b = { left: 0, top: 62, width: 200, bottom: 120 };
    expect(segmentDots(a, b, base)).toEqual([]);
  });
});
