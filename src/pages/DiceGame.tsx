import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Dices, Minus, Plus, RotateCcw, Trophy, Users } from 'lucide-react';
import AppHeader from '@/components/AppHeader';
import Dice3D from '@/components/Dice3D';
import { useGameSession } from '@/hooks/useGameSession';
import { useViewportSize } from '@/hooks/useViewport';

interface DiceState {
  players: Record<number, string>;
  diceCount?: number;
  results?: number[] | null;
  displayFaces?: number[];
  // Legacy single-die fields for backwards compatibility
  result?: number | null;
  displayFace?: number;
}

const MIN_DICE = 1;
const MAX_DICE = 6;
const EMPTY_PLAYERS: Record<number, string> = { 1: '', 2: '', 3: '', 4: '', 5: '', 6: '' };

function clampDiceCount(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 1;
  return Math.max(MIN_DICE, Math.min(MAX_DICE, Math.floor(value)));
}

function normalizeFaces(faces: unknown, count: number): number[] {
  const valid = Array.isArray(faces)
    ? faces.filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 6)
    : [];
  return Array.from({ length: count }, (_, i) => valid[i] ?? ((i % 6) + 1));
}

function getResponsiveDiceSize(
  trayInnerWidth: number | null,
  viewportWidth: number,
  viewportHeight: number,
  diceCount: number,
): number {
  const isTiny = viewportWidth < 380;
  const isCompactPhone = viewportWidth < 430;
  const isMobile = viewportWidth < 640;
  const isShortLandscape = viewportWidth >= 900 && viewportHeight <= 840;

  // Estimate tray content-box width accurately for both 1-col (portrait/mobile) and 2-col (lg:col-span-7)
  const fallbackInnerWidth =
    viewportWidth >= 1024
      ? Math.max(280, Math.floor(Math.min(viewportWidth, 1024) * 0.54) - 96)
      : Math.max(220, Math.min(viewportWidth, 768) - (isMobile ? 88 : 144));

  const innerWidth = Math.max(
    200,
    trayInnerWidth && trayInnerWidth > 0 ? trayInnerWidth : fallbackInnerWidth,
  );

  if (diceCount === 1) {
    const cap = isTiny ? 136 : isMobile ? 156 : isShortLandscape ? 160 : 184;
    return Math.max(88, Math.min(cap, Math.floor(innerWidth * 0.62)));
  }
  if (diceCount === 2) {
    const gap = isMobile ? 24 : 40;
    const cap = isTiny ? 96 : isMobile ? 112 : isShortLandscape ? 124 : 138;
    return Math.max(68, Math.min(cap, Math.floor((innerWidth - gap - 16) / 2)));
  }
  if (diceCount === 4) {
    const gap = isMobile ? 20 : 32;
    const cap = isTiny ? 84 : isMobile ? 96 : isShortLandscape ? 102 : 112;
    return Math.max(64, Math.min(cap, Math.floor((innerWidth - gap - 16) / 2)));
  }
  if (diceCount === 3) {
    const gap = isMobile ? 14 : 28;
    const cap = isCompactPhone ? 74 : isMobile ? 88 : isShortLandscape ? 104 : 112;
    return Math.max(54, Math.min(cap, Math.floor((innerWidth - gap * 2 - 12) / 3)));
  }
  const gap = isMobile ? 14 : 28;
  const cap = isCompactPhone ? 68 : isMobile ? 80 : isShortLandscape ? 92 : 100;
  return Math.max(54, Math.min(cap, Math.floor((innerWidth - gap * 2 - 12) / 3)));
}

function measureContentWidth(el: HTMLElement): number {
  const style = window.getComputedStyle(el);
  const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
  return Math.max(0, el.clientWidth - padX);
}

const DiceGame = () => {
  const [players, setPlayers] = useState<Record<number, string>>({ ...EMPTY_PLAYERS });
  const [diceCount, setDiceCount] = useState<number>(1);
  const [results, setResults] = useState<number[] | null>(null);
  const [isRolling, setIsRolling] = useState(false);
  const [displayFaces, setDisplayFaces] = useState<number[]>([1]);
  const [rollCount, setRollCount] = useState(0);
  const { width: viewportWidth, height: viewportHeight } = useViewportSize();
  const [trayInnerWidth, setTrayInnerWidth] = useState<number | null>(null);
  const [popupOpen, setPopupOpen] = useState(false);
  const rollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const trayRef = useRef<HTMLDivElement | null>(null);

  const { loaded, initial, save, clear } = useGameSession<DiceState>('dice_state');

  // Restore saved state (supports both new multi-dice and legacy single-die saves)
  useEffect(() => {
    if (loaded && initial) {
      setPlayers({ ...EMPTY_PLAYERS, ...(initial.players ?? {}) });
      const savedCount = clampDiceCount(
        initial.diceCount ?? initial.displayFaces?.length ?? 1,
      );
      setDiceCount(savedCount);

      if (Array.isArray(initial.displayFaces) && initial.displayFaces.length > 0) {
        setDisplayFaces(normalizeFaces(initial.displayFaces, savedCount));
      } else if (typeof initial.displayFace === 'number') {
        setDisplayFaces(normalizeFaces([initial.displayFace], savedCount));
      } else {
        setDisplayFaces(normalizeFaces([], savedCount));
      }

      if (Array.isArray(initial.results) && initial.results.length === savedCount) {
        setResults(normalizeFaces(initial.results, savedCount));
      } else if (typeof initial.result === 'number' && savedCount === 1) {
        setResults([initial.result]);
      } else {
        setResults(null);
      }
    }
  }, [loaded, initial]);

  // Persist state
  useEffect(() => {
    if (!loaded || isRolling) return;
    save({
      players,
      diceCount,
      results,
      displayFaces,
      result: results?.[0] ?? null,
      displayFace: displayFaces[0] ?? 1,
    });
  }, [loaded, isRolling, players, diceCount, results, displayFaces, save]);

  // Track actual dice tray content-box width cleanly across ResizeObserver + iPad orientation changes
  useEffect(() => {
    const el = trayRef.current;
    if (!el) return;

    const measureTray = () => {
      const inner = measureContentWidth(el);
      if (inner > 0) setTrayInnerWidth(inner);
    };

    measureTray();
    const rafId = requestAnimationFrame(measureTray);

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver((entries) => {
        const width = entries[0]?.contentRect?.width;
        if (width && width > 0) {
          setTrayInnerWidth(width);
        } else {
          measureTray();
        }
      });
      observer.observe(el);
      return () => {
        cancelAnimationFrame(rafId);
        observer.disconnect();
      };
    }

    return () => cancelAnimationFrame(rafId);
  }, [viewportWidth, viewportHeight]);

  useEffect(
    () => () => {
      if (rollTimerRef.current) clearTimeout(rollTimerRef.current);
    },
    [],
  );

  const diceSize = getResponsiveDiceSize(trayInnerWidth, viewportWidth, viewportHeight, diceCount);

  const handleDiceCountChange = (nextCount: number) => {
    if (isRolling) return;
    const clamped = clampDiceCount(nextCount);
    if (clamped === diceCount) return;
    setDiceCount(clamped);
    setDisplayFaces((prev) => normalizeFaces(prev, clamped));
    setResults(null);
    setPopupOpen(false);
  };

  const roll = useCallback(() => {
    if (isRolling) return;
    if (rollTimerRef.current) clearTimeout(rollTimerRef.current);

    setIsRolling(true);
    setResults(null);
    setPopupOpen(false);

    const rolledFaces = Array.from(
      { length: diceCount },
      () => Math.floor(Math.random() * 6) + 1,
    );
    setDisplayFaces(rolledFaces);
    setRollCount((c) => c + 1);

    rollTimerRef.current = setTimeout(() => {
      setResults(rolledFaces);
      setIsRolling(false);
      setPopupOpen(true);
    }, 1750);
  }, [isRolling, diceCount]);

  const resetGame = () => {
    if (rollTimerRef.current) clearTimeout(rollTimerRef.current);
    setResults(null);
    setIsRolling(false);
    setDiceCount(1);
    setDisplayFaces([1]);
    setPlayers({ ...EMPTY_PLAYERS });
    setPopupOpen(false);
    clear();
  };

  // Frequency map of faces rolled in the latest turn (e.g. face 3 hit twice -> 2)
  const hitCountsByFace = useMemo(() => {
    const counts: Record<number, number> = {};
    if (!results) return counts;
    for (const face of results) {
      counts[face] = (counts[face] ?? 0) + 1;
    }
    return counts;
  }, [results]);

  // Ordered unique hit summary for banner & dialog
  const hitEntries = useMemo(() => {
    if (!results) return [];
    const seen = new Set<number>();
    const entries: { face: number; count: number; playerName: string | null }[] = [];
    for (const face of results) {
      if (seen.has(face)) continue;
      seen.add(face);
      const name = players[face]?.trim() || null;
      entries.push({ face, count: hitCountsByFace[face] ?? 1, playerName: name });
    }
    return entries;
  }, [results, players, hitCountsByFace]);

  const totalSum = useMemo(
    () => (results ? results.reduce((sum, n) => sum + n, 0) : 0),
    [results],
  );

  const filledCount = Object.values(players).filter((v) => v.trim().length > 0).length;
  const singleResult = results && results.length === 1 ? results[0] : null;
  const singleWinner = singleResult ? players[singleResult]?.trim() || null : null;

  const trayGridClass =
    diceCount === 1
      ? 'flex items-center justify-center'
      : diceCount === 2
        ? 'flex flex-wrap items-center justify-center gap-6 sm:gap-10'
        : diceCount === 4
          ? 'grid grid-cols-2 place-items-center gap-5 sm:gap-8'
          : 'grid grid-cols-3 place-items-center gap-3.5 sm:gap-7';

  return (
    <div className="app-shell">
      <AppHeader />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:py-8 sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] lg:landscape:py-6">
        {/* Heading */}
        <div className="mb-5 flex flex-col items-center text-center sm:mb-7 lg:landscape:mb-5">
          <div className="table-kicker">
            <span className="kicker-en">TABLE 04</span>
            <span className="inline-block h-px w-8 bg-primary/45" aria-hidden="true" />
            <span>ลูกเต๋า 3 มิติ · 1–{MAX_DICE} ลูก</span>
          </div>
          <h1 className="mt-1.5 font-display text-2xl font-bold leading-snug text-ivory sm:mt-2 sm:text-4xl">
            ทอยลูกเต๋า 3D
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:mt-1.5 sm:text-sm">
            เพิ่มลูกเต๋าได้ถึง {MAX_DICE} ลูก และใส่ชื่อเพื่อนประจำหน้า 1–6 (สูงสุด 6 คน) ออกหน้าใครคนนั้นรับจบ
          </p>
        </div>

        {/* Main 2-column layout */}
        <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Dice Stage — Recessed Baize Dice Tray */}
          <section className="felt-panel flex flex-col items-center justify-center p-4 sm:p-8 lg:col-span-7">
            {/* Dice Count Stepper */}
            <div className="mb-4 flex w-full flex-wrap items-center justify-between gap-3">
              <span className="font-display text-xs font-bold leading-normal text-primary">
                จำนวนลูกเต๋าบนโต๊ะ
              </span>

              <div className="felt-well flex items-center gap-1 p-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={isRolling || diceCount <= MIN_DICE}
                  onClick={() => handleDiceCountChange(diceCount - 1)}
                  aria-label="ลดจำนวนลูกเต๋า"
                  className="h-11 w-11 rounded-lg"
                >
                  <Minus className="h-4 w-4" />
                </Button>

                <span
                  data-testid="dice-count-value"
                  className="min-w-[68px] text-center font-sans text-sm font-bold text-ivory tabular-nums"
                >
                  {diceCount} ลูก
                </span>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={isRolling || diceCount >= MAX_DICE}
                  onClick={() => handleDiceCountChange(diceCount + 1)}
                  aria-label="เพิ่มจำนวนลูกเต๋า"
                  className="h-11 w-11 rounded-lg"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Recessed Dice Tray */}
            <div
              ref={trayRef}
              className="felt-well relative isolate flex min-h-[228px] w-full items-center justify-center border-dashed border-primary/30 px-3 py-7 sm:min-h-[264px] sm:px-5 sm:py-9 lg:landscape:min-h-[244px] lg:landscape:py-7"
            >
              <div className={trayGridClass}>
                {displayFaces.map((face, idx) => (
                  <Dice3D
                    key={`die-${idx}`}
                    face={face}
                    isRolling={isRolling}
                    onClick={roll}
                    size={diceSize}
                    rollCount={rollCount}
                    label={`ทอยลูกเต๋า 3 มิติ ลูกที่ ${idx + 1}`}
                  />
                ))}
              </div>
            </div>

            <p className="mt-4 text-xs text-muted-foreground">
              {isRolling
                ? `กำลังกลิ้งลูกเต๋า ${diceCount} ลูกบนโต๊ะ...`
                : 'แตะที่ลูกเต๋าหรือกดปุ่มด้านล่างเพื่อโยน'}
            </p>

            <Button
              onClick={roll}
              disabled={isRolling}
              size="lg"
              className="relative z-10 mt-4 w-full max-w-xs gap-2"
            >
              <Dices className="h-5 w-5" />
              <span>
                {isRolling
                  ? 'กำลังทอย...'
                  : diceCount === 1
                    ? 'โยนลูกเต๋า'
                    : `โยนลูกเต๋า ${diceCount} ลูก`}
              </span>
            </Button>

            {/* Latest Result Ticket — Aged Ivory Tabletop Plaque */}
            {results && !isRolling && (
              <button
                type="button"
                onClick={() => setPopupOpen(true)}
                className="ivory-stock mt-5 flex w-full max-w-md items-center justify-between gap-4 rounded-xl border-2 border-ivory-edge px-4 py-3.5 text-left text-card-black shadow-card-physical transition-all hover:border-primary active:translate-y-[1px] animate-scale-in"
              >
                {singleResult !== null ? (
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-card-black/15 bg-white/75 font-serif text-xl font-extrabold text-card-red shadow-sm">
                      {singleResult}
                    </span>
                    <div className="min-w-0">
                      <p className="font-display text-xs font-bold leading-normal text-card-red">
                        ผลรอบล่าสุด
                      </p>
                      <p className="truncate py-0.5 font-display text-base font-bold leading-normal text-card-black">
                        {singleWinner ? `${singleWinner} (หน้า ${singleResult})` : `ออกแต้มหน้า ${singleResult}`}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-xs font-bold leading-normal text-card-red">
                        ผลรวม {totalSum} แต้ม
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {results.map((face, i) => (
                          <span
                            key={`res-${i}`}
                            className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-card-black/15 bg-white/80 font-serif text-xs font-extrabold text-card-red"
                          >
                            {face}
                          </span>
                        ))}
                      </div>
                    </div>
                    <p className="mt-1 truncate py-0.5 font-display text-sm font-bold leading-normal text-card-black">
                      {hitEntries
                        .map((entry) => {
                          const label = entry.playerName || `หน้า ${entry.face}`;
                          return entry.count > 1 ? `${label} (×${entry.count})` : label;
                        })
                        .join(' · ')}
                    </p>
                  </div>
                )}
                <span className="shrink-0 rounded-lg bg-felt px-3 py-1.5 text-xs font-bold text-ivory shadow-sm">
                  ดูผล
                </span>
              </button>
            )}
          </section>

          {/* Dealer Player Ledger (strictly max 6 players for faces 1–6) */}
          <section className="felt-panel p-5 sm:p-6 lg:col-span-5">
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-primary/20 pb-3.5">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                <h2 className="font-display text-base font-bold leading-snug text-ivory">
                  ป้ายชื่อประจำหน้าเต๋า
                </h2>
              </div>
              <span className="font-sans text-xs font-bold text-primary/90 tabular-nums">
                {filledCount}/6 คน · สูงสุด 6 คน
              </span>
            </div>

            <div className="space-y-2.5">
              {[1, 2, 3, 4, 5, 6].map((num) => {
                const hitCount = !isRolling ? (hitCountsByFace[num] ?? 0) : 0;
                const isWinnerSlot = hitCount > 0;
                return (
                  <div
                    key={num}
                    className={`flex items-center gap-3 rounded-xl border p-1.5 pr-2.5 transition-colors ${
                      isWinnerSlot
                        ? 'border-primary/70 bg-primary/15'
                        : 'border-primary/15 bg-felt-deep/80'
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-serif text-sm font-extrabold ${
                        isWinnerSlot
                          ? 'ivory-stock border border-ivory-edge text-card-red shadow-sm'
                          : 'border border-primary/25 bg-felt-elevated text-primary'
                      }`}
                    >
                      {num}
                    </span>
                    <Input
                      placeholder={`ชื่อเพื่อนหน้า ${num}`}
                      value={players[num]}
                      onChange={(e) => setPlayers({ ...players, [num]: e.target.value })}
                      className="h-9 border-0 bg-transparent px-1 text-sm shadow-none focus-visible:ring-0"
                    />
                    {hitCount > 1 && (
                      <span className="shrink-0 rounded-md bg-lacquer px-2 py-0.5 font-serif text-[11px] font-extrabold text-ivory">
                        ×{hitCount}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex justify-end border-t border-primary/15 pt-4">
              <Button onClick={resetGame} variant="outline" size="sm" className="gap-2">
                <RotateCcw className="h-3.5 w-3.5 text-primary/80" />
                <span>ล้างโต๊ะเริ่มใหม่</span>
              </Button>
            </div>
          </section>
        </div>

        {/* Result Dialog */}
        <Dialog open={popupOpen} onOpenChange={setPopupOpen}>
          <DialogContent className="max-w-sm text-center">
            {singleResult !== null ? (
              <>
                <div className="ivory-stock mx-auto mb-1 flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-ivory-edge shadow-card-physical">
                  <span className="font-serif text-3xl font-extrabold text-card-red">
                    {singleResult}
                  </span>
                </div>
                <DialogTitle className="flex items-center justify-center gap-1.5 font-display text-sm font-bold text-primary">
                  <Trophy className="h-4 w-4" />
                  <span>ออกแต้มหน้า {singleResult}</span>
                </DialogTitle>
                <DialogDescription className="sr-only">
                  แสดงผลการทอยลูกเต๋าและผู้เล่นที่ตรงกับแต้มหน้าเต๋าที่ออก
                </DialogDescription>
                <p className="mt-1 break-words font-display text-3xl font-bold leading-snug text-ivory">
                  {singleWinner || `แต้มหน้า ${singleResult}`}
                </p>
                <p className="text-sm text-muted-foreground">
                  {singleWinner ? 'ถึงคิวคุณแล้ว จัดไปเลย!' : `ลูกเต๋าออกหน้า ${singleResult} ในรอบนี้`}
                </p>
              </>
            ) : (
              <>
                {/* Rolled Dice Chips */}
                <div className="mx-auto mb-1 flex flex-wrap items-center justify-center gap-2">
                  {(results ?? []).map((face, i) => (
                    <span
                      key={`modal-die-${i}`}
                      className="ivory-stock flex h-12 w-12 items-center justify-center rounded-xl border-2 border-ivory-edge font-serif text-2xl font-extrabold text-card-red shadow-card-physical"
                    >
                      {face}
                    </span>
                  ))}
                </div>

                <DialogTitle className="flex items-center justify-center gap-1.5 font-display text-sm font-bold text-primary">
                  <Trophy className="h-4 w-4" />
                  <span>ทอย {diceCount} ลูก · ผลรวม {totalSum} แต้ม</span>
                </DialogTitle>
                <DialogDescription className="sr-only">
                  แสดงผลการทอยลูกเต๋าหลายลูก ผลรวมแต้ม และผู้เล่นที่ตรงกับหน้าลูกเต๋าที่ออก
                </DialogDescription>

                <ul className="mt-2 space-y-1.5 text-left">
                  {hitEntries.map((entry) => (
                    <li
                      key={entry.face}
                      className="felt-well flex items-center justify-between gap-2 px-3.5 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="ivory-stock flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-ivory-edge font-serif text-xs font-extrabold text-card-red">
                          {entry.face}
                        </span>
                        <span className="truncate py-0.5 font-display text-sm font-bold leading-normal text-ivory">
                          {entry.playerName || `แต้มหน้า ${entry.face}`}
                        </span>
                      </div>
                      {entry.count > 1 ? (
                        <span className="shrink-0 rounded-md bg-lacquer px-2 py-0.5 font-sans text-[11px] font-bold text-ivory">
                          โดนเบิ้ล ×{entry.count}
                        </span>
                      ) : (
                        <span className="shrink-0 text-xs font-semibold text-primary">
                          โดน!
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}

            <div className="mt-4 flex gap-2">
              <Button variant="outline" onClick={() => setPopupOpen(false)} className="flex-1">
                ปิด
              </Button>
              <Button onClick={roll} className="flex-1">
                ทอยอีกครั้ง
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
};

export default DiceGame;
