import { create } from 'zustand';
import { PipelineStage, AgentActivity } from '../types/pipeline';

interface PipelineState {
  stages: PipelineStage[];
  currentStageId: string | null;
  overallProgress: number;
  agentActivities: AgentActivity[];
  setStages: (stages: PipelineStage[]) => void;
  updateStage: (stageId: string, updates: Partial<PipelineStage>) => void;
  addActivity: (activity: AgentActivity) => void;
  resetPipeline: () => void;
}

const defaultStages: PipelineStage[] = [
  { id: 'transcribing', name: 'Whisper Speech Transcription', status: 'pending', progress: 0, message: 'Waiting for audio stream...' },
  { id: 'vision', name: 'Qwen VL Scene Analysis', status: 'pending', progress: 0, message: 'Waiting for frames extraction...' },
  { id: 'scripting', name: 'Video Scripter Narrative Classifier', status: 'pending', progress: 0, message: 'Waiting for structure analysis...' },
  { id: 'editing', name: 'Director Workers Timeline Assembly', status: 'pending', progress: 0, message: 'Waiting for timeline placement...' },
  { id: 'rendering', name: 'FFmpeg Multi-pass Render', status: 'pending', progress: 0, message: 'Waiting for video compile...' },
];

export const usePipelineStore = create<PipelineState>((set) => ({
  stages: defaultStages,
  currentStageId: null,
  overallProgress: 0,
  agentActivities: [],
  setStages: (stages) => set({ stages }),
  updateStage: (stageId, updates) =>
    set((state) => {
      const updatedStages = state.stages.map((s) =>
        s.id === stageId ? { ...s, ...updates } : s
      );
      
      // Calculate overall progress based on individual weights
      const totalProgress = updatedStages.reduce((acc, s) => acc + s.progress, 0);
      const avgProgress = totalProgress / updatedStages.length;
      
      const runningStage = updatedStages.find((s) => s.status === 'running');

      return {
        stages: updatedStages,
        currentStageId: runningStage ? runningStage.id : state.currentStageId,
        overallProgress: Math.round(avgProgress),
      };
    }),
  addActivity: (activity) =>
    set((state) => ({ agentActivities: [activity, ...state.agentActivities].slice(0, 100) })),
  resetPipeline: () => set({ stages: defaultStages, currentStageId: null, overallProgress: 0, agentActivities: [] }),
}));
