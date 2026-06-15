import { api } from './client';
import { Project } from '../types/project';

export const projectsApi = {
  getProjects: async (): Promise<Project[]> => {
    const response = await api.get('/api/projects');
    return response.data;
  },

  getProject: async (projectId: string): Promise<Project> => {
    const response = await api.get(`/api/projects/${projectId}`);
    return response.data;
  },

  createProject: async (formData: FormData): Promise<Project> => {
    const response = await api.post('/api/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  deleteProject: async (projectId: string): Promise<void> => {
    await api.delete(`/api/projects/${projectId}`);
  },
};
