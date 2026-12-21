export type BlackoutCardType = 'instant' | 'curse' | 'duel' | 'chaos';

export type BlackoutIntensity = 'mild' | 'hardcore' | 'inferno' | 'shot';

export type BlackoutChaosEffect =
  | 'double_next'
  | 'swap_drinks'
  | 'reverse_shield'
  | 'kings_cup'
  | 'curse_detonate'
  | 'soul_link';

export type BlackoutDynamicRule =
  | 'shirt_color'
  | 'battery_closest'
  | 'age_random'
  | 'relationship_status'
  | 'arrival_distance'
  | 'nickname_letter'
  | 'phone_last_digit'
  | 'chat_minute_closest'
  | 'seat_offset'
  | 'item_check'
  | 'finger_target'
  | 'reaction_action'
  | 'this_or_that'
  | 'most_likely_vote'
  | 'mystery_box'
  | 'forbidden_word'
  | 'voice_curse'
  | 'drink_ritual'
  | 'duel_category'
  | 'duel_starts_with'
  | 'stopwatch_target'
  | 'tongue_twister'
  | 'chaos_dice'
  | 'seat_shuffle'
  | 'bomb_topic'
  | 'chaos_twist';

export interface BlackoutDynamicRoll {
  rule: BlackoutDynamicRule;
  variantKey?: string;
  badgeLabel: string;
  swatchHex?: string;
  swatchPattern?: 'striped';
  rolledNumber?: number;
  penaltyOverride?: string;
  title: string;
  target: string;
  description: string;
}

export interface ShirtColorOption {
  key: string;
  label: string;
  swatchHex?: string;
  swatchPattern?: 'striped';
  isPattern?: boolean;
}

export const SHIRT_COLOR_OPTIONS: readonly ShirtColorOption[] = [
  { key: 'black', label: 'สีดำ', swatchHex: '#18181b' },
  { key: 'white', label: 'สีขาว', swatchHex: '#f8fafc' },
  { key: 'gray', label: 'สีเทา', swatchHex: '#94a3b8' },
  { key: 'navy', label: 'สีกรม / น้ำเงิน', swatchHex: '#1d4ed8' },
  { key: 'sky', label: 'สีฟ้า', swatchHex: '#38bdf8' },
  { key: 'red', label: 'สีแดง', swatchHex: '#ef4444' },
  { key: 'green', label: 'สีเขียว', swatchHex: '#22c55e' },
  { key: 'pink', label: 'สีชมพู', swatchHex: '#ec4899' },
  { key: 'yellow', label: 'สีเหลือง', swatchHex: '#eab308' },
  { key: 'orange', label: 'สีส้ม', swatchHex: '#f97316' },
  { key: 'purple', label: 'สีม่วง', swatchHex: '#a855f7' },
  { key: 'brown', label: 'สีน้ำตาล / ครีม', swatchHex: '#b45309' },
  { key: 'pattern', label: 'เสื้อมีลาย / สกรีน', swatchPattern: 'striped', isPattern: true },
];

export const THAI_MONTHS: readonly string[] = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

export const DYNAMIC_RULE_REROLL_LABEL: Record<BlackoutDynamicRule, string> = {
  shirt_color: 'สุ่มสีเสื้อใหม่',
  battery_closest: 'สุ่มเลขแบตใหม่',
  age_random: 'สุ่มเงื่อนไขอายุใหม่',
  relationship_status: 'สุ่มสถานะใหม่',
  arrival_distance: 'สุ่มเงื่อนไขใหม่',
  nickname_letter: 'สุ่มตัวอักษรใหม่',
  phone_last_digit: 'สุ่มเลขท้ายใหม่',
  chat_minute_closest: 'สุ่มนาทีใหม่',
  seat_offset: 'สุ่มตำแหน่งที่นั่งใหม่',
  item_check: 'สุ่มของติดตัวใหม่',
  finger_target: 'สุ่มเลขนิ้วใหม่',
  reaction_action: 'สุ่มท่าไวใหม่',
  this_or_that: 'สุ่มคำถามเลือกข้างใหม่',
  most_likely_vote: 'สุ่มโจทย์โหวตใหม่',
  mystery_box: 'สุ่มกล่องโชคชะตาใหม่',
  forbidden_word: 'สุ่มคำต้องห้ามใหม่',
  voice_curse: 'สุ่มโหมดเสียงใหม่',
  drink_ritual: 'สุ่มท่าบังคับใหม่',
  duel_category: 'สุ่มหมวดคำใหม่',
  duel_starts_with: 'สุ่มตัวอักษรใหม่',
  stopwatch_target: 'สุ่มเวลาเป้าหมายใหม่',
  tongue_twister: 'สุ่มประโยคใหม่',
  chaos_dice: 'ทอยลูกเต๋าใหม่',
  seat_shuffle: 'สุ่มทิศย้ายที่ใหม่',
  bomb_topic: 'สุ่มหัวข้อระเบิดใหม่',
  chaos_twist: 'หมุนวงล้อพลิกเกมใหม่',
};

export function isBlackoutDynamicRule(value: unknown): value is BlackoutDynamicRule {
  return (
    typeof value === 'string' &&
    Object.prototype.hasOwnProperty.call(DYNAMIC_RULE_REROLL_LABEL, value)
  );
}

export interface BlackoutCard {
  id: string;
  title: string;
  description: string;
  target?: string;
  type: BlackoutCardType;
  basePenalty: string;
  shotPenalty?: string;
  durationTurns?: number;
  effect?: BlackoutChaosEffect;
  dynamicRule?: BlackoutDynamicRule;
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
    tagline: 'ตรงเงื่อนไขก็ดื่มเลย',
  },
  curse: {
    type: 'curse',
    label: 'คำสาป',
    shortLabel: 'คำสาป',
    emoji: '💀',
    tagline: 'ห้ามทำผิด 3 ตา พลาดดื่ม',
  },
  duel: {
    type: 'duel',
    label: 'ดวล 1v1',
    shortLabel: 'ดวล 1v1',
    emoji: '⚔️',
    tagline: 'ท้าเพื่อน 1 คน ใครแพ้ดื่ม',
  },
  chaos: {
    type: 'chaos',
    label: 'ป่วนวง',
    shortLabel: 'ป่วนวง',
    emoji: '😈',
    tagline: 'เอฟเฟกต์พิเศษพลิกเกม',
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
    summary: '1 อึก / จิบเบาๆ',
    hint: 'เล่นง่าย ชิลล์ๆ ดื่มเพลินยาวทั้งคืน',
  },
  {
    id: 'hardcore',
    label: 'สายแข็ง',
    englishLabel: 'Hardcore',
    summary: '2 อึก / ครึ่งแก้ว',
    hint: 'กำลังดี เล่นสนุกกำลังตึงทั้งวง',
  },
  {
    id: 'inferno',
    label: 'นรกแตก',
    englishLabel: 'Inferno',
    summary: '1 ช็อต / หมดแก้ว',
    hint: 'จัดหนักสุดๆ โหมดเมาไม่กลับบ้าน!',
  },
  {
    id: 'shot',
    label: 'สายช็อต',
    englishLabel: 'Shot',
    summary: '1/4 – 1 เป๊กเต็ม',
    hint: 'เล่นเป็นแก้วเป๊ก (1/4, 1/2, 3/4, 1 เป๊กเต็ม) โดน ×2 คูณสองตามกฎ',
  },
];

export const PENALTY_PRESETS = [
  '1 อึก',
  '2 อึก',
  'ครึ่งแก้ว',
  '1/4 เป๊ก',
  '1/2 เป๊ก',
  '3/4 เป๊ก',
  '1 เป๊กเต็ม',
  'หมดแก้ว',
] as const;

/**
 * Default 60-card Blackout Deck — short, punchy, creative Thai party rules
 * with heavy dynamic randomization so the same players are never fixed targets:
 * - 20 instant (การ์ดชงเข้ม)
 * - 14 curse (การ์ดคำสาป — 3 turns)
 * - 14 duel (การ์ดดวล 1v1)
 * - 12 chaos (การ์ดป่วนวง)
 */
export const DEFAULT_BLACKOUT_CARDS: readonly BlackoutCard[] = [
  // ================= 1. การ์ดชงเข้ม (instant) — 20 ใบ =================
  {
    id: 'inst-1',
    title: 'แก้วเต็มสุดรับไป',
    target: 'คนแก้วเต็มสุด',
    description: 'ใครที่น้ำในแก้วเหลือเยอะสุดตอนนี้ ยกดื่มเลย!',
    type: 'instant',
    basePenalty: '2 อึก',
    shotPenalty: '1/2 เป๊ก',
  },
  {
    id: 'inst-2',
    title: 'สุ่มสีเสื้อโดนดื่ม',
    target: 'สุ่มสีเสื้อทั้งวง',
    description: 'สุ่มสีเสื้อทุกครั้งที่จั่ว (ดำ ขาว แดง ฟ้า เขียว ชมพู ฯลฯ) ใครใส่สีนั้นชนแก้วแล้วดื่มพร้อมกัน!',
    type: 'instant',
    basePenalty: '2 อึก',
    shotPenalty: '1/4 เป๊ก',
    dynamicRule: 'shirt_color',
  },
  {
    id: 'inst-3',
    title: 'วัดดวงเปอร์เซ็นต์แบต',
    target: 'แบตใกล้เลขสุ่มที่สุด',
    description: 'สุ่มเลข 1–100% ขึ้นมา 1 เลข เช็กแบตมือถือทั้งวง ใครเปอร์เซ็นต์แบตใกล้เลขนั้นที่สุดรับไปเลย!',
    type: 'instant',
    basePenalty: 'ครึ่งแก้ว',
    shotPenalty: '3/4 เป๊ก',
    dynamicRule: 'battery_closest',
  },
  {
    id: 'inst-4',
    title: 'สายติดมือถือ',
    target: 'คนหยิบมือถือล่าสุด',
    description: 'ใครเพิ่งหยิบมือถือขึ้นมาดูล่าสุด ยอมรับแล้วดื่มทันที',
    type: 'instant',
    basePenalty: '2 อึก',
    shotPenalty: '1/2 เป๊ก',
  },
  {
    id: 'inst-5',
    title: 'วัดดวงสถานะหัวใจ',
    target: 'สุ่มสถานะ (โสด / มีคู่ / คนคุย)',
    description: 'สุ่มสถานะหัวใจทุกครั้งที่จั่ว ไม่ล็อกแค่คนมีคู่ ใครตรงกลุ่มที่สุ่มได้ดื่มพร้อมกันเลย!',
    type: 'instant',
    basePenalty: '2 อึก',
    shotPenalty: '1/4 เป๊ก',
    dynamicRule: 'relationship_status',
  },
  {
    id: 'inst-6',
    title: 'สุ่มเวลาถึง & ระยะทาง',
    target: 'สุ่มมาเร็ว / ช้า / ใกล้ / ไกล',
    description: 'สุ่มเงื่อนไขการมาวงทุกครั้ง (มาเร็วสุด ช้าสุด บ้านใกล้สุด หรือไกลสุด) ไม่โดนคนเดิมซ้ำ!',
    type: 'instant',
    basePenalty: 'ครึ่งแก้ว',
    shotPenalty: '1 เป๊กเต็ม',
    dynamicRule: 'arrival_distance',
  },
  {
    id: 'inst-7',
    title: 'โหวตคนหน้าแดงสุด',
    target: 'คนที่โดนชี้เยอะสุด',
    description: 'นับ 1-2-3 ชี้พร้อมกันว่าใครหน้าแดงสุด โดนชี้มากสุดดื่ม!',
    type: 'instant',
    basePenalty: '2 อึก',
    shotPenalty: '1/4 เป๊ก',
  },
  {
    id: 'inst-8',
    title: 'สุ่มวัดดวงอายุ & วันเกิด',
    target: 'สุ่มเงื่อนไขอายุ / วันเกิด',
    description: 'สุ่มเงื่อนไขทุกครั้ง (อายุมากกว่า/น้อยกว่าผู้จั่ว หรือวัน/เดือนเกิดใกล้เลขสุ่ม) ไม่ล็อกคนเดิม!',
    type: 'instant',
    basePenalty: '2 อึก',
    shotPenalty: '1/2 เป๊ก',
    dynamicRule: 'age_random',
  },
  {
    id: 'inst-9',
    title: 'ซ้ายขวาโดนคู่',
    target: 'คนข้างซ้าย & ขวา',
    description: 'เพื่อนฝั่งซ้ายและขวาของผู้จั่วดื่มเป็นเพื่อนกัน ส่วนผู้จั่วรอด!',
    type: 'instant',
    basePenalty: '2 อึก',
    shotPenalty: '1/4 เป๊ก',
  },
  {
    id: 'inst-10',
    title: 'คนไม่ลืมอดีต',
    target: 'คนที่ตรงเงื่อนไข',
    description: 'ใครยังฟอลไอจีหรือเก็บรูปแฟนเก่าไว้ในเครื่อง ยกดื่มเงียบๆ',
    type: 'instant',
    basePenalty: 'ครึ่งแก้ว',
    shotPenalty: '3/4 เป๊ก',
  },
  {
    id: 'inst-11',
    title: 'สุ่มตัวอักษรชื่อเล่น',
    target: 'ชื่อเล่นตรงตัวอักษรสุ่ม',
    description: 'ระบบสุ่มพยัญชนะ 2 ตัวทุกครั้งที่จั่ว ใครชื่อเล่นขึ้นต้นด้วยตัวอักษรนั้นดื่มเลย!',
    type: 'instant',
    basePenalty: '2 อึก',
    shotPenalty: '1/4 เป๊ก',
    dynamicRule: 'nickname_letter',
  },
  {
    id: 'inst-12',
    title: 'หวยเลขท้ายเบอร์โทร',
    target: 'เลขท้ายเบอร์ตรง/ใกล้เลขสุ่ม',
    description: 'ระบบสุ่มเลข 0–9 ขึ้นมา 1 ตัว ใครเลขท้ายเบอร์มือถือตรงหรือใกล้ที่สุดรับไปเลย!',
    type: 'instant',
    basePenalty: '2 อึก',
    shotPenalty: '1/2 เป๊ก',
    dynamicRule: 'phone_last_digit',
  },
  {
    id: 'inst-13',
    title: 'สุ่มนาทีแชทล่าสุด',
    target: 'นาทีแชทใกล้เลขสุ่มสุด',
    description: 'ระบบสุ่มตัวเลขนาที (00–59) เช็กเวลาแชทล่าสุดใน LINE หรือ IG ใครนาทีใกล้สุดดื่ม!',
    type: 'instant',
    basePenalty: '2 อึก',
    shotPenalty: '1/4 เป๊ก',
    dynamicRule: 'chat_minute_closest',
  },
  {
    id: 'inst-14',
    title: 'สุ่มที่นั่งโดนดื่ม',
    target: 'สุ่มตำแหน่งรอบวง',
    description: 'ระบบสุ่มตำแหน่งที่นั่งเทียบจากผู้จั่ว (ซ้าย/ขวา/ตรงข้าม) คนตรงตำแหน่งนั้นรับไป!',
    type: 'instant',
    basePenalty: '2 อึก',
    shotPenalty: '1/2 เป๊ก',
    dynamicRule: 'seat_offset',
  },
  {
    id: 'inst-15',
    title: 'สุ่มเช็กของติดตัว',
    target: 'คนที่มีของสุ่มติดตัว',
    description: 'ระบบสุ่มของใช้หรือเครื่องประดับติดตัว 1 อย่าง ใครมีหรือใส่อยู่ตอนนี้ดื่มเลย!',
    type: 'instant',
    basePenalty: '2 อึก',
    shotPenalty: '1/4 เป๊ก',
    dynamicRule: 'item_check',
  },
  {
    id: 'inst-16',
    title: 'ชูนิ้ววัดดวงเลขสุ่ม',
    target: 'คนที่ชูนิ้วตรงเลขสุ่ม',
    description: 'ระบบสุ่มเลข 1–5 นับ 1-2-3 ชูนิ้วพร้อมกัน ใครชูตรงเลขสุ่มรับไป ไม่ตรงก็รอดฟรี!',
    type: 'instant',
    basePenalty: '2 อึก',
    shotPenalty: '1/2 เป๊ก',
    dynamicRule: 'finger_target',
  },
  {
    id: 'inst-17',
    title: 'สุ่มท่าไวใครช้าสุดโดน',
    target: 'คนทำท่าช้าที่สุด',
    description: 'ระบบสุ่มท่าทาง 1 ท่า อ่านจบทำทันที ใครทำช้าที่สุดในวงรับไปเลย!',
    type: 'instant',
    basePenalty: '2 อึก',
    shotPenalty: '1/4 เป๊ก',
    dynamicRule: 'reaction_action',
  },
  {
    id: 'inst-18',
    title: 'โหวตเสียงข้างน้อยโดน',
    target: 'ฝั่งเสียงข้างน้อย',
    description: 'ระบบสุ่มโจทย์เลือกข้าง 2 ฝั่ง โหวตพร้อมกัน ฝั่งที่คนเลือกน้อยกว่าดื่ม!',
    type: 'instant',
    basePenalty: '2 อึก',
    shotPenalty: '1/4 เป๊ก',
    dynamicRule: 'this_or_that',
  },
  {
    id: 'inst-19',
    title: 'สุ่มโจทย์โหวตฮาทั้งวง',
    target: 'คนที่โดนชี้เยอะสุด',
    description: 'ระบบสุ่มคำถาม "ใครมีแนวโน้มมากที่สุด" นับ 1-2-3 ชี้พร้อมกัน โดนชี้มากสุดดื่ม!',
    type: 'instant',
    basePenalty: '2 อึก',
    shotPenalty: '1/2 เป๊ก',
    dynamicRule: 'most_likely_vote',
  },
  {
    id: 'inst-20',
    title: 'กล่องสุ่มโชคชะตา',
    target: 'วัดดวงเปิดกล่องสุ่ม',
    description: 'ลุ้นเปิดกล่องสุ่ม! มีทั้งรอดฟรี แจกให้เพื่อน ชวนเพื่อนดื่มคู่ หรือชนแก้วทั้งวง!',
    type: 'instant',
    basePenalty: '2 อึก',
    shotPenalty: '1/2 เป๊ก',
    dynamicRule: 'mystery_box',
  },

  // ================= 2. การ์ดคำสาป (curse) — 14 ใบ =================
  {
    id: 'curse-1',
    title: 'ห้ามเรียกชื่อเล่น',
    target: 'ผู้จั่ว (3 ตา)',
    description: 'ห้ามเรียกชื่อเล่นใครในวง ให้ชี้หรือเรียกฉายาแทน หลุดเรียกเมื่อไรดื่ม',
    type: 'curse',
    basePenalty: '2 อึก',
    shotPenalty: '1/2 เป๊ก',
    durationTurns: 3,
  },
  {
    id: 'curse-2',
    title: 'งดพูด "กู / มึง"',
    target: 'ผู้จั่ว (3 ตา)',
    description: 'ห้ามพูดคำว่า "กู" หรือ "มึง" เด็ดขาด หลุดปากเมื่อไรดื่มทันที',
    type: 'curse',
    basePenalty: '2 อึก',
    shotPenalty: '1/4 เป๊ก',
    durationTurns: 3,
  },
  {
    id: 'curse-3',
    title: 'ใช้มือไม่ถนัดจับแก้ว',
    target: 'ผู้จั่ว (3 ตา)',
    description: 'ห้ามใช้มือข้างที่ถนัดจับแก้ว ต้องถือและยกดื่มด้วยมืออีกข้างแทน',
    type: 'curse',
    basePenalty: '2 อึก',
    shotPenalty: '1/4 เป๊ก',
    durationTurns: 3,
  },
  {
    id: 'curse-4',
    title: 'ห้ามพูด "ดื่ม / เมา / แก้ว"',
    target: 'ผู้จั่ว (3 ตา)',
    description: 'ห้ามพูดคำว่า "ดื่ม", "เมา" หรือ "แก้ว" เผลอหลุดคำไหนดื่มทันที',
    type: 'curse',
    basePenalty: '2 อึก',
    shotPenalty: '1/2 เป๊ก',
    durationTurns: 3,
  },
  {
    id: 'curse-5',
    title: 'ห้ามขำห้ามยิ้มเห็นฟัน',
    target: 'ผู้จั่ว (3 ตา)',
    description: 'ทำหน้าตายห้ามหัวเราะหรือยิ้มเห็นฟัน เพื่อนแกล้งได้เต็มที่ หลุดขำดื่ม!',
    type: 'curse',
    basePenalty: '2 อึก',
    shotPenalty: '1/4 เป๊ก',
    durationTurns: 3,
  },
  {
    id: 'curse-6',
    title: 'ลงท้าย "ครับ / ค่ะ"',
    target: 'ผู้จั่ว (3 ตา)',
    description: 'พูดทุกประโยคต้องลงท้ายว่า "ครับ" หรือ "ค่ะ" ลืมเมื่อไรดื่มทันที',
    type: 'curse',
    basePenalty: '2 อึก',
    shotPenalty: '1/4 เป๊ก',
    durationTurns: 3,
  },
  {
    id: 'curse-7',
    title: 'ห้ามวางแก้วลงโต๊ะ',
    target: 'ผู้จั่ว (3 ตา)',
    description: 'ถือแก้วไว้ในมือห้ามวางบนโต๊ะจนกว่าจะครบ 3 ตา วางเมื่อไรดื่ม!',
    type: 'curse',
    basePenalty: 'ครึ่งแก้ว',
    shotPenalty: '3/4 เป๊ก',
    durationTurns: 3,
  },
  {
    id: 'curse-8',
    title: 'คำต้องห้ามสุ่ม 3 ตา',
    target: 'ผู้จั่ว (3 ตา)',
    description: 'ระบบสุ่มคำพูดติดปากต้องห้าม 3 ตา เผลอหลุดปากเมื่อไรดื่มทันที!',
    type: 'curse',
    basePenalty: '2 อึก',
    shotPenalty: '1/4 เป๊ก',
    durationTurns: 3,
    dynamicRule: 'forbidden_word',
  },
  {
    id: 'curse-9',
    title: 'ห้ามหลุดคำภาษาอังกฤษ',
    target: 'ผู้จั่ว (3 ตา)',
    description: 'ห้ามพูดทับศัพท์ภาษาอังกฤษทุกคำ (เช่น โอเค ชิลล์ ช็อต ไลน์ ฟอล) หลุดเมื่อไรดื่ม!',
    type: 'curse',
    basePenalty: '2 อึก',
    shotPenalty: '1/2 เป๊ก',
    durationTurns: 3,
  },
  {
    id: 'curse-10',
    title: 'สุ่มโหมดเสียงพูด 3 ตา',
    target: 'ผู้จั่ว (3 ตา)',
    description: 'ระบบสุ่มสไตล์การพูดสุดป่วนให้ทำตาม 3 ตา หลุดโหมดเมื่อไรดื่มทันที!',
    type: 'curse',
    basePenalty: '2 อึก',
    shotPenalty: '1/4 เป๊ก',
    durationTurns: 3,
    dynamicRule: 'voice_curse',
  },
  {
    id: 'curse-11',
    title: 'โหมดตัดขาดมือถือ',
    target: 'ผู้จั่ว (3 ตา)',
    description: 'ห้ามหยิบหรือก้มดูหน้าจอมือถือตัวเอง 3 ตา (ยกเว้นการ์ดสั่งให้เช็ก) เผลอแตะดื่ม!',
    type: 'curse',
    basePenalty: '2 อึก',
    shotPenalty: '1/2 เป๊ก',
    durationTurns: 3,
  },
  {
    id: 'curse-12',
    title: 'สุ่มท่าบังคับก่อนดื่ม',
    target: 'ผู้จั่ว (3 ตา)',
    description: 'ระบบสุ่มพิธีกรรมเล็กๆ ที่ต้องทำตาม 3 ตา เผลอลืมทำเมื่อไรโดนดื่มเพิ่ม!',
    type: 'curse',
    basePenalty: '2 อึก',
    shotPenalty: '1/4 เป๊ก',
    durationTurns: 3,
    dynamicRule: 'drink_ritual',
  },
  {
    id: 'curse-13',
    title: 'โหมดคนขี้อายห้ามสบตา',
    target: 'ผู้จั่ว (3 ตา)',
    description: 'เวลาพูดคุยกับเพื่อนในวง ห้ามสบตาคู่สนทนาเด็ดขาด 3 ตา เผลอมองตาเมื่อไรดื่ม!',
    type: 'curse',
    basePenalty: '2 อึก',
    shotPenalty: '1/4 เป๊ก',
    durationTurns: 3,
  },
  {
    id: 'curse-14',
    title: 'เอคโค่ทวนคำเพื่อน',
    target: 'ผู้จั่ว (3 ตา)',
    description: 'ทุกครั้งที่เพื่อนฝั่งซ้ายพูดจบประโยค ต้องพูดคำสุดท้ายตามเบาๆ 1 ที (3 ตา) ลืมทวนดื่ม!',
    type: 'curse',
    basePenalty: '2 อึก',
    shotPenalty: '1/2 เป๊ก',
    durationTurns: 3,
  },

  // ================= 3. การ์ดดวล 1v1 (duel) — 14 ใบ =================
  {
    id: 'duel-1',
    title: 'เป่ายิ้งฉุบวัดดวง',
    target: 'เลือกเพื่อน 1 คน',
    description: 'เป่ายิ้งฉุบกันตาเดียวรู้เรื่อง (หรือ 2 ใน 3) ใครแพ้ดื่ม!',
    type: 'duel',
    basePenalty: 'ครึ่งแก้ว',
    shotPenalty: '1 เป๊กเต็ม',
  },
  {
    id: 'duel-2',
    title: 'จ้องตาห้ามกะพริบ',
    target: 'เลือกเพื่อน 1 คน',
    description: 'จ้องตากับเพื่อน 1 คน ใครกะพริบตาหรือหลุดขำก่อนแพ้ทันที',
    type: 'duel',
    basePenalty: '2 อึก',
    shotPenalty: '1/2 เป๊ก',
  },
  {
    id: 'duel-3',
    title: 'แข่งชื่อจังหวัด 3 วิ',
    target: 'เลือกเพื่อน 1 คน',
    description: 'สลับกันพูดชื่อจังหวัดในไทยห้ามซ้ำ ใครคิดช้าเกิน 3 วิแพ้',
    type: 'duel',
    basePenalty: '2 อึก',
    shotPenalty: '3/4 เป๊ก',
  },
  {
    id: 'duel-4',
    title: 'แข่งชื่อเครื่องดื่ม',
    target: 'เลือกเพื่อน 1 คน',
    description: 'สลับกันบอกยี่ห้อเหล้า เบียร์ หรือน้ำอัดลมห้ามซ้ำ ชะงักเกิน 3 วิแพ้!',
    type: 'duel',
    basePenalty: '2 อึก',
    shotPenalty: '3/4 เป๊ก',
  },
  {
    id: 'duel-5',
    title: 'นับ 1–10 ห้ามชนกัน',
    target: 'เลือกเพื่อน 1 คน',
    description: 'ช่วยกันนับเลข 1 ถึง 10 ห้ามพูดพร้อมกัน! เสียงชนกันเมื่อไรดื่มคู่',
    type: 'duel',
    basePenalty: '2 อึก',
    shotPenalty: '1/4 เป๊ก',
  },
  {
    id: 'duel-6',
    title: 'ชูนิ้วห้ามซ้ำ',
    target: 'เลือกเพื่อน 1 คน',
    description: 'นับ 1-2-3 ชูนิ้ว 1–5 พร้อมกัน ถ้าชูเลขเดียวกันดื่มคู่ ต่างกันรอดคู่!',
    type: 'duel',
    basePenalty: '2 อึก',
    shotPenalty: '1/4 เป๊ก',
  },
  {
    id: 'duel-7',
    title: 'ทายหัวหรือก้อย',
    target: 'เลือกเพื่อน 1 คน',
    description: 'โยนเหรียญหรือทายซ้าย-ขวา ให้เพื่อนเลือกก่อน ใครทายผิดดื่มทันที',
    type: 'duel',
    basePenalty: '2 อึก',
    shotPenalty: '1/2 เป๊ก',
  },
  {
    id: 'duel-8',
    title: 'ดวลหมวดคำสุ่ม 3 วิ',
    target: 'เลือกเพื่อน 1 คน',
    description: 'ระบบสุ่มหมวดคำ 1 หมวด สลับกันตอบห้ามซ้ำ ใครคิดช้าเกิน 3 วิแพ้ดื่ม!',
    type: 'duel',
    basePenalty: '2 อึก',
    shotPenalty: '1/2 เป๊ก',
    dynamicRule: 'duel_category',
  },
  {
    id: 'duel-9',
    title: 'ดวลคำขึ้นต้นสุ่ม',
    target: 'เลือกเพื่อน 1 คน',
    description: 'ระบบสุ่มพยัญชนะ 1 ตัว สลับกันพูดคำที่ขึ้นต้นด้วยตัวนั้นห้ามซ้ำ ชะงักเกิน 3 วิแพ้!',
    type: 'duel',
    basePenalty: '2 อึก',
    shotPenalty: '1/2 เป๊ก',
    dynamicRule: 'duel_starts_with',
  },
  {
    id: 'duel-10',
    title: 'ดวลจับเวลาไม่มองจอ',
    target: 'เลือกเพื่อน 1 คน',
    description: 'ระบบสุ่มเป้าหมายวินาที เปิดนาฬิกาจับเวลาไม่มองจอ ใครกดหยุดห่างเป้ากว่าแพ้ดื่ม!',
    type: 'duel',
    basePenalty: 'ครึ่งแก้ว',
    shotPenalty: '3/4 เป๊ก',
    dynamicRule: 'stopwatch_target',
  },
  {
    id: 'duel-11',
    title: 'ดวลต่อคำพยางค์ท้าย',
    target: 'เลือกเพื่อน 1 คน',
    description: 'สลับกันต่อคำจากพยางค์สุดท้าย (เช่น น้ำแข็ง → แข็งแรง → แรงงาน) คิดเกิน 4 วิแพ้!',
    type: 'duel',
    basePenalty: '2 อึก',
    shotPenalty: '1/2 เป๊ก',
  },
  {
    id: 'duel-12',
    title: 'หันหน้าชี้ทิศวัดดวง',
    target: 'เลือกเพื่อน 1 คน',
    description: 'คนหนึ่งชี้นิ้ว (ซ้าย/ขวา/บน/ล่าง) อีกคนหันหน้าหนี สลับกัน 3 รอบ หันชนทิศเมื่อไรแพ้!',
    type: 'duel',
    basePenalty: '2 อึก',
    shotPenalty: '1/2 เป๊ก',
  },
  {
    id: 'duel-13',
    title: 'ดวลพูดเร็วพันลิ้น',
    target: 'เลือกเพื่อน 1 คน',
    description: 'ระบบสุ่มประโยคพันลิ้น แข่งกันพูดให้จบ ใครลิ้นพันหรือพูดช้ากว่าแพ้ดื่ม!',
    type: 'duel',
    basePenalty: '2 อึก',
    shotPenalty: '1/2 เป๊ก',
    dynamicRule: 'tongue_twister',
  },
  {
    id: 'duel-14',
    title: 'ดวลทายใจเลข 1–10',
    target: 'เลือกเพื่อน 1 คน',
    description: 'ผู้จั่วคิดเลข 1–10 ในใจ ให้เพื่อนทาย 2 ครั้ง ทายถูกผู้จั่วดื่ม ทายพลาดเพื่อนดื่ม!',
    type: 'duel',
    basePenalty: '2 อึก',
    shotPenalty: '1/2 เป๊ก',
  },

  // ================= 4. การ์ดป่วนวง (chaos) — 12 ใบ =================
  {
    id: 'chaos-1',
    title: 'คูณสอง (×2)',
    target: 'การ์ดใบถัดไป',
    description: 'บทลงโทษของการ์ดใบถัดไปเบิ้ลเป็น 2 เท่า! ใครจั่วใบหน้ามีหนาว',
    type: 'chaos',
    basePenalty: 'ใบถัดไปดื่ม ×2',
    effect: 'double_next',
  },
  {
    id: 'chaos-2',
    title: 'สลับแก้วฝั่งซ้าย',
    target: 'ทุกคนในวง',
    description: 'ทุกคนส่งแก้วของตัวเองให้คนฝั่งซ้ายทันที แล้วจิบเปิดประเดิม',
    type: 'chaos',
    basePenalty: 'สลับแก้ว + จิบ 1 อึก',
    shotPenalty: 'ส่งเป๊ก + 1/4 เป๊ก',
    effect: 'swap_drinks',
  },
  {
    id: 'chaos-3',
    title: 'การ์ดสะท้อนกลับ',
    target: 'ผู้จั่วเก็บสิทธิ์ไว้ใช้',
    description: 'เก็บสิทธิ์โล่ไว้โยนบทลงโทษครั้งถัดไปที่คุณโดน ให้เพื่อนคนไหนดื่มแทนก็ได้',
    type: 'chaos',
    basePenalty: 'โยนให้เพื่อนดื่มแทน 1 ครั้ง',
    effect: 'reverse_shield',
  },
  {
    id: 'chaos-4',
    title: 'แก้วกลาง (King’s Cup)',
    target: 'ทุกคนเท · ผู้จั่วดื่ม',
    description: 'ทุกคนเทเครื่องดื่มลงแก้วกลางคนละนิด แล้วผู้จั่วดื่มแก้วนั้นเลย!',
    type: 'chaos',
    basePenalty: 'ครึ่งแก้ว',
    shotPenalty: '1 เป๊กเต็ม',
    effect: 'kings_cup',
  },
  {
    id: 'chaos-5',
    title: 'ระเบิดคำสาป',
    target: 'คนติดคำสาป / ผู้จั่ว',
    description: 'ถ้ามีคำสาปค้างอยู่ คนติดคำสาปดื่มทันที! ถ้าไม่มี ผู้จั่วดื่มเอง',
    type: 'chaos',
    basePenalty: 'ครึ่งแก้ว',
    shotPenalty: '3/4 เป๊ก',
    effect: 'curse_detonate',
  },
  {
    id: 'chaos-6',
    title: 'เพื่อนร่วมดื่ม 3 ตา',
    target: 'ผู้จั่ว + เพื่อน 1 คน',
    description: 'เลือกเพื่อน 1 คนมาผูกคู่ 3 ตา ใครโดนดื่ม อีกคนต้องดื่มตามด้วยทุกครั้ง',
    type: 'chaos',
    basePenalty: 'ดื่มคู่กัน 3 ตา',
    durationTurns: 3,
    effect: 'soul_link',
  },
  {
    id: 'chaos-7',
    title: 'ลูกเต๋าป่วนวง (1–6)',
    target: 'สุ่มแต้มลูกเต๋า',
    description: 'ระบบทอยลูกเต๋า 1–6 อัตโนมัติ แต่ละแต้มมีคำสั่งต่างกันทั้งแจก ซ้าย ขวา ตรงข้าม หรือชนทั้งวง!',
    type: 'chaos',
    basePenalty: '2 อึก',
    shotPenalty: '1/4 เป๊ก',
    dynamicRule: 'chaos_dice',
  },
  {
    id: 'chaos-8',
    title: 'สลับที่นั่งสุ่มทิศ',
    target: 'ทุกคนในวง',
    description: 'ระบบสุ่มทิศทางย้ายที่นั่งทั้งวง เปลี่ยนบรรยากาศกันหน่อย ใครย้ายช้าสุดดื่ม!',
    type: 'chaos',
    basePenalty: '1 อึก',
    shotPenalty: '1/4 เป๊ก',
    dynamicRule: 'seat_shuffle',
  },
  {
    id: 'chaos-9',
    title: 'ระเบิดเวลาส่งต่อ',
    target: 'ทุกคนในวง (วนซ้าย)',
    description: 'ระบบสุ่มหัวข้อ 1 เรื่อง วนตอบต่อกันห้ามซ้ำ ใครชะงักเกิน 3 วิระเบิดลงดื่มทันที!',
    type: 'chaos',
    basePenalty: 'ครึ่งแก้ว',
    shotPenalty: '3/4 เป๊ก',
    dynamicRule: 'bomb_topic',
  },
  {
    id: 'chaos-10',
    title: 'เกราะกันดื่มฉุกเฉิน',
    target: 'ผู้จั่วเก็บสิทธิ์ไว้ใช้',
    description: 'เก็บโล่ป้องกันไว้ 1 ครั้ง! ตาไหนโดนสั่งดื่ม กดใช้โล่เพื่อรอดหรือส่งต่อให้เพื่อนฝั่งซ้ายแทนได้เลย',
    type: 'chaos',
    basePenalty: 'ป้องกัน / ส่งต่อ 1 ครั้ง',
    effect: 'reverse_shield',
  },
  {
    id: 'chaos-11',
    title: 'น้ำตกมหาสนุก (Waterfall)',
    target: 'ทุกคนในวง',
    description: 'ทุกคนยกแก้วจิบพร้อมกัน ห้ามวางแก้วจนกว่าคนก่อนหน้าจะวาง (เริ่มวางจากผู้จั่ววนไปทางซ้าย)',
    type: 'chaos',
    basePenalty: '1 อึก',
    shotPenalty: '1/4 เป๊ก',
  },
  {
    id: 'chaos-12',
    title: 'วงล้อพลิกเกม',
    target: 'สุ่มกติกาพิเศษทั้งวง',
    description: 'สุ่มเอฟเฟกต์พิเศษพลิกเกม ทั้งสลับทิศวนตา พักดื่มน้ำเปล่า ตั้งกฎ 1 ตา หรือแจกอึกกระจาย!',
    type: 'chaos',
    basePenalty: '2 อึก',
    shotPenalty: '1/4 เป๊ก',
    dynamicRule: 'chaos_twist',
  },
];

const PENALTY_SCALE_MAP: Record<string, Record<BlackoutIntensity, string>> = {
  '1 อึก': {
    mild: 'จิบเบาๆ',
    hardcore: '1 อึก',
    inferno: '2 อึก',
    shot: '1/4 เป๊ก',
  },
  '2 อึก': {
    mild: '1 อึก',
    hardcore: '2 อึก',
    inferno: 'ครึ่งแก้ว',
    shot: '1/2 เป๊ก',
  },
  ครึ่งแก้ว: {
    mild: '1 อึก',
    hardcore: 'ครึ่งแก้ว',
    inferno: '1 ช็อต / หมดแก้ว',
    shot: '3/4 เป๊ก',
  },
  '1/4 เป๊ก': {
    mild: '1/4 เป๊ก',
    hardcore: '1/4 เป๊ก',
    inferno: '1/2 เป๊ก',
    shot: '1/4 เป๊ก',
  },
  '¼ เป๊ก': {
    mild: '1/4 เป๊ก',
    hardcore: '1/4 เป๊ก',
    inferno: '1/2 เป๊ก',
    shot: '1/4 เป๊ก',
  },
  '1/2 เป๊ก': {
    mild: '1/4 เป๊ก',
    hardcore: '1/2 เป๊ก',
    inferno: '1 เป๊กเต็ม',
    shot: '1/2 เป๊ก',
  },
  '½ เป๊ก': {
    mild: '1/4 เป๊ก',
    hardcore: '1/2 เป๊ก',
    inferno: '1 เป๊กเต็ม',
    shot: '1/2 เป๊ก',
  },
  '3/4 เป๊ก': {
    mild: '1/2 เป๊ก',
    hardcore: '3/4 เป๊ก',
    inferno: '1 เป๊กเต็ม',
    shot: '3/4 เป๊ก',
  },
  '¾ เป๊ก': {
    mild: '1/2 เป๊ก',
    hardcore: '3/4 เป๊ก',
    inferno: '1 เป๊กเต็ม',
    shot: '3/4 เป๊ก',
  },
  '1 เป๊กเต็ม': {
    mild: '1/2 เป๊ก',
    hardcore: '1 เป๊กเต็ม',
    inferno: '2 เป๊กเต็ม',
    shot: '1 เป๊กเต็ม',
  },
  '1 ช็อต': {
    mild: '1/2 เป๊ก',
    hardcore: '1 ช็อต',
    inferno: '2 ช็อต',
    shot: '1 เป๊กเต็ม',
  },
  หมดแก้ว: {
    mild: 'ครึ่งแก้ว',
    hardcore: 'หมดแก้ว',
    inferno: 'หมดแก้ว + 1 ช็อต',
    shot: '1 เป๊กเต็ม',
  },
  'สลับแก้ว + จิบ 1 อึก': {
    mild: 'สลับแก้ว + จิบเบาๆ',
    hardcore: 'สลับแก้ว + 1 อึก',
    inferno: 'สลับแก้ว + ครึ่งแก้ว',
    shot: 'ส่งเป๊ก + 1/4 เป๊ก',
  },
};

const DOUBLED_PENALTY_MAP: Record<string, string> = {
  'จิบเบาๆ': '1 อึก (×2)',
  '1 อึก': '2 อึก (×2)',
  '2 อึก': '4 อึก / ครึ่งแก้ว (×2)',
  '1/4 เป๊ก': '1/2 เป๊ก (×2)',
  '1/2 เป๊ก': '1 เป๊กเต็ม! (×2)',
  '3/4 เป๊ก': '1 เป๊กครึ่ง! (×2)',
  '1 เป๊กเต็ม': '2 เป๊กเต็ม! (×2)',
  '2 เป๊กเต็ม': '4 เป๊กเต็ม! (×2)',
  ครึ่งช็อต: '1 ช็อตเต็ม (×2)',
  ครึ่งแก้ว: '1 แก้วเต็ม! (×2)',
  '1 ช็อต': '2 ช็อตติด! (×2)',
  '1 ช็อต / หมดแก้ว': '2 ช็อต หรือหมดแก้ว! (×2)',
  '2 ช็อต': '4 ช็อต หรือหมดแก้ว! (×2)',
  หมดแก้ว: 'หมดแก้ว × 2! (×2)',
  'หมดแก้ว + 1 ช็อต': 'หมดแก้ว × 2 + 2 ช็อต! (×2)',
  'สลับแก้ว + จิบเบาๆ': 'สลับแก้ว + 1 อึก (×2)',
  'สลับแก้ว + 1 อึก': 'สลับแก้ว + 2 อึก (×2)',
  'สลับแก้ว + ครึ่งแก้ว': 'สลับแก้ว + หมดแก้ว! (×2)',
  'ส่งเป๊ก + 1/4 เป๊ก': 'ส่งเป๊ก + 1/2 เป๊ก (×2)',
  'ส่งเป๊ก + 1/2 เป๊ก': 'ส่งเป๊ก + 1 เป๊กเต็ม! (×2)',
};

const SHOT_CARD_COPY_OVERRIDES: Record<
  string,
  { title: string; target?: string; description: string }
> = {
  'inst-1': {
    title: 'ใครรอดนานสุดโดน',
    target: 'คนที่ไม่ได้ยกนานสุด',
    description: 'ใครที่ยังไม่ได้ยกเป๊กมานานที่สุดในวงตอนนี้ รินแล้วยกเลย!',
  },
  'curse-7': {
    title: 'ถือเป๊กติดมือ',
    target: 'ผู้จั่ว (3 ตา)',
    description: 'ถือแก้วเป๊กหรือแก้วน้ำตามไว้ในมือห้ามวางบนโต๊ะจนครบ 3 ตา วางเมื่อไรโดน!',
  },
  'chaos-2': {
    title: 'ส่งเป๊กฝั่งซ้าย',
    target: 'ทุกคนในวง',
    description: 'รินเป๊กแล้วส่งให้คนฝั่งซ้ายยกดื่มพร้อมกันทั้งวง!',
  },
  'chaos-4': {
    title: 'เป๊กกลางมรณะ',
    target: 'ทุกคนริน · ผู้จั่วดื่ม',
    description: 'เพื่อนช่วยกันรินรวมลงแก้วช็อตให้เต็ม 1 เป๊ก แล้วผู้จั่วยกให้เกลี้ยง!',
  },
  'chaos-11': {
    title: 'เป๊กโดมิโน่ (Domino Shot)',
    target: 'ทุกคนในวง',
    description: 'ยกเป๊กเรียงต่อกันทีละคนวนซ้ายให้ครบทั้งวงแบบห้ามสะดุด! ใครจังหวะหลุดเติมเพิ่มอีกนิด',
  },
};

function pickUnbiasedIndex(length: number, rng: () => number, avoidIndex?: number): number {
  if (length <= 1) return 0;
  const clampedRng = Math.min(0.9999999999, Math.max(0, rng()));
  if (avoidIndex === undefined || avoidIndex < 0 || avoidIndex >= length) {
    return Math.floor(clampedRng * length);
  }
  const reduced = Math.floor(clampedRng * (length - 1));
  return reduced >= avoidIndex ? reduced + 1 : reduced;
}

const AGE_VARIANT_KEYS = [
  'older_than_drawer',
  'younger_than_drawer',
  'closest_age_to_drawer',
  'birthday_day_closest',
  'birth_month_closest',
] as const;

const RELATIONSHIP_VARIANTS = [
  {
    key: 'taken',
    badgeLabel: 'คนไม่โสด / มีคู่',
    title: 'ฉลองคนมีคู่',
    target: 'คนไม่โสด / มีแฟน',
    description: 'ใครมีแฟนหรือสถานะไม่โสด ดื่มฉลองความหวานพร้อมกันเลย! (ถ้าไม่มีใครตรง กดสุ่มใหม่ได้)',
  },
  {
    key: 'single',
    badgeLabel: 'คนโสดทั้งวง',
    title: 'ฉลองคนโสด!',
    target: 'คนโสด',
    description: 'คนโสดทั้งวงชนแก้วดื่มฉลองอิสระภาพพร้อมกันเลย! (ถ้าไม่มีใครโสด กดสุ่มใหม่ได้)',
  },
  {
    key: 'talking',
    badgeLabel: 'มีคนคุย / สถานะไม่ชัด',
    title: 'สายคนคุยโดน!',
    target: 'คนมีคนคุย / ไม่ชัดเจน',
    description: 'ใครมีคนคุย แอบชอบ หรือสถานะยังไม่ชัดเจน ยกดื่มแก้เขิน! (ถ้าไม่มี กดสุ่มใหม่ได้)',
  },
] as const;

const ARRIVAL_VARIANTS = [
  {
    key: 'latest',
    badgeLabel: 'มาถึงวงช้าสุด',
    title: 'ค่าปรับมาสาย',
    target: 'คนมาถึงช้าสุด',
    description: 'ใครมาถึงวงช้าที่สุดวันนี้ ดื่มตามเพื่อนให้ทันเดี๋ยวนี้!',
  },
  {
    key: 'earliest',
    badgeLabel: 'มาถึงวงเร็วสุด',
    title: 'รางวัลคนตรงเวลา',
    target: 'คนมาถึงเร็วสุด',
    description: 'ใครมาถึงวงเร็วที่สุดวันนี้ ดื่มเปิดฟลอร์ฉลองความตรงเวลาเลย!',
  },
  {
    key: 'nearest',
    badgeLabel: 'เดินทางใกล้สุด',
    title: 'สายใกล้บ้านรับไป',
    target: 'คนบ้านใกล้ที่สุด',
    description: 'ใครบ้านหรือที่พักใกล้วงนี้ที่สุด ดื่มแทนเพื่อนที่เดินทางไกลเลย!',
  },
  {
    key: 'farthest',
    badgeLabel: 'เดินทางไกลสุด',
    title: 'สายสู้ชีวิตมาไกล',
    target: 'คนเดินทางไกลสุด',
    description: 'ใครเดินทางมาไกลที่สุดวันนี้ ดื่มแก้เหนื่อยให้หายล้าเลย!',
  },
] as const;

const NICKNAME_LETTER_PAIRS: readonly [string, string][] = [
  ['ก', 'น'],
  ['ข', 'ค'],
  ['จ', 'ช'],
  ['ด', 'ต'],
  ['ท', 'ธ'],
  ['บ', 'ป'],
  ['พ', 'ฟ'],
  ['ม', 'ย'],
  ['ร', 'ล'],
  ['ว', 'ส'],
  ['ห', 'อ'],
];

const SEAT_OFFSET_VARIANTS = [
  {
    key: 'left-1',
    badgeLabel: 'ฝั่งซ้ายคนที่ 1',
    title: 'ส่งไม้ต่อคนข้างซ้าย!',
    target: 'คนฝั่งซ้ายของผู้จั่ว',
    description: 'เพื่อนที่นั่งติดฝั่งซ้ายของผู้จั่วรับบทลงโทษไปเลย ส่วนผู้จั่วรอด!',
  },
  {
    key: 'right-1',
    badgeLabel: 'ฝั่งขวาคนที่ 1',
    title: 'ส่งไม้ต่อคนข้างขวา!',
    target: 'คนฝั่งขวาของผู้จั่ว',
    description: 'เพื่อนที่นั่งติดฝั่งขวาของผู้จั่วรับบทลงโทษไปเลย ส่วนผู้จั่วรอด!',
  },
  {
    key: 'left-2',
    badgeLabel: 'ฝั่งซ้ายคนที่ 2',
    title: 'ชิ่งซ้ายข้ามหัว 2 ที่!',
    target: 'ฝั่งซ้ายคนที่ 2 (วนได้)',
    description: 'นับจากผู้จั่วไปทางซ้าย 2 คน (วนรอบโต๊ะได้) คนนั้นรับบทลงโทษไปเลย!',
  },
  {
    key: 'right-2',
    badgeLabel: 'ฝั่งขวาคนที่ 2',
    title: 'ชิ่งขวาข้ามหัว 2 ที่!',
    target: 'ฝั่งขวาคนที่ 2 (วนได้)',
    description: 'นับจากผู้จั่วไปทางขวา 2 คน (วนรอบโต๊ะได้) คนนั้นรับบทลงโทษไปเลย!',
  },
  {
    key: 'opposite',
    badgeLabel: 'คนนั่งตรงข้าม',
    title: 'ยิงตรงฝั่งตรงข้าม!',
    target: 'คนนั่งตรงข้ามผู้จั่ว',
    description: 'คนที่นั่งตรงข้ามกับผู้จั่วที่สุดตอนนี้ ยกแก้วรับไปเต็มๆ!',
  },
  {
    key: 'left-3',
    badgeLabel: 'ฝั่งซ้ายคนที่ 3',
    title: 'หมุนซ้ายคนที่ 3 โดน!',
    target: 'ฝั่งซ้ายคนที่ 3 (วนได้)',
    description: 'นับจากผู้จั่วไปทางซ้าย 3 คน (วนรอบวงได้) ตกที่ใครคนนั้นดื่ม!',
  },
] as const;

const ITEM_CHECK_VARIANTS = [
  { key: 'glasses', label: 'ใส่แว่นตา' },
  { key: 'watch', label: 'ใส่นาฬิกาข้อมือ' },
  { key: 'jewelry', label: 'ใส่แหวนหรือสร้อยคอ' },
  { key: 'sneakers', label: 'ใส่รองเท้าผ้าใบ' },
  { key: 'cash', label: 'มีแบงก์ 20 หรือ 50 ติดตัว' },
  { key: 'jeans', label: 'ใส่กางเกงยีนส์' },
  { key: 'charger', label: 'พกพาวเวอร์แบงก์หรือสายชาร์จ' },
  { key: 'balm', label: 'พกลิปมัน ยาดม หรือทิชชู่' },
  { key: 'earbuds', label: 'พกหูฟังติดตัวมาด้วย' },
  { key: 'nails', label: 'ใส่ต่างหูหรือทำเล็บ' },
] as const;

const REACTION_ACTION_VARIANTS = [
  {
    key: 'head',
    label: 'แตะหัวตัวเอง',
    desc: 'อ่านจบปุ๊บแตะหัวตัวเองทันที! ใครแตะช้าที่สุดในวงรับไปเลย!',
  },
  {
    key: 'hands-up',
    label: 'ชูมือขึ้นสองข้าง',
    desc: 'อ่านจบปุ๊บชูมือขึ้นสองข้างทันที! ใครยกช้าที่สุดในวงรับไปเลย!',
  },
  {
    key: 'nose',
    label: 'แตะจมูกตัวเอง',
    desc: 'อ่านจบปุ๊บเอานิ้วแตะจมูกตัวเองทันที! ใครแตะช้าที่สุดในวงดื่ม!',
  },
  {
    key: 'thumb-table',
    label: 'วางนิ้วโป้งบนโต๊ะ',
    desc: 'อ่านจบปุ๊บวางนิ้วโป้งลงบนโต๊ะทันที! ใครวางช้าที่สุดในวงดื่ม!',
  },
  {
    key: 'mini-heart',
    label: 'ทำท่ามินิฮาร์ท',
    desc: 'อ่านจบปุ๊บส่งมินิฮาร์ทให้เพื่อนทันที! ใครทำช้าที่สุดในวงดื่ม!',
  },
  {
    key: 'cross-arms',
    label: 'กอดอกทันที',
    desc: 'อ่านจบปุ๊บกอดอกทันที! ใครกอดอกช้าที่สุดในวงรับไปเลย!',
  },
] as const;

const THIS_OR_THAT_VARIANTS = [
  { key: 'dog-cat', a: 'ทีมหมา 🐶', b: 'ทีมแมว 🐱' },
  { key: 'sea-mountain', a: 'ทะเล 🏖️', b: 'ภูเขา ⛰️' },
  { key: 'shabu-mookata', a: 'ชาบู 🍲', b: 'หมูกระทะ 🥓' },
  { key: 'early-night', a: 'สายตื่นเช้า ☀️', b: 'สายนอนดึก 🌙' },
  { key: 'beer-liquor', a: 'สายเบียร์ 🍺', b: 'สายเหล้า/ช็อต 🥃' },
  { key: 'sweet', a: 'หวานน้อย', b: 'หวานปกติ/หวานเจี๊ยบ' },
  { key: 'out-home', a: 'เที่ยวกลางคืน', b: 'นอนอยู่บ้าน' },
  { key: 'ac-fan', a: 'แอร์ห่มผ้า ❄️', b: 'พัดลมจ่อหน้า 💨' },
  { key: 'chat-call', a: 'สายพิมพ์แชท 💬', b: 'สายโทรคุย 📞' },
  { key: 'spicy', a: 'กินเผ็ดจัด 🌶️', b: 'ไม่กินเผ็ด 🥛' },
] as const;

const MOST_LIKELY_VOTE_VARIANTS = [
  { key: 'talkative', label: 'เมาแล้วพูดไม่หยุด' },
  { key: 'text-ex', label: 'มีโอกาสทักหาแฟนเก่าคืนนี้สุด' },
  { key: 'sleep-first', label: 'หลับคาโต๊ะเป็นคนแรก' },
  { key: 'big-spender', label: 'เปย์เพื่อนเก่งสุดเวลาตึงๆ' },
  { key: 'late-replier', label: 'ดองแชทเก่งที่สุดในกลุ่ม' },
  { key: 'story-spam', label: 'ลงสตอรี่เยอะสุดคืนนี้' },
  { key: 'no-home', label: 'กลับบ้านยากสุด (ไม่ยอมเลิก)' },
  { key: 'clingy', label: 'ขี้อ้อนสุดเวลาเริ่มเมา' },
  { key: 'bad-liar', label: 'โกหกไม่เนียนที่สุดในวง' },
  { key: 'afterparty', label: 'ตัวตั้งตัวตีชวนต่อร้านที่ 2' },
] as const;

const MYSTERY_BOX_VARIANTS = [
  {
    key: 'lucky-pass',
    badgeLabel: 'รอดฟรี! (Lucky Pass)',
    title: 'กล่องทอง! รอดฟรีทั้งตา',
    target: 'ผู้จั่วรอดฟรี 🎉',
    description: 'ดวงดีจัด! เปิดได้กล่องทอง รอบนี้ไม่ต้องดื่มเลย ส่งไม้ต่อให้คนถัดไปได้เลย!',
    penaltyOverride: 'รอดฟรี! ไม่ต้องดื่ม 🎉',
  },
  {
    key: 'gift-one',
    badgeLabel: 'แจกให้เพื่อน 1 คน',
    title: 'สิทธิ์แจกดื่ม 1 คน!',
    target: 'ผู้จั่วเลือกเพื่อน 1 คน',
    description: 'ดวงดีมาก! ผู้จั่วไม่ต้องดื่มเอง เลือกส่งบทลงโทษรอบนี้ให้เพื่อนคนไหนก็ได้ 1 คน!',
  },
  {
    key: 'share-buddy',
    badgeLabel: 'ชวนเพื่อนดื่มคู่',
    title: 'กล่องคู่หูชนแก้ว!',
    target: 'ผู้จั่ว + เพื่อน 1 คน',
    description: 'สุ่มได้กล่องแชร์แก้ว! ผู้จั่วเลือกเพื่อน 1 คนมาชนแก้วแล้วดื่มพร้อมกัน!',
  },
  {
    key: 'opposite-hit',
    badgeLabel: 'ชิ่งคนนั่งตรงข้าม',
    title: 'กล่องเด้งใส่ฝั่งตรงข้าม!',
    target: 'คนนั่งตรงข้ามผู้จั่ว',
    description: 'ผู้จั่วรอดหวุดหวิด! บทลงโทษเด้งไปโดนคนที่นั่งตรงข้ามผู้จั่วแทนเต็มๆ!',
  },
  {
    key: 'cheers-all',
    badgeLabel: 'ชนแก้วทั้งวง!',
    title: 'แจ็กพอตชนแก้วทั้งโต๊ะ!',
    target: 'ทุกคนในวง',
    description: 'ไม่มีใครรอดและไม่มีใครเหงา! ทุกคนยกแก้วชนกันแล้วดื่มพร้อมกันทั้งวง!',
  },
  {
    key: 'rps-right',
    badgeLabel: 'เป่ายิ้งฉุบกับฝั่งขวา',
    title: 'กล่องท้าดวลฝั่งขวา!',
    target: 'ผู้จั่ว vs คนฝั่งขวา',
    description: 'ท้าคนฝั่งขวาเป่ายิ้งฉุบ 1 ตาตัดสิน ใครแพ้รับบทลงโทษรอบนี้ไปเลย!',
  },
] as const;

const FORBIDDEN_WORD_VARIANTS = [
  { key: 'mai', words: '"ไม่" / "ไม่ได้"' },
  { key: 'chai', words: '"ใช่" / "เออ"' },
  { key: 'jing', words: '"จริง" / "จริงดิ"' },
  { key: 'diew', words: '"เดี๋ยว" / "แป๊บ"' },
  { key: 'hey', words: '"เห้ย" / "เชี่ย"' },
  { key: 'ok', words: '"โอเค" / "ได้"' },
] as const;

const VOICE_CURSE_VARIANTS = [
  {
    key: 'whisper',
    badgeLabel: 'พูดกระซิบ 3 ตา',
    title: 'โหมดกระซิบเบาๆ',
    description: 'ต้องพูดด้วยเสียงกระซิบทุกประโยค 3 ตา เผลอพูดเสียงดังปกติเมื่อไรดื่มทันที!',
  },
  {
    key: 'cute-voice',
    badgeLabel: 'เสียงสอง / เสียงแบ๊ว',
    title: 'โหมดเสียงสอง 3 ตา',
    description: 'ต้องดัดเสียงสองหรือเสียงแบ๊วทุกครั้งที่พูด 3 ตา หลุดเสียงจริงเมื่อไรดื่ม!',
  },
  {
    key: 'accent',
    badgeLabel: 'พูดสำเนียงพิเศษ',
    title: 'โหมดอินเตอร์ / ท้องถิ่น',
    description: 'ต้องพูดไทยสำเนียงต่างชาติหรือสำเนียงท้องถิ่น 3 ตา หลุดสำเนียงปกติเมื่อไรดื่ม!',
  },
  {
    key: 'slow-mo',
    badgeLabel: 'พูดช้าสโลว์โมชัน',
    title: 'โหมดสโลว์โมชัน 3 ตา',
    description: 'ต้องพูดช้าๆ ยานๆ เหมือนภาพสโลว์โมชัน 3 ตา พูดเร็วปกติเมื่อไรดื่มทันที!',
  },
  {
    key: 'no-question',
    badgeLabel: 'ห้ามพูดประโยคคำถาม',
    title: 'ห้ามตั้งคำถาม 3 ตา',
    description: 'ห้ามพูดประโยคคำถามทุกชนิด (เช่น เหรอ? ไหม? อะไร?) 3 ตา เผลอถามเมื่อไรดื่ม!',
  },
] as const;

const DRINK_RITUAL_VARIANTS = [
  {
    key: 'pinky',
    badgeLabel: 'ชูนิ้วก้อยตอนดื่ม',
    title: 'ผู้ดีชูนิ้วก้อย 3 ตา',
    description: 'ทุกครั้งที่ยกแก้วดื่ม ต้องกระดกนิ้วก้อยขึ้นด้วย 3 ตา ลืมชูเมื่อไรดื่มเพิ่ม!',
  },
  {
    key: 'knock-table',
    badgeLabel: 'เคาะโต๊ะก่อนดื่ม',
    title: 'เคาะโต๊ะเปิดทาง 3 ตา',
    description: 'ก่อนยกแก้วดื่มทุกครั้ง ต้องเอาแก้วเคาะโต๊ะเบาๆ 1 ที (3 ตา) ลืมเคาะดื่มเพิ่ม!',
  },
  {
    key: 'say-cheers',
    badgeLabel: 'พูด "เชียร์!" ก่อนดื่ม',
    title: 'ตะโกน "เชียร์!" 3 ตา',
    description: 'ก่อนดื่มทุกครั้งต้องพูดคำว่า "เชียร์!" ดังๆ 3 ตา ลืมพูดเมื่อไรดื่มเพิ่ม!',
  },
  {
    key: 'close-eyes',
    badgeLabel: 'หลับตาตอนดื่ม',
    title: 'หลับตาซึมซับรสชาติ',
    description: 'ทุกครั้งที่ยกดื่มต้องหลับตาไปด้วย 3 ตา เผลอลืมตาตอนดื่มโดนเพิ่มทันที!',
  },
  {
    key: 'no-pointing',
    badgeLabel: 'ห้ามใช้นิ้วชี้ใคร',
    title: 'ห้ามชี้นิ้ว 3 ตา',
    description: 'ห้ามใช้นิ้วชี้หน้าใครหรือชี้อะไรทั้งสิ้น 3 ตา เผลอชี้เมื่อไรดื่มทันที!',
  },
] as const;

const DUEL_CATEGORY_VARIANTS = [
  { key: 'food', label: 'เมนูอาหารตามสั่ง' },
  { key: 'animals', label: 'ชื่อสัตว์ 4 ขา' },
  { key: 'countries', label: 'ชื่อประเทศทั่วโลก' },
  { key: 'fruits', label: 'ชื่อผลไม้' },
  { key: 'artists', label: 'ชื่อนักร้อง / วงดนตรี' },
  { key: 'movies', label: 'ชื่อหนังหรือซีรีส์' },
  { key: 'apps', label: 'ชื่อแอปในมือถือ' },
  { key: 'snacks', label: 'ชื่อขนมในร้านสะดวกซื้อ' },
  { key: 'sports', label: 'ชื่อกีฬา' },
  { key: 'brands', label: 'ชื่อยี่ห้อรถ / มอเตอร์ไซค์' },
] as const;

const DUEL_START_LETTERS: readonly string[] = [
  'ก',
  'ข',
  'ค',
  'จ',
  'ช',
  'ต',
  'น',
  'บ',
  'ป',
  'พ',
  'ม',
  'ร',
  'ล',
  'ส',
  'ห',
];

const TONGUE_TWISTER_VARIANTS = [
  { key: 'ranong', text: 'ระนอง ระยอง ยะลา (พูดวน 3 รอบ)' },
  { key: 'giant', text: 'ยักษ์ใหญ่ไล่ยักษ์เล็ก ยักษ์เล็กไล่ยักษ์ใหญ่ (2 รอบ)' },
  { key: 'bowl', text: 'ชามเขียวคว่ำเช้า ชามขาวคว่ำค่ำ (2 รอบ)' },
  { key: 'taro', text: 'กินมันติดเหงือก กินเผือกติดฟัน (2 รอบ)' },
  { key: 'soldier', text: 'ท ทหารอดทน ถือปืนแบกปูนไปโบกตึก (2 รอบ)' },
] as const;

const CHAOS_DICE_VARIANTS = [
  {
    face: 1,
    badgeLabel: 'แต้ม 1 · แจกเพื่อน 1 คน',
    title: 'ลูกเต๋าออก 1 — แจกได้!',
    target: 'ผู้จั่วเลือกเพื่อน 1 คน',
    description: 'ทอยได้แต้ม 1! ผู้จั่วรอดและเลือกแจกบทลงโทษให้เพื่อน 1 คนได้เลย!',
  },
  {
    face: 2,
    badgeLabel: 'แต้ม 2 · ฝั่งซ้ายโดน',
    title: 'ลูกเต๋าออก 2 — ฝั่งซ้าย!',
    target: 'คนฝั่งซ้ายของผู้จั่ว',
    description: 'ทอยได้แต้ม 2! เพื่อนฝั่งซ้ายของผู้จั่วรับบทลงโทษไปเลย!',
  },
  {
    face: 3,
    badgeLabel: 'แต้ม 3 · ฝั่งขวาโดน',
    title: 'ลูกเต๋าออก 3 — ฝั่งขวา!',
    target: 'คนฝั่งขวาของผู้จั่ว',
    description: 'ทอยได้แต้ม 3! เพื่อนฝั่งขวาของผู้จั่วรับบทลงโทษไปเลย!',
  },
  {
    face: 4,
    badgeLabel: 'แต้ม 4 · ตรงข้ามโดน',
    title: 'ลูกเต๋าออก 4 — ตรงข้าม!',
    target: 'คนนั่งตรงข้ามผู้จั่ว',
    description: 'ทอยได้แต้ม 4! คนที่นั่งตรงข้ามกับผู้จั่วรับบทลงโทษไปเลย!',
  },
  {
    face: 5,
    badgeLabel: 'แต้ม 5 · ดื่มคู่ 1 คน',
    title: 'ลูกเต๋าออก 5 — หาคู่ดื่ม!',
    target: 'ผู้จั่ว + เพื่อน 1 คน',
    description: 'ทอยได้แต้ม 5! ผู้จั่วเลือกเพื่อน 1 คนมาชนแก้วแล้วดื่มพร้อมกัน!',
  },
  {
    face: 6,
    badgeLabel: 'แต้ม 6 · ชนแก้วทั้งวง!',
    title: 'ลูกเต๋าออก 6 — แจ็กพอต!',
    target: 'ทุกคนในวง',
    description: 'ทอยได้แต้ม 6 แจ็กพอต! ทุกคนในวงชนแก้วแล้วยกดื่มพร้อมกันเลย!',
  },
] as const;

const SEAT_SHUFFLE_VARIANTS = [
  {
    key: 'shift-left',
    badgeLabel: 'ย้ายไปฝั่งซ้าย 1 ที่',
    title: 'ขยับเก้าอี้วนซ้าย!',
    description: 'ทุกคนลุกย้ายไปนั่งที่คนฝั่งซ้าย 1 ตำแหน่งทันที! ใครย้ายนั่งช้าสุดดื่ม!',
  },
  {
    key: 'shift-right',
    badgeLabel: 'ย้ายไปฝั่งขวา 1 ที่',
    title: 'ขยับเก้าอี้วนขวา!',
    description: 'ทุกคนลุกย้ายไปนั่งที่คนฝั่งขวา 1 ตำแหน่งทันที! ใครย้ายนั่งช้าสุดดื่ม!',
  },
  {
    key: 'swap-opposite',
    badgeLabel: 'สลับที่ฝั่งตรงข้าม',
    title: 'สลับเก้าอี้ข้ามฝั่ง!',
    description: 'จับคู่สลับที่นั่งกับคนฝั่งตรงข้ามทันที! คู่ไหนสลับช้าสุดดื่มคู่!',
  },
] as const;

const BOMB_TOPIC_VARIANTS = [
  { key: 'provinces', label: 'ชื่อจังหวัดในไทย' },
  { key: 'streetfood', label: 'เมนูสตรีทฟู้ด / ข้าวแกง' },
  { key: 'songs', label: 'ชื่อเพลงหรือนักร้องไทย' },
  { key: 'asia', label: 'ชื่อประเทศในเอเชีย' },
  { key: 'table-items', label: 'สิ่งของที่มองเห็นรอบตัวตอนนี้' },
  { key: 'drinks', label: 'ชื่อเครื่องดื่ม (มีหรือไม่มีแอลฯ ก็ได้)' },
] as const;

const CHAOS_TWIST_VARIANTS = [
  {
    key: 'reverse-turn',
    badgeLabel: 'สลับทิศวนตา!',
    title: 'กลับทิศทางทั้งวง!',
    target: 'ทุกคนในวง',
    description: 'เปลี่ยนทิศการวนตาจั่วการ์ดทันที (ซ้ายเป็นขวา / ขวาเป็นซ้าย) รอบนี้รอดฟรีทั้งวง!',
    penaltyOverride: 'สลับทิศวนตา (รอดฟรี! 🔄)',
  },
  {
    key: 'water-break',
    badgeLabel: 'พักยกดื่มน้ำเปล่า',
    title: 'เช็กพอยต์เติมน้ำเปล่า!',
    target: 'ทุกคนในวง',
    description: 'พักยกสายแข็งแป๊บ! ทุกคนชนแก้วน้ำเปล่าหรือน้ำตามคนละ 1 อึกใหญ่เพื่อลุยต่อ!',
    penaltyOverride: 'ดื่มน้ำเปล่า 1 อึกใหญ่ 💧',
  },
  {
    key: 'mini-rule',
    badgeLabel: 'ตั้งกฎฮาๆ 1 รอบ',
    title: 'ผู้จั่วตั้งกฎเอง 1 รอบ!',
    target: 'ทุกคนในวง (1 รอบ)',
    description: 'ผู้จั่วตั้งกฎสนุกๆ 1 ข้อ (เช่น ห้ามวางศอกบนโต๊ะ) ใช้จนครบ 1 รอบ ใครพลาดดื่ม!',
  },
  {
    key: 'pair-cheers',
    badgeLabel: 'จับคู่เพื่อนชนแก้ว',
    title: 'จับคู่ชนแก้วสุ่ม!',
    target: 'เพื่อน 2 คนที่ผู้จั่วเลือก',
    description: 'ผู้จั่วเลือกเพื่อน 2 คนในวงให้ชนแก้วดื่มพร้อมกัน (ผู้จั่วเลือกไม่ดื่มเองได้!)',
  },
  {
    key: 'split-sips',
    badgeLabel: 'แจกอึกกระจาย',
    title: 'ผู้จั่วแจกดื่มอิสระ!',
    target: 'ผู้จั่วเลือกแจกใครก็ได้',
    description: 'ผู้จั่วได้สิทธิ์แจกบทลงโทษรอบนี้ให้เพื่อน 1 คน หรือแบ่งให้ 2 คนคนละครึ่งได้เลย!',
  },
] as const;

/**
 * Generates a fresh randomized condition for cards that have a `dynamicRule`.
 * Pass `previousRoll` when re-rolling so the new condition is guaranteed to differ.
 */
export function rollDynamicCardCondition(
  card: Pick<BlackoutCard, 'dynamicRule'>,
  rng: () => number = Math.random,
  previousRoll?: BlackoutDynamicRoll,
): BlackoutDynamicRoll | undefined {
  if (!card.dynamicRule) return undefined;

  switch (card.dynamicRule) {
    case 'shirt_color': {
      const avoidIdx =
        previousRoll?.rule === 'shirt_color'
          ? SHIRT_COLOR_OPTIONS.findIndex((o) => o.key === previousRoll.variantKey)
          : -1;
      const option = SHIRT_COLOR_OPTIONS[pickUnbiasedIndex(SHIRT_COLOR_OPTIONS.length, rng, avoidIdx)];
      return {
        rule: 'shirt_color',
        variantKey: option.key,
        badgeLabel: option.label,
        swatchHex: option.swatchHex,
        swatchPattern: option.swatchPattern,
        title: option.isPattern ? 'แก๊งเสื้อมีลายโดน!' : `แก๊งเสื้อ${option.label}โดน!`,
        target: option.isPattern ? 'คนใส่เสื้อมีลาย / สกรีน' : `คนใส่เสื้อ${option.label}`,
        description: option.isPattern
          ? 'ทุกคนที่ใส่เสื้อมีลาย ลายทาง หรือสกรีนใหญ่ๆ ชนแก้วแล้วดื่มพร้อมกัน! (ถ้าไม่มีใครใส่ กดสุ่มสีใหม่ได้)'
          : `ทุกคนที่ใส่เสื้อ${option.label}วันนี้ ชนแก้วแล้วดื่มพร้อมกัน! (ถ้าไม่มีใครใส่ กดสุ่มสีใหม่ได้)`,
      };
    }

    case 'battery_closest': {
      const avoidIdx =
        previousRoll?.rule === 'battery_closest' && typeof previousRoll.rolledNumber === 'number'
          ? previousRoll.rolledNumber - 1
          : -1;
      const targetPercent = pickUnbiasedIndex(100, rng, avoidIdx) + 1;
      return {
        rule: 'battery_closest',
        variantKey: `battery-${targetPercent}`,
        badgeLabel: `${targetPercent}%`,
        rolledNumber: targetPercent,
        title: `แบตใกล้ ${targetPercent}% สุดโดน!`,
        target: `คนแบตใกล้ ${targetPercent}% ที่สุด`,
        description: `เช็กแบตมือถือทั้งวง! ใครเปอร์เซ็นต์แบตใกล้ ${targetPercent}% ที่สุด (ห่างน้อยสุด) รับไปเลย (ถ้าห่างเท่ากันดื่มคู่)`,
      };
    }

    case 'age_random': {
      const avoidIdx =
        previousRoll?.rule === 'age_random'
          ? AGE_VARIANT_KEYS.findIndex((k) => k === previousRoll.variantKey)
          : -1;
      const variant = AGE_VARIANT_KEYS[pickUnbiasedIndex(AGE_VARIANT_KEYS.length, rng, avoidIdx)];

      if (variant === 'older_than_drawer') {
        return {
          rule: 'age_random',
          variantKey: variant,
          badgeLabel: 'อายุมากกว่าผู้จั่ว',
          title: 'รุ่นพี่โดนก่อน!',
          target: 'คนอายุมากกว่าผู้จั่ว',
          description:
            'ทุกคนที่อายุมากกว่าผู้จั่วดื่มพร้อมกัน! (ปีเท่ากันดูเดือน/วันเกิด · ถ้าไม่มีใครมากกว่า ผู้จั่วดื่มเอง)',
        };
      }
      if (variant === 'younger_than_drawer') {
        return {
          rule: 'age_random',
          variantKey: variant,
          badgeLabel: 'อายุน้อยกว่าผู้จั่ว',
          title: 'รุ่นน้องรับไป!',
          target: 'คนอายุน้อยกว่าผู้จั่ว',
          description:
            'ทุกคนที่อายุน้อยกว่าผู้จั่วดื่มพร้อมกัน! (ปีเท่ากันดูเดือน/วันเกิด · ถ้าไม่มีใครน้อยกว่า ผู้จั่วดื่มเอง)',
        };
      }
      if (variant === 'closest_age_to_drawer') {
        return {
          rule: 'age_random',
          variantKey: variant,
          badgeLabel: 'อายุใกล้ผู้จั่วสุด',
          title: 'คู่หูวัยใกล้กัน',
          target: 'คนอายุใกล้ผู้จั่วที่สุด',
          description:
            'ใครวัน/เดือน/ปีเกิดใกล้กับผู้จั่วที่สุด 1 คน ชนแก้วแล้วดื่มคู่กับผู้จั่วเลย!',
        };
      }
      if (variant === 'birthday_day_closest') {
        const day = pickUnbiasedIndex(31, rng) + 1;
        return {
          rule: 'age_random',
          variantKey: variant,
          badgeLabel: `วันเกิดใกล้เลข ${day}`,
          rolledNumber: day,
          title: `เกิดใกล้วันที่ ${day} โดน!`,
          target: `คนเกิดใกล้วันที่ ${day} ที่สุด`,
          description: `สุ่มได้วันที่ ${day}! เช็กวันที่เกิดทั้งวง (1–31) ใครเกิดวันที่ใกล้เลข ${day} ที่สุดรับไปเลย (ห่างเท่ากันดื่มคู่)`,
        };
      }

      const monthIdx = pickUnbiasedIndex(THAI_MONTHS.length, rng);
      const monthName = THAI_MONTHS[monthIdx];
      return {
        rule: 'age_random',
        variantKey: variant,
        badgeLabel: `เกิดเดือน${monthName}`,
        rolledNumber: monthIdx + 1,
        title: `แก๊งเดือน${monthName}`,
        target: `คนเกิดเดือน${monthName} (หรือใกล้สุด)`,
        description: `สุ่มได้เดือน${monthName}! ใครเกิดเดือนนี้ดื่มเลย ถ้าไม่มีใครตรง เอาคนที่เดือนเกิดใกล้เดือน${monthName}ที่สุดดื่ม!`,
      };
    }

    case 'relationship_status': {
      const avoidIdx =
        previousRoll?.rule === 'relationship_status'
          ? RELATIONSHIP_VARIANTS.findIndex((v) => v.key === previousRoll.variantKey)
          : -1;
      const chosen =
        RELATIONSHIP_VARIANTS[pickUnbiasedIndex(RELATIONSHIP_VARIANTS.length, rng, avoidIdx)];
      return {
        rule: 'relationship_status',
        variantKey: chosen.key,
        badgeLabel: chosen.badgeLabel,
        title: chosen.title,
        target: chosen.target,
        description: chosen.description,
      };
    }

    case 'arrival_distance': {
      const avoidIdx =
        previousRoll?.rule === 'arrival_distance'
          ? ARRIVAL_VARIANTS.findIndex((v) => v.key === previousRoll.variantKey)
          : -1;
      const chosen = ARRIVAL_VARIANTS[pickUnbiasedIndex(ARRIVAL_VARIANTS.length, rng, avoidIdx)];
      return {
        rule: 'arrival_distance',
        variantKey: chosen.key,
        badgeLabel: chosen.badgeLabel,
        title: chosen.title,
        target: chosen.target,
        description: chosen.description,
      };
    }

    case 'nickname_letter': {
      const avoidIdx =
        previousRoll?.rule === 'nickname_letter'
          ? NICKNAME_LETTER_PAIRS.findIndex(([a, b]) => `${a}-${b}` === previousRoll.variantKey)
          : -1;
      const [a, b] =
        NICKNAME_LETTER_PAIRS[pickUnbiasedIndex(NICKNAME_LETTER_PAIRS.length, rng, avoidIdx)];
      return {
        rule: 'nickname_letter',
        variantKey: `${a}-${b}`,
        badgeLabel: `อักษร ${a} / ${b}`,
        title: `ชื่อเล่นขึ้นต้น "${a}" หรือ "${b}" โดน!`,
        target: `ชื่อเล่นขึ้นต้น ${a} หรือ ${b}`,
        description: `ใครชื่อเล่นขึ้นต้นด้วยตัวอักษร "${a}" หรือ "${b}" ยกแก้วดื่มพร้อมกัน! (ถ้าไม่มีใครตรง กดสุ่มตัวอักษรใหม่ได้)`,
      };
    }

    case 'phone_last_digit': {
      const avoidIdx =
        previousRoll?.rule === 'phone_last_digit' && typeof previousRoll.rolledNumber === 'number'
          ? previousRoll.rolledNumber
          : -1;
      const digit = pickUnbiasedIndex(10, rng, avoidIdx);
      return {
        rule: 'phone_last_digit',
        variantKey: `digit-${digit}`,
        badgeLabel: `เลขท้าย ${digit}`,
        rolledNumber: digit,
        title: `หวยเลขท้าย ${digit} ออกแล้ว!`,
        target: `เลขท้ายเบอร์ตรง/ใกล้ ${digit}`,
        description: `เช็กเลขตัวสุดท้ายของเบอร์มือถือ! ใครตรงเลข ${digit} ดื่มเลย ถ้าไม่มีใครตรง เอาคนที่เลขท้ายใกล้ ${digit} ที่สุดดื่ม!`,
      };
    }

    case 'chat_minute_closest': {
      const avoidIdx =
        previousRoll?.rule === 'chat_minute_closest' &&
        typeof previousRoll.rolledNumber === 'number'
          ? previousRoll.rolledNumber
          : -1;
      const minute = pickUnbiasedIndex(60, rng, avoidIdx);
      const formatted = String(minute).padStart(2, '0');
      return {
        rule: 'chat_minute_closest',
        variantKey: `min-${formatted}`,
        badgeLabel: `นาที :${formatted}`,
        rolledNumber: minute,
        title: `แชทล่าสุดใกล้นาที :${formatted} โดน!`,
        target: `นาทีแชทใกล้ :${formatted} ที่สุด`,
        description: `เปิดดูเวลาแชทล่าสุดใน LINE หรือ IG! ใครตัวเลขนาทีใกล้ :${formatted} ที่สุดรับไปเลย (ห่างเท่ากันดื่มคู่)`,
      };
    }

    case 'seat_offset': {
      const avoidIdx =
        previousRoll?.rule === 'seat_offset'
          ? SEAT_OFFSET_VARIANTS.findIndex((v) => v.key === previousRoll.variantKey)
          : -1;
      const chosen =
        SEAT_OFFSET_VARIANTS[pickUnbiasedIndex(SEAT_OFFSET_VARIANTS.length, rng, avoidIdx)];
      return {
        rule: 'seat_offset',
        variantKey: chosen.key,
        badgeLabel: chosen.badgeLabel,
        title: chosen.title,
        target: chosen.target,
        description: chosen.description,
      };
    }

    case 'item_check': {
      const avoidIdx =
        previousRoll?.rule === 'item_check'
          ? ITEM_CHECK_VARIANTS.findIndex((v) => v.key === previousRoll.variantKey)
          : -1;
      const chosen =
        ITEM_CHECK_VARIANTS[pickUnbiasedIndex(ITEM_CHECK_VARIANTS.length, rng, avoidIdx)];
      return {
        rule: 'item_check',
        variantKey: chosen.key,
        badgeLabel: chosen.label,
        title: `ใคร${chosen.label}โดน!`,
        target: `คนที่${chosen.label}`,
        description: `เช็กรอบวง! ทุกคนที่${chosen.label}อยู่ในตอนนี้ ชนแก้วแล้วดื่มพร้อมกัน! (ถ้าไม่มีใครตรง กดสุ่มของใหม่ได้)`,
      };
    }

    case 'finger_target': {
      const avoidIdx =
        previousRoll?.rule === 'finger_target' && typeof previousRoll.rolledNumber === 'number'
          ? previousRoll.rolledNumber - 1
          : -1;
      const targetFingers = pickUnbiasedIndex(5, rng, avoidIdx) + 1;
      return {
        rule: 'finger_target',
        variantKey: `finger-${targetFingers}`,
        badgeLabel: `เลขต้องห้าม ${targetFingers} นิ้ว`,
        rolledNumber: targetFingers,
        title: `ห้ามชู ${targetFingers} นิ้ว!`,
        target: `คนที่ชูตรงเลข ${targetFingers}`,
        description: `นับ 1-2-3 ทุกคนชูนิ้ว 1–5 พร้อมกัน! ใครชูตรงกับเลขสุ่ม ${targetFingers} นิ้วดื่มทันที คนอื่นรอดฟรี!`,
      };
    }

    case 'reaction_action': {
      const avoidIdx =
        previousRoll?.rule === 'reaction_action'
          ? REACTION_ACTION_VARIANTS.findIndex((v) => v.key === previousRoll.variantKey)
          : -1;
      const chosen =
        REACTION_ACTION_VARIANTS[
          pickUnbiasedIndex(REACTION_ACTION_VARIANTS.length, rng, avoidIdx)
        ];
      return {
        rule: 'reaction_action',
        variantKey: chosen.key,
        badgeLabel: chosen.label,
        title: `${chosen.label}ช้าสุดโดน!`,
        target: 'คนทำช้าที่สุดในวง',
        description: chosen.desc,
      };
    }

    case 'this_or_that': {
      const avoidIdx =
        previousRoll?.rule === 'this_or_that'
          ? THIS_OR_THAT_VARIANTS.findIndex((v) => v.key === previousRoll.variantKey)
          : -1;
      const chosen =
        THIS_OR_THAT_VARIANTS[pickUnbiasedIndex(THIS_OR_THAT_VARIANTS.length, rng, avoidIdx)];
      return {
        rule: 'this_or_that',
        variantKey: chosen.key,
        badgeLabel: `${chosen.a} vs ${chosen.b}`,
        title: `${chosen.a} หรือ ${chosen.b}?`,
        target: 'ฝั่งเสียงข้างน้อยดื่ม',
        description: `นับ 1-2-3 ชู 1 นิ้วเลือก "${chosen.a}" หรือ 2 นิ้วเลือก "${chosen.b}" ฝั่งเสียงข้างน้อยดื่ม! (เท่ากันดื่มทั้งวง)`,
      };
    }

    case 'most_likely_vote': {
      const avoidIdx =
        previousRoll?.rule === 'most_likely_vote'
          ? MOST_LIKELY_VOTE_VARIANTS.findIndex((v) => v.key === previousRoll.variantKey)
          : -1;
      const chosen =
        MOST_LIKELY_VOTE_VARIANTS[
          pickUnbiasedIndex(MOST_LIKELY_VOTE_VARIANTS.length, rng, avoidIdx)
        ];
      return {
        rule: 'most_likely_vote',
        variantKey: chosen.key,
        badgeLabel: chosen.label,
        title: `ใคร${chosen.label}?`,
        target: 'คนที่โดนชี้เยอะสุด',
        description: `นับ 1-2-3 ชี้พร้อมกันว่าใคร "${chosen.label}" มากที่สุดในวง! คนที่โดนชี้เยอะสุดรับไปเลย!`,
      };
    }

    case 'mystery_box': {
      const avoidIdx =
        previousRoll?.rule === 'mystery_box'
          ? MYSTERY_BOX_VARIANTS.findIndex((v) => v.key === previousRoll.variantKey)
          : -1;
      const chosen =
        MYSTERY_BOX_VARIANTS[pickUnbiasedIndex(MYSTERY_BOX_VARIANTS.length, rng, avoidIdx)];
      return {
        rule: 'mystery_box',
        variantKey: chosen.key,
        badgeLabel: chosen.badgeLabel,
        penaltyOverride: 'penaltyOverride' in chosen ? chosen.penaltyOverride : undefined,
        title: chosen.title,
        target: chosen.target,
        description: chosen.description,
      };
    }

    case 'forbidden_word': {
      const avoidIdx =
        previousRoll?.rule === 'forbidden_word'
          ? FORBIDDEN_WORD_VARIANTS.findIndex((v) => v.key === previousRoll.variantKey)
          : -1;
      const chosen =
        FORBIDDEN_WORD_VARIANTS[
          pickUnbiasedIndex(FORBIDDEN_WORD_VARIANTS.length, rng, avoidIdx)
        ];
      return {
        rule: 'forbidden_word',
        variantKey: chosen.key,
        badgeLabel: `ห้ามพูด ${chosen.words}`,
        title: `งดพูด ${chosen.words}`,
        target: 'ผู้จั่ว (3 ตา)',
        description: `ห้ามพูดคำว่า ${chosen.words} เป็นเวลา 3 ตา เพื่อนหลอกถามได้เต็มที่ หลุดปากเมื่อไรดื่มทันที!`,
      };
    }

    case 'voice_curse': {
      const avoidIdx =
        previousRoll?.rule === 'voice_curse'
          ? VOICE_CURSE_VARIANTS.findIndex((v) => v.key === previousRoll.variantKey)
          : -1;
      const chosen =
        VOICE_CURSE_VARIANTS[pickUnbiasedIndex(VOICE_CURSE_VARIANTS.length, rng, avoidIdx)];
      return {
        rule: 'voice_curse',
        variantKey: chosen.key,
        badgeLabel: chosen.badgeLabel,
        title: chosen.title,
        target: 'ผู้จั่ว (3 ตา)',
        description: chosen.description,
      };
    }

    case 'drink_ritual': {
      const avoidIdx =
        previousRoll?.rule === 'drink_ritual'
          ? DRINK_RITUAL_VARIANTS.findIndex((v) => v.key === previousRoll.variantKey)
          : -1;
      const chosen =
        DRINK_RITUAL_VARIANTS[pickUnbiasedIndex(DRINK_RITUAL_VARIANTS.length, rng, avoidIdx)];
      return {
        rule: 'drink_ritual',
        variantKey: chosen.key,
        badgeLabel: chosen.badgeLabel,
        title: chosen.title,
        target: 'ผู้จั่ว (3 ตา)',
        description: chosen.description,
      };
    }

    case 'duel_category': {
      const avoidIdx =
        previousRoll?.rule === 'duel_category'
          ? DUEL_CATEGORY_VARIANTS.findIndex((v) => v.key === previousRoll.variantKey)
          : -1;
      const chosen =
        DUEL_CATEGORY_VARIANTS[pickUnbiasedIndex(DUEL_CATEGORY_VARIANTS.length, rng, avoidIdx)];
      return {
        rule: 'duel_category',
        variantKey: chosen.key,
        badgeLabel: `หมวด: ${chosen.label}`,
        title: `ดวล${chosen.label} 3 วิ`,
        target: 'เลือกเพื่อน 1 คน',
        description: `ท้าเพื่อน 1 คน สลับกันตอบคำในหมวด "${chosen.label}" ห้ามซ้ำ ใครคิดช้าเกิน 3 วิแพ้ดื่ม!`,
      };
    }

    case 'duel_starts_with': {
      const avoidIdx =
        previousRoll?.rule === 'duel_starts_with'
          ? DUEL_START_LETTERS.findIndex((l) => l === previousRoll.variantKey)
          : -1;
      const letter =
        DUEL_START_LETTERS[pickUnbiasedIndex(DUEL_START_LETTERS.length, rng, avoidIdx)];
      return {
        rule: 'duel_starts_with',
        variantKey: letter,
        badgeLabel: `ขึ้นต้นด้วย "${letter}"`,
        title: `ดวลคำขึ้นต้น "${letter}"`,
        target: 'เลือกเพื่อน 1 คน',
        description: `ท้าเพื่อน 1 คน สลับกันพูดคำอะไรก็ได้ที่ขึ้นต้นด้วยตัวอักษร "${letter}" ห้ามซ้ำ ชะงักเกิน 3 วิแพ้!`,
      };
    }

    case 'stopwatch_target': {
      const avoidIdx =
        previousRoll?.rule === 'stopwatch_target' && typeof previousRoll.rolledNumber === 'number'
          ? previousRoll.rolledNumber - 4
          : -1;
      const targetSec = pickUnbiasedIndex(7, rng, avoidIdx) + 4;
      return {
        rule: 'stopwatch_target',
        variantKey: `sec-${targetSec}`,
        badgeLabel: `เป้าหมาย ${targetSec}.00 วินาที`,
        rolledNumber: targetSec,
        title: `ดวลจับเวลา ${targetSec}.00 วิ!`,
        target: 'เลือกเพื่อน 1 คน',
        description: `เปิดนาฬิกาจับเวลามือถือแบบไม่มองจอ! แข่งกันกดหยุดให้ใกล้ ${targetSec}.00 วินาทีที่สุด ใครคลาดเคลื่อนกว่าแพ้ดื่ม!`,
      };
    }

    case 'tongue_twister': {
      const avoidIdx =
        previousRoll?.rule === 'tongue_twister'
          ? TONGUE_TWISTER_VARIANTS.findIndex((v) => v.key === previousRoll.variantKey)
          : -1;
      const chosen =
        TONGUE_TWISTER_VARIANTS[
          pickUnbiasedIndex(TONGUE_TWISTER_VARIANTS.length, rng, avoidIdx)
        ];
      return {
        rule: 'tongue_twister',
        variantKey: chosen.key,
        badgeLabel: 'พูดเร็วห้ามลิ้นพัน',
        title: 'ดวลพูดเร็วพันลิ้น!',
        target: 'เลือกเพื่อน 1 คน',
        description: `ท้าเพื่อน 1 คนแข่งกันพูด "${chosen.text}" ใครลิ้นพันหรือพูดช้ากว่าแพ้ดื่ม!`,
      };
    }

    case 'chaos_dice': {
      const avoidIdx =
        previousRoll?.rule === 'chaos_dice' && typeof previousRoll.rolledNumber === 'number'
          ? previousRoll.rolledNumber - 1
          : -1;
      const chosen =
        CHAOS_DICE_VARIANTS[pickUnbiasedIndex(CHAOS_DICE_VARIANTS.length, rng, avoidIdx)];
      return {
        rule: 'chaos_dice',
        variantKey: `dice-${chosen.face}`,
        badgeLabel: chosen.badgeLabel,
        rolledNumber: chosen.face,
        title: chosen.title,
        target: chosen.target,
        description: chosen.description,
      };
    }

    case 'seat_shuffle': {
      const avoidIdx =
        previousRoll?.rule === 'seat_shuffle'
          ? SEAT_SHUFFLE_VARIANTS.findIndex((v) => v.key === previousRoll.variantKey)
          : -1;
      const chosen =
        SEAT_SHUFFLE_VARIANTS[pickUnbiasedIndex(SEAT_SHUFFLE_VARIANTS.length, rng, avoidIdx)];
      return {
        rule: 'seat_shuffle',
        variantKey: chosen.key,
        badgeLabel: chosen.badgeLabel,
        title: chosen.title,
        target: 'ทุกคนในวง',
        description: chosen.description,
      };
    }

    case 'bomb_topic': {
      const avoidIdx =
        previousRoll?.rule === 'bomb_topic'
          ? BOMB_TOPIC_VARIANTS.findIndex((v) => v.key === previousRoll.variantKey)
          : -1;
      const chosen =
        BOMB_TOPIC_VARIANTS[pickUnbiasedIndex(BOMB_TOPIC_VARIANTS.length, rng, avoidIdx)];
      return {
        rule: 'bomb_topic',
        variantKey: chosen.key,
        badgeLabel: `หมวด: ${chosen.label}`,
        title: `ระเบิดหมวด${chosen.label}!`,
        target: 'ทุกคนในวง (วนซ้าย)',
        description: `วนซ้ายจากผู้จั่ว พูดคำในหมวด "${chosen.label}" ห้ามซ้ำ ใครคิดช้าเกิน 3 วิระเบิดลงดื่มทันที!`,
      };
    }

    case 'chaos_twist': {
      const avoidIdx =
        previousRoll?.rule === 'chaos_twist'
          ? CHAOS_TWIST_VARIANTS.findIndex((v) => v.key === previousRoll.variantKey)
          : -1;
      const chosen =
        CHAOS_TWIST_VARIANTS[pickUnbiasedIndex(CHAOS_TWIST_VARIANTS.length, rng, avoidIdx)];
      return {
        rule: 'chaos_twist',
        variantKey: chosen.key,
        badgeLabel: chosen.badgeLabel,
        penaltyOverride: 'penaltyOverride' in chosen ? chosen.penaltyOverride : undefined,
        title: chosen.title,
        target: chosen.target,
        description: chosen.description,
      };
    }
  }
}

/** Returns card title/target/description adapted for the current mode and optional dynamic roll */
export function resolveCardCopy(
  card: Pick<BlackoutCard, 'id' | 'title' | 'target' | 'description'>,
  intensity: BlackoutIntensity,
  dynamicRoll?: BlackoutDynamicRoll,
): { title: string; target?: string; description: string } {
  if (dynamicRoll) {
    return {
      title: dynamicRoll.title,
      target: dynamicRoll.target,
      description: dynamicRoll.description,
    };
  }
  if (intensity === 'shot') {
    const override = SHOT_CARD_COPY_OVERRIDES[card.id];
    if (override) return override;
  }
  return {
    title: card.title,
    target: card.target,
    description: card.description,
  };
}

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
  card: Pick<BlackoutCard, 'basePenalty' | 'shotPenalty' | 'effect'>,
  intensity: BlackoutIntensity,
  multiplier: 1 | 2 = 1,
  dynamicRoll?: BlackoutDynamicRoll,
): string {
  if (dynamicRoll?.penaltyOverride) {
    return dynamicRoll.penaltyOverride;
  }

  const raw = card.basePenalty.trim() || '2 อึก';

  if (card.effect && NON_SCALABLE_EFFECTS.has(card.effect)) {
    if (multiplier === 2 && card.effect === 'double_next') {
      return 'คูณสองต่อเนื่อง! ใบถัดไปดื่ม ×2';
    }
    return raw;
  }

  const scaled =
    intensity === 'shot' && card.shotPenalty?.trim()
      ? card.shotPenalty.trim()
      : (PENALTY_SCALE_MAP[raw]?.[intensity] ??
        (intensity === 'mild'
          ? `${raw} (ลดครึ่งหนึ่ง)`
          : intensity === 'inferno'
            ? `${raw} + เพิ่มอีก 1 อึก`
            : raw));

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

/** Number of cards randomly dealt per round from the full enabled pool (60+ cards) */
export const ROUND_DECK_SIZE = 30;

/**
 * Combine default + custom cards, filter disabled IDs, shuffle unbiasedly,
 * and deal up to `roundSize` cards (default 30) for the round.
 */
export function buildShuffledDeckIds(
  customCards: readonly BlackoutCard[],
  disabledCardIds: readonly string[],
  rng: () => number = Math.random,
  roundSize: number = ROUND_DECK_SIZE,
): string[] {
  const disabledSet = new Set(disabledCardIds);
  const allCards = [...DEFAULT_BLACKOUT_CARDS, ...customCards];
  const activeIds = allCards.filter((c) => !disabledSet.has(c.id)).map((c) => c.id);
  const shuffled = shuffleItems(activeIds, rng);
  return roundSize > 0 ? shuffled.slice(0, roundSize) : shuffled;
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
