import { useState, useEffect, useCallback, useRef } from 'react';
import { RotateCcw, Plus, X, Trophy, Users, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import AppHeader from '@/components/AppHeader';
import { useGameSession } from '@/hooks/useGameSession';
import { useViewportSize } from '@/hooks/useViewport';

interface WheelState {
  names: string[];
  angle: number;
  result: string | null;
}

/* Vintage Speakeasy Roulette & Parlor Palette (all pairs WCAG AA >= 4.5:1) */
const SEGMENT_COLORS = [
  { fill: '#B82E2E', text: '#F6F1E3' }, // Crimson Lacquer
  { fill: '#1B5E42', text: '#F6F1E3' }, // Baize Emerald
  { fill: '#D9A441', text: '#1D150A' }, // Brushed Brass
  { fill: '#6E2440', text: '#F6F1E3' }, // Oxblood Plum
  { fill: '#226164', text: '#F6F1E3' }, // Bottle Glass Teal
  { fill: '#9E471E', text: '#F6F1E3' }, // Aged Whiskey Copper
];

const MAX_NAMES = 12;

function getSegmentPalette(index: number, total: number) {
  // Prevent first and last slices from sharing identical color when total % 6 === 1 (e.g. 7 players)
  if (total > 1 && index === total - 1 && index % SEGMENT_COLORS.length === 0) {
    return SEGMENT_COLORS[2];
  }
  return SEGMENT_COLORS[index % SEGMENT_COLORS.length];
}

type SegmenterCtor = new (
  locale?: string,
  options?: { granularity?: 'grapheme' | 'word' | 'sentence' },
) => { segment(input: string): Iterable<{ segment: string }> };

function truncateWheelName(name: string, maxClusters: number): string {
  const Segmenter =
    typeof Intl !== 'undefined'
      ? (Intl as unknown as { Segmenter?: SegmenterCtor }).Segmenter
      : undefined;

  let clusters: string[];
  if (typeof Segmenter === 'function') {
    clusters = Array.from(
      new Segmenter('th', { granularity: 'grapheme' }).segment(name),
      (s) => s.segment,
    );
  } else {
    clusters =
      name.match(/[^\u0E31\u0E34-\u0E3A\u0E47-\u0E4E][\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]*/g) ??
      Array.from(name);
  }

  return clusters.length > maxClusters
    ? `${clusters.slice(0, maxClusters).join('')}…`
    : name;
}

const polar = (cx: number, cy: number, r: number, deg: number) => {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)] as const;
};

const RIVET_ANGLES = Array.from({ length: 12 }, (_, i) => i * 30);

const WheelGame = () => {
  const [names, setNames] = useState<string[]>([]);
  const [draft, setDraft] = useState('');
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [winnerIndex, setWinnerIndex] = useState<number | null>(null);
  const [popupOpen, setPopupOpen] = useState(false);
  const [stageWidth, setStageWidth] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stageRef = useRef<HTMLElement | null>(null);
  const { width: viewportWidth, height: viewportHeight, isLandscape } = useViewportSize();

  const { loaded, initial, save, clear } = useGameSession<WheelState>('wheel_state');

  useEffect(() => {
    if (loaded && initial) {
      setNames(initial.names ?? []);
      setAngle(initial.angle ?? 0);
      setResult(initial.result ?? null);
    }
  }, [loaded, initial]);

  useEffect(() => {
    if (!loaded || spinning) return;
    save({ names, angle, result });
  }, [loaded, spinning, names, angle, result, save]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  // Measure wheel panel inner width across ResizeObserver + iPad orientation changes
  // to avoid Safari flex-col aspect-square height desync during portrait <-> landscape switches
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const measureStage = () => {
      const style = window.getComputedStyle(el);
      const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
      const inner = el.clientWidth - padX;
      if (inner > 0) setStageWidth(inner);
    };

    measureStage();
    const rafId = requestAnimationFrame(measureStage);

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver((entries) => {
        const width = entries[0]?.contentRect?.width;
        if (width && width > 0) {
          setStageWidth(width);
        } else {
          measureStage();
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

  const fallbackStageWidth =
    viewportWidth >= 1024
      ? Math.max(240, Math.floor(Math.min(viewportWidth, 1024) * 0.54) - 80)
      : Math.max(240, Math.min(viewportWidth, 640) - 64);
  const availableWheelWidth = Math.max(160, stageWidth && stageWidth > 0 ? stageWidth : fallbackStageWidth);
  const landscapeHeightCap =
    isLandscape && viewportHeight <= 860
      ? Math.max(220, Math.floor(viewportHeight * 0.45))
      : 356;
  const wheelDiameter = Math.floor(Math.min(356, availableWheelWidth, landscapeHeightCap));

  const addName = () => {
    const v = draft.trim();
    if (!v || names.length >= MAX_NAMES) return;
    setNames((n) => [...n, v]);
    setDraft('');
  };

  const removeName = (i: number) => {
    if (spinning) return;
    setNames((n) => n.filter((_, idx) => idx !== i));
  };

  const spin = useCallback(() => {
    if (spinning || names.length < 2) return;
    setSpinning(true);
    setResult(null);
    setPopupOpen(false);

    const seg = 360 / names.length;
    const winner = Math.floor(Math.random() * names.length);
    const target = 360 * (Math.floor(Math.random() * 3) + 5) - (winner * seg + seg / 2);
    const next = angle + (((target - (angle % 360)) + 360) % 360) + 360 * 5;
    setAngle(next);

    timer.current = setTimeout(() => {
      setResult(names[winner]);
      setWinnerIndex(winner);
      setSpinning(false);
      setPopupOpen(true);
    }, 4200);
  }, [spinning, names, angle]);

  const removeWinnerFromWheel = () => {
    if (winnerIndex === null) return;
    setNames((prev) => prev.filter((_, idx) => idx !== winnerIndex));
    setWinnerIndex(null);
    setResult(null);
    setPopupOpen(false);
  };

  const reset = () => {
    if (timer.current) clearTimeout(timer.current);
    setNames([]);
    setDraft('');
    setAngle(0);
    setResult(null);
    setWinnerIndex(null);
    setPopupOpen(false);
    setSpinning(false);
    clear();
  };

  const seg = names.length ? 360 / names.length : 360;
  const chanceValue = names.length ? 100 / names.length : 0;
  const chance = Number.isInteger(chanceValue) ? String(chanceValue) : chanceValue.toFixed(1);

  return (
    <div className="app-shell">
      <AppHeader />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:py-8 sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] lg:landscape:py-6">
        {/* Heading */}
        <div className="mb-5 flex flex-col items-center text-center sm:mb-7 lg:landscape:mb-5">
          <div className="table-kicker">
            <span className="kicker-en">TABLE 05</span>
            <span className="inline-block h-px w-8 bg-primary/45" aria-hidden="true" />
            <span className="kicker-en">FORTUNE WHEEL</span>
            <span>· 2–{MAX_NAMES} คน</span>
          </div>
          <h1 className="mt-1.5 font-display text-2xl font-bold leading-snug text-ivory sm:mt-2 sm:text-4xl">
            วงล้อสุ่มชื่อ
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:mt-1.5 sm:text-sm">
            โยนชื่อทั้งวงลงล้อแล้วหมุนทีเดียวจบ ดูกันชัดๆ ว่าใครจะได้คิวรอบนี้
          </p>
        </div>

        {/* Main 2-column layout */}
        <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Wheel Stage */}
          <section
            ref={stageRef}
            className="felt-panel flex flex-col items-center p-4 sm:p-7 lg:col-span-7 lg:landscape:p-6"
          >
            {/* Wheel Interactive Area — explicit equal width/height prevents WebKit aspect-square collapse on orientation flip */}
            <div
              role="button"
              tabIndex={0}
              onClick={spin}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && spin()}
              aria-label="หมุนวงล้อสุ่มชื่อ"
              style={{ width: wheelDiameter, height: wheelDiameter }}
              className={`relative max-w-full shrink-0 select-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                spinning || names.length < 2
                  ? 'cursor-default'
                  : 'cursor-pointer transition-transform active:scale-[0.985]'
              }`}
            >
              {/* Ivory & Brass Top Pointer */}
              <div className="absolute -top-2.5 left-1/2 z-20 -translate-x-1/2 drop-shadow-[0_5px_8px_rgba(2,8,5,0.85)]">
                <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
                  <polygon
                    points="14,26 3,4 25,4"
                    fill="#F6F1E3"
                    stroke="#D9A441"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  <circle cx="14" cy="9" r="2.5" fill="#B82E2E" />
                </svg>
              </div>

              {/* Brushed Brass Outer Roulette Rim */}
              <div className="relative h-full w-full rounded-full border-2 border-[#E6B85C]/65 bg-gradient-to-b from-[#3A2B11] via-[#1C2A21] to-[#081711] p-2.5 shadow-[0_22px_50px_-14px_rgba(2,8,5,0.9),inset_0_1px_0_rgba(246,241,227,0.2)]">
                {/* Brass rim rivets */}
                <svg
                  viewBox="0 0 200 200"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  aria-hidden="true"
                >
                  {RIVET_ANGLES.map((deg) => {
                    const [rx, ry] = polar(100, 100, 96.5, deg);
                    return <circle key={deg} cx={rx} cy={ry} r="1.5" fill="#E9BE64" opacity="0.85" />;
                  })}
                </svg>

                <svg
                  viewBox="0 0 200 200"
                  className="h-full w-full rounded-full motion-reduce:!transition-none"
                  style={{
                    transform: `rotate(${angle}deg) translateZ(0)`,
                    transformOrigin: '50% 50%',
                    transition: spinning ? 'transform 4.2s cubic-bezier(0.12, 0.72, 0.14, 1)' : 'none',
                    willChange: spinning ? 'transform' : 'auto',
                  }}
                >
                  {names.length < 2 ? (
                    <>
                      <circle cx="100" cy="100" r="98" fill="#0B1F16" stroke="#D9A441" strokeOpacity="0.45" strokeWidth="1.5" />
                      <circle cx="100" cy="100" r="76" fill="none" stroke="#D9A441" strokeOpacity="0.28" strokeDasharray="4 4" strokeWidth="1" />
                    </>
                  ) : (
                    names.map((n, i) => {
                      const start = i * seg;
                      const end = start + seg;
                      const mid = start + seg / 2;
                      const [x1, y1] = polar(100, 100, 98, start);
                      const [x2, y2] = polar(100, 100, 98, end);
                      const large = seg > 180 ? 1 : 0;
                      const palette = getSegmentPalette(i, names.length);
                      const useRadialText = names.length >= 7;
                      const displayName = truncateWheelName(
                        n,
                        names.length > 9 ? 9 : 11,
                      );

                      return (
                        <g key={`${n}-${i}`}>
                          <path
                            d={`M100 100 L${x1} ${y1} A98 98 0 ${large} 1 ${x2} ${y2} Z`}
                            fill={palette.fill}
                            stroke="#0A1D15"
                            strokeWidth="1.4"
                          />
                          {useRadialText ? (
                            <g transform={`rotate(${mid - 90} 100 100)`}>
                              <text
                                x="159"
                                y="98.5"
                                fill={palette.text}
                                fontSize={names.length > 9 ? '6.4' : '7.2'}
                                fontWeight="700"
                                dominantBaseline="middle"
                                textAnchor="middle"
                              >
                                {displayName}
                              </text>
                              <text
                                x="159"
                                y="106.5"
                                fill={palette.text}
                                opacity="0.82"
                                fontSize="4.4"
                                fontWeight="600"
                                dominantBaseline="middle"
                                textAnchor="middle"
                              >
                                {chance}%
                              </text>
                            </g>
                          ) : (
                            <>
                              <text
                                x="100"
                                y="43"
                                fill={palette.text}
                                fontSize="8"
                                fontWeight="700"
                                dominantBaseline="middle"
                                transform={`rotate(${mid} 100 100)`}
                                textAnchor="middle"
                              >
                                {displayName}
                              </text>
                              <text
                                x="100"
                                y="55"
                                fill={palette.text}
                                opacity="0.82"
                                fontSize="5"
                                fontWeight="600"
                                dominantBaseline="middle"
                                transform={`rotate(${mid} 100 100)`}
                                textAnchor="middle"
                              >
                                {chance}%
                              </text>
                            </>
                          )}
                        </g>
                      );
                    })
                  )}

                  {/* Brass Medallion Center Hub */}
                  <circle cx="100" cy="100" r="19" fill="#0D251B" stroke="#D9A441" strokeWidth="2.5" />
                  <circle cx="100" cy="100" r="12" fill="none" stroke="#D9A441" strokeOpacity="0.4" strokeWidth="1" />
                  <circle cx="100" cy="100" r="5.5" fill="#F6F1E3" />
                </svg>

                {names.length < 2 && (
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
                    <span className="rounded-lg border border-primary/35 bg-felt-header/95 px-4 py-2 text-xs font-semibold text-ivory shadow-tabletop">
                      ใส่ชื่อเพื่อนอย่างน้อย 2 คนก่อนนะ
                    </span>
                  </div>
                )}
              </div>
            </div>

            <Button
              onClick={spin}
              disabled={spinning || names.length < 2}
              size="lg"
              className="mt-6 w-full max-w-xs"
            >
              {spinning ? 'กำลังหมุนวงล้อ...' : 'หมุนวงล้อ'}
            </Button>

            <p className="mt-2.5 text-center text-xs text-muted-foreground">
              {names.length < 2
                ? 'ใส่ชื่อเพื่อนอย่างน้อย 2 คนก่อน แล้วค่อยหมุน'
                : 'แตะกลางวงล้อหรือกดปุ่มด้านบนเพื่อเริ่มหมุน'}
            </p>

            {/* Latest Result Ticket — Aged Ivory Tabletop Plaque */}
            {result && !spinning && (
              <button
                type="button"
                onClick={() => setPopupOpen(true)}
                className="ivory-stock mt-5 flex w-full max-w-sm items-center justify-between gap-4 rounded-xl border-2 border-ivory-edge px-4 py-3.5 text-left text-card-black shadow-card-physical transition-all hover:border-primary active:translate-y-[1px] animate-scale-in"
              >
                <div className="min-w-0">
                  <p className="font-display text-xs font-bold leading-normal text-card-red">
                    ผู้โชคดีรอบล่าสุด
                  </p>
                  <p className="truncate py-0.5 font-display text-lg font-bold leading-normal text-card-black">
                    {result}
                  </p>
                </div>
                <span className="shrink-0 rounded-lg bg-felt px-3 py-1.5 text-xs font-bold text-ivory shadow-sm">
                  ดูผล
                </span>
              </button>
            )}
          </section>

          {/* Players Management Panel */}
          <section className="felt-panel p-5 sm:p-6 lg:col-span-5">
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-primary/20 pb-3.5">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                <h2 className="font-display text-base font-bold leading-snug text-ivory">
                  รายชื่อบนวงล้อ
                </h2>
              </div>
              <span className="font-sans text-xs font-bold text-primary/90 tabular-nums">
                {names.length} / {MAX_NAMES} คน
              </span>
            </div>

            {/* Add input */}
            <div className="flex gap-2">
              <Input
                placeholder="พิมพ์ชื่อเพื่อนแล้วกด Enter"
                value={draft}
                disabled={names.length >= MAX_NAMES || spinning}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addName()}
                className="h-11 text-sm"
              />
              <Button
                onClick={addName}
                disabled={!draft.trim() || names.length >= MAX_NAMES || spinning}
                className="shrink-0 gap-1 px-4"
              >
                <Plus className="h-4 w-4" />
                <span>เพิ่ม</span>
              </Button>
            </div>

            {/* List */}
            {names.length === 0 ? (
              <div className="felt-well mt-6 border-dashed border-primary/25 px-4 py-8 text-center">
                <p className="text-sm font-semibold text-ivory">ยังไม่มีชื่อบนวงล้อ</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  พิมพ์ชื่อเพื่อนด้านบนเพื่อใส่ลงช่องได้เลย
                </p>
              </div>
            ) : (
              <div className="mt-5 flex flex-wrap gap-2">
                {names.map((n, i) => {
                  const dotColor = getSegmentPalette(i, names.length).fill;
                  return (
                    <span
                      key={`${n}-${i}`}
                      className="inline-flex items-center gap-2 rounded-lg border border-primary/25 bg-felt-deep py-1 pr-1 pl-2.5 text-xs font-semibold text-ivory shadow-sm"
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-ivory/35"
                        style={{ backgroundColor: dotColor }}
                      />
                      <span className="max-w-[140px] truncate py-0.5 leading-normal">{n}</span>
                      <span className="font-sans text-[11px] font-bold text-muted-foreground tabular-nums">
                        {chance}%
                      </span>
                      <button
                        type="button"
                        onClick={() => removeName(i)}
                        disabled={spinning}
                        aria-label={`ลบ ${n}`}
                        className="relative flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors before:absolute before:-inset-1.5 before:content-[''] hover:bg-destructive/20 hover:text-danger-soft disabled:opacity-40"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            {names.length > 0 && (
              <div className="mt-6 flex justify-end border-t border-primary/15 pt-4">
                <Button
                  onClick={reset}
                  variant="outline"
                  size="sm"
                  disabled={spinning}
                  className="gap-2"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-primary/80" />
                  <span>ล้างรายชื่อทั้งหมด</span>
                </Button>
              </div>
            )}
          </section>
        </div>

        {/* Result Dialog */}
        <Dialog open={popupOpen} onOpenChange={setPopupOpen}>
          <DialogContent className="max-w-xs text-center">
            <div className="mx-auto mb-1 flex h-14 w-14 items-center justify-center rounded-full border border-primary/50 bg-felt-elevated text-primary shadow-tabletop">
              <Trophy className="h-7 w-7" />
            </div>
            <DialogTitle className="font-display text-sm font-bold text-primary">
              วงล้อหยุดที่
            </DialogTitle>
            <DialogDescription className="sr-only">
              แสดงรายชื่อเพื่อนที่วงล้อสุ่มเลือกได้
            </DialogDescription>
            <p className="mt-1 break-words font-display text-3xl font-bold leading-snug text-ivory">
              {result}
            </p>
            <p className="text-sm text-muted-foreground">ถึงคิวคุณแล้ว จัดไปเลย!</p>

            <div className="mt-4 flex flex-col gap-2">
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setPopupOpen(false)}
                  className="flex-1"
                >
                  ปิด
                </Button>
                <Button
                  onClick={spin}
                  disabled={names.length < 2}
                  className="flex-1"
                >
                  หมุนอีกครั้ง
                </Button>
              </div>
              {winnerIndex !== null && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={removeWinnerFromWheel}
                  className="gap-1.5 text-xs text-muted-foreground hover:text-danger-soft"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>เอาชื่อนี้ออกจากวงล้อ</span>
                </Button>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
};

export default WheelGame;
