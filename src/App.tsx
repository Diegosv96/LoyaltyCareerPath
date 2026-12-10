import { useCallback, useEffect, useRef, useState } from 'react';
import { DetailDrawer } from './components/DetailDrawer.tsx';
import { PhaseSection } from './components/PhaseSection.tsx';
import { ProgressBar } from './components/ProgressBar.tsx';
import { Toolbar } from './components/Toolbar.tsx';
import { useProgress } from './hooks/useProgress.tsx';
import { computeStats } from './lib/progress.ts';
import { allTopics, PRIORITY_ORDER, roadmap } from './lib/roadmap.ts';
import type { Priority, Topic } from './types.ts';

const FILTERS_KEY = 'loyalty-path:filters:v1';

function loadHidden(): Set<Priority> {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(FILTERS_KEY) ?? '[]');
    return new Set(Array.isArray(raw) ? raw.filter((p): p is Priority => PRIORITY_ORDER.includes(p)) : []);
  } catch {
    return new Set();
  }
}

export default function App() {
  const { progress } = useProgress();
  const [hidden, setHidden] = useState<Set<Priority>>(loadHidden);
  const [openTopic, setOpenTopic] = useState<Topic | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(FILTERS_KEY, JSON.stringify([...hidden]));
    } catch {
      /* sin almacenamiento: los filtros solo duran la sesión */
    }
  }, [hidden]);

  const togglePriority = (p: Priority) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(p)) next.delete(p);
      else next.add(p);
      return next;
    });

  const open = useCallback((topic: Topic, trigger: HTMLElement) => {
    triggerRef.current = trigger;
    setOpenTopic(topic);
  }, []);

  const close = useCallback(() => {
    setOpenTopic(null);
    triggerRef.current?.focus();
  }, []);

  const visibleTopics = allTopics.filter((t) => !hidden.has(t.priority));
  const stats = computeStats(visibleTopics, progress);

  return (
    <>
      <a className="skip-link" href="#roadmap">
        Saltar al roadmap
      </a>
      <header className="hero">
        <div className="hero__inner">
          <p className="hero__eyebrow">Nave Loyalty · Path de aprendizaje</p>
          <h1 className="hero__title">Salesforce Loyalty Management</h1>
          <p className="hero__lead">
            Del core de la plataforma a la integración por API: sigue el camino fase a fase, abre cada tema para ver
            sus recursos y marca tu avance. El progreso se guarda en este navegador.
          </p>
          <div className="hero__progress">
            <ProgressBar {...stats} label="Progreso total de los temas visibles" />
            <span className="hero__progress-label">de los temas visibles completados</span>
          </div>
        </div>
      </header>

      <Toolbar hidden={hidden} onTogglePriority={togglePriority} />

      <main id="roadmap" className="roadmap">
        {roadmap.phases.map((phase, i) => (
          <PhaseSection
            key={phase.id}
            phase={phase}
            index={i}
            topics={phase.topics.filter((t) => !hidden.has(t.priority))}
            onOpen={open}
          />
        ))}
        <div className="roadmap__end">
          <span>Meta: listo para proyectos de Loyalty</span>
        </div>
      </main>

      <footer className="footer">
        <p>
          Contenido generado desde <code>{roadmap.source}</code>. Proyecto no oficial: Salesforce y Trailhead son marcas
          de Salesforce, Inc.
        </p>
      </footer>

      <DetailDrawer topic={openTopic} onClose={close} />
    </>
  );
}
