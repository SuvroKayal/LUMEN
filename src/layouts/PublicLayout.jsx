import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  Menu,
  X,
} from 'lucide-react';
import Logo from '../components/common/Logo';
import ThemeToggle from '../components/common/ThemeToggle';
import { circuits } from '../data';

function PublicHeader() {
  const [open, setOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dropdownRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
    setDropdownOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onOutsideClick = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setDropdownOpen(false);
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutsideClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <header className={['public-header', scrolled && 'is-scrolled'].filter(Boolean).join(' ')}>
      <div className="shell nav-shell">
        <Logo />

        <nav
          className={['public-nav', open && 'is-open'].filter(Boolean).join(' ')}
          aria-label="Primary navigation"
        >
          <NavLink to="/" end onClick={() => setOpen(false)}>
            Home
          </NavLink>

          <div
            className={['nav-dropdown', dropdownOpen && 'is-open'].filter(Boolean).join(' ')}
            ref={dropdownRef}
            onMouseEnter={() => {
              if (window.innerWidth > 900) setDropdownOpen(true);
            }}
            onMouseLeave={() => {
              if (window.innerWidth > 900) setDropdownOpen(false);
            }}
          >
            <div className="nav-dropdown-trigger-group">
              <NavLink
                to="/explore"
                className="nav-dropdown-link"
                onClick={() => setOpen(false)}
              >
                Explore Circuits
              </NavLink>
              <button
                type="button"
                className="nav-dropdown-caret"
                aria-expanded={dropdownOpen}
                aria-haspopup="menu"
                aria-label="Toggle circuits menu"
                onClick={() => setDropdownOpen((v) => !v)}
              >
                <ChevronDown size={14} />
              </button>
            </div>
            <div className="nav-dropdown-menu" role="menu" aria-label="Circuit Library">
              <div className="nav-dropdown-header">
                <span className="mono">6 Interactive Labs</span>
                <Link to="/explore" onClick={() => setDropdownOpen(false)}>
                  View all <ArrowRight size={12} />
                </Link>
              </div>
              <div className="nav-dropdown-grid">
                {circuits.map((circuit) => (
                  <Link
                    key={circuit.id}
                    to={`/app/circuit/${circuit.id}`}
                    className="nav-dropdown-item"
                    role="menuitem"
                    onClick={() => {
                      setDropdownOpen(false);
                      setOpen(false);
                    }}
                  >
                    <span className="nav-dropdown-symbol mono">{circuit.symbol}</span>
                    <span className="nav-dropdown-copy">
                      <strong>{circuit.name}</strong>
                      <small>{circuit.level}</small>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <NavLink to="/about" onClick={() => setOpen(false)}>
            About
          </NavLink>
          <NavLink to="/app/feedback" onClick={() => setOpen(false)}>
            Feedback
          </NavLink>

          <Link className="nav-workspace-mobile" to="/app/circuits" onClick={() => setOpen(false)}>
            Enter LUMEN <ArrowRight size={15} />
          </Link>
        </nav>

        <div className="header-actions">
          <Link className="button button-small button-primary nav-enter-btn" to="/app/circuits">
            Enter LUMEN <ArrowRight size={15} />
          </Link>
          <ThemeToggle compact />
          <button
            type="button"
            className="mobile-menu"
            onClick={() => setOpen(!open)}
            aria-label="Toggle navigation"
            aria-expanded={open}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-top-accent" aria-hidden="true" />
      <div className="shell footer-grid">
        <div className="footer-brand-col">
          <Logo />
          <p className="footer-copy">
            Understand the logic. Explore every gate. Master digital electronics through interactive visual learning and deterministic circuit simulations.
          </p>
        </div>

        <div>
          <span className="footer-label">Navigation</span>
          <Link to="/">Home</Link>
          <Link to="/explore">Explore Circuits</Link>
          <Link to="/about">About</Link>
          <Link to="/app/feedback">Feedback</Link>
        </div>

        <div>
          <span className="footer-label">Platform</span>
          <Link to="/app/circuits">Enter LUMEN</Link>
          <Link to="/app/builder">Circuit Builder</Link>
          <Link to="/app/profile">Profile &amp; History</Link>
        </div>

        <div>
          <span className="footer-label">Status</span>
          <span className="status-line">
            <span className="status-dot" />
            Adaptive Core Ready
          </span>
        </div>
      </div>
      <div className="shell footer-bottom">
        <span>© 2026 LUMEN — Digital Electronics Learning Platform</span>
        <span className="mono">Deterministic Simulation Engine • Light &amp; Dark</span>
      </div>
    </footer>
  );
}

export default function PublicLayout({ children }) {
  return (
    <div className="public-shell-wrap">
      <PublicHeader />
      {children}
      <Footer />
    </div>
  );
}
