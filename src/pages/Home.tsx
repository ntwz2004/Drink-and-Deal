import { Link } from 'react-router-dom';
import { ArrowUpRight, Flame, Bomb } from 'lucide-react';
import AppHeader from '@/components/AppHeader';

/** Miniature vintage brass-rimmed wheel SVG for the Wheel game box */
const MiniRouletteProp = () => (
  <svg
    viewBox="0 0 120 120"
    className="h-24 w-24 shrink-0 transition-transform duration-500 ease-out group-hover:rotate-[28deg]"
    aria-hidden="true"
  >
    <circle cx="60" cy="60" r="56" fill="#091B13" stroke="#D9A441" strokeWidth="3" />
    <path d="M60 60 L60 8 A52 52 0 0 1 105 34 Z" fill="#B82E2E" stroke="#091B13" strokeWidth="1.5" />
    <path d="M60 60 L105 34 A52 52 0 0 1 105 86 Z" fill="#1B5E42" stroke="#091B13" strokeWidth="1.5" />
    <path d="M60 60 L105 86 A52 52 0 0 1 60 112 Z" fill="#D9A441" stroke="#091B13" strokeWidth="1.5" />
    <path d="M60 60 L60 112 A52 52 0 0 1 15 86 Z" fill="#6E2542" stroke="#091B13" strokeWidth="1.5" />
    <path d="M60 60 L15 86 A52 52 0 0 1 15 34 Z" fill="#236468" stroke="#091B13" strokeWidth="1.5" />
    <path d="M60 60 L15 34 A52 52 0 0 1 60 8 Z" fill="#B45728" stroke="#091B13" strokeWidth="1.5" />
    <circle cx="60" cy="60" r="14" fill="#0F291E" stroke="#D9A441" strokeWidth="2.5" />
    <circle cx="60" cy="60" r="4.5" fill="#F6F1E3" />
  </svg>
);

const Home = () => {
  return (
    <div className="app-shell">
      <AppHeader />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col pt-8 pb-[max(3.5rem,calc(2.5rem+env(safe-area-inset-bottom)))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pt-12 sm:pb-[max(4rem,calc(3rem+env(safe-area-inset-bottom)))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] lg:landscape:pt-9">
        {/* === EDITORIAL TABLETOP HERO === */}
        <section className="grid grid-cols-1 items-end gap-6 pb-8 md:grid-cols-12 md:gap-6 md:pb-10 lg:gap-8 lg:pb-11 animate-fade-up">
          <div className="min-w-0 md:col-span-7 lg:col-span-8">
            <div className="table-kicker">
              <span className="kicker-en">SPEAKEASY TABLETOP</span>
              <span className="inline-block h-px w-10 bg-primary/45" aria-hidden="true" />
              <span>5 เกมประจำโต๊ะ</span>
            </div>

            <h1 className="mt-3.5 font-display text-4xl font-bold leading-[1.22] text-ivory sm:text-5xl sm:leading-[1.18] lg:text-[3.5rem]">
              เปิดวงให้เดือด{' '}
              <span className="text-primary">ไม่ต้องพกอุปกรณ์</span>
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              วางมือถือกลางโต๊ะแล้วเลือกเกมได้เลย จะเปิดไพ่ดักเพื่อน ทอยเต๋าวัดดวง หมุนวงล้อหาคนรับจบ
              จิ้มแก้วกับดัก หรือลุยสำรับสายแข็ง ก็ครบจบในโต๊ะเดียว
            </p>
          </div>

          {/* Right Tabletop Still-Life Vignette (tablet & desktop — fits strictly inside col-span-5 on 768px–834px iPad portrait) */}
          <div
            aria-hidden="true"
            className="hidden md:col-span-5 md:flex md:items-end md:justify-end lg:col-span-4"
          >
            <div className="relative flex h-36 w-full max-w-[272px] origin-bottom-right items-end justify-end md:scale-[0.92] lg:scale-100">
              {/* Coaster Token positioned cleanly beside fanned cards */}
              <div className="absolute bottom-2 left-0 z-20 flex h-[92px] w-[92px] flex-col items-center justify-center rounded-full border border-dashed border-primary/50 bg-felt-deep px-2 text-center shadow-tabletop">
                <span className="font-serif text-[9px] font-bold tracking-[0.12em] text-primary">
                  OPEN TABLE
                </span>
                <span className="mt-0.5 font-serif text-2xl font-extrabold leading-none text-ivory">
                  05
                </span>
                <span className="mt-0.5 text-[10px] leading-normal text-muted-foreground">เกมพร้อมลุย</span>
              </div>

              {/* Back Card: K♥ */}
              <div className="ivory-stock absolute right-[52px] bottom-2 h-32 w-[86px] rotate-[-8deg] rounded-xl border border-ivory-edge p-2 shadow-card-physical">
                <div className="flex flex-col leading-none text-card-red">
                  <span className="font-serif text-sm font-extrabold">K</span>
                  <span className="text-xs">♥</span>
                </div>
                <div className="mt-2 flex items-center justify-center font-serif text-3xl text-card-red/85">
                  ♥
                </div>
              </div>

              {/* Front Card: A♠ */}
              <div className="ivory-stock relative z-10 h-[136px] w-[92px] rotate-[6deg] rounded-xl border border-ivory-edge p-2.5 shadow-card-physical">
                <div className="flex flex-col leading-none text-card-black">
                  <span className="font-serif text-base font-extrabold">A</span>
                  <span className="text-xs">♠</span>
                </div>
                <div className="mt-2 flex items-center justify-center font-serif text-4xl text-card-black">
                  ♠
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Brass Rule Section Divider */}
        <div className="mb-7 flex items-center gap-4">
          <span className="font-display text-xs font-bold leading-normal text-primary/90">
            เลือกเกมบนโต๊ะ
          </span>
          <div className="brass-rule flex-1" />
          <span className="font-serif text-xs font-semibold text-muted-foreground tabular-nums">
            01 — 05
          </span>
        </div>

        {/* === BESPOKE ASYMMETRIC GAME BOX LAYOUT === */}
        <section
          aria-label="รายการเกมปาร์ตี้ทั้งหมด 5 เกม"
          className="grid w-full grid-cols-1 gap-5 md:grid-cols-12"
        >
          {/* 1. FEATURED HERO GAME BOX: ไพ่ปาร์ตี้ — Aged Ivory Playing Card Tuck Box */}
          <Link
            to="/cards"
            className="ivory-stock group relative flex min-h-[270px] flex-col justify-between overflow-hidden rounded-2xl border border-ivory-edge p-6 shadow-card-physical transition-all duration-200 hover:-translate-y-1 hover:border-primary active:translate-y-[1px] sm:p-7 md:col-span-7"
          >
            {/* Inner Tuck-Box Hairline Frame */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-2.5 rounded-xl border border-card-black/15"
            />

            <div className="relative z-10 flex items-start justify-between gap-4">
              <div className="min-w-0 max-w-sm flex-1">
                <p className="kicker-en text-[#9A2525]">
                  NO. 01 · CLASSIC 52 DECK
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold leading-snug text-card-black sm:text-3xl">
                  ไพ่ปาร์ตี้
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#433A2E]">
                  เปิดไพ่ 52 ใบทีละใบแล้วทำตามกติกาประจำแต้ม อยากตั้งกฎแกล้งเพื่อนแบบไหนก็แก้เองได้ทุกแต้ม
                  พร้อมจดประวัติให้ดูย้อนหลัง
                </p>
              </div>

              {/* Fanned Mini Cards Visual Prop */}
              <div
                aria-hidden="true"
                className="relative hidden h-32 w-28 shrink-0 origin-top-right sm:block md:scale-90 lg:scale-100"
              >
                <div className="absolute top-3 right-6 flex h-28 w-20 -rotate-12 flex-col justify-between rounded-lg border border-card-black/20 bg-[#EFE6D2] p-2 shadow-md transition-transform duration-300 group-hover:-rotate-[17deg] group-hover:-translate-x-1">
                  <span className="font-serif text-xs font-extrabold leading-none text-card-red">
                    Q♥
                  </span>
                  <span className="self-center font-serif text-2xl text-card-red/85">♥</span>
                  <span className="self-end rotate-180 font-serif text-xs font-extrabold leading-none text-card-red">
                    Q♥
                  </span>
                </div>
                <div className="absolute top-1 right-0 flex h-28 w-20 rotate-6 flex-col justify-between rounded-lg border border-card-black/25 bg-[#FAF6EC] p-2 shadow-lg transition-transform duration-300 group-hover:rotate-[11deg] group-hover:translate-x-1">
                  <span className="font-serif text-xs font-extrabold leading-none text-card-black">
                    A♠
                  </span>
                  <span className="self-center font-serif text-3xl text-card-black">♠</span>
                  <span className="self-end rotate-180 font-serif text-xs font-extrabold leading-none text-card-black">
                    A♠
                  </span>
                </div>
              </div>
            </div>

            <div className="relative z-10 mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-card-black/15 pt-4">
              <span className="text-xs font-semibold text-[#5A4E3E]">
                52 ใบ · แก้กติกาเองได้ทุกแต้ม
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-felt px-4 py-2 text-xs font-bold text-ivory shadow-[0_2px_0_0_#06130D] transition-colors group-hover:bg-felt-hover">
                <span>หยิบสำรับขึ้นโต๊ะ</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-primary" />
              </span>
            </div>
          </Link>

          {/* 2. HEAVY HITTER COLLECTOR BOX: การ์ดสายแข็ง — Crimson Lacquer Box */}
          <Link
            to="/blackout"
            className="lacquer-box group relative flex min-h-[270px] flex-col justify-between overflow-hidden rounded-2xl p-6 transition-all duration-200 hover:-translate-y-1 hover:border-primary/70 active:translate-y-[1px] sm:p-7 md:col-span-5"
          >
            {/* Subtle diagonal brass-foil guilloché corner */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-2.5 rounded-xl border border-primary/25"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-10 -right-10 h-36 w-36 rounded-full border border-primary/20 bg-lacquer/20"
            />

            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2">
                <p className="kicker-en text-primary">
                  NO. 02 · BLACKOUT DECK
                </p>
                {/* Wax Seal Crest */}
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-primary/50 bg-[#66171C] text-primary shadow-[inset_0_1px_0_rgba(246,241,227,0.2)] transition-transform duration-300 group-hover:scale-105"
                >
                  <Flame className="h-5 w-5" />
                </span>
              </div>

              <h2 className="mt-2 font-display text-2xl font-bold leading-snug text-ivory sm:text-3xl">
                การ์ดสายแข็ง
              </h2>

              <p className="mt-2.5 text-sm leading-relaxed text-[#E4CFC9]">
                สุ่มรอบละ 30 ใบจากคลังทั้งหมด 60 ใบ ครบทั้งชงเข้ม คำสาป 3 ตา ดวล 1v1 และป่วนวง
                สุ่มเงื่อนไขสดทุกใบ ปรับความแรงได้ 4 ระดับ
              </p>
            </div>

            <div className="relative z-10 mt-6 flex items-center justify-between gap-3 border-t border-primary/20 pt-4">
              <span className="text-xs font-medium text-primary/90">
                ตึงๆ · สายแข็ง · นรกแตก · สายช็อต
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-ivory transition-transform group-hover:translate-x-0.5">
                <span>เปิดกล่อง</span>
                <ArrowUpRight className="h-4 w-4 text-primary" />
              </span>
            </div>
          </Link>

          {/* 3. SHOT ROULETTE: จิ้มแก้วกับดัก — Bar Coaster Tray Prop */}
          <Link
            to="/shots"
            className="felt-panel group flex flex-col justify-between overflow-hidden p-6 transition-all duration-200 hover:-translate-y-1 hover:border-primary/60 active:translate-y-[1px] md:col-span-6 lg:col-span-4"
          >
            <div>
              {/* Tabletop Coaster Strip Prop */}
              <div
                aria-hidden="true"
                className="felt-well mb-5 grid grid-cols-4 gap-2 p-2.5"
              >
                {[1, 2, 3, 4].map((num) => {
                  const isTrapDemo = num === 3;
                  return (
                    <div
                      key={num}
                      className={`flex aspect-square flex-col items-center justify-center rounded-lg border text-center transition-transform duration-200 ${
                        isTrapDemo
                          ? 'border-[#E05252]/70 bg-[#52151B] text-[#FBE9E7] group-hover:scale-105'
                          : 'border-primary/20 bg-felt-elevated text-ivory/75'
                      }`}
                    >
                      {isTrapDemo ? (
                        <Bomb className="h-4 w-4 text-danger-soft" />
                      ) : (
                        <span className="font-serif text-xs font-bold text-primary/80">
                          0{num}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              <p className="kicker-en text-primary/85">
                NO. 03 · SHOT ROULETTE
              </p>
              <h2 className="mt-1.5 font-display text-xl font-bold leading-snug text-ivory">
                จิ้มแก้วกับดัก
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                ผลัดกันจิ้มทีละแก้วพร้อมเช็ก % เสี่ยงสดทุกตา ตั้งจำนวนแก้ว กับดัก และบทลงโทษได้เอง
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-primary/15 pt-3.5 text-xs font-bold text-primary">
              <span>วางแก้วลงโต๊ะ</span>
              <ArrowUpRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
          </Link>

          {/* 4. 3D DICE: ทอยลูกเต๋า 3D — Recessed Felt Dice Tray Prop */}
          <Link
            to="/dice"
            className="felt-panel group flex flex-col justify-between overflow-hidden p-6 transition-all duration-200 hover:-translate-y-1 hover:border-primary/60 active:translate-y-[1px] md:col-span-6 lg:col-span-4"
          >
            <div>
              {/* Recessed Dice Tray Visual Prop */}
              <div
                aria-hidden="true"
                className="felt-well mb-5 flex h-[84px] items-center justify-center gap-4 px-4"
              >
                {/* Ivory Ace Die */}
                <div className="ivory-stock flex h-[52px] w-[52px] -rotate-6 items-center justify-center rounded-xl border border-ivory-edge shadow-md transition-transform duration-300 group-hover:rotate-[-14deg] group-hover:scale-105">
                  <span className="h-3.5 w-3.5 rounded-full bg-card-red shadow-inner" />
                </div>
                {/* Ivory 5-pip Die */}
                <div className="ivory-stock relative h-12 w-12 rotate-12 rounded-xl border border-ivory-edge p-2 shadow-md transition-transform duration-300 group-hover:rotate-[20deg]">
                  <span className="absolute top-2 left-2 h-2 w-2 rounded-full bg-card-black" />
                  <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-card-black" />
                  <span className="absolute top-1/2 left-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-card-black" />
                  <span className="absolute bottom-2 left-2 h-2 w-2 rounded-full bg-card-black" />
                  <span className="absolute right-2 bottom-2 h-2 w-2 rounded-full bg-card-black" />
                </div>
              </div>

              <p className="flex flex-wrap items-center gap-1.5 text-primary/85">
                <span className="kicker-en">NO. 04</span>
                <span aria-hidden="true">·</span>
                <span className="text-xs font-semibold leading-normal">1–6 ลูก · สูงสุด 6 คน</span>
              </p>
              <h2 className="mt-1.5 font-display text-xl font-bold leading-snug text-ivory">
                ทอยลูกเต๋า 3D
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                เพิ่มลูกเต๋าได้สูงสุด 6 ลูก ใส่ชื่อเพื่อนลงหน้า 1–6 แล้วโยนวัดดวงพร้อมกันแบบ 3 มิติ
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-primary/15 pt-3.5 text-xs font-bold text-primary">
              <span>โยนลูกเต๋า</span>
              <ArrowUpRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
          </Link>

          {/* 5. FORTUNE WHEEL: วงล้อสุ่มชื่อ — Brass Roulette Wheel Prop */}
          <Link
            to="/wheel"
            className="felt-panel group flex flex-col justify-between overflow-hidden p-6 transition-all duration-200 hover:-translate-y-1 hover:border-primary/60 active:translate-y-[1px] md:col-span-12 lg:col-span-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="kicker-en text-primary/85">
                  NO. 05 · UP TO 12 PLAYERS
                </p>
                <h2 className="mt-1.5 font-display text-xl font-bold leading-snug text-ivory">
                  วงล้อสุ่มชื่อ
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  ใส่ชื่อเพื่อนได้ถึง 12 คน โอกาสออกเท่ากันเป๊ะ หมุนทีเดียวจบ ไม่ต้องเถียงกัน
                </p>
              </div>
              <div className="relative pt-1">
                <div
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 z-10 -translate-x-1/2 h-0 w-0 border-l-[6px] border-r-[6px] border-t-[10px] border-l-transparent border-r-transparent border-t-ivory"
                />
                <MiniRouletteProp />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-primary/15 pt-3.5 text-xs font-bold text-primary">
              <span>หมุนวงล้อ</span>
              <ArrowUpRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
          </Link>
        </section>

        {/* Quiet Tabletop Footer */}
        <footer className="mt-12 border-t border-primary/20 pt-5">
          <div className="flex flex-col items-center justify-between gap-2 text-center text-xs text-muted-foreground sm:flex-row sm:text-left">
            <p>
              เผลอรีเฟรชหรือสลับไปตอบแชต กลับมาวงก็ยังอยู่เหมือนเดิม
            </p>
            <span
              aria-hidden="true"
              className="font-serif tracking-[0.45em] text-primary/65"
            >
              ♠ ♥ ♣ ♦
            </span>
          </div>
        </footer>
      </main>
    </div>
  );
};

export default Home;
