import { useCallback, useState } from 'react';
import { Celebration, type CelebrationKind } from './components/Celebration.tsx';
import { FlagIcon, ForwardIcon, ResetIcon } from './components/Icons.tsx';
import { LoyaltyIllustration, TrophyIllustration } from './components/Illustrations.tsx';
import { ConfirmDialog, type ConfirmRequest } from './components/Modal.tsx';
import { OverallProgress } from './components/OverallProgress.tsx';
import { PhaseBand } from './components/PhaseBand.tsx';
import { RoadPath, type RoadNode } from './components/RoadPath.tsx';
import { useProgress } from './hooks/useProgress.tsx';
import { isBlocking, milestoneReached, overallPercent } from './lib/progress.ts';
import { coreTopics, extraTopics, isExtraPhase, orderedTopics, phaseColor, roadmap } from './lib/roadmap.ts';
import type { Topic } from './types.ts';

const GOLD = '#DD7A01';

const bands = (() => {
  let phaseNumber = 0;
  let extraNumber = 0;
  return roadmap.phases.map((phase, i) => {
    const extra = isExtraPhase(phase);
    return { phase, i, extra, label: extra ? `Extra ${++extraNumber}` : `Fase ${++phaseNumber}` };
  });
})();
const coreBands = bands.filter((b) => !b.extra);
const extraBands = bands.filter((b) => b.extra);

export default function App() {
  const { progress, isDone, reset, advanceTo, pendingBefore } = useProgress();
  const [openId, setOpenId] = useState<number | null>(null);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [celebration, setCelebration] = useState<CelebrationKind | null>(null);

  const percent = overallPercent(coreTopics, extraTopics, progress);
  // Los hitos se alcanzan al completar los temas por los que pasa el camino (sin contar Recomendados),
  // aunque el porcentaje no llegue al 100% o al 150%. Alcanzarlos no completa nada.
  const coreFinished = milestoneReached(coreTopics, progress);
  const allFinished = milestoneReached(orderedTopics, progress);

  // Felicitación al alcanzar cada hito (no al cargar la página con el progreso ya hecho).
  const reached = allFinished ? 'all' : coreFinished ? 'core' : 'none';
  const [prevReached, setPrevReached] = useState(reached);
  if (reached !== prevReached) {
    setPrevReached(reached);
    if (reached === 'all' && prevReached !== 'all') setCelebration('all');
    else if (reached === 'core' && prevReached === 'none') setCelebration('core');
  }

  const toggle = useCallback((id: number) => setOpenId((prev) => (prev === id ? null : id)), []);

  // Al completar un tema se abre el siguiente paso del camino (el primer tema pendiente que no es Recomendado).
  const onCompleted = useCallback(
    (topic: Topic) => {
      const next = orderedTopics.find((t) => t.id !== topic.id && isBlocking(t) && !isDone(t.id));
      setOpenId(next ? next.id : null);
    },
    [isDone],
  );

  const requestAdvance = (topic: Topic) => {
    const count = pendingBefore(topic.id);
    setConfirm({
      title: `¿Avanzar hasta «${topic.title}»?`,
      message: (
        <>
          Se marcará{count === 1 ? '' : 'n'} como completado{count === 1 ? '' : 's'}{' '}
          <strong>{count === 1 ? 'el tema anterior' : `los ${count} temas anteriores`}</strong> y este pasará a ser tu
          siguiente paso.
        </>
      ),
      confirmLabel: 'Sí, avanzar',
      tone: 'primary',
      icon: <ForwardIcon size={26} />,
      onConfirm: () => {
        advanceTo(topic);
        setOpenId(topic.id);
      },
    });
  };

  const requestReset = () =>
    setConfirm({
      title: '¿Reiniciar el progreso?',
      message: 'Se borrará todo tu avance y volverás al primer tema. Esta acción no se puede deshacer.',
      confirmLabel: 'Sí, reiniciar',
      tone: 'danger',
      icon: <ResetIcon size={26} />,
      onConfirm: () => {
        reset();
        setOpenId(null);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    });

  const goToExtras = () => {
    const first = extraBands[0];
    if (!first) return;
    document.getElementById(`fase-${first.phase.id}`)?.scrollIntoView({ behavior: 'smooth' });
    const firstTopic = first.phase.topics[0];
    if (firstTopic) setOpenId(firstTopic.id);
  };

  // Nodos del camino en orden: temas principales → hito → extras → meta final.
  // Los temas Recomendados quedan fuera: el camino va directamente al siguiente.
  const topicNode = (t: Topic, phaseIndex: number): RoadNode => ({
    key: `topic-${t.id}`,
    color: phaseColor(phaseIndex),
    done: isDone(t.id),
  });
  const roadNodes: RoadNode[] = [
    ...coreBands.flatMap((b) => b.phase.topics.filter(isBlocking).map((t) => topicNode(t, b.i))),
    { key: 'milestone', color: GOLD, done: coreFinished },
    ...extraBands.flatMap((b) => b.phase.topics.filter(isBlocking).map((t) => topicNode(t, b.i))),
    { key: 'finish', color: GOLD, done: allFinished },
  ];

  const renderBand = ({ phase, i, label }: (typeof bands)[number]) => (
    <PhaseBand
      key={phase.id}
      phase={phase}
      index={i}
      label={label}
      openId={openId}
      onToggle={toggle}
      onCompleted={onCompleted}
      onRequestAdvance={requestAdvance}
    />
  );

  return (
    <>
      <a className="skip-link" href="#roadmap">
        Saltar al camino
      </a>

      <header className="hero">
        <div className="hero__inner">
          <div className="hero__text">
            <p className="hero__eyebrow">Nave Loyalty · Path de aprendizaje</p>
            <h1 className="hero__title">Salesforce Loyalty Management</h1>
          </div>
          <LoyaltyIllustration className="hero__art" />
        </div>
      </header>

      <div className="statusbar">
        <div className="statusbar__inner">
          <OverallProgress percent={percent} />
          <button type="button" className="btn btn--icon" onClick={requestReset}>
            <ResetIcon />
            <span className="btn__label">Reiniciar</span>
          </button>
        </div>
      </div>

      <main id="roadmap" className="roadmap">
        <RoadPath nodes={roadNodes} />

        {coreBands.map(renderBand)}

        <section className={`milestone${coreFinished ? ' milestone--done' : ''}`} aria-labelledby="milestone-title">
          <div className="milestone__inner" data-node="milestone">
            <span className="milestone__icon">
              <FlagIcon size={30} />
            </span>
            <h2 id="milestone-title" className="milestone__title">
              {coreFinished ? '¡Loyalty Pro!' : 'Loyalty Pro'}
            </h2>
            <p className="milestone__percent">100%</p>
          </div>
        </section>

        {extraBands.map(renderBand)}

        <section className={`finish${allFinished ? ' finish--done' : ''}`} aria-labelledby="finish-title">
          <div className="finish__inner" data-node="finish">
            <TrophyIllustration className="finish__trophy" dimmed={!allFinished} />
            <h2 id="finish-title" className="finish__title">
              {allFinished ? '¡Loyalty Master!' : 'Loyalty Master'}
            </h2>
            <p className="finish__percent">150%</p>
          </div>
        </section>
      </main>

      <footer className="footer">
        <p>Proyecto no oficial: Salesforce y Trailhead son marcas de Salesforce, Inc.</p>
      </footer>

      <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
      <Celebration kind={celebration} onClose={() => setCelebration(null)} onGoToExtras={goToExtras} percent={percent} />
    </>
  );
}
