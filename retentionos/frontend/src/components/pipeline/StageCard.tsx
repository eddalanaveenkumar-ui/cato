import { motion } from 'framer-motion';
import { CheckCircle2, Loader2, AlertCircle, Clock } from 'lucide-react';
import { PipelineStage } from '../../types/pipeline';

interface StageCardProps {
  stage: PipelineStage;
}

const statusConfig = {
  pending: { icon: Clock, color: 'text-slate-500', bg: 'bg-white/[0.02]' },
  running: { icon: Loader2, color: 'text-blue-400', bg: 'bg-blue-500/5' },
  complete: { icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-500/5' },
  error: { icon: AlertCircle, color: 'text-red-400', bg: 'bg-red-500/5' },
};

export default function StageCard({ stage }: StageCardProps) {
  const config = statusConfig[stage.status];
  const Icon = config.icon;

  return (
    <motion.div
      className={`flex items-center gap-4 p-3.5 rounded-xl border border-white/5 transition-all ${config.bg}`}
      layout
    >
      {/* Icon */}
      <div className={`shrink-0 ${config.color}`}>
        <Icon size={20} className={stage.status === 'running' ? 'animate-spin' : ''} />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-white truncate">{stage.name}</p>
        <p className="text-xs text-slate-500 truncate mt-0.5">{stage.message}</p>
      </div>

      {/* Progress */}
      {stage.status === 'running' && (
        <div className="w-20">
          <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
            <motion.div
              className="h-full rounded-full gradient-bg"
              initial={{ width: 0 }}
              animate={{ width: `${stage.progress}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </div>
      )}
    </motion.div>
  );
}
