import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const NAV_ITEMS = [
  { label: 'ไพ่ปาร์ตี้', shortLabel: 'ไพ่', path: '/cards' },
  { label: 'ลูกเต๋า 3D', shortLabel: 'ลูกเต๋า', path: '/dice' },
  { label: 'วงล้อสุ่ม', shortLabel: 'วงล้อ', path: '/wheel' },
  { label: 'จิ้มแก้วกับดัก', shortLabel: 'แก้วกับดัก', path: '/shots' },
  { label: 'การ์ดสายแข็ง', shortLabel: 'สายแข็ง', path: '/blackout' },
];

const AppHeader = () => {
  const { pathname } = useLocation();
  const isHome = pathname === '/';

  return (
    <header className="sticky top-0 z-30 w-full border-b border-primary/30 bg-felt-header pt-[env(safe-area-inset-top)] shadow-[0_10px_28px_-14px_rgba(2,8,5,0.92),inset_0_1px_0_rgba(246,241,227,0.06)]">
      <div className="mx-auto max-w-6xl pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))]">
        {/* Top Brand + Desktop Nav Row */}
        <div className="flex h-12 items-center justify-between gap-2 sm:gap-3 md:h-16 lg:gap-4">
          <Link
            to="/"
            className="group flex shrink-0 items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-primary sm:gap-2.5 lg:gap-3"
          >
            {/* Brass Club Crest */}
            <span
              aria-hidden="true"
              className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-primary/50 bg-felt-elevated text-primary shadow-[inset_0_1px_0_rgba(246,241,227,0.14),0_2px_0_0_#06140E] transition-transform duration-150 group-hover:-translate-y-0.5 group-active:translate-y-0 lg:h-9 lg:w-9"
            >
              <span className="font-serif text-base leading-none lg:text-lg">♠</span>
            </span>

            <div className="flex items-baseline gap-2.5">
              <span className="whitespace-nowrap font-serif text-lg font-bold leading-none tracking-tight text-ivory sm:text-xl">
                Drink &amp; Deal
              </span>
              <span className="hidden h-3 w-px bg-primary/30 lg:inline-block" aria-hidden="true" />
              <span className="hidden whitespace-nowrap text-xs font-medium leading-normal tracking-normal text-muted-foreground lg:inline">
                โต๊ะเกมวงเหล้า
              </span>
            </div>
          </Link>

          {/* Desktop & Tablet Navigation — single-line safe on 768px–834px iPad portrait */}
          <nav aria-label="เมนูเลือกเกม" className="hidden h-full min-w-0 items-center gap-0.5 md:flex lg:gap-1">
            {!isHome && (
              <>
                <Link
                  to="/"
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:text-ivory lg:gap-1.5 lg:px-2.5"
                >
                  <ArrowLeft className="h-3.5 w-3.5 text-primary/80" />
                  <span className="whitespace-nowrap">หน้าโต๊ะ</span>
                </Link>
                <span className="mx-1 h-4 w-px shrink-0 bg-primary/20 lg:mx-1.5" aria-hidden="true" />
              </>
            )}
            {NAV_ITEMS.map(({ label, path }) => {
              const active = pathname === path;
              return (
                <Link
                  key={path}
                  to={path}
                  aria-current={active ? 'page' : undefined}
                  className={`relative flex h-full shrink-0 items-center px-2 text-[13px] font-medium transition-colors lg:px-3.5 lg:text-sm ${
                    active
                      ? 'text-primary'
                      : 'text-ivory/75 hover:text-ivory'
                  }`}
                >
                  <span className="whitespace-nowrap">{label}</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute right-1.5 bottom-0 left-1.5 h-[2.5px] rounded-t-full bg-primary lg:right-2.5 lg:left-2.5"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Mobile Back to Home */}
          {!isHome && (
            <Link
              to="/"
              aria-label="กลับหน้าโต๊ะ"
              className="relative inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-primary/25 bg-felt-elevated px-3 py-1.5 text-xs font-medium text-ivory/90 shadow-felt-press transition-transform before:absolute before:-inset-1 before:content-[''] active:translate-y-[1px] md:hidden"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-primary" />
              <span>หน้าโต๊ะ</span>
            </Link>
          )}
        </div>

        {/* Mobile Tab Strip — 44px tap targets with Thai vowel/tone-mark safe padding */}
        <nav
          aria-label="เมนูเลือกเกมมือถือ"
          className="grid grid-cols-5 border-t border-primary/15 md:hidden"
        >
          {NAV_ITEMS.map(({ shortLabel, label, path }) => {
            const active = pathname === path;
            return (
              <Link
                key={path}
                to={path}
                aria-label={label}
                aria-current={active ? 'page' : undefined}
                className={`relative flex min-h-[44px] items-center justify-center py-2 text-center text-xs font-semibold transition-colors ${
                  active ? 'text-primary' : 'text-ivory/70 hover:text-ivory'
                }`}
              >
                <span className="truncate px-1 py-0.5 leading-normal">{shortLabel}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute right-2 bottom-0 left-2 h-[2px] rounded-t-full bg-primary"
                  />
                )}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
};

export default AppHeader;
