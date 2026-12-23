import { useMemo, useState } from 'react';
import {
  Dices,
  Flame,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  CARD_TYPE_META,
  DEFAULT_BLACKOUT_CARDS,
  PENALTY_PRESETS,
  ROUND_DECK_SIZE,
  type BlackoutCard,
  type BlackoutCardType,
} from '@/lib/blackoutDeckData';
import { BLACKOUT_CARD_THEME } from '@/lib/blackoutTheme';

interface Props {
  customCards: BlackoutCard[];
  disabledCardIds: string[];
  onAddCard: (card: Omit<BlackoutCard, 'id' | 'isCustom'>) => void;
  onToggleCard: (cardId: string, enabled: boolean) => void;
  onDeleteCustomCard: (cardId: string) => void;
  onResetDefaultDeck: () => void;
}

type FilterOption = 'all' | BlackoutCardType | 'custom';

const ALL_TYPES: BlackoutCardType[] = ['instant', 'curse', 'duel', 'chaos'];

const BlackoutDeckManagerModal = ({
  customCards,
  disabledCardIds,
  onAddCard,
  onToggleCard,
  onDeleteCustomCard,
  onResetDefaultDeck,
}: Props) => {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'manage' | 'add'>('manage');
  const [filter, setFilter] = useState<FilterOption>('all');

  // New card form state
  const [newType, setNewType] = useState<BlackoutCardType>('instant');
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newPenalty, setNewPenalty] = useState('1 ช็อต');
  const [newDuration, setNewDuration] = useState(3);
  const [formError, setFormError] = useState('');
  const [justAddedTitle, setJustAddedTitle] = useState<string | null>(null);

  const disabledSet = useMemo(() => new Set(disabledCardIds), [disabledCardIds]);

  const allCards = useMemo(
    () => [...customCards, ...DEFAULT_BLACKOUT_CARDS],
    [customCards],
  );

  const enabledCount = useMemo(
    () => allCards.filter((card) => !disabledSet.has(card.id)).length,
    [allCards, disabledSet],
  );

  const filteredCards = useMemo(() => {
    return allCards.filter((card) => {
      if (filter === 'all') return true;
      if (filter === 'custom') return Boolean(card.isCustom);
      return card.type === filter;
    });
  }, [allCards, filter]);

  const handleCreateCard = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = newTitle.trim();
    const trimmedDesc = newDescription.trim();
    const trimmedPenalty = newPenalty.trim() || '1 ช็อต';

    if (!trimmedTitle) {
      setFormError('ตั้งชื่อการ์ดก่อนนะ');
      return;
    }
    if (!trimmedDesc) {
      setFormError('ใส่คำสั่งให้เพื่อนทำด้วยสิ');
      return;
    }

    onAddCard({
      title: trimmedTitle,
      description: trimmedDesc,
      type: newType,
      basePenalty: trimmedPenalty,
      durationTurns: newType === 'curse' ? newDuration : undefined,
    });

    setFormError('');
    setJustAddedTitle(trimmedTitle);
    setNewTitle('');
    setNewDescription('');
    setNewPenalty('1 ช็อต');
    setNewDuration(3);
  };

  const handleReset = () => {
    onResetDefaultDeck();
    setFilter('all');
    setJustAddedTitle(null);
  };

  const previewTheme = BLACKOUT_CARD_THEME[newType];
  const PreviewIcon = previewTheme.Icon;
  const previewMeta = CARD_TYPE_META[newType];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="gap-1.5">
          <SlidersHorizontal className="h-3.5 w-3.5 text-primary/80" />
          <span>จัดการสำรับ</span>
          {customCards.length > 0 && (
            <span className="rounded-md bg-primary/20 px-1.5 py-0.5 font-sans text-[10px] font-bold text-primary tabular-nums">
              +{customCards.length}
            </span>
          )}
        </Button>
      </DialogTrigger>

      <DialogContent className="flex max-h-[min(88dvh,calc(var(--app-height,100dvh)-2rem))] max-w-xl flex-col gap-0 overflow-hidden p-0">
        {/* Header (pr-10 protects title from 44px close button on 375px) */}
        <div className="border-b border-primary/20 px-5 pt-5 pb-4 sm:px-6">
          <DialogHeader className="pr-10 text-left">
            <DialogTitle className="flex items-center gap-2 text-lg">
              <Flame className="h-5 w-5 shrink-0 text-lacquer" />
              <span>จัดการสำรับการ์ดสายแข็ง</span>
            </DialogTitle>
            <DialogDescription className="text-xs">
              เปิดเล่นอยู่ {enabledCount} / {allCards.length} ใบ · แต่ละรอบสุ่มมา {Math.min(ROUND_DECK_SIZE, enabledCount)} ใบจากกองนี้
            </DialogDescription>
          </DialogHeader>

          {/* Tactile Tabs */}
          <div className="felt-well mt-4 grid grid-cols-2 gap-1.5 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('manage')}
              className={`min-h-[40px] rounded-lg px-3 py-2 text-xs font-bold transition-all active:translate-y-[1.5px] ${
                activeTab === 'manage'
                  ? 'border border-primary/50 bg-felt-elevated text-ivory shadow-felt-press active:shadow-none'
                  : 'border border-transparent text-muted-foreground hover:text-ivory'
              }`}
            >
              การ์ดในสำรับ ({allCards.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('add');
                setJustAddedTitle(null);
              }}
              className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-all active:translate-y-[1.5px] ${
                activeTab === 'add'
                  ? 'border border-primary/50 bg-felt-elevated text-ivory shadow-felt-press active:shadow-none'
                  : 'border border-transparent text-muted-foreground hover:text-ivory'
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>สร้างการ์ดใหม่เอง</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
          {activeTab === 'add' ? (
            <form onSubmit={handleCreateCard} className="space-y-4">
              {justAddedTitle && (
                <div className="rounded-xl border border-safe/50 bg-felt-elevated px-3.5 py-2.5 text-xs text-safe-foreground animate-fade-up">
                  ยัดการ์ด <span className="font-bold text-ivory">“{justAddedTitle}”</span> ลงสำรับแล้ว!
                </div>
              )}

              {/* Live Mini Collector Card Preview */}
              <div
                aria-label="ตัวอย่างการ์ดที่กำลังสร้าง"
                className={`rounded-2xl border-2 bg-gradient-to-br p-2.5 shadow-tabletop ${previewTheme.shellGradient} ${previewTheme.shellBorder}`}
              >
                <div className="mb-2 flex items-center justify-between gap-2 px-1">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold ${previewTheme.badge}`}
                  >
                    <PreviewIcon className="h-3 w-3" />
                    <span>{previewMeta.label}</span>
                    {newType === 'curse' && <span className="opacity-85">· {newDuration} ตา</span>}
                  </span>
                  <span className="rounded-md border border-safe/45 bg-safe/20 px-2 py-0.5 text-[10px] font-bold text-safe-foreground">
                    ตัวอย่างการ์ด
                  </span>
                </div>

                <div className="ivory-stock rounded-xl border border-ivory-edge px-3.5 py-3 text-center text-card-black">
                  <p className="font-display text-base font-bold leading-snug text-card-black">
                    {newTitle.trim() || 'ชื่อการ์ดของคุณจะขึ้นตรงนี้'}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-card-black/80">
                    {newDescription.trim() || 'คำสั่งหรือกติกาที่จะให้คนในวงทำตามจะแสดงตรงนี้'}
                  </p>
                </div>

                <div className={`mt-2 flex items-center justify-between rounded-lg border px-3 py-1.5 text-xs ${previewTheme.penaltyBox}`}>
                  <span className={`font-semibold ${previewTheme.penaltyLabel}`}>บทลงโทษ</span>
                  <span className="font-display font-bold text-ivory">
                    {newPenalty.trim() || '1 ช็อต'}
                  </span>
                </div>
              </div>

              {/* Card Type Selector */}
              <div>
                <label className="mb-2 block text-xs font-semibold text-muted-foreground">
                  เลือกหมวดการ์ด
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {ALL_TYPES.map((type) => {
                    const meta = CARD_TYPE_META[type];
                    const style = BLACKOUT_CARD_THEME[type];
                    const Icon = style.Icon;
                    const active = newType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setNewType(type)}
                        className={`flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold shadow-felt-press transition-all active:translate-y-[1.5px] active:shadow-none ${
                          active
                            ? style.activeBtn
                            : 'border-primary/20 bg-felt-deep text-muted-foreground hover:border-primary/45 hover:text-ivory'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Card Title */}
              <div>
                <label
                  htmlFor="blackout-new-title"
                  className="mb-1.5 block text-xs font-semibold text-muted-foreground"
                >
                  ชื่อการ์ด
                </label>
                <Input
                  id="blackout-new-title"
                  value={newTitle}
                  onChange={(e) => {
                    setNewTitle(e.target.value);
                    if (formError) setFormError('');
                  }}
                  maxLength={48}
                  placeholder="เช่น ใครพูดคำว่าเหนื่อยดื่มทันที"
                  className="h-11 text-sm"
                />
              </div>

              {/* Card Description */}
              <div>
                <label
                  htmlFor="blackout-new-desc"
                  className="mb-1.5 block text-xs font-semibold text-muted-foreground"
                >
                  คำสั่ง / กติกาของการ์ด
                </label>
                <Textarea
                  id="blackout-new-desc"
                  value={newDescription}
                  onChange={(e) => {
                    setNewDescription(e.target.value);
                    if (formError) setFormError('');
                  }}
                  rows={3}
                  maxLength={220}
                  placeholder="เขียนคำสั่งสั้นๆ อ่านปุ๊บเก็ตปั๊บกลางวง..."
                  className="resize-none text-sm"
                />
              </div>

              {/* Base Penalty */}
              <div>
                <label
                  htmlFor="blackout-new-penalty"
                  className="mb-1.5 block text-xs font-semibold text-muted-foreground"
                >
                  บทลงโทษตั้งต้น (ปรับความแรงตามโหมดให้เอง)
                </label>
                <Input
                  id="blackout-new-penalty"
                  value={newPenalty}
                  onChange={(e) => setNewPenalty(e.target.value)}
                  maxLength={40}
                  placeholder="เช่น 1 ช็อต, ครึ่งแก้ว, หมดแก้ว"
                  className="h-11 text-sm"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {PENALTY_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setNewPenalty(preset)}
                      className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-semibold shadow-felt-press transition-all active:translate-y-[1.5px] active:shadow-none ${
                        newPenalty === preset
                          ? 'border-primary bg-primary/20 text-ivory'
                          : 'border-primary/20 bg-felt-deep text-muted-foreground hover:border-primary/45 hover:text-ivory'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Duration turns for curse cards */}
              {newType === 'curse' && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                    ระยะเวลาคำสาป (จำนวนตา)
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[1, 2, 3, 4, 5].map((turns) => (
                      <button
                        key={turns}
                        type="button"
                        onClick={() => setNewDuration(turns)}
                        className={`min-h-[42px] rounded-lg border py-2 text-xs font-bold shadow-felt-press transition-all active:translate-y-[1.5px] active:shadow-none ${
                          newDuration === turns
                            ? BLACKOUT_CARD_THEME.curse.activeBtn
                            : 'border-primary/20 bg-felt-deep text-muted-foreground hover:border-primary/45'
                        }`}
                      >
                        {turns} ตา
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {formError && (
                <p className="text-xs font-semibold text-danger-soft">{formError}</p>
              )}

              <Button type="submit" variant="lacquer" className="w-full gap-1.5">
                <Plus className="h-4 w-4" />
                <span>ยัดการ์ดเข้าสำรับทันที</span>
              </Button>
            </form>
          ) : (
            <div className="space-y-3">
              {/* Tactile Filter Chips */}
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { key: 'all', label: `ทั้งหมด (${allCards.length})` },
                    { key: 'instant', label: 'ชงเข้ม' },
                    { key: 'curse', label: 'คำสาป' },
                    { key: 'duel', label: 'ดวล 1v1' },
                    { key: 'chaos', label: 'ป่วนวง' },
                    { key: 'custom', label: `สร้างเอง (${customCards.length})` },
                  ] as { key: FilterOption; label: string }[]
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setFilter(item.key)}
                    className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-semibold shadow-felt-press transition-all active:translate-y-[1.5px] active:shadow-none ${
                      filter === item.key
                        ? 'border-primary bg-primary/20 text-ivory'
                        : 'border-primary/20 bg-felt-deep text-muted-foreground hover:border-primary/45 hover:text-ivory'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Cards List with Category Spine */}
              {filteredCards.length === 0 ? (
                <div className="felt-well border-dashed border-primary/25 px-4 py-8 text-center text-xs text-muted-foreground">
                  {filter === 'custom'
                    ? 'ยังไม่มีการ์ดที่สร้างเอง กดแท็บ “สร้างการ์ดใหม่เอง” เพื่อแต่งการ์ดประจำวงได้เลย!'
                    : 'ยังไม่มีการ์ดหมวดนี้'}
                </div>
              ) : (
                <ul className="space-y-2">
                  {filteredCards.map((card) => {
                    const enabled = !disabledSet.has(card.id);
                    const meta = CARD_TYPE_META[card.type];
                    const style = BLACKOUT_CARD_THEME[card.type];
                    const Icon = style.Icon;
                    return (
                      <li
                        key={card.id}
                        className={`flex items-stretch gap-2.5 rounded-xl border p-3 transition-opacity ${
                          enabled
                            ? 'border-primary/20 bg-felt-deep/85'
                            : 'border-primary/15 bg-felt-deep/55 opacity-75'
                        }`}
                      >
                        {/* Colored Category Card Spine */}
                        <span
                          aria-hidden="true"
                          className={`w-1.5 shrink-0 rounded-full ${
                            enabled ? style.spine : 'bg-muted-foreground/35'
                          }`}
                        />

                        <label className="flex min-h-[44px] min-w-0 flex-1 cursor-pointer items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="mb-1 flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold ${style.badge}`}
                              >
                                <Icon className="h-3 w-3" />
                                <span>{meta.label}</span>
                              </span>
                              {card.dynamicRule && (
                                <span className="inline-flex items-center gap-1 rounded-md border border-primary/40 bg-primary/15 px-2 py-0.5 text-[10px] font-bold text-brass-light">
                                  <Dices className="h-2.5 w-2.5" />
                                  <span>สุ่มเงื่อนไข</span>
                                </span>
                              )}
                              {card.isCustom && (
                                <span className="rounded-md border border-safe/45 bg-safe/20 px-2 py-0.5 text-[10px] font-bold text-safe-foreground">
                                  สร้างเอง
                                </span>
                              )}
                              {!enabled && (
                                <span className="rounded-md border border-primary/25 bg-felt-elevated px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                                  ปิดอยู่
                                </span>
                              )}
                              {card.durationTurns && (
                                <span className="text-[10px] text-muted-foreground">
                                  · {card.durationTurns} ตา
                                </span>
                              )}
                            </div>
                            <p className="text-sm font-bold leading-snug text-ivory">{card.title}</p>
                            <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                              {card.description}
                            </p>
                          </div>

                          <div className="shrink-0 pt-1">
                            <Switch
                              checked={enabled}
                              onCheckedChange={(checked) => onToggleCard(card.id, checked)}
                              aria-label={`เปิดหรือปิดการ์ด ${card.title}`}
                            />
                          </div>
                        </label>

                        {card.isCustom && (
                          <div className="flex shrink-0 items-start pt-0.5">
                            <button
                              type="button"
                              onClick={() => onDeleteCustomCard(card.id)}
                              aria-label={`ลบการ์ด ${card.title}`}
                              className="flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/20 hover:text-danger-soft active:scale-95"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Mobile-Friendly Sticky Footer */}
        <div className="flex flex-col-reverse gap-2 border-t border-primary/20 bg-felt-deep/65 px-5 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleReset}
            className="w-full gap-1.5 text-xs sm:w-auto"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>คืนค่าสำรับเดิม ({DEFAULT_BLACKOUT_CARDS.length} ใบ)</span>
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={() => setOpen(false)}
            className="w-full text-xs sm:w-auto sm:px-6"
          >
            เรียบร้อย
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default BlackoutDeckManagerModal;
