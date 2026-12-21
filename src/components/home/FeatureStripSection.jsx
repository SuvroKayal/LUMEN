import { BookOpen, Eye, MonitorPlay, ShieldCheck } from 'lucide-react';
import ScrollReveal from './ScrollReveal';

const STRIP_ITEMS = [
  {
    icon: BookOpen,
    title: 'Learn Smarter',
    subtitle: 'Concepts Made Easy',
  },
  {
    icon: MonitorPlay,
    title: 'Simulate Live',
    subtitle: 'See It In Action',
  },
  {
    icon: Eye,
    title: 'See Signals',
    subtitle: 'Visualize Logic',
  },
  {
    icon: ShieldCheck,
    title: 'Build Confidence',
    subtitle: 'Master Digital Electronics',
  },
];

export default function FeatureStripSection() {
  return (
    <section className="feature-strip-section" aria-label="Platform highlights">
      <div className="shell">
        <ScrollReveal className="feature-strip-bar">
          {STRIP_ITEMS.map(({ icon: Icon, title, subtitle }, idx) => (
            <div className="feature-strip-item" key={title}>
              {idx > 0 && <span className="feature-strip-divider" aria-hidden="true" />}
              <div className="feature-strip-content">
                <span className="feature-strip-icon" aria-hidden="true">
                  <Icon size={22} />
                </span>
                <div>
                  <strong>{title}</strong>
                  <span>{subtitle}</span>
                </div>
              </div>
            </div>
          ))}
        </ScrollReveal>
      </div>
    </section>
  );
}
