import { useState, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { UploadCloud, Film, Image } from 'lucide-react';
import FilePreview from './FilePreview';

interface UploadZoneProps {
  onUpload: (file: File, mode: 'long' | 'short') => void;
}

export default function UploadZone({ onUpload }: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [mode, setMode] = useState<'long' | 'short'>('long');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => setIsDragging(false), []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) setSelectedFile(file);
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setSelectedFile(file);
  }, []);

  if (selectedFile) {
    return (
      <FilePreview
        file={selectedFile}
        mode={mode}
        onRemove={() => setSelectedFile(null)}
        onStart={() => onUpload(selectedFile, mode)}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Mode Selector */}
      <div className="flex items-center gap-2 justify-center">
        {(['long', 'short'] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`px-5 py-2 rounded-xl text-sm font-semibold transition-all duration-300
              ${mode === m
                ? 'gradient-bg text-white shadow-lg shadow-blue-500/20'
                : 'bg-white/5 text-slate-400 hover:text-white border border-white/10'
              }`}
          >
            {m === 'long' ? 'Long Video' : 'Short Video'}
          </button>
        ))}
      </div>

      {/* Drop Zone */}
      <motion.div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`relative cursor-pointer rounded-2xl border-2 border-dashed p-12 flex flex-col items-center gap-4 transition-all duration-300
          ${isDragging
            ? 'border-blue-500 bg-blue-500/5 glass-panel-glow'
            : 'border-white/10 hover:border-white/20 bg-white/[0.02]'
          }`}
        whileHover={{ scale: 1.005 }}
      >
        <motion.div
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        >
          <UploadCloud size={48} className={isDragging ? 'text-blue-400' : 'text-slate-500'} />
        </motion.div>
        <div className="text-center">
          <p className="text-base font-semibold text-white">
            Drop your video here
          </p>
          <p className="text-sm text-slate-500 mt-1">or click to browse files</p>
        </div>
        <div className="flex gap-2 mt-2">
          {['MP4', 'MOV', 'AVI', 'MKV', 'WEBM'].map((ext) => (
            <span key={ext} className="px-2 py-0.5 text-[10px] rounded-md bg-white/5 text-slate-500 border border-white/5">
              {ext}
            </span>
          ))}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="video/*,image/*"
          onChange={handleFileSelect}
          className="hidden"
        />
      </motion.div>
    </div>
  );
}
