import { CORE_WEIGHT, MAX_PERCENT } from '../lib/progress.ts';

interface OverallProgressProps {
  percent: number;
  core: { done: number; total: number };
  extra: { done: number; total: number };
}

/** Barra de 0 a 150%: hasta la marca del 100% es el path principal; lo que sigue son los extras. */
export function OverallProgress({ percent, core, extra }: OverallProgressProps) {
  const toWidth = (v: number) => `${(v / MAX_PERCENT) * 100}%`;
  return (
    <div className="overall">
      <div className="overall__head">
        <span className="overall__percent">{percent}%</span>
        <span className="overall__detail">
          Path principal {core.done}/{core.total} · Extras {extra.done}/{extra.total}
        </span>
      </div>
      <div
        className="overall__track"
        role="progressbar"
        aria-label="Progreso total"
        aria-valuemin={0}
        aria-valuemax={MAX_PERCENT}
        aria-valuenow={percent}
        aria-valuetext={`${percent}% (100% al completar el path principal, hasta 150% con los extras)`}
      >
        <div className="overall__fill" style={{ width: toWidth(Math.min(percent, CORE_WEIGHT)) }} />
        <div
          className="overall__fill overall__fill--extra"
          style={{ left: toWidth(CORE_WEIGHT), width: toWidth(Math.max(0, percent - CORE_WEIGHT)) }}
        />
        <span className="overall__mark" style={{ left: toWidth(CORE_WEIGHT) }} aria-hidden="true">
          100%
        </span>
      </div>
    </div>
  );
}
