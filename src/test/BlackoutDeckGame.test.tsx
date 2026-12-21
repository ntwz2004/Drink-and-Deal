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

  it('deals 30 random cards per round from 60, updates count/history, switches intensity, and persists across remount', () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/blackout']}>
        <BlackoutDeckGame />
      </MemoryRouter>,
    );

    // Initially 30 cards dealt for the round from the 60-card pool
    expect(screen.getByText('เหลือ 30 / 30 ใบ')).toBeInTheDocument();
    expect(screen.getByText(/สุ่มจาก 60 ใบ/)).toBeInTheDocument();

    // Switch intensity to Inferno
    fireEvent.click(screen.getByRole('button', { name: /นรกแตก/i }));
    expect(screen.getByText(/โหมดนรกแตกทำงานอยู่/i)).toBeInTheDocument();

    // Draw first card
    fireEvent.click(screen.getByRole('button', { name: /จั่วการ์ดใบแรก/i }));
    act(() => {
      vi.advanceTimersByTime(500);
    });

    // Deck count decreased to 29 / 30 and history recorded 1 item
    expect(screen.getByText('29 / 30 ใบ')).toBeInTheDocument();
    const savedRaw = window.localStorage.getItem(STORAGE_KEY);
    expect(savedRaw).toBeTruthy();
    const saved = JSON.parse(savedRaw!);
    expect(saved.deckIds).toHaveLength(29);
    expect(saved.roundDeckSize).toBe(30);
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

    // Reshuffle deals a fresh 30-card round from the 60-card pool and increments round number
    fireEvent.click(screen.getByRole('button', { name: /สับใหม่/i }));
    expect(screen.getByText('เหลือ 30 / 30 ใบ')).toBeInTheDocument();
    expect(screen.getByText(/รอบที่ 2/)).toBeInTheDocument();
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

  it('renders dynamic rolled shirt color, battery target %, and age rules with working re-roll button', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        deckIds: ['inst-2', 'inst-3', 'inst-8'],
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

    // 1. Shirt color card (inst-2)
    fireEvent.click(screen.getByRole('button', { name: /จั่วการ์ดใบแรก/i }));
    act(() => {
      vi.advanceTimersByTime(500);
    });
    const shirtBadgeBefore = screen.getByText(/สีที่สุ่มได้:/).textContent;
    fireEvent.click(screen.getByRole('button', { name: /สุ่มสีเสื้อใหม่/i }));
    const shirtBadgeAfter = screen.getByText(/สีที่สุ่มได้:/).textContent;
    expect(shirtBadgeAfter).not.toBe(shirtBadgeBefore);

    // 2. Battery closest number card (inst-3)
    fireEvent.click(screen.getByRole('button', { name: /จั่วการ์ดใบถัดไป/i }));
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByText('เป้าหมายรอบนี้')).toBeInTheDocument();
    const batteryTitleBefore = screen.getByRole('heading', { level: 2 }).textContent;
    expect(batteryTitleBefore).toMatch(/แบตใกล้ \d+% สุดโดน!/);
    fireEvent.click(screen.getByRole('button', { name: /สุ่มเลขแบตใหม่/i }));
    const batteryTitleAfter = screen.getByRole('heading', { level: 2 }).textContent;
    expect(batteryTitleAfter).toMatch(/แบตใกล้ \d+% สุดโดน!/);
    expect(batteryTitleAfter).not.toBe(batteryTitleBefore);

    // 3. Age/birthday card (inst-8) — even on the last card in deck, re-roll still works!
    fireEvent.click(screen.getByRole('button', { name: /จั่วการ์ดใบถัดไป/i }));
    act(() => {
      vi.advanceTimersByTime(500);
    });
    const ageBadgeBefore = screen.getByText(/สุ่มได้:/).textContent;
    fireEvent.click(screen.getByRole('button', { name: /สุ่มเงื่อนไขอายุใหม่/i }));
    const ageBadgeAfter = screen.getByText(/สุ่มได้:/).textContent;
    expect(ageBadgeAfter).not.toBe(ageBadgeBefore);
  });

  it('syncs active curse strip when re-rolling a dynamic curse and supports new dynamic duel/chaos cards', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        deckIds: ['curse-8', 'duel-10', 'chaos-7'],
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

    // 1. Dynamic curse (curse-8): re-rolling updates both card heading and active curse strip
    fireEvent.click(screen.getByRole('button', { name: /จั่วการ์ดใบแรก/i }));
    act(() => {
      vi.advanceTimersByTime(500);
    });
    const curseTitleBefore = screen.getByRole('heading', { level: 2 }).textContent!;
    expect(screen.getAllByText(curseTitleBefore).length).toBeGreaterThanOrEqual(2);
    fireEvent.click(screen.getByRole('button', { name: /สุ่มคำต้องห้ามใหม่/i }));
    const curseTitleAfter = screen.getByRole('heading', { level: 2 }).textContent!;
    expect(curseTitleAfter).not.toBe(curseTitleBefore);
    expect(screen.getAllByText(curseTitleAfter).length).toBeGreaterThanOrEqual(2);

    // 2. Dynamic duel stopwatch (duel-10)
    fireEvent.click(screen.getByRole('button', { name: /จั่วการ์ดใบถัดไป/i }));
    act(() => {
      vi.advanceTimersByTime(500);
    });
    const duelBefore = screen.getByRole('heading', { level: 2 }).textContent!;
    expect(duelBefore).toMatch(/ดวลจับเวลา \d+\.00 วิ!/);
    fireEvent.click(screen.getByRole('button', { name: /สุ่มเวลาเป้าหมายใหม่/i }));
    expect(screen.getByRole('heading', { level: 2 }).textContent).not.toBe(duelBefore);

    // 3. Dynamic chaos dice (chaos-7)
    fireEvent.click(screen.getByRole('button', { name: /จั่วการ์ดใบถัดไป/i }));
    act(() => {
      vi.advanceTimersByTime(500);
    });
    const diceBefore = screen.getByText(/สุ่มได้: แต้ม \d/).textContent!;
    fireEvent.click(screen.getByRole('button', { name: /ทอยลูกเต๋าใหม่/i }));
    expect(screen.getByText(/สุ่มได้: แต้ม \d/).textContent).not.toBe(diceBefore);
  });

  it('auto-migrates a legacy mid-round 48-card saved deck into a fresh 30-card round from the 60-card pool', () => {
    // 48 distinct valid default card IDs simulating an old 60-card mid-round save
    const legacy48Ids = [
      ...Array.from({ length: 20 }, (_, i) => `inst-${i + 1}`),
      ...Array.from({ length: 14 }, (_, i) => `curse-${i + 1}`),
      ...Array.from({ length: 14 }, (_, i) => `duel-${i + 1}`),
    ];
    expect(legacy48Ids).toHaveLength(48);

    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        deckIds: legacy48Ids,
        roundDeckSize: 48,
        currentDraw: {
          drawId: 'legacy-1',
          card: {
            id: 'chaos-1',
            title: 'คูณสองใบถัดไป!',
            description: 'test',
            type: 'chaos',
            basePenalty: 'ใบถัดไปดื่ม ×2',
          },
          multiplier: 1,
          playerName: null,
        },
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
        drawCount: 12,
      }),
    );

    render(
      <MemoryRouter initialEntries={['/blackout']}>
        <BlackoutDeckGame />
      </MemoryRouter>,
    );

    expect(screen.getByText('เหลือ 30 / 30 ใบ')).toBeInTheDocument();
    expect(screen.getByText(/สุ่มจาก 60 ใบ/)).toBeInTheDocument();
  });
});
