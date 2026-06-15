import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { projectsApi } from '../api/projects';
import { useProjectStore } from '../stores/projectStore';
import { Project } from '../types/project';

export const useProjects = () => {
  const setProjects = useProjectStore((state) => state.setProjects);

  return useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const projects = await projectsApi.getProjects();
      setProjects(projects);
      return projects;
    },
  });
};

export const useProject = (projectId: string | undefined) => {
  const setCurrentProject = useProjectStore((state) => state.setCurrentProject);

  return useQuery({
    queryKey: ['project', projectId],
    queryFn: async () => {
      if (!projectId) return null;
      const project = await projectsApi.getProject(projectId);
      setCurrentProject(project);
      return project;
    },
    enabled: !!projectId,
  });
};

export const useCreateProject = () => {
  const queryClient = useQueryClient();
  const addProject = useProjectStore((state) => state.addProject);

  return useMutation({
    mutationFn: (formData: FormData) => projectsApi.createProject(formData),
    onSuccess: (newProject) => {
      addProject(newProject);
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
};

export const useDeleteProject = () => {
  const queryClient = useQueryClient();
  const removeProject = useProjectStore((state) => state.removeProject);

  return useMutation({
    mutationFn: (projectId: string) => projectsApi.deleteProject(projectId),
    onSuccess: (_, projectId) => {
      removeProject(projectId);
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
};
