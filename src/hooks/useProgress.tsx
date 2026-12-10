import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  buildExport,
  loadProgress,
  parseImport,
  saveProgress,
  statusOf,
  withSubtaskToggled,
  type ProgressMap,
  type Status,
} from '../lib/progress.ts';
import { progressIds } from '../lib/roadmap.ts';
import type { Topic } from '../types.ts';

interface ProgressContextValue {
  progress: ProgressMap;
  getStatus: (id: string) => Status;
  setStatus: (id: string, status: Status) => void;
  toggleSubtask: (topic: Topic, subtaskId: string) => void;
  reset: () => void;
  exportJson: () => string;
  /** Sustituye el progreso por el del archivo. Lanza un error si no es válido. */
  importJson: (text: string) => number;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

const storage = typeof window !== 'undefined' ? window.localStorage : undefined;

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<ProgressMap>(() => loadProgress(storage, progressIds));

  useEffect(() => saveProgress(storage, progress), [progress]);

  const setStatus = useCallback((id: string, status: Status) => {
    setProgress((prev) => {
      const next = { ...prev };
      if (status === 'pending') delete next[id];
      else next[id] = status;
      return next;
    });
  }, []);

  const toggleSubtask = useCallback((topic: Topic, subtaskId: string) => {
    setProgress((prev) => withSubtaskToggled(prev, topic, subtaskId));
  }, []);

  const value = useMemo<ProgressContextValue>(
    () => ({
      progress,
      getStatus: (id) => statusOf(progress, id),
      setStatus,
      toggleSubtask,
      reset: () => setProgress({}),
      exportJson: () => buildExport(progress),
      importJson: (text) => {
        const imported = parseImport(text, progressIds);
        setProgress(imported);
        return Object.keys(imported).length;
      },
    }),
    [progress, setStatus, toggleSubtask],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress debe usarse dentro de <ProgressProvider>.');
  return ctx;
}
