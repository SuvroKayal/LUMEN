import { Link } from 'react-router-dom';
import { ArrowRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import ScrollReveal from './ScrollReveal';

export default function FinalCtaSection() {
  return (
    <section className="home-section final-cta-section" aria-labelledby="final-cta-heading">
      <div className="shell">
        <ScrollReveal className="final-cta-card">
          <div className="final-cta-glow" aria-hidden="true" />
          <div className="final-cta-chevrons" aria-hidden="true">
            <ChevronsLeft size={24} />
          </div>

          <div className="final-cta-inner">
            <h2 id="final-cta-heading">
              Start Your Digital Logic Journey with <span>LUMEN</span>
            </h2>
            <p>
              Explore interactive circuits, follow live signals, and build lasting intuition in
              Digital Electronics.
            </p>
            <div className="final-cta-actions">
              <Link to="/app/circuits" className="button button-primary hero-primary-cta">
                Enter LUMEN <ArrowRight size={18} />
              </Link>
            </div>
          </div>

          <div className="final-cta-chevrons" aria-hidden="true">
            <ChevronsRight size={24} />
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
