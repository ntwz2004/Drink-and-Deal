import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Dices,
  Flame,
  HelpCircle,
  History,
  Layers,
  Link2,
  Plus,
  RotateCcw,
  Shield,
  Shuffle,
  SkipForward,
  Skull,
  Swords,
  Target,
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  advanceActiveCurses,
  buildShuffledDeckIds,
  CARD_TYPE_META,
  DEFAULT_BLACKOUT_CARDS,
  DYNAMIC_RULE_REROLL_LABEL,
  INTENSITY_LEVELS,
  isBlackoutDynamicRule,
  resolveCardCopy,
  resolveCardPenalty,
  rollDynamicCardCondition,
  type ActiveCurseEffect,
  type BlackoutCard,
  type BlackoutCardType,
  type BlackoutDynamicRoll,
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
  dynamicRoll?: BlackoutDynamicRoll;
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
const FLIP_DURATION_MS = 460;
const MAX_PLAYERS = 12;
const MAX_HISTORY = 60;
const VALID_CARD_TYPES = new Set<BlackoutCardType>(['instant', 'curse', 'duel', 'chaos']);
const VALID_INTENSITIES = new Set<BlackoutIntensity>(['mild', 'hardcore', 'inferno', 'shot']);

function isValidDynamicRoll(value: unknown): value is BlackoutDynamicRoll {
  if (!value || typeof value !== 'object') return false;
  const r = value as Partial<BlackoutDynamicRoll>;
  return (
    isBlackoutDynamicRule(r.rule) &&
    typeof r.badgeLabel === 'string' &&
    r.badgeLabel.length > 0 &&
    typeof r.title === 'string' &&
    r.title.length > 0 &&
    typeof r.target === 'string' &&
    r.target.length > 0 &&
    typeof r.description === 'string' &&
    r.description.length > 0
  );
}

const CARD_THEME: Record<
  BlackoutCardType,
  {
    Icon: typeof Wine;
    cardGradient: string;
    cardBorder: string;
    cardShadow: string;
    dramaticShadow: string;
    badge: string;
    targetPill: string;
    emblem: string;
    penaltyBox: string;
    penaltyLabel: string;
    ambientGlow: string;
    historyIcon: string;
    dynamicPill: string;
    dynamicIcon: string;
    rerollBtn: string;
  }
> = {
  instant: {
    Icon: Wine,
    cardGradient: 'from-amber-950/95 via-[#1c130a] to-[#110c08]',
    cardBorder: 'border-amber-400/45',
    cardShadow: '0 22px 50px -14px rgba(245, 158, 11, 0.32)',
    dramaticShadow: '0 0 42px -6px rgba(245, 158, 11, 0.5)',
    badge: 'border-amber-400/40 bg-amber-500/20 text-amber-200',
    targetPill: 'border-amber-400/25 bg-amber-500/10 text-amber-200',
    emblem: 'bg-amber-500/20 text-amber-300 ring-amber-400/40',
    penaltyBox: 'border-amber-400/35 bg-amber-500/15',
    penaltyLabel: 'text-amber-200/80',
    ambientGlow: 'bg-amber-500/15',
    historyIcon: 'bg-amber-500/15 text-amber-300 ring-amber-400/25',
    dynamicPill: 'border-amber-400/40 bg-black/40 text-amber-100',
    dynamicIcon: 'text-amber-300',
    rerollBtn:
      'border-amber-400/35 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20 hover:text-amber-100',
  },
  curse: {
    Icon: Skull,
    cardGradient: 'from-violet-950/95 via-[#171026] to-[#0d0917]',
    cardBorder: 'border-violet-400/55',
    cardShadow: '0 22px 52px -12px rgba(139, 92, 246, 0.42)',
    dramaticShadow: '0 0 50px -4px rgba(167, 139, 250, 0.65)',
    badge: 'border-violet-400/45 bg-violet-500/20 text-violet-200',
    targetPill: 'border-violet-400/30 bg-violet-500/15 text-violet-200',
    emblem: 'bg-violet-500/20 text-violet-300 ring-violet-400/45',
    penaltyBox: 'border-violet-400/35 bg-violet-500/15',
    penaltyLabel: 'text-violet-200/85',
    ambientGlow: 'bg-violet-500/20',
    historyIcon: 'bg-violet-500/15 text-violet-300 ring-violet-400/25',
    dynamicPill: 'border-violet-400/45 bg-black/40 text-violet-100',
    dynamicIcon: 'text-violet-300',
    rerollBtn:
      'border-violet-400/35 bg-violet-500/10 text-violet-200 hover:bg-violet-500/20 hover:text-violet-100',
  },
  duel: {
    Icon: Swords,
    cardGradient: 'from-cyan-950/95 via-[#0c1a26] to-[#081018]',
    cardBorder: 'border-cyan-400/50',
    cardShadow: '0 22px 50px -14px rgba(6, 182, 212, 0.35)',
    dramaticShadow: '0 0 42px -6px rgba(34, 211, 238, 0.5)',
    badge: 'border-cyan-400/40 bg-cyan-500/20 text-cyan-200',
    targetPill: 'border-cyan-400/25 bg-cyan-500/10 text-cyan-200',
    emblem: 'bg-cyan-500/20 text-cyan-300 ring-cyan-400/40',
    penaltyBox: 'border-cyan-400/35 bg-cyan-500/15',
    penaltyLabel: 'text-cyan-200/80',
    ambientGlow: 'bg-cyan-500/15',
    historyIcon: 'bg-cyan-500/15 text-cyan-300 ring-cyan-400/25',
    dynamicPill: 'border-cyan-400/45 bg-black/40 text-cyan-100',
    dynamicIcon: 'text-cyan-300',
    rerollBtn:
      'border-cyan-400/35 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20 hover:text-cyan-100',
  },
  chaos: {
    Icon: Flame,
    cardGradient: 'from-red-950/95 via-[#240b10] to-[#130709]',
    cardBorder: 'border-red-500/60',
    cardShadow: '0 24px 56px -12px rgba(239, 68, 68, 0.48)',
    dramaticShadow: '0 0 56px -4px rgba(239, 68, 68, 0.72)',
    badge: 'border-red-400/50 bg-red-500/25 text-red-100',
    targetPill: 'border-red-400/35 bg-red-500/15 text-red-200',
    emblem: 'bg-red-500/25 text-red-300 ring-red-400/50',
    penaltyBox: 'border-red-400/40 bg-red-500/15',
    penaltyLabel: 'text-red-200/85',
    ambientGlow: 'bg-red-500/22',
    historyIcon: 'bg-red-500/15 text-red-300 ring-red-400/30',
    dynamicPill: 'border-red-400/45 bg-black/40 text-red-100',
    dynamicIcon: 'text-red-300',
    rerollBtn:
      'border-red-400/40 bg-red-500/12 text-red-200 hover:bg-red-500/22 hover:text-red-100',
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

    const rawDeckIds = Array.isArray(parsed.deckIds)
      ? parsed.deckIds.filter(
          (id): id is string =>
            typeof id === 'string' && allValidIdSet.has(id) && !disabledSet.has(id),
        )
      : buildShuffledDeckIds(customCards, disabledCardIds);

    // Seamless upgrade: if a returning player had an untouched legacy 30-card default deck,
    // upgrade them automatically to the full 60-card deck.
    const deckIds =
      !parsed.currentDraw &&
      customCards.length === 0 &&
      disabledCardIds.length === 0 &&
      rawDeckIds.length === 30 &&
      DEFAULT_BLACKOUT_CARDS.length > 30
        ? buildShuffledDeckIds(customCards, disabledCardIds)
        : rawDeckIds;

    const intensity: BlackoutIntensity =
      typeof parsed.intensity === 'string' &&
      VALID_INTENSITIES.has(parsed.intensity as BlackoutIntensity)
        ? (parsed.intensity as BlackoutIntensity)
        : 'hardcore';

    const defaultCardsById = new Map(DEFAULT_BLACKOUT_CARDS.map((c) => [c.id, c]));

    const currentDraw: CurrentDrawState | null =
      parsed.currentDraw &&
      typeof parsed.currentDraw === 'object' &&
      typeof parsed.currentDraw.drawId === 'string' &&
      isValidCardObject(parsed.currentDraw.card)
        ? (() => {
            const latestCard =
              defaultCardsById.get(parsed.currentDraw.card.id) ?? parsed.currentDraw.card;
            const restoredRoll = isValidDynamicRoll(parsed.currentDraw.dynamicRoll)
              ? parsed.currentDraw.dynamicRoll
              : rollDynamicCardCondition(latestCard);
            return {
              drawId: parsed.currentDraw.drawId,
              card: latestCard,
              multiplier: parsed.currentDraw.multiplier === 2 ? 2 : 1,
              playerName:
                typeof parsed.currentDraw.playerName === 'string'
                  ? parsed.currentDraw.playerName
                  : null,
              dynamicRoll: restoredRoll,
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
            };
          })()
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
        className="pointer-events-none absolute h-[360px] w-[272px] translate-x-2.5 translate-y-2.5 rotate-[2.5deg] rounded-2xl border border-red-500/15 bg-[#190a0e]/75 sm:h-[400px] sm:w-[308px]"
      />
    )}
    {!disabled && remaining > 1 && (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[360px] w-[272px] -translate-x-1.5 translate-y-1.5 -rotate-[1.8deg] rounded-2xl border border-red-400/20 bg-[#200c11]/85 sm:h-[400px] sm:w-[308px]"
      />
    )}

    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label="แตะกองไพ่เพื่อจั่วการ์ดสายแข็ง"
      className={`group relative h-[360px] w-[272px] overflow-hidden rounded-2xl border bg-gradient-to-br from-[#2a0c12] via-[#170a0e] to-[#0b0709] transition-all duration-300 outline-none focus-visible:ring-2 focus-visible:ring-red-400 sm:h-[400px] sm:w-[308px] ${
        nextMultiplier === 2
          ? 'border-red-400/70 shadow-[0_20px_50px_-10px_rgba(239,68,68,0.55)]'
          : 'border-red-500/30 shadow-[0_22px_48px_-14px_rgba(0,0,0,0.75)]'
      } ${
        disabled
          ? 'cursor-not-allowed opacity-50'
          : 'cursor-pointer hover:-translate-y-1.5 hover:border-red-400/60 active:scale-[0.98] animate-float'
      }`}
    >
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'repeating-linear-gradient(45deg, transparent 0 10px, rgba(239, 68, 68, 0.45) 10px 11px), repeating-linear-gradient(-45deg, transparent 0 10px, rgba(251, 146, 60, 0.28) 10px 11px)',
        }}
      />
      <div className="absolute inset-3 rounded-xl border border-red-400/25 transition-colors duration-300 group-hover:border-red-400/50" />

      <div className="relative z-10 flex h-full flex-col items-center justify-center gap-4 px-5 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-red-500/25 to-orange-500/20 text-red-300 ring-1 ring-red-400/45 shadow-[0_0_28px_-4px_rgba(239,68,68,0.5)] transition-transform duration-300 group-hover:scale-110">
          <Flame className="h-8 w-8" strokeWidth={1.8} />
        </div>

        <div>
          <p className="text-xl font-bold text-foreground">แตะเพื่อจั่วการ์ด</p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            เปิดทีละใบ อ่านแล้วทำตามคำสั่งได้เลย
          </p>
        </div>

        <span className="rounded-full border border-white/10 bg-black/40 px-3.5 py-1 text-xs font-medium text-foreground/90 tabular-nums backdrop-blur-sm">
          เหลือ {remaining} / {total} ใบ
        </span>
      </div>
    </button>
  </div>
);

/** 3D Flipping Blackout Card Visual — clean, large typography, instant readability */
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
  const { card, multiplier, playerName, dynamicRoll, detonationSummary } = draw;
  const meta = CARD_TYPE_META[card.type];
  const theme = CARD_THEME[card.type];
  const TypeIcon = theme.Icon;
  const copy = resolveCardCopy(card, intensity, dynamicRoll);
  const resolvedPenalty = resolveCardPenalty(card, intensity, multiplier, dynamicRoll);

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={
        disabled
          ? `การ์ด ${copy.title}`
          : `การ์ด ${copy.title} แตะเพื่อจั่วใบถัดไป`
      }
      className={`relative h-[396px] w-[288px] rounded-2xl text-left transition-transform duration-200 outline-none focus-visible:ring-2 focus-visible:ring-red-400 sm:h-[432px] sm:w-[328px] ${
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
          <div className="pointer-events-none absolute inset-2.5 rounded-xl border border-white/[0.08]" />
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
            {/* Top Row: Type Pill + x2 / Custom Badge */}
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${theme.badge}`}
              >
                <TypeIcon className="h-3.5 w-3.5" />
                <span>{meta.label}</span>
                {card.durationTurns && (
                  <span className="opacity-85">· {card.durationTurns} ตา</span>
                )}
              </span>

              {multiplier === 2 ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-red-400/60 bg-gradient-to-r from-red-600/85 to-orange-500/85 px-2.5 py-0.5 text-[11px] font-extrabold text-white shadow-sm">
                  <Zap className="h-3 w-3" />
                  <span>×2 เท่า!</span>
                </span>
              ) : playerName ? (
                <span className="max-w-[125px] truncate rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-medium text-foreground/90">
                  {playerName}
                </span>
              ) : card.isCustom ? (
                <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  สร้างเอง
                </span>
              ) : null}
            </div>

            {/* Center Content: Target + Big Headline + 1-line Rule */}
            <div className="my-auto flex flex-col items-center py-1.5 text-center">
              <div
                className={`flex items-center justify-center rounded-2xl ring-1 ${theme.emblem} ${
                  dynamicRoll ? 'mb-2 h-10 w-10' : 'mb-3 h-12 w-12'
                }`}
              >
                <TypeIcon
                  className={dynamicRoll ? 'h-5 w-5' : 'h-6 w-6'}
                  strokeWidth={1.9}
                />
              </div>

              {copy.target && (
                <span
                  className={`mb-2 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${theme.targetPill}`}
                >
                  <Target className="h-3 w-3 shrink-0" />
                  <span>{copy.target}</span>
                </span>
              )}

              <h2
                key={dynamicRoll ? `title-${dynamicRoll.variantKey ?? dynamicRoll.badgeLabel}` : 'static-title'}
                className="text-xl font-bold leading-snug tracking-tight text-foreground sm:text-2xl"
              >
                {copy.title}
              </h2>

              <p className="mt-2 text-xs leading-relaxed text-foreground/85 sm:text-sm">
                {copy.description}
              </p>

              {/* Dynamic Rolled Condition Highlight */}
              {dynamicRoll && dynamicRoll.rule === 'battery_closest' && (
                <div
                  key={dynamicRoll.variantKey ?? dynamicRoll.badgeLabel}
                  className="mt-3 w-full rounded-xl border border-amber-400/40 bg-black/40 px-3.5 py-2.5 animate-fade-up"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-amber-200/90">
                      <BatteryCharging className="h-3.5 w-3.5 text-amber-300" />
                      <span>เป้าหมายรอบนี้</span>
                    </span>
                    <span className="font-display text-lg font-extrabold text-amber-200 tabular-nums">
                      {dynamicRoll.rolledNumber}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        (dynamicRoll.rolledNumber ?? 50) <= 20
                          ? 'bg-red-500'
                          : (dynamicRoll.rolledNumber ?? 50) <= 50
                            ? 'bg-amber-400'
                            : 'bg-emerald-400'
                      }`}
                      style={{
                        width: `${Math.max(4, Math.min(100, dynamicRoll.rolledNumber ?? 50))}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {dynamicRoll && dynamicRoll.rule === 'shirt_color' && (
                <div
                  key={dynamicRoll.variantKey ?? dynamicRoll.badgeLabel}
                  className="mt-3 inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-black/40 px-3.5 py-1.5 text-xs font-bold text-foreground animate-fade-up"
                >
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 rounded-full ring-1 ring-white/45"
                    style={
                      dynamicRoll.swatchPattern === 'striped'
                        ? {
                            backgroundImage:
                              'repeating-linear-gradient(45deg, #f8fafc 0 3px, #ef4444 3px 6px, #38bdf8 6px 9px)',
                          }
                        : { backgroundColor: dynamicRoll.swatchHex ?? '#f59e0b' }
                    }
                  />
                  <span>สีที่สุ่มได้: {dynamicRoll.badgeLabel}</span>
                </div>
              )}

              {dynamicRoll &&
                dynamicRoll.rule !== 'battery_closest' &&
                dynamicRoll.rule !== 'shirt_color' && (
                  <div
                    key={dynamicRoll.variantKey ?? dynamicRoll.badgeLabel}
                    className={`mt-3 inline-flex max-w-full items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold animate-fade-up ${theme.dynamicPill}`}
                  >
                    <Dices className={`h-3.5 w-3.5 shrink-0 ${theme.dynamicIcon}`} />
                    <span className="truncate">สุ่มได้: {dynamicRoll.badgeLabel}</span>
                  </div>
                )}

              {/* Dynamic chaos readout for Curse Detonate */}
              {card.effect === 'curse_detonate' && detonationSummary && (
                <div className="mt-3 w-full rounded-xl border border-red-400/35 bg-black/35 px-3 py-2 text-center text-xs font-semibold">
                  {detonationSummary.hitCount > 0 ? (
                    <p className="text-red-200">
                      💥 มีคำสาปค้าง {detonationSummary.hitCount} รายการ — คนติดคำสาปดื่มทันที!
                    </p>
                  ) : (
                    <p className="text-amber-200">
                      💥 ไม่มีคำสาปค้าง — {playerName ? `${playerName} ดื่มเอง!` : 'ผู้จั่วดื่มเอง!'}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Penalty Box */}
            <div className={`rounded-xl border px-3.5 py-3 text-center backdrop-blur-sm ${theme.penaltyBox}`}>
              <p className={`text-[11px] font-semibold ${theme.penaltyLabel}`}>
                {multiplier === 2 ? '🔥 บทลงโทษรอบนี้ (คูณสอง!)' : 'บทลงโทษรอบนี้'}
              </p>
              <p className="mt-0.5 text-lg font-extrabold leading-snug text-foreground sm:text-xl">
                {resolvedPenalty}
              </p>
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
      shakeTimerRef.current = setTimeout(() => setIsShaking(false), 480);
      glowTimerRef.current = setTimeout(() => setDramaticGlow(false), 1500);
    });
  }, []);

  const triggerFlipEffects = useCallback(
    (cardType: BlackoutCardType, soundEnabled: boolean) => {
      if (soundEnabled) {
        playBlackoutCardSound(cardType);
      }

      if (cardType === 'curse' || cardType === 'chaos') {
        triggerBlackoutVibration(cardType);
        triggerShakeAndGlow();
      } else {
        setDramaticGlow(false);
      }

      if (flipTimerRef.current) clearTimeout(flipTimerRef.current);
      setIsFlipping(true);
      flipTimerRef.current = setTimeout(() => setIsFlipping(false), FLIP_DURATION_MS);
    },
    [triggerShakeAndGlow],
  );

  const handleDrawCard = useCallback(() => {
    if (isFlipping || state.deckIds.length === 0) return;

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

    // 1. Advance existing curses / soul links countdown by 1 turn
    const { remaining: decrementedEffects } = advanceActiveCurses(state.activeCurses);

    // 2. Apply pending x2 multiplier to this card and compute next turn's multiplier
    const appliedMultiplier: 1 | 2 = state.nextMultiplier;
    const nextMultiplierAfter: 1 | 2 = pickedCard.effect === 'double_next' ? 2 : 1;

    // 3. Roll dynamic condition (if applicable) & add newly triggered curses / soul link / reverse shield
    const dynamicRoll = rollDynamicCardCondition(pickedCard);
    const cardCopy = resolveCardCopy(pickedCard, state.intensity, dynamicRoll);
    const nextActiveCurses = [...decrementedEffects];
    if (pickedCard.type === 'curse') {
      const turns = pickedCard.durationTurns ?? 3;
      nextActiveCurses.unshift({
        instanceId: `curse-${drawId}`,
        cardId: pickedCard.id,
        title: cardCopy.title,
        description: cardCopy.description,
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
        title: cardCopy.title,
        description: cardCopy.description,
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

    triggerFlipEffects(pickedCard.type, state.soundEnabled);

    const penaltyText = resolveCardPenalty(
      pickedCard,
      state.intensity,
      appliedMultiplier,
      dynamicRoll,
    );
    const historyEntry: BlackoutHistoryItem = {
      drawId,
      drawNumber: state.drawCount + 1,
      cardId: pickedCard.id,
      title: cardCopy.title,
      description: cardCopy.description,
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
        dynamicRoll,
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
  }, [isFlipping, state, allCardsMap, activePlayer, triggerFlipEffects]);

  /**
   * Skip the current card cleanly if it doesn't fit the circle (e.g. nobody matches the rule):
   * - Reverts any curse/shield/x2 spawned by the skipped card
   * - Puts the skipped card at the bottom of the deck and flips the next card without extra turn countdown
   */
  const handleSkipCurrentCard = useCallback(() => {
    if (isFlipping || !state.currentDraw || state.deckIds.length === 0) return;

    let pickedIndex = -1;
    let replacementCard: BlackoutCard | undefined;
    for (let i = 0; i < state.deckIds.length; i++) {
      const candidate = allCardsMap.get(state.deckIds[i]);
      if (candidate) {
        pickedIndex = i;
        replacementCard = candidate;
        break;
      }
    }
    if (!replacementCard || pickedIndex === -1) return;

    const skipped = state.currentDraw;
    const drawId = `${Date.now()}-skip-${state.drawCount}`;
    const restDeckIds = [...state.deckIds.slice(pickedIndex + 1), skipped.card.id];

    // Remove effects spawned by the skipped card
    const cleanedCurses = state.activeCurses.filter(
      (c) => c.instanceId !== `curse-${skipped.drawId}` && c.instanceId !== `link-${skipped.drawId}`,
    );
    const cleanedShields = state.reverseShields.filter(
      (s) => s.instanceId !== `shield-${skipped.drawId}`,
    );

    // Carry over x2 multiplier that belonged to this draw
    const appliedMultiplier: 1 | 2 = skipped.multiplier;
    const nextMultiplierAfter: 1 | 2 = replacementCard.effect === 'double_next' ? 2 : 1;

    const replacementDynamicRoll = rollDynamicCardCondition(replacementCard);
    const replacementCopy = resolveCardCopy(
      replacementCard,
      state.intensity,
      replacementDynamicRoll,
    );
    const nextActiveCurses = [...cleanedCurses];
    if (replacementCard.type === 'curse') {
      const turns = replacementCard.durationTurns ?? 3;
      nextActiveCurses.unshift({
        instanceId: `curse-${drawId}`,
        cardId: replacementCard.id,
        title: replacementCopy.title,
        description: replacementCopy.description,
        kind: 'curse',
        remainingTurns: turns,
        totalTurns: turns,
        ownerName: skipped.playerName,
      });
    } else if (replacementCard.effect === 'soul_link') {
      const turns = replacementCard.durationTurns ?? 3;
      nextActiveCurses.unshift({
        instanceId: `link-${drawId}`,
        cardId: replacementCard.id,
        title: replacementCopy.title,
        description: replacementCopy.description,
        kind: 'soul_link',
        remainingTurns: turns,
        totalTurns: turns,
        ownerName: skipped.playerName,
      });
    }

    const nextReverseShields = [...cleanedShields];
    if (replacementCard.effect === 'reverse_shield') {
      nextReverseShields.unshift({
        instanceId: `shield-${drawId}`,
        ownerName: skipped.playerName,
        createdAt: Date.now(),
      });
    }

    let detonationSummary: CurrentDrawState['detonationSummary'];
    if (replacementCard.effect === 'curse_detonate') {
      const liveCurses = cleanedCurses.filter((item) => item.kind === 'curse');
      detonationSummary = {
        hitCount: liveCurses.length,
        affectedLabels: liveCurses.map((c) =>
          c.ownerName ? `${c.ownerName} (${c.title})` : c.title,
        ),
      };
    }

    triggerFlipEffects(replacementCard.type, state.soundEnabled);

    const penaltyText = resolveCardPenalty(
      replacementCard,
      state.intensity,
      appliedMultiplier,
      replacementDynamicRoll,
    );
    const replacementHistoryItem: BlackoutHistoryItem = {
      drawId,
      drawNumber: state.drawCount,
      cardId: replacementCard.id,
      title: replacementCopy.title,
      description: replacementCopy.description,
      type: replacementCard.type,
      penaltyText,
      multiplier: appliedMultiplier,
      playerName: skipped.playerName,
      timestamp: Date.now(),
    };

    setState((prev) => ({
      ...prev,
      deckIds: restDeckIds,
      currentDraw: {
        drawId,
        card: replacementCard,
        multiplier: appliedMultiplier,
        playerName: skipped.playerName,
        dynamicRoll: replacementDynamicRoll,
        detonationSummary,
      },
      activeCurses: nextActiveCurses,
      reverseShields: nextReverseShields,
      nextMultiplier: nextMultiplierAfter,
      history: [
        replacementHistoryItem,
        ...prev.history.filter((item) => item.drawId !== skipped.drawId),
      ].slice(0, MAX_HISTORY),
    }));
  }, [isFlipping, state, allCardsMap, triggerFlipEffects]);

  const handleRerollDynamicCondition = useCallback(() => {
    if (isFlipping || !state.currentDraw) return;

    const currentCard = allCardsMap.get(state.currentDraw.card.id) ?? state.currentDraw.card;
    const nextRoll = rollDynamicCardCondition(
      currentCard,
      Math.random,
      state.currentDraw.dynamicRoll,
    );
    if (!nextRoll) return;

    if (state.soundEnabled) playShuffleSound();

    const targetDrawId = state.currentDraw.drawId;
    const updatedPenaltyText = resolveCardPenalty(
      currentCard,
      state.intensity,
      state.currentDraw.multiplier,
      nextRoll,
    );
    setState((prev) => {
      if (!prev.currentDraw || prev.currentDraw.drawId !== targetDrawId) return prev;
      return {
        ...prev,
        currentDraw: {
          ...prev.currentDraw,
          dynamicRoll: nextRoll,
        },
        activeCurses: prev.activeCurses.map((effect) =>
          effect.instanceId === `curse-${targetDrawId}`
            ? { ...effect, title: nextRoll.title, description: nextRoll.description }
            : effect,
        ),
        history: prev.history.map((item) =>
          item.drawId === targetDrawId
            ? {
                ...item,
                title: nextRoll.title,
                description: nextRoll.description,
                penaltyText: updatedPenaltyText,
              }
            : item,
        ),
      };
    });
  }, [isFlipping, state.currentDraw, state.intensity, state.soundEnabled, allCardsMap]);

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
      playersEnabled: true,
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

  const hasActiveEffects =
    state.nextMultiplier === 2 ||
    state.activeCurses.length > 0 ||
    state.reverseShields.length > 0;

  const stageAmbientGlowClass =
    state.intensity === 'inferno'
      ? 'bg-red-600/24'
      : state.intensity === 'shot'
        ? 'bg-cyan-500/20'
        : state.currentDraw
          ? CARD_THEME[state.currentDraw.card.type].ambientGlow
          : 'bg-red-500/15';

  return (
    <div className="min-h-screen flex flex-col">
      <AppHeader />

      <main
        className={`mx-auto flex w-full max-w-lg flex-1 flex-col items-center px-4 py-6 sm:px-6 sm:py-8 ${
          isShaking ? 'animate-shot-shake' : ''
        }`}
      >
        {/* Compact Header */}
        <div className="relative mb-4 flex w-full flex-col items-center text-center">
          <div className="flex w-full items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-red-400/30 bg-red-500/15 px-2.5 py-1 text-[11px] font-medium text-red-300">
              <Flame className="h-3 w-3" />
              <span>รอบที่ {state.roundNumber}</span>
            </span>

            <div className="flex items-center gap-1.5">
              {/* Quick How-to-Play Dialog */}
              <Dialog>
                <DialogTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1 rounded-full border-white/10 bg-white/[0.04] px-2.5 text-xs text-muted-foreground hover:bg-white/[0.08] hover:text-foreground"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    <span>วิธีเล่น</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-sm rounded-2xl border-white/10 bg-popover/95 backdrop-blur-xl">
                  <DialogHeader className="text-left">
                    <DialogTitle className="flex items-center gap-2 text-base font-bold text-foreground">
                      <Flame className="h-4 w-4 text-red-400" />
                      <span>วิธีเล่นการ์ดสายแข็ง (3 ขั้นตอน)</span>
                    </DialogTitle>
                    <DialogDescription className="text-xs text-muted-foreground">
                      เล่นง่ายมาก แค่เปิดการ์ดแล้วทำตามคำสั่งทีละใบ
                    </DialogDescription>
                  </DialogHeader>

                  <ol className="mt-2 space-y-2.5 text-xs leading-relaxed text-foreground/90">
                    <li className="flex gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] p-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-500/20 font-bold text-red-300">
                        1
                      </span>
                      <span>
                        เลือกโหมดด้านบน (<strong>ตึงๆ</strong> เล่นง่าย /{' '}
                        <strong>สายแข็ง</strong> กำลังดี / <strong>นรกแตก</strong> โหดสุด /{' '}
                        <strong>สายช็อต</strong> เล่นเป็นเป๊ก 1/4–1 เป๊กเต็ม (โดน ×2 คูณสองตามกฎ))
                      </span>
                    </li>
                    <li className="flex gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] p-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-500/20 font-bold text-red-300">
                        2
                      </span>
                      <span>
                        แตะที่การ์ดเพื่อเปิดใบใหม่ ดูว่า<strong>ใครโดน</strong> แล้วทำตามคำสั่ง (ถ้าไม่เข้ากับวง กดปุ่ม <strong>ข้ามใบนี้</strong> ได้เลย)
                      </span>
                    </li>
                    <li className="flex gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] p-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-500/20 font-bold text-red-300">
                        3
                      </span>
                      <span>
                        ถ้าได้<strong>คำสาป</strong>หรือ<strong>คูณสอง (×2)</strong> ระบบจะขึ้นแถบเตือนและนับถอยหลังให้อัตโนมัติ ไม่ต้องจำเอง!
                      </span>
                    </li>
                  </ol>

                  <div className="mt-3 grid grid-cols-2 gap-1.5 text-[11px]">
                    {(['instant', 'curse', 'duel', 'chaos'] as BlackoutCardType[]).map((type) => {
                      const meta = CARD_TYPE_META[type];
                      const theme = CARD_THEME[type];
                      return (
                        <div
                          key={type}
                          className={`rounded-xl border px-2.5 py-2 ${theme.badge}`}
                        >
                          <p className="font-bold">
                            {meta.emoji} {meta.label}
                          </p>
                          <p className="mt-0.5 text-[10px] opacity-85">{meta.tagline}</p>
                        </div>
                      );
                    })}
                  </div>
                </DialogContent>
              </Dialog>

              {/* Sound Toggle */}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
                }
                aria-label={state.soundEnabled ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์'}
                className="h-8 gap-1 rounded-full border-white/10 bg-white/[0.04] px-2.5 text-xs hover:bg-white/[0.08]"
              >
                {state.soundEnabled ? (
                  <Volume2 className="h-3.5 w-3.5 text-red-300" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-muted-foreground" />
                )}
                <span className="hidden sm:inline">
                  {state.soundEnabled ? 'เสียงเปิด' : 'ปิดเสียง'}
                </span>
              </Button>
            </div>
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            การ์ดสายแข็ง
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            แตะการ์ดเพื่อจั่วทีละใบ อ่านแล้วทำตามคำสั่งได้เลย
          </p>

          {/* Compact Mode / Intensity Switcher (including dedicated Shot Mode) */}
          <div
            role="group"
            aria-label="เลือกระดับความแรง"
            className="mt-4 grid w-full grid-cols-2 gap-1 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-1 sm:grid-cols-4"
          >
            {INTENSITY_LEVELS.map((level) => {
              const active = state.intensity === level.id;
              const activeStyles: Record<BlackoutIntensity, string> = {
                mild: 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100',
                hardcore: 'border-amber-400/55 bg-amber-500/20 text-amber-100',
                inferno: 'border-red-500/70 bg-red-600/35 text-red-50',
                shot: 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100',
              };

              return (
                <button
                  key={level.id}
                  type="button"
                  onClick={() => setState((prev) => ({ ...prev, intensity: level.id }))}
                  className={`flex flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-center transition-all ${
                    active
                      ? activeStyles[level.id]
                      : 'border-transparent text-muted-foreground hover:bg-white/[0.05] hover:text-foreground'
                  }`}
                >
                  <span className="text-xs font-bold sm:text-sm">
                    {level.id === 'shot' ? `🥃 ${level.label}` : level.label}
                  </span>
                  <span className="text-[10px] opacity-80">{level.summary}</span>
                </button>
              );
            })}
          </div>

          {state.intensity === 'inferno' && (
            <div className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-red-500/40 bg-red-950/60 px-3 py-1.5 text-xs font-medium text-red-200 animate-fade-up">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-400" />
              <span>โหมดนรกแตกทำงานอยู่ — บทลงโทษระดับสูงสุด!</span>
            </div>
          )}

          {state.intensity === 'shot' && (
            <div className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-950/55 px-3 py-1.5 text-xs font-medium text-cyan-100 animate-fade-up">
              <Wine className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
              <span>โหมดสายช็อต — 1/4 · 1/2 · 3/4 ถึง 1 เป๊กเต็ม (โดน ×2 คูณสองตามกฎ!)</span>
            </div>
          )}

          {/* Slim Deck Progress Bar */}
          <div className="mt-3.5 flex w-full max-w-xs flex-col gap-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground">
                {remainingCount > 0 ? 'การ์ดคงเหลือ' : 'จั่วครบทั้งสำรับแล้ว'}
              </span>
              <span className="font-semibold text-foreground tabular-nums">
                {remainingCount} / {totalEnabledCards} ใบ
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-red-500 via-orange-400 to-amber-400 transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Slim Active Turn Indicator (only if players enabled) */}
        {activePlayer && (
          <div className="mb-3 flex w-full max-w-sm items-center justify-between gap-3 rounded-xl border border-red-400/30 bg-red-500/10 px-3.5 py-2 animate-fade-up">
            <div className="flex min-w-0 items-center gap-2">
              <Users className="h-3.5 w-3.5 shrink-0 text-red-300" />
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
                className="shrink-0 text-xs font-medium text-red-300 hover:text-red-200"
              >
                ข้ามตา
              </button>
            )}
          </div>
        )}

        {/* Compact Active Effects Strip (only visible when x2 / curses / shields exist) */}
        {hasActiveEffects && (
          <div
            aria-label="สถานะพิเศษที่กำลังทำงานอยู่"
            className="mb-4 flex w-full max-w-sm flex-col gap-2 animate-fade-up"
          >
            {state.nextMultiplier === 2 && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-red-400/60 bg-gradient-to-r from-red-600/35 via-orange-500/25 to-red-600/35 px-3.5 py-2 shadow-[0_0_24px_-6px_rgba(239,68,68,0.6)]">
                <span className="text-xs font-extrabold text-red-100 sm:text-sm">
                  🔥 ตาถัดไปคูณ 2 (x2)
                </span>
                <span className="rounded-full bg-red-500 px-2 py-0.5 font-display text-[11px] font-extrabold text-white">
                  ×2
                </span>
              </div>
            )}

            {state.activeCurses.map((effect) => {
              const isSoulLink = effect.kind === 'soul_link';
              return (
                <div
                  key={effect.instanceId}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-xs ${
                    isSoulLink
                      ? 'border-red-400/35 bg-red-500/12'
                      : 'border-violet-400/35 bg-violet-500/12'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {isSoulLink ? (
                      <Link2 className="h-3.5 w-3.5 shrink-0 text-red-300" />
                    ) : (
                      <Skull className="h-3.5 w-3.5 shrink-0 text-violet-300" />
                    )}
                    <span className="truncate font-semibold text-foreground">
                      {effect.title}
                      {effect.ownerName ? ` · ${effect.ownerName}` : ''}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                        effect.remainingTurns === 1
                          ? 'bg-amber-500/25 text-amber-200'
                          : isSoulLink
                            ? 'bg-red-500/25 text-red-100'
                            : 'bg-violet-500/25 text-violet-100'
                      }`}
                    >
                      เหลือ {effect.remainingTurns} ตา
                    </span>
                    <button
                      type="button"
                      onClick={() => dismissCurse(effect.instanceId)}
                      aria-label={`ยกเลิกคำสาป ${effect.title}`}
                      className="rounded-md p-0.5 text-muted-foreground hover:bg-white/10 hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}

            {state.reverseShields.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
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
                      className="rounded-full bg-cyan-500/25 px-1.5 py-0.5 text-[10px] font-semibold hover:bg-cyan-500/45"
                    >
                      ใช้แล้ว
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* === HERO CARD STAGE === */}
        <div className="relative flex w-full flex-1 flex-col items-center justify-center py-1">
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-1/2 left-1/2 -z-10 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-colors duration-500 ${stageAmbientGlowClass}`}
          />

          {totalEnabledCards === 0 ? (
            <div className="glass-surface flex h-[340px] w-full max-w-[300px] flex-col items-center justify-center rounded-2xl p-6 text-center">
              <Layers className="mb-3 h-10 w-10 text-muted-foreground" />
              <p className="text-sm font-semibold text-foreground">ปิดการ์ดไว้ครบทุกใบแล้ว</p>
              <p className="mt-1 text-xs text-muted-foreground">
                กดรีเซ็ตเพื่อเปิดสำรับเริ่มต้น {DEFAULT_BLACKOUT_CARDS.length} ใบได้เลย
              </p>
              <Button
                type="button"
                size="sm"
                onClick={handleResetDefaultDeck}
                className="mt-4 gap-1.5 rounded-xl"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>รีเซ็ตสำรับ {DEFAULT_BLACKOUT_CARDS.length} ใบ</span>
              </Button>
            </div>
          ) : state.currentDraw ? (
            <BlackoutCardStageVisual
              draw={{
                ...state.currentDraw,
                card: allCardsMap.get(state.currentDraw.card.id) ?? state.currentDraw.card,
              }}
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

        {/* === PRIMARY ACTIONS === */}
        <div className="mt-5 flex w-full max-w-xs flex-col items-center gap-2">
          {state.currentDraw?.dynamicRoll && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isFlipping}
              onClick={handleRerollDynamicCondition}
              className={`h-9 w-full gap-1.5 rounded-xl text-xs font-semibold ${
                CARD_THEME[state.currentDraw.card.type].rerollBtn
              }`}
            >
              <Dices className="h-3.5 w-3.5" />
              <span>{DYNAMIC_RULE_REROLL_LABEL[state.currentDraw.dynamicRoll.rule]}</span>
            </Button>
          )}

          {remainingCount > 0 ? (
            <div className="flex w-full items-center gap-2">
              <Button
                type="button"
                size="lg"
                disabled={isFlipping}
                onClick={handleDrawCard}
                className={`h-12 flex-1 gap-2 rounded-xl text-base font-bold text-white shadow-lg transition-all ${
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

              {state.currentDraw && (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={isFlipping}
                  onClick={handleSkipCurrentCard}
                  aria-label="ข้ามใบนี้แล้วเปิดใบใหม่"
                  title="ข้ามใบนี้ (เปิดใบอื่นแทน)"
                  className="h-12 shrink-0 gap-1.5 rounded-xl border-white/10 bg-white/[0.04] px-3.5 text-xs font-semibold hover:bg-white/[0.09]"
                >
                  <SkipForward className="h-4 w-4" />
                  <span>ข้าม</span>
                </Button>
              )}
            </div>
          ) : (
            <Button
              type="button"
              size="lg"
              disabled={totalEnabledCards === 0}
              onClick={handleReshuffleDeck}
              className="h-12 w-full gap-2 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 text-base font-bold text-white shadow-lg shadow-red-500/25 hover:from-red-500 hover:to-orange-400"
            >
              <Shuffle className="h-4 w-4" />
              <span>สับสำรับเริ่มรอบใหม่</span>
            </Button>
          )}
        </div>

        {/* === SECONDARY TOOLBAR (Clean drawers/modals just like ไพ่ปาร์ตี้) === */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {/* History Drawer */}
          <Sheet>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5 rounded-xl border-white/10 bg-white/[0.03] hover:bg-white/[0.08]"
              >
                <History className="h-4 w-4 text-muted-foreground" />
                <span>ประวัติ</span>
                {state.history.length > 0 && (
                  <span className="rounded-full bg-red-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-red-200 tabular-nums">
                    {state.history.length}
                  </span>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="w-[88vw] overflow-y-auto border-white/10 bg-background/95 backdrop-blur-xl sm:max-w-md"
            >
              <SheetHeader className="text-left">
                <div className="flex items-center justify-between pr-6">
                  <SheetTitle className="text-lg font-semibold text-foreground">
                    ประวัติการ์ดที่ออกไปแล้ว
                  </SheetTitle>
                  {state.history.length > 0 && (
                    <button
                      type="button"
                      onClick={clearHistory}
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>ล้าง</span>
                    </button>
                  )}
                </div>
                <SheetDescription className="text-xs text-muted-foreground">
                  เรียงจากใบล่าสุด ({state.history.length} ใบ)
                </SheetDescription>
              </SheetHeader>

              {state.history.length === 0 ? (
                <div className="mt-16 flex flex-col items-center justify-center text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.04] text-muted-foreground ring-1 ring-white/10">
                    <Layers className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-medium text-foreground">ยังไม่มีประวัติการจั่ว</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    เริ่มจั่วการ์ดใบแรกเพื่อบันทึกประวัติในรอบนี้
                  </p>
                </div>
              ) : (
                <ul className="mt-5 space-y-2 pb-6">
                  {state.history.map((item, idx) => {
                    const theme = CARD_THEME[item.type];
                    const meta = CARD_TYPE_META[item.type];
                    const Icon = theme.Icon;
                    return (
                      <li
                        key={item.drawId}
                        className={`flex items-start gap-3 rounded-xl border px-3 py-2.5 ${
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
                            <span className="truncate text-sm font-semibold text-foreground">
                              {item.title}
                            </span>
                            {item.multiplier === 2 && (
                              <span className="rounded-full bg-red-500/25 px-1.5 py-0.5 text-[10px] font-bold text-red-200">
                                ×2
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-muted-foreground">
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
            </SheetContent>
          </Sheet>

          {/* Optional Players Modal */}
          <Dialog>
            <DialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5 rounded-xl border-white/10 bg-white/[0.03] hover:bg-white/[0.08]"
              >
                <Users className="h-4 w-4 text-muted-foreground" />
                <span>ผู้เล่น</span>
                {state.playersEnabled && state.players.length > 0 && (
                  <span className="rounded-full bg-red-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-red-200 tabular-nums">
                    {state.players.length}
                  </span>
                )}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-sm rounded-2xl border-white/10 bg-popover/95 backdrop-blur-xl">
              <DialogHeader className="text-left">
                <DialogTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
                  <Users className="h-4 w-4 text-red-300" />
                  <span>รายชื่อผู้เล่น (ไม่บังคับ)</span>
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  ใส่ชื่อเพื่อนเพื่อให้ระบบสลับตาจั่วและขึ้นชื่อคนติดคำสาปให้อัตโนมัติ
                </DialogDescription>
              </DialogHeader>

              <div className="mt-2 space-y-4">
                <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5">
                  <span className="text-xs font-medium text-foreground">
                    เปิดแสดงชื่อผู้เล่นสลับตา
                  </span>
                  <Switch
                    checked={state.playersEnabled}
                    onCheckedChange={(checked) =>
                      setState((prev) => ({ ...prev, playersEnabled: checked }))
                    }
                    aria-label="เปิดระบบรายชื่อผู้เล่น"
                  />
                </div>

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
                  <p className="text-center text-xs text-muted-foreground">
                    ยังไม่มีรายชื่อ (สามารถปิดหน้าต่างแล้วจั่วเล่นได้ทันที)
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {state.players.map((name, idx) => {
                      const isCurrent =
                        state.playersEnabled &&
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
            </DialogContent>
          </Dialog>

          {/* Deck Manager Modal */}
          <BlackoutDeckManagerModal
            customCards={state.customCards}
            disabledCardIds={state.disabledCardIds}
            onAddCard={handleAddCustomCard}
            onToggleCard={handleToggleCard}
            onDeleteCustomCard={handleDeleteCustomCard}
            onResetDefaultDeck={handleResetDefaultDeck}
          />

          {/* Reshuffle Button */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={totalEnabledCards === 0}
            onClick={handleReshuffleDeck}
            className="gap-1.5 rounded-xl border-white/10 bg-white/[0.03] hover:bg-white/[0.08]"
          >
            <RotateCcw className="h-4 w-4 text-muted-foreground" />
            <span>สับใหม่</span>
          </Button>
        </div>
      </main>
    </div>
  );
};

export default BlackoutDeckGame;
