import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { pipelineApi } from '../api/pipeline';
import { useTimelineStore } from '../stores/timelineStore';
import { useProjectStore } from '../stores/projectStore';

export const useTimeline = (projectId: string | undefined) => {
  const setSegments = useTimelineStore((state) => state.setSegments);
  const setTotalDuration = useTimelineStore((state) => state.setTotalDuration);

  return useQuery({
    queryKey: ['timeline', projectId],
    queryFn: async () => {
      if (!projectId) return null;
      const timeline = await pipelineApi.getTimeline(projectId);
      if (timeline && timeline.segments) {
        setSegments(timeline.segments);
        setTotalDuration(timeline.total_duration);
      }
      return timeline;
    },
    enabled: !!projectId,
  });
};

export const useTranscript = (projectId: string | undefined) => {
  return useQuery({
    queryKey: ['transcript', projectId],
    queryFn: async () => {
      if (!projectId) return null;
      return await pipelineApi.getTranscript(projectId);
    },
    enabled: !!projectId,
  });
};

export const useVision = (projectId: string | undefined) => {
  return useQuery({
    queryKey: ['vision', projectId],
    queryFn: async () => {
      if (!projectId) return null;
      return await pipelineApi.getVision(projectId);
    },
    enabled: !!projectId,
  });
};

export const useStartPipeline = () => {
  const queryClient = useQueryClient();
  const updateProject = useProjectStore((state) => state.updateProject);

  return useMutation({
    mutationFn: (projectId: string) => pipelineApi.startPipeline(projectId),
    onSuccess: (_, projectId) => {
      updateProject(projectId, { status: 'processing' });
      queryClient.invalidateQueries({ queryKey: ['project', projectId] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
};
