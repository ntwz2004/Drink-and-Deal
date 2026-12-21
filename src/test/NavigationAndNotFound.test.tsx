import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Home from '@/pages/Home';
import NotFound from '@/pages/NotFound';

describe('AppHeader Navigation & NotFound 404 Page', () => {
  it('renders AppHeader with links to all 5 tabletop games', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Home />
      </MemoryRouter>,
    );

    expect(screen.getByText('Drink & Deal')).toBeInTheDocument();
    const expectedPaths = ['/cards', '/dice', '/wheel', '/shots', '/blackout'];
    for (const path of expectedPaths) {
      const links = screen
        .getAllByRole('link')
        .filter((el) => el.getAttribute('href') === path);
      expect(links.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('renders speakeasy 404 page on unknown route with back-to-table link', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    render(
      <MemoryRouter initialEntries={['/unknown-table']}>
        <Routes>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('TABLE 404 · MISDEALT CARD')).toBeInTheDocument();
    expect(screen.getByText('หลงมาผิดโต๊ะแล้ว')).toBeInTheDocument();
    const homeLink = screen.getByRole('link', { name: /กลับไปหน้าโต๊ะ/i });
    expect(homeLink).toHaveAttribute('href', '/');

    errorSpy.mockRestore();
  });
});
