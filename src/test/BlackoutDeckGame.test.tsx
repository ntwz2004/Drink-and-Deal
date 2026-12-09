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

  it('draws a card, updates count/history, switches intensity, and persists across remount', () => {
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
      vi.advanceTimersByTime(500);
    });

    // Deck count decreased to 29 and history recorded 1 item
    expect(screen.getByText('29 / 30 ใบ')).toBeInTheDocument();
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
    expect(screen.getByText('29 / 30 ใบ')).toBeInTheDocument();
  });

  it('tracks x2 multiplier banner, active curse countdown, and skipping a card cleanly', () => {
    // Seed a deterministic 4-card deck: curse-1 -> chaos-1 (x2) -> inst-1 -> duel-1
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        deckIds: ['curse-1', 'chaos-1', 'inst-1', 'duel-1'],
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

    // Draw 1: Curse card -> Active Effects shows เหลือ 3 ตา
    fireEvent.click(screen.getByRole('button', { name: /จั่วการ์ดใบแรก/i }));
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByText('เหลือ 3 ตา')).toBeInTheDocument();

    // Draw 2: x2 Chaos card -> Curse counts down to เหลือ 2 ตา AND x2 banner appears
    fireEvent.click(screen.getByRole('button', { name: /จั่วการ์ดใบถัดไป/i }));
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByText('เหลือ 2 ตา')).toBeInTheDocument();
    expect(screen.getByText(/ตาถัดไปคูณ 2 \(x2\)/)).toBeInTheDocument();

    // Draw 3: Instant card -> Curse counts down to เหลือ 1 ตา, x2 applies & banner resets
    fireEvent.click(screen.getByRole('button', { name: /จั่วการ์ดใบถัดไป/i }));
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByText('เหลือ 1 ตา')).toBeInTheDocument();
    expect(screen.queryByText(/ตาถัดไปคูณ 2 \(x2\)/)).not.toBeInTheDocument();
    expect(screen.getByText(/บทลงโทษรอบนี้ \(คูณสอง!\)/)).toBeInTheDocument();

    // Skip current card -> replaces with duel-1 WITHOUT decrementing active curse further, keeping ×2!
    fireEvent.click(screen.getByRole('button', { name: /ข้ามใบนี้/i }));
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByText('เป่ายิ้งฉุบวัดดวง')).toBeInTheDocument();
    expect(screen.getByText('เหลือ 1 ตา')).toBeInTheDocument();
    expect(screen.getByText(/บทลงโทษรอบนี้ \(คูณสอง!\)/)).toBeInTheDocument();
  });

  it('switches to dedicated Shot Mode (สายช็อต) with 1/4-1 shot tiers and true x2 doubling', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        deckIds: ['inst-2', 'inst-3', 'chaos-1', 'duel-1'],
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

    // Switch to สายช็อต
    fireEvent.click(screen.getByRole('button', { name: /สายช็อต/i }));
    expect(screen.getByText(/โหมดสายช็อต — 1\/4 · 1\/2 · 3\/4 ถึง 1 เป๊กเต็ม/i)).toBeInTheDocument();

    // Draw inst-2 -> 1/4 เป๊ก
    fireEvent.click(screen.getByRole('button', { name: /จั่วการ์ดใบแรก/i }));
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByText('1/4 เป๊ก')).toBeInTheDocument();

    // Draw inst-3 -> 3/4 เป๊ก
    fireEvent.click(screen.getByRole('button', { name: /จั่วการ์ดใบถัดไป/i }));
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByText('3/4 เป๊ก')).toBeInTheDocument();

    // Draw chaos-1 (x2) then duel-1 (1 เป๊กเต็ม) -> truly doubles to 2 เป๊กเต็ม! (×2)
    fireEvent.click(screen.getByRole('button', { name: /จั่วการ์ดใบถัดไป/i }));
    act(() => {
      vi.advanceTimersByTime(500);
    });
    fireEvent.click(screen.getByRole('button', { name: /จั่วการ์ดใบถัดไป/i }));
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByText('2 เป๊กเต็ม! (×2)')).toBeInTheDocument();
  });
});
