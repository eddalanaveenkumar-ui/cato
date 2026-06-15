import { Asset } from '../../types/assets';
import { Film, Music, Tv, Zap, Clock, Smile } from 'lucide-react';

interface AssetCardProps {
  asset: Asset;
  isSelected: boolean;
  onSelect: () => void;
}

export default function AssetCard({ asset, isSelected, onSelect }: AssetCardProps) {
  const getIcon = () => {
    switch (asset.type) {
      case 'b_roll':
        return <Film size={18} className="text-emerald-400" />;
      case 'memes':
        return <Tv size={18} className="text-amber-400" />;
      case 'sound_effects':
        return <Music size={18} className="text-purple-400" />;
      case 'transitions':
        return <Zap size={18} className="text-blue-400" />;
    }
  };

  const getEmotionColor = (emotion: string) => {
    const emo = emotion.toLowerCase();
    if (emo.includes('funny') || emo.includes('humor')) return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
    if (emo.includes('sad') || emo.includes('dramatic')) return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
    if (emo.includes('action') || emo.includes('high')) return 'text-red-400 bg-red-500/10 border-red-500/20';
    return 'text-slate-400 bg-slate-500/10 border-slate-500/20';
  };

  return (
    <div
      onClick={onSelect}
      className={`group relative flex flex-col bg-slate-950/40 rounded-xl overflow-hidden cursor-pointer select-none border transition-all duration-200 ${
        isSelected
          ? 'border-violet-500 shadow-lg shadow-violet-500/10 scale-[0.98]'
          : 'border-white/5 hover:border-white/10 hover:scale-[1.01]'
      }`}
    >
      {/* Media Preview / Thumbnail Area */}
      <div className="relative aspect-video w-full bg-slate-900 flex items-center justify-center overflow-hidden border-b border-white/5">
        {asset.thumbnail ? (
          <img
            src={asset.thumbnail}
            alt={asset.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 text-slate-500">
            {getIcon()}
            <span className="text-[10px] uppercase font-bold tracking-wider opacity-60">
              {asset.type.replace('_', ' ')}
            </span>
          </div>
        )}

        {/* Duration Badge */}
        <div className="absolute bottom-2 right-2 flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-950/80 border border-white/5 text-[9px] font-mono text-slate-300">
          <Clock size={10} />
          {asset.duration.toFixed(1)}s
        </div>
      </div>

      {/* Description Area */}
      <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
        <div>
          <h4 className="text-xs font-bold text-white group-hover:text-violet-400 transition-colors line-clamp-1">
            {asset.name}
          </h4>
          <p className="text-[10px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
            {asset.keywords.join(', ')}
          </p>
        </div>

        {/* Emotion / Intensity tags */}
        <div className="flex items-center gap-2 pt-1">
          {asset.emotion && (
            <span className={`px-1.5 py-0.5 rounded text-[9px] font-semibold border flex items-center gap-1 ${getEmotionColor(asset.emotion)}`}>
              <Smile size={9} />
              {asset.emotion}
            </span>
          )}
          <span className="text-[9px] font-mono text-slate-500 bg-white/[0.02] px-1 py-0.5 rounded border border-white/5">
            Int: {(asset.intensity * 10).toFixed(0)}
          </span>
        </div>
      </div>
    </div>
  );
}
