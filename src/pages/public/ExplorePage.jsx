import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Cpu, Search } from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import CircuitCard from '../../components/common/CircuitCard';
import { circuits } from '../../data';

export default function ExplorePage() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');

  const categories = ['All', 'Multiplexer', 'Arithmetic circuits'];
  const normalizedQuery = query.trim().toLowerCase();

  const filtered = circuits.filter(
    (circuit) =>
      (category === 'All' || circuit.category === category) &&
      `${circuit.name} ${circuit.description} ${circuit.category}`
        .toLowerCase()
        .includes(normalizedQuery)
  );

  return (
    <PublicLayout>
      <main className="explore-page shell">
        <div className="page-intro">
          <div>
            <span className="eyebrow">
              <Compass size={13} /> Circuit Library
            </span>
            <h1>
              Circuits worth
              <br />
              <em>understanding.</em>
            </h1>
          </div>
          <p>
            From one-bit building blocks to a compact 4-bit Arithmetic Unit, each simulator is built to make invisible signal steps easy to explore and verify.
          </p>
        </div>

        <div className="explore-toolbar">
          <label className="search-field">
            <Search size={16} />
            <input
              placeholder="Search circuits..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>

          <div className="filter-tabs" role="tablist" aria-label="Filter circuits by category">
            {categories.map((cat) => (
              <button
                type="button"
                key={cat}
                role="tab"
                aria-selected={category === cat}
                className={category === cat ? 'active' : ''}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <span className="library-count mono">
            {String(filtered.length).padStart(2, '0')} / {String(circuits.length).padStart(2, '0')} CIRCUITS
          </span>
        </div>

        <div className="explore-grid">
          {filtered.map((circuit) => (
            <CircuitCard key={circuit.id} circuit={circuit} />
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="empty-state">
            <Search size={24} />
            <h3>No circuits match your search</h3>
            <p>Try a different keyword or switch back to All.</p>
          </div>
        )}

        <section className="explore-builder-banner">
          <div>
            <span className="eyebrow">
              <Cpu size={13} /> Free-form Workspace
            </span>
            <h2>Ready to build your own logic?</h2>
            <p>
              Wire switches, basic gates, and probes directly on an interactive canvas inside the Circuit Builder.
            </p>
          </div>
          <Link to="/app/builder" className="button button-primary">
            Open Circuit Builder <ArrowRight size={16} />
          </Link>
        </section>
      </main>
    </PublicLayout>
  );
}
