import { useLayoutEffect, useMemo, useState, type RefObject } from 'react';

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

const ARROW_LENGTH = 13;

/**
 * Camino sinuoso con flechas que une los nodos en orden (temas, hito y meta).
 * Mide la posición real de cada [data-node] dentro del contenedor y dibuja curvas en S
 * del borde inferior de un nodo al superior del siguiente.
 */
export function RoadPath({ nodes, containerRef }: { nodes: RoadNode[]; containerRef: RefObject<HTMLElement | null> }) {
  const [geo, setGeo] = useState<{ w: number; h: number; segments: Segment[] }>({ w: 0, h: 0, segments: [] });
  const keysJoined = nodes.map((n) => n.key).join('|');
  const keys = useMemo(() => keysJoined.split('|'), [keysJoined]);

  useLayoutEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const elements = keys.map((k) => root.querySelector<HTMLElement>(`[data-node="${k}"]`));

    const measure = () => {
      const base = root.getBoundingClientRect();
      const segments: Segment[] = [];
      for (let i = 1; i < elements.length; i++) {
        const a = elements[i - 1]?.getBoundingClientRect();
        const b = elements[i]?.getBoundingClientRect();
        if (!a || !b) continue;
        const x1 = a.left + a.width / 2 - base.left;
        const y1 = a.bottom - base.top;
        const x2 = b.left + b.width / 2 - base.left;
        const y2 = b.top - base.top - ARROW_LENGTH;
        const dy = Math.max(18, (y2 - y1) * 0.65);
        segments.push({ key: keys[i]!, d: `M ${x1} ${y1} C ${x1} ${y1 + dy}, ${x2} ${y2 - dy}, ${x2} ${y2}` });
      }
      setGeo({ w: base.width, h: base.height, segments });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    elements.forEach((el) => el && ro.observe(el));
    return () => ro.disconnect();
  }, [keys, containerRef]);

  const colors = [...new Set(nodes.map((n) => n.color))];
  const byKey = new Map(nodes.map((n, i) => [n.key, { node: n, prev: nodes[i - 1] }]));

  return (
    <svg className="road" width={geo.w} height={geo.h} aria-hidden="true">
      <defs>
        {colors.map((c, i) => (
          <marker
            key={c}
            id={`road-arrow-${i}`}
            viewBox="0 0 10 10"
            refX="0"
            refY="5"
            markerWidth="3.2"
            markerHeight="3.2"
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
            markerEnd={`url(#road-arrow-${colors.indexOf(entry.node.color)})`}
          />
        );
      })}
    </svg>
  );
}
