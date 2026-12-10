import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { anchors, outside, trailDots, type Point, type Rect } from '../lib/trail.ts';

export interface RoadNode {
  /** Valor del atributo data-node del elemento */
  key: string;
  /** Color del tramo que llega a este nodo */
  color: string;
  done: boolean;
}

interface Segment {
  key: string;
  dots: Point[];
}

/** Radio de cada punto y separación entre centros. */
const DOT = 5.5;
const SPACING = 24;
/** Margen alrededor de cada caja en el que no se dibujan puntos (deja sitio a la pestaña de prioridad). */
const PAD = 12;

/**
 * Camino de puntos que une los nodos en orden (temas, hito y meta), medido sobre el DOM real.
 * Es una única curva sinuosa por el centro de la página que pasa por detrás de cada caja,
 * por su lado interior; los puntos que caen bajo una caja no se dibujan.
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
      const found: { key: string; rect: Rect }[] = [];
      elements.forEach((el, i) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        found.push({
          key: keys[i]!,
          rect: { left: r.left - base.left, top: r.top - base.top, right: r.right - base.left, bottom: r.bottom - base.top },
        });
      });
      const rects = found.map((f) => f.rect);
      const perSegment = trailDots(anchors(rects, root.clientWidth), SPACING);
      const segments = perSegment.map((dots, i) => ({
        key: found[i + 1]!.key,
        dots: dots.filter((p) => outside(p, rects, PAD)),
      }));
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
