import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import DiceGame from '@/pages/DiceGame';

vi.mock('@/hooks/useGameSession', () => ({
  useGameSession: () => ({
    loaded: true,
    initial: null,
    save: vi.fn(),
    clear: vi.fn(),
  }),
}));

describe('DiceGame Multi-Dice & Max 6 Players', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('allows adding up to 6 dice and removing down to 1 while keeping player inputs fixed at 6', () => {
    render(
      <MemoryRouter initialEntries={['/dice']}>
        <DiceGame />
      </MemoryRouter>,
    );

    // Starts with 1 die and strictly 6 player inputs
    expect(screen.getByTestId('dice-count-value')).toHaveTextContent('1 ลูก');
    expect(screen.getAllByRole('button', { name: /ทอยลูกเต๋า 3 มิติ ลูกที่/i })).toHaveLength(1);
    expect(screen.getAllByPlaceholderText(/ชื่อเพื่อนหน้า \d/)).toHaveLength(6);

    const addBtn = screen.getByRole('button', { name: 'เพิ่มจำนวนลูกเต๋า' });
    const removeBtn = screen.getByRole('button', { name: 'ลดจำนวนลูกเต๋า' });
    expect(removeBtn).toBeDisabled();

    // Add up to 6 dice
    for (let i = 0; i < 5; i++) {
      fireEvent.click(addBtn);
    }

    expect(screen.getByTestId('dice-count-value')).toHaveTextContent('6 ลูก');
    expect(screen.getAllByRole('button', { name: /ทอยลูกเต๋า 3 มิติ ลูกที่/i })).toHaveLength(6);
    expect(addBtn).toBeDisabled();
    // Player inputs remain strictly max 6
    expect(screen.getAllByPlaceholderText(/ชื่อเพื่อนหน้า \d/)).toHaveLength(6);

    // Reduce back to 2 dice
    for (let i = 0; i < 4; i++) {
      fireEvent.click(removeBtn);
    }
    expect(screen.getByTestId('dice-count-value')).toHaveTextContent('2 ลูก');
    expect(screen.getAllByRole('button', { name: /ทอยลูกเต๋า 3 มิติ ลูกที่/i })).toHaveLength(2);
  });

  it('rolls multiple dice, calculates total sum, and highlights all matched players including doubles', () => {
    render(
      <MemoryRouter initialEntries={['/dice']}>
        <DiceGame />
      </MemoryRouter>,
    );

    // Fill player names for faces 2 and 5
    fireEvent.change(screen.getByPlaceholderText('ชื่อเพื่อนหน้า 2'), {
      target: { value: 'บีม' },
    });
    fireEvent.change(screen.getByPlaceholderText('ชื่อเพื่อนหน้า 5'), {
      target: { value: 'ไอซ์' },
    });

    // Increase to 3 dice
    const addBtn = screen.getByRole('button', { name: 'เพิ่มจำนวนลูกเต๋า' });
    fireEvent.click(addBtn);
    fireEvent.click(addBtn);
    expect(screen.getByTestId('dice-count-value')).toHaveTextContent('3 ลูก');

    // Deterministic roll: faces [2, 2, 5] => sum 9, บีม ×2, ไอซ์ ×1
    const randomValues = [0.2, 0.25, 0.75];
    let idx = 0;
    vi.spyOn(Math, 'random').mockImplementation(() => randomValues[idx++ % randomValues.length]);

    fireEvent.click(screen.getByRole('button', { name: /โยนลูกเต๋า 3 ลูก/i }));
    act(() => {
      vi.advanceTimersByTime(1800);
    });

    expect(screen.getByText('ทอย 3 ลูก · ผลรวม 9 แต้ม')).toBeInTheDocument();
    expect(screen.getByText('โดนเบิ้ล ×2')).toBeInTheDocument();
    expect(screen.getByText('บีม')).toBeInTheDocument();
    expect(screen.getByText('ไอซ์')).toBeInTheDocument();
  });
});
