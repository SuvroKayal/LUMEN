import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import HomePage from '../pages/public/HomePage';
import LibraryPage from '../pages/workspace/LibraryPage';
import { markCircuitVisited } from '../utils/progressStore';

describe('Stage 19 — Landing Page & Student Dashboard', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.dataset.theme = 'light';
  });

  it('renders 3D logic gate landing page with no processor, no ratings, and no circuit exercise cards', async () => {
    const { container } = render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /Understand\.?\s*Explore\.?\s*Master\./i })).toBeInTheDocument();
    const enterLinks = screen.getAllByRole('link', { name: /Enter LUMEN/i });
    expect(enterLinks.length).toBeGreaterThan(0);
    expect(enterLinks[0]).toHaveAttribute('href', '/app/circuits');
    await waitFor(() => {
      expect(container.querySelector('.logic-scene-root')).toBeInTheDocument();
    });
    expect(container.querySelector('.lumen-platform-wrap .plat-wordmark')).toHaveTextContent('LUMEN');
    expect(container.querySelectorAll('.gate-slab-wrap')).toHaveLength(4);
    expect(container.querySelector('.hero-chip-stage')).toBeNull();
    expect(container.querySelector('.circuit-svg')).toBeNull();
    expect(container.querySelector('.truth-table')).toBeNull();
    expect(container.querySelectorAll('.circuit-card')).toHaveLength(0);
    expect(screen.queryByText(/4\.9\/5/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/10K\+/i)).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /What is LUMEN\?/i })).toBeInTheDocument();
    expect(screen.getByText(/Why Choose LUMEN\?/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Start Your Digital Logic Journey with LUMEN/i })).toBeInTheDocument();
  });

  it('renders honest Student Dashboard empty state and updates when circuits are visited', () => {
    const { unmount } = render(
      <MemoryRouter>
        <LibraryPage />
      </MemoryRouter>
    );

    expect(screen.getByText('OVERALL PROGRESS')).toBeInTheDocument();
    expect(screen.getByText('CONCEPTS EXPLORED')).toBeInTheDocument();
    expect(screen.getByText(/No recorded attempts yet/i)).toBeInTheDocument();
    expect(screen.getByText('Recommended Starting Point')).toBeInTheDocument();
    unmount();

    markCircuitVisited('mux-4to1');

    render(
      <MemoryRouter>
        <LibraryPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Continue Learning')).toBeInTheDocument();
    expect(screen.getByText(/Visited in this browser session/i)).toBeInTheDocument();
  });
});
