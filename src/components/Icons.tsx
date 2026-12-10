import type { ItemType } from '../types.ts';
import type { Status } from '../lib/progress.ts';

interface IconProps {
  size?: number;
  className?: string;
}

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
});

export function TypeIcon({ type, size = 14, className }: IconProps & { type: ItemType }) {
  switch (type) {
    case 'module': // libro
      return (
        <svg {...base(size)} className={className}>
          <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" />
          <path d="M4 21V5M8 7h7" />
        </svg>
      );
    case 'project': // llave inglesa
      return (
        <svg {...base(size)} className={className}>
          <path d="M14.7 6.3a4 4 0 0 0 5 5L21 13l-8 8-3-3 8-8-1.3-1.3a4 4 0 0 0-5-5z" />
          <path d="M3 21l6-6" />
        </svg>
      );
    case 'docs': // documento
      return (
        <svg {...base(size)} className={className}>
          <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
          <path d="M14 3v6h6M8 13h8M8 17h6" />
        </svg>
      );
  }
}

export function StatusIcon({ status, size = 16, className }: IconProps & { status: Status }) {
  switch (status) {
    case 'done':
      return (
        <svg {...base(size)} className={className}>
          <circle cx="12" cy="12" r="10" fill="currentColor" stroke="none" />
          <path d="M7.5 12.5l3 3 6-6.5" stroke="#fff" strokeWidth={2.5} />
        </svg>
      );
    case 'in-progress':
      return (
        <svg {...base(size)} className={className}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'skipped':
      return (
        <svg {...base(size)} className={className}>
          <circle cx="12" cy="12" r="9" />
          <path d="M8 16L16 8" />
        </svg>
      );
    case 'pending':
      return (
        <svg {...base(size)} className={className}>
          <circle cx="12" cy="12" r="9" />
        </svg>
      );
  }
}

export function ExternalIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </svg>
  );
}

export function CloseIcon({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}
