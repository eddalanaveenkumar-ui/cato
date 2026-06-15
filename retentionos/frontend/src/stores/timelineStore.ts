import { create } from 'zustand';
import { TimelineSegment } from '../types/timeline';

interface TimelineState {
  segments: TimelineSegment[];
  zoom: number; // Pixels per second
  playheadPosition: number; // Current playback time in seconds
  selectedClipId: string | null;
  isPlaying: boolean;
  totalDuration: number;
  setSegments: (segments: TimelineSegment[]) => void;
  setZoom: (zoom: number) => void;
  setPlayheadPosition: (position: number) => void;
  setSelectedClipId: (clipId: string | null) => void;
  setIsPlaying: (isPlaying: boolean) => void;
  setTotalDuration: (duration: number) => void;
  resetTimeline: () => void;
}

export const useTimelineStore = create<TimelineState>((set) => ({
  segments: [],
  zoom: 15, // Default scale
  playheadPosition: 0.0,
  selectedClipId: null,
  isPlaying: false,
  totalDuration: 0.0,
  setSegments: (segments) => set({ segments }),
  setZoom: (zoom) => set({ zoom: Math.max(5, Math.min(zoom, 100)) }),
  setPlayheadPosition: (position) => set({ playheadPosition: position }),
  setSelectedClipId: (clipId) => set({ selectedClipId: clipId }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setTotalDuration: (totalDuration) => set({ totalDuration }),
  resetTimeline: () =>
    set({
      segments: [],
      playheadPosition: 0.0,
      selectedClipId: null,
      isPlaying: false,
      totalDuration: 0.0,
    }),
}));
