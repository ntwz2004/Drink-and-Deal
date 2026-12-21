import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ShotRouletteGame from '@/pages/ShotRouletteGame';

vi.mock('@/lib/shotAudio', () => ({
  playSafeSound: vi.fn(),
  playTrapSound: vi.fn(),
  triggerTrapVibration: vi.fn(),
}));

const STORAGE_KEY = 'dd_shot_roulette_state_v1';

describe('ShotRouletteGame UI, Modes, Grids & Players Turn Tracker', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders 12-glass tray, Tension Rail, safe/trap taps, sudden-death reveal, and history', () => {
    // Seed deterministic board: 12 glasses, traps at index 1 (#2) and index 5 (#6)
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        totalGlasses: 12,
        trapCount: 2,
        mode: 'sudden-death',
        penalty: 'หมดแก้ว! 🥃',
        trapIndices: [1, 5],
        openedIndices: [],
        roundOver: false,
        roundNumber: 1,
        soundEnabled: false,
        playersEnabled: false,
        players: [],
        currentTurnIndex: 0,
        history: [],
      }),
    );

    render(
      <MemoryRouter initialEntries={['/shots']}>
        <ShotRouletteGame />
      </MemoryRouter>,
    );

    expect(screen.getByText(/เหลือ 12/)).toBeInTheDocument();
    expect(screen.getByText('ซ่อน 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ตั้งค่า · 12 แก้ว · 2 กับดัก/ })).toBeInTheDocument();

    // Tap safe glass #1 (index 0)
    fireEvent.click(screen.getByRole('button', { name: 'เปิดแก้วที่ 1' }));
    expect(screen.getByText('รอดตัวไป!')).toBeInTheDocument();
    expect(screen.getByText(/เหลือ 11/)).toBeInTheDocument();

    // Tap trap glass #2 (index 1) -> Sudden Death ends round, opens modal, reveals unhit trap #6
    fireEvent.click(screen.getByRole('button', { name: 'เปิดแก้วที่ 2' }));
    expect(screen.getByText('โดนแก้วกับดัก! · แก้ว #2')).toBeInTheDocument();
    expect(screen.getByText('เฉลยกับดัก')).toBeInTheDocument();

    // Dismiss modal to view board, then start new round
    fireEvent.click(screen.getByRole('button', { name: 'ดูเฉลยบนถาด' }));
    expect(screen.getByText(/จบรอบที่ 1 แล้ว/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'วางแก้วรอบใหม่' }));
    expect(screen.getByText(/รอบที่ 2/)).toBeInTheDocument();
  });

  it('supports last-one-standing mode, 16/20-glass 4-col grids, and optional player turns', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        totalGlasses: 12,
        trapCount: 2,
        mode: 'last-one-standing',
        penalty: 'ดื่มครึ่งแก้ว',
        trapIndices: [0, 3],
        openedIndices: [],
        roundOver: false,
        roundNumber: 1,
        soundEnabled: false,
        playersEnabled: false,
        players: [],
        currentTurnIndex: 0,
        history: [],
      }),
    );

    render(
      <MemoryRouter initialEntries={['/shots']}>
        <ShotRouletteGame />
      </MemoryRouter>,
    );

    // Hit 1st trap in last-one-standing -> round continues with 1 trap left
    fireEvent.click(screen.getByRole('button', { name: 'เปิดแก้วที่ 1' }));
    expect(screen.getByText(/ยังเหลือแก้วกับดักซ่อนอยู่อีก 1 ใบ/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'เล่นต่อ' }));

    // Enable player turns via Switch label and add 2 friends
    fireEvent.click(screen.getByRole('switch', { name: 'เปิดระบบสลับชื่อคิวคนจิ้ม' }));
    const playerInput = screen.getByPlaceholderText('พิมพ์ชื่อเพื่อนแล้วกด Enter');
    fireEvent.change(playerInput, { target: { value: 'บีม' } });
    fireEvent.click(screen.getByRole('button', { name: /^เพิ่ม$/ }));
    fireEvent.change(playerInput, { target: { value: 'ไอซ์' } });
    fireEvent.click(screen.getByRole('button', { name: /^เพิ่ม$/ }));

    expect(screen.getByText('คิวของ:')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'ข้ามตา' }));

    // Switch grid size to 20 glasses (4x5) and verify 20 glass buttons rendered
    fireEvent.click(screen.getByRole('button', { name: '20 ใบ (4×5)' }));
    expect(screen.getAllByRole('button', { name: /^เปิดแก้วที่ \d+$/ })).toHaveLength(20);
  });
});
