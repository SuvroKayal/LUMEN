import ScrollReveal from './ScrollReveal';

function CircuitWaveGraphic() {
  return (
    <div className="what-circuit-art" aria-hidden="true">
      <svg viewBox="0 0 360 120" fill="none" className="what-circuit-svg">
        <defs>
          <filter id="whatGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 10 92 H 92 L 128 58 H 204 L 238 30 H 350" className="wc-line wc-dim" />
          <path d="M 40 108 H 146 L 182 72 H 264 L 296 48 H 354" className="wc-line wc-bright" />
          <path d="M 12 42 H 76 L 106 68 H 168 L 204 94 H 346" className="wc-line wc-mid" />
          <path d="M 118 20 H 196 L 228 48 H 302 L 328 24 H 356" className="wc-line wc-dim" />
        </g>

        {/* Animated traveling signal pulses */}
        <circle r="3.4" className="wc-pulse" filter="url(#whatGlow)">
          <animateMotion
            path="M 40 108 H 146 L 182 72 H 264 L 296 48 H 354"
            dur="3.8s"
            repeatCount="indefinite"
          />
        </circle>
        <circle r="2.8" className="wc-pulse wc-pulse-2" filter="url(#whatGlow)">
          <animateMotion
            path="M 12 42 H 76 L 106 68 H 168 L 204 94 H 346"
            dur="4.4s"
            begin="1.1s"
            repeatCount="indefinite"
          />
        </circle>

        {/* Glowing terminal nodes */}
        <circle cx="128" cy="58" r="3.8" className="wc-node" />
        <circle cx="182" cy="72" r="4.6" className="wc-node is-lit" filter="url(#whatGlow)" />
        <circle cx="264" cy="72" r="3.4" className="wc-node" />
        <circle cx="238" cy="30" r="3.6" className="wc-node is-lit" filter="url(#whatGlow)" />
        <circle cx="204" cy="94" r="3.8" className="wc-node" />
        <circle cx="296" cy="48" r="4.2" className="wc-node is-lit" filter="url(#whatGlow)" />
      </svg>
    </div>
  );
}

export default function WhatIsLumenSection() {
  return (
    <section className="what-section" aria-labelledby="what-heading">
      <div className="shell">
        <ScrollReveal className="what-banner-card">
          <div className="what-heading-col">
            <h2 id="what-heading">
              What is{' '}
              <span className="what-lime-word">
                LUMEN?
                <svg
                  className="what-lime-underline"
                  viewBox="0 0 180 14"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3 10C54 3 128 2 177 8"
                    stroke="currentColor"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h2>
          </div>

          <div className="what-divider" aria-hidden="true" />

          <p className="what-desc-col">
            LUMEN is a powerful platform designed to make Digital Electronics easier to understand
            through interactive visual learning, guided explanations, and hands-on circuit
            simulation.
          </p>

          <CircuitWaveGraphic />
        </ScrollReveal>
      </div>
    </section>
  );
}
