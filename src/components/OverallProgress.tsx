import { CORE_WEIGHT, MAX_PERCENT } from '../lib/progress.ts';

/** Barra de 0 a 150%: hasta la marca es el path principal (verde); después, los extras (dorado). */
export function OverallProgress({ percent }: { percent: number }) {
  const toWidth = (v: number) => `${(v / MAX_PERCENT) * 100}%`;
  return (
    <div className="overall">
      <div
        className="overall__track"
        role="progressbar"
        aria-label="Progreso"
        aria-valuemin={0}
        aria-valuemax={MAX_PERCENT}
        aria-valuenow={percent}
        aria-valuetext={`${percent}%`}
      >
        <div className="overall__fill" style={{ width: toWidth(Math.min(percent, CORE_WEIGHT)) }} />
        <div
          className="overall__fill overall__fill--extra"
          style={{ left: toWidth(CORE_WEIGHT), width: toWidth(Math.max(0, percent - CORE_WEIGHT)) }}
        />
        <span className="overall__mark" style={{ left: toWidth(CORE_WEIGHT) }} aria-hidden="true" />
      </div>
      <span className="overall__percent" aria-hidden="true">
        {percent}%
      </span>
    </div>
  );
}
