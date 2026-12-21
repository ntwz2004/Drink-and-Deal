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
      <DialogContent className="max-h-[85vh] max-w-md overflow-y-auto">
        <DialogHeader className="text-left">
          <DialogTitle>ตั้งค่ากติกาไพ่ปาร์ตี้</DialogTitle>
          <DialogDescription className="text-xs">
            แก้กติกาของแต่ละแต้มให้เข้าทางวงเพื่อนได้เลย
          </DialogDescription>
        </DialogHeader>

        <div className="mt-3 space-y-2.5">
          {RANKS.map((rank) => (
            <div key={rank} className="flex items-center gap-3">
              <span className="ivory-stock flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#C6B89A] font-serif text-sm font-extrabold text-card-black shadow-sm">
                {rank}
              </span>
              <Input
                value={draft[rank]}
                onChange={(e) => setDraft({ ...draft, [rank]: e.target.value })}
                placeholder={`กติกาของไพ่ ${rank}`}
                className="h-9 text-sm"
              />
            </div>
          ))}
        </div>

        <div className="mt-5 flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={handleResetDefaults}
            className="gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>ค่าเริ่มต้น</span>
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
