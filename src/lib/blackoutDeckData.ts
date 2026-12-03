export type BlackoutCardType = 'instant' | 'curse' | 'duel' | 'chaos';

export type BlackoutIntensity = 'mild' | 'hardcore' | 'inferno';

export type BlackoutChaosEffect =
  | 'double_next'
  | 'swap_drinks'
  | 'reverse_shield'
  | 'kings_cup'
  | 'curse_detonate'
  | 'soul_link';

export interface BlackoutCard {
  id: string;
  title: string;
  description: string;
  type: BlackoutCardType;
  basePenalty: string;
  durationTurns?: number;
  effect?: BlackoutChaosEffect;
  isCustom?: boolean;
}

export interface ActiveCurseEffect {
  instanceId: string;
  cardId: string;
  title: string;
  description: string;
  kind: 'curse' | 'soul_link';
  remainingTurns: number;
  totalTurns: number;
  ownerName: string | null;
}

export interface ReverseShieldEffect {
  instanceId: string;
  ownerName: string | null;
  createdAt: number;
}

export interface BlackoutCardTypeMeta {
  type: BlackoutCardType;
  label: string;
  shortLabel: string;
  emoji: string;
  tagline: string;
}

export const CARD_TYPE_META: Record<BlackoutCardType, BlackoutCardTypeMeta> = {
  instant: {
    type: 'instant',
    label: 'ชงเข้ม',
    shortLabel: 'ชงเข้ม',
    emoji: '🥃',
    tagline: 'สั่งดื่มทันทีตามเงื่อนไข',
  },
  curse: {
    type: 'curse',
    label: 'คำสาป',
    shortLabel: 'คำสาป',
    emoji: '💀',
    tagline: 'ติดตัว 3 ตา พลาดโดนทันที',
  },
  duel: {
    type: 'duel',
    label: 'ดวล 1v1',
    shortLabel: 'ดวล 1v1',
    emoji: '⚔️',
    tagline: 'ท้าเพื่อนวัดกัน ใครแพ้ดื่ม',
  },
  chaos: {
    type: 'chaos',
    label: 'ป่วนวง',
    shortLabel: 'ป่วนวง',
    emoji: '😈',
    tagline: 'พลิกเกมป่วนทั้งโต๊ะ',
  },
};

export interface IntensityConfig {
  id: BlackoutIntensity;
  label: string;
  englishLabel: string;
  summary: string;
  hint: string;
}

export const INTENSITY_LEVELS: IntensityConfig[] = [
  {
    id: 'mild',
    label: 'ตึงๆ',
    englishLabel: 'Mild',
    summary: '1 อึก / ครึ่งช็อต',
    hint: 'เน้นสนุกยาวๆ ดื่มกำลังดีไม่รีบน็อก',
  },
  {
    id: 'hardcore',
    label: 'สายแข็ง',
    englishLabel: 'Hardcore',
    summary: 'ครึ่งแก้ว / 1 ช็อต',
    hint: 'ระดับมาตรฐานของวง ชงเข้มกำลังเดือด',
  },
  {
    id: 'inferno',
    label: 'นรกแตก',
    englishLabel: 'Inferno',
    summary: '1–2 ช็อต / หมดแก้ว',
    hint: 'โหมดเมาไม่กลับบ้าน อัปเกรดบทลงโทษหนักสุด!',
  },
];

export const PENALTY_PRESETS = ['2 อึก', 'ครึ่งแก้ว', '1 ช็อต', 'หมดแก้ว'] as const;

/**
 * Default 30-card Blackout Deck:
 * - 10 instant (การ์ดชงเข้ม)
 * - 7 curse (การ์ดคำสาป — 3 turns)
 * - 7 duel (การ์ดดวล 1v1)
 * - 6 chaos (การ์ดป่วนวง)
 */
export const DEFAULT_BLACKOUT_CARDS: readonly BlackoutCard[] = [
  // ================= 1. การ์ดชงเข้ม (instant) — 10 ใบ =================
  {
    id: 'inst-1',
    title: 'แก้วเต็มสุดรับไป',
    description: 'ใครที่เครื่องดื่มในแก้วเหลือเยอะที่สุดในวงตอนนี้ ยกขึ้นรับบทลงโทษทันที ห้ามแอบจิบหนี!',
    type: 'instant',
    basePenalty: 'ครึ่งแก้ว',
  },
  {
    id: 'inst-2',
    title: 'แก๊งชุดดำ',
    description: 'ทุกคนในวงที่ใส่เสื้อสีดำ ยกแก้วชนกันแล้วดื่มพร้อมกันทันที เพื่อความเป็นน้ำหนึ่งใจเดียว',
    type: 'instant',
    basePenalty: 'ครึ่งแก้ว',
  },
  {
    id: 'inst-3',
    title: 'แบตแดงชีวิตดับ',
    description: 'เช็กเปอร์เซ็นต์แบตมือถือทั้งวง คนที่แบตเหลือน้อยที่สุดรับไปชาร์จพลังก่อนเครื่องดับ',
    type: 'instant',
    basePenalty: '1 ช็อต',
  },
  {
    id: 'inst-4',
    title: 'สายติดจอ',
    description: 'คนที่เพิ่งหยิบมือถือขึ้นมาดูหรือตอบแชทล่าสุดก่อนตานี้ สารภาพออกมาแล้วดื่มทันที',
    type: 'instant',
    basePenalty: '1 ช็อต',
  },
  {
    id: 'inst-5',
    title: 'ฉลองคนมีคู่',
    description: 'คนที่มากับแฟนหรือมีสถานะไม่โสดในวงนี้ ยกแก้วดื่มฉลองความรักให้คนโสดอิจฉาหน่อย',
    type: 'instant',
    basePenalty: 'ครึ่งแก้ว',
  },
  {
    id: 'inst-6',
    title: 'ค่าปรับมาสาย',
    description: 'ใครที่มาถึงวงช้าที่สุดในวันนี้ ต้องจ่ายค่าสายด้วยการดื่มตามเพื่อนให้ทันเดี๋ยวนี้',
    type: 'instant',
    basePenalty: '1 ช็อต',
  },
  {
    id: 'inst-7',
    title: 'โหวตคนหน้าแดงสุด',
    description: 'นับ 1-2-3 แล้วชี้พร้อมกันว่าใครหน้าแดงหรือตาปรือสุดตอนนี้ คนที่โดนชี้เยอะสุดรับไปเต็มๆ',
    type: 'instant',
    basePenalty: 'ครึ่งแก้ว',
  },
  {
    id: 'inst-8',
    title: 'พี่ใหญ่กับน้องเล็ก',
    description: 'คนที่มีอายุมากที่สุดและน้อยที่สุดในวง ชนแก้วแล้วดื่มพร้อมกันเป็นตัวแทนรุ่น',
    type: 'instant',
    basePenalty: 'ครึ่งแก้ว',
  },
  {
    id: 'inst-9',
    title: 'ซ้ายขวาโดนคู่',
    description: 'เพื่อนที่นั่งฝั่งซ้ายและฝั่งขวาของผู้จั่วต้องยกดื่มเป็นเพื่อนกัน ส่วนผู้จั่วรอดตัวสบายๆ',
    type: 'instant',
    basePenalty: 'ครึ่งแก้ว',
  },
  {
    id: 'inst-10',
    title: 'คนไม่ลืมอดีต',
    description: 'ใครที่ยังเก็บแชท รูปคู่ หรือยังฟอลโซเชียลแฟนเก่าอยู่ ยกแก้วดื่มเงียบๆ ห้ามแก้ตัว',
    type: 'instant',
    basePenalty: '1 ช็อต',
  },

  // ================= 2. การ์ดคำสาป (curse) — 7 ใบ =================
  {
    id: 'curse-1',
    title: 'ห้ามเรียกชื่อเล่น',
    description: 'ห้ามเรียกชื่อเล่นของใครในวงเด็ดขาด! จะเรียกใครต้องชี้หรือตั้งฉายาแทน หลุดเรียกเมื่อไรดื่มทันที',
    type: 'curse',
    basePenalty: '1 ช็อต',
    durationTurns: 3,
  },
  {
    id: 'curse-2',
    title: 'งดคำว่า "กู" กับ "มึง"',
    description: 'ห้ามหลุดพูดคำว่า "กู" หรือ "มึง" ออกจากปากเด็ดขาด ใครจับได้ว่าหลุดปากโดนลงโทษทันที',
    type: 'curse',
    basePenalty: '1 ช็อต',
    durationTurns: 3,
  },
  {
    id: 'curse-3',
    title: 'งดใช้มือข้างถนัด',
    description: 'ห้ามใช้มือข้างที่ถนัดจับแก้วเด็ดขาด! ต้องใช้มือข้างที่ไม่ถนัดยกดื่มเท่านั้นจนครบกำหนด',
    type: 'curse',
    basePenalty: 'ครึ่งแก้ว',
    durationTurns: 3,
  },
  {
    id: 'curse-4',
    title: 'คำต้องห้ามในวงเหล้า',
    description: 'ห้ามพูดคำว่า "ดื่ม", "เมา" หรือ "แก้ว" ออกจากปากเด็ดขาด เพื่อนในวงสามารถหลอกถามได้เต็มที่',
    type: 'curse',
    basePenalty: '1 ช็อต',
    durationTurns: 3,
  },
  {
    id: 'curse-5',
    title: 'ห้ามขำห้ามยิ้มเห็นฟัน',
    description: 'ต้องทำหน้าตายนิ่งสนิท ห้ามหัวเราะหรือยิ้มเห็นฟันเด็ดขาด หลุดยิ้มเมื่อไรโดนจัดทันที',
    type: 'curse',
    basePenalty: 'ครึ่งแก้ว',
    durationTurns: 3,
  },
  {
    id: 'curse-6',
    title: 'สุภาพชนสุดเนี๊ยบ',
    description: 'ทุกประโยคที่พูดต้องลงท้ายด้วย "ครับ" หรือ "ค่ะ" เสมอ เผลอลืมแม้แต่ประโยคเดียวรับบทลงโทษทันที',
    type: 'curse',
    basePenalty: 'ครึ่งแก้ว',
    durationTurns: 3,
  },
  {
    id: 'curse-7',
    title: 'ห้ามวางแก้วลงโต๊ะ',
    description: 'ต้องถือแก้วไว้ในมือตลอดห้ามวางลงบนโต๊ะจนกว่าคำสาปจะหมดอายุ วางเมื่อไรดื่มทันที',
    type: 'curse',
    basePenalty: '1 ช็อต',
    durationTurns: 3,
  },

  // ================= 3. การ์ดดวล 1v1 (duel) — 7 ใบ =================
  {
    id: 'duel-1',
    title: 'เป่ายิ้งฉุบ 2 ใน 3',
    description: 'เลือกเพื่อนในวง 1 คนมาดวลเป่ายิ้งฉุบ ชนะ 2 ใน 3 รอบ ใครแพ้รับบทลงโทษเต็มๆ ห้ามขอแก้มือ',
    type: 'duel',
    basePenalty: 'หมดแก้ว',
  },
  {
    id: 'duel-2',
    title: 'จ้องตาห้ามกะพริบ',
    description: 'เลือกคู่ดวล 1 คนมาจ้องตากันตรงๆ ห้ามกะพริบตาและห้ามหลุดขำ ใครกะพริบก่อนแพ้ทันที',
    type: 'duel',
    basePenalty: '1 ช็อต',
  },
  {
    id: 'duel-3',
    title: 'แข่งชื่อจังหวัด 3 วิ',
    description: 'เลือกเพื่อน 1 คนมาสลับกันพูดชื่อจังหวัดในไทยห้ามซ้ำ ใครชะงักเกิน 3 วินาทีหรือพูดซ้ำแพ้ทันที',
    type: 'duel',
    basePenalty: 'ครึ่งแก้ว',
  },
  {
    id: 'duel-4',
    title: 'ประชันยี่ห้อเครื่องดื่ม',
    description: 'เลือกคู่ดวล 1 คนมาสลับกันบอกชื่อยี่ห้อเครื่องดื่มแอลกอฮอล์หรือมิกเซอร์ห้ามซ้ำ ชะงักเกิน 3 วิแพ้!',
    type: 'duel',
    basePenalty: '1 ช็อต',
  },
  {
    id: 'duel-5',
    title: 'นับ 1-20 ห้ามเสียงชน',
    description: 'เลือกเพื่อน 1 คนมาช่วยกันนับเลข 1 ถึง 20 แบบไม่ต้องสลับคิว แต่ห้ามพูดพร้อมกัน! ชนกันเมื่อไรดื่มคู่',
    type: 'duel',
    basePenalty: 'ครึ่งแก้ว',
  },
  {
    id: 'duel-6',
    title: 'ดวลทายนิ้วไว',
    description: 'เลือกเพื่อน 1 คนมาแข่งทายผลรวมนิ้วที่ชูพร้อมกัน (0–10 นิ้ว) ใครทายถูกก่อนรอด อีกคนรับบทลงโทษ',
    type: 'duel',
    basePenalty: '1 ช็อต',
  },
  {
    id: 'duel-7',
    title: 'ปัดเหรียญวัดดวง',
    description: 'เลือกเพื่อน 1 คนมาท้าปัดเหรียญหรือโยนหัว-ก้อย ให้คู่แข่งเลือกข้างก่อน ใครทายผิดดื่มทันที',
    type: 'duel',
    basePenalty: 'ครึ่งแก้ว',
  },

  // ================= 4. การ์ดป่วนวง (chaos) — 6 ใบ =================
  {
    id: 'chaos-1',
    title: 'คูณสอง (x2 Multiplier)',
    description: 'บทลงโทษของการ์ดใบถัดไปเบิ้ลเป็น 2 เท่า! เตรียมลุ้นได้เลยว่าใครจะโชคร้ายเปิดใบหน้า',
    type: 'chaos',
    basePenalty: 'บทลงโทษใบถัดไป ×2',
    effect: 'double_next',
  },
  {
    id: 'chaos-2',
    title: 'สลับแก้วทั้งวง',
    description: 'ทุกคนในวงต้องส่งแก้วของตัวเองให้คนฝั่งซ้ายทันที ห้ามแอบรีบซดก่อนส่งเด็ดขาด!',
    type: 'chaos',
    basePenalty: 'สลับแก้ว + จิบเปิดประเดิม',
    effect: 'swap_drinks',
  },
  {
    id: 'chaos-3',
    title: 'สะท้อนกลับ (Reverse)',
    description: 'เก็บสิทธิ์โล่สะท้อนกลับไว้กับตัว! บทลงโทษใบถัดไปที่คุณโดน สามารถโยนให้เพื่อนคนไหนรับแทนก็ได้ทันที',
    type: 'chaos',
    basePenalty: 'สิทธิ์สะท้อนบทลงโทษ 1 ครั้ง',
    effect: 'reverse_shield',
  },
  {
    id: 'chaos-4',
    title: 'แก้วกลาง (King’s Cup)',
    description: 'ทุกคนในวงเทเครื่องดื่มของตัวเองคนละนิดลงแก้วกลาง แล้วผู้จั่วต้องยกดื่มแก้วกลางนั้นทันที!',
    type: 'chaos',
    basePenalty: 'หมดแก้ว',
    effect: 'kings_cup',
  },
  {
    id: 'chaos-5',
    title: 'ระเบิดคำสาป',
    description: 'ถ้าตอนนี้มีคำสาปค้างอยู่ในวง คนที่ติดคำสาปอยู่ทั้งหมดต้องดื่มทันที! แต่ถ้าไม่มีคำสาป ผู้จั่วดื่มเอง',
    type: 'chaos',
    basePenalty: '1 ช็อต',
    effect: 'curse_detonate',
  },
  {
    id: 'chaos-6',
    title: 'เหยื่อร่วมชะตากรรม',
    description: 'เลือกเพื่อนในวง 1 คนมาผูกชะตาดื่มคู่กันไปอีก 3 ตา! ใครในสองคนนี้โดนดื่ม อีกคนต้องดื่มตามด้วยทุกครั้ง',
    type: 'chaos',
    basePenalty: 'ดื่มคู่กัน 3 ตา',
    durationTurns: 3,
    effect: 'soul_link',
  },
];

const PENALTY_SCALE_MAP: Record<string, Record<BlackoutIntensity, string>> = {
  '2 อึก': {
    mild: '1 อึก',
    hardcore: '2 อึก',
    inferno: 'ครึ่งแก้ว',
  },
  ครึ่งแก้ว: {
    mild: '1 อึก',
    hardcore: 'ครึ่งแก้ว',
    inferno: 'หมดแก้ว',
  },
  '1 ช็อต': {
    mild: 'ครึ่งช็อต',
    hardcore: '1 ช็อต',
    inferno: '2 ช็อต',
  },
  หมดแก้ว: {
    mild: 'ครึ่งแก้ว',
    hardcore: 'หมดแก้ว',
    inferno: 'หมดแก้ว + 1 ช็อต',
  },
  'สลับแก้ว + จิบเปิดประเดิม': {
    mild: 'สลับแก้ว + 1 อึก',
    hardcore: 'สลับแก้ว + 2 อึก',
    inferno: 'สลับแก้ว + ครึ่งแก้ว',
  },
};

const DOUBLED_PENALTY_MAP: Record<string, string> = {
  '1 อึก': '2 อึก (×2)',
  '2 อึก': '4 อึก / ครึ่งแก้ว (×2)',
  ครึ่งช็อต: '1 ช็อตเต็ม (×2)',
  ครึ่งแก้ว: '1 แก้วเต็ม! (×2)',
  '1 ช็อต': '2 ช็อตติด! (×2)',
  '2 ช็อต': '4 ช็อต หรือหมดแก้ว! (×2)',
  หมดแก้ว: 'หมดแก้ว × 2! (×2)',
  'หมดแก้ว + 1 ช็อต': 'หมดแก้ว × 2 + 2 ช็อต! (×2)',
  'สลับแก้ว + 1 อึก': 'สลับแก้ว + 2 อึก (×2)',
  'สลับแก้ว + 2 อึก': 'สลับแก้ว + ครึ่งแก้ว (×2)',
  'สลับแก้ว + ครึ่งแก้ว': 'สลับแก้ว + หมดแก้ว! (×2)',
};

const NON_SCALABLE_EFFECTS = new Set<BlackoutChaosEffect>([
  'double_next',
  'reverse_shield',
  'soul_link',
]);

/**
 * Resolves the display penalty text for a card given the current intensity level
 * and whether the x2 multiplier from a previous chaos card applies to this draw.
 */
export function resolveCardPenalty(
  card: Pick<BlackoutCard, 'basePenalty' | 'effect'>,
  intensity: BlackoutIntensity,
  multiplier: 1 | 2 = 1,
): string {
  const raw = card.basePenalty.trim() || '1 ช็อต';

  if (card.effect && NON_SCALABLE_EFFECTS.has(card.effect)) {
    if (multiplier === 2 && card.effect === 'double_next') {
      return 'คูณสองต่อเนื่อง! บทลงโทษใบหน้า ×2';
    }
    return raw;
  }

  const mapped = PENALTY_SCALE_MAP[raw]?.[intensity];
  const scaled =
    mapped ??
    (intensity === 'mild'
      ? `${raw} (ลดครึ่งหนึ่ง)`
      : intensity === 'inferno'
        ? `${raw} + เพิ่มอีก 1 ช็อต`
        : raw);

  if (multiplier === 2) {
    return DOUBLED_PENALTY_MAP[scaled] ?? `${scaled} (×2 เท่า!)`;
  }

  return scaled;
}

/** Fisher-Yates unbiased shuffle returning a new array */
export function shuffleItems<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Combine default + custom cards, filter disabled IDs, and return a shuffled list of card IDs */
export function buildShuffledDeckIds(
  customCards: readonly BlackoutCard[],
  disabledCardIds: readonly string[],
  rng: () => number = Math.random,
): string[] {
  const disabledSet = new Set(disabledCardIds);
  const allCards = [...DEFAULT_BLACKOUT_CARDS, ...customCards];
  const activeIds = allCards.filter((c) => !disabledSet.has(c.id)).map((c) => c.id);
  return shuffleItems(activeIds, rng);
}

/** Decrement remaining turns on active curses/bonds and drop expired ones */
export function advanceActiveCurses(
  curses: readonly ActiveCurseEffect[],
): { remaining: ActiveCurseEffect[]; expired: ActiveCurseEffect[] } {
  const remaining: ActiveCurseEffect[] = [];
  const expired: ActiveCurseEffect[] = [];

  for (const curse of curses) {
    const nextTurns = curse.remainingTurns - 1;
    if (nextTurns > 0) {
      remaining.push({ ...curse, remainingTurns: nextTurns });
    } else {
      expired.push({ ...curse, remainingTurns: 0 });
    }
  }

  return { remaining, expired };
}
