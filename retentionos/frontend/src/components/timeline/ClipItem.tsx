import { motion } from 'framer-motion';

interface ClipItemProps {
  id: string;
  type: 'video' | 'broll' | 'meme' | 'graphic' | 'caption' | 'sfx' | 'transition';
  start: number;
  end: number;
  label: string;
  zoom: number; // pixels per second
  isSelected: boolean;
  onClick: () => void;
}

export default function ClipItem({ id, type, start, end, label, zoom, isSelected, onClick }: ClipItemProps) {
  const duration = end - start;
  const left = start * zoom;
  const width = duration * zoom;

  const typeStyles = {
    video: 'bg-blue-500/20 border-blue-500/50 text-blue-300 hover:bg-blue-500/30',
    broll: 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/30',
    meme: 'bg-amber-500/20 border-amber-500/50 text-amber-300 hover:bg-amber-500/30',
    graphic: 'bg-orange-500/20 border-orange-500/50 text-orange-300 hover:bg-orange-500/30',
    caption: 'bg-pink-500/20 border-pink-500/50 text-pink-300 hover:bg-pink-500/30',
    sfx: 'bg-purple-500/20 border-purple-500/50 text-purple-300 hover:bg-purple-500/30',
    transition: 'bg-slate-500/20 border-slate-500/50 text-slate-300 hover:bg-slate-500/30',
  };

  const selectedBorder = isSelected ? 'border-2 ring-1 ring-white/20 scale-[1.01] shadow-lg shadow-white/5 z-20' : 'border border-white/10 z-10';

  return (
    <motion.div
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`absolute top-1 bottom-1 rounded-lg px-2 flex items-center justify-between text-xs font-semibold select-none cursor-pointer overflow-hidden backdrop-blur-sm transition-shadow duration-150 ${typeStyles[type]} ${selectedBorder}`}
      style={{ left: `${left}px`, width: `${width}px` }}
      layoutId={`clip-${id}`}
      whileHover={{ y: -1 }}
      transition={{ type: 'spring', stiffness: 350, damping: 25 }}
    >
      <span className="truncate pr-1 select-none">{label}</span>
      <span className="text-[9px] opacity-60 shrink-0 font-mono select-none">
        {duration.toFixed(1)}s
      </span>
    </motion.div>
  );
}
