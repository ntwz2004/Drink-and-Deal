import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import BlackoutDeckGame from '@/pages/BlackoutDeckGame';
import Home from '@/pages/Home';

const STORAGE_KEY = 'dd_blackout_deck_state_v1';

describe('BlackoutDeckGame UI & Persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers();
  });

  it('renders Home with all 5 games including Blackout Deck link', () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    );

    expect(screen.getAllByText('การ์ดสายแข็ง').length).toBeGreaterThanOrEqual(1);
    const links = screen.getAllByRole('link', { name: /การ์ดสายแข็ง/i });
    expect(links.some((link) => link.getAttribute('href') === '/blackout')).toBe(true);
  });

  it('draws a card, updates HUD/history, switches intensity, and persists across remount', () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/blackout']}>
        <BlackoutDeckGame />
      </MemoryRouter>,
    );

    // Initially 30 cards remaining
    expect(screen.getByText('เหลือ 30 / 30 ใบ')).toBeInTheDocument();

    // Switch intensity to Inferno
    fireEvent.click(screen.getByRole('button', { name: /นรกแตก/i }));
    expect(screen.getByText(/โหมดนรกแตกทำงานอยู่/i)).toBeInTheDocument();

    // Draw first card
    fireEvent.click(screen.getByRole('button', { name: /จั่วการ์ดใบแรก/i }));
    act(() => {
      vi.advanceTimersByTime(700);
    });

    // Deck count decreased to 29 and history recorded 1 item
    expect(screen.getByText('#1')).toBeInTheDocument();
    const savedRaw = window.localStorage.getItem(STORAGE_KEY);
    expect(savedRaw).toBeTruthy();
    const saved = JSON.parse(savedRaw!);
    expect(saved.deckIds).toHaveLength(29);
    expect(saved.intensity).toBe('inferno');
    expect(saved.history).toHaveLength(1);

    // Remount and verify persistence restores state seamlessly
    unmount();
    render(
      <MemoryRouter initialEntries={['/blackout']}>
        <BlackoutDeckGame />
      </MemoryRouter>,
    );

    expect(screen.getByText(/โหมดนรกแตกทำงานอยู่/i)).toBeInTheDocument();
    expect(screen.getByText('#1')).toBeInTheDocument();
  });

  it('tracks x2 multiplier banner and active curse countdown automatically across draws', () => {
    // Seed a deterministic 3-card deck: curse-1 -> chaos-1 (x2) -> inst-1
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        deckIds: ['curse-1', 'chaos-1', 'inst-1'],
        currentDraw: null,
        activeCurses: [],
        reverseShields: [],
        nextMultiplier: 1,
        intensity: 'hardcore',
        customCards: [],
        disabledCardIds: [],
        playersEnabled: false,
        players: [],
        currentTurnIndex: 0,
        history: [],
        soundEnabled: false,
        roundNumber: 1,
        drawCount: 0,
      }),
    );

    render(
      <MemoryRouter initialEntries={['/blackout']}>
        <BlackoutDeckGame />
      </MemoryRouter>,
    );

    // Draw 1: Curse card -> Active Effects Bar shows เหลือ 3 ตา
    fireEvent.click(screen.getByRole('button', { name: /จั่วการ์ดใบแรก/i }));
    act(() => {
      vi.advanceTimersByTime(700);
    });
    expect(screen.getByText('เหลือ 3 ตา')).toBeInTheDocument();

    // Draw 2: x2 Chaos card -> Curse counts down to เหลือ 2 ตา AND x2 banner appears
    fireEvent.click(screen.getByRole('button', { name: /จั่วการ์ดใบถัดไป/i }));
    act(() => {
      vi.advanceTimersByTime(700);
    });
    expect(screen.getByText('เหลือ 2 ตา')).toBeInTheDocument();
    expect(screen.getByText(/ตาถัดไปคูณ 2 \(x2\)/)).toBeInTheDocument();

    // Draw 3: Instant card -> Curse counts down to เหลือ 1 ตา, x2 applies & banner resets
    fireEvent.click(screen.getByRole('button', { name: /จั่วการ์ดใบถัดไป/i }));
    act(() => {
      vi.advanceTimersByTime(700);
    });
    expect(screen.getByText('เหลือ 1 ตา')).toBeInTheDocument();
    expect(screen.queryByText(/ตาถัดไปคูณ 2 \(x2\)/)).not.toBeInTheDocument();
    expect(screen.getByText(/บทลงโทษรอบนี้ \(คูณสอง!\)/)).toBeInTheDocument();
  });
});
