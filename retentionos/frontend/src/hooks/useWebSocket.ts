import { useEffect, useRef } from 'react';
import { usePipelineStore } from '../stores/pipelineStore';
import { useProjectStore } from '../stores/projectStore';

export const useWebSocket = (projectId: string | undefined) => {
  const socketRef = useRef<WebSocket | null>(null);
  const updateStage = usePipelineStore((state) => state.updateStage);
  const addActivity = usePipelineStore((state) => state.addActivity);
  const updateProject = useProjectStore((state) => state.updateProject);

  useEffect(() => {
    if (!projectId) return;

    // Connect to WebSocket server on backend (using proxy/relative address matching ws config)
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const wsUrl = `${protocol}//${host}/ws/pipeline/${projectId}`;
    
    console.log(`Connecting to progress websocket: ${wsUrl}`);
    const ws = new WebSocket(wsUrl);
    socketRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.type === 'stage_update') {
          const { stage, progress, message, data } = payload;
          
          // Determine status
          let status: 'running' | 'complete' | 'error' = 'running';
          if (progress === 100) status = 'complete';
          if (stage === 'error') status = 'error';

          // Update store stage
          updateStage(stage, {
            status,
            progress: status === 'complete' ? 100 : progress,
            message,
          });

          // Translate stage to agent logs activity
          let agentName = 'Orchestrator';
          if (stage === 'transcribing') agentName = 'Whisper Pipeline';
          if (stage === 'vision') agentName = 'Vision Intelligence';
          if (stage === 'scripting') agentName = 'Scripter Agent';
          if (stage === 'editing') agentName = 'Director Agent';
          if (stage === 'rendering') agentName = 'FFmpeg Renderer';

          addActivity({
            agentName,
            action: message,
            timestamp: new Date().toLocaleTimeString(),
            details: data ? JSON.stringify(data) : undefined,
          });

          // Sync complete project updates
          if (status === 'complete' && stage === 'complete') {
            updateProject(projectId, {
              status: 'complete',
              retention_score: data?.retention_score,
              duration: data?.duration,
              output_file: data?.output_file,
            });
          }
        }
      } catch (err) {
        console.error('Error parsing WebSocket message:', err);
      }
    };

    ws.onerror = (err) => {
      console.error('WebSocket encountered an error:', err);
    };

    ws.onclose = () => {
      console.log('WebSocket closed.');
    };

    return () => {
      ws.close();
    };
  }, [projectId, updateStage, addActivity, updateProject]);

  return socketRef;
};
