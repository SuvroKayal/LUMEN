import { CheckCircle2, Radio } from 'lucide-react';
import ScrollReveal from './ScrollReveal';

const STRENGTHS = [
  'Interactive digital electronics learning',
  'Visual logic gate understanding',
  'Live simulation powered by deterministic logic engines',
  'Real-time signal tracking across gates and wires',
  'Guided explanations grounded in verified outputs',
];

export default function WhyChooseLumenSection() {
  return (
    <section className="home-section why-choose-section" aria-labelledby="why-choose-heading">
      <div className="shell why-choose-grid">
        <ScrollReveal className="why-choose-copy">
          <span className="eyebrow">Why Choose LUMEN?</span>
          <h2 id="why-choose-heading">
            Practical intuition over passive memorization.
          </h2>
          <p>
            Digital electronics becomes clearer when theory, schematic layout, and live signal
            flow live inside one focused workspace.
          </p>
          <ul className="why-strength-list">
            {STRENGTHS.map((item) => (
              <li key={item}>
                <CheckCircle2 size={18} aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </ScrollReveal>

        <ScrollReveal delay={2} className="why-visual-panel">
          <div className="why-panel-head mono">
            <span className="why-live-pill">
              <Radio size={13} /> SIGNAL FLOW PREVIEW
            </span>
            <span>DETERMINISTIC CORE</span>
          </div>

          <div className="why-waveform-box" aria-hidden="true">
            <svg viewBox="0 0 380 120" fill="none" className="why-wave-svg">
              <line x1="0" y1="30" x2="380" y2="30" stroke="currentColor" strokeOpacity="0.1" strokeDasharray="4 4" />
              <line x1="0" y1="90" x2="380" y2="90" stroke="currentColor" strokeOpacity="0.1" strokeDasharray="4 4" />
              <path
                d="M10 90 H54 V30 H126 V90 H188 V30 H264 V90 H322 V30 H370"
                className="why-wave-line"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="126" cy="30" r="5" className="why-wave-node" />
              <circle cx="264" cy="30" r="5" className="why-wave-node delay" />
            </svg>
          </div>

          <div className="why-panel-pillars mono">
            <div>
              <strong>Visual</strong>
              <span>Clear schematics</span>
            </div>
            <div>
              <strong>Live</strong>
              <span>Instant feedback</span>
            </div>
            <div>
              <strong>Guided</strong>
              <span>Step explanations</span>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
