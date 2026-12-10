import { useEffect, useRef } from 'react';
import { useProgress } from '../hooks/useProgress.tsx';
import type { Status } from '../lib/progress.ts';
import { describeLink, findTopic, PRIORITY_LABEL, STATUS_LABEL, TYPE_LABEL } from '../lib/roadmap.ts';
import type { Subtask, Topic } from '../types.ts';
import { CloseIcon, ExternalIcon, StatusIcon, TypeIcon } from './Icons.tsx';

interface DetailDrawerProps {
  topic: Topic | null;
  onClose: () => void;
}

const STATUSES: Status[] = ['pending', 'in-progress', 'done', 'skipped'];

function groupByBlock(subtasks: Subtask[]): [string, Subtask[]][] {
  const groups = new Map<string, Subtask[]>();
  for (const s of subtasks) {
    const key = s.block || 'Tareas';
    groups.set(key, [...(groups.get(key) ?? []), s]);
  }
  return [...groups.entries()];
}

function LinkItem({ href }: { href: string }) {
  const { source, title } = describeLink(href);
  return (
    <a className="resource" href={href} target="_blank" rel="noopener noreferrer">
      <span className="resource__source">{source}</span>
      <span className="resource__title">{title}</span>
      <ExternalIcon className="resource__icon" />
      <span className="visually-hidden"> (se abre en una pestaña nueva)</span>
    </a>
  );
}

export function DetailDrawer({ topic, onClose }: DetailDrawerProps) {
  const { getStatus, setStatus, toggleSubtask } = useProgress();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Esc para cerrar y foco atrapado dentro del panel.
  useEffect(() => {
    if (!topic) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const focusables = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('no-scroll');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('no-scroll');
    };
  }, [topic, onClose]);

  if (!topic) return null;

  const found = findTopic(topic.id);
  const topicId = String(topic.id);
  const status = getStatus(topicId);
  const subtasks = topic.subtasks ?? [];
  const subDone = subtasks.filter((s) => getStatus(s.id) === 'done').length;

  return (
    <div className="drawer" role="presentation">
      <div className="drawer__backdrop" onClick={onClose} />
      <div
        ref={panelRef}
        className="drawer__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
      >
        <header className="drawer__header">
          <div>
            {found && (
              <p className="drawer__eyebrow">
                Fase {found.phaseIndex + 1} · {found.phase.title}
              </p>
            )}
            <h2 id="drawer-title" className="drawer__title">
              {topic.title}
            </h2>
          </div>
          <button ref={closeRef} type="button" className="icon-button" onClick={onClose} aria-label="Cerrar">
            <CloseIcon />
          </button>
        </header>

        <div className="drawer__body">
          <div className="chips">
            <span className={`chip chip--${topic.priority}`}>{PRIORITY_LABEL[topic.priority]}</span>
            <span className="chip chip--type">
              <TypeIcon type={topic.type} /> {TYPE_LABEL[topic.type]}
            </span>
          </div>

          {topic.description && <p className="drawer__description">{topic.description}</p>}

          <section className="drawer__section" aria-labelledby="status-heading">
            <h3 id="status-heading">Mi estado</h3>
            <div className="segmented" role="group" aria-labelledby="status-heading">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`segmented__option segmented__option--${s}`}
                  aria-pressed={status === s}
                  onClick={() => setStatus(topicId, s)}
                >
                  <StatusIcon status={s} size={14} />
                  {STATUS_LABEL[s]}
                </button>
              ))}
            </div>
          </section>

          {subtasks.length > 0 && (
            <section className="drawer__section" aria-labelledby="subtasks-heading">
              <h3 id="subtasks-heading">
                {topic.subtasksSource ?? 'Pasos del proyecto'}
                <span className="drawer__count">
                  {subDone}/{subtasks.length}
                </span>
              </h3>
              {groupByBlock(subtasks).map(([block, items]) => (
                <div key={block} className="subtask-group">
                  <h4 className="subtask-group__title">{block}</h4>
                  <ul className="subtasks">
                    {items.map((s) => {
                      const checked = getStatus(s.id) === 'done';
                      return (
                        <li key={s.id} className={checked ? 'subtask subtask--done' : 'subtask'}>
                          <label className="subtask__label">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSubtask(topic, s.id)}
                            />
                            <span>
                              <span className="subtask__step">Paso {s.step}.</span> {s.title}
                            </span>
                          </label>
                          {s.links.map((href) => (
                            <a
                              key={href}
                              className="subtask__link"
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {describeLink(href).source} <ExternalIcon size={12} />
                              <span className="visually-hidden"> (se abre en una pestaña nueva)</span>
                            </a>
                          ))}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </section>
          )}

          {topic.links.length > 0 && (
            <section className="drawer__section" aria-labelledby="links-heading">
              <h3 id="links-heading">Recursos</h3>
              <ul className="resources">
                {topic.links.map((href) => (
                  <li key={href}>
                    <LinkItem href={href} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {topic.links.length === 0 && subtasks.length === 0 && (
            <p className="drawer__note">Este tema todavía no tiene recursos enlazados.</p>
          )}
        </div>
      </div>
    </div>
  );
}
