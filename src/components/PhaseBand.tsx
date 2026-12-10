import type { CSSProperties } from 'react';
import { phaseColor, topicIndex } from '../lib/roadmap.ts';
import type { Phase, Topic } from '../types.ts';
import { PhaseIcon } from './Illustrations.tsx';
import { TopicCard } from './TopicCard.tsx';

interface PhaseBandProps {
  phase: Phase;
  /** Posición de la fase en el roadmap (0-based), para el color y el icono */
  index: number;
  label: string;
  openId: number | null;
  onToggle: (topicId: number) => void;
  onCompleted: (topic: Topic) => void;
  onRequestAdvance: (topic: Topic) => void;
}

/** Una fase es una franja de fondo de su color; sus temas se reparten en carriles para formar un camino sinuoso. */
export function PhaseBand({ phase, index, label, openId, onToggle, onCompleted, onRequestAdvance }: PhaseBandProps) {
  // El título va en el lado contrario a la primera caja, para que el camino que llega a ella no lo cruce.
  const firstLane = (topicIndex.get(phase.topics[0]?.id ?? -1) ?? 0) % 2;
  return (
    <section
      id={`fase-${phase.id}`}
      className="band"
      style={{ '--phase': phaseColor(index) } as CSSProperties}
      aria-labelledby={`phase-${phase.id}`}
    >
      <div className="band__watermark" aria-hidden="true">
        <PhaseIcon phaseId={phase.id} index={index} size={220} />
      </div>
      <div className="band__inner">
        <header className={`band__header${firstLane === 0 ? ' band__header--right' : ''}`}>
          <span className="band__icon">
            <PhaseIcon phaseId={phase.id} index={index} size={26} />
          </span>
          <span>
            <span className="band__label">{label}</span>
            <h2 id={`phase-${phase.id}`} className="band__title">
              {phase.title}
            </h2>
          </span>
        </header>

        <ol className="path">
          {phase.topics.map((topic) => {
            const i = topicIndex.get(topic.id) ?? 0;
            return (
              <li key={topic.id} className={`path__item path__item--lane-${i % 4}`}>
                <TopicCard
                  topic={topic}
                  step={i + 1}
                  isOpen={openId === topic.id}
                  onToggle={onToggle}
                  onCompleted={onCompleted}
                  onRequestAdvance={onRequestAdvance}
                />
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
