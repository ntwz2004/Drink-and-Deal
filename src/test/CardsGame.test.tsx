import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Index from '@/pages/Index';

vi.mock('@/hooks/useGameSession', () => ({
  useGameSession: () => ({
    loaded: true,
    initial: null,
    save: vi.fn(),
    clear: vi.fn(),
  }),
}));

describe('Playing Cards Game (Index + RulesModal + HistoryPanel)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('draws cards, shows rule placard, records history sheet, edits rules, and resets deck', () => {
    render(
      <MemoryRouter initialEntries={['/cards']}>
        <Index />
      </MemoryRouter>,
    );

    // Initial 52-card state
    expect(screen.getByText('52 / 52 ใบ')).toBeInTheDocument();
    expect(screen.getByText('เหลือ 52 / 52 ใบ')).toBeInTheDocument();

    // Draw first card
    fireEvent.click(screen.getByRole('button', { name: /จั่วไพ่ใบแรก/i }));
    act(() => {
      vi.advanceTimersByTime(900);
    });

    expect(screen.getByText('51 / 52 ใบ')).toBeInTheDocument();
    expect(screen.getByText('กติการอบนี้')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /จั่วไพ่ใบถัดไป/i })).toBeInTheDocument();

    // Open History Sheet and verify drawn card appears with ใบล่าสุด badge
    fireEvent.click(screen.getByRole('button', { name: /ประวัติการจั่ว/i }));
    expect(screen.getByText('ประวัติการจั่วไพ่')).toBeInTheDocument();
    expect(screen.getByText(/เรียงจากใบล่าสุดที่เพิ่งเปิด \(1 ใบ\)/)).toBeInTheDocument();
    expect(screen.getByText('ใบล่าสุด')).toBeInTheDocument();

    // Close History Sheet
    fireEvent.click(screen.getByRole('button', { name: 'ปิดหน้าต่าง' }));

    // Open Rules Modal, edit Ace rule, save, then reset back to กติกาเดิม
    fireEvent.click(screen.getByRole('button', { name: /ตั้งค่ากติกา/i }));
    expect(screen.getByText('ตั้งค่ากติกาไพ่ปาร์ตี้')).toBeInTheDocument();

    const aceInput = screen.getByPlaceholderText('กติกาของไพ่ A') as HTMLInputElement;
    fireEvent.change(aceInput, { target: { value: 'หมดแก้วทันที!' } });
    expect(aceInput.value).toBe('หมดแก้วทันที!');

    fireEvent.click(screen.getByRole('button', { name: 'บันทึกกติกา' }));

    // Re-open Rules Modal to verify persistence and test กติกาเดิม
    fireEvent.click(screen.getByRole('button', { name: /ตั้งค่ากติกา/i }));
    expect((screen.getByPlaceholderText('กติกาของไพ่ A') as HTMLInputElement).value).toBe(
      'หมดแก้วทันที!',
    );
    fireEvent.click(screen.getByRole('button', { name: /กติกาเดิม/i }));
    expect((screen.getByPlaceholderText('กติกาของไพ่ A') as HTMLInputElement).value).toBe(
      'ดื่มคนเดียว 1 รอบ',
    );
    fireEvent.click(screen.getByRole('button', { name: 'บันทึกกติกา' }));

    // Reshuffle deck
    fireEvent.click(screen.getByRole('button', { name: /สับไพ่ใหม่/i }));
    expect(screen.getByText('52 / 52 ใบ')).toBeInTheDocument();
    expect(screen.getByText('เหลือ 52 / 52 ใบ')).toBeInTheDocument();
  });

  it('draws through all 52 cards and offers reshuffle CTA when empty', () => {
    render(
      <MemoryRouter initialEntries={['/cards']}>
        <Index />
      </MemoryRouter>,
    );

    for (let i = 0; i < 52; i++) {
      const drawBtn = screen.getByRole('button', { name: /จั่วไพ่ใบ/i });
      fireEvent.click(drawBtn);
      act(() => {
        vi.advanceTimersByTime(900);
      });
    }

    expect(screen.getByText('0 / 52 ใบ')).toBeInTheDocument();
    expect(screen.getByText('จั่วครบทั้งสำรับแล้ว')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /สับไพ่เริ่มรอบใหม่/i }));
    expect(screen.getByText('52 / 52 ใบ')).toBeInTheDocument();
  }, 15_000);
});
