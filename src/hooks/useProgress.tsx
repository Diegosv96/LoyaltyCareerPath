import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  advanceTo,
  canToggleSubtask,
  completeTopic,
  currentIndex,
  isDone,
  loadProgress,
  saveProgress,
  topicState,
  uncompleteTopic,
  withSubtaskToggled,
  type ProgressMap,
  type TopicState,
} from '../lib/progress.ts';
import { orderedTopics, progressIds, topicIndex } from '../lib/roadmap.ts';
import type { Topic } from '../types.ts';

interface ProgressContextValue {
  progress: ProgressMap;
  isDone: (id: string | number) => boolean;
  stateOf: (topicId: number) => TopicState;
  /** Temas pendientes por delante de este en el path. */
  pendingBefore: (topicId: number) => number;
  complete: (topic: Topic) => void;
  uncomplete: (topic: Topic) => void;
  /** Completa todo lo anterior a este tema para que pase a ser el siguiente. */
  advanceTo: (topic: Topic) => void;
  toggleSubtask: (topic: Topic, subtaskId: string) => void;
  canToggleSubtask: (topic: Topic, subtaskId: string) => boolean;
  reset: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

const storage = typeof window !== 'undefined' ? window.localStorage : undefined;

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<ProgressMap>(() => loadProgress(storage, progressIds));

  useEffect(() => saveProgress(storage, progress), [progress]);

  const value = useMemo<ProgressContextValue>(() => {
    const current = currentIndex(orderedTopics, progress);
    const indexOf = (id: number) => topicIndex.get(id) ?? 0;
    return {
      progress,
      isDone: (id) => isDone(progress, id),
      stateOf: (id) => topicState(indexOf(id), current, isDone(progress, id)),
      pendingBefore: (id) => orderedTopics.slice(0, indexOf(id)).filter((t) => !isDone(progress, t.id)).length,
      complete: (topic) => setProgress((p) => completeTopic(p, topic)),
      uncomplete: (topic) => setProgress((p) => uncompleteTopic(p, topic)),
      advanceTo: (topic) => setProgress((p) => advanceTo(p, orderedTopics, indexOf(topic.id))),
      toggleSubtask: (topic, subtaskId) => setProgress((p) => withSubtaskToggled(p, topic, subtaskId)),
      canToggleSubtask: (topic, subtaskId) => canToggleSubtask(progress, topic, subtaskId),
      reset: () => setProgress({}),
    };
  }, [progress]);

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress debe usarse dentro de <ProgressProvider>.');
  return ctx;
}
