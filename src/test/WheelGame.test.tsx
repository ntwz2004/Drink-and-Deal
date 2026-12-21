import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import WheelGame from '@/pages/WheelGame';

vi.mock('@/hooks/useGameSession', () => ({
  useGameSession: () => ({
    loaded: true,
    initial: null,
    save: vi.fn(),
    clear: vi.fn(),
  }),
}));

describe('WheelGame UI, Color Collision Fix & Thai Truncation', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('prevents spinning with <2 players, avoids 7-player color collision, spins and removes winner', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/wheel']}>
        <WheelGame />
      </MemoryRouter>,
    );

    // Initial state: spin disabled and mobile-accurate Thai prompt
    expect(screen.getByRole('button', { name: 'หมุนวงล้อ' })).toBeDisabled();
    expect(screen.getByText('ใส่ชื่อเพื่อนอย่างน้อย 2 คนก่อน แล้วค่อยหมุน')).toBeInTheDocument();
    expect(screen.queryByText(/ด้านขวา/)).not.toBeInTheDocument();

    const input = screen.getByPlaceholderText('พิมพ์ชื่อเพื่อนแล้วกด Enter');
    const addBtn = screen.getByRole('button', { name: /เพิ่ม/i });

    const sevenPlayers = [
      'พี่บีมสุดหล่อประจำโต๊ะ',
      'ไอซ์',
      'มิ้นท์',
      'ก้อง',
      'น้ำตาล',
      'เต้',
      'แพรว',
    ];

    for (const name of sevenPlayers) {
      fireEvent.change(input, { target: { value: name } });
      fireEvent.click(addBtn);
    }

    expect(screen.getByText('7 / 12 คน')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'หมุนวงล้อ' })).not.toBeDisabled();

    // Verify 7 slices rendered and slice 0 vs slice 6 do NOT collide with identical fill color
    const slicePaths = container.querySelectorAll('svg path[d^="M100 100"]');
    expect(slicePaths).toHaveLength(7);
    expect(slicePaths[0].getAttribute('fill')).not.toBe(slicePaths[6].getAttribute('fill'));

    // Verify long Thai name is cleanly truncated with ellipsis without throwing in jsdom
    const svgTexts = Array.from(container.querySelectorAll('svg text')).map(
      (node) => node.textContent ?? '',
    );
    expect(svgTexts.some((t) => t.startsWith('พี่บีม') && t.endsWith('…'))).toBe(true);

    // Deterministic spin -> lands on index 1 ('ไอซ์')
    vi.spyOn(Math, 'random').mockReturnValue(0.2);
    fireEvent.click(screen.getByRole('button', { name: 'หมุนวงล้อ' }));
    act(() => {
      vi.advanceTimersByTime(4300);
    });

    expect(screen.getByText('วงล้อหยุดที่')).toBeInTheDocument();
    expect(screen.getByText('ผู้โชคดีรอบล่าสุด')).toBeInTheDocument();

    // Remove winner from wheel inside result dialog
    fireEvent.click(screen.getByRole('button', { name: /เอาชื่อนี้ออกจากวงล้อ/i }));
    expect(screen.getByText('6 / 12 คน')).toBeInTheDocument();

    // Remove one more via chip X button
    fireEvent.click(screen.getByRole('button', { name: 'ลบ ก้อง' }));
    expect(screen.getByText('5 / 12 คน')).toBeInTheDocument();

    // Reset all names
    fireEvent.click(screen.getByRole('button', { name: /ล้างรายชื่อทั้งหมด/i }));
    expect(screen.getByText('0 / 12 คน')).toBeInTheDocument();
    expect(screen.getByText('ยังไม่มีชื่อบนวงล้อ')).toBeInTheDocument();
  });
});
