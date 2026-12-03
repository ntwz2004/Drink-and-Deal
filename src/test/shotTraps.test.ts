import { describe, it, expect } from 'vitest';
import { createTrapIndices } from '@/lib/shotTraps';

describe('createTrapIndices', () => {
  it('always returns exact unique valid indices for all grid sizes and trap counts', () => {
    for (const total of [9, 12, 16, 20]) {
      for (const traps of [1, 2, 3, Math.floor(total / 2), total - 1]) {
        const result = createTrapIndices(total, traps);
        expect(result).toHaveLength(traps);
        expect(new Set(result).size).toBe(traps);
        for (const idx of result) {
          expect(idx).toBeGreaterThanOrEqual(0);
          expect(idx).toBeLessThan(total);
        }
      }
    }
  });

  it('disperses traps across the 2D board instead of placing them side-by-side when space allows', () => {
    const total = 12; // 3x4 grid
    const cols = 3;
    let orthogonalAdjacentRounds = 0;
    const hitCounts = new Array(total).fill(0);
    let prev: number[] | undefined;

    for (let round = 0; round < 200; round++) {
      const traps = createTrapIndices(total, 2, prev);
      prev = traps;

      const [a, b] = traps;
      hitCounts[a]++;
      hitCounts[b]++;

      const dr = Math.abs(Math.floor(a / cols) - Math.floor(b / cols));
      const dc = Math.abs((a % cols) - (b % cols));
      if (dr + dc === 1) {
        orthogonalAdjacentRounds++;
      }
    }

    // With anti-clustering dispersion, 2 traps on a 12-cell grid should never be stuck side-by-side
    expect(orthogonalAdjacentRounds).toBe(0);
    // Every single glass on the board should still be reachable across rounds
    for (const count of hitCounts) {
      expect(count).toBeGreaterThan(0);
    }
  });
});
