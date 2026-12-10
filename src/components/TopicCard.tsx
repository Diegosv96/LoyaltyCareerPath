import { useEffect, useRef } from 'react';
import { useProgress } from '../hooks/useProgress.tsx';
import { describeLink, PRIORITY_LABEL, STATE_LABEL, TYPE_LABEL } from '../lib/roadmap.ts';
import type { Subtask, Topic } from '../types.ts';
import { ChevronIcon, ExternalIcon, StateIcon, TypeIcon } from './Icons.tsx';

interface TopicCardProps {
  topic: Topic;
  /** Número del tema en el path (1-based) */
  step: number;
  isOpen: boolean;
  onToggle: (topicId: number) => void;
  onCompleted: (topic: Topic) => void;
}

function groupByBlock(subtasks: Subtask[]): [string, Subtask[]][] {
  const groups = new Map<string, Subtask[]>();
  for (const s of subtasks) {
    const key = s.block || 'Tareas';
    groups.set(key, [...(groups.get(key) ?? []), s]);
  }
  return [...groups.entries()];
}

const NEW_TAB = <span className="visually-hidden"> (se abre en una pestaña nueva)</span>;

/** Caja de un tema: la cabecera abre y cierra el detalle (recursos, pasos y acciones) dentro de la propia caja. */
export function TopicCard({ topic, step, isOpen, onToggle, onCompleted }: TopicCardProps) {
  const { stateOf, isDone, pendingBefore, complete, uncomplete, advanceTo, toggleSubtask } = useProgress();
  const ref = useRef<HTMLDivElement>(null);
  const state = stateOf(topic.id);
  const subtasks = topic.subtasks ?? [];
  const subDone = subtasks.filter((s) => isDone(s.id)).length;
  const panelId = `topic-panel-${topic.id}`;

  useEffect(() => {
    if (isOpen) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [isOpen]);

  const skipped = state === 'locked' ? pendingBefore(topic.id) : 0;

  return (
    <div
      ref={ref}
      className={`topic topic--${state}${topic.priority === 'optional' ? ' topic--optional' : ''}${isOpen ? ' topic--open' : ''}`}
    >
      <button
        type="button"
        className="topic__header"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => onToggle(topic.id)}
      >
        <span className="topic__step" aria-hidden="true">
          {step}
        </span>
        <span className="topic__body">
          <span className="topic__title">{topic.title}</span>
          <span className="topic__meta">
            <TypeIcon type={topic.type} />
            {TYPE_LABEL[topic.type]}
            {topic.priority === 'recommended' && <> · {PRIORITY_LABEL.recommended}</>}
            {subtasks.length > 0 && (
              <span className="topic__subcount">
                {subDone}/{subtasks.length} pasos
              </span>
            )}
          </span>
        </span>
        <StateIcon state={state} className="topic__state" />
        <span className="visually-hidden">, {STATE_LABEL[state]}</span>
        <ChevronIcon className="topic__chevron" />
      </button>

      {isOpen && (
        <div id={panelId} className="topic__panel">
          {topic.description && <p className="topic__description">{topic.description}</p>}

          {topic.links.length > 0 && (
            <ul className="topic__links">
              {topic.links.map((href) => {
                const { source, title } = describeLink(href);
                return (
                  <li key={href}>
                    <a href={href} target="_blank" rel="noopener noreferrer">
                      <span className="topic__link-source">{source}</span>
                      <span className="topic__link-title">{title}</span>
                      <ExternalIcon />
                      {NEW_TAB}
                    </a>
                  </li>
                );
              })}
            </ul>
          )}

          {subtasks.length > 0 && (
            <div className="subtasks">
              <p className="subtasks__title">
                {topic.subtasksSource ?? 'Pasos'} · {subDone}/{subtasks.length}
              </p>
              {groupByBlock(subtasks).map(([block, items]) => (
                <div key={block} className="subtasks__group">
                  <p className="subtasks__block">{block}</p>
                  <ul>
                    {items.map((s) => {
                      const checked = isDone(s.id);
                      return (
                        <li key={s.id} className={checked ? 'subtask subtask--done' : 'subtask'}>
                          <label>
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={state === 'locked'}
                              onChange={() => toggleSubtask(topic, s.id)}
                            />
                            <span>
                              <strong>{s.step}.</strong> {s.title}
                            </span>
                          </label>
                          {s.links.map((href) => (
                            <a key={href} href={href} target="_blank" rel="noopener noreferrer">
                              {describeLink(href).source} <ExternalIcon size={11} />
                              {NEW_TAB}
                            </a>
                          ))}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {topic.links.length === 0 && subtasks.length === 0 && (
            <p className="topic__note">Este tema todavía no tiene recursos enlazados.</p>
          )}

          <div className="topic__actions">
            {state === 'current' && (
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  complete(topic);
                  onCompleted(topic);
                }}
              >
                Completar
              </button>
            )}
            {state === 'locked' && (
              <>
                <button type="button" className="btn btn--secondary" onClick={() => advanceTo(topic)}>
                  Avanzar hasta aquí
                </button>
                <span className="topic__hint">
                  Marca como completado{skipped === 1 ? '' : 's'} {skipped === 1 ? 'el tema' : `los ${skipped} temas`}{' '}
                  anterior{skipped === 1 ? '' : 'es'}.
                </span>
              </>
            )}
            {state === 'done' && (
              <>
                <span className="topic__done">
                  <StateIcon state="done" size={16} /> Completado
                </span>
                <button type="button" className="btn btn--link" onClick={() => uncomplete(topic)}>
                  Marcar como pendiente
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
