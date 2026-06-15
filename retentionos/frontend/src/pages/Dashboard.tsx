import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjects, useCreateProject } from '../hooks/useProject';
import UploadZone from '../components/upload/UploadZone';
import Modal from '../components/common/Modal';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import { motion } from 'framer-motion';
import { Play, Film, Calendar, AlertCircle, Sparkles, Plus, BarChart3, Video, Award, Clock } from 'lucide-react';

export default function Dashboard() {
  const navigate = useNavigate();
  const { data: projects = [], isLoading } = useProjects();
  const createProjectMutation = useCreateProject();
  const [isUploadOpen, setIsUploadOpen] = useState(false);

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

  // Compute stats
  const completedProjects = projects.filter((p) => p.status === 'complete');
  const avgRetention = completedProjects.length
    ? Math.round(
        completedProjects.reduce((acc, p) => acc + (p.retention_score || 0), 0) /
          completedProjects.length
      )
    : 0;

  const totalDuration = completedProjects.reduce((acc, p) => acc + (p.duration || 0), 0);

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 },
  };

  return (
    <div className="space-y-8 p-6 max-w-7xl mx-auto">
      {/* Hero Section */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-slate-900 to-indigo-950 border border-white/5 p-8 md:p-12 shadow-2xl">
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-blue-500/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-violet-500/10 rounded-full blur-[80px] pointer-events-none" />

        <div className="relative z-10 max-w-2xl space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-semibold text-blue-300">
            <Sparkles size={12} className="text-yellow-400" />
            AI Video Co-Pilot is Ready
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight leading-tight">
            Create high-retention video content in <span className="gradient-text">seconds</span>
          </h1>
          <p className="text-slate-400 text-base md:text-lg leading-relaxed">
            Upload your footage and let AI automatically script, cut, insert B-roll, memes, and burn-in kinetic captions. Perfect for Shorts, Reels, TikToks, and YouTube videos.
          </p>
          <div className="pt-2">
            <Button
              variant="primary"
              size="lg"
              onClick={() => setIsUploadOpen(true)}
              className="flex items-center gap-2 text-sm font-bold shadow-lg shadow-blue-500/20"
            >
              <Plus size={16} />
              Create New Project
            </Button>
          </div>
        </div>
      </div>

      {/* Stats Bar */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
      >
        <motion.div variants={itemVariants} className="glass-panel p-5 rounded-2xl border border-white/5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400">
            <BarChart3 size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Projects</p>
            <h3 className="text-2xl font-bold text-white mt-1">{projects.length}</h3>
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="glass-panel p-5 rounded-2xl border border-white/5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400">
            <Video size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Videos Processed</p>
            <h3 className="text-2xl font-bold text-white mt-1">{completedProjects.length}</h3>
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="glass-panel p-5 rounded-2xl border border-white/5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-violet-500/10 text-violet-400">
            <Award size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Avg Retention Score</p>
            <h3 className="text-2xl font-bold text-white mt-1">{avgRetention}%</h3>
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="glass-panel p-5 rounded-2xl border border-white/5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400">
            <Clock size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Rendered Duration</p>
            <h3 className="text-2xl font-bold text-white mt-1">{Math.round(totalDuration)}s</h3>
          </div>
        </motion.div>
      </motion.div>

      {/* Recent Projects Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black text-white tracking-tight">Recent Projects</h2>
          <Button variant="ghost" size="sm" onClick={() => navigate('/projects')}>
            View All
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-[260px] rounded-2xl bg-white/[0.02] border border-white/5 animate-pulse" />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 bg-white/[0.01] border border-dashed border-white/10 rounded-2xl text-slate-500 space-y-3">
            <AlertCircle size={32} className="opacity-40" />
            <p className="text-sm font-medium">No projects found. Upload a video to start!</p>
          </div>
        ) : (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {projects.slice(0, 6).map((project) => (
              <motion.div
                key={project.id}
                variants={itemVariants}
                onClick={() => navigate(`/editor/${project.id}`)}
                className="group relative flex flex-col bg-slate-900/60 rounded-2xl overflow-hidden border border-white/5 hover:border-white/10 transition-all cursor-pointer shadow-lg hover:shadow-2xl"
                whileHover={{ y: -2 }}
              >
                {/* Thumbnail / Aspect Container */}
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
                  {/* Play icon overlay */}
                  <div className="absolute inset-0 bg-slate-950/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <div className="p-3 rounded-full bg-white/10 backdrop-blur border border-white/20 text-white scale-90 group-hover:scale-100 transition-transform">
                      <Play size={16} fill="white" />
                    </div>
                  </div>
                </div>

                {/* Info Area */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-1">
                    <h3 className="font-bold text-white group-hover:text-blue-400 transition-colors line-clamp-1 leading-snug">
                      {project.name}
                    </h3>
                    <div className="flex items-center gap-2 text-[10px] text-slate-500">
                      <Calendar size={10} />
                      {new Date(project.created_at).toLocaleDateString()}
                      <span>•</span>
                      <span className="font-mono">{project.duration ? `${project.duration.toFixed(1)}s` : 'Unknown'}</span>
                    </div>
                  </div>

                  {/* Status and badges */}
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
          </motion.div>
        )}
      </div>

      {/* Upload Zone Modal */}
      <Modal open={isUploadOpen} onClose={() => setIsUploadOpen(false)} title="Upload Media">
        <UploadZone onUpload={handleUpload} />
      </Modal>
    </div>
  );
}
