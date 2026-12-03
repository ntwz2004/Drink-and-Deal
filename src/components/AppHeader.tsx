import { Link, useLocation } from 'react-router-dom';
import { Spade, Dices, Disc3, Bomb, Flame, Home as HomeIcon } from 'lucide-react';

const NAV_ITEMS = [
  { label: 'ไพ่ปาร์ตี้', shortLabel: 'ไพ่ปาร์ตี้', path: '/cards', Icon: Spade },
  { label: 'ลูกเต๋า 3D', shortLabel: 'ลูกเต๋า', path: '/dice', Icon: Dices },
  { label: 'วงล้อสุ่ม', shortLabel: 'วงล้อ', path: '/wheel', Icon: Disc3 },
  { label: 'จิ้มแก้วกับดัก', shortLabel: 'แก้วกับดัก', path: '/shots', Icon: Bomb },
  { label: 'การ์ดสายแข็ง', shortLabel: 'สายแข็ง', path: '/blackout', Icon: Flame },
];

const AppHeader = () => {
  const { pathname } = useLocation();
  const isHome = pathname === '/';

  return (
    <header className="sticky top-0 z-30 w-full border-b border-white/[0.07] bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-5xl flex-col gap-2.5 px-3 py-2.5 sm:px-6 md:h-16 md:flex-row md:items-center md:justify-between md:py-0">
        {/* Brand Row */}
        <div className="flex shrink-0 items-center justify-between gap-3">
          <Link
            to="/"
            className="group flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/30 transition-transform duration-200 group-hover:scale-105 md:h-9 md:w-9">
              <Spade className="h-4 w-4" strokeWidth={2} />
            </span>
            <div className="flex flex-col leading-none">
              <span className="font-display text-sm font-bold tracking-wide text-foreground sm:text-base">
                Drink &amp; Deal
              </span>
              <span className="hidden text-[11px] text-muted-foreground lg:inline">
                เกมปาร์ตี้กับเพื่อน
              </span>
            </div>
          </Link>

          {!isHome && (
            <Link
              to="/"
              aria-label="กลับหน้าหลัก"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground md:hidden"
            >
              <HomeIcon className="h-3.5 w-3.5" />
              <span>หน้าหลัก</span>
            </Link>
          )}
        </div>

        {/* Navigation Pills — balanced 5-column fit on mobile, compact inline pills on md+ */}
        <nav
          aria-label="เมนูเลือกเกม"
          className="grid w-full grid-cols-5 gap-0.5 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-1 md:flex md:w-auto md:items-center md:gap-1 md:rounded-full"
        >
          {!isHome && (
            <Link
              to="/"
              aria-label="หน้าหลัก"
              className="hidden items-center justify-center rounded-full p-2 text-muted-foreground transition-colors hover:bg-white/[0.06] hover:text-foreground md:flex md:px-2.5"
            >
              <HomeIcon className="h-4 w-4" />
            </Link>
          )}
          {NAV_ITEMS.map(({ label, shortLabel, path, Icon }) => {
            const active = pathname === path;
            return (
              <Link
                key={path}
                to={path}
                className={`flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] leading-tight font-medium transition-all duration-200 sm:text-[11px] md:flex-row md:gap-1.5 md:rounded-full md:px-2.5 md:py-1.5 md:text-xs lg:px-3 lg:text-sm ${
                  active
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-white/[0.06] hover:text-foreground'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="max-w-full truncate whitespace-nowrap md:hidden">
                  {shortLabel}
                </span>
                <span className="hidden whitespace-nowrap md:inline">{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
};

export default AppHeader;
