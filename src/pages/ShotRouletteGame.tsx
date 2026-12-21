import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Bomb,
  Flame,
  Volume2,
  VolumeX,
  RotateCcw,
  Shuffle,
  ShieldCheck,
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
import { createTrapIndices, type GridSize } from '@/lib/shotTraps';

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
    {/* Amber whiskey liquid fill */}
    <path
      d="M10.4 16.5C12.8 15.6 15.4 17.4 18 16.5C20.6 15.6 23.2 17.4 25.6 16.5L24.5 26.8C24.3 27.9 23.4 28.7 22.3 28.7H13.7C12.6 28.7 11.7 27.9 11.5 26.8L10.4 16.5Z"
      fill="#D99426"
      fillOpacity="0.88"
    />
    {/* Heavy glass outline */}
    <path
      d="M8.5 6.5H27.5L24.8 28.2C24.6 29.8 23.2 31 21.6 31H14.4C12.8 31 11.4 29.8 11.2 28.2L8.5 6.5Z"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    {/* Rim & glass reflection */}
    <path
      d="M13 10.5L14 23"
      stroke="#FFFDF6"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeOpacity="0.7"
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
      card: 'border-[#3D9970]/45 bg-[#0F2C1F]',
      value: 'text-[#7BE0AE]',
      badge: 'bg-[#1B4A34] text-[#9EEAC4]',
      label: state.roundOver ? 'จบรอบแล้ว' : 'ยังไม่เสียวมาก',
    },
    medium: {
      card: 'border-primary/55 bg-[#2A2210]',
      value: 'text-primary',
      badge: 'bg-primary/20 text-[#F2CE7E]',
      label: 'เริ่มเสียวแล้ว',
    },
    high: {
      card: 'border-[#E05252]/70 bg-[#3B1015]',
      value: 'text-[#F69898]',
      badge: 'bg-[#631820] text-[#FDE8E8]',
      label: 'โคตรเสี่ยง!',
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
          trapIndices: createTrapIndices(nextTotal, nextTrapCount, prev.trapIndices),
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
            <div className="table-kicker">
              <span>TABLE 03</span>
              <span className="inline-block h-px w-6 bg-primary/45" aria-hidden="true" />
              <span>SHOT ROULETTE · รอบที่ {state.roundNumber}</span>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))}
              aria-label={state.soundEnabled ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์'}
              className="gap-1.5 sm:absolute sm:top-0 sm:right-0"
            >
              {state.soundEnabled ? (
                <>
                  <Volume2 className="h-3.5 w-3.5 text-primary" />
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

          <h1 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-ivory sm:text-4xl">
            จิ้มแก้วกับดัก
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            วางมือถือกลางโต๊ะแล้วผลัดกันจิ้มทีละแก้ว ลุ้นกันสดๆ ว่าใครจะเปิดเจอแก้วกับดัก!
          </p>
        </div>

        {/* Main 2-column layout */}
        <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* LEFT / TOP: Live HUD + Bar Tray Board */}
          <section className="felt-panel flex flex-col p-4 sm:p-6 lg:col-span-7">
            {/* Live HUD Gauges */}
            <div className="mb-4 grid grid-cols-3 gap-2.5 sm:gap-3">
              <div className="felt-well px-3 py-2.5 text-center">
                <p className="text-[11px] font-medium text-muted-foreground">แก้วที่เหลือ</p>
                <p className="mt-0.5 font-serif text-lg font-extrabold text-ivory tabular-nums sm:text-xl">
                  {remainingGlasses}
                  <span className="text-xs font-normal text-muted-foreground">/{state.totalGlasses}</span>
                </p>
              </div>

              <div className="felt-well px-3 py-2.5 text-center">
                <p className="text-[11px] font-medium text-muted-foreground">กับดักซ่อนอยู่</p>
                <p className="mt-0.5 flex items-center justify-center gap-1.5 font-serif text-lg font-extrabold text-[#F38C8C] tabular-nums sm:text-xl">
                  <Bomb className="h-4 w-4 text-[#E05252]" />
                  <span>{hiddenTraps}</span>
                </p>
              </div>

              <div
                className={`rounded-xl border px-3 py-2.5 text-center transition-colors duration-300 ${riskStyles.card}`}
              >
                <p className="text-[11px] font-medium text-muted-foreground">โอกาสโดนตาหน้า</p>
                <p
                  className={`mt-0.5 font-serif text-lg font-extrabold tabular-nums sm:text-xl ${riskStyles.value}`}
                >
                  {formattedRisk}
                </p>
                <span
                  className={`mt-0.5 inline-block rounded-md px-2 py-0.5 text-[10px] font-bold ${riskStyles.badge}`}
                >
                  {riskStyles.label}
                </span>
              </div>
            </div>

            {/* Active Turn Indicator (when optional players enabled) */}
            {activePlayer && !state.roundOver && (
              <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-primary/40 bg-primary/10 px-4 py-2.5 animate-fade-up">
                <div className="flex min-w-0 items-center gap-2">
                  <Users className="h-4 w-4 shrink-0 text-primary" />
                  <span className="text-xs text-muted-foreground">คิวของ:</span>
                  <span className="truncate font-display text-sm font-bold text-ivory">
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
                    className="shrink-0 text-xs font-bold text-primary transition-colors hover:text-[#F2CE7E]"
                  >
                    ข้ามตา
                  </button>
                )}
              </div>
            )}

            {/* Round-over status banner */}
            {state.roundOver && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E05252]/60 bg-[#3C1015] px-4 py-3 animate-scale-in">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Flame className="h-5 w-5 shrink-0 text-[#F38C8C]" />
                  <div className="min-w-0">
                    <p className="font-serif text-xs font-bold text-[#F38C8C]">
                      จบรอบที่ {state.roundNumber} แล้ว
                      {latestHitInRound?.playerName ? ` · ${latestHitInRound.playerName}` : ''}
                    </p>
                    <p className="truncate text-sm font-bold text-ivory">
                      บทลงโทษ: {latestHitInRound?.penalty ?? (state.penalty.trim() || PENALTY_PRESETS[0])}
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  onClick={() => startNewRound({ incrementRound: true })}
                  className="gap-1.5"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>เริ่มรอบใหม่</span>
                </Button>
              </div>
            )}

            {/* Recessed Serving Tray with Shot Glasses Grid */}
            <div className="felt-well p-3 sm:p-3.5">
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
                        className={`relative flex aspect-square flex-col items-center justify-center rounded-xl border-2 border-[#E05252] bg-gradient-to-br from-[#6B171D] via-[#451014] to-[#23070A] p-2 text-center shadow-card-physical ${
                          isJustTapped ? 'animate-shot-pop' : ''
                        }`}
                      >
                        <span className="absolute top-2 left-2.5 font-serif text-[11px] font-extrabold text-[#F5B0B0]">
                          {idx + 1}
                        </span>
                        <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#F07A7A]/55 bg-[#8A1D24] text-ivory sm:h-10 sm:w-10">
                          <Bomb className="h-5 w-5" />
                        </div>
                        <span className="mt-1.5 text-[11px] font-bold text-ivory sm:text-xs">
                          โดนกับดัก!
                        </span>
                      </div>
                    );
                  }

                  // 2) Opened Safe Glass — sunken empty dark slot so remaining ivory glasses pop immediately
                  if (isOpened && !isTrap) {
                    return (
                      <div
                        key={idx}
                        className={`relative flex aspect-square flex-col items-center justify-center rounded-xl border border-dashed border-[#3D9970]/45 bg-[#07160F] p-2 text-center shadow-[inset_0_3px_10px_rgba(2,8,5,0.8)] ${
                          isJustTapped ? 'animate-shot-pop' : ''
                        }`}
                      >
                        <span className="absolute top-2 left-2.5 font-serif text-[11px] font-bold text-[#64CF9B]/55">
                          {idx + 1}
                        </span>
                        <CheckCircle2 className="h-6 w-6 text-[#58C48E] sm:h-7 sm:w-7" strokeWidth={2} />
                        <span className="mt-1.5 text-[11px] font-semibold text-[#8EE0B6] sm:text-xs">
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
                        className="relative flex aspect-square flex-col items-center justify-center rounded-xl border-2 border-dashed border-primary bg-[#3A220A] p-2 text-center animate-fade-up"
                      >
                        <span className="absolute top-2 left-2.5 font-serif text-[11px] font-extrabold text-primary">
                          {idx + 1}
                        </span>
                        <Bomb className="h-6 w-6 text-[#F4C466]" />
                        <span className="mt-1 text-[10px] font-bold text-[#FCE8C2] sm:text-[11px]">
                          เฉลยกับดัก
                        </span>
                      </div>
                    );
                  }

                  // 4) Unopened Aged-Ivory Coaster & Amber Shot Glass (Interactive)
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={state.roundOver}
                      onClick={() => handleTapGlass(idx)}
                      aria-label={`เปิดแก้วหมายเลข ${idx + 1}`}
                      className={`ivory-stock group relative flex aspect-square flex-col items-center justify-center rounded-xl border-2 border-[#CFC1A1] p-2 text-center transition-all duration-150 outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        state.roundOver
                          ? 'cursor-default opacity-35'
                          : 'cursor-pointer shadow-[0_3px_0_0_#A39374,0_8px_16px_-8px_rgba(2,8,5,0.75)] hover:-translate-y-0.5 hover:border-primary active:translate-y-[2px] active:shadow-[0_1px_0_0_#A39374]'
                      }`}
                    >
                      <span className="absolute top-2 left-2.5 font-serif text-xs font-extrabold text-[#8A6118] transition-colors group-hover:text-[#A52525]">
                        {idx + 1}
                      </span>
                      <ShotGlassIcon className="h-9 w-9 text-[#261E16] transition-transform duration-150 group-hover:scale-110 sm:h-11 sm:w-11" />
                      <span className="mt-1 text-[10px] font-bold text-[#473B2D] transition-colors group-hover:text-[#1A1511] sm:text-[11px]">
                        แก้ว #{idx + 1}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary Bottom Actions */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-primary/15 pt-4">
              <p className="text-xs text-muted-foreground">
                บทลงโทษรอบนี้:{' '}
                <span className="font-bold text-ivory">
                  {state.penalty.trim() || PENALTY_PRESETS[0]}
                </span>
              </p>

              <Button
                type="button"
                variant={state.roundOver ? 'default' : 'outline'}
                size="sm"
                onClick={() => startNewRound({ incrementRound: true })}
                className="gap-2"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>เริ่มรอบใหม่ (สุ่มตำแหน่งใหม่)</span>
              </Button>
            </div>
          </section>

          {/* RIGHT / BOTTOM: Settings + Optional Players + History */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            {/* Settings Panel */}
            <section className="felt-panel p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-2 border-b border-primary/15 pb-3.5">
                <SlidersHorizontal className="h-4 w-4 text-primary" />
                <h2 className="font-display text-base font-bold text-ivory">ตั้งค่าถาดแก้ว</h2>
              </div>

              <div className="space-y-5">
                {/* 1. Grid Size */}
                <div>
                  <label className="mb-2 block text-xs font-semibold text-muted-foreground">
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
                          className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-all active:translate-y-[1px] ${
                            active
                              ? 'border-primary bg-primary/20 text-ivory shadow-sm'
                              : 'border-primary/20 bg-felt-deep text-muted-foreground hover:border-primary/45 hover:text-ivory'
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
                    <span className="font-semibold text-muted-foreground">จำนวนแก้วกับดัก</span>
                    <span className="font-serif font-bold text-primary/85 tabular-nums">
                      1 – {state.totalGlasses - 1} ใบ
                    </span>
                  </div>
                  <div className="felt-well flex items-center justify-between gap-3 p-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={state.trapCount <= 1}
                      onClick={() => startNewRound({ trapCount: state.trapCount - 1 })}
                      aria-label="ลดจำนวนแก้วกับดัก"
                      className="h-9 w-9 rounded-lg"
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    <div className="flex items-center gap-2">
                      <Bomb className="h-4 w-4 text-[#E05252]" />
                      <span className="font-serif text-lg font-extrabold text-ivory tabular-nums">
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
                      className="h-9 w-9 rounded-lg"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* 3. Game Mode */}
                <div>
                  <label className="mb-2 block text-xs font-semibold text-muted-foreground">
                    กติกาจบรอบ
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleModeChange('sudden-death')}
                      className={`rounded-xl border p-3 text-left transition-all active:translate-y-[1px] ${
                        state.mode === 'sudden-death'
                          ? 'border-primary bg-primary/15 text-ivory'
                          : 'border-primary/20 bg-felt-deep text-muted-foreground hover:border-primary/45'
                      }`}
                    >
                      <p className="text-xs font-bold text-ivory">จบเกมทันที</p>
                      <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                        โดนใบแรกจบรอบ เฉลยที่เหลือ
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleModeChange('last-one-standing')}
                      className={`rounded-xl border p-3 text-left transition-all active:translate-y-[1px] ${
                        state.mode === 'last-one-standing'
                          ? 'border-primary bg-primary/15 text-ivory'
                          : 'border-primary/20 bg-felt-deep text-muted-foreground hover:border-primary/45'
                      }`}
                    >
                      <p className="text-xs font-bold text-ivory">เล่นต่อจนครบ</p>
                      <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                        เปิดต่อจนครบกับดักทุกใบ
                      </p>
                    </button>
                  </div>
                </div>

                {/* 4. Penalty Input + Randomize */}
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <label htmlFor="shot-penalty-input" className="text-xs font-semibold text-muted-foreground">
                      บทลงโทษเมื่อโดนกับดัก
                    </label>
                    <button
                      type="button"
                      onClick={handleRandomPenalty}
                      className="inline-flex items-center gap-1 text-xs font-bold text-primary transition-colors hover:text-[#F2CE7E]"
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
                    className="text-sm"
                  />
                </div>

                {/* 5. Optional Players Toggle */}
                <div className="border-t border-primary/15 pt-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-ivory">
                        สลับชื่อคนจิ้มอัตโนมัติ (ไม่บังคับ)
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        เปิดให้ขึ้นชื่อว่าตาใครต้องจิ้ม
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
                          placeholder="พิมพ์ชื่อเพื่อนแล้วกด Enter"
                          className="h-9 text-sm"
                        />
                        <Button
                          type="button"
                          size="sm"
                          onClick={addPlayer}
                          disabled={!playerDraft.trim() || state.players.length >= MAX_PLAYERS}
                          className="h-9 shrink-0 gap-1"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>เพิ่ม</span>
                        </Button>
                      </div>

                      {state.players.length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          ยังไม่มีรายชื่อ (จิ้มเล่นได้เลยโดยไม่ต้องใส่ชื่อก็ได้)
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {state.players.map((name, i) => {
                            const isCurrent =
                              !state.roundOver && i === state.currentTurnIndex % state.players.length;
                            return (
                              <span
                                key={`${name}-${i}`}
                                className={`inline-flex items-center gap-1.5 rounded-lg border py-1 pr-1.5 pl-2.5 text-xs font-semibold ${
                                  isCurrent
                                    ? 'border-primary bg-primary/20 text-ivory'
                                    : 'border-primary/20 bg-felt-deep text-ivory/90'
                                }`}
                              >
                                <span className="max-w-[120px] truncate">{name}</span>
                                <button
                                  type="button"
                                  onClick={() => removePlayer(i)}
                                  aria-label={`ลบ ${name}`}
                                  className="rounded-md p-0.5 text-muted-foreground hover:bg-destructive/20 hover:text-[#F38C8C]"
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
            <section className="felt-panel p-5 sm:p-6">
              <div className="mb-3 flex items-center justify-between gap-2 border-b border-primary/15 pb-3">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-primary" />
                  <h2 className="font-display text-base font-bold text-ivory">ประวัติผู้โดนกับดัก</h2>
                </div>
                {state.history.length > 0 && (
                  <button
                    type="button"
                    onClick={clearHistory}
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-[#F38C8C]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>ล้างประวัติ</span>
                  </button>
                )}
              </div>

              {state.history.length === 0 ? (
                <div className="felt-well flex items-center gap-2.5 border-dashed border-primary/25 px-4 py-4 text-xs text-muted-foreground">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#64CF9B]" />
                  <span>ยังไม่มีใครโดนกับดัก เริ่มจิ้มแก้วแรกกันได้เลย!</span>
                </div>
              ) : (
                <ul className="max-h-56 space-y-2 overflow-y-auto pr-1">
                  {state.history.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-primary/15 bg-felt-deep/80 px-3 py-2 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E05252]/40 bg-[#4A1217] font-serif text-xs font-extrabold text-[#F6B0B0]">
                          #{item.glassNumber}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ivory">
                            {item.playerName ? `${item.playerName} · ` : ''}
                            {item.penalty}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            รอบที่ {item.roundNumber} · แก้วหมายเลข {item.glassNumber}
                          </p>
                        </div>
                      </div>
                      <Bomb className="h-3.5 w-3.5 shrink-0 text-[#E05252]" />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>

        {/* Trap Hit Result Dialog */}
        <Dialog open={Boolean(trapModal)} onOpenChange={(open) => !open && setTrapModal(null)}>
          <DialogContent className="max-w-xs border-[#E05252]/60 bg-[#230B0F] text-center">
            <div className="mx-auto mb-1 flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#E05252]/65 bg-[#52141A] text-[#F6B0B0] shadow-card-physical">
              <AlertTriangle className="h-8 w-8" />
            </div>

            <DialogTitle className="font-serif text-xs font-bold tracking-[0.14em] uppercase text-[#F38C8C]">
              โดนแก้วกับดัก! · แก้ว #{trapModal?.glassNumber}
            </DialogTitle>
            <DialogDescription className="sr-only">
              แจ้งผลบทลงโทษเมื่อเปิดเจอแก้วกับดัก
            </DialogDescription>

            {trapModal?.playerName && (
              <p className="mt-1 text-base font-bold text-ivory">
                ผู้โชคดี: <span className="text-primary">{trapModal.playerName}</span>
              </p>
            )}

            <div className="mt-2 rounded-xl border border-[#E05252]/45 bg-[#380E13] px-4 py-3.5">
              <p className="text-[11px] font-semibold text-[#F5B5B5]">บทลงโทษรอบนี้</p>
              <p className="mt-1 break-words font-display text-2xl font-bold text-ivory">
                {trapModal?.penalty}
              </p>
            </div>

            {!trapModal?.roundEnded && trapModal && trapModal.remainingTraps > 0 && (
              <p className="text-xs text-[#DFC4C4]">
                ยังเหลือแก้วกับดักซ่อนอยู่อีก {trapModal.remainingTraps} ใบ จิ้มต่อได้เลย!
              </p>
            )}

            <div className="mt-4 flex gap-2">
              {trapModal?.roundEnded ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setTrapModal(null)}
                    className="flex-1"
                  >
                    ดูเฉลยบนถาด
                  </Button>
                  <Button
                    type="button"
                    variant="lacquer"
                    onClick={() => startNewRound({ incrementRound: true })}
                    className="flex-1"
                  >
                    เริ่มรอบใหม่
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  variant="lacquer"
                  onClick={() => setTrapModal(null)}
                  className="w-full"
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
