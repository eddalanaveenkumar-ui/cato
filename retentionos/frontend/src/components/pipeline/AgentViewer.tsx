import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { usePipelineStore } from '../../stores/pipelineStore';
import { Bot, Terminal } from 'lucide-react';

export default function AgentViewer() {
  const { agentActivities } = usePipelineStore();
  const listEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [agentActivities]);

  const getAgentColor = (name: string) => {
    switch (name.toLowerCase()) {
      case 'whisper pipeline':
        return 'text-teal-400 bg-teal-500/10 border-teal-500/20';
      case 'vision intelligence':
        return 'text-fuchsia-400 bg-fuchsia-500/10 border-fuchsia-500/20';
      case 'scripter agent':
        return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
      case 'director agent':
        return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
      case 'ffmpeg renderer':
        return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
      default:
        return 'text-slate-400 bg-slate-500/10 border-slate-500/20';
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-5 py-4 border-b border-white/5 bg-slate-950/20">
        <Bot size={18} className="text-violet-400" />
        <h3 className="text-sm font-bold text-white tracking-wide uppercase">AI Agent Activity Log</h3>
      </div>

      {/* Terminal View */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 font-mono text-xs custom-scrollbar">
        {agentActivities.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-500 gap-2">
            <Terminal size={24} className="opacity-30" />
            <p>Waiting for agent pipeline to initialize...</p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {agentActivities.map((activity, idx) => (
              <motion.div
                key={`${activity.timestamp}-${idx}`}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                className="p-3 rounded-lg border border-white/5 bg-slate-950/40 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getAgentColor(activity.agentName)}`}>
                    {activity.agentName}
                  </span>
                  <span className="text-[10px] text-slate-500">{activity.timestamp}</span>
                </div>
                <p className="text-slate-300 leading-relaxed font-sans">{activity.action}</p>
                {activity.details && (
                  <pre className="p-2 rounded bg-slate-950/80 text-[10px] text-slate-400 overflow-x-auto whitespace-pre-wrap leading-tight border border-white/5">
                    {activity.details}
                  </pre>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        )}
        <div ref={listEndRef} />
      </div>
    </div>
  );
}
