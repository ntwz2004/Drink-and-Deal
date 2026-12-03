export type GridSize = 9 | 12 | 16 | 20;

function secureRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;

  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
    let value = 0;
    do {
      crypto.getRandomValues(buf);
      value = buf[0];
    } while (value >= limit);
    return value % maxExclusive;
  }

  return Math.floor(Math.random() * maxExclusive);
}

function getGridCols(total: number): number {
  return total <= 12 ? 3 : 4;
}

/**
 * Scores how tightly clustered a set of trap indices is on the 2D grid.
 * Lower is better: 0 means no two traps touch horizontally, vertically, or diagonally.
 */
function calculateClusterScore(indices: number[], cols: number): number {
  let score = 0;
  for (let i = 0; i < indices.length; i++) {
    const r1 = Math.floor(indices[i] / cols);
    const c1 = indices[i] % cols;
    for (let j = i + 1; j < indices.length; j++) {
      const r2 = Math.floor(indices[j] / cols);
      const c2 = indices[j] % cols;
      const dr = Math.abs(r1 - r2);
      const dc = Math.abs(c1 - c2);

      if (dr + dc === 1) {
        // Orthogonally adjacent (up/down/left/right)
        score += 4;
      } else if (dr === 1 && dc === 1) {
        // Diagonally touching
        score += 1;
      }
    }
  }
  return score;
}

function isSameSet(a: number[], b?: number[]): boolean {
  if (!b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function sampleRandomIndices(total: number, count: number): number[] {
  const pool = Array.from({ length: total }, (_, i) => i);
  // Partial Fisher-Yates shuffle using crypto-secure randomness
  for (let i = 0; i < count; i++) {
    const j = i + secureRandomInt(total - i);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count).sort((a, b) => a - b);
}

/**
 * Generates well-dispersed, unpredictable trap indices across the 2D grid.
 * Uses crypto-backed rejection sampling so traps spread across the board
 * instead of clumping side-by-side, and avoids repeating the previous round.
 */
export function createTrapIndices(
  total: number,
  traps: number,
  previousTraps?: number[],
): number[] {
  const safeTraps = Math.max(1, Math.min(traps, total - 1));
  const cols = getGridCols(total);
  const maxAttempts = 48;

  let bestCandidate: number[] = [];
  let bestScore = Number.POSITIVE_INFINITY;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const candidate = sampleRandomIndices(total, safeTraps);
    const clusterScore = calculateClusterScore(candidate, cols);
    const repeatPenalty = isSameSet(candidate, previousTraps) ? 100 : 0;
    const totalScore = clusterScore + repeatPenalty;

    if (totalScore === 0) {
      return candidate;
    }

    if (totalScore < bestScore) {
      bestScore = totalScore;
      bestCandidate = candidate;
    }
  }

  return bestCandidate;
}
