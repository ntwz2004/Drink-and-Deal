import { describe, it, expect } from 'vitest';
import {
  advanceActiveCurses,
  buildShuffledDeckIds,
  DEFAULT_BLACKOUT_CARDS,
  DYNAMIC_RULE_REROLL_LABEL,
  isBlackoutDynamicRule,
  resolveCardCopy,
  resolveCardPenalty,
  rollDynamicCardCondition,
  ROUND_DECK_SIZE,
  SHIRT_COLOR_OPTIONS,
  THAI_MONTHS,
  type ActiveCurseEffect,
  type BlackoutCard,
} from '@/lib/blackoutDeckData';

describe('Blackout Deck Data', () => {
  it('contains exactly 60 unique cards with the exact 20/14/14/12 type distribution', () => {
    expect(DEFAULT_BLACKOUT_CARDS).toHaveLength(60);

    const ids = DEFAULT_BLACKOUT_CARDS.map((c) => c.id);
    expect(new Set(ids).size).toBe(60);

    const titles = DEFAULT_BLACKOUT_CARDS.map((c) => c.title);
    expect(new Set(titles).size).toBe(60);

    const instant = DEFAULT_BLACKOUT_CARDS.filter((c) => c.type === 'instant');
    const curse = DEFAULT_BLACKOUT_CARDS.filter((c) => c.type === 'curse');
    const duel = DEFAULT_BLACKOUT_CARDS.filter((c) => c.type === 'duel');
    const chaos = DEFAULT_BLACKOUT_CARDS.filter((c) => c.type === 'chaos');

    expect(instant).toHaveLength(20);
    expect(curse).toHaveLength(14);
    expect(duel).toHaveLength(14);
    expect(chaos).toHaveLength(12);

    for (const c of curse) {
      expect(c.durationTurns).toBe(3);
    }

    const chaosEffects = new Set(chaos.map((c) => c.effect).filter(Boolean));
    expect(chaosEffects).toEqual(
      new Set([
        'double_next',
        'swap_drinks',
        'reverse_shield',
        'kings_cup',
        'curse_detonate',
        'soul_link',
      ]),
    );
  });

  it('scales penalties across mild, hardcore, inferno, and x2 multiplier', () => {
    const shotCard = { basePenalty: '1 ช็อต' };
    expect(resolveCardPenalty(shotCard, 'mild', 1)).toBe('1/2 เป๊ก');
    expect(resolveCardPenalty(shotCard, 'hardcore', 1)).toBe('1 ช็อต');
    expect(resolveCardPenalty(shotCard, 'inferno', 1)).toBe('2 ช็อต');
    expect(resolveCardPenalty(shotCard, 'hardcore', 2)).toContain('×2');

    const halfGlassCard = { basePenalty: 'ครึ่งแก้ว' };
    expect(resolveCardPenalty(halfGlassCard, 'mild', 1)).toBe('1 อึก');
    expect(resolveCardPenalty(halfGlassCard, 'hardcore', 1)).toBe('ครึ่งแก้ว');
    expect(resolveCardPenalty(halfGlassCard, 'inferno', 1)).toBe('1 ช็อต / หมดแก้ว');
    expect(resolveCardPenalty(halfGlassCard, 'hardcore', 2)).toBe('1 แก้วเต็ม! (×2)');

    const twoSipsCard = { basePenalty: '2 อึก' };
    expect(resolveCardPenalty(twoSipsCard, 'mild', 1)).toBe('1 อึก');
    expect(resolveCardPenalty(twoSipsCard, 'hardcore', 1)).toBe('2 อึก');
    expect(resolveCardPenalty(twoSipsCard, 'inferno', 1)).toBe('ครึ่งแก้ว');

    const customTextCard = { basePenalty: 'วิดพื้น 10 ที' };
    expect(resolveCardPenalty(customTextCard, 'hardcore', 1)).toBe('วิดพื้น 10 ที');
    expect(resolveCardPenalty(customTextCard, 'hardcore', 2)).toBe('วิดพื้น 10 ที (×2 เท่า!)');
  });

  it('supports 1/4, 1/2, 3/4, and 1 เป๊กเต็ม base shot penalties and doubles properly on x2', () => {
    expect(resolveCardPenalty({ basePenalty: '1/4 เป๊ก' }, 'shot', 1)).toBe('1/4 เป๊ก');
    expect(resolveCardPenalty({ basePenalty: '1/4 เป๊ก' }, 'shot', 2)).toBe('1/2 เป๊ก (×2)');
    expect(resolveCardPenalty({ basePenalty: '1/2 เป๊ก' }, 'shot', 1)).toBe('1/2 เป๊ก');
    expect(resolveCardPenalty({ basePenalty: '1/2 เป๊ก' }, 'shot', 2)).toBe('1 เป๊กเต็ม! (×2)');
    expect(resolveCardPenalty({ basePenalty: '3/4 เป๊ก' }, 'shot', 1)).toBe('3/4 เป๊ก');
    expect(resolveCardPenalty({ basePenalty: '3/4 เป๊ก' }, 'shot', 2)).toBe('1 เป๊กครึ่ง! (×2)');
    expect(resolveCardPenalty({ basePenalty: '1 เป๊กเต็ม' }, 'shot', 1)).toBe('1 เป๊กเต็ม');
    expect(resolveCardPenalty({ basePenalty: '1 เป๊กเต็ม' }, 'shot', 2)).toBe('2 เป๊กเต็ม! (×2)');
    expect(resolveCardPenalty({ basePenalty: 'หมดแก้ว' }, 'shot', 1)).toBe('1 เป๊กเต็ม');
    expect(resolveCardPenalty({ basePenalty: 'หมดแก้ว' }, 'shot', 2)).toBe('2 เป๊กเต็ม! (×2)');

    // Default deck includes all 4 shot levels (1/4, 1/2, 3/4, 1 เป๊กเต็ม) with max base 1 เป๊กเต็ม
    const shotLevels = new Set(
      DEFAULT_BLACKOUT_CARDS.map((c) => c.shotPenalty).filter(Boolean),
    );
    expect(shotLevels.has('1/4 เป๊ก')).toBe(true);
    expect(shotLevels.has('1/2 เป๊ก')).toBe(true);
    expect(shotLevels.has('3/4 เป๊ก')).toBe(true);
    expect(shotLevels.has('1 เป๊กเต็ม')).toBe(true);

    // Glass-specific card copy adapts naturally for shot circles
    const inst1 = DEFAULT_BLACKOUT_CARDS.find((c) => c.id === 'inst-1')!;
    expect(resolveCardCopy(inst1, 'hardcore').title).toBe('แก้วเต็มสุดรับไป');
    expect(resolveCardCopy(inst1, 'shot').title).toBe('ใครรอดนานสุดโดน');
  });

  it('samples 30 unique cards per round from the full enabled pool respecting custom and disabled cards', () => {
    const custom: BlackoutCard[] = [
      {
        id: 'custom-1',
        title: 'การ์ดพิเศษของวง',
        description: 'ทุกคนชนแก้วแล้วดื่มพร้อมกัน',
        type: 'instant',
        basePenalty: '1 ช็อต',
        isCustom: true,
      },
    ];
    const disabled = ['inst-1', 'curse-1'];

    // Default round deals 30 unique cards sampled from all enabled cards
    const roundDeck = buildShuffledDeckIds(custom, disabled);
    expect(ROUND_DECK_SIZE).toBe(30);
    expect(roundDeck).toHaveLength(30);
    expect(roundDeck).not.toContain('inst-1');
    expect(roundDeck).not.toContain('curse-1');
    expect(new Set(roundDeck).size).toBe(30);

    // Passing limit=0 returns the entire shuffled pool (60 + 1 - 2 = 59) including custom card
    const fullPool = buildShuffledDeckIds(custom, disabled, Math.random, 0);
    expect(fullPool).toHaveLength(60 + 1 - 2);
    expect(fullPool).toContain('custom-1');
    expect(fullPool).not.toContain('inst-1');
    expect(fullPool).not.toContain('curse-1');

    // If fewer than 30 cards are enabled, returns all remaining enabled cards
    const manyDisabled = DEFAULT_BLACKOUT_CARDS.slice(0, 45).map((c) => c.id);
    const smallRound = buildShuffledDeckIds(custom, manyDisabled);
    expect(smallRound).toHaveLength(60 - 45 + 1);
    expect(smallRound).toContain('custom-1');
  });

  it('counts down active curses turn-by-turn and expires them after 3 turns', () => {
    const initial: ActiveCurseEffect[] = [
      {
        instanceId: 'c1',
        cardId: 'curse-1',
        title: 'ห้ามเรียกชื่อเล่น',
        description: 'test',
        kind: 'curse',
        remainingTurns: 3,
        totalTurns: 3,
        ownerName: 'นนท์',
      },
    ];

    const turn1 = advanceActiveCurses(initial);
    expect(turn1.remaining).toHaveLength(1);
    expect(turn1.remaining[0].remainingTurns).toBe(2);
    expect(turn1.expired).toHaveLength(0);

    const turn2 = advanceActiveCurses(turn1.remaining);
    expect(turn2.remaining).toHaveLength(1);
    expect(turn2.remaining[0].remainingTurns).toBe(1);

    const turn3 = advanceActiveCurses(turn2.remaining);
    expect(turn3.remaining).toHaveLength(0);
    expect(turn3.expired).toHaveLength(1);
    expect(turn3.expired[0].instanceId).toBe('c1');
  });

  it('rolls dynamic shirt colors beyond black/white and never repeats on re-roll', () => {
    const shirtCard = DEFAULT_BLACKOUT_CARDS.find((c) => c.id === 'inst-2')!;
    expect(shirtCard.dynamicRule).toBe('shirt_color');
    expect(SHIRT_COLOR_OPTIONS.length).toBeGreaterThanOrEqual(10);

    const first = rollDynamicCardCondition(shirtCard, () => 0)!;
    const second = rollDynamicCardCondition(shirtCard, () => 0, first)!;
    const colorful = rollDynamicCardCondition(shirtCard, () => 0.5)!;

    expect(first.rule).toBe('shirt_color');
    expect(second.variantKey).not.toBe(first.variantKey);
    expect(colorful.badgeLabel).not.toBe('สีดำ');
    expect(colorful.badgeLabel).not.toBe('สีขาว');

    const resolved = resolveCardCopy(shirtCard, 'hardcore', colorful);
    expect(resolved.title).toBe(colorful.title);
    expect(resolved.description).toBe(colorful.description);
  });

  it('rolls a random battery target between 1% and 100% and changes on re-roll', () => {
    const batteryCard = DEFAULT_BLACKOUT_CARDS.find((c) => c.id === 'inst-3')!;
    expect(batteryCard.dynamicRule).toBe('battery_closest');

    const minRoll = rollDynamicCardCondition(batteryCard, () => 0)!;
    const midRoll = rollDynamicCardCondition(batteryCard, () => 0.62)!;
    const maxRoll = rollDynamicCardCondition(batteryCard, () => 0.999)!;
    const rerolled = rollDynamicCardCondition(batteryCard, () => 0, minRoll)!;

    expect(minRoll.rolledNumber).toBe(1);
    expect(midRoll.rolledNumber).toBe(63);
    expect(midRoll.title).toContain('63%');
    expect(midRoll.description).toContain('ใกล้ 63% ที่สุด');
    expect(maxRoll.rolledNumber).toBe(100);
    expect(rerolled.rolledNumber).not.toBe(minRoll.rolledNumber);
    expect(rerolled.rolledNumber).toBeGreaterThanOrEqual(1);
    expect(rerolled.rolledNumber).toBeLessThanOrEqual(100);
  });

  it('rolls varied age/birthday, relationship, and arrival rules instead of fixed targets', () => {
    const ageCard = DEFAULT_BLACKOUT_CARDS.find((c) => c.id === 'inst-8')!;
    const relCard = DEFAULT_BLACKOUT_CARDS.find((c) => c.id === 'inst-5')!;
    const arrivalCard = DEFAULT_BLACKOUT_CARDS.find((c) => c.id === 'inst-6')!;

    const older = rollDynamicCardCondition(ageCard, () => 0.05)!;
    const younger = rollDynamicCardCondition(ageCard, () => 0.25)!;
    const closest = rollDynamicCardCondition(ageCard, () => 0.45)!;
    const day = rollDynamicCardCondition(ageCard, () => 0.65)!;
    const month = rollDynamicCardCondition(ageCard, () => 0.95)!;

    expect(older.badgeLabel).toContain('มากกว่าผู้จั่ว');
    expect(younger.badgeLabel).toContain('น้อยกว่าผู้จั่ว');
    expect(closest.badgeLabel).toContain('ใกล้ผู้จั่ว');
    expect(day.rolledNumber).toBeGreaterThanOrEqual(1);
    expect(day.rolledNumber).toBeLessThanOrEqual(31);
    expect(THAI_MONTHS.some((m) => month.badgeLabel.includes(m))).toBe(true);

    const ageReroll = rollDynamicCardCondition(ageCard, () => 0, older)!;
    expect(ageReroll.variantKey).not.toBe(older.variantKey);

    const relFirst = rollDynamicCardCondition(relCard, () => 0)!;
    const relSecond = rollDynamicCardCondition(relCard, () => 0, relFirst)!;
    expect(relSecond.variantKey).not.toBe(relFirst.variantKey);

    const arrFirst = rollDynamicCardCondition(arrivalCard, () => 0)!;
    const arrSecond = rollDynamicCardCondition(arrivalCard, () => 0, arrFirst)!;
    expect(arrSecond.variantKey).not.toBe(arrFirst.variantKey);
  });

  it('supports clean dynamic rolling and non-repeating re-rolls across all 26 dynamic cards', () => {
    const dynamicCards = DEFAULT_BLACKOUT_CARDS.filter((c) => Boolean(c.dynamicRule));
    expect(dynamicCards).toHaveLength(26);

    for (const card of dynamicCards) {
      expect(isBlackoutDynamicRule(card.dynamicRule)).toBe(true);
      expect(DYNAMIC_RULE_REROLL_LABEL[card.dynamicRule!].length).toBeGreaterThan(0);

      const first = rollDynamicCardCondition(card, () => 0);
      expect(first).toBeDefined();
      expect(first!.title.length).toBeGreaterThan(0);
      expect(first!.target.length).toBeGreaterThan(0);
      expect(first!.description.length).toBeGreaterThan(0);
      expect(first!.badgeLabel.length).toBeGreaterThan(0);

      const second = rollDynamicCardCondition(card, () => 0, first);
      expect(second).toBeDefined();
      expect(second!.variantKey).not.toBe(first!.variantKey);
    }

    // Mystery box lucky pass honors penaltyOverride cleanly
    const mysteryCard = DEFAULT_BLACKOUT_CARDS.find((c) => c.id === 'inst-20')!;
    const luckyPass = rollDynamicCardCondition(mysteryCard, () => 0)!;
    expect(luckyPass.penaltyOverride).toContain('รอดฟรี');
    expect(resolveCardPenalty(mysteryCard, 'inferno', 2, luckyPass)).toContain('รอดฟรี');
  });
});
