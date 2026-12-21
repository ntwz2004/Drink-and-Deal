import { useLocation, Link } from 'react-router-dom';
import { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import AppHeader from '@/components/AppHeader';

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error('404 Error: User attempted to access non-existent route:', location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col">
      <AppHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <div className="felt-panel w-full max-w-md p-8 text-center animate-scale-in">
          {/* Misdealt Ivory Card Prop */}
          <div
            aria-hidden="true"
            className="ivory-stock mx-auto mb-5 flex h-24 w-[72px] -rotate-6 flex-col items-center justify-center rounded-xl border border-[#C6B89A] shadow-card-physical"
          >
            <span className="font-serif text-3xl font-extrabold leading-none text-card-red">?</span>
            <span className="mt-1 font-serif text-sm text-card-black">♠</span>
          </div>

          <p className="font-serif text-xs font-bold tracking-[0.22em] text-primary">
            TABLE 404 · MISDEALT CARD
          </p>
          <h1 className="mt-2 font-display text-2xl font-bold text-ivory">
            หาโต๊ะนี้ไม่เจอครับ
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            ดูเหมือนจะเดินหลงมาผิดโต๊ะ กดกลับไปเลือกเกมที่หน้าหลักได้เลย
          </p>
          <Button asChild className="mt-6 gap-2 px-6">
            <Link to="/">
              <ArrowLeft className="h-4 w-4" />
              กลับไปหน้าโต๊ะ
            </Link>
          </Button>
        </div>
      </main>
    </div>
  );
};

export default NotFound;
