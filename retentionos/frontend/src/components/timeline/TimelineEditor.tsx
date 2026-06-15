import React, { useRef, useEffect } from 'react';
import { useTimelineStore } from '../../stores/timelineStore';
import TimelineRuler from './TimelineRuler';
import TimelineTrack from './TimelineTrack';
import ClipItem from './ClipItem';
import { Film, Image, Type, Volume2, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';

export default function TimelineEditor() {
  const {
    segments,
    zoom,
    playheadPosition,
    selectedClipId,
    totalDuration,
    setZoom,
    setPlayheadPosition,
    setSelectedClipId,
  } = useTimelineStore();

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const trackContainerRef = useRef<HTMLDivElement>(null);

  // Compute total width based on duration and zoom
  const trackWidth = totalDuration * zoom;

  // Sync scroll on dragging playhead or other interactions
  const handleSeek = (time: number) => {
    setPlayheadPosition(time);
  };

  const handleZoomIn = () => setZoom(zoom + 5);
  const handleZoomOut = () => setZoom(zoom - 5);

  // Parse all clips out from segments for easier rendering on respective tracks
  const tracksData = React.useMemo(() => {
    const videoClips: any[] = [];
    const brollClips: any[] = [];
    const captionClips: any[] = [];
    const sfxClips: any[] = [];
    const transitionClips: any[] = [];

    segments.forEach((seg) => {
      seg.clips.forEach((clip) => {
        const item = {
          id: clip.id,
          label: clip.label,
          start: clip.timeline_start,
          end: clip.timeline_end,
          type: clip.type,
        };
        if (clip.type === 'video') videoClips.push(item);
        else if (clip.type === 'broll' || clip.type === 'meme') brollClips.push(item);
        else if (clip.type === 'graphic') brollClips.push(item);
      });

      seg.captions.forEach((cap) => {
        captionClips.push({
          id: cap.id,
          label: cap.text,
          start: cap.start,
          end: cap.end,
          type: 'caption',
        });
      });

      seg.sfx.forEach((sfx) => {
        sfxClips.push({
          id: sfx.id,
          label: sfx.name,
          start: sfx.start,
          end: sfx.start + sfx.duration,
          type: 'sfx',
        });
      });

      seg.transitions.forEach((trans) => {
        transitionClips.push({
          id: trans.id,
          label: trans.type.toUpperCase(),
          start: trans.start,
          end: trans.start + trans.duration,
          type: 'transition',
        });
      });
    });

    return { videoClips, brollClips, captionClips, sfxClips, transitionClips };
  }, [segments]);

  // Click handler to move playhead on the track body
  const handleTrackAreaClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (trackContainerRef.current) {
      const rect = trackContainerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const clickTime = Math.max(0, Math.min(totalDuration, x / zoom));
      setPlayheadPosition(clickTime);
    }
  };

  // Playhead dragging logic
  const handlePlayheadMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (trackContainerRef.current) {
        const rect = trackContainerRef.current.getBoundingClientRect();
        const x = moveEvent.clientX - rect.left;
        const newTime = Math.max(0, Math.min(totalDuration, x / zoom));
        setPlayheadPosition(newTime);
      }
    };

    const handleMouseUp = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const getSegmentColor = (type: string) => {
    const t = type.toLowerCase();
    if (t.includes('hook')) return 'border-red-500 bg-red-500/10 text-red-300';
    if (t.includes('problem') || t.includes('question') || t.includes('setup')) return 'border-orange-500 bg-orange-500/10 text-orange-300';
    if (t.includes('reveal') || t.includes('result') || t.includes('punchline')) return 'border-emerald-500 bg-emerald-500/10 text-emerald-300';
    if (t.includes('verdict') || t.includes('lesson') || t.includes('outro') || t.includes('summary')) return 'border-violet-500 bg-violet-500/10 text-violet-300';
    return 'border-blue-500 bg-blue-500/10 text-blue-300';
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-2xl overflow-hidden">
      {/* Editor Controls / Toolbar */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-white/5 bg-slate-950/20">
        <div className="flex items-center gap-2">
          <Film size={16} className="text-blue-400" />
          <h3 className="text-xs font-bold text-white tracking-wider uppercase">Timeline Sequence</h3>
        </div>
        <div className="flex items-center gap-4">
          {/* Zoom controls */}
          <div className="flex items-center gap-1.5 bg-slate-950/60 p-1 rounded-lg border border-white/5">
            <button
              onClick={handleZoomOut}
              className="p-1 rounded hover:bg-white/5 text-slate-400 hover:text-white transition-colors"
            >
              <ZoomOut size={14} />
            </button>
            <span className="text-[10px] font-mono text-slate-400 select-none w-10 text-center">
              {zoom}px/s
            </span>
            <button
              onClick={handleZoomIn}
              className="p-1 rounded hover:bg-white/5 text-slate-400 hover:text-white transition-colors"
            >
              <ZoomIn size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Editor Workspace */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        {/* Scrollable Container (both ruler and tracks share horizontal scroll) */}
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-x-auto overflow-y-hidden flex flex-col relative custom-scrollbar"
        >
          {/* Top header spacing matching track labels (sticky left side) */}
          <div className="flex bg-slate-950/40 z-30">
            <div className="w-32 shrink-0 border-r border-white/5 bg-slate-900/80 sticky left-0 z-40 h-7 flex items-center px-4">
              <span className="text-[10px] font-bold text-slate-500 uppercase select-none">Segments</span>
            </div>
            <div className="flex-1 relative">
              <TimelineRuler duration={totalDuration} zoom={zoom} onSeek={handleSeek} />
            </div>
          </div>

          {/* Segment Bar (shows hook, problem, discovery etc.) */}
          <div className="flex border-b border-white/5 bg-slate-950/20 z-20">
            <div className="w-32 shrink-0 border-r border-white/5 bg-slate-900/60 sticky left-0 z-40 h-6" />
            <div className="flex-1 relative h-6 overflow-hidden" style={{ width: `${trackWidth}px` }}>
              {segments.map((seg, idx) => {
                const startX = seg.start_time * zoom;
                const segWidth = (seg.end_time - seg.start_time) * zoom;
                return (
                  <div
                    key={`${seg.segment_type}-${idx}`}
                    className={`absolute inset-y-0.5 border-l border-r border-dashed rounded px-1.5 flex items-center text-[10px] font-bold select-none truncate ${getSegmentColor(
                      seg.segment_type
                    )}`}
                    style={{ left: `${startX}px`, width: `${segWidth}px` }}
                  >
                    {seg.segment_type}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Main Track Workspace */}
          <div
            ref={trackContainerRef}
            onClick={handleTrackAreaClick}
            className="flex-1 relative select-none"
            style={{ width: `calc(${trackWidth}px + 8rem)` }}
          >
            {/* Tracks */}
            <TimelineTrack label="A1: Base Video" icon={<Film size={14} />} width={trackWidth}>
              {tracksData.videoClips.map((clip) => (
                <ClipItem
                  key={clip.id}
                  {...clip}
                  zoom={zoom}
                  isSelected={selectedClipId === clip.id}
                  onClick={() => setSelectedClipId(clip.id)}
                />
              ))}
            </TimelineTrack>

            <TimelineTrack label="A2: B-Roll / Memes" icon={<Image size={14} />} width={trackWidth}>
              {tracksData.brollClips.map((clip) => (
                <ClipItem
                  key={clip.id}
                  {...clip}
                  zoom={zoom}
                  isSelected={selectedClipId === clip.id}
                  onClick={() => setSelectedClipId(clip.id)}
                />
              ))}
            </TimelineTrack>

            <TimelineTrack label="T1: Captions" icon={<Type size={14} />} width={trackWidth}>
              {tracksData.captionClips.map((clip) => (
                <ClipItem
                  key={clip.id}
                  {...clip}
                  zoom={zoom}
                  isSelected={selectedClipId === clip.id}
                  onClick={() => setSelectedClipId(clip.id)}
                />
              ))}
            </TimelineTrack>

            <TimelineTrack label="S1: SFX Audio" icon={<Volume2 size={14} />} width={trackWidth}>
              {tracksData.sfxClips.map((clip) => (
                <ClipItem
                  key={clip.id}
                  {...clip}
                  zoom={zoom}
                  isSelected={selectedClipId === clip.id}
                  onClick={() => setSelectedClipId(clip.id)}
                />
              ))}
            </TimelineTrack>

            <TimelineTrack label="Transitions" icon={<Maximize2 size={14} />} width={trackWidth}>
              {tracksData.transitionClips.map((clip) => (
                <ClipItem
                  key={clip.id}
                  {...clip}
                  zoom={zoom}
                  isSelected={selectedClipId === clip.id}
                  onClick={() => setSelectedClipId(clip.id)}
                />
              ))}
            </TimelineTrack>

            {/* Playhead line (scrolling with content, offset by track labels size which is 32rem or 128px) */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-30 pointer-events-none"
              style={{ left: `calc(8rem + ${playheadPosition * zoom}px)` }}
            >
              {/* Playhead handle */}
              <div
                className="absolute -top-1 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-red-500 rotate-45 cursor-ew-resize pointer-events-auto shadow-md"
                onMouseDown={handlePlayheadMouseDown}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
