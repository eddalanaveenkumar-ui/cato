import { useState, useMemo } from 'react';
import { useTranscript } from '../../hooks/usePipeline';
import { useTimelineStore } from '../../stores/timelineStore';
import { Search, FileText } from 'lucide-react';

interface TranscriptViewerProps {
  projectId: string | undefined;
}

export default function TranscriptViewer({ projectId }: TranscriptViewerProps) {
  const { data: transcript, isLoading } = useTranscript(projectId);
  const { playheadPosition, setPlayheadPosition, segments } = useTimelineStore();
  const [searchQuery, setSearchQuery] = useState('');

  // Group words by narrative segments from the timeline
  const groupedSegments = useMemo(() => {
    if (!transcript || !transcript.words) return [];

    const words = transcript.words;
    
    if (!segments || segments.length === 0) {
      // Fallback: If no segments exist yet, return a single generic group
      return [
        {
          type: 'Transcript',
          startTime: 0,
          endTime: transcript.duration || 0,
          words: words,
        },
      ];
    }

    return segments.map((seg) => {
      const segWords = words.filter(
        (w: any) => w.start >= seg.start_time && w.start <= seg.end_time
      );
      return {
        type: seg.segment_type,
        startTime: seg.start_time,
        endTime: seg.end_time,
        words: segWords,
      };
    });
  }, [transcript, segments]);

  const handleWordClick = (start: number) => {
    setPlayheadPosition(start);
  };

  const getHighlightClass = (start: number, end: number) => {
    if (playheadPosition >= start && playheadPosition <= end) {
      return 'bg-yellow-400 text-slate-950 font-bold px-1 rounded shadow-md scale-105 z-10 transition-all';
    }
    return 'text-slate-300 hover:text-white hover:bg-white/5 px-0.5 rounded cursor-pointer transition-colors';
  };

  const filteredSegments = useMemo(() => {
    if (!searchQuery) return groupedSegments;
    const query = searchQuery.toLowerCase();
    
    return groupedSegments.map((seg) => {
      const filteredWords = seg.words.filter((w: any) =>
        w.word.toLowerCase().includes(query)
      );
      return { ...seg, words: filteredWords };
    }).filter((seg) => seg.words.length > 0);
  }, [groupedSegments, searchQuery]);

  return (
    <div className="flex flex-col h-full bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-2xl overflow-hidden">
      {/* Search Header */}
      <div className="p-4 border-b border-white/5 space-y-3 bg-slate-950/20">
        <div className="flex items-center gap-2">
          <FileText size={16} className="text-pink-400" />
          <h3 className="text-xs font-bold text-white tracking-wider uppercase">Interactive Transcript</h3>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search words..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs text-white bg-slate-950/60 rounded-xl border border-white/5 placeholder-slate-500 focus:outline-none focus:border-pink-500/50 transition-colors"
          />
        </div>
      </div>

      {/* Transcript Scrollable content */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6 custom-scrollbar">
        {isLoading ? (
          <div className="flex items-center justify-center h-full text-slate-500 font-sans text-xs">
            Loading transcript...
          </div>
        ) : filteredSegments.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-500 gap-2 font-sans text-xs">
            <p>No words found.</p>
          </div>
        ) : (
          filteredSegments.map((seg, sIdx) => (
            <div key={`${seg.type}-${sIdx}`} className="space-y-2">
              {/* Segment Header Divider */}
              <div className="flex items-center gap-3">
                <span className="text-[10px] font-bold text-pink-400/80 uppercase tracking-widest shrink-0">
                  {seg.type}
                </span>
                <div className="h-px bg-white/5 flex-1" />
                <span className="text-[9px] font-mono text-slate-500 shrink-0">
                  {seg.startTime.toFixed(1)}s - {seg.endTime.toFixed(1)}s
                </span>
              </div>

              {/* Segment Words */}
              <div className="flex flex-wrap gap-x-1.5 gap-y-2 leading-relaxed text-sm font-sans pl-2">
                {seg.words.map((w: any, wIdx: number) => (
                  <span
                    key={`${w.word}-${wIdx}`}
                    onClick={() => handleWordClick(w.start)}
                    className={getHighlightClass(w.start, w.end)}
                  >
                    {w.word}
                  </span>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
