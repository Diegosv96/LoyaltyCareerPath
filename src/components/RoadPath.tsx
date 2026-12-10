import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

export interface RoadNode {
  /** Valor del atributo data-node del elemento */
  key: string;
  /** Color del tramo que llega a este nodo */
  color: string;
  done: boolean;
}

interface Point {
  x: number;
  y: number;
}

interface Segment {
  key: string;
  dots: Point[];
}

interface Box {
  left: number;
  top: number;
  width: number;
  bottom: number;
}

/** Radio de cada punto, separación entre centros y margen libre junto a las cajas. */
const DOT = 5.5;
const SPACING = 26;
const MARGIN = 12;

/** Punto de una curva cúbica de Bézier en t ∈ [0, 1]. */
function bezier(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return { x: a * p0.x + b * p1.x + c * p2.x + d * p3.x, y: a * p0.y + b * p1.y + c * p2.y + d * p3.y };
}

/**
 * Puntos repartidos a distancia constante sobre una curva en S que va del centro inferior de A
 * al centro superior de B. Los puntos de control son verticales: el camino sale y entra recto.
 */
export function segmentDots(a: Box, b: Box, base: Pick<Box, 'left' | 'top'>): Point[] {
  const p0 = { x: a.left + a.width / 2 - base.left, y: a.bottom - base.top };
  const p3 = { x: b.left + b.width / 2 - base.left, y: b.top - base.top };
  const dy = Math.max(16, (p3.y - p0.y) * 0.75);
  const p1 = { x: p0.x, y: p0.y + dy };
  const p2 = { x: p3.x, y: p3.y - dy };

  // Muestreo denso para conocer la longitud acumulada a lo largo de la curva.
  const STEPS = 200;
  const samples: Point[] = [p0];
  const lengths: number[] = [0];
  for (let i = 1; i <= STEPS; i++) {
    const p = bezier(p0, p1, p2, p3, i / STEPS);
    const prev = samples[i - 1]!;
    lengths.push(lengths[i - 1]! + Math.hypot(p.x - prev.x, p.y - prev.y));
    samples.push(p);
  }
  const total = lengths[STEPS]!;
  const usable = total - 2 * MARGIN;
  if (usable <= 0) return [];

  // Ajusta la separación para que el primer y el último punto queden a MARGIN de cada caja.
  const count = Math.max(2, Math.round(usable / SPACING) + 1);
  const gap = usable / (count - 1);
  const dots: Point[] = [];
  let j = 0;
  for (let k = 0; k < count; k++) {
    const target = MARGIN + k * gap;
    while (j < STEPS - 1 && lengths[j + 1]! < target) j++;
    const span = lengths[j + 1]! - lengths[j]! || 1;
    const t = Math.min(1, Math.max(0, (target - lengths[j]!) / span));
    const s0 = samples[j]!;
    const s1 = samples[j + 1]!;
    dots.push({ x: s0.x + (s1.x - s0.x) * t, y: s0.y + (s1.y - s0.y) * t });
  }
  return dots;
}

/**
 * Camino de puntos que une los nodos en orden (temas, hito y meta), medido sobre el DOM real.
 * Se mide sobre el elemento padre del propio SVG: la ref del padre aún no está asignada
 * cuando se ejecuta el useLayoutEffect del hijo.
 */
export function RoadPath({ nodes }: { nodes: RoadNode[] }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [geo, setGeo] = useState<{ w: number; h: number; segments: Segment[] }>({ w: 0, h: 0, segments: [] });
  const keysJoined = nodes.map((n) => n.key).join('|');
  const keys = useMemo(() => keysJoined.split('|'), [keysJoined]);

  useLayoutEffect(() => {
    const root = svgRef.current?.parentElement;
    if (!root) return;
    const elements = keys.map((k) => root.querySelector<HTMLElement>(`[data-node="${k}"]`));
    let frame = 0;

    const measure = () => {
      const base = root.getBoundingClientRect();
      const segments: Segment[] = [];
      for (let i = 1; i < elements.length; i++) {
        const a = elements[i - 1]?.getBoundingClientRect();
        const b = elements[i]?.getBoundingClientRect();
        if (a && b) segments.push({ key: keys[i]!, dots: segmentDots(a, b, base) });
      }
      setGeo({ w: root.clientWidth, h: root.clientHeight, segments });
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };

    measure();
    const ro = new ResizeObserver(schedule);
    ro.observe(root);
    elements.forEach((el) => el && ro.observe(el));
    window.addEventListener('resize', schedule);
    void document.fonts?.ready.then(schedule);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener('resize', schedule);
    };
  }, [keys]);

  const byKey = new Map(nodes.map((n, i) => [n.key, { node: n, prev: nodes[i - 1] }]));

  return (
    <svg ref={svgRef} className="road" width={geo.w} height={geo.h} aria-hidden="true">
      {geo.segments.map((s) => {
        const entry = byKey.get(s.key);
        if (!entry) return null;
        const walked = entry.prev?.done ?? false;
        return (
          <g
            key={s.key}
            className={walked ? 'road__segment road__segment--done' : 'road__segment'}
            style={{ '--road': entry.node.color } as CSSProperties}
          >
            {s.dots.map((p, i) => (
              <circle key={i} className="road__dot" cx={p.x} cy={p.y} r={DOT} />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
