import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { DEFAULT_RULES, RANKS, type Rank } from '@/lib/gameData';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';

interface Props {
  rules: Record<Rank, string>;
  onSave: (rules: Record<Rank, string>) => void;
}

const RulesModal = ({ rules, onSave }: Props) => {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(rules);

  const handleOpen = (o: boolean) => {
    if (o) setDraft({ ...rules });
    setOpen(o);
  };

  const handleResetDefaults = () => {
    setDraft({ ...DEFAULT_RULES });
  };

  const handleSave = () => {
    onSave(draft);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <SlidersHorizontal className="h-3.5 w-3.5 text-primary/80" />
          <span>ตั้งค่ากติกา</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[min(85dvh,calc(var(--app-height,100dvh)-2rem))] max-w-md flex-col gap-0 overflow-hidden p-0">
        <div className="border-b border-primary/20 px-5 pt-5 pb-4 sm:px-6">
          <DialogHeader className="text-left">
            <DialogTitle>ตั้งค่ากติกาไพ่ปาร์ตี้</DialogTitle>
            <DialogDescription className="text-xs">
              แก้กติกาของแต่ละแต้มให้เข้าทางวงเพื่อนได้เลย
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
          {RANKS.map((rank) => (
            <div key={rank} className="flex items-center gap-3">
              <span className="ivory-stock flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-ivory-edge font-serif text-sm font-extrabold text-card-black shadow-sm">
                {rank}
              </span>
              <Input
                value={draft[rank]}
                onChange={(e) => setDraft({ ...draft, [rank]: e.target.value })}
                placeholder={`กติกาของไพ่ ${rank}`}
                className="h-10 text-sm"
              />
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2.5 border-t border-primary/20 bg-felt-deep/65 px-5 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-6">
          <Button
            type="button"
            variant="outline"
            onClick={handleResetDefaults}
            className="gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>กติกาเดิม</span>
          </Button>
          <Button type="button" onClick={handleSave} className="flex-1">
            บันทึกกติกา
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default RulesModal;
