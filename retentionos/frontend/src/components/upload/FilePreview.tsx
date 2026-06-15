import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Trash2, Sparkles, Film } from 'lucide-react';
import Button from '../common/Button';

interface FilePreviewProps {
  file: File;
  mode: 'long' | 'short';
  onRemove: () => void;
  onStart: () => void;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(1) + ' MB';
}

export default function FilePreview({ file, mode, onRemove, onStart }: FilePreviewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [duration, setDuration] = useState<string>('--:--');
  const [thumbUrl, setThumbUrl] = useState<string>('');

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setThumbUrl(url);
    // Get duration from video element
    const video = document.createElement('video');
    video.src = url;
    video.onloadedmetadata = () => {
      const mins = Math.floor(video.duration / 60);
      const secs = Math.floor(video.duration % 60);
      setDuration(`${mins}:${secs.toString().padStart(2, '0')}`);
    };
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <motion.div
      className="glass-panel rounded-2xl p-5"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex gap-5">
        {/* Thumbnail */}
        <div className="w-48 h-28 rounded-xl overflow-hidden bg-black/50 shrink-0 relative">
          {file.type.startsWith('video') ? (
            <video ref={videoRef} src={thumbUrl} className="w-full h-full object-cover" muted />
          ) : (
            <img src={thumbUrl} className="w-full h-full object-cover" alt="preview" />
          )}
          <div className="absolute bottom-1.5 right-1.5 bg-black/70 px-1.5 py-0.5 rounded text-[10px] text-white font-mono">
            {duration}
          </div>
        </div>

        {/* Info */}
        <div className="flex-1 flex flex-col justify-between">
          <div>
            <h4 className="font-semibold text-white truncate">{file.name}</h4>
            <p className="text-xs text-slate-500 mt-1">
              {formatBytes(file.size)} · {mode === 'long' ? 'Long Video' : 'Short Video'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="primary" size="md" onClick={onStart}>
              <Sparkles size={16} />
              Start Processing
            </Button>
            <Button variant="ghost" size="sm" onClick={onRemove}>
              <Trash2 size={14} />
              Remove
            </Button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
