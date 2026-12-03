import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Bomb,
  Flame,
  Volume2,
  VolumeX,
  RotateCcw,
  Shuffle,
  ShieldCheck,
  Sparkles,
  Users,
  Plus,
  X,
  Minus,
  History,
  Trash2,
  SlidersHorizontal,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import AppHeader from '@/components/AppHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { playSafeSound, playTrapSound, triggerTrapVibration } from '@/lib/shotAudio';

type GridSize = 9 | 12 | 16 | 20;
type GameMode = 'sudden-death' | 'last-one-standing';

interface RoundHistoryItem {
  id: string;
  roundNumber: number;
  glassNumber: number;
  playerName: string | null;
  penalty: string;
  mode: GameMode;
  timestamp: number;
}

interface ShotRouletteState {
  totalGlasses: GridSize;
  trapCount: number;
  mode: GameMode;
  penalty: string;
  trapIndices: number[];
  openedIndices: number[];
  roundOver: boolean;
  roundNumber: number;
  soundEnabled: boolean;
  playersEnabled: boolean;
  players: string[];
  currentTurnIndex: number;
  history: RoundHistoryItem[];
}

interface TrapPopupInfo {
  glassNumber: number;
  playerName: string | null;
  penalty: string;
  roundEnded: boolean;
  remainingTraps: number;
}

const STORAGE_KEY = 'dd_shot_roulette_state_v1';

const GRID_OPTIONS: { size: GridSize; label: string; colsClass: string }[] = [
  { size: 9, label: '9 ใบ (3×3)', colsClass: 'grid-cols-3' },
  { size: 12, label: '12 ใบ (3×4)', colsClass: 'grid-cols-3' },
  { size: 16, label: '16 ใบ (4×4)', colsClass: 'grid-cols-4' },
  { size: 20, label: '20 ใบ (4×5)', colsClass: 'grid-cols-4' },
];

const PENALTY_PRESETS = [
  'หมดแก้ว! 🥃',
  'ดื่มครึ่งแก้ว',
  'ดื่มคู่กับคนฝั่งซ้าย',
  'เล่าความลับ 1 เรื่อง',
  'เลือกเพื่อน 1 คนดื่มเป็นเพื่อน',
  'ชมคนฝั่งขวา 1 อย่าง หรือดื่มครึ่งแก้ว',
  'ตอบคำถามจริงใจ 1 ข้อจากวง',
  'ดื่ม 2 อึกติดกัน',
];

const MAX_PLAYERS = 12;

function createTrapIndices(total: number, traps: number): number[] {
  const safeTraps = Math.max(1, Math.min(traps, total - 1));
  const indices = Array.from({ length: total }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices.slice(0, safeTraps).sort((a, b) => a - b);
}

function createDefaultState(): ShotRouletteState {
  const totalGlasses: GridSize = 12;
  const trapCount = 2;
  return {
    totalGlasses,
    trapCount,
    mode: 'sudden-death',
    penalty: PENALTY_PRESETS[0],
    trapIndices: createTrapIndices(totalGlasses, trapCount),
    openedIndices: [],
    roundOver: false,
    roundNumber: 1,
    soundEnabled: true,
    playersEnabled: false,
    players: [],
    currentTurnIndex: 0,
    history: [],
  };
}

function loadPersistedState(): ShotRouletteState {
  const fallback = createDefaultState();
  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<ShotRouletteState>;

    const validSizes: GridSize[] = [9, 12, 16, 20];
    const totalGlasses: GridSize = validSizes.includes(parsed.totalGlasses as GridSize)
      ? (parsed.totalGlasses as GridSize)
      : fallback.totalGlasses;

    const trapCount =
      typeof parsed.trapCount === 'number' && Number.isFinite(parsed.trapCount)
        ? Math.max(1, Math.min(Math.floor(parsed.trapCount), totalGlasses - 1))
        : Math.min(fallback.trapCount, totalGlasses - 1);

    const mode: GameMode =
      parsed.mode === 'sudden-death' || parsed.mode === 'last-one-standing'
        ? parsed.mode
        : fallback.mode;

    const rawTraps = Array.isArray(parsed.trapIndices)
      ? parsed.trapIndices.filter(
          (n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < totalGlasses,
        )
      : [];
    const uniqueTraps = Array.from(new Set(rawTraps));
    const trapIndices =
      uniqueTraps.length === trapCount ? uniqueTraps : createTrapIndices(totalGlasses, trapCount);

    const openedIndices = Array.isArray(parsed.openedIndices)
      ? Array.from(
          new Set(
            parsed.openedIndices.filter(
              (n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < totalGlasses,
            ),
          ),
        )
      : [];

    const players = Array.isArray(parsed.players)
      ? parsed.players.filter((p): p is string => typeof p === 'string' && p.trim().length > 0).slice(0, MAX_PLAYERS)
      : [];

    const history = Array.isArray(parsed.history)
      ? parsed.history
          .filter(
            (item): item is RoundHistoryItem =>
              Boolean(item) &&
              typeof item.id === 'string' &&
              typeof item.roundNumber === 'number' &&
              typeof item.glassNumber === 'number' &&
              typeof item.penalty === 'string',
          )
          .slice(0, 20)
      : [];

    return {
      totalGlasses,
      trapCount,
      mode,
      penalty: typeof parsed.penalty === 'string' ? parsed.penalty : fallback.penalty,
      trapIndices,
      openedIndices,
      roundOver: Boolean(parsed.roundOver),
      roundNumber:
        typeof parsed.roundNumber === 'number' && parsed.roundNumber >= 1
          ? Math.floor(parsed.roundNumber)
          : 1,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      playersEnabled: Boolean(parsed.playersEnabled),
      players,
      currentTurnIndex:
        typeof parsed.currentTurnIndex === 'number' && parsed.currentTurnIndex >= 0
          ? Math.floor(parsed.currentTurnIndex)
          : 0,
      history,
    };
  } catch {
    return fallback;
  }
}

const ShotGlassIcon = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M8.5 6.5H27.5L24.8 28.2C24.6 29.8 23.2 31 21.6 31H14.4C12.8 31 11.4 29.8 11.2 28.2L8.5 6.5Z"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <path
      d="M10.4 16.5C12.8 15.6 15.4 17.4 18 16.5C20.6 15.6 23.2 17.4 25.6 16.5L24.5 26.8C24.3 27.9 23.4 28.7 22.3 28.7H13.7C12.6 28.7 11.7 27.9 11.5 26.8L10.4 16.5Z"
      fill="currentColor"
      fillOpacity="0.22"
    />
    <path
      d="M13 10.5L14 23"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeOpacity="0.45"
    />
  </svg>
);

const ShotRouletteGame = () => {
  const [state, setState] = useState<ShotRouletteState>(() => loadPersistedState());
  const [playerDraft, setPlayerDraft] = useState('');
  const [isShaking, setIsShaking] = useState(false);
  const [lastTappedIndex, setLastTappedIndex] = useState<number | null>(null);
  const [trapModal, setTrapModal] = useState<TrapPopupInfo | null>(null);
  const shakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auto-persist full game state to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [state]);

  useEffect(
    () => () => {
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    },
    [],
  );

  const openedSet = useMemo(() => new Set(state.openedIndices), [state.openedIndices]);
  const trapSet = useMemo(() => new Set(state.trapIndices), [state.trapIndices]);

  const openedTrapCount = state.openedIndices.filter((idx) => trapSet.has(idx)).length;
  const remainingGlasses = state.totalGlasses - state.openedIndices.length;
  const hiddenTraps = Math.max(0, state.trapIndices.length - openedTrapCount);

  const riskPercent =
    state.roundOver || remainingGlasses <= 0 || hiddenTraps <= 0
      ? 0
      : (hiddenTraps / remainingGlasses) * 100;

  const formattedRisk =
    riskPercent === 0
      ? '0%'
      : Number.isInteger(riskPercent)
        ? `${riskPercent}%`
        : `${riskPercent.toFixed(1)}%`;

  const riskLevel: 'safe' | 'medium' | 'high' =
    riskPercent >= 50 ? 'high' : riskPercent >= 25 ? 'medium' : 'safe';

  const riskStyles = {
    safe: {
      card: 'border-emerald-400/25 bg-emerald-500/[0.08]',
      value: 'text-emerald-300',
      badge: 'bg-emerald-500/15 text-emerald-300',
      label: state.roundOver ? 'จบรอบแล้ว' : 'ยังไม่เสี่ยงมาก',
    },
    medium: {
      card: 'border-amber-400/35 bg-amber-500/[0.1]',
      value: 'text-amber-300',
      badge: 'bg-amber-500/20 text-amber-200',
      label: 'เริ่มเสียวแล้ว',
    },
    high: {
      card: 'border-rose-500/45 bg-rose-500/[0.14] shadow-[0_0_24px_-8px_rgba(244,63,94,0.55)]',
      value: 'text-rose-300',
      badge: 'bg-rose-500/25 text-rose-200',
      label: 'เสี่ยงสูงมาก!',
    },
  }[riskLevel];

  const activePlayer =
    state.playersEnabled && state.players.length > 0
      ? state.players[state.currentTurnIndex % state.players.length]
      : null;

  const gridColsClass =
    GRID_OPTIONS.find((opt) => opt.size === state.totalGlasses)?.colsClass ?? 'grid-cols-3';

  const triggerShake = useCallback(() => {
    if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    setIsShaking(false);
    // Restart animation cleanly on rapid consecutive hits
    requestAnimationFrame(() => {
      setIsShaking(true);
      shakeTimerRef.current = setTimeout(() => setIsShaking(false), 520);
    });
  }, []);

  const startNewRound = useCallback(
    (overrides?: { totalGlasses?: GridSize; trapCount?: number; mode?: GameMode; incrementRound?: boolean }) => {
      setTrapModal(null);
      setLastTappedIndex(null);
      setIsShaking(false);

      setState((prev) => {
        const nextTotal = overrides?.totalGlasses ?? prev.totalGlasses;
        const nextTrapCount = Math.max(
          1,
          Math.min(overrides?.trapCount ?? prev.trapCount, nextTotal - 1),
        );
        const nextMode = overrides?.mode ?? prev.mode;
        return {
          ...prev,
          totalGlasses: nextTotal,
          trapCount: nextTrapCount,
          mode: nextMode,
          trapIndices: createTrapIndices(nextTotal, nextTrapCount),
          openedIndices: [],
          roundOver: false,
          roundNumber: overrides?.incrementRound ? prev.roundNumber + 1 : prev.roundNumber,
        };
      });
    },
    [],
  );

  const handleTapGlass = useCallback(
    (index: number) => {
      if (state.roundOver || openedSet.has(index)) return;

      const isTrap = trapSet.has(index);
      const currentPenalty = state.penalty.trim() || PENALTY_PRESETS[0];
      const nextOpened = [...state.openedIndices, index];
      const nextOpenedTrapCount = nextOpened.filter((idx) => trapSet.has(idx)).length;
      const nextHiddenTraps = Math.max(0, state.trapIndices.length - nextOpenedTrapCount);

      const roundEnded =
        isTrap &&
        (state.mode === 'sudden-death' || nextOpenedTrapCount >= state.trapIndices.length);

      setLastTappedIndex(index);

      if (isTrap) {
        triggerShake();
        if (state.soundEnabled) playTrapSound();
        triggerTrapVibration();

        const historyEntry: RoundHistoryItem = {
          id: `${Date.now()}-${index}`,
          roundNumber: state.roundNumber,
          glassNumber: index + 1,
          playerName: activePlayer,
          penalty: currentPenalty,
          mode: state.mode,
          timestamp: Date.now(),
        };

        setState((prev) => ({
          ...prev,
          openedIndices: nextOpened,
          roundOver: roundEnded,
          currentTurnIndex:
            prev.playersEnabled && prev.players.length > 0
              ? (prev.currentTurnIndex + 1) % prev.players.length
              : prev.currentTurnIndex,
          history: [historyEntry, ...prev.history].slice(0, 20),
        }));

        setTrapModal({
          glassNumber: index + 1,
          playerName: activePlayer,
          penalty: currentPenalty,
          roundEnded,
          remainingTraps: nextHiddenTraps,
        });
      } else {
        if (state.soundEnabled) playSafeSound();

        setState((prev) => ({
          ...prev,
          openedIndices: nextOpened,
          currentTurnIndex:
            prev.playersEnabled && prev.players.length > 0
              ? (prev.currentTurnIndex + 1) % prev.players.length
              : prev.currentTurnIndex,
        }));
      }
    },
    [state, openedSet, trapSet, activePlayer, triggerShake],
  );

  const handleRandomPenalty = () => {
    const others = PENALTY_PRESETS.filter((p) => p !== state.penalty.trim());
    const pool = others.length > 0 ? others : PENALTY_PRESETS;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    setState((prev) => ({ ...prev, penalty: picked }));
  };

  const handleModeChange = (nextMode: GameMode) => {
    setState((prev) => {
      if (prev.mode === nextMode) return prev;
      const alreadyHitTrap = prev.openedIndices.some((idx) => prev.trapIndices.includes(idx));
      const allTrapsHit =
        prev.openedIndices.filter((idx) => prev.trapIndices.includes(idx)).length >=
        prev.trapIndices.length;

      return {
        ...prev,
        mode: nextMode,
        roundOver: nextMode === 'sudden-death' ? alreadyHitTrap : allTrapsHit,
      };
    });
  };

  const addPlayer = () => {
    const trimmed = playerDraft.trim();
    if (!trimmed || state.players.length >= MAX_PLAYERS) return;
    setState((prev) => ({
      ...prev,
      players: [...prev.players, trimmed],
    }));
    setPlayerDraft('');
  };

  const removePlayer = (idxToRemove: number) => {
    setState((prev) => {
      const nextPlayers = prev.players.filter((_, i) => i !== idxToRemove);
      return {
        ...prev,
        players: nextPlayers,
        currentTurnIndex: nextPlayers.length > 0 ? prev.currentTurnIndex % nextPlayers.length : 0,
      };
    });
  };

  const clearHistory = () => {
    setState((prev) => ({ ...prev, history: [] }));
  };

  const latestHitInRound = state.history.find((item) => item.roundNumber === state.roundNumber);

  return (
    <div className="min-h-screen flex flex-col">
      <AppHeader />

      <main
        className={`mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-6 sm:px-6 sm:py-10 ${
          isShaking ? 'animate-shot-shake' : ''
        }`}
      >
        {/* Heading + Sound Toggle */}
        <div className="relative mb-6 flex flex-col items-center text-center sm:mb-8">
          <div className="flex w-full items-center justify-between sm:justify-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/15 px-3 py-1 text-[11px] font-medium text-violet-300">
              <Sparkles className="h-3 w-3" />
              <span>Shot Roulette · รอบที่ {state.roundNumber}</span>
            </span>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))}
              aria-label={state.soundEnabled ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์'}
              className="gap-1.5 rounded-full border-white/10 bg-white/[0.04] px-3 text-xs hover:bg-white/[0.08] sm:absolute sm:right-0 sm:top-0"
            >
              {state.soundEnabled ? (
                <>
                  <Volume2 className="h-3.5 w-3.5 text-violet-300" />
                  <span>เสียงเปิด</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-muted-foreground">ปิดเสียง</span>
                </>
              )}
            </Button>
          </div>

          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            จิ้มแก้วกับดัก
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            วางมือถือกลางโต๊ะแล้วผลัดกันจิ้มทีละแก้ว ลุ้นว่าใครจะเจอแก้วกับดัก!
          </p>
        </div>

        {/* Main 2-column layout */}
        <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* LEFT / TOP: Live HUD + Board */}
          <section className="glass-surface relative flex flex-col rounded-2xl p-4 sm:p-6 lg:col-span-7">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-500/12 blur-3xl"
            />

            {/* Live HUD */}
            <div className="mb-4 grid grid-cols-3 gap-2.5 sm:gap-3">
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 text-center">
                <p className="text-[11px] text-muted-foreground">แก้วที่เหลือ</p>
                <p className="mt-0.5 font-display text-lg font-bold text-foreground tabular-nums sm:text-xl">
                  {remainingGlasses}
                  <span className="text-xs font-normal text-muted-foreground">/{state.totalGlasses}</span>
                </p>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 text-center">
                <p className="text-[11px] text-muted-foreground">กับดักซ่อนอยู่</p>
                <p className="mt-0.5 flex items-center justify-center gap-1 font-display text-lg font-bold text-orange-300 tabular-nums sm:text-xl">
                  <Bomb className="h-4 w-4 text-rose-400" />
                  <span>{hiddenTraps}</span>
                </p>
              </div>

              <div
                className={`rounded-xl border px-3 py-2.5 text-center transition-all duration-300 ${riskStyles.card}`}
              >
                <p className="text-[11px] text-muted-foreground">โอกาสโดนตาหน้า</p>
                <p
                  className={`mt-0.5 font-display text-lg font-bold tabular-nums sm:text-xl ${riskStyles.value}`}
                >
                  {formattedRisk}
                </p>
                <span
                  className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${riskStyles.badge}`}
                >
                  {riskStyles.label}
                </span>
              </div>
            </div>

            {/* Active Turn Indicator (when optional players enabled) */}
            {activePlayer && !state.roundOver && (
              <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-violet-400/30 bg-violet-500/10 px-4 py-2.5 animate-fade-up">
                <div className="flex items-center gap-2 min-w-0">
                  <Users className="h-4 w-4 shrink-0 text-violet-300" />
                  <span className="text-xs text-muted-foreground">ตาของ:</span>
                  <span className="truncate text-sm font-semibold text-foreground">
                    {activePlayer}
                  </span>
                </div>
                {state.players.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        currentTurnIndex: (prev.currentTurnIndex + 1) % prev.players.length,
                      }))
                    }
                    className="shrink-0 text-xs font-medium text-violet-300 transition-colors hover:text-violet-200"
                  >
                    ข้ามตา
                  </button>
                )}
              </div>
            )}

            {/* Round-over status banner */}
            {state.roundOver && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/35 bg-gradient-to-r from-rose-500/15 via-orange-500/10 to-rose-500/15 px-4 py-3 animate-scale-in">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Flame className="h-5 w-5 shrink-0 text-rose-400" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-rose-300">
                      จบรอบที่ {state.roundNumber} แล้ว
                      {latestHitInRound?.playerName ? ` · ${latestHitInRound.playerName}` : ''}
                    </p>
                    <p className="truncate text-sm font-semibold text-foreground">
                      บทลงโทษ: {latestHitInRound?.penalty ?? (state.penalty.trim() || PENALTY_PRESETS[0])}
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  onClick={() => startNewRound({ incrementRound: true })}
                  className="gap-1.5 rounded-lg font-semibold"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>เริ่มรอบใหม่</span>
                </Button>
              </div>
            )}

            {/* Shot Glasses Grid */}
            <div className={`grid ${gridColsClass} gap-2.5 sm:gap-3`}>
              {Array.from({ length: state.totalGlasses }, (_, idx) => {
                const isOpened = openedSet.has(idx);
                const isTrap = trapSet.has(idx);
                const isRevealedUnhitTrap = !isOpened && state.roundOver && isTrap;
                const isJustTapped = lastTappedIndex === idx;

                // 1) Triggered Trap Glass
                if (isOpened && isTrap) {
                  return (
                    <div
                      key={idx}
                      className={`relative flex aspect-square flex-col items-center justify-center rounded-2xl border border-rose-500/70 bg-gradient-to-br from-rose-600/35 via-orange-600/25 to-rose-950/70 p-2 text-center shadow-[0_0_28px_-4px_rgba(244,63,94,0.65)] ${
                        isJustTapped ? 'animate-shot-pop' : ''
                      }`}
                    >
                      <span className="absolute top-2 left-2.5 font-display text-[11px] font-bold text-rose-200/80">
                        {idx + 1}
                      </span>
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/25 text-rose-300 ring-1 ring-rose-400/50 sm:h-10 sm:w-10">
                        <Bomb className="h-5 w-5" />
                      </div>
                      <span className="mt-1.5 text-[11px] font-bold text-rose-100 sm:text-xs">
                        โดนกับดัก!
                      </span>
                    </div>
                  );
                }

                // 2) Opened Safe Glass
                if (isOpened && !isTrap) {
                  return (
                    <div
                      key={idx}
                      className={`relative flex aspect-square flex-col items-center justify-center rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.08] p-2 text-center opacity-75 ${
                        isJustTapped ? 'animate-shot-pop' : ''
                      }`}
                    >
                      <span className="absolute top-2 left-2.5 font-display text-[11px] font-semibold text-emerald-300/60">
                        {idx + 1}
                      </span>
                      <CheckCircle2 className="h-6 w-6 text-emerald-400/85 sm:h-7 sm:w-7" strokeWidth={1.75} />
                      <span className="mt-1.5 text-[11px] font-medium text-emerald-200/90 sm:text-xs">
                        รอดตัวไป!
                      </span>
                    </div>
                  );
                }

                // 3) Revealed Unhit Trap (Sudden Death reveal)
                if (isRevealedUnhitTrap) {
                  return (
                    <div
                      key={idx}
                      className="relative flex aspect-square flex-col items-center justify-center rounded-2xl border border-dashed border-orange-400/55 bg-orange-500/10 p-2 text-center animate-fade-up"
                    >
                      <span className="absolute top-2 left-2.5 font-display text-[11px] font-semibold text-orange-300/80">
                        {idx + 1}
                      </span>
                      <Bomb className="h-6 w-6 text-orange-300/90" />
                      <span className="mt-1 text-[10px] font-medium text-orange-200 sm:text-[11px]">
                        เฉลยกับดัก
                      </span>
                    </div>
                  );
                }

                // 4) Unopened Glass (Interactive)
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={state.roundOver}
                    onClick={() => handleTapGlass(idx)}
                    aria-label={`เปิดแก้วหมายเลข ${idx + 1}`}
                    className={`group relative flex aspect-square flex-col items-center justify-center rounded-2xl border border-white/[0.1] bg-gradient-to-b from-white/[0.07] to-white/[0.02] p-2 text-center transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      state.roundOver
                        ? 'cursor-default opacity-45'
                        : 'cursor-pointer hover:-translate-y-0.5 hover:border-violet-400/45 hover:bg-violet-500/[0.12] hover:shadow-[0_10px_28px_-10px_rgba(139,92,246,0.45)] active:scale-95'
                    }`}
                  >
                    <span className="absolute top-2 left-2.5 font-display text-xs font-bold text-muted-foreground transition-colors group-hover:text-violet-200">
                      {idx + 1}
                    </span>
                    <ShotGlassIcon className="h-9 w-9 text-violet-300/80 transition-transform duration-200 group-hover:scale-110 group-hover:text-violet-200 sm:h-11 sm:w-11" />
                    <span className="mt-1 text-[10px] font-medium text-muted-foreground/80 transition-colors group-hover:text-foreground sm:text-[11px]">
                      แก้ว #{idx + 1}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Primary Bottom Actions */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
              <p className="text-xs text-muted-foreground">
                บทลงโทษรอบนี้:{' '}
                <span className="font-semibold text-foreground">
                  {state.penalty.trim() || PENALTY_PRESETS[0]}
                </span>
              </p>

              <Button
                type="button"
                variant={state.roundOver ? 'default' : 'outline'}
                size="sm"
                onClick={() => startNewRound({ incrementRound: true })}
                className={`gap-2 rounded-xl ${
                  state.roundOver
                    ? 'font-semibold shadow-md shadow-primary/20'
                    : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.08]'
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>เริ่มรอบใหม่ (สุ่มตำแหน่งใหม่)</span>
              </Button>
            </div>
          </section>

          {/* RIGHT / BOTTOM: Settings + Optional Players + History */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            {/* Settings Panel */}
            <section className="glass-surface rounded-2xl p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-violet-300" />
                <h2 className="text-base font-semibold text-foreground">ตั้งค่าเกม</h2>
              </div>

              <div className="space-y-5">
                {/* 1. Grid Size */}
                <div>
                  <label className="mb-2 block text-xs font-medium text-muted-foreground">
                    จำนวนแก้วทั้งหมด
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {GRID_OPTIONS.map((opt) => {
                      const active = state.totalGlasses === opt.size;
                      return (
                        <button
                          key={opt.size}
                          type="button"
                          onClick={() => startNewRound({ totalGlasses: opt.size })}
                          className={`rounded-xl border px-3 py-2 text-xs font-medium transition-all ${
                            active
                              ? 'border-violet-400/50 bg-violet-500/20 text-violet-100 shadow-sm'
                              : 'border-white/[0.08] bg-white/[0.03] text-muted-foreground hover:bg-white/[0.07] hover:text-foreground'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Trap Count */}
                <div>
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-medium text-muted-foreground">จำนวนแก้วกับดัก</span>
                    <span className="text-muted-foreground tabular-nums">
                      1 – {state.totalGlasses - 1} ใบ
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={state.trapCount <= 1}
                      onClick={() => startNewRound({ trapCount: state.trapCount - 1 })}
                      aria-label="ลดจำนวนแก้วกับดัก"
                      className="h-9 w-9 rounded-lg hover:bg-white/10"
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    <div className="flex items-center gap-2">
                      <Bomb className="h-4 w-4 text-rose-400" />
                      <span className="font-display text-lg font-bold text-foreground tabular-nums">
                        {state.trapCount}
                      </span>
                      <span className="text-xs text-muted-foreground">ใบ</span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={state.trapCount >= state.totalGlasses - 1}
                      onClick={() => startNewRound({ trapCount: state.trapCount + 1 })}
                      aria-label="เพิ่มจำนวนแก้วกับดัก"
                      className="h-9 w-9 rounded-lg hover:bg-white/10"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* 3. Game Mode */}
                <div>
                  <label className="mb-2 block text-xs font-medium text-muted-foreground">
                    โหมดการเล่น
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleModeChange('sudden-death')}
                      className={`rounded-xl border p-3 text-left transition-all ${
                        state.mode === 'sudden-death'
                          ? 'border-violet-400/50 bg-violet-500/20 text-foreground'
                          : 'border-white/[0.08] bg-white/[0.03] text-muted-foreground hover:bg-white/[0.07]'
                      }`}
                    >
                      <p className="text-xs font-semibold text-foreground">จบเกมทันที</p>
                      <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                        โดนใบแรกจบรอบ เฉลยที่เหลือ
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleModeChange('last-one-standing')}
                      className={`rounded-xl border p-3 text-left transition-all ${
                        state.mode === 'last-one-standing'
                          ? 'border-violet-400/50 bg-violet-500/20 text-foreground'
                          : 'border-white/[0.08] bg-white/[0.03] text-muted-foreground hover:bg-white/[0.07]'
                      }`}
                    >
                      <p className="text-xs font-semibold text-foreground">เล่นต่อจนครบ</p>
                      <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                        เปิดต่อจนครบกับดักทุกใบ
                      </p>
                    </button>
                  </div>
                </div>

                {/* 4. Penalty Input + Randomize */}
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <label htmlFor="shot-penalty-input" className="text-xs font-medium text-muted-foreground">
                      บทลงโทษเมื่อโดนกับดัก
                    </label>
                    <button
                      type="button"
                      onClick={handleRandomPenalty}
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary transition-colors hover:text-primary/80"
                    >
                      <Shuffle className="h-3 w-3" />
                      <span>สุ่มบทลงโทษ</span>
                    </button>
                  </div>
                  <Input
                    id="shot-penalty-input"
                    value={state.penalty}
                    onChange={(e) => setState((prev) => ({ ...prev, penalty: e.target.value }))}
                    placeholder="เช่น หมดแก้ว! 🥃"
                    className="h-10 rounded-xl border-white/10 bg-white/[0.04] text-sm focus-visible:ring-primary"
                  />
                </div>

                {/* 5. Optional Players Toggle */}
                <div className="border-t border-white/[0.07] pt-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-foreground">
                        สลับชื่อผู้เล่นอัตโนมัติ (ไม่บังคับ)
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        เปิดเมื่อต้องการให้ระบบบอกว่าตาใครกด
                      </p>
                    </div>
                    <Switch
                      checked={state.playersEnabled}
                      onCheckedChange={(checked) =>
                        setState((prev) => ({ ...prev, playersEnabled: checked }))
                      }
                      aria-label="เปิดระบบสลับชื่อผู้เล่นอัตโนมัติ"
                    />
                  </div>

                  {state.playersEnabled && (
                    <div className="mt-3.5 space-y-3 animate-fade-up">
                      <div className="flex gap-2">
                        <Input
                          value={playerDraft}
                          disabled={state.players.length >= MAX_PLAYERS}
                          onChange={(e) => setPlayerDraft(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && addPlayer()}
                          placeholder="พิมพ์ชื่อผู้เล่นแล้วกด Enter"
                          className="h-9 rounded-xl border-white/10 bg-white/[0.04] text-sm"
                        />
                        <Button
                          type="button"
                          size="sm"
                          onClick={addPlayer}
                          disabled={!playerDraft.trim() || state.players.length >= MAX_PLAYERS}
                          className="h-9 shrink-0 gap-1 rounded-xl px-3"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>เพิ่ม</span>
                        </Button>
                      </div>

                      {state.players.length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          ยังไม่มีรายชื่อ (ยังสามารถจิ้มเล่นต่อได้ตามปกติ)
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {state.players.map((name, i) => {
                            const isCurrent =
                              !state.roundOver && i === state.currentTurnIndex % state.players.length;
                            return (
                              <span
                                key={`${name}-${i}`}
                                className={`inline-flex items-center gap-1.5 rounded-full border py-1 pl-2.5 pr-1.5 text-xs font-medium ${
                                  isCurrent
                                    ? 'border-violet-400/50 bg-violet-500/20 text-violet-100'
                                    : 'border-white/10 bg-white/[0.04] text-foreground'
                                }`}
                              >
                                <span className="max-w-[120px] truncate">{name}</span>
                                <button
                                  type="button"
                                  onClick={() => removePlayer(i)}
                                  aria-label={`ลบ ${name}`}
                                  className="rounded-full p-0.5 text-muted-foreground hover:bg-white/10 hover:text-destructive"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Compact History Panel */}
            <section className="glass-surface rounded-2xl p-5 sm:p-6">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-violet-300" />
                  <h2 className="text-base font-semibold text-foreground">ประวัติผู้โดนกับดัก</h2>
                </div>
                {state.history.length > 0 && (
                  <button
                    type="button"
                    onClick={clearHistory}
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>ล้างประวัติ</span>
                  </button>
                )}
              </div>

              {state.history.length === 0 ? (
                <div className="flex items-center gap-2.5 rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-4 text-xs text-muted-foreground">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400/80" />
                  <span>ยังไม่มีใครโดนกับดัก เริ่มจิ้มแก้วเพื่อลุ้นกันได้เลย!</span>
                </div>
              ) : (
                <ul className="max-h-56 space-y-2 overflow-y-auto pr-1">
                  {state.history.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-rose-500/15 font-display text-xs font-bold text-rose-300">
                          #{item.glassNumber}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">
                            {item.playerName ? `${item.playerName} · ` : ''}
                            {item.penalty}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            รอบที่ {item.roundNumber} · แก้วหมายเลข {item.glassNumber}
                          </p>
                        </div>
                      </div>
                      <Bomb className="h-3.5 w-3.5 shrink-0 text-rose-400/80" />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>

        {/* Trap Hit Result Dialog */}
        <Dialog open={Boolean(trapModal)} onOpenChange={(open) => !open && setTrapModal(null)}>
          <DialogContent className="max-w-xs rounded-2xl border-rose-500/35 bg-popover/95 text-center backdrop-blur-xl">
            <div className="mx-auto mb-1 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500/25 to-orange-500/25 text-rose-400 ring-1 ring-rose-400/40 shadow-[0_0_30px_-5px_rgba(244,63,94,0.6)]">
              <AlertTriangle className="h-8 w-8" />
            </div>

            <DialogTitle className="text-xs font-semibold tracking-wider text-rose-300">
              โดนแก้วกับดัก! · แก้วหมายเลข {trapModal?.glassNumber}
            </DialogTitle>
            <DialogDescription className="sr-only">
              แจ้งผลบทลงโทษเมื่อเปิดเจอแก้วกับดัก
            </DialogDescription>

            {trapModal?.playerName && (
              <p className="mt-1 text-base font-semibold text-foreground">
                ผู้โชคดี: <span className="text-primary">{trapModal.playerName}</span>
              </p>
            )}

            <div className="mt-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-3">
              <p className="text-[11px] text-rose-200/80">บทลงโทษรอบนี้</p>
              <p className="mt-1 break-words text-2xl font-bold text-foreground">
                {trapModal?.penalty}
              </p>
            </div>

            {!trapModal?.roundEnded && trapModal && trapModal.remainingTraps > 0 && (
              <p className="text-xs text-muted-foreground">
                ยังเหลือแก้วกับดักซ่อนอยู่อีก {trapModal.remainingTraps} ใบ เล่นต่อได้เลย!
              </p>
            )}

            <div className="mt-4 flex gap-2">
              {trapModal?.roundEnded ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setTrapModal(null)}
                    className="flex-1 rounded-xl border-white/10 bg-white/[0.03]"
                  >
                    ดูเฉลยบนกระดาน
                  </Button>
                  <Button
                    type="button"
                    onClick={() => startNewRound({ incrementRound: true })}
                    className="flex-1 rounded-xl font-semibold"
                  >
                    เริ่มรอบใหม่
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  onClick={() => setTrapModal(null)}
                  className="w-full rounded-xl font-semibold"
                >
                  เล่นต่อ
                </Button>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
};

export default ShotRouletteGame;
