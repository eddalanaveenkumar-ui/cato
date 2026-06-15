import { useTimelineStore } from '../../stores/timelineStore';
import { Play, Pause, RotateCcw, Volume2, Maximize } from 'lucide-react';
import { useState } from 'react';

export default function PreviewControls() {
  const {
    playheadPosition,
    isPlaying,
    totalDuration,
    setIsPlaying,
    setPlayheadPosition,
  } = useTimelineStore();

  const [volume, setVolume] = useState(80);
  const [speed, setSpeed] = useState(1);

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
  };

  const handleReset = () => {
    setPlayheadPosition(0);
    setIsPlaying(false);
  };

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    const ms = Math.floor((time % 1) * 10);
    return `${minutes.toString().padStart(2, '0')}:${seconds
      .toString()
      .padStart(2, '0')}.${ms}`;
  };

  const handleProgressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPlayheadPosition(parseFloat(e.target.value));
  };

  return (
    <div className="flex flex-col gap-2 p-4 bg-slate-900/60 backdrop-blur-xl border border-white/5 rounded-2xl shadow-xl">
      {/* Slider Progress Bar */}
      <div className="flex items-center gap-3 w-full">
        <span className="text-[10px] font-mono text-slate-400 select-none">
          {formatTime(playheadPosition)}
        </span>
        <input
          type="range"
          min={0}
          max={totalDuration || 100}
          step={0.05}
          value={playheadPosition}
          onChange={handleProgressChange}
          className="flex-1 h-1 bg-white/10 rounded-full appearance-none cursor-pointer accent-blue-500 focus:outline-none"
        />
        <span className="text-[10px] font-mono text-slate-400 select-none">
          {formatTime(totalDuration)}
        </span>
      </div>

      {/* Control buttons */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Reset button */}
          <button
            onClick={handleReset}
            className="p-2 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white transition-colors"
            title="Reset to Start"
          >
            <RotateCcw size={16} />
          </button>

          {/* Play/Pause */}
          <button
            onClick={togglePlay}
            className="p-2.5 rounded-full bg-gradient-to-r from-blue-500 to-violet-500 text-white hover:scale-105 active:scale-95 transition-all shadow"
          >
            {isPlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
          </button>
        </div>

        {/* Right side controls */}
        <div className="flex items-center gap-5">
          {/* Speed Selector */}
          <div className="flex items-center gap-1 bg-slate-950/40 px-2 py-1 rounded border border-white/5">
            <span className="text-[9px] text-slate-500 font-bold uppercase select-none">Speed</span>
            <select
              value={speed}
              onChange={(e) => setSpeed(parseFloat(e.target.value))}
              className="bg-transparent text-[10px] text-slate-300 font-bold font-mono focus:outline-none cursor-pointer"
            >
              <option value={0.5} className="bg-slate-900">0.5x</option>
              <option value={1} className="bg-slate-900">1.0x</option>
              <option value={1.5} className="bg-slate-900">1.5x</option>
              <option value={2} className="bg-slate-900">2.0x</option>
            </select>
          </div>

          {/* Volume Control */}
          <div className="flex items-center gap-2">
            <Volume2 size={16} className="text-slate-400" />
            <input
              type="range"
              min={0}
              max={100}
              value={volume}
              onChange={(e) => setVolume(parseInt(e.target.value))}
              className="w-16 h-1 bg-white/10 rounded-full appearance-none cursor-pointer accent-slate-400 focus:outline-none"
            />
          </div>

          {/* Fullscreen Toggle */}
          <button className="p-2 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white transition-colors">
            <Maximize size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
