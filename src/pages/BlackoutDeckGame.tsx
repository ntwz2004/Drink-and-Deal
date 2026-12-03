import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Flame,
  History,
  Layers,
  Link2,
  Plus,
  RotateCcw,
  Shield,
  ShieldCheck,
  Shuffle,
  Skull,
  Sparkles,
  Swords,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  Wine,
  X,
  Zap,
} from 'lucide-react';
import AppHeader from '@/components/AppHeader';
import BlackoutDeckManagerModal from '@/components/BlackoutDeckManagerModal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  advanceActiveCurses,
  buildShuffledDeckIds,
  CARD_TYPE_META,
  DEFAULT_BLACKOUT_CARDS,
  INTENSITY_LEVELS,
  resolveCardPenalty,
  type ActiveCurseEffect,
  type BlackoutCard,
  type BlackoutCardType,
  type BlackoutIntensity,
  type ReverseShieldEffect,
} from '@/lib/blackoutDeckData';
import {
  playBlackoutCardSound,
  playShuffleSound,
  triggerBlackoutVibration,
} from '@/lib/blackoutAudio';

interface BlackoutHistoryItem {
  drawId: string;
  drawNumber: number;
  cardId: string;
  title: string;
  description: string;
  type: BlackoutCardType;
  penaltyText: string;
  multiplier: 1 | 2;
  playerName: string | null;
  timestamp: number;
}

interface CurrentDrawState {
  drawId: string;
  card: BlackoutCard;
  multiplier: 1 | 2;
  playerName: string | null;
  detonationSummary?: {
    hitCount: number;
    affectedLabels: string[];
  };
}

interface BlackoutGameState {
  deckIds: string[];
  currentDraw: CurrentDrawState | null;
  activeCurses: ActiveCurseEffect[];
  reverseShields: ReverseShieldEffect[];
  nextMultiplier: 1 | 2;
  intensity: BlackoutIntensity;
  customCards: BlackoutCard[];
  disabledCardIds: string[];
  playersEnabled: boolean;
  players: string[];
  currentTurnIndex: number;
  history: BlackoutHistoryItem[];
  soundEnabled: boolean;
  roundNumber: number;
  drawCount: number;
}

const STORAGE_KEY = 'dd_blackout_deck_state_v1';
const MAX_PLAYERS = 12;
const MAX_HISTORY = 60;
const VALID_CARD_TYPES = new Set<BlackoutCardType>(['instant', 'curse', 'duel', 'chaos']);
const VALID_INTENSITIES = new Set<BlackoutIntensity>(['mild', 'hardcore', 'inferno']);

const CARD_THEME: Record<
  BlackoutCardType,
  {
    Icon: typeof Wine;
    cardGradient: string;
    cardBorder: string;
    cardShadow: string;
    dramaticShadow: string;
    badge: string;
    emblem: string;
    penaltyBox: string;
    penaltyLabel: string;
    ambientGlow: string;
    historyIcon: string;
    countPill: string;
  }
> = {
  instant: {
    Icon: Wine,
    cardGradient: 'from-amber-950/95 via-[#1c130a] to-[#110c08]',
    cardBorder: 'border-amber-400/45',
    cardShadow: '0 22px 50px -14px rgba(245, 158, 11, 0.32)',
    dramaticShadow: '0 0 42px -6px rgba(245, 158, 11, 0.5)',
    badge: 'border-amber-400/40 bg-amber-500/20 text-amber-200',
    emblem: 'bg-amber-500/20 text-amber-300 ring-amber-400/40',
    penaltyBox: 'border-amber-400/30 bg-amber-500/12',
    penaltyLabel: 'text-amber-200/80',
    ambientGlow: 'bg-amber-500/15',
    historyIcon: 'bg-amber-500/15 text-amber-300 ring-amber-400/25',
    countPill: 'border-amber-400/25 bg-amber-500/10 text-amber-200',
  },
  curse: {
    Icon: Skull,
    cardGradient: 'from-violet-950/95 via-[#171026] to-[#0d0917]',
    cardBorder: 'border-violet-400/55',
    cardShadow: '0 22px 52px -12px rgba(139, 92, 246, 0.42)',
    dramaticShadow: '0 0 50px -4px rgba(167, 139, 250, 0.65)',
    badge: 'border-violet-400/45 bg-violet-500/20 text-violet-200',
    emblem: 'bg-violet-500/20 text-violet-300 ring-violet-400/45',
    penaltyBox: 'border-violet-400/35 bg-violet-500/15',
    penaltyLabel: 'text-violet-200/85',
    ambientGlow: 'bg-violet-500/20',
    historyIcon: 'bg-violet-500/15 text-violet-300 ring-violet-400/25',
    countPill: 'border-violet-400/25 bg-violet-500/10 text-violet-200',
  },
  duel: {
    Icon: Swords,
    cardGradient: 'from-cyan-950/95 via-[#0c1a26] to-[#081018]',
    cardBorder: 'border-cyan-400/50',
    cardShadow: '0 22px 50px -14px rgba(6, 182, 212, 0.35)',
    dramaticShadow: '0 0 42px -6px rgba(34, 211, 238, 0.5)',
    badge: 'border-cyan-400/40 bg-cyan-500/20 text-cyan-200',
    emblem: 'bg-cyan-500/20 text-cyan-300 ring-cyan-400/40',
    penaltyBox: 'border-cyan-400/30 bg-cyan-500/12',
    penaltyLabel: 'text-cyan-200/80',
    ambientGlow: 'bg-cyan-500/15',
    historyIcon: 'bg-cyan-500/15 text-cyan-300 ring-cyan-400/25',
    countPill: 'border-cyan-400/25 bg-cyan-500/10 text-cyan-200',
  },
  chaos: {
    Icon: Flame,
    cardGradient: 'from-red-950/95 via-[#240b10] to-[#130709]',
    cardBorder: 'border-red-500/60',
    cardShadow: '0 24px 56px -12px rgba(239, 68, 68, 0.48)',
    dramaticShadow: '0 0 56px -4px rgba(239, 68, 68, 0.72)',
    badge: 'border-red-400/50 bg-red-500/25 text-red-100',
    emblem: 'bg-red-500/25 text-red-300 ring-red-400/50',
    penaltyBox: 'border-red-400/40 bg-red-500/15',
    penaltyLabel: 'text-red-200/85',
    ambientGlow: 'bg-red-500/22',
    historyIcon: 'bg-red-500/15 text-red-300 ring-red-400/30',
    countPill: 'border-red-400/30 bg-red-500/12 text-red-200',
  },
};

function createDefaultState(): BlackoutGameState {
  return {
    deckIds: buildShuffledDeckIds([], []),
    currentDraw: null,
    activeCurses: [],
    reverseShields: [],
    nextMultiplier: 1,
    intensity: 'hardcore',
    customCards: [],
    disabledCardIds: [],
    playersEnabled: false,
    players: [],
    currentTurnIndex: 0,
    history: [],
    soundEnabled: true,
    roundNumber: 1,
    drawCount: 0,
  };
}

function isValidCardObject(value: unknown): value is BlackoutCard {
  if (!value || typeof value !== 'object') return false;
  const c = value as Partial<BlackoutCard>;
  return (
    typeof c.id === 'string' &&
    c.id.length > 0 &&
    typeof c.title === 'string' &&
    c.title.trim().length > 0 &&
    typeof c.description === 'string' &&
    c.description.trim().length > 0 &&
    typeof c.type === 'string' &&
    VALID_CARD_TYPES.has(c.type as BlackoutCardType) &&
    typeof c.basePenalty === 'string'
  );
}

function loadPersistedState(): BlackoutGameState {
  const fallback = createDefaultState();
  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<BlackoutGameState>;

    const customCards = Array.isArray(parsed.customCards)
      ? parsed.customCards
          .filter(isValidCardObject)
          .map((c) => ({ ...c, isCustom: true }))
      : [];

    const allValidIdSet = new Set<string>([
      ...DEFAULT_BLACKOUT_CARDS.map((c) => c.id),
      ...customCards.map((c) => c.id),
    ]);

    const disabledCardIds = Array.isArray(parsed.disabledCardIds)
      ? Array.from(
          new Set(
            parsed.disabledCardIds.filter(
              (id): id is string => typeof id === 'string' && allValidIdSet.has(id),
            ),
          ),
        )
      : [];

    const disabledSet = new Set(disabledCardIds);

    const deckIds = Array.isArray(parsed.deckIds)
      ? parsed.deckIds.filter(
          (id): id is string =>
            typeof id === 'string' && allValidIdSet.has(id) && !disabledSet.has(id),
        )
      : buildShuffledDeckIds(customCards, disabledCardIds);

    const intensity: BlackoutIntensity =
      typeof parsed.intensity === 'string' &&
      VALID_INTENSITIES.has(parsed.intensity as BlackoutIntensity)
        ? (parsed.intensity as BlackoutIntensity)
        : 'hardcore';

    const currentDraw: CurrentDrawState | null =
      parsed.currentDraw &&
      typeof parsed.currentDraw === 'object' &&
      typeof parsed.currentDraw.drawId === 'string' &&
      isValidCardObject(parsed.currentDraw.card)
        ? {
            drawId: parsed.currentDraw.drawId,
            card: parsed.currentDraw.card,
            multiplier: parsed.currentDraw.multiplier === 2 ? 2 : 1,
            playerName:
              typeof parsed.currentDraw.playerName === 'string'
                ? parsed.currentDraw.playerName
                : null,
            detonationSummary:
              parsed.currentDraw.detonationSummary &&
              typeof parsed.currentDraw.detonationSummary.hitCount === 'number' &&
              Array.isArray(parsed.currentDraw.detonationSummary.affectedLabels)
                ? {
                    hitCount: parsed.currentDraw.detonationSummary.hitCount,
                    affectedLabels: parsed.currentDraw.detonationSummary.affectedLabels.filter(
                      (s): s is string => typeof s === 'string',
                    ),
                  }
                : undefined,
          }
        : null;

    const activeCurses: ActiveCurseEffect[] = Array.isArray(parsed.activeCurses)
      ? parsed.activeCurses.filter(
          (item): item is ActiveCurseEffect =>
            Boolean(item) &&
            typeof item.instanceId === 'string' &&
            typeof item.cardId === 'string' &&
            typeof item.title === 'string' &&
            typeof item.description === 'string' &&
            (item.kind === 'curse' || item.kind === 'soul_link') &&
            typeof item.remainingTurns === 'number' &&
            item.remainingTurns > 0 &&
            typeof item.totalTurns === 'number' &&
            item.totalTurns > 0,
        )
      : [];

    const reverseShields: ReverseShieldEffect[] = Array.isArray(parsed.reverseShields)
      ? parsed.reverseShields.filter(
          (item): item is ReverseShieldEffect =>
            Boolean(item) &&
            typeof item.instanceId === 'string' &&
            typeof item.createdAt === 'number',
        )
      : [];

    const players = Array.isArray(parsed.players)
      ? parsed.players
          .filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
          .slice(0, MAX_PLAYERS)
      : [];

    const history: BlackoutHistoryItem[] = Array.isArray(parsed.history)
      ? parsed.history
          .filter(
            (item): item is BlackoutHistoryItem =>
              Boolean(item) &&
              typeof item.drawId === 'string' &&
              typeof item.title === 'string' &&
              typeof item.type === 'string' &&
              VALID_CARD_TYPES.has(item.type as BlackoutCardType) &&
              typeof item.penaltyText === 'string',
          )
          .slice(0, MAX_HISTORY)
      : [];

    return {
      deckIds,
      currentDraw,
      activeCurses,
      reverseShields,
      nextMultiplier: parsed.nextMultiplier === 2 ? 2 : 1,
      intensity,
      customCards,
      disabledCardIds,
      playersEnabled: Boolean(parsed.playersEnabled),
      players,
      currentTurnIndex:
        typeof parsed.currentTurnIndex === 'number' && parsed.currentTurnIndex >= 0
          ? Math.floor(parsed.currentTurnIndex)
          : 0,
      history,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      roundNumber:
        typeof parsed.roundNumber === 'number' && parsed.roundNumber >= 1
          ? Math.floor(parsed.roundNumber)
          : 1,
      drawCount:
        typeof parsed.drawCount === 'number' && parsed.drawCount >= 0
          ? Math.floor(parsed.drawCount)
          : history.length,
    };
  } catch {
    return fallback;
  }
}

/** Stacked Face-down Blackout Deck Visual */
const BlackoutDeckStack = ({
  remaining,
  total,
  nextMultiplier,
  disabled,
  onClick,
}: {
  remaining: number;
  total: number;
  nextMultiplier: 1 | 2;
  disabled: boolean;
  onClick: () => void;
}) => (
  <div className="relative flex items-center justify-center">
    {!disabled && remaining > 2 && (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[380px] w-[268px] translate-x-2.5 translate-y-2.5 rotate-[2.5deg] rounded-2xl border border-red-500/15 bg-[#190a0e]/75 sm:h-[420px] sm:w-[300px]"
      />
    )}
    {!disabled && remaining > 1 && (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[380px] w-[268px] -translate-x-1.5 translate-y-1.5 -rotate-[1.8deg] rounded-2xl border border-red-400/20 bg-[#200c11]/85 sm:h-[420px] sm:w-[300px]"
      />
    )}

    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label="แตะกองไพ่เพื่อจั่วการ์ดสายแข็ง"
      className={`group relative h-[380px] w-[268px] overflow-hidden rounded-2xl border bg-gradient-to-br from-[#2a0c12] via-[#170a0e] to-[#0b0709] transition-all duration-300 outline-none focus-visible:ring-2 focus-visible:ring-red-400 sm:h-[420px] sm:w-[300px] ${
        nextMultiplier === 2
          ? 'border-red-400/70 shadow-[0_20px_50px_-10px_rgba(239,68,68,0.55)]'
          : 'border-red-500/30 shadow-[0_22px_48px_-14px_rgba(0,0,0,0.75)]'
      } ${
        disabled
          ? 'cursor-not-allowed opacity-50'
          : 'cursor-pointer hover:-translate-y-1.5 hover:border-red-400/60 active:scale-[0.98] animate-float'
      }`}
    >
      {/* Lattice pattern */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'repeating-linear-gradient(45deg, transparent 0 10px, rgba(239, 68, 68, 0.45) 10px 11px), repeating-linear-gradient(-45deg, transparent 0 10px, rgba(251, 146, 60, 0.28) 10px 11px)',
        }}
      />
      <div className="absolute inset-3 rounded-xl border border-red-400/25 transition-colors duration-300 group-hover:border-red-400/50" />
      <div className="absolute inset-4 rounded-lg border border-white/[0.06]" />

      <div className="relative z-10 flex h-full flex-col items-center justify-center gap-4 px-5 text-center">
        <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-red-500/25 to-orange-500/20 text-red-300 ring-1 ring-red-400/45 shadow-[0_0_28px_-4px_rgba(239,68,68,0.5)] transition-transform duration-300 group-hover:scale-110">
          <Flame className="h-8 w-8" strokeWidth={1.8} />
        </div>

        <div>
          <p className="font-display text-[11px] font-bold tracking-[0.22em] text-red-300/80 uppercase">
            Blackout Deck
          </p>
          <p className="mt-1 text-xl font-bold text-foreground">แตะเพื่อจั่วการ์ด</p>
          <p className="mt-1 text-xs text-muted-foreground">
            โหมดเมาไม่กลับบ้าน · เปิดวัดใจทีละใบ
          </p>
        </div>

        <span className="rounded-full border border-white/10 bg-black/40 px-3.5 py-1 text-xs font-medium text-foreground/90 tabular-nums backdrop-blur-sm">
          เหลือ {remaining} / {total} ใบ
        </span>
      </div>
    </button>
  </div>
);

/** 3D Flipping Blackout Card Visual */
const BlackoutCardStageVisual = ({
  draw,
  intensity,
  isFlipping,
  isDramaticGlow,
  disabled,
  onClick,
}: {
  draw: CurrentDrawState;
  intensity: BlackoutIntensity;
  isFlipping: boolean;
  isDramaticGlow: boolean;
  disabled: boolean;
  onClick: () => void;
}) => {
  const { card, multiplier, playerName, detonationSummary } = draw;
  const meta = CARD_TYPE_META[card.type];
  const theme = CARD_THEME[card.type];
  const TypeIcon = theme.Icon;
  const resolvedPenalty = resolveCardPenalty(card, intensity, multiplier);

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={
        disabled
          ? `การ์ด ${card.title}`
          : `การ์ด ${card.title} แตะเพื่อจั่วใบถัดไป`
      }
      className={`relative h-[396px] w-[280px] rounded-2xl text-left transition-transform duration-200 outline-none focus-visible:ring-2 focus-visible:ring-red-400 sm:h-[436px] sm:w-[316px] ${
        disabled ? 'cursor-default' : 'cursor-pointer hover:scale-[1.015] active:scale-[0.985]'
      }`}
      style={{ perspective: '1150px' }}
    >
      <div
        key={draw.drawId}
        className={`relative h-full w-full rounded-2xl ${isFlipping ? 'animate-blackout-flip' : ''}`}
        style={
          {
            transformStyle: 'preserve-3d',
            WebkitTransformStyle: 'preserve-3d',
          } as React.CSSProperties
        }
      >
        {/* === FRONT FACE === */}
        <div
          className={`absolute inset-0 overflow-hidden rounded-2xl border bg-gradient-to-br ${theme.cardGradient} ${theme.cardBorder} transition-shadow duration-300`}
          style={
            {
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'translateZ(1px)',
              boxShadow: isDramaticGlow ? theme.dramaticShadow : theme.cardShadow,
            } as React.CSSProperties
          }
        >
          {/* Decorative inner frame */}
          <div className="pointer-events-none absolute inset-2.5 rounded-xl border border-white/[0.08]" />

          {/* Subtle top radial aura */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -top-16 left-1/2 h-44 w-44 -translate-x-1/2 rounded-full blur-3xl ${theme.ambientGlow} ${
              isDramaticGlow ? 'animate-blackout-glow-pulse' : ''
            }`}
          />

          <div
            className={`relative z-10 flex h-full flex-col justify-between p-5 sm:p-6 ${
              isFlipping ? 'animate-blackout-face-reveal' : ''
            }`}
            style={
              {
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
              } as React.CSSProperties
            }
          >
            {/* Top Row: Type Pill + Badges */}
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold tracking-wide ${theme.badge}`}
              >
                <TypeIcon className="h-3.5 w-3.5" />
                <span>{meta.label}</span>
                {card.durationTurns && (
                  <span className="opacity-85">· {card.durationTurns} ตา</span>
                )}
              </span>

              {multiplier === 2 ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-red-400/60 bg-gradient-to-r from-red-600/80 to-orange-500/80 px-2.5 py-0.5 text-[11px] font-extrabold text-white shadow-sm">
                  <Zap className="h-3 w-3" />
                  <span>×2 เท่า!</span>
                </span>
              ) : card.isCustom ? (
                <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  การ์ดวงเรา
                </span>
              ) : (
                <span className="font-display text-[10px] font-semibold tracking-widest text-white/35 uppercase">
                  Blackout
                </span>
              )}
            </div>

            {/* Center Content */}
            <div className="my-auto flex flex-col items-center py-3 text-center">
              <div
                className={`mb-3.5 flex h-14 w-14 items-center justify-center rounded-2xl ring-1 ${theme.emblem}`}
              >
                <TypeIcon className="h-7 w-7" strokeWidth={1.8} />
              </div>

              <h2 className="text-xl font-bold leading-snug tracking-tight text-foreground sm:text-2xl">
                {card.title}
              </h2>

              <p className="mt-2.5 text-xs leading-relaxed text-foreground/85 sm:text-sm">
                {card.description}
              </p>

              {/* Dynamic chaos effect readout for Curse Detonate */}
              {card.effect === 'curse_detonate' && detonationSummary && (
                <div className="mt-3 w-full rounded-xl border border-red-400/35 bg-black/35 px-3 py-2 text-center text-[11px]">
                  {detonationSummary.hitCount > 0 ? (
                    <p className="font-semibold text-red-200">
                      💥 มีคำสาปค้างอยู่ {detonationSummary.hitCount} รายการ — คนติดคำสาปดื่มทันที!
                    </p>
                  ) : (
                    <p className="font-semibold text-amber-200">
                      💥 ไม่มีคำสาปค้างอยู่ — {playerName ? `${playerName} โดนเองเต็มๆ!` : 'ผู้จั่วโดนเองเต็มๆ!'}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Penalty Banner */}
            <div className="space-y-2">
              <div className={`rounded-xl border px-3.5 py-2.5 text-center backdrop-blur-sm ${theme.penaltyBox}`}>
                <p className={`text-[10px] font-semibold tracking-wider uppercase ${theme.penaltyLabel}`}>
                  {multiplier === 2 ? '🔥 บทลงโทษรอบนี้ (คูณสอง!)' : 'บทลงโทษรอบนี้'}
                </p>
                <p className="mt-0.5 text-base font-bold leading-snug text-foreground sm:text-lg">
                  {resolvedPenalty}
                </p>
              </div>

              {playerName && (
                <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
                  <Users className="h-3 w-3 text-red-300" />
                  <span>ผู้จั่วใบนี้:</span>
                  <span className="max-w-[160px] truncate font-semibold text-foreground">
                    {playerName}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* === BACK FACE === */}
        <div
          className="absolute inset-0 overflow-hidden rounded-2xl border border-red-500/35 bg-gradient-to-br from-[#2a0c12] via-[#170a0e] to-[#0b0709]"
          style={
            {
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg) translateZ(1px)',
              boxShadow: '0 22px 44px -10px rgba(0,0,0,0.65)',
            } as React.CSSProperties
          }
        >
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'repeating-linear-gradient(45deg, transparent 0 10px, rgba(239, 68, 68, 0.45) 10px 11px), repeating-linear-gradient(-45deg, transparent 0 10px, rgba(251, 146, 60, 0.28) 10px 11px)',
            }}
          />
          <div className="absolute inset-3 rounded-xl border border-red-400/30" />
          <div className="relative z-10 flex h-full flex-col items-center justify-center gap-2">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/20 text-red-300 ring-1 ring-red-400/40">
              <Flame className="h-7 w-7" />
            </div>
            <span className="font-display text-xs font-bold tracking-[0.22em] text-red-200/75 uppercase">
              Blackout Deck
            </span>
          </div>
        </div>
      </div>
    </button>
  );
};

const BlackoutDeckGame = () => {
  const [state, setState] = useState<BlackoutGameState>(() => loadPersistedState());
  const [isFlipping, setIsFlipping] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [dramaticGlow, setDramaticGlow] = useState(false);
  const [playerDraft, setPlayerDraft] = useState('');

  const flipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const glowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auto-persist full state to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }, [state]);

  // Cleanup timers on unmount
  useEffect(
    () => () => {
      if (flipTimerRef.current) clearTimeout(flipTimerRef.current);
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
      if (glowTimerRef.current) clearTimeout(glowTimerRef.current);
    },
    [],
  );

  // Lookup map for all available cards (default + custom)
  const allCardsMap = useMemo(() => {
    const map = new Map<string, BlackoutCard>();
    for (const card of DEFAULT_BLACKOUT_CARDS) {
      map.set(card.id, card);
    }
    for (const card of state.customCards) {
      map.set(card.id, card);
    }
    return map;
  }, [state.customCards]);

  const disabledSet = useMemo(() => new Set(state.disabledCardIds), [state.disabledCardIds]);

  const totalEnabledCards = useMemo(() => {
    let count = 0;
    for (const id of allCardsMap.keys()) {
      if (!disabledSet.has(id)) count++;
    }
    return count;
  }, [allCardsMap, disabledSet]);

  const remainingCount = state.deckIds.length;
  const progressPercent =
    totalEnabledCards > 0 ? Math.min(100, (remainingCount / totalEnabledCards) * 100) : 0;

  // Remaining cards breakdown by type
  const remainingByType = useMemo(() => {
    const counts: Record<BlackoutCardType, number> = {
      instant: 0,
      curse: 0,
      duel: 0,
      chaos: 0,
    };
    for (const id of state.deckIds) {
      const card = allCardsMap.get(id);
      if (card) counts[card.type]++;
    }
    return counts;
  }, [state.deckIds, allCardsMap]);

  const activePlayer =
    state.playersEnabled && state.players.length > 0
      ? state.players[state.currentTurnIndex % state.players.length]
      : null;

  const triggerShakeAndGlow = useCallback(() => {
    if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    if (glowTimerRef.current) clearTimeout(glowTimerRef.current);
    setIsShaking(false);
    setDramaticGlow(false);

    requestAnimationFrame(() => {
      setIsShaking(true);
      setDramaticGlow(true);
      shakeTimerRef.current = setTimeout(() => setIsShaking(false), 520);
      glowTimerRef.current = setTimeout(() => setDramaticGlow(false), 1800);
    });
  }, []);

  const handleDrawCard = useCallback(() => {
    if (isFlipping || state.deckIds.length === 0) return;

    // Pick first resolvable card from top of deck
    let pickedIndex = -1;
    let pickedCard: BlackoutCard | undefined;
    for (let i = 0; i < state.deckIds.length; i++) {
      const candidate = allCardsMap.get(state.deckIds[i]);
      if (candidate) {
        pickedIndex = i;
        pickedCard = candidate;
        break;
      }
    }
    if (!pickedCard || pickedIndex === -1) return;

    const restDeckIds = state.deckIds.slice(pickedIndex + 1);
    const drawId = `${Date.now()}-${state.drawCount + 1}`;
    const drawerName = activePlayer;

    // 1. Advance active curses / soul links countdown by 1 turn
    const { remaining: decrementedEffects } = advanceActiveCurses(state.activeCurses);

    // 2. Apply pending x2 multiplier to this card and compute next turn's multiplier
    const appliedMultiplier: 1 | 2 = state.nextMultiplier;
    const nextMultiplierAfter: 1 | 2 = pickedCard.effect === 'double_next' ? 2 : 1;

    // 3. Add newly triggered curses / soul link / reverse shield
    const nextActiveCurses = [...decrementedEffects];
    if (pickedCard.type === 'curse') {
      const turns = pickedCard.durationTurns ?? 3;
      nextActiveCurses.unshift({
        instanceId: `curse-${drawId}`,
        cardId: pickedCard.id,
        title: pickedCard.title,
        description: pickedCard.description,
        kind: 'curse',
        remainingTurns: turns,
        totalTurns: turns,
        ownerName: drawerName,
      });
    } else if (pickedCard.effect === 'soul_link') {
      const turns = pickedCard.durationTurns ?? 3;
      nextActiveCurses.unshift({
        instanceId: `link-${drawId}`,
        cardId: pickedCard.id,
        title: pickedCard.title,
        description: pickedCard.description,
        kind: 'soul_link',
        remainingTurns: turns,
        totalTurns: turns,
        ownerName: drawerName,
      });
    }

    const nextReverseShields = [...state.reverseShields];
    if (pickedCard.effect === 'reverse_shield') {
      nextReverseShields.unshift({
        instanceId: `shield-${drawId}`,
        ownerName: drawerName,
        createdAt: Date.now(),
      });
    }

    // 4. Compute curse detonation summary if chaos card is curse_detonate
    let detonationSummary: CurrentDrawState['detonationSummary'];
    if (pickedCard.effect === 'curse_detonate') {
      const liveCurses = decrementedEffects.filter((item) => item.kind === 'curse');
      detonationSummary = {
        hitCount: liveCurses.length,
        affectedLabels: liveCurses.map((c) =>
          c.ownerName ? `${c.ownerName} (${c.title})` : c.title,
        ),
      };
    }

    // 5. Audio, Haptics & Animations
    if (state.soundEnabled) {
      playBlackoutCardSound(pickedCard.type);
    }

    if (pickedCard.type === 'curse' || pickedCard.type === 'chaos') {
      triggerBlackoutVibration(pickedCard.type);
      triggerShakeAndGlow();
    } else {
      setDramaticGlow(false);
    }

    if (flipTimerRef.current) clearTimeout(flipTimerRef.current);
    setIsFlipping(true);
    flipTimerRef.current = setTimeout(() => setIsFlipping(false), 680);

    // 6. History snapshot
    const penaltyText = resolveCardPenalty(pickedCard, state.intensity, appliedMultiplier);
    const historyEntry: BlackoutHistoryItem = {
      drawId,
      drawNumber: state.drawCount + 1,
      cardId: pickedCard.id,
      title: pickedCard.title,
      description: pickedCard.description,
      type: pickedCard.type,
      penaltyText,
      multiplier: appliedMultiplier,
      playerName: drawerName,
      timestamp: Date.now(),
    };

    setState((prev) => ({
      ...prev,
      deckIds: restDeckIds,
      currentDraw: {
        drawId,
        card: pickedCard,
        multiplier: appliedMultiplier,
        playerName: drawerName,
        detonationSummary,
      },
      activeCurses: nextActiveCurses,
      reverseShields: nextReverseShields,
      nextMultiplier: nextMultiplierAfter,
      currentTurnIndex:
        prev.playersEnabled && prev.players.length > 0
          ? (prev.currentTurnIndex + 1) % prev.players.length
          : prev.currentTurnIndex,
      drawCount: prev.drawCount + 1,
      history: [historyEntry, ...prev.history].slice(0, MAX_HISTORY),
    }));
  }, [isFlipping, state, allCardsMap, activePlayer, triggerShakeAndGlow]);

  const handleReshuffleDeck = useCallback(() => {
    if (state.soundEnabled) playShuffleSound();
    setIsFlipping(false);
    setDramaticGlow(false);

    setState((prev) => ({
      ...prev,
      deckIds: buildShuffledDeckIds(prev.customCards, prev.disabledCardIds),
      currentDraw: null,
      activeCurses: [],
      reverseShields: [],
      nextMultiplier: 1,
      roundNumber: prev.roundNumber + 1,
    }));
  }, [state.soundEnabled]);

  const handleAddCustomCard = useCallback(
    (cardInput: Omit<BlackoutCard, 'id' | 'isCustom'>) => {
      const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newCard: BlackoutCard = {
        ...cardInput,
        id,
        isCustom: true,
      };

      setState((prev) => {
        const nextDeck = [...prev.deckIds];
        const insertAt = Math.floor(Math.random() * (nextDeck.length + 1));
        nextDeck.splice(insertAt, 0, id);
        return {
          ...prev,
          customCards: [newCard, ...prev.customCards],
          deckIds: nextDeck,
        };
      });
    },
    [],
  );

  const handleToggleCard = useCallback((cardId: string, enabled: boolean) => {
    setState((prev) => {
      if (enabled) {
        const nextDisabled = prev.disabledCardIds.filter((id) => id !== cardId);
        const alreadyInDeck = prev.deckIds.includes(cardId);
        const isCurrent = prev.currentDraw?.card.id === cardId;
        const nextDeck = [...prev.deckIds];
        if (!alreadyInDeck && !isCurrent) {
          const insertAt = Math.floor(Math.random() * (nextDeck.length + 1));
          nextDeck.splice(insertAt, 0, cardId);
        }
        return {
          ...prev,
          disabledCardIds: nextDisabled,
          deckIds: nextDeck,
        };
      }

      return {
        ...prev,
        disabledCardIds: Array.from(new Set([...prev.disabledCardIds, cardId])),
        deckIds: prev.deckIds.filter((id) => id !== cardId),
      };
    });
  }, []);

  const handleDeleteCustomCard = useCallback((cardId: string) => {
    setState((prev) => ({
      ...prev,
      customCards: prev.customCards.filter((c) => c.id !== cardId),
      disabledCardIds: prev.disabledCardIds.filter((id) => id !== cardId),
      deckIds: prev.deckIds.filter((id) => id !== cardId),
    }));
  }, []);

  const handleResetDefaultDeck = useCallback(() => {
    if (state.soundEnabled) playShuffleSound();
    setIsFlipping(false);
    setDramaticGlow(false);

    setState((prev) => ({
      ...prev,
      customCards: [],
      disabledCardIds: [],
      deckIds: buildShuffledDeckIds([], []),
      currentDraw: null,
      activeCurses: [],
      reverseShields: [],
      nextMultiplier: 1,
      history: [],
      roundNumber: 1,
      drawCount: 0,
    }));
  }, [state.soundEnabled]);

  const dismissCurse = (instanceId: string) => {
    setState((prev) => ({
      ...prev,
      activeCurses: prev.activeCurses.filter((c) => c.instanceId !== instanceId),
    }));
  };

  const dismissShield = (instanceId: string) => {
    setState((prev) => ({
      ...prev,
      reverseShields: prev.reverseShields.filter((s) => s.instanceId !== instanceId),
    }));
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

  const removePlayer = (indexToRemove: number) => {
    setState((prev) => {
      const nextPlayers = prev.players.filter((_, i) => i !== indexToRemove);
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

  const activeIntensityConfig =
    INTENSITY_LEVELS.find((lvl) => lvl.id === state.intensity) ?? INTENSITY_LEVELS[1];

  const hasActiveEffects =
    state.nextMultiplier === 2 ||
    state.activeCurses.length > 0 ||
    state.reverseShields.length > 0;

  const stageAmbientGlowClass =
    state.intensity === 'inferno'
      ? 'bg-red-600/24'
      : state.currentDraw
        ? CARD_THEME[state.currentDraw.card.type].ambientGlow
        : 'bg-red-500/15';

  return (
    <div className="min-h-screen flex flex-col">
      <AppHeader />

      <main
        className={`mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-6 sm:px-6 sm:py-9 ${
          isShaking ? 'animate-shot-shake' : ''
        }`}
      >
        {/* Top Heading + Sound Toggle */}
        <div className="relative mb-5 flex flex-col items-center text-center sm:mb-6">
          <div className="flex w-full items-center justify-between sm:justify-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-red-400/35 bg-red-500/15 px-3 py-1 text-[11px] font-medium text-red-300">
              <Flame className="h-3.5 w-3.5" />
              <span>Blackout Deck · รอบที่ {state.roundNumber}</span>
            </span>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
              }
              aria-label={state.soundEnabled ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์'}
              className="gap-1.5 rounded-full border-white/10 bg-white/[0.04] px-3 text-xs hover:bg-white/[0.08] sm:absolute sm:right-0 sm:top-0"
            >
              {state.soundEnabled ? (
                <>
                  <Volume2 className="h-3.5 w-3.5 text-red-300" />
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
            การ์ดสายแข็ง
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            โหมดเมาไม่กลับบ้าน — จั่วการ์ดคำสั่งพิเศษ คำสาป 3 ตา ดวล 1v1 และป่วนทั้งวง
          </p>
        </div>

        {/* Intensity Mode Switcher Bar */}
        <section
          aria-label="เลือกระดับความแรง"
          className={`glass-surface mb-5 rounded-2xl p-2.5 transition-all duration-300 sm:p-3 ${
            state.intensity === 'inferno'
              ? 'border-red-500/45 shadow-[0_12px_40px_-14px_rgba(239,68,68,0.45)]'
              : ''
          }`}
        >
          <div className="grid grid-cols-3 gap-2">
            {INTENSITY_LEVELS.map((level) => {
              const active = state.intensity === level.id;
              const activeStyles: Record<BlackoutIntensity, string> = {
                mild: 'border-emerald-400/50 bg-emerald-500/18 text-emerald-100 shadow-[0_0_20px_-8px_rgba(16,185,129,0.55)]',
                hardcore:
                  'border-amber-400/55 bg-amber-500/20 text-amber-100 shadow-[0_0_20px_-8px_rgba(245,158,11,0.55)]',
                inferno:
                  'border-red-500/70 bg-gradient-to-br from-red-600/35 to-orange-600/25 text-red-50 shadow-[0_0_26px_-6px_rgba(239,68,68,0.65)]',
              };
              const badgeDot: Record<BlackoutIntensity, string> = {
                mild: 'bg-emerald-400',
                hardcore: 'bg-amber-400',
                inferno: 'bg-red-500',
              };

              return (
                <button
                  key={level.id}
                  type="button"
                  onClick={() => setState((prev) => ({ ...prev, intensity: level.id }))}
                  className={`flex flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition-all duration-200 sm:px-3 sm:py-2.5 ${
                    active
                      ? activeStyles[level.id]
                      : 'border-white/[0.06] bg-white/[0.02] text-muted-foreground hover:bg-white/[0.06] hover:text-foreground'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className={`h-2 w-2 rounded-full ${badgeDot[level.id]}`} />
                    <span className="text-xs font-bold sm:text-sm">{level.label}</span>
                    <span className="hidden text-[11px] opacity-70 sm:inline">
                      ({level.englishLabel})
                    </span>
                  </div>
                  <span className="mt-0.5 text-[10px] opacity-80 sm:text-[11px]">
                    {level.summary}
                  </span>
                </button>
              );
            })}
          </div>

          {state.intensity === 'inferno' && (
            <div className="mt-2.5 flex items-center justify-center gap-2 rounded-xl border border-red-500/35 bg-red-950/55 px-3 py-2 text-center text-xs font-medium text-red-200 animate-fade-up">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-400" />
              <span>
                โหมดนรกแตกทำงานอยู่ — บทลงโทษทุกใบอัปเกรดระดับสูงสุด เตรียมตัวเตรียมใจให้พร้อม!
              </span>
            </div>
          )}
        </section>

        {/* Main 2-Column Layout */}
        <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* LEFT / MAIN STAGE */}
          <section className="glass-surface relative flex flex-col rounded-2xl p-4 sm:p-6 lg:col-span-7">
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute top-1/2 left-1/2 -z-10 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-colors duration-500 ${stageAmbientGlowClass}`}
            />

            {/* Compact HUD */}
            <div className="mb-4 grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 text-center">
                <p className="text-[11px] text-muted-foreground">การ์ดคงเหลือ</p>
                <p className="mt-0.5 font-display text-lg font-bold text-foreground tabular-nums sm:text-xl">
                  {remainingCount}
                  <span className="text-xs font-normal text-muted-foreground">
                    /{totalEnabledCards} ใบ
                  </span>
                </p>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-red-500 via-orange-400 to-amber-400 transition-all duration-500"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 text-center">
                <p className="text-[11px] text-muted-foreground">คำสาปทำงานอยู่</p>
                <p className="mt-0.5 flex items-center justify-center gap-1.5 font-display text-lg font-bold text-violet-300 tabular-nums sm:text-xl">
                  <Skull className="h-4 w-4 text-violet-400" />
                  <span>{state.activeCurses.length}</span>
                </p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">
                  {state.activeCurses.length > 0 ? 'กำลังนับถอยหลัง' : 'ยังไม่มีคำสาป'}
                </p>
              </div>

              <div
                className={`rounded-xl border px-3 py-2.5 text-center transition-colors ${
                  state.intensity === 'inferno'
                    ? 'border-red-500/40 bg-red-500/12'
                    : state.intensity === 'hardcore'
                      ? 'border-amber-400/30 bg-amber-500/10'
                      : 'border-emerald-400/30 bg-emerald-500/10'
                }`}
              >
                <p className="text-[11px] text-muted-foreground">ความแรง</p>
                <p
                  className={`mt-0.5 text-base font-bold sm:text-lg ${
                    state.intensity === 'inferno'
                      ? 'text-red-300'
                      : state.intensity === 'hardcore'
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                  }`}
                >
                  {activeIntensityConfig.label}
                </p>
                <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
                  {activeIntensityConfig.summary}
                </p>
              </div>
            </div>

            {/* Active Player Turn Indicator (when enabled) */}
            {activePlayer && (
              <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-2.5 animate-fade-up">
                <div className="flex min-w-0 items-center gap-2">
                  <Users className="h-4 w-4 shrink-0 text-red-300" />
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
                    className="shrink-0 text-xs font-medium text-red-300 transition-colors hover:text-red-200"
                  >
                    ข้ามตา
                  </button>
                )}
              </div>
            )}

            {/* === ACTIVE EFFECTS BAR (x2 Banner + Active Curses + Reverse Shields) === */}
            {hasActiveEffects && (
              <div
                aria-label="สถานะพิเศษที่กำลังทำงานอยู่"
                className="mb-5 space-y-2.5 rounded-2xl border border-white/[0.08] bg-black/25 p-3 animate-fade-up"
              >
                {/* x2 Multiplier Banner */}
                {state.nextMultiplier === 2 && (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-red-400/60 bg-gradient-to-r from-red-600/35 via-orange-500/25 to-red-600/35 px-3.5 py-2.5 shadow-[0_0_24px_-6px_rgba(239,68,68,0.6)]">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-500/30 text-orange-200 ring-1 ring-red-300/50">
                        <Flame className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-red-100 sm:text-sm">
                          🔥 ตาถัดไปคูณ 2 (x2)
                        </p>
                        <p className="text-[11px] text-red-200/85">
                          บทลงโทษของการ์ดใบถัดไปจะเบิ้ลเป็น 2 เท่าทันที!
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-red-500 px-2.5 py-0.5 font-display text-xs font-extrabold text-white">
                      ×2
                    </span>
                  </div>
                )}

                {/* Active Curses & Soul Links List */}
                {state.activeCurses.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between px-0.5">
                      <span className="flex items-center gap-1.5 text-[11px] font-semibold text-violet-300">
                        <Skull className="h-3.5 w-3.5" />
                        <span>คำสาปและพันธะที่ยังมีผลอยู่ ({state.activeCurses.length})</span>
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        นับถอยหลังอัตโนมัติทุกครั้งที่จั่ว
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {state.activeCurses.map((effect) => {
                        const isSoulLink = effect.kind === 'soul_link';
                        const isLastTurn = effect.remainingTurns === 1;
                        return (
                          <div
                            key={effect.instanceId}
                            className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2 text-xs ${
                              isSoulLink
                                ? 'border-red-400/35 bg-red-500/12'
                                : 'border-violet-400/35 bg-violet-500/12'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span
                                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ring-1 ${
                                  isSoulLink
                                    ? 'bg-red-500/20 text-red-300 ring-red-400/40'
                                    : 'bg-violet-500/20 text-violet-300 ring-violet-400/40'
                                }`}
                              >
                                {isSoulLink ? (
                                  <Link2 className="h-3.5 w-3.5" />
                                ) : (
                                  <Skull className="h-3.5 w-3.5" />
                                )}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-foreground">
                                  {effect.title}
                                  {effect.ownerName && (
                                    <span className="ml-1.5 font-medium text-violet-200">
                                      · {effect.ownerName}
                                    </span>
                                  )}
                                </p>
                                {/* Turn progress pips */}
                                <div className="mt-1 flex items-center gap-1">
                                  {Array.from({ length: effect.totalTurns }, (_, idx) => (
                                    <span
                                      key={idx}
                                      className={`h-1.5 w-4 rounded-full transition-colors ${
                                        idx < effect.remainingTurns
                                          ? isSoulLink
                                            ? 'bg-red-400'
                                            : 'bg-violet-400'
                                          : 'bg-white/15'
                                      }`}
                                    />
                                  ))}
                                </div>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5">
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                                  isLastTurn
                                    ? 'border-amber-400/45 bg-amber-500/20 text-amber-200'
                                    : isSoulLink
                                      ? 'border-red-400/40 bg-red-500/20 text-red-100'
                                      : 'border-violet-400/40 bg-violet-500/20 text-violet-100'
                                }`}
                              >
                                เหลือ {effect.remainingTurns} ตา
                              </span>
                              <button
                                type="button"
                                onClick={() => dismissCurse(effect.instanceId)}
                                aria-label={`ยกเลิกคำสาป ${effect.title}`}
                                title="ยกเลิกคำสาปนี้"
                                className="rounded-lg p-1 text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Reverse Shields */}
                {state.reverseShields.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {state.reverseShields.map((shield) => (
                      <div
                        key={shield.instanceId}
                        className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-500/15 py-1 pr-1.5 pl-2.5 text-[11px] font-medium text-cyan-100"
                      >
                        <Shield className="h-3 w-3 text-cyan-300" />
                        <span>
                          โล่สะท้อนกลับ{shield.ownerName ? ` (${shield.ownerName})` : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => dismissShield(shield.instanceId)}
                          aria-label="ใช้โล่สะท้อนกลับแล้ว"
                          className="rounded-full bg-cyan-500/25 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-100 transition-colors hover:bg-cyan-500/45"
                        >
                          ใช้แล้ว
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* === CARD STAGE === */}
            <div className="flex flex-1 flex-col items-center justify-center py-2">
              {totalEnabledCards === 0 ? (
                <div className="flex h-[360px] w-full max-w-[300px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-6 text-center">
                  <Layers className="mb-3 h-10 w-10 text-muted-foreground" />
                  <p className="text-sm font-semibold text-foreground">
                    ปิดการ์ดไว้ครบทุกใบแล้ว
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    เปิดใช้งานการ์ดอย่างน้อย 1 ใบใน “จัดการสำรับ” หรือรีเซ็ตกลับ 30 ใบเริ่มต้น
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleResetDefaultDeck}
                    className="mt-4 gap-1.5 rounded-xl"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>รีเซ็ตสำรับ 30 ใบ</span>
                  </Button>
                </div>
              ) : state.currentDraw ? (
                <BlackoutCardStageVisual
                  draw={state.currentDraw}
                  intensity={state.intensity}
                  isFlipping={isFlipping}
                  isDramaticGlow={dramaticGlow}
                  disabled={remainingCount === 0 || isFlipping}
                  onClick={handleDrawCard}
                />
              ) : (
                <BlackoutDeckStack
                  remaining={remainingCount}
                  total={totalEnabledCards}
                  nextMultiplier={state.nextMultiplier}
                  disabled={remainingCount === 0 || isFlipping}
                  onClick={handleDrawCard}
                />
              )}
            </div>

            {/* Primary Draw / Reshuffle CTA */}
            <div className="mt-5 flex flex-col items-center gap-3">
              <div className="w-full max-w-xs">
                {remainingCount > 0 ? (
                  <Button
                    type="button"
                    size="lg"
                    disabled={isFlipping}
                    onClick={handleDrawCard}
                    className={`h-12 w-full gap-2 rounded-xl text-base font-bold text-white shadow-lg transition-all ${
                      state.nextMultiplier === 2
                        ? 'bg-gradient-to-r from-red-600 via-orange-500 to-red-600 shadow-red-600/35 hover:from-red-500 hover:to-orange-400'
                        : 'bg-gradient-to-r from-red-600 to-orange-500 shadow-red-500/25 hover:from-red-500 hover:to-orange-400'
                    }`}
                  >
                    <Flame className="h-4 w-4" />
                    <span>
                      {isFlipping
                        ? 'กำลังเปิดการ์ด...'
                        : state.nextMultiplier === 2
                          ? 'จั่วการ์ดใบถัดไป (×2!)'
                          : state.currentDraw
                            ? 'จั่วการ์ดใบถัดไป'
                            : 'จั่วการ์ดใบแรก'}
                    </span>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="lg"
                    disabled={totalEnabledCards === 0}
                    onClick={handleReshuffleDeck}
                    className="h-12 w-full gap-2 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 text-base font-bold text-white shadow-lg shadow-red-500/25 hover:from-red-500 hover:to-orange-400"
                  >
                    <Shuffle className="h-4 w-4" />
                    <span>จั่วครบสำรับแล้ว · สับสำรับเริ่มรอบใหม่</span>
                  </Button>
                )}
              </div>

              {/* Secondary Controls Toolbar */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                <BlackoutDeckManagerModal
                  customCards={state.customCards}
                  disabledCardIds={state.disabledCardIds}
                  onAddCard={handleAddCustomCard}
                  onToggleCard={handleToggleCard}
                  onDeleteCustomCard={handleDeleteCustomCard}
                  onResetDefaultDeck={handleResetDefaultDeck}
                />

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={totalEnabledCards === 0}
                  onClick={handleReshuffleDeck}
                  className="gap-2 rounded-xl border-white/10 bg-white/[0.03] hover:bg-white/[0.08]"
                >
                  <Shuffle className="h-4 w-4 text-muted-foreground" />
                  <span>สับสำรับใหม่</span>
                </Button>
              </div>
            </div>

            {/* Remaining Cards Breakdown by Type */}
            <div className="mt-5 border-t border-white/[0.07] pt-4">
              <p className="mb-2 text-center text-[11px] font-medium text-muted-foreground">
                การ์ดที่ยังเหลืออยู่ในกองแยกตามประเภท
              </p>
              <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                {(['instant', 'curse', 'duel', 'chaos'] as BlackoutCardType[]).map((type) => {
                  const meta = CARD_TYPE_META[type];
                  const theme = CARD_THEME[type];
                  const Icon = theme.Icon;
                  return (
                    <div
                      key={type}
                      className={`flex flex-col items-center justify-center rounded-xl border px-1.5 py-2 text-center ${theme.countPill}`}
                    >
                      <div className="flex items-center gap-1">
                        <Icon className="h-3 w-3 shrink-0" />
                        <span className="truncate text-[10px] font-semibold sm:text-[11px]">
                          {meta.shortLabel}
                        </span>
                      </div>
                      <span className="mt-0.5 font-display text-sm font-bold tabular-nums">
                        {remainingByType[type]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* RIGHT COLUMN: Optional Players + History Panel */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            {/* Optional Players Section */}
            <section className="glass-surface rounded-2xl p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-red-300" />
                  <div>
                    <h2 className="text-sm font-semibold text-foreground sm:text-base">
                      รายชื่อผู้เล่น (ไม่บังคับ)
                    </h2>
                    <p className="text-[11px] text-muted-foreground">
                      สลับตาจั่วและติดป้ายชื่อคนโดนคำสาปอัตโนมัติ
                    </p>
                  </div>
                </div>
                <Switch
                  checked={state.playersEnabled}
                  onCheckedChange={(checked) =>
                    setState((prev) => ({ ...prev, playersEnabled: checked }))
                  }
                  aria-label="เปิดระบบรายชื่อผู้เล่น"
                />
              </div>

              {state.playersEnabled ? (
                <div className="mt-4 space-y-3 animate-fade-up">
                  <div className="flex gap-2">
                    <Input
                      value={playerDraft}
                      disabled={state.players.length >= MAX_PLAYERS}
                      onChange={(e) => setPlayerDraft(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && addPlayer()}
                      placeholder="พิมพ์ชื่อเพื่อนแล้วกด Enter"
                      className="h-9 rounded-xl border-white/10 bg-white/[0.04] text-sm focus-visible:ring-red-400"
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
                      ยังไม่มีรายชื่อ (สามารถจั่วการ์ดเล่นได้ทันทีโดยไม่ต้องใส่ชื่อ)
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {state.players.map((name, idx) => {
                        const isCurrent =
                          idx === state.currentTurnIndex % state.players.length;
                        return (
                          <span
                            key={`${name}-${idx}`}
                            className={`inline-flex items-center gap-1.5 rounded-full border py-1 pr-1.5 pl-2.5 text-xs font-medium ${
                              isCurrent
                                ? 'border-red-400/55 bg-red-500/20 text-red-100'
                                : 'border-white/10 bg-white/[0.04] text-foreground'
                            }`}
                          >
                            <span className="max-w-[120px] truncate">{name}</span>
                            <button
                              type="button"
                              onClick={() => removePlayer(idx)}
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
              ) : (
                <div className="mt-3.5 flex items-center gap-2 rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-3.5 py-2.5 text-xs text-muted-foreground">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <span>เล่นได้ทันทีไม่ต้องกรอกชื่อ หรือเปิดสวิตช์เมื่ออยากให้ระบบสลับเทิร์น</span>
                </div>
              )}
            </section>

            {/* Drawn Card History Panel */}
            <section className="glass-surface rounded-2xl p-5 sm:p-6">
              <div className="mb-3.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-red-300" />
                  <h2 className="text-sm font-semibold text-foreground sm:text-base">
                    ประวัติการ์ดที่ออกไปแล้ว
                  </h2>
                  {state.history.length > 0 && (
                    <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[11px] font-semibold text-red-200 tabular-nums">
                      {state.history.length}
                    </span>
                  )}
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
                <div className="flex items-center gap-2.5 rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-5 text-xs text-muted-foreground">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400/80" />
                  <span>ยังไม่มีประวัติการจั่ว กดจั่วการ์ดใบแรกเพื่อเปิดศึกได้เลย!</span>
                </div>
              ) : (
                <ul className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                  {state.history.map((item, idx) => {
                    const theme = CARD_THEME[item.type];
                    const meta = CARD_TYPE_META[item.type];
                    const Icon = theme.Icon;
                    return (
                      <li
                        key={item.drawId}
                        className={`flex items-start gap-3 rounded-xl border px-3 py-2.5 transition-colors ${
                          idx === 0
                            ? 'border-red-400/35 bg-red-500/[0.08]'
                            : 'border-white/[0.07] bg-white/[0.03]'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 ${theme.historyIcon}`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-display text-[11px] font-semibold text-muted-foreground tabular-nums">
                              #{item.drawNumber}
                            </span>
                            <span className="truncate text-xs font-semibold text-foreground sm:text-sm">
                              {item.title}
                            </span>
                            {item.multiplier === 2 && (
                              <span className="rounded-full bg-red-500/25 px-1.5 py-0.5 text-[10px] font-bold text-red-200">
                                ×2
                              </span>
                            )}
                          </div>

                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            <span>{meta.label}</span>
                            {item.playerName && <span> · {item.playerName}</span>}
                            <span> · </span>
                            <span className="font-medium text-foreground/85">
                              {item.penaltyText}
                            </span>
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
};

export default BlackoutDeckGame;
