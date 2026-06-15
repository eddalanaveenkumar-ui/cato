import { useMemo } from 'react';

interface TimelineRulerProps {
  duration: number;
  zoom: number; // pixels per second
  onSeek: (time: number) => void;
}

export default function TimelineRuler({ duration, zoom, onSeek }: TimelineRulerProps) {
  const width = duration * zoom;

  const rulerTicks = useMemo(() => {
    const ticks = [];
    const increment = zoom > 40 ? 1 : zoom > 15 ? 2 : zoom > 5 ? 5 : 10; // step size in seconds

    for (let time = 0; time <= duration; time += increment) {
      const minutes = Math.floor(time / 60);
      const seconds = Math.floor(time % 60);
      const label = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
      
      ticks.push(
        <div
          key={time}
          className="absolute top-0 flex flex-col items-start h-full"
          style={{ left: `${time * zoom}px` }}
        >
          {/* Tick mark */}
          <div className="h-2 w-px bg-slate-600" />
          {/* Label */}
          <span className="text-[10px] text-slate-500 font-mono mt-1 transform -translate-x-1/2 select-none">
            {label}
          </span>
        </div>
      );

      // Add sub-ticks if room permits
      if (increment > 1) {
        const subIncrement = increment / 5;
        for (let sub = time + subIncrement; sub < time + increment && sub <= duration; sub += subIncrement) {
          ticks.push(
            <div
              key={`sub-${sub}`}
              className="absolute top-0 h-1 w-px bg-slate-700/50"
              style={{ left: `${sub * zoom}px` }}
            />
          );
        }
      }
    }
    return ticks;
  }, [duration, zoom]);

  const handleRulerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const clickTime = Math.max(0, Math.min(duration, x / zoom));
    onSeek(clickTime);
  };

  return (
    <div 
      className="relative h-7 border-b border-white/5 bg-slate-950/40 cursor-ew-resize select-none overflow-hidden"
      style={{ width: `${width}px` }}
      onClick={handleRulerClick}
    >
      {rulerTicks}
    </div>
  );
}
