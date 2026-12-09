import { describe, it, expect } from 'vitest';
import {
  advanceActiveCurses,
  buildShuffledDeckIds,
  DEFAULT_BLACKOUT_CARDS,
  resolveCardCopy,
  resolveCardPenalty,
  type ActiveCurseEffect,
  type BlackoutCard,
} from '@/lib/blackoutDeckData';

describe('Blackout Deck Data', () => {
  it('contains exactly 30 unique cards with the exact 10/7/7/6 type distribution', () => {
    expect(DEFAULT_BLACKOUT_CARDS).toHaveLength(30);

    const ids = DEFAULT_BLACKOUT_CARDS.map((c) => c.id);
    expect(new Set(ids).size).toBe(30);

    const titles = DEFAULT_BLACKOUT_CARDS.map((c) => c.title);
    expect(new Set(titles).size).toBe(30);

    const instant = DEFAULT_BLACKOUT_CARDS.filter((c) => c.type === 'instant');
    const curse = DEFAULT_BLACKOUT_CARDS.filter((c) => c.type === 'curse');
    const duel = DEFAULT_BLACKOUT_CARDS.filter((c) => c.type === 'duel');
    const chaos = DEFAULT_BLACKOUT_CARDS.filter((c) => c.type === 'chaos');

    expect(instant).toHaveLength(10);
    expect(curse).toHaveLength(7);
    expect(duel).toHaveLength(7);
    expect(chaos).toHaveLength(6);

    for (const c of curse) {
      expect(c.durationTurns).toBe(3);
    }

    const chaosEffects = new Set(chaos.map((c) => c.effect));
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

  it('builds a shuffled deck respecting custom cards and disabled cards', () => {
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

    const deck = buildShuffledDeckIds(custom, disabled);
    expect(deck).toHaveLength(30 + 1 - 2);
    expect(deck).toContain('custom-1');
    expect(deck).not.toContain('inst-1');
    expect(deck).not.toContain('curse-1');
    expect(new Set(deck).size).toBe(deck.length);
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
});
