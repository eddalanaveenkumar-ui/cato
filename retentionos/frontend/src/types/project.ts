export type ProjectMode = 'long' | 'short';

export type ProjectStatus =
  | 'uploading'
  | 'processing'
  | 'analyzing'
  | 'editing'
  | 'rendering'
  | 'complete'
  | 'error';

export interface Project {
  id: string;
  name: string;
  mode: ProjectMode;
  status: ProjectStatus;
  video_file: string;
  thumbnail: string | null;
  created_at: string;
  updated_at: string;
  duration: number | null;
  retention_score: number | null;
  output_file: string | null;
}

export interface UploadFile {
  file: File;
  preview: string;
  type: 'video' | 'image';
}
