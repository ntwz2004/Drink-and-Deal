import { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import AppHeader from '@/components/AppHeader';
import PlayingCard from '@/components/PlayingCard';
import CardDeck from '@/components/CardDeck';
import RulesModal from '@/components/RulesModal';
import HistoryPanel from '@/components/HistoryPanel';
import {
  createDeck,
  DEFAULT_RULES,
  isRedSuit,
  type PlayingCard as CardType,
  type Rank,
} from '@/lib/gameData';
import { RotateCcw, Shuffle } from 'lucide-react';
import { useGameSession } from '@/hooks/useGameSession';

interface CardState {
  deck: CardType[];
  drawnCard: CardType | null;
  history: CardType[];
  rules: Record<Rank, string>;
}

const TOTAL = 52;

const Index = () => {
  const [deck, setDeck] = useState<CardType[]>(() => createDeck());
  const [drawnCard, setDrawnCard] = useState<CardType | null>(null);
  const [isFlipping, setIsFlipping] = useState(false);
  const [history, setHistory] = useState<CardType[]>([]);
  const [rules, setRules] = useState<Record<Rank, string>>({ ...DEFAULT_RULES });

  const { loaded, initial, save } = useGameSession<CardState>('card_state');

  // Restore saved state
  useEffect(() => {
    if (loaded && initial?.deck) {
      setDeck(initial.deck);
      setDrawnCard(initial.drawnCard ?? null);
      setHistory(initial.history ?? []);
      setRules({ ...DEFAULT_RULES, ...(initial.rules ?? {}) });
    }
  }, [loaded, initial]);

  // Persist state
  useEffect(() => {
    if (!loaded) return;
    save({ deck, drawnCard, history, rules });
  }, [loaded, deck, drawnCard, history, rules, save]);

  const remaining = deck.length;
  const progressPercent = (remaining / TOTAL) * 100;

  const drawCard = useCallback(() => {
    if (deck.length === 0 || isFlipping) return;
    setIsFlipping(true);
    const [card, ...rest] = deck;
    setDrawnCard(card);
    setDeck(rest);
    setHistory((h) => [...h, card]);
    setTimeout(() => setIsFlipping(false), 850);
  }, [deck, isFlipping]);

  const resetDeck = useCallback(() => {
    setDeck(createDeck());
    setDrawnCard(null);
    setHistory([]);
    setIsFlipping(false);
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <AppHeader />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center px-4 py-8 sm:px-6 sm:py-10">
        {/* Tabletop Header */}
        <div className="mb-7 flex w-full flex-col items-center text-center">
          <div className="table-kicker">
            <span>DECK 01</span>
            <span className="inline-block h-px w-8 bg-primary/45" aria-hidden="true" />
            <span>สำรับมาตรฐาน 52 ใบ</span>
          </div>

          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ivory sm:text-4xl">
            ไพ่ปาร์ตี้
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            แตะกองไพ่หรือกดปุ่มด้านล่างเพื่อเปิดทีละใบ แล้วทำตามกติกาประจำแต้ม
          </p>

          {/* Recessed Brass Deck Gauge */}
          <div className="mt-5 flex w-full max-w-xs flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">
                {remaining > 0 ? 'ไพ่คงเหลือในสำรับ' : 'จั่วครบทั้งสำรับแล้ว'}
              </span>
              <span className="font-serif font-bold text-primary tabular-nums">
                {remaining} / {TOTAL} ใบ
              </span>
            </div>
            <div className="felt-well h-2.5 w-full overflow-hidden p-[2px]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#9E711F] via-[#D9A441] to-[#ECC068] transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Card Stage */}
        <div className="relative flex w-full max-w-md flex-1 flex-col items-center justify-center gap-6">
          {drawnCard ? (
            <>
              <PlayingCard
                card={drawnCard}
                isFlipping={isFlipping}
                onClick={drawCard}
                disabled={remaining === 0 || isFlipping}
              />

              {/* Dealer Rule Placard */}
              <div
                key={drawnCard.id}
                className="felt-panel w-full p-5 text-center animate-fade-up"
              >
                <div className="mb-2.5 flex items-center justify-center gap-2.5">
                  <span
                    className={`ivory-stock inline-flex items-center gap-1 rounded-md border border-[#C6B89A] px-2.5 py-0.5 font-serif text-xs font-extrabold shadow-sm ${
                      isRedSuit(drawnCard.suit) ? 'text-card-red' : 'text-card-black'
                    }`}
                  >
                    {drawnCard.rank} {drawnCard.suit}
                  </span>
                  <span className="font-serif text-[11px] font-bold tracking-[0.14em] uppercase text-primary/90">
                    กติการอบนี้
                  </span>
                </div>
                <p className="font-display text-lg font-bold leading-snug text-ivory sm:text-xl">
                  {rules[drawnCard.rank]}
                </p>
              </div>
            </>
          ) : (
            <CardDeck
              remaining={remaining}
              total={TOTAL}
              onClick={drawCard}
              disabled={remaining === 0}
            />
          )}

          {/* Primary Action */}
          <div className="flex w-full max-w-xs flex-col items-center gap-2">
            {remaining > 0 ? (
              <Button
                onClick={drawCard}
                disabled={isFlipping}
                size="lg"
                className="w-full"
              >
                {isFlipping
                  ? 'กำลังเปิดไพ่...'
                  : drawnCard
                    ? 'จั่วไพ่ใบถัดไป'
                    : 'จั่วไพ่ใบแรก'}
              </Button>
            ) : (
              <Button
                onClick={resetDeck}
                size="lg"
                className="w-full gap-2"
              >
                <Shuffle className="h-4 w-4" />
                <span>สับไพ่เริ่มรอบใหม่</span>
              </Button>
            )}
          </div>
        </div>

        {/* Secondary Tabletop Toolbar */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
          <HistoryPanel history={history} rules={rules} />
          <RulesModal rules={rules} onSave={setRules} />
          <Button
            onClick={resetDeck}
            variant="outline"
            size="sm"
            className="gap-2"
          >
            <RotateCcw className="h-3.5 w-3.5 text-primary/80" />
            <span>สับไพ่ใหม่</span>
          </Button>
        </div>
      </main>
    </div>
  );
};

export default Index;
