import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjects, useDeleteProject, useCreateProject } from '../hooks/useProject';
import UploadZone from '../components/upload/UploadZone';
import Modal from '../components/common/Modal';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutGrid, List, Search, Trash2, Plus, Calendar, Film, ArrowUpDown, ChevronRight } from 'lucide-react';

export default function Projects() {
  const navigate = useNavigate();
  const { data: projects = [], isLoading } = useProjects();
  const deleteProjectMutation = useDeleteProject();
  const createProjectMutation = useCreateProject();

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'name'>('date');
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [deleteProjectId, setDeleteProjectId] = useState<string | null>(null);

  const handleUpload = async (file: File, mode: 'long' | 'short') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('name', file.name.substring(0, file.name.lastIndexOf('.')) || file.name);
    formData.append('mode', mode);

    try {
      const newProject = await createProjectMutation.mutateAsync(formData);
      setIsUploadOpen(false);
      navigate(`/editor/${newProject.id}`);
    } catch (error) {
      console.error('Failed to create project:', error);
    }
  };

  const handleDeleteConfirm = async () => {
    if (deleteProjectId) {
      await deleteProjectMutation.mutateAsync(deleteProjectId);
      setDeleteProjectId(null);
    }
  };

  // Filter and Sort
  const processedProjects = projects
    .filter((p) => p.name.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === 'date') {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      return a.name.localeCompare(b.name);
    });

  return (
    <div className="space-y-6 p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight">Project Catalog</h1>
          <p className="text-xs text-slate-500 mt-1">Manage and edit all video sequences</p>
        </div>
        <Button
          variant="primary"
          onClick={() => setIsUploadOpen(true)}
          className="flex items-center justify-center gap-2 text-xs font-bold shadow-lg shadow-blue-500/10 self-start sm:self-auto"
        >
          <Plus size={14} />
          New Project
        </Button>
      </div>

      {/* Toolbar Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/40 p-4 rounded-2xl border border-white/5 backdrop-blur-xl">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search projects..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs text-white bg-slate-950/60 rounded-xl border border-white/5 placeholder-slate-500 focus:outline-none focus:border-blue-500/50 transition-colors"
            />
          </div>

          {/* Sort selection */}
          <div className="flex items-center gap-2 bg-slate-950/40 px-3 py-2 rounded-xl border border-white/5 self-start sm:self-auto">
            <ArrowUpDown size={12} className="text-slate-500" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent text-xs text-slate-400 font-bold focus:outline-none cursor-pointer"
            >
              <option value="date" className="bg-slate-900">Sort by Date</option>
              <option value="name" className="bg-slate-900">Sort by Name</option>
            </select>
          </div>
        </div>

        {/* View Mode Toggle */}
        <div className="flex items-center gap-1.5 bg-slate-950/60 p-1 rounded-xl border border-white/5 self-end md:self-auto">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-1.5 rounded-lg transition-colors ${
              viewMode === 'grid' ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <LayoutGrid size={14} />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`p-1.5 rounded-lg transition-colors ${
              viewMode === 'list' ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <List size={14} />
          </button>
        </div>
      </div>

      {/* Projects List/Grid container */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-[250px] rounded-2xl bg-white/[0.02] border border-white/5 animate-pulse" />
          ))}
        </div>
      ) : processedProjects.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-16 bg-white/[0.01] border border-dashed border-white/10 rounded-2xl text-slate-500 space-y-3">
          <Film size={32} className="opacity-40" />
          <p className="text-sm">No projects found matches search criteria.</p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {processedProjects.map((project) => (
            <motion.div
              key={project.id}
              onClick={() => navigate(`/editor/${project.id}`)}
              className="group relative flex flex-col bg-slate-900/60 rounded-2xl overflow-hidden border border-white/5 hover:border-white/10 transition-all cursor-pointer shadow-lg hover:shadow-2xl"
              whileHover={{ y: -2 }}
              layout
            >
              {/* Thumbnail */}
              <div className="relative aspect-video w-full bg-slate-950 flex items-center justify-center overflow-hidden border-b border-white/5">
                {project.thumbnail ? (
                  <img
                    src={`/api/uploads/${project.thumbnail}`}
                    alt={project.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="text-slate-600 flex flex-col items-center gap-1">
                    <Film size={24} className="opacity-40" />
                    <span className="text-[10px] uppercase font-bold select-none tracking-widest">No Thumbnail</span>
                  </div>
                )}
                {/* Trash delete button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteProjectId(project.id);
                  }}
                  className="absolute top-3 right-3 p-2 rounded-lg bg-slate-950/80 border border-white/5 text-slate-400 hover:text-red-400 hover:scale-105 active:scale-95 transition-all opacity-0 group-hover:opacity-100"
                >
                  <Trash2 size={12} />
                </button>
              </div>

              {/* Details */}
              <div className="p-5 space-y-3">
                <h3 className="font-bold text-white group-hover:text-blue-400 transition-colors line-clamp-1 leading-snug">
                  {project.name}
                </h3>
                <div className="flex items-center gap-2 text-[10px] text-slate-500">
                  <Calendar size={10} />
                  {new Date(project.created_at).toLocaleDateString()}
                  <span>•</span>
                  <span className="font-mono">{project.duration ? `${project.duration.toFixed(1)}s` : '0.0s'}</span>
                  {project.retention_score !== null && (
                    <>
                      <span>•</span>
                      <span className="text-violet-400 font-bold">Score: {project.retention_score}%</span>
                    </>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/5">
                  <Badge label={project.mode === 'long' ? 'Long Form' : 'Short / Reel'} variant="default" size="sm" />
                  <Badge
                    label={project.status.toUpperCase()}
                    variant={
                      project.status === 'complete'
                        ? 'success'
                        : project.status === 'error'
                        ? 'error'
                        : 'running'
                    }
                    size="sm"
                  />
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        /* List View */
        <div className="space-y-3">
          {processedProjects.map((project) => (
            <motion.div
              key={project.id}
              onClick={() => navigate(`/editor/${project.id}`)}
              className="group flex items-center justify-between p-4 bg-slate-900/60 hover:bg-slate-900 rounded-xl border border-white/5 hover:border-white/10 transition-colors cursor-pointer"
              layout
            >
              <div className="flex items-center gap-4 min-w-0">
                {/* Micro Thumbnail */}
                <div className="w-16 h-10 rounded-lg bg-slate-950 flex items-center justify-center shrink-0 overflow-hidden border border-white/5">
                  {project.thumbnail ? (
                    <img
                      src={`/api/uploads/${project.thumbnail}`}
                      alt={project.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Film size={14} className="text-slate-700" />
                  )}
                </div>

                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors truncate">
                    {project.name}
                  </h3>
                  <div className="flex items-center gap-2 text-[9px] text-slate-500 mt-0.5">
                    <span>{new Date(project.created_at).toLocaleDateString()}</span>
                    <span>•</span>
                    <span className="font-mono">{project.duration ? `${project.duration.toFixed(1)}s` : '0.0s'}</span>
                    {project.retention_score !== null && (
                      <>
                        <span>•</span>
                        <span className="text-violet-400 font-bold">Score: {project.retention_score}%</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <Badge label={project.mode === 'long' ? 'Long' : 'Short'} variant="default" size="sm" />
                <Badge
                  label={project.status.toUpperCase()}
                  variant={
                    project.status === 'complete'
                      ? 'success'
                      : project.status === 'error'
                      ? 'error'
                      : 'running'
                  }
                  size="sm"
                />
                
                {/* Trash delete button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteProjectId(project.id);
                  }}
                  className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-white/5 transition-colors"
                >
                  <Trash2 size={14} />
                </button>
                
                <ChevronRight size={16} className="text-slate-600 group-hover:text-slate-400 transition-colors" />
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Upload Zone Modal */}
      <Modal open={isUploadOpen} onClose={() => setIsUploadOpen(false)} title="Upload Media">
        <UploadZone onUpload={handleUpload} />
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal open={!!deleteProjectId} onClose={() => setDeleteProjectId(null)} title="Delete Project">
        <div className="space-y-4 p-1">
          <p className="text-xs text-slate-300 leading-relaxed">
            Are you sure you want to delete this project? This will permanently delete the project record, uploaded video, and all processed timeline caches. This action cannot be undone.
          </p>
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setDeleteProjectId(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDeleteConfirm}>
              Delete Project
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
