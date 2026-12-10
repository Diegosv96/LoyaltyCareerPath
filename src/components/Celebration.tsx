import { TrophyIllustration } from './Illustrations.tsx';
import { Modal } from './Modal.tsx';

export type CelebrationKind = 'core' | 'all';

const COLORS = ['#1B96FF', '#45C65A', '#FFD34D', '#FF5D2D', '#9050E9', '#FF7EB6'];

// Se genera una vez al cargar el módulo: el confeti es decorativo y no necesita ser distinto en cada render.
const PIECES = Array.from({ length: 90 }, (_, i) => ({
  left: Math.random() * 100,
  delay: Math.random() * 1.2,
  duration: 2.6 + Math.random() * 2,
  rotate: Math.random() * 360,
  color: COLORS[i % COLORS.length],
  round: i % 3 === 0,
}));

function Confetti() {
  const pieces = PIECES;
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          className={p.round ? 'confetti__piece confetti__piece--round' : 'confetti__piece'}
          style={{
            left: `${p.left}%`,
            background: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            rotate: `${p.rotate}deg`,
          }}
        />
      ))}
    </div>
  );
}

interface CelebrationProps {
  kind: CelebrationKind | null;
  onClose: () => void;
  onGoToExtras: () => void;
  /** Porcentaje actual: al alcanzar un hito puede no llegar al 100% o al 150% si quedan Recomendados. */
  percent: number;
}

export function Celebration({ kind, onClose, onGoToExtras, percent }: CelebrationProps) {
  return (
    <Modal open={kind !== null} onClose={onClose} labelledBy="celebration-title" className="modal--celebration">
      {kind && (
        <>
          <Confetti />
          <TrophyIllustration className="celebration__trophy" />
          <p className="celebration__badge">{percent}%</p>
          <h2 id="celebration-title" className="modal__title celebration__title">
            {kind === 'all' ? '¡Eres un Loyalty Master!' : '¡Enhorabuena, Loyalty Pro!'}
          </h2>
          <p className="modal__text">
            {kind === 'all'
              ? 'Has completado el path entero, extras incluidos. Puntos, niveles, promociones, APIs y Apex: nada se te resiste. 🏆'
              : 'Has completado el path principal de Loyalty Management.'}
          </p>
          <div className="modal__actions">
            {kind === 'core' ? (
              <>
                <button type="button" className="btn btn--ghost" onClick={onClose}>
                  Cerrar
                </button>
                <button
                  type="button"
                  className="btn btn--gold"
                  onClick={() => {
                    onClose();
                    onGoToExtras();
                  }}
                  autoFocus
                >
                  Ir a los extras
                </button>
              </>
            ) : (
              <button type="button" className="btn btn--gold" onClick={onClose} autoFocus>
                ¡Genial!
              </button>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}
