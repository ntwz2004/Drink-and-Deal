import { isRedSuit, type PlayingCard as CardType } from '@/lib/gameData';
import CardPips from './CardPips';
import FaceCard from './FaceCard';

interface Props {
  card: CardType;
  isFlipping: boolean;
  onClick?: () => void;
  disabled?: boolean;
}

const FACE_RANKS = ['J', 'Q', 'K'] as const;

const PlayingCard = ({ card, isFlipping, onClick, disabled }: Props) => {
  const red = isRedSuit(card.suit);
  const isFace = (FACE_RANKS as readonly string[]).includes(card.rank);
  const colorClass = red ? 'text-card-red' : 'text-card-black';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={disabled ? `ไพ่ ${card.rank}${card.suit}` : `ไพ่ ${card.rank}${card.suit} แตะเพื่อจั่วใบถัดไป`}
      className={`relative h-80 w-56 shrink-0 rounded-2xl transition-transform duration-150 outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-96 sm:w-64 ${
        disabled ? 'cursor-default' : 'cursor-pointer hover:-translate-y-1 active:translate-y-[2px]'
      }`}
    >
      <div
        className="relative h-full w-full"
        style={
          {
            perspective: '1000px',
            WebkitPerspective: '1000px',
          } as React.CSSProperties
        }
      >
        <div
          className={`relative h-full w-full rounded-2xl ${isFlipping ? 'animate-card-3d-flip' : ''}`}
          style={{
            transformStyle: 'preserve-3d',
            WebkitTransformStyle: 'preserve-3d',
          } as React.CSSProperties}
        >
        {/* === FRONT: Aged Ivory Linen Card Stock === */}
        <div
          className="ivory-stock absolute inset-0 overflow-hidden rounded-2xl border-[1.5px] border-ivory-edge"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'translateZ(1px)',
            boxShadow:
              '0 2px 3px rgba(5,16,11,0.3), 0 24px 44px -12px rgba(2,9,6,0.78), inset 0 1px 0 rgba(255,255,255,0.8)',
          } as React.CSSProperties}
        >
          {/* Subtle inner print margin */}
          <div className="pointer-events-none absolute inset-2 rounded-xl border border-card-black/[0.08]" />

          <div
            className={`absolute inset-0 ${isFlipping ? 'animate-card-face-reveal' : ''}`}
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            } as React.CSSProperties}
          >
            {/* Corner index — top left */}
            <div className={`absolute top-3 left-3.5 z-20 flex flex-col items-center leading-none ${colorClass}`}>
              <span className="font-serif text-xl font-extrabold">{card.rank}</span>
              <span className="-mt-0.5 text-base">{card.suit}</span>
            </div>

            {/* Center */}
            {isFace ? (
              <FaceCard rank={card.rank} suit={card.suit} />
            ) : (
              <CardPips rank={card.rank} suit={card.suit} colorClass={colorClass} />
            )}

            {/* Corner index — bottom right */}
            <div
              className={`absolute right-3.5 bottom-3 z-20 flex rotate-180 flex-col items-center leading-none ${colorClass}`}
            >
              <span className="font-serif text-xl font-extrabold">{card.rank}</span>
              <span className="-mt-0.5 text-base">{card.suit}</span>
            </div>
          </div>
        </div>

        {/* === BACK: Speakeasy Brass-Foil Filigree === */}
        <div
          className="absolute inset-0 overflow-hidden rounded-2xl border-2 border-ivory-muted bg-gradient-to-br from-[#194331] via-[#102E21] to-[#091C14]"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg) translateZ(1px)',
            boxShadow: '0 24px 44px -12px rgba(2,9,6,0.78)',
          } as React.CSSProperties}
        >
          <div
            className="absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                'repeating-linear-gradient(45deg, transparent 0 9px, rgba(217, 164, 65, 0.55) 9px 10px), repeating-linear-gradient(-45deg, transparent 0 9px, rgba(217, 164, 65, 0.35) 9px 10px)',
            }}
          />
          <div className="absolute inset-3 rounded-xl border border-primary/55" />
          <div className="absolute inset-4 rounded-lg border border-primary/25" />
          <div className="relative z-10 flex h-full items-center justify-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full border border-primary/60 bg-felt-sheet/90 font-serif text-2xl text-primary">
              ♠
            </span>
          </div>
        </div>
        </div>
      </div>
    </button>
  );
};

export default PlayingCard;
