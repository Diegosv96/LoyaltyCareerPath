import { forwardRef } from 'react';
import { useProgress } from '../hooks/useProgress.tsx';
import { PRIORITY_LABEL, STATUS_LABEL, TYPE_LABEL } from '../lib/roadmap.ts';
import type { Topic } from '../types.ts';
import { StatusIcon, TypeIcon } from './Icons.tsx';

interface TopicNodeProps {
  topic: Topic;
  side: 'left' | 'right';
  onOpen: (topic: Topic, trigger: HTMLElement) => void;
}

export const TopicNode = forwardRef<HTMLButtonElement, TopicNodeProps>(function TopicNode(
  { topic, side, onOpen },
  ref,
) {
  const { getStatus } = useProgress();
  const status = getStatus(String(topic.id));
  const subtasks = topic.subtasks ?? [];
  const subDone = subtasks.filter((s) => getStatus(s.id) === 'done').length;

  return (
    <button
      ref={ref}
      type="button"
      className={`topic topic--${topic.priority} topic--${status} topic--${side}`}
      onClick={(e) => onOpen(topic, e.currentTarget)}
      aria-haspopup="dialog"
    >
      <StatusIcon status={status} className="topic__status" />
      <span className="topic__body">
        <span className="topic__title">{topic.title}</span>
        <span className="topic__meta">
          <TypeIcon type={topic.type} />
          {TYPE_LABEL[topic.type]} · {PRIORITY_LABEL[topic.priority]}
          {subtasks.length > 0 && (
            <span className="topic__subcount">
              {subDone}/{subtasks.length} pasos
            </span>
          )}
        </span>
      </span>
      <span className="visually-hidden">, estado: {STATUS_LABEL[status]}</span>
    </button>
  );
});
