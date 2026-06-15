import { api } from './client';
import { Timeline } from '../types/timeline';

export const pipelineApi = {
  startPipeline: async (projectId: string): Promise<any> => {
    const response = await api.post(`/api/pipeline/${projectId}/start`);
    return response.data;
  },

  getTimeline: async (projectId: string): Promise<Timeline> => {
    const response = await api.get(`/api/pipeline/${projectId}/timeline`);
    return response.data;
  },

  getTranscript: async (projectId: string): Promise<any> => {
    const response = await api.get(`/api/pipeline/${projectId}/transcript`);
    return response.data;
  },

  getVision: async (projectId: string): Promise<any> => {
    const response = await api.get(`/api/pipeline/${projectId}/vision`);
    return response.data;
  },
};
