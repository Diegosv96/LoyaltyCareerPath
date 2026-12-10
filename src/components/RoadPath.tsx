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

/** Ancho de la "carretera" y de su línea central. */
const ROAD = 12;
const LINE = 3;
/** Largo de la punta al final de cada tramo (markerWidth × LINE). */
const TIP = 3 * LINE;

/**
 * Curva en S del borde inferior de A (centro) al borde superior de B (centro).
 * Los puntos de control son verticales, así el camino sale y entra recto en cada caja.
 */
function segmentPath(a: DOMRect, b: DOMRect, base: DOMRect): string {
  const x1 = a.left + a.width / 2 - base.left;
  const y1 = a.bottom - base.top;
  const x2 = b.left + b.width / 2 - base.left;
  const y2 = b.top - base.top - TIP;
  const dy = Math.max(16, (y2 - y1) * 0.75);
  return `M ${x1} ${y1} C ${x1} ${y1 + dy}, ${x2} ${y2 - dy}, ${x2} ${y2}`;
}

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
            id={`road-tip-${i}`}
            viewBox="0 0 10 10"
            refX="1"
            refY="5"
            markerWidth="3"
            markerHeight="3"
            orient="auto"
          >
            <path d="M1 1 L9 5 L1 9" fill="none" stroke={c} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </marker>
        ))}
      </defs>
      {geo.segments.map((s) => {
        const entry = byKey.get(s.key);
        if (!entry) return null;
        const walked = entry.prev?.done ?? false;
        const color = entry.node.color;
        return (
          <g key={s.key} className={walked ? 'road__segment road__segment--done' : 'road__segment'}>
            <path d={s.d} className="road__lane" stroke={color} strokeWidth={ROAD} />
            <path
              d={s.d}
              className="road__line"
              stroke={color}
              strokeWidth={LINE}
              markerEnd={`url(#road-tip-${colors.indexOf(color)})`}
            />
          </g>
        );
      })}
    </svg>
  );
}
