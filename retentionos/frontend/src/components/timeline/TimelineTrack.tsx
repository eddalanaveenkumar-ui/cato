import React from 'react';

interface TimelineTrackProps {
  label: string;
  icon: React.ReactNode;
  width: number;
  children: React.ReactNode;
}

export default function TimelineTrack({ label, icon, width, children }: TimelineTrackProps) {
  return (
    <div className="flex h-12 border-b border-white/5 group bg-slate-950/10 hover:bg-slate-950/20 transition-colors">
      {/* Track Label (Sticky Left side) */}
      <div className="w-32 shrink-0 flex items-center gap-2 px-4 border-r border-white/5 bg-slate-900/60 z-20 select-none">
        <span className="text-slate-400 group-hover:text-slate-200 transition-colors">
          {icon}
        </span>
        <span className="text-xs font-semibold text-slate-300 group-hover:text-white transition-colors truncate">
          {label}
        </span>
      </div>

      {/* Track Workspace (Scrollable/Absolute Clip Container) */}
      <div className="relative flex-1 overflow-hidden">
        {/* Subtle grid lines */}
        <div 
          className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.015)_1px,transparent_1px)]"
          style={{ 
            width: `${width}px`,
            backgroundSize: '15px 100%' 
          }} 
        />
        <div className="relative h-full" style={{ width: `${width}px` }}>
          {children}
        </div>
      </div>
    </div>
  );
}
