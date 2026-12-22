import { Award, Compass, Eye, Sliders } from 'lucide-react';
import ScrollReveal from './ScrollReveal';

const STEPS = [
  {
    number: '01',
    title: 'Explore',
    icon: Compass,
    description: 'Discover Digital Electronics concepts.',
  },
  {
    number: '02',
    title: 'Understand',
    icon: Eye,
    description: 'Learn how logic gates and circuits work.',
  },
  {
    number: '03',
    title: 'Experiment',
    icon: Sliders,
    description: 'Experience interactive circuit simulations.',
  },
  {
    number: '04',
    title: 'Master',
    icon: Award,
    description: 'Develop your understanding through practical learning.',
  },
];

export default function HowItWorksSection() {
  return (
    <section className="home-section timeline-section" aria-labelledby="how-heading">
      <div className="shell">
        <ScrollReveal className="home-section-head centered">
          <span className="eyebrow">How LUMEN Works</span>
          <h2 id="how-heading">A simple path to lasting intuition.</h2>
        </ScrollReveal>

        <div className="timeline-track">
          <div className="timeline-rail" aria-hidden="true">
            <span className="timeline-rail-pulse" />
          </div>
          {STEPS.map(({ number, title, icon: Icon, description }, index) => (
            <ScrollReveal key={number} delay={index + 1} className="timeline-step">
              <div className="timeline-node">
                <span className="timeline-num mono">{number}</span>
              </div>
              <div className="timeline-card">
                <span className="timeline-icon" aria-hidden="true">
                  <Icon size={18} />
                </span>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
