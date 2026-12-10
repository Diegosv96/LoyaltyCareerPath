import { useCallback, useState } from 'react';
import { FlagIcon, StateIcon } from './components/Icons.tsx';
import { OverallProgress } from './components/OverallProgress.tsx';
import { PhaseBand } from './components/PhaseBand.tsx';
import { useProgress } from './hooks/useProgress.tsx';
import { countDone, overallPercent } from './lib/progress.ts';
import { coreTopics, extraTopics, isExtraPhase, orderedTopics, roadmap, topicIndex } from './lib/roadmap.ts';
import type { Topic } from './types.ts';

export default function App() {
  const { progress, reset } = useProgress();
  const [openId, setOpenId] = useState<number | null>(null);

  const toggle = useCallback((id: number) => setOpenId((prev) => (prev === id ? null : id)), []);

  // Al completar un tema se abre el siguiente para seguir el camino.
  const onCompleted = useCallback((topic: Topic) => {
    const next = orderedTopics[(topicIndex.get(topic.id) ?? -1) + 1];
    setOpenId(next ? next.id : null);
  }, []);

  const onReset = () => {
    if (window.confirm('¿Seguro que quieres borrar todo tu progreso? No se puede deshacer.')) {
      reset();
      setOpenId(null);
    }
  };

  const core = countDone(coreTopics, progress);
  const extra = countDone(extraTopics, progress);
  const percent = overallPercent(coreTopics, extraTopics, progress);
  const coreFinished = core.done === core.total;

  let phaseNumber = 0;
  let extraNumber = 0;
  const bands = roadmap.phases.map((phase, i) => {
    const extraPhase = isExtraPhase(phase);
    const label = extraPhase ? `Extra ${++extraNumber}` : `Fase ${++phaseNumber}`;
    return { phase, i, extraPhase, label };
  });

  const renderBand = ({ phase, i, label }: (typeof bands)[number]) => (
    <PhaseBand
      key={phase.id}
      phase={phase}
      index={i}
      label={label}
      openId={openId}
      onToggle={toggle}
      onCompleted={onCompleted}
    />
  );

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
            Sigue el camino en orden: cada tema se desbloquea al completar el anterior. Pulsa una caja para ver sus
            recursos y marcarla como completada. Tu progreso se guarda en este navegador.
          </p>
          <ul className="hero__legend">
            <li>
              <StateIcon state="current" size={16} /> Siguiente
            </li>
            <li>
              <StateIcon state="done" size={16} /> Completado
            </li>
            <li>
              <StateIcon state="locked" size={16} /> Bloqueado
            </li>
          </ul>
        </div>
      </header>

      <div className="statusbar">
        <div className="statusbar__inner">
          <OverallProgress percent={percent} core={core} extra={extra} />
          <button type="button" className="btn btn--link btn--danger" onClick={onReset}>
            Reiniciar progreso
          </button>
        </div>
      </div>

      <main id="roadmap">
        {bands.filter((b) => !b.extraPhase).map(renderBand)}

        <section className={`milestone${coreFinished ? ' milestone--done' : ''}`} aria-labelledby="milestone-title">
          <div className="milestone__inner">
            <FlagIcon className="milestone__icon" />
            <div>
              <h2 id="milestone-title" className="milestone__title">
                {coreFinished ? '¡Path principal completado! · 100%' : 'Fin del path principal · 100%'}
              </h2>
              <p className="milestone__text">
                {coreFinished
                  ? 'Ya tienes la formación base de Loyalty Management.'
                  : 'Al llegar aquí tendrás la formación base de Loyalty Management.'}{' '}
                Lo que sigue son <strong>extras opcionales</strong> de desarrollo para hacer más adelante: cada uno suma
                progreso hasta el 150%.
              </p>
            </div>
          </div>
        </section>

        {bands.filter((b) => b.extraPhase).map(renderBand)}

        <div className="finish">
          <span>{percent >= 150 ? '¡150%! Path completo con todos los extras' : 'Meta final · 150%'}</span>
        </div>
      </main>

      <footer className="footer">
        <p>
          Contenido generado desde <code>{roadmap.source}</code>. Proyecto no oficial: Salesforce y Trailhead son marcas
          de Salesforce, Inc.
        </p>
      </footer>
    </>
  );
}
