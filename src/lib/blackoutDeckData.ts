export type BlackoutCardType = 'instant' | 'curse' | 'duel' | 'chaos';

export type BlackoutIntensity = 'mild' | 'hardcore' | 'inferno' | 'shot';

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
  target?: string;
  type: BlackoutCardType;
  basePenalty: string;
  shotPenalty?: string;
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
 * Default 30-card Blackout Deck — short, punchy, easy-to-read Thai party rules:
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
    target: 'คนแก้วเต็มสุด',
    description: 'ใครที่น้ำในแก้วเหลือเยอะสุดตอนนี้ ยกดื่มเลย!',
    type: 'instant',
    basePenalty: '2 อึก',
    shotPenalty: '1/2 เป๊ก',
  },
  {
    id: 'inst-2',
    title: 'แก๊งชุดดำ',
    target: 'คนใส่เสื้อสีดำ',
    description: 'ทุกคนที่ใส่เสื้อสีดำวันนี้ ชนแก้วแล้วดื่มพร้อมกัน',
    type: 'instant',
    basePenalty: '2 อึก',
    shotPenalty: '1/4 เป๊ก',
  },
  {
    id: 'inst-3',
    title: 'แบตน้อยสุดโดน',
    target: 'คนแบตเหลือน้อยสุด',
    description: 'เช็กแบตมือถือทั้งวง ใครเหลือน้อยสุดรับไปเลย',
    type: 'instant',
    basePenalty: 'ครึ่งแก้ว',
    shotPenalty: '3/4 เป๊ก',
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
    title: 'ฉลองคนมีคู่',
    target: 'คนไม่โสด',
    description: 'ใครมากับแฟนหรือมีสถานะไม่โสด ดื่มฉลองความหวานเลย',
    type: 'instant',
    basePenalty: '2 อึก',
    shotPenalty: '1/4 เป๊ก',
  },
  {
    id: 'inst-6',
    title: 'ค่าปรับมาสาย',
    target: 'คนมาถึงช้าสุด',
    description: 'ใครมาถึงวงช้าที่สุดวันนี้ ดื่มตามเพื่อนให้ทันเดี๋ยวนี้',
    type: 'instant',
    basePenalty: 'ครึ่งแก้ว',
    shotPenalty: '1 เป๊กเต็ม',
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
    title: 'พี่ใหญ่กับน้องเล็ก',
    target: 'อายุมากสุด & น้อยสุด',
    description: 'คนอายุมากสุดและน้อยสุดในวง ชนแก้วแล้วดื่มพร้อมกัน',
    type: 'instant',
    basePenalty: '2 อึก',
    shotPenalty: '1/2 เป๊ก',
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

  // ================= 2. การ์ดคำสาป (curse) — 7 ใบ =================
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

  // ================= 3. การ์ดดวล 1v1 (duel) — 7 ใบ =================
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

  // ================= 4. การ์ดป่วนวง (chaos) — 6 ใบ =================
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
};

/** Returns card title/target/description adapted for the current mode (e.g. shot glass wording) */
export function resolveCardCopy(
  card: Pick<BlackoutCard, 'id' | 'title' | 'target' | 'description'>,
  intensity: BlackoutIntensity,
): { title: string; target?: string; description: string } {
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
): string {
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
