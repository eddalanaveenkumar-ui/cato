import React, { useRef, useEffect, useMemo } from 'react';
import { useTimelineStore } from '../../stores/timelineStore';
import { useProjectStore } from '../../stores/projectStore';

export default function VideoPreview() {
  const { currentProject } = useProjectStore();
  const {
    playheadPosition,
    isPlaying,
    segments,
    setPlayheadPosition,
    setIsPlaying,
  } = useTimelineStore();

  const videoRef = useRef<HTMLVideoElement>(null);

  // Sync play/pause state from store to video element
  useEffect(() => {
    if (!videoRef.current) return;
    if (isPlaying && videoRef.current.paused) {
      videoRef.current.play().catch((err) => {
        console.error('Error starting video playback:', err);
        setIsPlaying(false);
      });
    } else if (!isPlaying && !videoRef.current.paused) {
      videoRef.current.pause();
    }
  }, [isPlaying, setIsPlaying]);

  // Sync playhead position from store to video element (only when not playing, to avoid loops)
  useEffect(() => {
    if (!videoRef.current) return;
    // Calculate difference; if small, ignore to avoid feedback loop
    const diff = Math.abs(videoRef.current.currentTime - playheadPosition);
    if (diff > 0.3) {
      videoRef.current.currentTime = playheadPosition;
    }
  }, [playheadPosition]);

  // Video time update event handler
  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    // Only update store if the video is actually playing to prevent feedback loop
    if (isPlaying) {
      setPlayheadPosition(videoRef.current.currentTime);
    }
  };

  const handleVideoEnded = () => {
    setIsPlaying(false);
  };

  // Find the current active narrative segment
  const activeSegment = useMemo(() => {
    return segments.find(
      (seg) => playheadPosition >= seg.start_time && playheadPosition <= seg.end_time
    );
  }, [segments, playheadPosition]);

  // Find the current active caption
  const activeCaption = useMemo(() => {
    if (!activeSegment) return null;
    return activeSegment.captions.find(
      (cap) => playheadPosition >= cap.start && playheadPosition <= cap.end
    );
  }, [activeSegment, playheadPosition]);

  const videoSrc = currentProject
    ? `/api/uploads/${currentProject.video_file}` // fallback to base file
    : '';

  const isShorts = currentProject?.mode === 'short';

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-slate-950/60 rounded-2xl overflow-hidden border border-white/5 shadow-2xl">
      {/* Video Container with correct Aspect Ratio */}
      <div 
        className={`relative max-w-full max-h-full ${
          isShorts ? 'aspect-[9/16] h-full py-2' : 'aspect-video w-full'
        }`}
      >
        {videoSrc ? (
          <video
            ref={videoRef}
            src={videoSrc}
            className="w-full h-full object-contain rounded-lg"
            onTimeUpdate={handleTimeUpdate}
            onEnded={handleVideoEnded}
            playsInline
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-slate-500 font-sans text-sm bg-slate-900/40 rounded-lg">
            No video loaded
          </div>
        )}

        {/* Dynamic Segment Overlay */}
        {activeSegment && (
          <div className="absolute top-4 left-4 px-3 py-1 rounded bg-slate-950/80 backdrop-blur border border-white/10 text-[10px] font-bold text-violet-400 select-none shadow">
            Segment: {activeSegment.segment_type}
          </div>
        )}

        {/* Premium Caption Overlay */}
        {activeCaption && (
          <div className="absolute bottom-12 left-1/2 transform -translate-x-1/2 w-4/5 text-center px-4 py-2 pointer-events-none select-none z-10">
            <p className="text-xl md:text-2xl font-black tracking-wider text-yellow-400 uppercase drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)] leading-snug font-sans">
              {activeCaption.text}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
