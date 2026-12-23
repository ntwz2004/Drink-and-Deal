import { useEffect, useState } from 'react';

export interface ViewportSize {
  width: number;
  height: number;
  isLandscape: boolean;
}

function readViewportSize(): ViewportSize {
  if (typeof window === 'undefined') {
    return { width: 1024, height: 768, isLandscape: true };
  }
  const vv = window.visualViewport;
  const width = Math.round(document.documentElement.clientWidth || window.innerWidth);
  const height = Math.round(vv?.height ?? window.innerHeight);
  return {
    width,
    height,
    isLandscape: width > height,
  };
}

/**
 * Keeps CSS `--app-height` / `--app-width` synced with iPadOS Safari's visualViewport
 * and clears stale WebKit horizontal/vertical scroll offsets after portrait <-> landscape rotation.
 */
export function useViewportStabilizer(): void {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const root = document.documentElement;
    let prevIsLandscape = window.innerWidth > window.innerHeight;
    let rafId: number | null = null;
    const settleTimers: Array<ReturnType<typeof setTimeout>> = [];

    const clearSettleTimers = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      while (settleTimers.length > 0) {
        const id = settleTimers.pop();
        if (id !== undefined) clearTimeout(id);
      }
    };

    const syncViewportMetrics = (reclampScroll: boolean) => {
      const { width, height } = readViewportSize();
      root.style.setProperty('--app-width', `${width}px`);
      root.style.setProperty('--app-height', `${height}px`);

      if (reclampScroll) {
        const maxScrollY = Math.max(0, document.documentElement.scrollHeight - height);
        const currentX = window.scrollX;
        const currentY = window.scrollY;
        const clampedY = Math.min(currentY, maxScrollY);
        if (currentX !== 0 || clampedY !== currentY) {
          window.scrollTo(0, clampedY);
        }
      }
    };

    const scheduleOrientationSettle = () => {
      clearSettleTimers();
      syncViewportMetrics(true);
      rafId = requestAnimationFrame(() => {
        syncViewportMetrics(true);
      });
      // iPadOS Safari animates rotation and toolbar resize over ~120–320ms
      settleTimers.push(setTimeout(() => syncViewportMetrics(true), 120));
      settleTimers.push(setTimeout(() => syncViewportMetrics(true), 320));
    };

    const handleResize = () => {
      const nextIsLandscape = window.innerWidth > window.innerHeight;
      const orientationFlipped = nextIsLandscape !== prevIsLandscape;
      prevIsLandscape = nextIsLandscape;

      if (orientationFlipped) {
        scheduleOrientationSettle();
      } else {
        syncViewportMetrics(false);
      }
    };

    const handleOrientationChange = () => {
      prevIsLandscape = window.innerWidth > window.innerHeight;
      scheduleOrientationSettle();
    };

    const handlePageShow = () => {
      syncViewportMetrics(true);
    };

    syncViewportMetrics(false);

    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('orientationchange', handleOrientationChange, { passive: true });
    window.addEventListener('pageshow', handlePageShow, { passive: true });

    const vv = window.visualViewport;
    vv?.addEventListener('resize', handleResize, { passive: true });

    const screenOrientation = window.screen?.orientation;
    screenOrientation?.addEventListener?.('change', handleOrientationChange);

    return () => {
      clearSettleTimers();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleOrientationChange);
      window.removeEventListener('pageshow', handlePageShow);
      vv?.removeEventListener('resize', handleResize);
      screenOrientation?.removeEventListener?.('change', handleOrientationChange);
    };
  }, []);
}

/**
 * Tracks viewport width, height, and orientation with post-rotation settle ticks
 * so iPad Safari never gets stuck on stale pre-rotation dimensions.
 */
export function useViewportSize(): ViewportSize {
  const [size, setSize] = useState<ViewportSize>(() => readViewportSize());

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let rafId: number | null = null;
    const settleTimers: Array<ReturnType<typeof setTimeout>> = [];

    const clearPending = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      while (settleTimers.length > 0) {
        const id = settleTimers.pop();
        if (id !== undefined) clearTimeout(id);
      }
    };

    const update = () => {
      const next = readViewportSize();
      setSize((prev) =>
        prev.width === next.width && prev.height === next.height && prev.isLandscape === next.isLandscape
          ? prev
          : next,
      );
    };

    const handleOrientation = () => {
      clearPending();
      update();
      rafId = requestAnimationFrame(update);
      settleTimers.push(setTimeout(update, 150));
      settleTimers.push(setTimeout(update, 320));
    };

    update();
    window.addEventListener('resize', update, { passive: true });
    window.addEventListener('orientationchange', handleOrientation, { passive: true });

    const vv = window.visualViewport;
    vv?.addEventListener('resize', update, { passive: true });

    const screenOrientation = window.screen?.orientation;
    screenOrientation?.addEventListener?.('change', handleOrientation);

    return () => {
      clearPending();
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', handleOrientation);
      vv?.removeEventListener('resize', update);
      screenOrientation?.removeEventListener?.('change', handleOrientation);
    };
  }, []);

  return size;
}

/**
 * Subscribes to a CSS media query safely across Safari, iPadOS WebKit, and test environments.
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    const mql = window.matchMedia(query);
    const onChange = (event?: MediaQueryListEvent) => {
      setMatches(event ? event.matches : mql.matches);
    };

    onChange();

    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }

    // Legacy Safari fallback
    mql.addListener(onChange);
    return () => mql.removeListener(onChange);
  }, [query]);

  return matches;
}
