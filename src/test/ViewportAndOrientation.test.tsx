import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, act, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useMediaQuery, useViewportSize, useViewportStabilizer } from '@/hooks/useViewport';
import ShotRouletteGame from '@/pages/ShotRouletteGame';

function setWindowSize(width: number, height: number) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: height });
  Object.defineProperty(document.documentElement, 'clientWidth', {
    configurable: true,
    writable: true,
    value: width,
  });
}

function createMockMatchMedia(initialMatches: boolean) {
  let matches = initialMatches;
  const listeners = new Set<(event: MediaQueryListEvent) => void>();

  const mql = {
    get matches() {
      return matches;
    },
    media: '(min-width: 1024px)',
    onchange: null,
    addEventListener: (_type: string, cb: (event: MediaQueryListEvent) => void) => {
      listeners.add(cb);
    },
    removeEventListener: (_type: string, cb: (event: MediaQueryListEvent) => void) => {
      listeners.delete(cb);
    },
    addListener: (cb: (event: MediaQueryListEvent) => void) => {
      listeners.add(cb);
    },
    removeListener: (cb: (event: MediaQueryListEvent) => void) => {
      listeners.delete(cb);
    },
    dispatchEvent: () => true,
  };

  return {
    matchMedia: vi.fn().mockImplementation(() => mql),
    setMatches(next: boolean) {
      matches = next;
      const event = { matches: next, media: mql.media } as MediaQueryListEvent;
      listeners.forEach((cb) => cb(event));
    },
  };
}

function ViewportProbe() {
  useViewportStabilizer();
  const vp = useViewportSize();
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  return (
    <div>
      <span data-testid="vp-width">{vp.width}</span>
      <span data-testid="vp-height">{vp.height}</span>
      <span data-testid="vp-orientation">{vp.isLandscape ? 'landscape' : 'portrait'}</span>
      <span data-testid="vp-desktop">{isDesktop ? 'desktop' : 'compact'}</span>
    </div>
  );
}

describe('iPad Viewport & Orientation Stability', () => {
  const originalMatchMedia = window.matchMedia;
  const originalScrollTo = window.scrollTo;

  beforeEach(() => {
    window.localStorage.clear();
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    window.scrollTo = originalScrollTo;
    document.documentElement.style.removeProperty('--app-height');
    document.documentElement.style.removeProperty('--app-width');
  });

  it('tracks iPad Air portrait <-> landscape orientation changes and updates CSS viewport vars', () => {
    const mm = createMockMatchMedia(false);
    window.matchMedia = mm.matchMedia as unknown as typeof window.matchMedia;

    setWindowSize(820, 1180);
    render(<ViewportProbe />);

    expect(screen.getByTestId('vp-width')).toHaveTextContent('820');
    expect(screen.getByTestId('vp-height')).toHaveTextContent('1180');
    expect(screen.getByTestId('vp-orientation')).toHaveTextContent('portrait');
    expect(screen.getByTestId('vp-desktop')).toHaveTextContent('compact');
    expect(document.documentElement.style.getPropertyValue('--app-height')).toBe('1180px');

    act(() => {
      setWindowSize(1180, 820);
      mm.setMatches(true);
      window.dispatchEvent(new Event('orientationchange'));
      window.dispatchEvent(new Event('resize'));
    });

    expect(screen.getByTestId('vp-width')).toHaveTextContent('1180');
    expect(screen.getByTestId('vp-height')).toHaveTextContent('820');
    expect(screen.getByTestId('vp-orientation')).toHaveTextContent('landscape');
    expect(screen.getByTestId('vp-desktop')).toHaveTextContent('desktop');
    expect(document.documentElement.style.getPropertyValue('--app-height')).toBe('820px');
  });

  it('auto-closes Shot Roulette mobile settings sheet when rotating iPad portrait -> landscape', () => {
    const mm = createMockMatchMedia(false);
    window.matchMedia = mm.matchMedia as unknown as typeof window.matchMedia;
    setWindowSize(834, 1194);

    render(
      <MemoryRouter initialEntries={['/shots']}>
        <ShotRouletteGame />
      </MemoryRouter>,
    );

    const mobileSettingsBtn = screen.getByRole('button', {
      name: /ตั้งค่า · 12 แก้ว · 2 กับดัก/,
    });
    fireEvent.click(mobileSettingsBtn);

    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Rotate iPad Pro 11" from portrait (834px < 1024px) to landscape (1194px >= 1024px)
    act(() => {
      setWindowSize(1194, 834);
      mm.setMatches(true);
      window.dispatchEvent(new Event('orientationchange'));
      window.dispatchEvent(new Event('resize'));
    });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
