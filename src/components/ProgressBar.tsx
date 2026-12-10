interface ProgressBarProps {
  done: number;
  total: number;
  percent: number;
  label: string;
  variant?: 'light' | 'dark';
}

export function ProgressBar({ done, total, percent, label, variant = 'dark' }: ProgressBarProps) {
  return (
    <div className={`progress progress--${variant}`}>
      <div
        className="progress__track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${done} de ${total} completados (${percent}%)`}
      >
        <div className="progress__fill" style={{ width: `${percent}%` }} />
      </div>
      <span className="progress__text">
        <strong>{percent}%</strong> · {done}/{total}
      </span>
    </div>
  );
}
