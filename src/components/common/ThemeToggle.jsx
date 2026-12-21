import { useEffect, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';

const THEME_ORDER = ['light', 'dark', 'system'];

function resolveTheme(mode) {
  if (mode === 'system') {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  }
  return mode === 'dark' ? 'dark' : 'light';
}

export default function ThemeToggle({ compact = false }) {
  const [mode, setMode] = useState(() => localStorage.getItem('lumen-theme') || 'light');

  useEffect(() => {
    const apply = () => {
      const resolved = resolveTheme(mode);
      document.documentElement.dataset.theme = resolved;
      document.documentElement.dataset.themeMode = mode;
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        meta.setAttribute('content', resolved === 'dark' ? '#080808' : '#EFECE4');
      }
    };
    apply();
    localStorage.setItem('lumen-theme', mode);

    if (mode !== 'system' || typeof window === 'undefined' || !window.matchMedia) return undefined;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => apply();
    media.addEventListener?.('change', onChange);
    return () => media.removeEventListener?.('change', onChange);
  }, [mode]);

  const cycleTheme = () => {
    const next = THEME_ORDER[(THEME_ORDER.indexOf(mode) + 1) % THEME_ORDER.length];
    setMode(next);
  };

  const label = mode === 'light' ? 'Light' : mode === 'dark' ? 'Dark' : 'System';

  if (compact) {
    return (
      <button
        type="button"
        className={['theme-pill-switch', `is-${mode}`].join(' ')}
        onClick={cycleTheme}
        aria-label={`Color theme: ${label}. Click to switch.`}
        title={`Theme: ${label} (click to cycle)`}
      >
        <span className={['tp-slot', mode === 'light' && 'is-active'].filter(Boolean).join(' ')} aria-hidden="true">
          <Sun size={14} />
        </span>
        <span className={['tp-slot', mode === 'dark' && 'is-active'].filter(Boolean).join(' ')} aria-hidden="true">
          <Moon size={14} />
        </span>
        {mode === 'system' && (
          <span className="tp-slot is-active" aria-hidden="true">
            <Monitor size={13} />
          </span>
        )}
      </button>
    );
  }

  const Icon = mode === 'light' ? Sun : mode === 'dark' ? Moon : Monitor;

  return (
    <button
      type="button"
      className="theme-button"
      onClick={cycleTheme}
      aria-label={`Color theme: ${label}. Click to switch.`}
      title={`Theme: ${label}`}
    >
      <Icon size={16} />
      <span>{label}</span>
    </button>
  );
}
