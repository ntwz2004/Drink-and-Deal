import { useMemo, useState } from 'react';
import {
  Dices,
  Flame,
  Plus,
  RotateCcw,
  Skull,
  SlidersHorizontal,
  Swords,
  Trash2,
  Wine,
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
  type BlackoutCard,
  type BlackoutCardType,
} from '@/lib/blackoutDeckData';

interface Props {
  customCards: BlackoutCard[];
  disabledCardIds: string[];
  onAddCard: (card: Omit<BlackoutCard, 'id' | 'isCustom'>) => void;
  onToggleCard: (cardId: string, enabled: boolean) => void;
  onDeleteCustomCard: (cardId: string) => void;
  onResetDefaultDeck: () => void;
}

type FilterOption = 'all' | BlackoutCardType | 'custom';

const TYPE_STYLE: Record<
  BlackoutCardType,
  {
    activeBtn: string;
    badge: string;
    Icon: typeof Wine;
  }
> = {
  instant: {
    activeBtn: 'border-amber-400/55 bg-amber-500/20 text-amber-200',
    badge: 'border-amber-400/35 bg-amber-500/15 text-amber-300',
    Icon: Wine,
  },
  curse: {
    activeBtn: 'border-violet-400/55 bg-violet-500/20 text-violet-200',
    badge: 'border-violet-400/35 bg-violet-500/15 text-violet-300',
    Icon: Skull,
  },
  duel: {
    activeBtn: 'border-cyan-400/55 bg-cyan-500/20 text-cyan-200',
    badge: 'border-cyan-400/35 bg-cyan-500/15 text-cyan-300',
    Icon: Swords,
  },
  chaos: {
    activeBtn: 'border-red-400/55 bg-red-500/20 text-red-200',
    badge: 'border-red-400/35 bg-red-500/15 text-red-300',
    Icon: Flame,
  },
};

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
      setFormError('กรุณากรอกชื่อการ์ดก่อนเพิ่มเข้าสำรับ');
      return;
    }
    if (!trimmedDesc) {
      setFormError('กรุณากรอกรายละเอียดคำสั่งของการ์ด');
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

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-2 rounded-xl border-white/10 bg-white/[0.03] hover:bg-white/[0.08]"
        >
          <SlidersHorizontal className="h-4 w-4 text-red-300" />
          <span>จัดการสำรับ</span>
          {customCards.length > 0 && (
            <span className="rounded-full bg-red-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-red-200 tabular-nums">
              +{customCards.length}
            </span>
          )}
        </Button>
      </DialogTrigger>

      <DialogContent className="flex max-h-[88vh] max-w-xl flex-col overflow-hidden border-white/10 bg-popover/95 p-0 backdrop-blur-xl">
        {/* Header */}
        <div className="border-b border-white/[0.08] px-5 pt-5 pb-4 sm:px-6">
          <DialogHeader className="text-left">
            <DialogTitle className="flex items-center gap-2 text-lg font-semibold text-foreground">
              <Flame className="h-5 w-5 text-red-400" />
              <span>จัดการสำรับการ์ดสายแข็ง</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              เปิดใช้งานอยู่ {enabledCount} / {allCards.length} ใบ · เพิ่มการ์ดเฉพาะวงเพื่อนหรือเปิด/ปิดการ์ดที่ไม่ต้องการได้
            </DialogDescription>
          </DialogHeader>

          {/* Tabs */}
          <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] p-1">
            <button
              type="button"
              onClick={() => setActiveTab('manage')}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
                activeTab === 'manage'
                  ? 'bg-red-500/20 text-red-100 ring-1 ring-red-400/40'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              การ์ดทั้งหมดในสำรับ ({allCards.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('add');
                setJustAddedTitle(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
                activeTab === 'add'
                  ? 'bg-red-500/20 text-red-100 ring-1 ring-red-400/40'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>เพิ่มการ์ดใหม่เอง</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {activeTab === 'add' ? (
            <form onSubmit={handleCreateCard} className="space-y-4">
              {justAddedTitle && (
                <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-2.5 text-xs text-emerald-200 animate-fade-up">
                  เพิ่มการ์ด <span className="font-semibold">“{justAddedTitle}”</span> เข้ากองไพ่เรียบร้อยแล้ว!
                </div>
              )}

              {/* Card Type Selector */}
              <div>
                <label className="mb-2 block text-xs font-medium text-muted-foreground">
                  เลือกประเภทการ์ด
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {ALL_TYPES.map((type) => {
                    const meta = CARD_TYPE_META[type];
                    const style = TYPE_STYLE[type];
                    const Icon = style.Icon;
                    const active = newType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setNewType(type)}
                        className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2.5 py-2.5 text-xs font-semibold transition-all ${
                          active
                            ? style.activeBtn
                            : 'border-white/[0.08] bg-white/[0.03] text-muted-foreground hover:bg-white/[0.06] hover:text-foreground'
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
                  className="mb-1.5 block text-xs font-medium text-muted-foreground"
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
                  className="h-10 rounded-xl border-white/10 bg-white/[0.04] text-sm focus-visible:ring-red-400"
                />
              </div>

              {/* Card Description */}
              <div>
                <label
                  htmlFor="blackout-new-desc"
                  className="mb-1.5 block text-xs font-medium text-muted-foreground"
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
                  placeholder="อธิบายเงื่อนไขหรือคำสั่งให้ชัดเจน เข้าใจง่ายในวงเพื่อน..."
                  className="resize-none rounded-xl border-white/10 bg-white/[0.04] text-sm focus-visible:ring-red-400"
                />
              </div>

              {/* Base Penalty */}
              <div>
                <label
                  htmlFor="blackout-new-penalty"
                  className="mb-1.5 block text-xs font-medium text-muted-foreground"
                >
                  บทลงโทษมาตรฐาน (ปรับแรงตามโหมดอัตโนมัติ)
                </label>
                <Input
                  id="blackout-new-penalty"
                  value={newPenalty}
                  onChange={(e) => setNewPenalty(e.target.value)}
                  maxLength={40}
                  placeholder="เช่น 1 ช็อต, ครึ่งแก้ว, หมดแก้ว"
                  className="h-10 rounded-xl border-white/10 bg-white/[0.04] text-sm focus-visible:ring-red-400"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {PENALTY_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setNewPenalty(preset)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        newPenalty === preset
                          ? 'border-red-400/50 bg-red-500/20 text-red-100'
                          : 'border-white/10 bg-white/[0.03] text-muted-foreground hover:bg-white/[0.07] hover:text-foreground'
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
                  <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                    ระยะเวลาคำสาป (จำนวนตา)
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[1, 2, 3, 4, 5].map((turns) => (
                      <button
                        key={turns}
                        type="button"
                        onClick={() => setNewDuration(turns)}
                        className={`rounded-lg border py-2 text-xs font-semibold transition-all ${
                          newDuration === turns
                            ? 'border-violet-400/55 bg-violet-500/20 text-violet-100'
                            : 'border-white/10 bg-white/[0.03] text-muted-foreground hover:bg-white/[0.07]'
                        }`}
                      >
                        {turns} ตา
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {formError && (
                <p className="text-xs font-medium text-red-400">{formError}</p>
              )}

              <Button
                type="submit"
                className="w-full gap-1.5 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 font-semibold text-white hover:from-red-500 hover:to-orange-400"
              >
                <Plus className="h-4 w-4" />
                <span>เพิ่มการ์ดเข้าสำรับทันที</span>
              </Button>
            </form>
          ) : (
            <div className="space-y-3">
              {/* Filter Chips */}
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
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      filter === item.key
                        ? 'border-red-400/50 bg-red-500/20 text-red-100'
                        : 'border-white/10 bg-white/[0.03] text-muted-foreground hover:bg-white/[0.07] hover:text-foreground'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Cards List */}
              {filteredCards.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-8 text-center text-xs text-muted-foreground">
                  {filter === 'custom'
                    ? 'ยังไม่มีการ์ดที่สร้างเอง กดแท็บ “เพิ่มการ์ดใหม่เอง” เพื่อสร้างการ์ดเฉพาะวงได้เลย!'
                    : 'ไม่พบการ์ดในหมวดนี้'}
                </div>
              ) : (
                <ul className="space-y-2">
                  {filteredCards.map((card) => {
                    const enabled = !disabledSet.has(card.id);
                    const meta = CARD_TYPE_META[card.type];
                    const style = TYPE_STYLE[card.type];
                    const Icon = style.Icon;
                    return (
                      <li
                        key={card.id}
                        className={`flex items-start justify-between gap-3 rounded-xl border p-3 transition-opacity ${
                          enabled
                            ? 'border-white/[0.08] bg-white/[0.03]'
                            : 'border-white/[0.05] bg-white/[0.015] opacity-55'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="mb-1 flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${style.badge}`}
                            >
                              <Icon className="h-3 w-3" />
                              <span>{meta.label}</span>
                            </span>
                            {card.dynamicRule && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                                <Dices className="h-2.5 w-2.5" />
                                <span>สุ่มเงื่อนไข</span>
                              </span>
                            )}
                            {card.isCustom && (
                              <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                                สร้างเอง
                              </span>
                            )}
                            {card.durationTurns && (
                              <span className="text-[10px] text-muted-foreground">
                                · {card.durationTurns} ตา
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-semibold text-foreground">{card.title}</p>
                          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                            {card.description}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2 pt-0.5">
                          {card.isCustom && (
                            <button
                              type="button"
                              onClick={() => onDeleteCustomCard(card.id)}
                              aria-label={`ลบการ์ด ${card.title}`}
                              className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                          <Switch
                            checked={enabled}
                            onCheckedChange={(checked) => onToggleCard(card.id, checked)}
                            aria-label={`เปิดหรือปิดการ์ด ${card.title}`}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] bg-white/[0.02] px-5 py-3.5 sm:px-6">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleReset}
            className="gap-1.5 rounded-xl border-white/10 bg-white/[0.03] text-xs hover:border-red-400/35 hover:bg-red-500/10 hover:text-red-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>รีเซ็ตสำรับกลับค่าเริ่มต้น {DEFAULT_BLACKOUT_CARDS.length} ใบ</span>
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={() => setOpen(false)}
            className="rounded-xl px-4 text-xs font-semibold"
          >
            เสร็จสิ้น
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default BlackoutDeckManagerModal;
