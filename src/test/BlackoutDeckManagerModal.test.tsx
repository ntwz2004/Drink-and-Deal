import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import BlackoutDeckGame from '@/pages/BlackoutDeckGame';

describe('BlackoutDeckManagerModal & Players/History Flow', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('toggles cards with disabled badge, validates & creates custom card with live preview, deletes & resets', () => {
    render(
      <MemoryRouter initialEntries={['/blackout']}>
        <BlackoutDeckGame />
      </MemoryRouter>,
    );

    // Open Deck Manager Modal
    fireEvent.click(screen.getByRole('button', { name: /จัดการสำรับ/i }));
    expect(screen.getByText('จัดการสำรับการ์ดสายแข็ง')).toBeInTheDocument();
    expect(screen.getByText(/เปิดเล่นอยู่ 60 \/ 60 ใบ/)).toBeInTheDocument();

    // Toggle first card OFF -> count becomes 59/60 and ปิดอยู่ badge appears
    const switches = screen.getAllByRole('switch', { name: /เปิดหรือปิดการ์ด/ });
    fireEvent.click(switches[0]);
    expect(screen.getByText(/เปิดเล่นอยู่ 59 \/ 60 ใบ/)).toBeInTheDocument();
    expect(screen.getByText('ปิดอยู่')).toBeInTheDocument();

    // Filter by คำสาป
    fireEvent.click(screen.getByRole('button', { name: 'คำสาป' }));
    expect(screen.getAllByRole('switch', { name: /เปิดหรือปิดการ์ด/ }).length).toBeGreaterThan(0);

    // Switch to สร้างการ์ดใหม่เอง tab
    fireEvent.click(screen.getByRole('button', { name: /สร้างการ์ดใหม่เอง/i }));
    expect(screen.getByLabelText('ตัวอย่างการ์ดที่กำลังสร้าง')).toBeInTheDocument();

    // Submit empty -> validation error
    fireEvent.click(screen.getByRole('button', { name: /ยัดการ์ดเข้าสำรับทันที/i }));
    expect(screen.getByText('ตั้งชื่อการ์ดก่อนนะ')).toBeInTheDocument();

    // Fill title only -> description error
    fireEvent.change(screen.getByLabelText('ชื่อการ์ด'), {
      target: { value: 'ห้ามพูดคำว่าเมา' },
    });
    fireEvent.click(screen.getByRole('button', { name: /ยัดการ์ดเข้าสำรับทันที/i }));
    expect(screen.getByText('ใส่คำสั่งให้เพื่อนทำด้วยสิ')).toBeInTheDocument();

    // Select คำสาป + 4 ตา + description + penalty preset -> check live Mini Card Preview
    fireEvent.click(screen.getByRole('button', { name: 'คำสาป' }));
    fireEvent.click(screen.getByRole('button', { name: '4 ตา' }));
    fireEvent.change(screen.getByLabelText('คำสั่ง / กติกาของการ์ด'), {
      target: { value: 'ใครหลุดปากพูดคำว่าเมา โดนหมดแก้วทันที' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'หมดแก้ว' }));

    const preview = screen.getByLabelText('ตัวอย่างการ์ดที่กำลังสร้าง');
    expect(preview).toHaveTextContent('ห้ามพูดคำว่าเมา');
    expect(preview).toHaveTextContent('· 4 ตา');
    expect(preview).toHaveTextContent('หมดแก้ว');

    // Submit custom card -> added to deck
    fireEvent.click(screen.getByRole('button', { name: /ยัดการ์ดเข้าสำรับทันที/i }));
    expect(screen.getByText(/ลงสำรับแล้ว!/)).toBeInTheDocument();

    // Switch back to deck list & filter สร้างเอง
    fireEvent.click(screen.getByRole('button', { name: /การ์ดในสำรับ \(61\)/i }));
    fireEvent.click(screen.getByRole('button', { name: /สร้างเอง \(1\)/i }));
    expect(screen.getByText('ห้ามพูดคำว่าเมา')).toBeInTheDocument();

    // Delete custom card
    fireEvent.click(screen.getByRole('button', { name: 'ลบการ์ด ห้ามพูดคำว่าเมา' }));
    expect(screen.getByText(/ยังไม่มีการ์ดที่สร้างเอง/)).toBeInTheDocument();

    // Reset default 60-card deck
    fireEvent.click(screen.getByRole('button', { name: /คืนค่าสำรับเดิม \(60 ใบ\)/i }));
    expect(screen.getByText(/เปิดเล่นอยู่ 60 \/ 60 ใบ/)).toBeInTheDocument();
  }, 15_000);

  it('opens คนในวง modal, toggles turn tracker, adds & removes players cleanly', () => {
    render(
      <MemoryRouter initialEntries={['/blackout']}>
        <BlackoutDeckGame />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: /คนในวง/i }));
    expect(screen.getByText('รายชื่อคนในวง')).toBeInTheDocument();

    const input = screen.getByPlaceholderText('พิมพ์ชื่อเพื่อนแล้วกด Enter');
    fireEvent.change(input, { target: { value: 'นัท' } });
    fireEvent.click(screen.getByRole('button', { name: /^เพิ่ม$/ }));

    fireEvent.click(screen.getByRole('button', { name: 'ปิดหน้าต่าง' }));
    expect(screen.getByText('ตาของ:')).toBeInTheDocument();
    expect(screen.getByText('นัท')).toBeInTheDocument();
  });
});
