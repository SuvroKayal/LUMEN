import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, GitBranch } from 'lucide-react';
import HeroBackground from './HeroBackground';

const LogicGateScene3D = lazy(() => import('./LogicGateScene3D'));

export default function HeroSection() {
  return (
    <section className="hero-stage" aria-labelledby="landing-title">
      <HeroBackground />

      <div className="shell hero-stage-grid">
        {/* Left Content */}
        <div className="hero-stage-copy">
          <div className="hero-pill">
            <span className="hero-pill-dot" aria-hidden="true" />
            <span>Interactive Digital Electronics Platform</span>
          </div>

          <h1 id="landing-title" className="hero-stage-title">
            <span className="hero-line-block">Understand.</span>
            <span className="hero-line-block">
              Explore.{' '}
              <span className="hero-title-accent">
                Master.
                <svg
                  className="hero-lime-underline"
                  viewBox="0 0 220 18"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 13C62 4 156 2 216 9"
                    stroke="currentColor"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </span>
          </h1>

          <p className="hero-stage-lede">
            LUMEN is a next-generation learning platform for Digital Electronics, featuring
            interactive circuits, live simulations, and guided learning.
          </p>

          <div className="hero-stage-actions">
            <Link className="button button-primary hero-primary-cta" to="/app/circuits">
              Enter LUMEN <ArrowRight size={18} />
            </Link>
          </div>

          {/* Strictly verified statistic only (no invented learner count or ratings) */}
          <div className="hero-stats-row" aria-label="Verified platform facts">
            <div className="hero-stat">
              <span className="hero-stat-icon" aria-hidden="true">
                <GitBranch size={20} />
              </span>
              <div>
                <strong>6+</strong>
                <span>Circuits</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Interactive 3D Logic Gate Scene */}
        <div className="hero-3d-col">
          <Suspense fallback={<div className="hero-3d-fallback" aria-label="Loading 3D logic gate preview" />}>
            <LogicGateScene3D />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
