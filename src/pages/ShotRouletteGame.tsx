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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { playSafeSound, playTrapSound, triggerTrapVibration } from '@/lib/shotAudio';
import { createTrapIndices, type GridSize } from '@/lib/shotTraps';
import { useMediaQuery } from '@/hooks/useViewport';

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
      fill="hsl(var(--primary))"
      fillOpacity="0.9"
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
      stroke="hsl(var(--ivory))"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeOpacity="0.75"
    />
  </svg>
);

const ShotRouletteGame = () => {
  const [state, setState] = useState<ShotRouletteState>(() => loadPersistedState());
  const [playerDraft, setPlayerDraft] = useState('');
  const [isShaking, setIsShaking] = useState(false);
  const [lastTappedIndex, setLastTappedIndex] = useState<number | null>(null);
  const [trapModal, setTrapModal] = useState<TrapPopupInfo | null>(null);
  const [settingsSheetOpen, setSettingsSheetOpen] = useState(false);
  const [historySheetOpen, setHistorySheetOpen] = useState(false);
  const shakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isDesktopLayout = useMediaQuery('(min-width: 1024px)');

  // Auto-dismiss mobile/portrait sheets when rotating iPad into >= 1024px landscape where inline panels appear
  useEffect(() => {
    if (isDesktopLayout) {
      setSettingsSheetOpen(false);
      setHistorySheetOpen(false);
    }
  }, [isDesktopLayout]);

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
      rail: 'border-safe/40 bg-felt-deep',
      value: 'text-safe-foreground',
      badge: 'border border-safe/35 bg-safe/20 text-safe-foreground',
      bar: 'bg-safe',
      label: state.roundOver ? 'จบรอบแล้ว' : 'ยังไม่เสียวมาก',
    },
    medium: {
      rail: 'border-primary/50 bg-felt-deep',
      value: 'text-primary',
      badge: 'border border-primary/40 bg-primary/20 text-brass-light',
      bar: 'bg-primary',
      label: 'เริ่มเสียวแล้ว',
    },
    high: {
      rail: 'border-lacquer/70 bg-lacquer-deep',
      value: 'text-danger-soft',
      badge: 'border border-lacquer/55 bg-lacquer/35 text-ivory',
      bar: 'bg-lacquer',
      label: 'โคตรเสี่ยง!',
    },
  }[riskLevel];

  const isDenseGrid = state.totalGlasses >= 16;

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
  const currentModeLabel = state.mode === 'sudden-death' ? 'จบเกมทันที' : 'เล่นต่อจนครบ';

  const renderSettingsBody = (idSuffix: 'desktop' | 'sheet') => (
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
                className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold shadow-felt-press transition-all active:translate-y-[1.5px] active:shadow-none ${
                  active
                    ? 'border-primary bg-primary/20 text-ivory'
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
          <span className="font-sans font-bold text-primary/90 tabular-nums">
            1 – {state.totalGlasses - 1} ใบ
          </span>
        </div>
        <div className="felt-well flex items-center justify-between gap-3 p-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={state.trapCount <= 1}
            onClick={() => startNewRound({ trapCount: state.trapCount - 1 })}
            aria-label="ลดจำนวนแก้วกับดัก"
            className="h-11 w-11 rounded-lg"
          >
            <Minus className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-2">
            <Bomb className="h-4 w-4 text-lacquer" />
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
            className="h-11 w-11 rounded-lg"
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
            className={`min-h-[58px] rounded-xl border p-3 text-left shadow-felt-press transition-all active:translate-y-[1.5px] active:shadow-none ${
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
            className={`min-h-[58px] rounded-xl border p-3 text-left shadow-felt-press transition-all active:translate-y-[1.5px] active:shadow-none ${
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
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor={`shot-penalty-input-${idSuffix}`}
            className="text-xs font-semibold text-muted-foreground"
          >
            บทลงโทษเมื่อโดนกับดัก
          </label>
          <button
            type="button"
            onClick={handleRandomPenalty}
            className="relative inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-primary transition-colors before:absolute before:-inset-1 before:content-[''] hover:bg-primary/10 hover:text-brass-light active:translate-y-[1px]"
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span>สุ่มบทลงโทษ</span>
          </button>
        </div>
        <Input
          id={`shot-penalty-input-${idSuffix}`}
          value={state.penalty}
          onChange={(e) => setState((prev) => ({ ...prev, penalty: e.target.value }))}
          placeholder="เช่น หมดแก้ว! 🥃"
          className="h-11 text-sm"
        />
      </div>

      {/* 5. Optional Players Toggle — full-row clickable label (min-h-[44px]) */}
      <div className="border-t border-primary/15 pt-4">
        <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold leading-snug text-ivory">
              ขึ้นชื่อคิวคนจิ้ม (ใส่หรือไม่ใส่ก็ได้)
            </p>
            <p className="text-[11px] leading-snug text-muted-foreground">
              ช่วยให้รู้ว่าตาใครต้องจิ้มแก้วถัดไป
            </p>
          </div>
          <Switch
            checked={state.playersEnabled}
            onCheckedChange={(checked) =>
              setState((prev) => ({ ...prev, playersEnabled: checked }))
            }
            aria-label="เปิดระบบสลับชื่อคิวคนจิ้ม"
          />
        </label>

        {state.playersEnabled && (
          <div className="mt-3.5 space-y-3 animate-fade-up">
            <div className="flex gap-2">
              <Input
                value={playerDraft}
                disabled={state.players.length >= MAX_PLAYERS}
                onChange={(e) => setPlayerDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addPlayer()}
                placeholder="พิมพ์ชื่อเพื่อนแล้วกด Enter"
                className="h-10 text-sm"
              />
              <Button
                type="button"
                size="sm"
                onClick={addPlayer}
                disabled={!playerDraft.trim() || state.players.length >= MAX_PLAYERS}
                className="shrink-0 gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>เพิ่ม</span>
              </Button>
            </div>

            {state.players.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                ยังไม่ได้ใส่ชื่อเพื่อน (จิ้มเล่นได้เลยไม่ต้องใส่ก็ได้)
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {state.players.map((name, i) => {
                  const isCurrent =
                    !state.roundOver && i === state.currentTurnIndex % state.players.length;
                  return (
                    <span
                      key={`${name}-${i}`}
                      className={`inline-flex items-center gap-1.5 rounded-lg border py-1 pr-1 pl-2.5 text-xs font-semibold ${
                        isCurrent
                          ? 'border-primary bg-primary/20 text-ivory'
                          : 'border-primary/20 bg-felt-deep text-ivory/90'
                      }`}
                    >
                      <span className="max-w-[120px] truncate py-0.5 leading-normal">{name}</span>
                      <button
                        type="button"
                        onClick={() => removePlayer(i)}
                        aria-label={`ลบ ${name}`}
                        className="relative flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors before:absolute before:-inset-1.5 before:content-[''] hover:bg-destructive/20 hover:text-danger-soft"
                      >
                        <X className="h-3.5 w-3.5" />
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
  );

  const renderHistoryBody = () =>
    state.history.length === 0 ? (
      <div className="felt-well flex items-center gap-2.5 border-dashed border-primary/25 px-4 py-4 text-xs text-muted-foreground">
        <ShieldCheck className="h-4 w-4 shrink-0 text-safe" />
        <span>ยังไม่มีใครโดนระเบิด เริ่มจิ้มแก้วแรกเลย!</span>
      </div>
    ) : (
      <ul className="space-y-2">
        {state.history.map((item) => (
          <li
            key={item.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-primary/15 bg-felt-deep/80 px-3 py-2 text-xs"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-lacquer/45 bg-lacquer-deep font-serif text-xs font-extrabold text-danger-soft">
                #{item.glassNumber}
              </span>
              <div className="min-w-0">
                <p className="truncate py-0.5 font-semibold leading-normal text-ivory">
                  {item.playerName ? `${item.playerName} · ` : ''}
                  {item.penalty}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  รอบที่ {item.roundNumber} · แก้วที่ {item.glassNumber}
                </p>
              </div>
            </div>
            <Bomb className="h-3.5 w-3.5 shrink-0 text-lacquer" />
          </li>
        ))}
      </ul>
    );

  return (
    <div className="app-shell">
      <AppHeader />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-4 pb-[max(1.75rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:py-7 sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] lg:landscape:py-5">
        {/* Compact Heading + Sound Toggle (overflow-safe at 375px) */}
        <div className="relative mb-4 flex flex-col items-center text-center sm:mb-6 lg:landscape:mb-4">
          <div className="flex w-full items-center justify-between gap-2 sm:justify-center">
            <div className="table-kicker">
              <span className="kicker-en">TABLE 03</span>
              <span className="inline-block h-px w-5 bg-primary/45" aria-hidden="true" />
              <span className="kicker-en hidden sm:inline">SHOT ROULETTE</span>
              <span className="hidden sm:inline" aria-hidden="true">·</span>
              <span>รอบที่ {state.roundNumber}</span>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))}
              aria-label={state.soundEnabled ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์'}
              className="gap-1.5 px-2.5 sm:absolute sm:top-0 sm:right-0 sm:px-3.5"
            >
              {state.soundEnabled ? (
                <>
                  <Volume2 className="h-4 w-4 text-primary" />
                  <span className="hidden sm:inline">เสียงเปิด</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-4 w-4 text-muted-foreground" />
                  <span className="hidden text-muted-foreground sm:inline">ปิดเสียง</span>
                </>
              )}
            </Button>
          </div>

          <h1 className="mt-1.5 font-display text-2xl font-bold leading-snug text-ivory sm:mt-2 sm:text-4xl">
            จิ้มแก้วกับดัก
          </h1>
          <p
            className={`mt-1 text-xs leading-relaxed text-muted-foreground sm:mt-1.5 sm:text-sm ${
              state.openedIndices.length > 0 ? 'hidden sm:block' : ''
            }`}
          >
            วางมือถือกลางโต๊ะแล้วผลัดกันจิ้มทีละแก้ว ลุ้นกันสดๆ ว่าใครจะเปิดเจอแก้วกับดัก!
          </p>
        </div>

        {/* Main 2-column layout (on mobile & iPad portrait, hero tray stays proportionally centered + 1-tap bottom sheets) */}
        <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* LEFT / HERO: Compact Tension Rail + Bar Tray Board */}
          <section
            className={`felt-panel mx-auto flex w-full max-w-xl flex-col p-3.5 sm:p-6 lg:col-span-7 lg:max-w-none lg:landscape:p-5 ${
              isShaking ? 'animate-shot-shake' : ''
            }`}
          >
            {/* 1-Row Tension Rail (replaces bulky 3-box KPI dashboard) */}
            <div
              className={`mb-3.5 rounded-xl border px-3.5 py-2.5 shadow-tabletop-well transition-colors duration-300 sm:mb-4 ${riskStyles.rail}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-sans font-bold text-ivory tabular-nums">
                    เหลือ {remainingGlasses}
                    <span className="font-normal text-muted-foreground">/{state.totalGlasses} แก้ว</span>
                  </span>
                  <span className="h-3.5 w-px bg-primary/25" aria-hidden="true" />
                  <span className="inline-flex items-center gap-1 font-sans font-bold text-danger-soft tabular-nums">
                    <Bomb className="h-3.5 w-3.5 text-lacquer" />
                    <span>ซ่อน {hiddenTraps}</span>
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-medium text-muted-foreground">เสี่ยง</span>
                  <span
                    className={`font-serif text-base font-extrabold leading-none tabular-nums sm:text-lg ${riskStyles.value}`}
                  >
                    {formattedRisk}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-bold leading-normal ${riskStyles.badge}`}
                  >
                    {riskStyles.label}
                  </span>
                </div>
              </div>

              {/* Tension Progress Hairline */}
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-felt-elevated">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${riskStyles.bar}`}
                  style={{ width: `${Math.min(100, riskPercent)}%` }}
                />
              </div>
            </div>

            {/* Active Turn Indicator (when optional players enabled) */}
            {activePlayer && !state.roundOver && (
              <div className="mb-3.5 flex items-center justify-between gap-3 rounded-xl border border-primary/40 bg-primary/10 px-3.5 py-2 animate-fade-up sm:mb-4">
                <div className="flex min-w-0 items-center gap-2">
                  <Users className="h-4 w-4 shrink-0 text-primary" />
                  <span className="text-xs text-muted-foreground">คิวของ:</span>
                  <span className="truncate py-0.5 font-display text-sm font-bold leading-normal text-ivory">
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
                    className="relative shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-bold text-primary transition-colors before:absolute before:-inset-1 before:content-[''] hover:bg-primary/10 hover:text-brass-light active:translate-y-[1px]"
                  >
                    ข้ามตา
                  </button>
                )}
              </div>
            )}

            {/* Round-over status banner */}
            {state.roundOver && (
              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-lacquer/65 bg-lacquer-deep px-4 py-3 animate-scale-in sm:mb-4">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Flame className="h-5 w-5 shrink-0 text-danger-soft" />
                  <div className="min-w-0">
                    <p className="font-sans text-xs font-bold text-danger-soft">
                      จบรอบที่ {state.roundNumber} แล้ว
                      {latestHitInRound?.playerName ? ` · ${latestHitInRound.playerName}` : ''}
                    </p>
                    <p className="truncate py-0.5 text-sm font-bold leading-normal text-ivory">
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

            {/* Recessed Serving Tray with Shot Glasses Grid — capped width keeps tiles ergonomic on iPad portrait & landscape */}
            <div className={`felt-well ${isDenseGrid ? 'p-2.5 sm:p-3.5' : 'p-3 sm:p-3.5'}`}>
              <div
                className={`mx-auto grid w-full ${gridColsClass} ${
                  isDenseGrid
                    ? 'max-w-[460px] gap-2 sm:gap-2.5 lg:landscape:max-w-[420px]'
                    : 'max-w-[420px] gap-2.5 sm:gap-3 lg:landscape:max-w-[390px]'
                }`}
              >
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
                        className={`relative flex aspect-square flex-col items-center justify-center rounded-xl border-2 border-lacquer bg-gradient-to-br from-lacquer-edge via-lacquer-deep to-felt-deep text-center shadow-card-physical ${
                          isDenseGrid ? 'p-1.5 sm:p-2' : 'p-2'
                        } ${isJustTapped ? 'animate-shot-pop' : ''}`}
                      >
                        <span
                          className={`absolute font-serif font-extrabold leading-none text-danger-soft ${
                            isDenseGrid ? 'top-1.5 left-1.5 text-[10px] sm:top-2 sm:left-2.5 sm:text-[11px]' : 'top-2 left-2.5 text-[11px]'
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <div
                          className={`flex items-center justify-center rounded-full border border-danger-soft/50 bg-lacquer text-ivory ${
                            isDenseGrid ? 'mt-2 h-7 w-7 sm:mt-1 sm:h-10 sm:w-10' : 'h-9 w-9 sm:h-10 sm:w-10'
                          }`}
                        >
                          <Bomb className={isDenseGrid ? 'h-4 w-4 sm:h-5 sm:w-5' : 'h-5 w-5'} />
                        </div>
                        <span
                          className={`font-bold leading-none text-ivory ${
                            isDenseGrid ? 'mt-1 text-[10px] sm:mt-1.5 sm:text-xs' : 'mt-1.5 text-[11px] sm:text-xs'
                          }`}
                        >
                          {isDenseGrid ? (
                            <>
                              <span className="sm:hidden">โดน!</span>
                              <span className="hidden sm:inline">โดนกับดัก!</span>
                            </>
                          ) : (
                            'โดนกับดัก!'
                          )}
                        </span>
                      </div>
                    );
                  }

                  // 2) Opened Safe Glass — high-contrast sunken slot
                  if (isOpened && !isTrap) {
                    return (
                      <div
                        key={idx}
                        className={`relative flex aspect-square flex-col items-center justify-center rounded-xl border border-dashed border-safe/45 bg-felt-deep text-center shadow-tabletop-well ${
                          isDenseGrid ? 'p-1.5 sm:p-2' : 'p-2'
                        } ${isJustTapped ? 'animate-shot-pop' : ''}`}
                      >
                        <span
                          className={`absolute font-serif font-bold leading-none text-safe-foreground/85 ${
                            isDenseGrid ? 'top-1.5 left-1.5 text-[10px] sm:top-2 sm:left-2.5 sm:text-[11px]' : 'top-2 left-2.5 text-[11px]'
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <CheckCircle2
                          className={`text-safe ${
                            isDenseGrid ? 'mt-2 h-5 w-5 sm:mt-1 sm:h-7 sm:w-7' : 'h-6 w-6 sm:h-7 sm:w-7'
                          }`}
                          strokeWidth={2.2}
                        />
                        <span
                          className={`font-semibold leading-none text-safe-foreground ${
                            isDenseGrid ? 'mt-1 text-[10px] sm:mt-1.5 sm:text-xs' : 'mt-1.5 text-[11px] sm:text-xs'
                          }`}
                        >
                          {isDenseGrid ? (
                            <>
                              <span className="sm:hidden">รอด!</span>
                              <span className="hidden sm:inline">รอดตัวไป!</span>
                            </>
                          ) : (
                            'รอดตัวไป!'
                          )}
                        </span>
                      </div>
                    );
                  }

                  // 3) Revealed Unhit Trap (Sudden Death reveal)
                  if (isRevealedUnhitTrap) {
                    return (
                      <div
                        key={idx}
                        className={`relative flex aspect-square flex-col items-center justify-center rounded-xl border-2 border-dashed border-primary bg-primary/15 text-center animate-fade-up ${
                          isDenseGrid ? 'p-1.5 sm:p-2' : 'p-2'
                        }`}
                      >
                        <span
                          className={`absolute font-serif font-extrabold leading-none text-primary ${
                            isDenseGrid ? 'top-1.5 left-1.5 text-[10px] sm:top-2 sm:left-2.5 sm:text-[11px]' : 'top-2 left-2.5 text-[11px]'
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <Bomb
                          className={`text-brass-light ${
                            isDenseGrid ? 'mt-2 h-5 w-5 sm:mt-1 sm:h-6 sm:w-6' : 'h-6 w-6'
                          }`}
                        />
                        <span
                          className={`font-bold leading-none text-ivory ${
                            isDenseGrid ? 'mt-1 text-[10px] sm:text-[11px]' : 'mt-1 text-[11px]'
                          }`}
                        >
                          {isDenseGrid ? (
                            <>
                              <span className="sm:hidden">กับดัก</span>
                              <span className="hidden sm:inline">เฉลยกับดัก</span>
                            </>
                          ) : (
                            'เฉลยกับดัก'
                          )}
                        </span>
                      </div>
                    );
                  }

                  // 4) Unopened Aged-Ivory Coaster & Amber Shot Glass (single crisp coaster number — no duplicate numbers!)
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={state.roundOver}
                      onClick={() => handleTapGlass(idx)}
                      aria-label={`เปิดแก้วที่ ${idx + 1}`}
                      className={`ivory-stock group relative flex aspect-square flex-col items-center justify-center rounded-xl border-2 border-ivory-edge text-center transition-all duration-150 outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        isDenseGrid ? 'p-1.5 sm:p-2' : 'p-2'
                      } ${
                        state.roundOver
                          ? 'cursor-default opacity-35'
                          : 'cursor-pointer shadow-[0_3px_0_0_hsl(var(--ivory-edge)),0_8px_16px_-8px_rgba(2,8,5,0.75)] hover:-translate-y-0.5 hover:border-primary active:translate-y-[2px] active:shadow-[0_1px_0_0_hsl(var(--ivory-edge))]'
                      }`}
                    >
                      <span
                        className={`absolute font-serif font-extrabold leading-none text-card-black/80 transition-colors group-hover:text-card-red ${
                          isDenseGrid ? 'top-1.5 left-1.5 text-[11px] sm:top-2 sm:left-2.5 sm:text-xs' : 'top-2 left-2.5 text-xs'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <ShotGlassIcon
                        className={`text-card-black transition-transform duration-150 group-hover:scale-110 ${
                          isDenseGrid ? 'mt-2.5 h-8 w-8 sm:mt-2 sm:h-10 sm:w-10' : 'mt-1.5 h-10 w-10 sm:h-11 sm:w-11'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Current Penalty + Primary Round Action */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-primary/15 pt-3.5 sm:mt-5 sm:pt-4">
              <p className="min-w-0 flex-1 text-xs leading-relaxed text-muted-foreground">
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
                className="shrink-0 gap-2"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>วางแก้วรอบใหม่</span>
              </Button>
            </div>

            {/* Mobile / Portrait-Tablet 1-Tap Thumb Toolbar for Settings & History (auto-closes on landscape >= 1024px) */}
            <div className="mt-3 grid grid-cols-12 gap-2 border-t border-primary/15 pt-3 lg:hidden">
              <Sheet open={settingsSheetOpen} onOpenChange={setSettingsSheetOpen}>
                <SheetTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="col-span-8 justify-between gap-2 px-3 text-xs"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <SlidersHorizontal className="h-4 w-4 shrink-0 text-primary" />
                      <span className="truncate py-0.5 font-bold leading-normal text-ivory">
                        ตั้งค่า · {state.totalGlasses} แก้ว · {state.trapCount} กับดัก
                      </span>
                    </span>
                    <span className="shrink-0 rounded-md bg-primary/15 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                      ปรับ
                    </span>
                  </Button>
                </SheetTrigger>
                <SheetContent
                  side="bottom"
                  className="flex max-h-[min(85dvh,calc(var(--app-height,100dvh)-2rem))] flex-col gap-0 overflow-hidden rounded-t-2xl p-0"
                >
                  <div className="border-b border-primary/20 px-5 pt-5 pb-3.5">
                    <SheetHeader className="text-left">
                      <SheetTitle className="flex items-center gap-2 text-base">
                        <SlidersHorizontal className="h-4 w-4 text-primary" />
                        <span>ตั้งค่าถาดแก้ว</span>
                      </SheetTitle>
                      <SheetDescription className="text-xs">
                        {state.totalGlasses} แก้ว · {state.trapCount} กับดัก · {currentModeLabel}
                      </SheetDescription>
                    </SheetHeader>
                  </div>
                  <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                    {renderSettingsBody('sheet')}
                  </div>
                </SheetContent>
              </Sheet>

              <Sheet open={historySheetOpen} onOpenChange={setHistorySheetOpen}>
                <SheetTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="col-span-4 gap-1.5 px-2.5 text-xs"
                  >
                    <History className="h-4 w-4 shrink-0 text-primary" />
                    <span>ประวัติ</span>
                    {state.history.length > 0 && (
                      <span className="rounded-md bg-primary/20 px-1.5 py-0.5 font-sans text-[10px] font-bold text-primary tabular-nums">
                        {state.history.length}
                      </span>
                    )}
                  </Button>
                </SheetTrigger>
                <SheetContent
                  side="right"
                  className="flex w-[88vw] flex-col gap-0 overflow-hidden p-0 sm:max-w-md"
                >
                  <div className="border-b border-primary/20 px-5 pt-5 pb-4">
                    <SheetHeader className="text-left">
                      <div className="flex items-center justify-between gap-2">
                        <SheetTitle className="flex items-center gap-2 text-base">
                          <History className="h-4 w-4 text-primary" />
                          <span>ประวัติผู้โดนกับดัก</span>
                        </SheetTitle>
                        {state.history.length > 0 && (
                          <button
                            type="button"
                            onClick={clearHistory}
                            className="relative inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 py-1 text-xs text-muted-foreground transition-colors before:absolute before:-inset-1 before:content-[''] hover:bg-destructive/15 hover:text-danger-soft"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>ล้าง</span>
                          </button>
                        )}
                      </div>
                      <SheetDescription className="text-xs">
                        บันทึกย้อนหลัง {state.history.length} ครั้งล่าสุด
                      </SheetDescription>
                    </SheetHeader>
                  </div>
                  <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                    {renderHistoryBody()}
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </section>

          {/* RIGHT (Desktop >= lg): Inline Settings + History Panels */}
          <div className="hidden flex-col gap-5 lg:col-span-5 lg:flex">
            {/* Settings Panel */}
            <section className="felt-panel p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-2 border-b border-primary/20 pb-3.5">
                <SlidersHorizontal className="h-4 w-4 text-primary" />
                <h2 className="font-display text-base font-bold leading-snug text-ivory">
                  ตั้งค่าถาดแก้ว
                </h2>
              </div>

              {renderSettingsBody('desktop')}
            </section>

            {/* Compact History Panel */}
            <section className="felt-panel p-5 sm:p-6">
              <div className="mb-3 flex items-center justify-between gap-2 border-b border-primary/20 pb-3">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-primary" />
                  <h2 className="font-display text-base font-bold leading-snug text-ivory">
                    ประวัติผู้โดนกับดัก
                  </h2>
                </div>
                {state.history.length > 0 && (
                  <button
                    type="button"
                    onClick={clearHistory}
                    className="relative inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 py-1 text-xs text-muted-foreground transition-colors before:absolute before:-inset-1 before:content-[''] hover:bg-destructive/15 hover:text-danger-soft"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>ล้างประวัติ</span>
                  </button>
                )}
              </div>

              <div className="max-h-56 overflow-y-auto pr-1">{renderHistoryBody()}</div>
            </section>
          </div>
        </div>

        {/* Trap Hit Result Dialog */}
        <Dialog open={Boolean(trapModal)} onOpenChange={(open) => !open && setTrapModal(null)}>
          <DialogContent className="max-w-xs border-lacquer/65 bg-lacquer-deep text-center">
            <div className="mx-auto mb-1 flex h-16 w-16 items-center justify-center rounded-full border-2 border-lacquer/70 bg-lacquer-edge/60 text-danger-soft shadow-card-physical">
              <AlertTriangle className="h-8 w-8" />
            </div>

            <DialogTitle className="font-display text-sm font-bold text-danger-soft">
              โดนแก้วกับดัก! · แก้ว #{trapModal?.glassNumber}
            </DialogTitle>
            <DialogDescription className="sr-only">
              แจ้งผลบทลงโทษเมื่อเปิดเจอแก้วกับดัก
            </DialogDescription>

            {trapModal?.playerName && (
              <p className="mt-1 text-base font-bold text-ivory">
                คนโดนรอบนี้: <span className="text-primary">{trapModal.playerName}</span>
              </p>
            )}

            <div className="mt-2 rounded-xl border border-lacquer/50 bg-felt-deep/75 px-4 py-3.5">
              <p className="text-[11px] font-semibold text-danger-soft">บทลงโทษรอบนี้</p>
              <p className="mt-1 break-words font-display text-2xl font-bold leading-snug text-ivory">
                {trapModal?.penalty}
              </p>
            </div>

            {!trapModal?.roundEnded && trapModal && trapModal.remainingTraps > 0 && (
              <p className="text-xs text-ivory/80">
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
