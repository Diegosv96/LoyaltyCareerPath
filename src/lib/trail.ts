/**
 * Geometría del camino de puntos: una única curva suave que baja por el centro de la página
 * y pasa por detrás de cada caja por su lado interior (el más cercano al centro).
 * Lógica pura, sin DOM, para poder testearla.
 */

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Distancia desde el borde interior de la caja a la que pasa el camino, en fracción de su ancho. */
export const SIDE = 0.34;
/** Si el centro de la caja está a menos de esta fracción del ancho del contenedor, se considera centrada. */
const CENTERED = 0.08;

/** Punto por el que pasa el camino en cada nodo: a la altura de su centro y por su lado interior. */
export function anchors(rects: Rect[], width: number): Point[] {
  const center = width / 2;
  return rects.map((r) => {
    const w = r.right - r.left;
    const mid = r.left + w / 2;
    const y = (r.top + r.bottom) / 2;
    if (Math.abs(mid - center) < width * CENTERED) return { x: mid, y };
    return { x: mid < center ? r.right - w * SIDE : r.left + w * SIDE, y };
  });
}

function bezier(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return { x: a * p0.x + b * p1.x + c * p2.x + d * p3.x, y: a * p0.y + b * p1.y + c * p2.y + d * p3.y };
}

/** Longitud de los puntos de control, en fracción de la distancia vertical entre anclajes. */
const WAVE = 0.62;

/**
 * Puntos a distancia constante sobre una onda que pasa por todos los anclajes.
 * Cada anclaje es una cresta de la onda (tangente vertical), así el camino corre vertical
 * por detrás de cada caja y serpentea en el hueco entre cajas.
 * Devuelve un array por tramo: el tramo i va del anclaje i al i+1.
 * La distancia se arrastra entre tramos, así la separación es uniforme en todo el camino.
 */
export function trailDots(points: Point[], spacing: number): Point[][] {
  const STEPS = 120;
  const result: Point[][] = [];
  let carry = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const dy = (p2.y - p1.y) * WAVE;
    const c1 = { x: p1.x, y: p1.y + dy };
    const c2 = { x: p2.x, y: p2.y - dy };

    const dots: Point[] = [];
    let prev = p1;
    let travelled = 0;
    let next = carry;
    if (next === 0 && i === 0) dots.push(p1);
    if (next === 0) next = spacing;
    for (let s = 1; s <= STEPS; s++) {
      const cur = bezier(p1, c1, c2, p2, s / STEPS);
      const len = Math.hypot(cur.x - prev.x, cur.y - prev.y);
      while (len > 0 && travelled + len >= next) {
        const t = (next - travelled) / len;
        dots.push({ x: prev.x + (cur.x - prev.x) * t, y: prev.y + (cur.y - prev.y) * t });
        next += spacing;
      }
      travelled += len;
      prev = cur;
    }
    carry = next - travelled;
    result.push(dots);
  }
  return result;
}

/** true si el punto queda fuera de todas las cajas (ampliadas `pad` px). */
export function outside(p: Point, rects: Rect[], pad: number): boolean {
  return rects.every((r) => p.x < r.left - pad || p.x > r.right + pad || p.y < r.top - pad || p.y > r.bottom + pad);
}
