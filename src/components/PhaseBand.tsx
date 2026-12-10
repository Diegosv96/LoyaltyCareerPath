import type { CSSProperties } from 'react';
import { useProgress } from '../hooks/useProgress.tsx';
import { phaseColor, topicIndex } from '../lib/roadmap.ts';
import type { Phase, Topic } from '../types.ts';
import { TopicCard } from './TopicCard.tsx';

interface PhaseBandProps {
  phase: Phase;
  /** Posición de la fase en el roadmap (0-based), para el color */
  index: number;
  label: string;
  openId: number | null;
  onToggle: (topicId: number) => void;
  onCompleted: (topic: Topic) => void;
}

/**
 * Una fase es una franja de fondo de su color, a lo ancho de la página.
 * Sus temas van sobre el camino central, alternando izquierda y derecha.
 */
export function PhaseBand({ phase, index, label, openId, onToggle, onCompleted }: PhaseBandProps) {
  const { isDone } = useProgress();
  const done = phase.topics.filter((t) => isDone(t.id)).length;
  const total = phase.topics.length;

  return (
    <section
      className="band"
      style={{ '--phase': phaseColor(index) } as CSSProperties}
      aria-labelledby={`phase-${phase.id}`}
    >
      <div className="band__inner">
        <header className="band__header">
          <p className="band__label">{label}</p>
          <h2 id={`phase-${phase.id}`} className="band__title">
            {phase.title}
          </h2>
          <p className="band__progress">
            {done === total ? 'Fase completada' : `${done} de ${total} completados`}
          </p>
        </header>

        <ol className="path">
          {phase.topics.map((topic) => {
            const i = topicIndex.get(topic.id) ?? 0;
            return (
              <li key={topic.id} className={`path__item path__item--${i % 2 === 0 ? 'left' : 'right'}`}>
                <span className={`path__dot${isDone(topic.id) ? ' path__dot--done' : ''}`} aria-hidden="true" />
                <TopicCard
                  topic={topic}
                  step={i + 1}
                  isOpen={openId === topic.id}
                  onToggle={onToggle}
                  onCompleted={onCompleted}
                />
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
