import { useLayoutEffect, useRef, useState } from 'react';
import { useProgress } from '../hooks/useProgress.tsx';
import { computeStats } from '../lib/progress.ts';
import type { Phase, Topic } from '../types.ts';
import { ProgressBar } from './ProgressBar.tsx';
import { TopicNode } from './TopicNode.tsx';

interface PhaseSectionProps {
  phase: Phase;
  index: number;
  /** Temas visibles tras aplicar los filtros */
  topics: Topic[];
  onOpen: (topic: Topic, trigger: HTMLElement) => void;
}

interface Connector {
  id: number;
  d: string;
  dashed: boolean;
}

/**
 * Una fase del roadmap: el hito en la línea central y sus temas alternando a izquierda y derecha.
 * Las conexiones hito → tema se dibujan en un SVG midiendo la posición real de las cajas.
 */
export function PhaseSection({ phase, index, topics, onOpen }: PhaseSectionProps) {
  const { progress } = useProgress();
  const stats = computeStats(phase.topics, progress);

  const sectionRef = useRef<HTMLElement>(null);
  const hubRef = useRef<HTMLDivElement>(null);
  const topicRefs = useRef(new Map<number, HTMLButtonElement>());
  const [connectors, setConnectors] = useState<Connector[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const topicKey = topics.map((t) => t.id).join(',');

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const hub = hubRef.current;
    if (!section || !hub) return;

    const measure = () => {
      const s = section.getBoundingClientRect();
      const h = hub.getBoundingClientRect();
      // En móvil (una columna) no se dibujan conexiones.
      if (getComputedStyle(section).getPropertyValue('--layout').trim() === 'stack') {
        setConnectors([]);
        return;
      }
      const hubY = h.top + h.height / 2 - s.top;
      const next: Connector[] = [];
      topics.forEach((topic, i) => {
        const el = topicRefs.current.get(topic.id);
        if (!el) return;
        const r = el.getBoundingClientRect();
        const left = i % 2 === 0;
        const x1 = (left ? h.left : h.right) - s.left;
        const x2 = (left ? r.right : r.left) - s.left;
        const y2 = r.top + r.height / 2 - s.top;
        const mid = (x1 + x2) / 2;
        next.push({
          id: topic.id,
          d: `M ${x1} ${hubY} C ${mid} ${hubY}, ${mid} ${y2}, ${x2} ${y2}`,
          dashed: topic.priority === 'optional' || topic.priority === 'recommended',
        });
      });
      setConnectors(next);
      setSize({ w: s.width, h: s.height });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(section);
    return () => ro.disconnect();
    // topicKey resume los temas visibles; volver a medir solo cuando cambian.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topicKey]);

  const rows = Math.max(1, Math.ceil(topics.length / 2));

  return (
    <section ref={sectionRef} className="phase" aria-labelledby={`phase-${phase.id}`}>
      <svg className="phase__connectors" width={size.w} height={size.h} aria-hidden="true">
        {connectors.map((c) => (
          <path key={c.id} d={c.d} className={c.dashed ? 'connector connector--dashed' : 'connector'} />
        ))}
      </svg>

      <div ref={hubRef} className="phase__hub" style={{ gridRow: `1 / span ${rows}` }}>
        <span className="phase__number">Fase {index + 1}</span>
        <h2 id={`phase-${phase.id}`} className="phase__title">
          {phase.title}
        </h2>
        <ProgressBar {...stats} label={`Progreso de ${phase.title}`} variant="light" />
      </div>

      {topics.map((topic, i) => {
        const side = i % 2 === 0 ? 'left' : 'right';
        return (
          <div
            key={topic.id}
            className={`phase__slot phase__slot--${side}`}
            style={{ gridRow: Math.floor(i / 2) + 1 }}
          >
            <TopicNode
              ref={(el) => {
                if (el) topicRefs.current.set(topic.id, el);
                else topicRefs.current.delete(topic.id);
              }}
              topic={topic}
              side={side}
              onOpen={onOpen}
            />
          </div>
        );
      })}

      {topics.length === 0 && <p className="phase__empty">Todos los temas de esta fase están ocultos por los filtros.</p>}
    </section>
  );
}
