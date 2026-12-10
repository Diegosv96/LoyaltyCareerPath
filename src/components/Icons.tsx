import type { TopicState } from '../lib/progress.ts';
import type { ItemType, Priority } from '../types.ts';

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

export function StateIcon({ state, size = 20, className }: IconProps & { state: TopicState }) {
  switch (state) {
    case 'done':
      return (
        <svg {...base(size)} className={className}>
          <circle cx="12" cy="12" r="10" fill="currentColor" stroke="none" />
          <path d="M7.5 12.5l3 3 6-6.5" stroke="#fff" strokeWidth={2.5} />
        </svg>
      );
    case 'current':
      return (
        <svg {...base(size)} className={className}>
          <circle cx="12" cy="12" r="10" fill="currentColor" stroke="none" />
          <path d="M10 8l5 4-5 4z" fill="#fff" stroke="#fff" strokeWidth={1.5} />
        </svg>
      );
    case 'locked':
      return (
        <svg {...base(size)} className={className}>
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </svg>
      );
  }
}

export function PriorityIcon({ priority, size = 12, className }: IconProps & { priority: Priority }) {
  switch (priority) {
    case 'basic': // bloques: los cimientos
      return (
        <svg {...base(size)} className={className}>
          <path d="M3 20h18M5 20v-5h6v5M13 20v-5h6v5M8 15v-5h8v5" />
        </svg>
      );
    case 'required': // estrella
      return (
        <svg {...base(size)} className={className}>
          <path
            d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"
            fill="currentColor"
          />
        </svg>
      );
    case 'recommended': // pulgar arriba
      return (
        <svg {...base(size)} className={className}>
          <path d="M7 10v11H3V10zM7 10l4-8a2 2 0 0 1 3 2l-1 5h6a2 2 0 0 1 2 2.3l-1.4 7A2 2 0 0 1 17.6 21H7" />
        </svg>
      );
    case 'optional': // más
      return (
        <svg {...base(size)} className={className}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v8M8 12h8" />
        </svg>
      );
  }
}

export function ChevronIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

export function ExternalIcon({ size = 13, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </svg>
  );
}

export function FlagIcon({ size = 28, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
    </svg>
  );
}

export function ResetIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" />
    </svg>
  );
}

export function ForwardIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M4 5l8 7-8 7zM13 5l8 7-8 7z" />
    </svg>
  );
}
