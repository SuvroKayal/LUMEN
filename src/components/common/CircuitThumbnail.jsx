export default function CircuitThumbnail({ id }) {
  return (
    <div className="card-thumb" aria-hidden="true">
      <svg viewBox="0 0 240 84" className="thumb-svg">
        {id === 'mux-4to1' && (
          <>
            <path className="svg-wire" d="M 16 18 H 78 M 16 32 H 78 M 16 62 H 78" />
            <path className="svg-wire is-active" d="M 16 47 H 78 M 154 40 H 222" />
            <path className="svg-wire" d="M 104 68 V 78 M 126 64 V 78" />
            <polygon className="svg-gate-body" points="78,10 154,22 154,58 78,70" />
            <text x="116" y="44" textAnchor="middle" className="svg-mono-label">4:1 MUX</text>
            <circle cx="16" cy="47" r="3" fill="#D9FF36" />
            <circle cx="222" cy="40" r="3" fill="#D9FF36" />
          </>
        )}
        {id === 'full-adder' && (
          <>
            <path className="svg-wire is-active" d="M 16 24 H 60 M 106 24 H 140 M 186 28 H 222" />
            <path className="svg-wire" d="M 16 54 H 60 M 106 56 H 168 V 44 H 222" />
            <rect x="60" y="12" width="46" height="24" rx="4" className="svg-gate-body" />
            <text x="83" y="28" textAnchor="middle" className="svg-mono-label">XOR</text>
            <rect x="140" y="16" width="46" height="24" rx="4" className="svg-gate-body" />
            <text x="163" y="32" textAnchor="middle" className="svg-mono-label">XOR</text>
            <rect x="60" y="44" width="46" height="24" rx="4" className="svg-gate-body" />
            <text x="83" y="60" textAnchor="middle" className="svg-mono-label">AND</text>
            <circle cx="222" cy="28" r="3" fill="#D9FF36" />
          </>
        )}
        {id === 'adder-4bit' && (
          <>
            {[0, 1, 2, 3].map((i) => {
              const x = 18 + i * 54;
              return (
                <g key={i}>
                  <path className="svg-wire" d={`M ${x + 19} 8 V 22 M ${x + 19} 62 V 76`} />
                  <rect x={x} y="22" width="38" height="40" rx="5" className="svg-gate-body" />
                  <text x={x + 19} y="46" textAnchor="middle" className="svg-mono-label">FA{3 - i}</text>
                  {i < 3 && (
                    <path
                      className="svg-wire is-active"
                      d={`M ${x + 54} 42 H ${x + 38}`}
                    />
                  )}
                </g>
              );
            })}
            <circle cx="110" cy="42" r="2.6" fill="#D9FF36" />
          </>
        )}
        {id === 'full-subtractor' && (
          <>
            <path className="svg-wire is-active" d="M 16 24 H 60 M 106 26 H 140 M 186 28 H 222" />
            <path className="svg-wire" d="M 16 56 H 60 M 106 56 H 222" />
            <rect x="60" y="12" width="46" height="24" rx="4" className="svg-gate-body" />
            <text x="83" y="28" textAnchor="middle" className="svg-mono-label">XOR</text>
            <rect x="140" y="16" width="46" height="24" rx="4" className="svg-gate-body" />
            <text x="163" y="32" textAnchor="middle" className="svg-mono-label">XOR</text>
            <rect x="60" y="44" width="46" height="24" rx="4" className="svg-gate-body" />
            <text x="83" y="60" textAnchor="middle" className="svg-mono-label">~A·B</text>
            <circle cx="222" cy="28" r="3" fill="#D9FF36" />
          </>
        )}
        {id === 'subtractor-4bit' && (
          <>
            {[0, 1, 2, 3].map((i) => {
              const x = 18 + i * 54;
              return (
                <g key={i}>
                  <path className="svg-wire" d={`M ${x + 19} 8 V 22 M ${x + 19} 62 V 76`} />
                  <rect x={x} y="22" width="38" height="40" rx="5" className="svg-gate-body" />
                  <text x={x + 19} y="46" textAnchor="middle" className="svg-mono-label">FS{3 - i}</text>
                  {i < 3 && (
                    <path
                      className="svg-wire is-active"
                      d={`M ${x + 54} 42 H ${x + 38}`}
                    />
                  )}
                </g>
              );
            })}
            <circle cx="164" cy="42" r="2.6" fill="#D9FF36" />
          </>
        )}
        {id === 'arithmetic-unit' && (
          <>
            <path className="svg-wire" d="M 10 26 H 24 M 10 42 H 24 M 10 58 H 24" />
            <polygon className="svg-gate-body" points="24,14 74,22 74,62 24,70" />
            <text x="49" y="45" textAnchor="middle" className="svg-mono-label">MUX</text>
            <path className="svg-wire is-active" d="M 74 42 H 106 M 196 42 H 224" />
            <rect x="106" y="16" width="90" height="52" rx="6" className="svg-gate-body" />
            <text x="151" y="46" textAnchor="middle" className="svg-mono-label">4-BIT ALU</text>
            <circle cx="90" cy="42" r="2.6" fill="#D9FF36" />
            <circle cx="224" cy="42" r="3" fill="#D9FF36" />
          </>
        )}
      </svg>
    </div>
  );
}
