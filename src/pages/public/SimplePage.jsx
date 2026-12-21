import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight } from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';

const ABOUT_CONTENT = {
  eyebrow: 'About LUMEN',
  title: (
    <>
      Engineering intuition,
      <br />
      <em>made visible.</em>
    </>
  ),
  intro:
    'LUMEN is an interactive Digital Electronics Learning Platform designed to bridge the gap between memorized Boolean rules and a working mental model of how digital logic behaves.',
  sections: [
    [
      'What LUMEN is',
      'A focused digital electronics workspace combining interactive schematics, live simulations, guided explanations, and a free-form Circuit Builder in one modern web platform.',
    ],
    [
      'Its purpose',
      'Digital logic is often taught as isolated equations and frozen diagrams that hide how signals move. LUMEN turns those static abstractions into clear, inspectable visual systems.',
    ],
    [
      'Interactive learning',
      'Change inputs directly on circuit diagrams, form predictions before running simulations, and see every intermediate state respond instantly.',
    ],
    [
      'Visual understanding',
      'Color-coded signal paths, crisp logic gate symbols, and clean layout hierarchy help learners recognize how individual gates compose larger digital systems.',
    ],
    [
      'Guided learning',
      'Structured step-by-step explanations and the LUMEN Instructor help clarify why outputs behave the way they do using verified deterministic results.',
    ],
    [
      'Simulation-based education',
      'All core circuits are backed by deterministic Python simulation engines paired with instant frontend interaction, keeping learning accurate and reliable online or offline.',
    ],
  ],
};

export default function SimplePage() {
  return (
    <PublicLayout>
      <main className="editorial-page">
        <section className="editorial-hero shell">
          <span className="eyebrow">{ABOUT_CONTENT.eyebrow}</span>
          <h1>{ABOUT_CONTENT.title}</h1>
          <p>{ABOUT_CONTENT.intro}</p>
        </section>
        <section className="shell editorial-list">
          {ABOUT_CONTENT.sections.map(([heading, copy], index) => (
            <div className="editorial-row" key={heading}>
              <span className="editorial-number">{String(index + 1).padStart(2, '0')}</span>
              <h2>{heading}</h2>
              <p>{copy}</p>
            </div>
          ))}
        </section>
        <section className="shell inline-cta">
          <Link className="button button-primary" to="/app/circuits">
            Enter LUMEN <ArrowRight size={16} />
          </Link>
          <Link className="text-link" to="/explore">
            Explore circuits <ChevronRight size={16} />
          </Link>
        </section>
      </main>
    </PublicLayout>
  );
}
