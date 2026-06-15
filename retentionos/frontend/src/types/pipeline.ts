export interface PipelineStage {
  id: string;
  name: string;
  status: 'pending' | 'running' | 'complete' | 'error';
  progress: number;
  message: string;
  data?: any;
}

export interface AgentActivity {
  agentName: string;
  action: string;
  timestamp: string;
  details?: string;
}
