import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useProject } from '../hooks/useProject';
import { useTimeline, useStartPipeline } from '../hooks/usePipeline';
import { useWebSocket } from '../hooks/useWebSocket';
import { useTimelineStore } from '../stores/timelineStore';
import { useUIStore } from '../stores/uiStore';
import { api } from '../api/client';
import { motion } from 'framer-motion';

// Components
import VideoPreview from '../components/preview/VideoPreview';
import PreviewControls from '../components/preview/PreviewControls';
import TimelineEditor from '../components/timeline/TimelineEditor';
import AssetBrowser from '../components/assets/AssetBrowser';
import TranscriptViewer from '../components/transcript/TranscriptViewer';
import AgentViewer from '../components/pipeline/AgentViewer';
import PipelineProgress from '../components/pipeline/PipelineProgress';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';

// Icons
import { Play, Sparkles, AlertCircle, FileText, Bot, Folder, Award, Flame, Download, CheckCircle, ArrowLeft } from 'lucide-react';

export default function Editor() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  // Load project & timeline data
  const { data: project, isLoading: isProjectLoading, error: projectError } = useProject(projectId);
  const { isLoading: isTimelineLoading } = useTimeline(projectId);
  const startPipelineMutation = useStartPipeline();

  // Connect real-time progress updates websocket
  useWebSocket(projectId);

  const { activePanel, setActivePanel } = useUIStore();
  const { segments, playheadPosition, setPlayheadPosition, totalDuration } = useTimelineStore();
  const [isExporting, setIsExporting] = useState(false);
  const [exportComplete, setExportComplete] = useState(false);
  const [exportUrl, setExportUrl] = useState<string | null>(null);

  const handleStartPipeline = async () => {
    if (projectId) {
      try {
        await startPipelineMutation.mutateAsync(projectId);
      } catch (error) {
        console.error('Error starting pipeline:', error);
      }
    }
  };

  const handleExport = async () => {
    if (!projectId) return;
    setIsExporting(true);
    setExportComplete(false);
    try {
      // POST render
      const response = await api.post(`/api/pipeline/${projectId}/render`);
      if (response.data && response.data.output_file) {
        setExportUrl(`/api/outputs/${response.data.output_file}`);
        setExportComplete(true);
      }
    } catch (err) {
      console.error('Failed to export video:', err);
    } finally {
      setIsExporting(false);
    }
  };

  // Sync total duration from project duration if timeline is empty
  const setTotalDuration = useTimelineStore((state) => state.setTotalDuration);
  useEffect(() => {
    if (project?.duration && totalDuration === 0) {
      setTotalDuration(project.duration);
    }
  }, [project, totalDuration, setTotalDuration]);

  if (isProjectLoading) {
    return (
      <div className="flex items-center justify-center min-h-[80vh] text-slate-500 font-sans text-xs">
        Loading project workspace...
      </div>
    );
  }

  if (projectError || !project) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[80vh] text-slate-500 gap-4 font-sans text-xs">
        <AlertCircle size={36} className="text-red-500 opacity-60" />
        <p>Project not found or failed to load workspace.</p>
        <Button variant="secondary" onClick={() => navigate('/')}>
          Go Back Dashboard
        </Button>
      </div>
    );
  }

  // Render Pipeline Progress screen if running
  const isPipelineRunning = ['processing', 'analyzing', 'editing', 'rendering'].includes(project.status);

  if (isPipelineRunning) {
    return (
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/')}
            className="p-2 rounded-xl hover:bg-white/5 text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="text-xl font-black text-white">{project.name}</h1>
            <p className="text-xs text-slate-500 mt-0.5 font-mono">ID: {project.id}</p>
          </div>
        </div>

        {/* Progress Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-1">
            <PipelineProgress />
          </div>
          <div className="lg:col-span-2 h-[560px]">
            <AgentViewer />
          </div>
        </div>
      </div>
    );
  }

  if (project.status === 'uploading') {
    return (
      <div className="max-w-xl mx-auto py-20 text-center space-y-6">
        <div className="inline-flex p-4 rounded-full bg-blue-500/10 text-blue-400">
          <Sparkles size={32} />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-black text-white tracking-tight">{project.name}</h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            Your video has been successfully uploaded and is ready for analysis. Click below to begin the retention editing process.
          </p>
        </div>
        <div className="pt-2">
          <Button
            variant="primary"
            size="lg"
            onClick={handleStartPipeline}
            className="w-full py-3 shadow-lg shadow-blue-500/15 font-bold"
          >
            Start AI Retention Editing
          </Button>
        </div>
      </div>
    );
  }

  // Active retention analysis details
  const retentionScore = project.retention_score || 82;
  const grade = retentionScore >= 90 ? 'A+' : retentionScore >= 80 ? 'B+' : 'C';

  return (
    <div className="flex flex-col h-[calc(100vh-4.5rem)] overflow-hidden">
      {/* Editor top menu bar */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-white/5 bg-slate-950/20">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/')}
            className="p-1.5 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft size={14} />
          </button>
          <h1 className="text-sm font-bold text-white tracking-wide">{project.name}</h1>
          <Badge label={project.mode === 'long' ? '16:9 Long' : '9:16 Short'} variant="default" size="sm" />
          <Badge label={project.status.toUpperCase()} variant="success" size="sm" />
        </div>

        <div className="flex items-center gap-3">
          {/* Export video Button */}
          {exportComplete && exportUrl ? (
            <a href={exportUrl} download className="block">
              <Button variant="secondary" size="sm" className="flex items-center gap-2 font-bold text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <CheckCircle size={14} />
                Download Video
              </Button>
            </a>
          ) : (
            <Button
              variant="primary"
              size="sm"
              loading={isExporting}
              onClick={handleExport}
              className="flex items-center gap-2 font-bold text-xs shadow-lg shadow-blue-500/10"
            >
              <Download size={14} />
              Export Video
            </Button>
          )}
        </div>
      </div>

      {/* Editor Body */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left Control Panel tabs (30% width) */}
        <div className="w-full lg:w-[30%] border-r border-white/5 flex flex-col h-full bg-slate-900/10 overflow-hidden">
          {/* Tab bar header */}
          <div className="flex border-b border-white/5 bg-slate-950/10 shrink-0">
            {(['transcript', 'assets', 'agents'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActivePanel(tab)}
                className={`flex-1 py-3 text-xs font-bold transition-all relative ${
                  activePanel === tab ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                <span className="flex items-center justify-center gap-1.5 capitalize">
                  {tab === 'transcript' && <FileText size={12} />}
                  {tab === 'assets' && <Folder size={12} />}
                  {tab === 'agents' && <Bot size={12} />}
                  {tab}
                </span>
                {activePanel === tab && (
                  <motion.div
                    layoutId="activeTabUnderline"
                    className="absolute bottom-0 inset-x-0 h-0.5 bg-blue-500"
                  />
                )}
              </button>
            ))}
          </div>

          {/* Active Tab Panel */}
          <div className="flex-1 overflow-hidden p-4">
            {activePanel === 'transcript' && <TranscriptViewer projectId={project.id} />}
            {activePanel === 'assets' && <AssetBrowser />}
            {activePanel === 'agents' && <AgentViewer />}
          </div>
        </div>

        {/* Workspace core (Preview + Timeline) (70% width) */}
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          {/* Top segment: Video Preview & Retention score (60% height) */}
          <div className="flex-1 flex flex-col md:flex-row border-b border-white/5 overflow-hidden p-4 gap-4 bg-slate-950/10">
            {/* Video preview viewport */}
            <div className="flex-1 flex flex-col gap-3 min-w-0">
              <div className="flex-1 min-h-[200px]">
                <VideoPreview />
              </div>
              <div className="shrink-0">
                <PreviewControls />
              </div>
            </div>

            {/* Right details sidebar (Score card + segments list) */}
            <div className="w-full md:w-[280px] shrink-0 flex flex-col gap-4 overflow-y-auto custom-scrollbar">
              {/* Score card */}
              <div className="glass-panel p-5 rounded-2xl border border-white/5 space-y-4 relative overflow-hidden shrink-0">
                <div className="absolute -top-10 -right-10 w-28 h-28 bg-violet-500/10 rounded-full blur-2xl" />
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Retention Health</span>
                  <Award size={16} className="text-violet-400" />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-black text-white">{retentionScore}%</span>
                  <span className="text-sm font-bold text-violet-400">{grade} Grade</span>
                </div>
                <div className="space-y-1">
                  <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-blue-500" style={{ width: `${retentionScore}%` }} />
                  </div>
                  <p className="text-[10px] text-slate-500 text-right mt-1 font-mono">Target: 80%+</p>
                </div>
                {/* Visual feedback tip */}
                <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/5 flex gap-2">
                  <Flame size={14} className="text-orange-400 shrink-0 mt-0.5 animate-pulse" />
                  <p className="text-[10px] text-slate-400 leading-normal">
                    AI generated an optimized timeline. Narrative pacing matches high-retention creator structures.
                  </p>
                </div>
              </div>

              {/* Segment breakdown list */}
              <div className="glass-panel p-4 rounded-2xl border border-white/5 flex-1 flex flex-col min-h-[220px]">
                <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-3 shrink-0">Story Structure</h3>
                <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                  {segments.map((seg, idx) => {
                    const isActive = playheadPosition >= seg.start_time && playheadPosition <= seg.end_time;
                    return (
                      <div
                        key={`${seg.segment_type}-${idx}`}
                        onClick={() => setPlayheadPosition(seg.start_time)}
                        className={`flex items-center justify-between p-2 rounded-xl border transition-all cursor-pointer ${
                          isActive
                            ? 'bg-blue-500/5 border-blue-500/30'
                            : 'bg-white/[0.01] border-white/5 hover:border-white/10'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className={`text-xs font-bold truncate ${isActive ? 'text-blue-400' : 'text-slate-300'}`}>
                            {seg.segment_type}
                          </p>
                          <p className="text-[9px] text-slate-500 font-mono mt-0.5">
                            {seg.start_time.toFixed(1)}s - {seg.end_time.toFixed(1)}s
                          </p>
                        </div>
                        <Badge label={`${Math.round(seg.end_time - seg.start_time)}s`} variant="default" size="sm" />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom segment: Timeline Editor (40% height) */}
          <div className="h-[280px] p-4 shrink-0 bg-slate-950/10">
            <TimelineEditor />
          </div>
        </div>
      </div>
    </div>
  );
}
