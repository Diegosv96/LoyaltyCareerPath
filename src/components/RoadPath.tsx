import { useLayoutEffect, useMemo, useRef, useState } from 'react';

export interface RoadNode {
  /** Valor del atributo data-node del elemento */
  key: string;
  /** Color del tramo que llega a este nodo */
  color: string;
  done: boolean;
}

interface Segment {
  key: string;
  d: string;
}

/** Longitud de la punta de flecha en px (markerWidth × strokeWidth). */
const STROKE = 2.5;
const ARROW = 4 * STROKE;
const CORNER = 28;
/** Altura, desde el borde superior de la caja, a la que sale la línea (centro de la cabecera). */
const EXIT_Y = 30;

/**
 * Tramo de A a B:
 * - si el centro de B cae fuera de A en horizontal, sale del lateral de A (a la altura de su cabecera),
 *   avanza en horizontal, gira con una esquina redondeada y baja hasta el borde superior de B;
 * - si no, baja en vertical desde el borde inferior de A.
 * Así la línea nunca atraviesa otra caja.
 */
function segmentPath(a: DOMRect, b: DOMRect, base: DOMRect): string {
  const bx = b.left + b.width / 2 - base.left;
  const by = b.top - base.top - ARROW;
  const left = a.left - base.left;
  const right = a.right - base.left;

  if (bx > right || bx < left) {
    const dir = bx > right ? 1 : -1;
    const ax = dir > 0 ? right : left;
    const ay = a.top - base.top + Math.min(EXIT_Y, a.height / 2);
    const r = Math.max(0, Math.min(CORNER, Math.abs(bx - ax), (by - ay) / 2));
    return `M ${ax} ${ay} L ${bx - dir * r} ${ay} Q ${bx} ${ay} ${bx} ${ay + r} L ${bx} ${by}`;
  }

  const x = Math.min(Math.max(bx, left + 16), right - 16);
  return `M ${x} ${a.bottom - base.top} L ${bx} ${by}`;
}

/** Camino con flechas que une los nodos en orden (temas, hito y meta), medido sobre el DOM real. */
/**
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
        if (a && b) segments.push({ key: keys[i]!, d: segmentPath(a, b, base) });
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

  const colors = [...new Set(nodes.map((n) => n.color))];
  const byKey = new Map(nodes.map((n, i) => [n.key, { node: n, prev: nodes[i - 1] }]));

  return (
    <svg ref={svgRef} className="road" width={geo.w} height={geo.h} aria-hidden="true">
      <defs>
        {colors.map((c, i) => (
          <marker
            key={c}
            id={`road-arrow-${i}`}
            viewBox="0 0 10 10"
            refX="0"
            refY="5"
            markerWidth="4"
            markerHeight="4"
            orient="auto"
          >
            <path d="M0 0 L10 5 L0 10 z" fill={c} />
          </marker>
        ))}
      </defs>
      {geo.segments.map((s) => {
        const entry = byKey.get(s.key);
        if (!entry) return null;
        const walked = entry.prev?.done ?? false;
        return (
          <path
            key={s.key}
            d={s.d}
            className={walked ? 'road__segment road__segment--done' : 'road__segment'}
            stroke={entry.node.color}
            strokeWidth={STROKE}
            markerEnd={`url(#road-arrow-${colors.indexOf(entry.node.color)})`}
          />
        );
      })}
    </svg>
  );
}
