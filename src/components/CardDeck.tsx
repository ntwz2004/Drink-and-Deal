interface Props {
  remaining: number;
  total: number;
  onClick: () => void;
  disabled: boolean;
}

const CardDeck = ({ remaining, total, onClick, disabled }: Props) => {
  return (
    <div className="relative flex shrink-0 items-center justify-center py-2">
      {/* Physical aged-ivory card thickness layers */}
      {!disabled && remaining > 2 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-80 w-56 translate-x-2.5 translate-y-2.5 rotate-[2.5deg] rounded-2xl border-2 border-ivory-edge bg-felt-deep shadow-md sm:h-96 sm:w-64"
        />
      )}
      {!disabled && remaining > 1 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-80 w-56 -translate-x-1.5 translate-y-1.5 -rotate-[1.5deg] rounded-2xl border-2 border-ivory-muted bg-felt-sheet shadow-md sm:h-96 sm:w-64"
        />
      )}

      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label="แตะเพื่อจั่วไพ่"
        className={`group relative h-80 w-56 overflow-hidden rounded-2xl border-2 border-ivory-muted bg-gradient-to-br from-[#194331] via-[#102E21] to-[#091C14] transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-96 sm:w-64 ${
          disabled
            ? 'cursor-not-allowed opacity-45'
            : 'cursor-pointer hover:-translate-y-1.5 active:translate-y-[2px] animate-float'
        }`}
        style={{
          boxShadow: '0 4px 0 0 #B9AA8B, 0 24px 44px -12px rgba(2, 9, 6, 0.85)',
        }}
      >
        {/* Brass-foil diamond lattice */}
        <div
          className="absolute inset-0 opacity-[0.22]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(45deg, transparent 0 9px, rgba(217, 164, 65, 0.55) 9px 10px), repeating-linear-gradient(-45deg, transparent 0 9px, rgba(217, 164, 65, 0.35) 9px 10px)',
          }}
        />
        {/* Double brass filigree frame */}
        <div className="absolute inset-3 rounded-xl border border-primary/50 transition-colors duration-200 group-hover:border-primary/80" />
        <div className="absolute inset-4 rounded-lg border border-primary/20" />

        <div className="relative z-10 flex h-full flex-col items-center justify-center gap-3.5 px-5 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border border-primary/60 bg-felt-header/90 font-serif text-3xl text-primary shadow-tabletop transition-transform duration-200 group-hover:scale-105">
            ♠
          </div>

          <div>
            <p className="font-display text-lg font-bold leading-snug text-ivory">แตะเพื่อจั่วไพ่</p>
            <p className="mt-1 text-xs leading-normal text-muted-foreground">
              เปิดทีละใบ วัดใจทีละแต้ม
            </p>
          </div>

          <span className="mt-1 rounded-lg border border-primary/35 bg-felt-deep/90 px-3.5 py-1 font-sans text-xs font-bold text-primary tabular-nums">
            เหลือ {remaining} / {total} ใบ
          </span>
        </div>
      </button>
    </div>
  );
};

export default CardDeck;
