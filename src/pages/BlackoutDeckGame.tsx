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
  ROUND_DECK_SIZE,
  type ActiveCurseEffect,
  type BlackoutCard,
  type BlackoutCardType,
  type BlackoutDynamicRoll,
  type BlackoutIntensity,
  type ReverseShieldEffect,
} from '@/lib/blackoutDeckData';
import {
  BLACKOUT_CARD_THEME,
  BLACKOUT_CURSE_STRIP_STYLE,
  BLACKOUT_DECK_BACK_GRADIENT,
  BLACKOUT_INTENSITY_STYLE,
} from '@/lib/blackoutTheme';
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
  roundDeckSize: number;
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

function createDefaultState(): BlackoutGameState {
  const initialDeckIds = buildShuffledDeckIds([], []);
  return {
    deckIds: initialDeckIds,
    roundDeckSize: initialDeckIds.length,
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

    // Seamless upgrade: if a returning player had a legacy >30-card deck saved
    // (including mid-round saves like 48 cards remaining from the old 60-card deck),
    // deal a fresh 30-card round sampled from the full enabled pool.
    const isLegacyOversizedDeck = rawDeckIds.length > ROUND_DECK_SIZE + customCards.length;
    const deckIds = isLegacyOversizedDeck
      ? buildShuffledDeckIds(customCards, disabledCardIds)
      : rawDeckIds;

    const enabledPoolCount = Math.max(0, allValidIdSet.size - disabledSet.size);
    const defaultRoundSize = Math.min(ROUND_DECK_SIZE, enabledPoolCount);
    const roundDeckSize = isLegacyOversizedDeck
      ? deckIds.length
      : typeof parsed.roundDeckSize === 'number' &&
          Number.isFinite(parsed.roundDeckSize) &&
          parsed.roundDeckSize >= deckIds.length &&
          parsed.roundDeckSize <= ROUND_DECK_SIZE + customCards.length
        ? Math.floor(parsed.roundDeckSize)
        : Math.max(deckIds.length, defaultRoundSize);

    const intensity: BlackoutIntensity =
      typeof parsed.intensity === 'string' &&
      VALID_INTENSITIES.has(parsed.intensity as BlackoutIntensity)
        ? (parsed.intensity as BlackoutIntensity)
        : 'hardcore';

    const defaultCardsById = new Map(DEFAULT_BLACKOUT_CARDS.map((c) => [c.id, c]));

    const currentDraw: CurrentDrawState | null =
      !isLegacyOversizedDeck &&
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

    const activeCurses: ActiveCurseEffect[] =
      !isLegacyOversizedDeck && Array.isArray(parsed.activeCurses)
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

    const reverseShields: ReverseShieldEffect[] =
      !isLegacyOversizedDeck && Array.isArray(parsed.reverseShields)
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
      roundDeckSize,
      currentDraw,
      activeCurses,
      reverseShields,
      nextMultiplier: !isLegacyOversizedDeck && parsed.nextMultiplier === 2 ? 2 : 1,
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

/** Stacked Face-down Crimson-Lacquer & Brass Collector's Deck Visual */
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
  <div className="relative flex items-center justify-center py-1.5">
    {!disabled && remaining > 2 && (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[344px] w-[268px] translate-x-2.5 translate-y-2.5 rotate-[2.5deg] rounded-2xl border-2 border-ivory-edge/70 bg-lacquer-deep shadow-md sm:h-[400px] sm:w-[308px]"
      />
    )}
    {!disabled && remaining > 1 && (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[344px] w-[268px] -translate-x-1.5 translate-y-1.5 -rotate-[1.8deg] rounded-2xl border-2 border-ivory-muted/85 bg-lacquer-deep shadow-md sm:h-[400px] sm:w-[308px]"
      />
    )}

    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label="แตะกองไพ่เพื่อจั่วการ์ดสายแข็ง"
      className={`group relative h-[344px] w-[268px] overflow-hidden rounded-2xl border-2 bg-gradient-to-br ${BLACKOUT_DECK_BACK_GRADIENT} transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-[400px] sm:w-[308px] ${
        nextMultiplier === 2 ? 'border-lacquer' : 'border-ivory-muted'
      } ${
        disabled
          ? 'cursor-not-allowed opacity-50'
          : 'cursor-pointer hover:-translate-y-1.5 active:translate-y-[2px] animate-float'
      }`}
      style={{
        boxShadow:
          nextMultiplier === 2
            ? '0 4px 0 0 hsl(var(--lacquer-edge)), 0 24px 48px -10px rgba(200, 50, 50, 0.55)'
            : '0 4px 0 0 hsl(var(--ivory-edge)), 0 24px 48px -12px rgba(2, 8, 5, 0.88)',
      }}
    >
      {/* Brass diamond filigree */}
      <div
        className="absolute inset-0 opacity-[0.22]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(45deg, transparent 0 10px, rgba(217, 164, 65, 0.5) 10px 11px), repeating-linear-gradient(-45deg, transparent 0 10px, rgba(200, 50, 50, 0.35) 10px 11px)',
        }}
      />
      <div className="absolute inset-3 rounded-xl border border-primary/50 transition-colors duration-200 group-hover:border-primary/80" />
      <div className="absolute inset-4 rounded-lg border border-primary/20" />

      <div className="relative z-10 flex h-full flex-col items-center justify-center gap-4 px-5 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-primary/60 bg-lacquer-edge/70 text-primary shadow-tabletop transition-transform duration-200 group-hover:scale-105">
          <Flame className="h-8 w-8" strokeWidth={1.8} />
        </div>

        <div>
          <p className="kicker-en text-[10px] text-primary/90">BLACKOUT DECK</p>
          <p className="mt-1 font-display text-xl font-bold leading-snug text-ivory">
            แตะเพื่อจั่วการ์ด
          </p>
          <p className="mt-1 text-xs leading-relaxed text-ivory-muted/85">
            เปิดทีละใบ อ่านดังๆ แล้วทำตามคำสั่งได้เลย
          </p>
        </div>

        <span className="rounded-lg border border-primary/40 bg-felt-deep/85 px-3.5 py-1 font-sans text-xs font-bold text-primary tabular-nums">
          เหลือ {remaining} / {total} ใบ
        </span>
      </div>
    </button>
  </div>
);

/**
 * 3D Flipping Collector Card — dark heavy outer collector frame + high-contrast aged-ivory command sheet
 * Uses in-flow FRONT face (`min-h`) + absolute BACK face so long Thai rules & dynamicRoll NEVER clip!
 */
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
  const theme = BLACKOUT_CARD_THEME[card.type];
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
      className={`relative w-full max-w-[304px] shrink-0 rounded-2xl text-left transition-transform duration-150 outline-none focus-visible:ring-2 focus-visible:ring-primary sm:max-w-[336px] ${
        disabled ? 'cursor-default' : 'cursor-pointer hover:-translate-y-1 active:translate-y-[2px]'
      }`}
    >
      <div
        className="relative w-full"
        style={
          {
            perspective: '1150px',
            WebkitPerspective: '1150px',
          } as React.CSSProperties
        }
      >
        <div
          key={draw.drawId}
          className={`relative w-full rounded-2xl ${isFlipping ? 'animate-blackout-flip' : ''}`}
          style={
            {
              transformStyle: 'preserve-3d',
              WebkitTransformStyle: 'preserve-3d',
            } as React.CSSProperties
          }
        >
        {/* === FRONT FACE (in-flow dynamic height so content NEVER clips!) === */}
        <div
          className={`relative flex min-h-[380px] w-full flex-col justify-between gap-2.5 rounded-2xl border-2 bg-gradient-to-br p-2.5 transition-shadow duration-300 sm:min-h-[424px] sm:gap-3 sm:p-3 ${theme.shellGradient} ${theme.shellBorder}`}
          style={
            {
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'translateZ(1px)',
              boxShadow: isDramaticGlow ? theme.dramaticShadow : theme.cardShadow,
            } as React.CSSProperties
          }
        >
          {/* Subtle brass inner collector rim */}
          <div className="pointer-events-none absolute inset-1.5 rounded-[14px] border border-ivory/10" />

          <div
            className={`relative z-10 flex flex-1 flex-col justify-between gap-2.5 sm:gap-3 ${
              isFlipping ? 'animate-blackout-face-reveal' : ''
            }`}
            style={
              {
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
              } as React.CSSProperties
            }
          >
            {/* 1. Dark Foil Top Header Bar */}
            <div className="flex items-center justify-between gap-2 px-1 pt-0.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold leading-none ${theme.badge}`}
              >
                <TypeIcon className="h-3.5 w-3.5 shrink-0" />
                <span>{meta.label}</span>
                {card.durationTurns && (
                  <span className="opacity-85">· {card.durationTurns} ตา</span>
                )}
              </span>

              {multiplier === 2 ? (
                <span className="inline-flex items-center gap-1 rounded-lg border border-danger-soft/70 bg-lacquer px-2.5 py-0.5 font-sans text-[11px] font-bold leading-normal text-ivory shadow-sm">
                  <Zap className="h-3 w-3" />
                  <span>×2 เท่า!</span>
                </span>
              ) : playerName ? (
                <span className="max-w-[130px] truncate rounded-lg border border-ivory/20 bg-felt-deep/75 px-2.5 py-0.5 text-[11px] font-semibold leading-normal text-ivory">
                  {playerName}
                </span>
              ) : card.isCustom ? (
                <span className="rounded-lg border border-safe/45 bg-safe/20 px-2 py-0.5 text-[10px] font-bold leading-normal text-safe-foreground">
                  สร้างเอง
                </span>
              ) : null}
            </div>

            {/* 2. High-Contrast Aged-Ivory Command Parchment Inset */}
            <div className="ivory-stock flex flex-1 flex-col items-center justify-center rounded-xl border border-ivory-edge px-4 py-4 text-center text-card-black shadow-inner sm:px-5 sm:py-5">
              <div
                className={`flex items-center justify-center rounded-full shadow-sm ${theme.ivoryEmblem} ${
                  dynamicRoll ? 'mb-2 h-9 w-9' : 'mb-2.5 h-11 w-11'
                }`}
              >
                <TypeIcon
                  className={dynamicRoll ? 'h-4 w-4' : 'h-5 w-5'}
                  strokeWidth={2}
                />
              </div>

              {copy.target && (
                <span
                  className={`mb-2 inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-[11px] font-bold leading-normal ${theme.ivoryStamp}`}
                >
                  <Target className="h-3 w-3 shrink-0" />
                  <span>{copy.target}</span>
                </span>
              )}

              <h2
                key={dynamicRoll ? `title-${dynamicRoll.variantKey ?? dynamicRoll.badgeLabel}` : 'static-title'}
                className="font-display text-xl font-bold leading-snug text-card-black sm:text-2xl"
              >
                {copy.title}
              </h2>

              <p className="mt-2 text-xs leading-relaxed text-card-black/80 sm:text-sm">
                {copy.description}
              </p>

              {/* Dynamic Rolled Condition Highlight */}
              {dynamicRoll && dynamicRoll.rule === 'battery_closest' && (
                <div
                  key={dynamicRoll.variantKey ?? dynamicRoll.badgeLabel}
                  className="mt-3 w-full rounded-xl border border-primary/45 bg-felt-deep px-3.5 py-2.5 text-ivory shadow-sm animate-fade-up"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-brass-light">
                      <BatteryCharging className="h-3.5 w-3.5 text-primary" />
                      <span>เป้าหมายรอบนี้</span>
                    </span>
                    <span className="font-serif text-lg font-extrabold text-primary tabular-nums">
                      {dynamicRoll.rolledNumber}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-ivory/15">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        (dynamicRoll.rolledNumber ?? 50) <= 20
                          ? 'bg-lacquer'
                          : (dynamicRoll.rolledNumber ?? 50) <= 50
                            ? 'bg-primary'
                            : 'bg-safe'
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
                  className="mt-3 inline-flex items-center gap-2 rounded-lg border border-primary/45 bg-felt-deep px-3.5 py-1.5 text-xs font-bold leading-normal text-ivory shadow-sm animate-fade-up"
                >
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 rounded-full ring-1 ring-ivory/50"
                    style={
                      dynamicRoll.swatchPattern === 'striped'
                        ? {
                            backgroundImage:
                              'repeating-linear-gradient(45deg, #f8fafc 0 3px, #c83232 3px 6px, #2b7a78 6px 9px)',
                          }
                        : { backgroundColor: dynamicRoll.swatchHex ?? '#d9a441' }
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
                    className={`mt-3 inline-flex max-w-full items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold leading-normal shadow-sm animate-fade-up ${theme.ivoryDynamicPill}`}
                  >
                    <Dices className="h-3.5 w-3.5 shrink-0 opacity-90" />
                    <span className="break-words">สุ่มได้: {dynamicRoll.badgeLabel}</span>
                  </div>
                )}

              {/* Dynamic chaos readout for Curse Detonate */}
              {card.effect === 'curse_detonate' && detonationSummary && (
                <div className="mt-3 w-full rounded-xl border border-lacquer/45 bg-lacquer-deep px-3 py-2 text-center text-xs font-semibold text-ivory">
                  {detonationSummary.hitCount > 0 ? (
                    <p className="text-danger-soft">
                      💥 มีคำสาปค้าง {detonationSummary.hitCount} รายการ — คนติดคำสาปดื่มทันที!
                    </p>
                  ) : (
                    <p className="text-brass-light">
                      💥 ไม่มีคำสาปค้าง — {playerName ? `${playerName} ดื่มเอง!` : 'ผู้จั่วดื่มเอง!'}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* 3. Heavy Dark Collector Penalty Plaque */}
            <div className={`rounded-xl border px-3.5 py-2.5 text-center sm:py-3 ${theme.penaltyBox}`}>
              <p className={`text-[11px] font-bold leading-normal ${theme.penaltyLabel}`}>
                {multiplier === 2 ? '🔥 บทลงโทษรอบนี้ (คูณสอง!)' : 'บทลงโทษรอบนี้'}
              </p>
              <p className="mt-0.5 font-display text-lg font-bold leading-snug text-ivory sm:text-xl">
                {resolvedPenalty}
              </p>
            </div>
          </div>
        </div>

        {/* === BACK FACE (matches FRONT dynamic height automatically during 3D flip) === */}
        <div
          className={`absolute inset-0 overflow-hidden rounded-2xl border-2 border-ivory-muted bg-gradient-to-br ${BLACKOUT_DECK_BACK_GRADIENT}`}
          style={
            {
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg) translateZ(1px)',
              boxShadow: '0 22px 44px -10px rgba(2,8,5,0.8)',
            } as React.CSSProperties
          }
        >
          <div
            className="absolute inset-0 opacity-[0.22]"
            style={{
              backgroundImage:
                'repeating-linear-gradient(45deg, transparent 0 10px, rgba(217, 164, 65, 0.5) 10px 11px), repeating-linear-gradient(-45deg, transparent 0 10px, rgba(200, 50, 50, 0.35) 10px 11px)',
            }}
          />
          <div className="absolute inset-3 rounded-xl border border-primary/50" />
          <div className="relative z-10 flex h-full flex-col items-center justify-center gap-2">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-primary/60 bg-lacquer-edge/70 text-primary">
              <Flame className="h-7 w-7" />
            </div>
            <span className="kicker-en text-xs text-primary/90">Blackout Deck</span>
          </div>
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
  const roundTotalCards = Math.max(remainingCount, state.roundDeckSize);
  const progressPercent =
    roundTotalCards > 0 ? Math.min(100, (remainingCount / roundTotalCards) * 100) : 0;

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

    const { remaining: decrementedEffects } = advanceActiveCurses(state.activeCurses);

    const appliedMultiplier: 1 | 2 = state.nextMultiplier;
    const nextMultiplierAfter: 1 | 2 = pickedCard.effect === 'double_next' ? 2 : 1;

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

    const cleanedCurses = state.activeCurses.filter(
      (c) => c.instanceId !== `curse-${skipped.drawId}` && c.instanceId !== `link-${skipped.drawId}`,
    );
    const cleanedShields = state.reverseShields.filter(
      (s) => s.instanceId !== `shield-${skipped.drawId}`,
    );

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

    setState((prev) => {
      const nextDeckIds = buildShuffledDeckIds(prev.customCards, prev.disabledCardIds);
      return {
        ...prev,
        deckIds: nextDeckIds,
        roundDeckSize: nextDeckIds.length,
        currentDraw: null,
        activeCurses: [],
        reverseShields: [],
        nextMultiplier: 1,
        roundNumber: prev.roundNumber + 1,
      };
    });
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
          roundDeckSize: Math.max(prev.roundDeckSize + 1, nextDeck.length),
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
        let nextRoundDeckSize = prev.roundDeckSize;
        if (!alreadyInDeck && !isCurrent && nextDeck.length < ROUND_DECK_SIZE) {
          const insertAt = Math.floor(Math.random() * (nextDeck.length + 1));
          nextDeck.splice(insertAt, 0, cardId);
          nextRoundDeckSize = Math.max(prev.roundDeckSize + 1, nextDeck.length);
        }
        return {
          ...prev,
          disabledCardIds: nextDisabled,
          deckIds: nextDeck,
          roundDeckSize: nextRoundDeckSize,
        };
      }

      const wasInDeck = prev.deckIds.includes(cardId);
      const nextDeck = prev.deckIds.filter((id) => id !== cardId);
      return {
        ...prev,
        disabledCardIds: Array.from(new Set([...prev.disabledCardIds, cardId])),
        deckIds: nextDeck,
        roundDeckSize: wasInDeck
          ? Math.max(nextDeck.length, prev.roundDeckSize - 1)
          : prev.roundDeckSize,
      };
    });
  }, []);

  const handleDeleteCustomCard = useCallback((cardId: string) => {
    setState((prev) => {
      const wasInDeck = prev.deckIds.includes(cardId);
      const nextDeck = prev.deckIds.filter((id) => id !== cardId);
      return {
        ...prev,
        customCards: prev.customCards.filter((c) => c.id !== cardId),
        disabledCardIds: prev.disabledCardIds.filter((id) => id !== cardId),
        deckIds: nextDeck,
        roundDeckSize: wasInDeck
          ? Math.max(nextDeck.length, prev.roundDeckSize - 1)
          : prev.roundDeckSize,
      };
    });
  }, []);

  const handleResetDefaultDeck = useCallback(() => {
    if (state.soundEnabled) playShuffleSound();
    setIsFlipping(false);
    setDramaticGlow(false);

    setState((prev) => {
      const freshDeck = buildShuffledDeckIds([], []);
      return {
        ...prev,
        customCards: [],
        disabledCardIds: [],
        deckIds: freshDeck,
        roundDeckSize: freshDeck.length,
        currentDraw: null,
        activeCurses: [],
        reverseShields: [],
        nextMultiplier: 1,
        history: [],
        roundNumber: 1,
        drawCount: 0,
      };
    });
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

  const activeIntensityConfig =
    INTENSITY_LEVELS.find((l) => l.id === state.intensity) ?? INTENSITY_LEVELS[1];

  return (
    <div className="app-shell">
      <AppHeader />

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center py-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:py-6 sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] lg:landscape:max-w-5xl lg:landscape:justify-center lg:landscape:py-5">
        <div className="grid w-full flex-1 grid-cols-1 content-start lg:landscape:flex-none lg:landscape:grid-cols-12 lg:landscape:items-center lg:landscape:gap-x-8">
          {/* === BLOCK 1: Header + Intensity + Deck Progress + Turn/Effects === */}
          <div className="flex w-full flex-col items-center lg:landscape:col-span-6 lg:landscape:col-start-1 lg:landscape:row-start-1">
            {/* Compact Above-the-Fold Tabletop Header */}
            <div className="relative mb-3 flex w-full flex-col items-center text-center sm:mb-4 lg:landscape:mb-3">
          <div className="flex w-full items-center justify-between gap-2">
            <div className="table-kicker">
              <span className="kicker-en">DECK 02</span>
              <span className="inline-block h-px w-5 bg-primary/45" aria-hidden="true" />
              <span>รอบที่ {state.roundNumber}</span>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Quick How-to-Play Dialog */}
              <Dialog>
                <DialogTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1.5 px-3 text-xs"
                  >
                    <HelpCircle className="h-3.5 w-3.5 text-primary/85" />
                    <span>วิธีเล่น</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-sm">
                  <DialogHeader className="text-left">
                    <DialogTitle className="flex items-center gap-2 text-base">
                      <Flame className="h-4 w-4 text-lacquer" />
                      <span>วิธีเล่นการ์ดสายแข็ง (3 ขั้นตอน)</span>
                    </DialogTitle>
                    <DialogDescription className="text-xs">
                      แต่ละรอบสุ่มมาเล่น {ROUND_DECK_SIZE} ใบจากคลังทั้งหมด {DEFAULT_BLACKOUT_CARDS.length} ใบ เปิดแล้วจัดตามคำสั่งได้เลย
                    </DialogDescription>
                  </DialogHeader>

                  <ol className="mt-2 space-y-2.5 text-xs leading-relaxed text-ivory/90">
                    <li className="felt-well flex gap-2.5 p-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-primary/20 font-serif font-bold text-primary">
                        1
                      </span>
                      <span>
                        เลือกโหมดด้านบน (<strong>ตึงๆ</strong> เล่นง่าย /{' '}
                        <strong>สายแข็ง</strong> กำลังดี / <strong>นรกแตก</strong> โหดสุด /{' '}
                        <strong>สายช็อต</strong> เล่นเป็นเป๊ก 1/4–1 เป๊กเต็ม (โดน ×2 คูณสองตามกฎ))
                      </span>
                    </li>
                    <li className="felt-well flex gap-2.5 p-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-primary/20 font-serif font-bold text-primary">
                        2
                      </span>
                      <span>
                        แตะที่การ์ดเพื่อเปิดใบใหม่ ดูว่า<strong>ใครโดน</strong> แล้วทำตามคำสั่ง (ถ้าไม่เข้ากับวง กดปุ่ม <strong>ข้ามใบนี้</strong> ได้เลย)
                      </span>
                    </li>
                    <li className="felt-well flex gap-2.5 p-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-primary/20 font-serif font-bold text-primary">
                        3
                      </span>
                      <span>
                        ถ้าได้<strong>คำสาป</strong>หรือ<strong>คูณสอง (×2)</strong> โต๊ะจะขึ้นแถบเตือนและนับถอยหลังให้เอง ไม่ต้องจำ!
                      </span>
                    </li>
                  </ol>

                  <div className="mt-3 grid grid-cols-2 gap-1.5 text-[11px]">
                    {(['instant', 'curse', 'duel', 'chaos'] as BlackoutCardType[]).map((type) => {
                      const meta = CARD_TYPE_META[type];
                      const theme = BLACKOUT_CARD_THEME[type];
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
                className="gap-1.5 px-2.5 text-xs sm:px-3"
              >
                {state.soundEnabled ? (
                  <Volume2 className="h-4 w-4 text-primary" />
                ) : (
                  <VolumeX className="h-4 w-4 text-muted-foreground" />
                )}
                <span className="hidden sm:inline">
                  {state.soundEnabled ? 'เสียงเปิด' : 'ปิดเสียง'}
                </span>
              </Button>
            </div>
          </div>

          <h1 className="mt-1 font-display text-2xl font-bold leading-snug text-ivory sm:mt-2 sm:text-4xl">
            การ์ดสายแข็ง
          </h1>
          <p
            className={`mt-0.5 text-xs text-muted-foreground sm:mt-1 sm:text-sm ${
              state.currentDraw ? 'hidden sm:block' : ''
            }`}
          >
            แตะการ์ดเพื่อจั่วทีละใบ ใครโดนใบไหนจัดตามคำสั่งได้เลย
          </p>

          {/* Compact 1-Row 4-Col Intensity Switcher (keeps card above the fold on 375px!) */}
          <div
            role="group"
            aria-label="เลือกระดับความแรง"
            className="felt-well mt-2.5 grid w-full grid-cols-4 gap-1 p-1 sm:mt-4"
          >
            {INTENSITY_LEVELS.map((level) => {
              const active = state.intensity === level.id;

              return (
                <button
                  key={level.id}
                  type="button"
                  onClick={() => setState((prev) => ({ ...prev, intensity: level.id }))}
                  className={`flex min-h-[40px] flex-col items-center justify-center rounded-lg border px-1 py-1.5 text-center transition-all active:translate-y-[1.5px] sm:min-h-[48px] sm:px-2 ${
                    active
                      ? `${BLACKOUT_INTENSITY_STYLE[level.id]} shadow-felt-press active:shadow-none`
                      : 'border-transparent text-muted-foreground hover:bg-felt-elevated hover:text-ivory'
                  }`}
                >
                  <span className="text-xs font-bold leading-snug sm:text-sm">
                    {level.id === 'shot' ? (
                      <>
                        <span className="hidden sm:inline">🥃 </span>
                        {level.label}
                      </>
                    ) : (
                      level.label
                    )}
                  </span>
                  <span className="hidden text-[10px] leading-snug opacity-80 sm:block">
                    {level.summary}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Single Compact Mode Hint Strip */}
          {state.intensity === 'inferno' ? (
            <div className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-lacquer/65 bg-lacquer-deep px-3 py-1.5 text-[11px] font-semibold text-danger-soft animate-fade-up sm:text-xs">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-danger-soft" />
              <span>โหมดนรกแตกทำงานอยู่ — บทลงโทษระดับสูงสุด!</span>
            </div>
          ) : state.intensity === 'shot' ? (
            <div className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-primary/45 bg-felt-banner px-3 py-1.5 text-[11px] font-semibold text-ivory animate-fade-up sm:text-xs">
              <Wine className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span>โหมดสายช็อต — 1/4 · 1/2 · 3/4 ถึง 1 เป๊กเต็ม (โดน ×2 คูณสองตามกฎ!)</span>
            </div>
          ) : (
            <p className="mt-1.5 text-[11px] text-muted-foreground sm:hidden">
              โหมด{activeIntensityConfig.label}: <span className="font-semibold text-ivory/90">{activeIntensityConfig.summary}</span>
            </p>
          )}

          {/* Compact Brass & Lacquer Deck Progress Bar */}
          <div className="mt-2.5 flex w-full max-w-xs flex-col gap-1 sm:mt-3.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground">
                {remainingCount > 0
                  ? `การ์ดรอบนี้ (สุ่มจาก ${totalEnabledCards} ใบ)`
                  : 'จั่วครบทั้งรอบแล้ว'}
              </span>
              <span className="font-sans font-bold text-primary tabular-nums">
                {remainingCount} / {roundTotalCards} ใบ
              </span>
            </div>
            <div className="felt-well h-1.5 w-full overflow-hidden p-[1px] sm:h-2 sm:p-[2px]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-lacquer via-primary to-brass-light transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Active Turn Indicator (only if players enabled) */}
        {activePlayer && (
          <div className="mb-2.5 flex w-full max-w-sm items-center justify-between gap-3 rounded-xl border border-primary/40 bg-primary/10 px-3.5 py-1.5 animate-fade-up">
            <div className="flex min-w-0 items-center gap-2">
              <Users className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="text-xs text-muted-foreground">ตาของ:</span>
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

        {/* Active Effects Strip */}
        {hasActiveEffects && (
          <div
            aria-label="สถานะพิเศษที่กำลังทำงานอยู่"
            className="mb-3 flex w-full max-w-sm flex-col gap-1.5 animate-fade-up"
          >
            {state.nextMultiplier === 2 && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-lacquer/75 bg-lacquer-deep px-3.5 py-2 shadow-sm">
                <span className="text-xs font-bold text-ivory sm:text-sm">
                  🔥 ตาถัดไปคูณ 2 (x2)
                </span>
                <span className="rounded-md bg-lacquer px-2 py-0.5 font-serif text-[11px] font-extrabold text-ivory">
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
                      ? BLACKOUT_CURSE_STRIP_STYLE.soulLinkRow
                      : BLACKOUT_CURSE_STRIP_STYLE.curseRow
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {isSoulLink ? (
                      <Link2 className={`h-3.5 w-3.5 shrink-0 ${BLACKOUT_CURSE_STRIP_STYLE.soulLinkIcon}`} />
                    ) : (
                      <Skull className={`h-3.5 w-3.5 shrink-0 ${BLACKOUT_CURSE_STRIP_STYLE.curseIcon}`} />
                    )}
                    <span className="truncate py-0.5 font-semibold leading-normal text-ivory">
                      {effect.title}
                      {effect.ownerName ? ` · ${effect.ownerName}` : ''}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={`rounded-md px-2 py-0.5 font-sans text-[11px] font-bold tabular-nums ${
                        effect.remainingTurns === 1
                          ? 'bg-primary/25 text-brass-light'
                          : isSoulLink
                            ? BLACKOUT_CURSE_STRIP_STYLE.soulLinkTurnsBadge
                            : BLACKOUT_CURSE_STRIP_STYLE.curseTurnsBadge
                      }`}
                    >
                      เหลือ {effect.remainingTurns} ตา
                    </span>
                    <button
                      type="button"
                      onClick={() => dismissCurse(effect.instanceId)}
                      aria-label={`ยกเลิกคำสาป ${effect.title}`}
                      className="relative flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors before:absolute before:-inset-1.5 before:content-[''] hover:bg-black/25 hover:text-ivory"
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
                    className="inline-flex items-center gap-1.5 rounded-lg border border-safe/50 bg-felt-elevated py-1 pr-1.5 pl-2.5 text-[11px] font-semibold text-safe-foreground"
                  >
                    <Shield className="h-3 w-3 text-safe" />
                    <span>
                      โล่สะท้อนกลับ{shield.ownerName ? ` (${shield.ownerName})` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => dismissShield(shield.instanceId)}
                      aria-label="ใช้โล่สะท้อนกลับแล้ว"
                      className="relative rounded-md bg-safe/25 px-2 py-1 text-[10px] font-bold text-ivory transition-colors before:absolute before:-inset-1.5 before:content-[''] hover:bg-safe/40"
                    >
                      ใช้แล้ว
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
          </div>

          {/* === BLOCK 2: HERO CARD STAGE (Right column spanning both rows in iPad Landscape) === */}
          <div
            className={`relative flex w-full flex-col items-center justify-center py-1 lg:landscape:col-span-6 lg:landscape:col-start-7 lg:landscape:row-span-2 lg:landscape:row-start-1 ${
              isShaking ? 'animate-shot-shake' : ''
            }`}
          >
          {totalEnabledCards === 0 ? (
            <div className="felt-panel flex h-[340px] w-full max-w-[300px] flex-col items-center justify-center p-6 text-center">
              <Layers className="mb-3 h-10 w-10 text-primary/70" />
              <p className="text-sm font-bold text-ivory">ปิดการ์ดไว้ครบทุกใบแล้ว</p>
              <p className="mt-1 text-xs text-muted-foreground">
                กดรีเซ็ตเพื่อเปิดสำรับเริ่มต้น {DEFAULT_BLACKOUT_CARDS.length} ใบได้เลย
              </p>
              <Button
                type="button"
                size="sm"
                onClick={handleResetDefaultDeck}
                className="mt-4 gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>คืนค่าสำรับเดิม ({DEFAULT_BLACKOUT_CARDS.length} ใบ)</span>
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
              total={roundTotalCards}
              nextMultiplier={state.nextMultiplier}
              disabled={remainingCount === 0 || isFlipping}
              onClick={handleDrawCard}
            />
          )}
        </div>

          {/* === BLOCK 3: PRIMARY ACTIONS + SECONDARY TOOLBAR === */}
          <div className="flex w-full flex-col items-center lg:landscape:col-span-6 lg:landscape:col-start-1 lg:landscape:row-start-2">
            {/* === PRIMARY ACTIONS === */}
            <div className="mt-4 flex w-full max-w-xs flex-col items-center gap-2 sm:mt-5 lg:landscape:mt-3 lg:landscape:max-w-sm">
          {state.currentDraw?.dynamicRoll && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isFlipping}
              onClick={handleRerollDynamicCondition}
              className={`w-full gap-1.5 text-xs font-bold ${
                BLACKOUT_CARD_THEME[state.currentDraw.card.type].rerollBtn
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
                variant="lacquer"
                size="lg"
                disabled={isFlipping}
                onClick={handleDrawCard}
                className="flex-1 gap-2"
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
                  className="shrink-0 gap-1.5 px-3.5 text-xs font-bold"
                >
                  <SkipForward className="h-4 w-4 text-primary" />
                  <span>ข้าม</span>
                </Button>
              )}
            </div>
          ) : (
            <Button
              type="button"
              variant="lacquer"
              size="lg"
              disabled={totalEnabledCards === 0}
              onClick={handleReshuffleDeck}
              className="w-full gap-2"
            >
              <Shuffle className="h-4 w-4" />
              <span>สับสำรับเริ่มรอบใหม่</span>
            </Button>
          )}
        </div>

        {/* === SECONDARY TOOLBAR === */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 sm:mt-6">
          {/* History Drawer with Sticky Header */}
          <Sheet>
            <SheetTrigger asChild>
              <Button type="button" variant="outline" size="sm" className="gap-1.5">
                <History className="h-3.5 w-3.5 text-primary/80" />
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
              <div className="border-b border-primary/20 px-5 pt-5 pb-4 sm:px-6">
                <SheetHeader className="text-left">
                  <div className="flex items-center justify-between gap-2">
                    <SheetTitle>ประวัติการ์ดที่ออกไปแล้ว</SheetTitle>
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
                    เรียงจากใบล่าสุด ({state.history.length} ใบ)
                  </SheetDescription>
                </SheetHeader>
              </div>

              <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6">
                {state.history.length === 0 ? (
                  <div className="mt-14 flex flex-col items-center justify-center text-center">
                    <div className="felt-well mb-3 flex h-12 w-12 items-center justify-center text-primary/70">
                      <Layers className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-semibold text-ivory">ยังไม่มีประวัติการจั่ว</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      เริ่มจั่วการ์ดใบแรกแล้วประวัติจะขึ้นตรงนี้
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-2 pb-4">
                    {state.history.map((item, idx) => {
                      const theme = BLACKOUT_CARD_THEME[item.type];
                      const meta = CARD_TYPE_META[item.type];
                      const Icon = theme.Icon;
                      return (
                        <li
                          key={item.drawId}
                          className={`flex items-start gap-3 rounded-xl border px-3 py-2.5 ${
                            idx === 0
                              ? 'border-primary/45 bg-primary/10'
                              : 'border-primary/15 bg-felt-deep/80'
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${theme.historyIcon}`}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-serif text-[11px] font-bold text-muted-foreground tabular-nums">
                                #{item.drawNumber}
                              </span>
                              <span className="truncate py-0.5 text-sm font-bold leading-normal text-ivory">
                                {item.title}
                              </span>
                              {item.multiplier === 2 && (
                                <span className="rounded-md bg-lacquer px-1.5 py-0.5 font-serif text-[10px] font-bold text-ivory">
                                  ×2
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              <span>{meta.label}</span>
                              {item.playerName && <span> · {item.playerName}</span>}
                              <span> · </span>
                              <span className="font-semibold text-ivory/85">
                                {item.penaltyText}
                              </span>
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </SheetContent>
          </Sheet>

          {/* Optional Players Modal */}
          <Dialog>
            <DialogTrigger asChild>
              <Button type="button" variant="outline" size="sm" className="gap-1.5">
                <Users className="h-3.5 w-3.5 text-primary/80" />
                <span>คนในวง</span>
                {state.playersEnabled && state.players.length > 0 && (
                  <span className="rounded-md bg-primary/20 px-1.5 py-0.5 font-sans text-[10px] font-bold text-primary tabular-nums">
                    {state.players.length}
                  </span>
                )}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-sm">
              <DialogHeader className="text-left">
                <DialogTitle className="flex items-center gap-2 text-base">
                  <Users className="h-4 w-4 text-primary" />
                  <span>รายชื่อคนในวง</span>
                </DialogTitle>
                <DialogDescription className="text-xs">
                  ใส่ชื่อเพื่อนไว้ให้สลับตาจั่วกับติดป้ายคำสาปให้เอง
                </DialogDescription>
              </DialogHeader>

              <div className="mt-2 space-y-4">
                <label className="felt-well flex min-h-[44px] cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5">
                  <span className="text-xs font-semibold text-ivory">
                    สลับชื่อคิวคนจั่ว
                  </span>
                  <Switch
                    checked={state.playersEnabled}
                    onCheckedChange={(checked) =>
                      setState((prev) => ({ ...prev, playersEnabled: checked }))
                    }
                    aria-label="เปิดระบบรายชื่อคนในวง"
                  />
                </label>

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
                  <p className="text-center text-xs text-muted-foreground">
                    ยังไม่ได้ใส่ชื่อเพื่อน (ปิดหน้าต่างแล้วจั่วเล่นได้เลย)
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
                          className={`inline-flex items-center gap-1.5 rounded-lg border py-1 pr-1 pl-2.5 text-xs font-semibold ${
                            isCurrent
                              ? 'border-primary bg-primary/20 text-ivory'
                              : 'border-primary/20 bg-felt-deep text-ivory/90'
                          }`}
                        >
                          <span className="max-w-[120px] truncate py-0.5 leading-normal">{name}</span>
                          <button
                            type="button"
                            onClick={() => removePlayer(idx)}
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
            className="gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5 text-primary/80" />
            <span>สับใหม่</span>
          </Button>
        </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default BlackoutDeckGame;
