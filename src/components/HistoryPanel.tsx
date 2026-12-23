import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { History, Layers } from 'lucide-react';
import { isRedSuit, type PlayingCard as CardType, type Rank } from '@/lib/gameData';

interface Props {
  history: CardType[];
  rules: Record<Rank, string>;
}

const HistoryPanel = ({ history, rules }: Props) => {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <History className="h-3.5 w-3.5 text-primary/80" />
          <span>ประวัติการจั่ว</span>
          {history.length > 0 && (
            <span className="rounded-md bg-primary/20 px-1.5 py-0.5 font-serif text-[11px] font-bold text-primary tabular-nums">
              {history.length}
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
            <SheetTitle>ประวัติการจั่วไพ่</SheetTitle>
            <SheetDescription className="text-xs">
              เรียงจากใบล่าสุดที่เพิ่งเปิด ({history.length} ใบ)
            </SheetDescription>
          </SheetHeader>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6">
          {history.length === 0 ? (
            <div className="mt-14 flex flex-col items-center justify-center text-center">
              <div className="felt-well mb-3 flex h-12 w-12 items-center justify-center text-primary/70">
                <Layers className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-ivory">ยังไม่ได้เปิดไพ่สักใบ</p>
              <p className="mt-1 text-xs text-muted-foreground">
                จั่วใบแรกแล้วประวัติจะขึ้นตรงนี้เอง
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5 pb-4">
              {history
                .map((card, i) => ({ card, order: i + 1 }))
                .reverse()
                .map(({ card, order }, idx) => (
                  <li
                    key={`${card.id}-${order}`}
                    className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
                      idx === 0
                        ? 'border-primary/45 bg-primary/10'
                        : 'border-primary/15 bg-felt-deep/75'
                    }`}
                  >
                    <span className="w-7 shrink-0 font-serif text-xs font-bold text-muted-foreground tabular-nums">
                      #{order}
                    </span>
                    <span
                      className={`ivory-stock flex h-12 w-9 shrink-0 flex-col items-center justify-center rounded-md border border-ivory-edge leading-none shadow-sm ${
                        isRedSuit(card.suit) ? 'text-card-red' : 'text-card-black'
                      }`}
                    >
                      <span className="font-serif text-sm font-extrabold">{card.rank}</span>
                      <span className="text-xs">{card.suit}</span>
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium leading-snug text-ivory">
                        {rules[card.rank]}
                      </p>
                      {idx === 0 && (
                        <span className="mt-0.5 inline-block font-sans text-[11px] font-bold text-primary">
                          ใบล่าสุด
                        </span>
                      )}
                    </div>
                  </li>
                ))}
            </ul>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default HistoryPanel;
