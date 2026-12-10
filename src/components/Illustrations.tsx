/** Ilustraciones y iconos temáticos propios (SVG inline, sin marcas de terceros). */

const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

/** Tarjeta de fidelización con medallas de nivel, regalo y puntos. */
export function LoyaltyIllustration({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 340 230" role="img" aria-label="Tarjeta de fidelización con medallas y regalo">
      <defs>
        <linearGradient id="ill-card" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1B96FF" />
          <stop offset="1" stopColor="#5A1BA9" />
        </linearGradient>
        <linearGradient id="ill-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE07A" />
          <stop offset="1" stopColor="#E8A202" />
        </linearGradient>
      </defs>

      {/* halo */}
      <circle cx="170" cy="115" r="105" fill="#fff" opacity="0.08" />
      <circle cx="170" cy="115" r="70" fill="#fff" opacity="0.06" />

      {/* tarjeta */}
      <g transform="rotate(-9 150 112)">
        <rect x="52" y="52" width="196" height="122" rx="16" fill="url(#ill-card)" />
        <rect x="52" y="52" width="196" height="122" rx="16" fill="none" stroke="#fff" strokeOpacity="0.35" />
        <rect x="72" y="76" width="30" height="22" rx="4" fill="url(#ill-gold)" />
        <path d="M80 76v22M94 76v22M72 87h30" stroke="#B37A00" strokeWidth="1" opacity="0.6" />
        <path
          d="M220 70l4.4 9 9.9 1.4-7.2 7 1.7 9.8-8.8-4.6-8.8 4.6 1.7-9.8-7.2-7 9.9-1.4z"
          fill="url(#ill-gold)"
        />
        <text x="72" y="130" fill="#fff" fontSize="15" fontWeight="800" letterSpacing="3" fontFamily="system-ui, sans-serif">
          LOYALTY
        </text>
        <rect x="72" y="142" width="92" height="7" rx="3.5" fill="#fff" opacity="0.55" />
        <rect x="72" y="155" width="58" height="7" rx="3.5" fill="#fff" opacity="0.35" />
        <rect x="186" y="146" width="46" height="16" rx="8" fill="#fff" opacity="0.9" />
        <text x="209" y="158" textAnchor="middle" fill="#5A1BA9" fontSize="10" fontWeight="800" fontFamily="system-ui, sans-serif">
          GOLD
        </text>
      </g>

      {/* medallas de nivel */}
      {[
        { x: 270, y: 60, c: '#CD7F32', d: '#9C5A1B' },
        { x: 296, y: 102, c: '#D9DDE3', d: '#9AA3AE' },
        { x: 268, y: 146, c: '#FFD34D', d: '#D99A00' },
      ].map((m) => (
        <g key={m.x + m.y}>
          <path d={`M${m.x - 8} ${m.y - 26}l4 12h8l4-12`} fill="#0176D3" opacity="0.9" />
          <circle cx={m.x} cy={m.y} r="15" fill={m.c} stroke={m.d} strokeWidth="3" />
          <path
            d={`M${m.x} ${m.y - 7}l2.2 4.5 5 .7-3.6 3.5.8 5-4.4-2.3-4.4 2.3.8-5-3.6-3.5 5-.7z`}
            fill="#fff"
            opacity="0.85"
          />
        </g>
      ))}

      {/* regalo */}
      <g transform="translate(40 150)">
        <rect x="0" y="18" width="58" height="44" rx="6" fill="#FF5D2D" />
        <rect x="-4" y="8" width="66" height="14" rx="4" fill="#FF8A5C" />
        <rect x="24" y="8" width="10" height="54" fill="#FFD34D" />
        <path d="M29 8c-8-14-24-8-14 0M29 8c8-14 24-8 14 0" fill="none" stroke="#FFD34D" strokeWidth="5" strokeLinecap="round" />
      </g>

      {/* puntos */}
      <g transform="translate(180 186)">
        <rect x="0" y="0" width="66" height="26" rx="13" fill="#45C65A" />
        <text x="33" y="18" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="800" fontFamily="system-ui, sans-serif">
          +100 pts
        </text>
      </g>

      {/* destellos */}
      {[
        [34, 40, 7],
        [318, 28, 5],
        [150, 18, 6],
        [322, 190, 6],
      ].map(([x, y, r]) => (
        <path
          key={`${x}-${y}`}
          d={`M${x} ${y! - r!}Q${x} ${y} ${x! + r!} ${y}Q${x} ${y} ${x} ${y! + r!}Q${x} ${y} ${x! - r!} ${y}Q${x} ${y} ${x} ${y! - r!}z`}
          fill="#FFE07A"
        />
      ))}
    </svg>
  );
}

/** Trofeo para la meta final y la felicitación. */
export function TrophyIllustration({ className, dimmed = false }: { className?: string; dimmed?: boolean }) {
  return (
    <svg className={className} viewBox="0 0 120 120" aria-hidden="true" style={dimmed ? { filter: 'grayscale(0.85)', opacity: 0.7 } : undefined}>
      <defs>
        <linearGradient id="trophy-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE07A" />
          <stop offset="1" stopColor="#E8A202" />
        </linearGradient>
      </defs>
      <path d="M38 28H22v8c0 12 8 20 20 21M82 28h16v8c0 12-8 20-20 21" fill="none" stroke="#E8A202" strokeWidth="6" strokeLinecap="round" />
      <path d="M36 20h48v22c0 15-11 27-24 27S36 57 36 42z" fill="url(#trophy-gold)" />
      <rect x="54" y="68" width="12" height="14" fill="#E8A202" />
      <rect x="40" y="82" width="40" height="10" rx="3" fill="#B35500" />
      <rect x="34" y="92" width="52" height="12" rx="4" fill="#7A3A00" />
      <path d="M60 30l3.5 7.2 7.9 1.1-5.7 5.6 1.3 7.9L60 48l-7 3.8 1.3-7.9-5.7-5.6 7.9-1.1z" fill="#fff" opacity="0.9" />
      <path d="M18 12l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM102 8l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5z" fill="#FFD34D" />
    </svg>
  );
}

/** Icono temático para cada fase. */
export function PhaseIcon({ phaseId, index, size = 24 }: { phaseId: string; index: number; size?: number }) {
  const icons: Record<string, React.ReactNode> = {
    cloud: <path d="M7 18a4.5 4.5 0 0 1-.7-8.95A6 6 0 0 1 17.8 8.2 4.9 4.9 0 0 1 17.5 18z" />,
    star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />,
    plug: <path d="M9 2v5M15 2v5M6 7h12v4a6 6 0 0 1-12 0zM12 17v5" />,
    database: (
      <>
        <ellipse cx="12" cy="5" rx="8" ry="3" />
        <path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />
      </>
    ),
    code: <path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />,
    rocket: (
      <>
        <path d="M5 15c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.1 2.1 0 0 0-2.9-.1z" />
        <path d="M12 15l-3-3a22 22 0 0 1 2-3.9A12.9 12.9 0 0 1 22 2c0 2.7-.8 7.5-6 11a22.4 22.4 0 0 1-4 2z" />
        <path d="M9 12H4s.6-3 2-4c1.6-1.1 5 0 5 0M12 15v5s3-.6 4-2c1.1-1.6 0-5 0-5" />
      </>
    ),
  };
  const byPhase: Record<string, string> = {
    'fundamentos-core': 'cloud',
    'loyalty-management': 'star',
    'apis-e-integracion-loyalty': 'plug',
    'entorno-loyalty': 'database',
    'desarrollo-tecnico': 'code',
    'desarrollo-tecnico-avanzado': 'rocket',
  };
  const order = ['cloud', 'star', 'plug', 'database', 'code', 'rocket'];
  const key = byPhase[phaseId] ?? order[index % order.length]!;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...stroke}>
      {icons[key]}
    </svg>
  );
}
