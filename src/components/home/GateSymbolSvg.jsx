export default function GateSymbolSvg({ type, className = '' }) {
  if (type === 'AND') {
    return (
      <svg viewBox="0 0 110 64" fill="none" className={['gate-symbol-svg', className].filter(Boolean).join(' ')} aria-hidden="true">
        <path d="M8 21H28M8 43H28" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" className="gs-lead" />
        <path
          d="M28 11H56C70 11 81 20.5 81 32C81 43.5 70 53 56 53H28V11Z"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinejoin="round"
          className="gs-body"
        />
        <path d="M81 32H102" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" className="gs-lead-out" />
      </svg>
    );
  }

  if (type === 'OR') {
    return (
      <svg viewBox="0 0 110 64" fill="none" className={['gate-symbol-svg', className].filter(Boolean).join(' ')} aria-hidden="true">
        <path d="M8 21H31M8 43H31" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" className="gs-lead" />
        <path
          d="M24 11C35 20 35 44 24 53H48C66 53 77 42 84 32C77 22 66 11 48 11H24Z"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinejoin="round"
          className="gs-body"
        />
        <path d="M84 32H102" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" className="gs-lead-out" />
      </svg>
    );
  }

  if (type === 'XOR') {
    return (
      <svg viewBox="0 0 114 64" fill="none" className={['gate-symbol-svg', className].filter(Boolean).join(' ')} aria-hidden="true">
        <path d="M6 21H26M6 43H26" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" className="gs-lead" />
        <path
          d="M19 11C30 20 30 44 19 53"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          className="gs-accent-arc"
        />
        <path
          d="M28 11C39 20 39 44 28 53H51C69 53 80 42 87 32C80 22 69 11 51 11H28Z"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinejoin="round"
          className="gs-body"
        />
        <path d="M87 32H108" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" className="gs-lead-out" />
      </svg>
    );
  }

  // NOT Gate
  return (
    <svg viewBox="0 0 110 64" fill="none" className={['gate-symbol-svg', className].filter(Boolean).join(' ')} aria-hidden="true">
      <path d="M8 32H28" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" className="gs-lead" />
      <path
        d="M28 12L74 32L28 52V12Z"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinejoin="round"
        className="gs-body"
      />
      <circle cx="81" cy="32" r="6" stroke="currentColor" strokeWidth="3" className="gs-accent-arc" />
      <path d="M87 32H102" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" className="gs-lead-out" />
    </svg>
  );
}
