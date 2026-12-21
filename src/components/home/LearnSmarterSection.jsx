import { Activity, Compass, Eye, Sparkles } from 'lucide-react';
import ScrollReveal from './ScrollReveal';

const FEATURES = [
  {
    index: '01',
    icon: Sparkles,
    title: 'Interactive Learning',
    description: 'Engage directly with digital electronics concepts through clear visual interaction.',
  },
  {
    index: '02',
    icon: Eye,
    title: 'Visual Circuit Understanding',
    description: 'See how logic gates, nodes, and connections work together as complete systems.',
  },
  {
    index: '03',
    icon: Activity,
    title: 'Real-Time Simulation',
    description: 'Observe deterministic circuit behaviour immediately as inputs change.',
  },
  {
    index: '04',
    icon: Compass,
    title: 'Guided Learning',
    description: 'Follow structured explanations step by step at your own pace.',
  },
];

export default function LearnSmarterSection() {
  return (
    <section className="home-section learn-section" aria-labelledby="learn-heading">
      <div className="shell">
        <ScrollReveal className="home-section-head centered">
          <span className="eyebrow">Learn Smarter</span>
          <h2 id="learn-heading">Built for clarity from the very first gate.</h2>
          <p>
            Every interaction connects what you see on screen with how real digital logic behaves.
          </p>
        </ScrollReveal>

        <div className="learn-grid">
          {FEATURES.map(({ index, icon: Icon, title, description }, idx) => (
            <ScrollReveal key={index} delay={idx + 1} className="learn-card">
              <div className="learn-card-top">
                <span className="learn-icon" aria-hidden="true">
                  <Icon size={20} />
                </span>
                <span className="mono learn-index">{index}</span>
              </div>
              <h3>{title}</h3>
              <p>{description}</p>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
