const TRUTH_TABLES = [
  {
    id: 'tt-and',
    label: 'AND',
    className: 'bg-tt-top-right',
    headers: ['A', 'B', 'Y'],
    rows: [
      ['0', '0', '0'],
      ['0', '1', '0'],
      ['1', '0', '0'],
      ['1', '1', '1'],
    ],
  },
  {
    id: 'tt-or',
    label: 'OR',
    className: 'bg-tt-upper-mid',
    headers: ['A', 'B', 'Y'],
    rows: [
      ['0', '0', '0'],
      ['0', '1', '1'],
      ['1', '0', '1'],
      ['1', '1', '1'],
    ],
  },
  {
    id: 'tt-xor',
    label: 'XOR',
    className: 'bg-tt-bottom-right',
    headers: ['A', 'B', 'Y'],
    rows: [
      ['0', '0', '0'],
      ['0', '1', '1'],
      ['1', '0', '1'],
      ['1', '1', '0'],
    ],
  },
  {
    id: 'tt-not',
    label: 'NOT',
    className: 'bg-tt-bottom-left',
    headers: ['A', 'Ā'],
    rows: [
      ['0', '1'],
      ['1', '0'],
    ],
  },
];

const PARTICLES = [
  { left: '7%', top: '24%', size: 3, delay: '0s', dur: '11s' },
  { left: '16%', top: '76%', size: 2.5, delay: '2s', dur: '13s' },
  { left: '29%', top: '14%', size: 2, delay: '4s', dur: '10s' },
  { left: '41%', top: '84%', size: 3, delay: '1.4s', dur: '12s' },
  { left: '49%', top: '18%', size: 2.5, delay: '3.2s', dur: '14s' },
  { left: '62%', top: '9%', size: 2, delay: '5s', dur: '11.5s' },
  { left: '77%', top: '16%', size: 3, delay: '0.8s', dur: '13.5s' },
  { left: '89%', top: '34%', size: 2.5, delay: '2.6s', dur: '12.5s' },
  { left: '94%', top: '72%', size: 3, delay: '3.8s', dur: '10.8s' },
  { left: '54%', top: '88%', size: 2.5, delay: '1.9s', dur: '13.2s' },
  { left: '12%', top: '48%', size: 2, delay: '4.5s', dur: '14.5s' },
  { left: '83%', top: '86%', size: 2, delay: '2.1s', dur: '12s' },
];

export default function HeroBackground() {
  return (
    <div className="hero-ambient" aria-hidden="true">
      {/* Layered cinematic deep-teal & subtle electric-lime ambient lighting */}
      <div className="hero-bg-vignette" />
      <div className="hero-radial-teal" />
      <div className="hero-radial-teal-left" />
      <div className="hero-radial-lime" />
      <div className="hero-grid-pattern" />

      {/* Subtle technically accurate logic gate schematics (AND, OR, XOR, NOT) */}
      <svg
        className="hero-bg-traces"
        viewBox="0 0 1440 820"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <filter id="bgNodeGlow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="2.8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Fine PCB bus pathways with subtle corners */}
        <g stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 0 112 H 94 L 128 146 H 254" className="hero-bg-wire" />
          <path d="M 0 210 H 120 L 170 260 H 310" className="hero-trace-line" />
          <path d="M 38 710 H 236 L 296 650 H 510" className="hero-trace-line hero-trace-delayed" />
          <path d="M 0 562 H 78 L 114 598 H 246" className="hero-bg-wire" />
          <path d="M 426 68 H 584 L 626 110 H 782" className="hero-trace-line" />
          <path d="M 970 92 H 1206 L 1268 154 H 1440" className="hero-trace-line" />
          <path d="M 992 712 H 1188 L 1246 654 H 1440" className="hero-trace-line hero-trace-delayed" />
          <path d="M 1180 412 H 1282 L 1326 368 H 1440" className="hero-bg-wire" />
        </g>

        {/* Background Schematic 1: AND Gate (Top-Left) */}
        <g className="hero-bg-gate" transform="translate(88, 52) scale(0.92)">
          <path d="M 0 22 H 44 M 0 54 H 44" stroke="currentColor" strokeWidth="1.2" />
          <path
            d="M 44 10 H 72 C 92 10 106 23 106 38 C 106 53 92 66 72 66 H 44 Z"
            stroke="currentColor"
            strokeWidth="1.4"
            fill="rgba(16,43,50,0.22)"
          />
          <path d="M 106 38 H 168 L 194 64 H 248" stroke="currentColor" strokeWidth="1.2" className="hero-bg-signal" />
          <text x="58" y="84" className="hero-bg-gate-label">AND</text>
          <circle cx="0" cy="22" r="2.6" fill="currentColor" filter="url(#bgNodeGlow)" />
          <circle cx="0" cy="54" r="2.6" fill="currentColor" />
          <circle cx="168" cy="38" r="2.8" fill="currentColor" filter="url(#bgNodeGlow)" />
          <circle cx="248" cy="64" r="2.6" fill="currentColor" />
        </g>

        {/* Background Schematic 2: OR Gate (Upper-Center) */}
        <g className="hero-bg-gate" transform="translate(524, 58) scale(0.95)">
          <path d="M 0 22 H 42 M 0 54 H 42" stroke="currentColor" strokeWidth="1.2" />
          <path
            d="M 32 10 C 46 22 46 54 32 66 H 62 C 86 66 102 52 112 38 C 102 24 86 10 62 10 Z"
            stroke="currentColor"
            strokeWidth="1.4"
            fill="rgba(16,43,50,0.22)"
          />
          <path d="M 112 38 H 184 L 210 64 H 276" stroke="currentColor" strokeWidth="1.2" className="hero-bg-signal hero-bg-signal-slow" />
          <text x="58" y="84" className="hero-bg-gate-label">OR</text>
          <circle cx="0" cy="22" r="2.4" fill="currentColor" />
          <circle cx="0" cy="54" r="2.6" fill="currentColor" filter="url(#bgNodeGlow)" />
          <circle cx="184" cy="38" r="2.8" fill="currentColor" filter="url(#bgNodeGlow)" />
        </g>

        {/* Background Schematic 3: NOT Gate / Inverter (Bottom-Left) */}
        <g className="hero-bg-gate" transform="translate(106, 652) scale(0.94)">
          <path d="M -52 36 H 38" stroke="currentColor" strokeWidth="1.2" />
          <path
            d="M 38 12 L 96 36 L 38 60 Z"
            stroke="currentColor"
            strokeWidth="1.4"
            fill="rgba(16,43,50,0.22)"
          />
          <circle cx="105" cy="36" r="7.5" stroke="currentColor" strokeWidth="1.4" />
          <path d="M 113 36 H 178 L 210 4 H 294" stroke="currentColor" strokeWidth="1.2" className="hero-bg-signal" />
          <text x="54" y="80" className="hero-bg-gate-label">NOT</text>
          <circle cx="-52" cy="36" r="2.6" fill="currentColor" filter="url(#bgNodeGlow)" />
          <circle cx="178" cy="36" r="2.8" fill="currentColor" filter="url(#bgNodeGlow)" />
          <circle cx="294" cy="4" r="2.4" fill="currentColor" />
        </g>

        {/* Background Schematic 4: XOR Gate (Right Edge) */}
        <g className="hero-bg-gate" transform="translate(1214, 392) scale(0.9)">
          <path d="M -46 22 H 30 M -46 54 H 30" stroke="currentColor" strokeWidth="1.2" />
          <path d="M 22 10 C 36 22 36 54 22 66" stroke="currentColor" strokeWidth="1.4" />
          <path
            d="M 34 10 C 48 22 48 54 34 66 H 64 C 88 66 104 52 114 38 C 104 24 88 10 64 10 Z"
            stroke="currentColor"
            strokeWidth="1.4"
            fill="rgba(16,43,50,0.22)"
          />
          <path d="M 114 38 H 188" stroke="currentColor" strokeWidth="1.2" className="hero-bg-signal hero-bg-signal-slow" />
          <text x="58" y="84" className="hero-bg-gate-label">XOR</text>
          <circle cx="-46" cy="22" r="2.6" fill="currentColor" filter="url(#bgNodeGlow)" />
          <circle cx="-46" cy="54" r="2.4" fill="currentColor" />
          <circle cx="114" cy="38" r="2.8" fill="currentColor" filter="url(#bgNodeGlow)" />
        </g>

        {/* Secondary small schematic connector nodes */}
        <g fill="currentColor" className="hero-trace-nodes">
          <circle cx="254" cy="146" r="2.5" filter="url(#bgNodeGlow)" />
          <circle cx="310" cy="260" r="2.8" filter="url(#bgNodeGlow)" />
          <circle cx="246" cy="598" r="2.6" />
          <circle cx="510" cy="650" r="2.8" filter="url(#bgNodeGlow)" />
          <circle cx="782" cy="110" r="2.5" />
          <circle cx="1010" cy="92" r="2.8" filter="url(#bgNodeGlow)" />
          <circle cx="992" cy="712" r="2.8" filter="url(#bgNodeGlow)" />
          <circle cx="1326" cy="368" r="2.5" />
        </g>

        {/* Traveling subtle signal light pulses along perimeter buses */}
        <circle r="2.6" fill="currentColor" className="hero-bg-orb" filter="url(#bgNodeGlow)">
          <animateMotion path="M 0 210 H 120 L 170 260 H 310" dur="8s" repeatCount="indefinite" />
        </circle>
        <circle r="2.6" fill="currentColor" className="hero-bg-orb" filter="url(#bgNodeGlow)">
          <animateMotion path="M 970 92 H 1206 L 1268 154 H 1440" dur="9.5s" begin="1.8s" repeatCount="indefinite" />
        </circle>
        <circle r="2.4" fill="currentColor" className="hero-bg-orb" filter="url(#bgNodeGlow)">
          <animateMotion path="M 38 710 H 236 L 296 650 H 510" dur="10.2s" begin="3.4s" repeatCount="indefinite" />
        </circle>
        <circle r="2.4" fill="currentColor" className="hero-bg-orb" filter="url(#bgNodeGlow)">
          <animateMotion path="M 992 712 H 1188 L 1246 654 H 1440" dur="8.8s" begin="2.2s" repeatCount="indefinite" />
        </circle>
      </svg>

      {/* Subtle floating glass Truth Tables in the background (genuine digital logic) */}
      <div className="hero-bg-tables">
        {TRUTH_TABLES.map((table) => (
          <div
            key={table.id}
            className={['hero-bg-matrix', table.className].join(' ')}
          >
            <div className="hero-bg-matrix-head">
              <span>{table.label}</span>
              <span className="hero-bg-matrix-dot" />
            </div>
            <div
              className="hero-bg-matrix-grid"
              style={{ gridTemplateColumns: `repeat(${table.headers.length}, 1fr)` }}
            >
              {table.headers.map((h) => (
                <span key={h} className="is-col-head">{h}</span>
              ))}
              {table.rows.flatMap((row, rIdx) =>
                row.map((val, cIdx) => (
                  <span
                    key={`${rIdx}-${cIdx}`}
                    className={
                      cIdx === row.length - 1 && val === '1' ? 'is-out-high' : ''
                    }
                  >
                    {val}
                  </span>
                ))
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Soft drifting ambient particles */}
      <div className="hero-bg-particles">
        {PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="hero-bg-particle"
            style={{
              left: p.left,
              top: p.top,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDelay: p.delay,
              animationDuration: p.dur,
            }}
          />
        ))}
      </div>
    </div>
  );
}
