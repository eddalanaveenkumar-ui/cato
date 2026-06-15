import { motion } from 'framer-motion';
import { usePipelineStore } from '../../stores/pipelineStore';
import StageCard from './StageCard';
import ProgressRing from '../common/ProgressRing';

export default function PipelineProgress() {
  const { stages, overallProgress } = usePipelineStore();

  return (
    <motion.div
      className="glass-panel rounded-2xl p-6 space-y-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-white">Processing Pipeline</h3>
          <p className="text-xs text-slate-500 mt-0.5">AI agent editing in progress</p>
        </div>
        <ProgressRing progress={overallProgress} size={56} />
      </div>

      {/* Stages */}
      <div className="space-y-3">
        {stages.map((stage, index) => (
          <div key={stage.id} className="relative">
            {/* Connector line */}
            {index < stages.length - 1 && (
              <div className="absolute left-5 top-14 w-0.5 h-4 bg-gradient-to-b from-white/10 to-transparent" />
            )}
            <StageCard stage={stage} />
          </div>
        ))}
      </div>
    </motion.div>
  );
}
