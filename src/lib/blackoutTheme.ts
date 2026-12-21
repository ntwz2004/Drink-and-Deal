import { Flame, Skull, Swords, Wine } from 'lucide-react';
import type { BlackoutCardType, BlackoutIntensity } from './blackoutDeckData';

export interface BlackoutCardThemeConfig {
  Icon: typeof Wine;
  /** Collector card outer shell gradient (distinct from white/ivory Poker cards) */
  shellGradient: string;
  shellBorder: string;
  cardShadow: string;
  dramaticShadow: string;
  /** Vertical card-spine accent for deck manager list */
  spine: string;
  /** Category plaque on dark collector frame & list items */
  badge: string;
  /** Active selector button in Deck Manager */
  activeBtn: string;
  /** Target stamp pill on aged-ivory command parchment */
  ivoryStamp: string;
  /** Category emblem circle on aged-ivory command parchment */
  ivoryEmblem: string;
  /** Dynamic condition badge on aged-ivory parchment */
  ivoryDynamicPill: string;
  /** Bottom penalty plaque anchored inside dark collector frame */
  penaltyBox: string;
  penaltyLabel: string;
  /** History drawer icon box */
  historyIcon: string;
  /** Re-roll dynamic condition action button */
  rerollBtn: string;
}

/**
 * Harmonized Velvet Speakeasy collector deck palette:
 * - instant: Burnished Whiskey Brass
 * - curse: Velvet Oxblood Burgundy (replaces pastel pink)
 * - duel: Bottle-Glass Emerald (replaces cyber cyan)
 * - chaos: Crimson Lacquer
 */
export const BLACKOUT_CARD_THEME: Record<BlackoutCardType, BlackoutCardThemeConfig> = {
  instant: {
    Icon: Wine,
    shellGradient: 'from-[#3B260D] via-[#231607] to-[#130B03]',
    shellBorder: 'border-primary/70',
    cardShadow: '0 4px 0 0 #7C5818, 0 24px 44px -12px rgba(2, 8, 5, 0.86)',
    dramaticShadow: '0 4px 0 0 #9A6D1F, 0 26px 50px -10px rgba(217, 164, 65, 0.45)',
    spine: 'bg-primary',
    badge: 'border-primary/50 bg-primary/20 text-brass-light',
    activeBtn: 'border-primary/75 bg-[#35220C] text-brass-light',
    ivoryStamp: 'border-brass-dark/35 bg-primary/15 text-[#5E3E09]',
    ivoryEmblem: 'border border-brass-dark/30 bg-[#EFE3C6] text-[#7A520F]',
    ivoryDynamicPill: 'border-brass-dark/35 bg-felt-deep text-brass-light',
    penaltyBox: 'border-primary/45 bg-felt-deep/85',
    penaltyLabel: 'text-brass-light',
    historyIcon: 'border border-primary/40 bg-[#2E1E0B] text-primary',
    rerollBtn: 'border-primary/55 bg-felt-elevated text-brass-light hover:border-primary hover:bg-felt-hover',
  },
  curse: {
    Icon: Skull,
    shellGradient: 'from-[#4A1429] via-[#2D0B18] to-[#17050C]',
    shellBorder: 'border-[#B85478]/75',
    cardShadow: '0 4px 0 0 #661A38, 0 24px 44px -12px rgba(2, 8, 5, 0.86)',
    dramaticShadow: '0 4px 0 0 #8A244C, 0 26px 50px -10px rgba(184, 84, 120, 0.45)',
    spine: 'bg-[#A83C62]',
    badge: 'border-[#B85478]/55 bg-[#5E1A34]/80 text-[#F7D7E2]',
    activeBtn: 'border-[#B85478]/75 bg-[#461327] text-[#F7D7E2]',
    ivoryStamp: 'border-[#7D2244]/35 bg-[#7D2244]/10 text-[#661836]',
    ivoryEmblem: 'border border-[#7D2244]/30 bg-[#F3E2E8] text-[#731C3E]',
    ivoryDynamicPill: 'border-[#B85478]/45 bg-[#2A0A17] text-[#F7D7E2]',
    penaltyBox: 'border-[#B85478]/45 bg-[#1B0710]/90',
    penaltyLabel: 'text-[#F2BFD1]',
    historyIcon: 'border border-[#B85478]/45 bg-[#3D1022] text-[#F0B8CC]',
    rerollBtn: 'border-[#B85478]/55 bg-[#360E1E] text-[#F7D7E2] hover:border-[#D47A9B] hover:bg-[#4A152A]',
  },
  duel: {
    Icon: Swords,
    shellGradient: 'from-[#103D2F] via-[#0B271E] to-[#061510]',
    shellBorder: 'border-safe/70',
    cardShadow: '0 4px 0 0 #1A5944, 0 24px 44px -12px rgba(2, 8, 5, 0.86)',
    dramaticShadow: '0 4px 0 0 #257A5E, 0 26px 50px -10px rgba(68, 176, 124, 0.42)',
    spine: 'bg-safe',
    badge: 'border-safe/50 bg-safe/20 text-safe-foreground',
    activeBtn: 'border-safe/75 bg-[#113C2E] text-safe-foreground',
    ivoryStamp: 'border-[#185741]/35 bg-[#185741]/10 text-[#124533]',
    ivoryEmblem: 'border border-[#185741]/30 bg-[#DFEFE7] text-[#144E3A]',
    ivoryDynamicPill: 'border-safe/45 bg-felt-deep text-safe-foreground',
    penaltyBox: 'border-safe/45 bg-felt-deep/90',
    penaltyLabel: 'text-safe-foreground',
    historyIcon: 'border border-safe/40 bg-[#103629] text-safe-foreground',
    rerollBtn: 'border-safe/55 bg-felt-elevated text-safe-foreground hover:border-safe hover:bg-felt-hover',
  },
  chaos: {
    Icon: Flame,
    shellGradient: 'from-lacquer-edge via-lacquer-deep to-[#160507]',
    shellBorder: 'border-lacquer',
    cardShadow: '0 4px 0 0 #7E1B1B, 0 24px 44px -12px rgba(2, 8, 5, 0.88)',
    dramaticShadow: '0 4px 0 0 #A52222, 0 26px 52px -10px rgba(200, 50, 50, 0.5)',
    spine: 'bg-lacquer',
    badge: 'border-danger-soft/45 bg-lacquer/45 text-ivory',
    activeBtn: 'border-lacquer bg-lacquer-deep text-ivory',
    ivoryStamp: 'border-card-red/35 bg-card-red/10 text-[#8B1D1D]',
    ivoryEmblem: 'border border-card-red/30 bg-[#F7E1E1] text-card-red',
    ivoryDynamicPill: 'border-lacquer/55 bg-lacquer-deep text-ivory',
    penaltyBox: 'border-lacquer/60 bg-[#1F070A]/90',
    penaltyLabel: 'text-danger-soft',
    historyIcon: 'border border-lacquer/50 bg-lacquer-deep text-danger-soft',
    rerollBtn: 'border-lacquer/65 bg-lacquer-deep text-ivory hover:border-danger-soft hover:bg-lacquer-edge/70',
  },
};

export const BLACKOUT_INTENSITY_STYLE: Record<BlackoutIntensity, string> = {
  mild: 'border-safe/70 bg-felt-elevated text-safe-foreground',
  hardcore: 'border-primary/75 bg-[#35220C] text-brass-light',
  inferno: 'border-lacquer bg-lacquer-deep text-ivory',
  shot: 'border-brass-light/70 bg-felt-banner text-ivory',
};

export const BLACKOUT_DECK_BACK_GRADIENT = 'from-lacquer-edge via-lacquer-deep to-[#160507]';

export const BLACKOUT_CURSE_STRIP_STYLE = {
  curseRow: 'border-[#B85478]/50 bg-[#360E1E]',
  curseIcon: 'text-[#F0B8CC]',
  curseTurnsBadge: 'bg-[#5E1A34] text-[#F7D7E2]',
  soulLinkRow: 'border-lacquer/55 bg-lacquer-deep',
  soulLinkIcon: 'text-danger-soft',
  soulLinkTurnsBadge: 'bg-lacquer/40 text-ivory',
} as const;
