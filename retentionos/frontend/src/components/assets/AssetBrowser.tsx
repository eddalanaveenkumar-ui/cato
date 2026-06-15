import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { Asset, AssetType } from '../../types/assets';
import AssetCard from './AssetCard';
import { Search, Folder, SlidersHorizontal, Loader2 } from 'lucide-react';

export default function AssetBrowser() {
  const [activeTab, setActiveTab] = useState<AssetType>('b_roll');
  const [searchQuery, setSearchQuery] = useState('');
  const [emotionFilter, setEmotionFilter] = useState('');
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);

  // Fetch assets via React Query
  const { data: assets = [], isLoading } = useQuery<Asset[]>({
    queryKey: ['assets', activeTab],
    queryFn: async () => {
      const response = await api.get('/api/assets', {
        params: { type: activeTab },
      });
      return response.data;
    },
  });

  const filteredAssets = assets.filter((asset) => {
    const matchesSearch =
      asset.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      asset.keywords.some((kw) => kw.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesEmotion = emotionFilter ? asset.emotion?.toLowerCase() === emotionFilter.toLowerCase() : true;
    return matchesSearch && matchesEmotion;
  });

  const tabs: { value: AssetType; label: string }[] = [
    { value: 'b_roll', label: 'B-Roll' },
    { value: 'memes', label: 'Memes' },
    { value: 'sound_effects', label: 'Sound Effects' },
    { value: 'transitions', label: 'Transitions' },
  ];

  return (
    <div className="flex flex-col h-full bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-2xl overflow-hidden">
      {/* Header and filters */}
      <div className="p-4 border-b border-white/5 bg-slate-950/20 space-y-4">
        <div className="flex items-center gap-2">
          <Folder size={16} className="text-emerald-400" />
          <h3 className="text-xs font-bold text-white tracking-wider uppercase">Asset Library</h3>
        </div>

        {/* Tab switcher */}
        <div className="flex bg-slate-950/80 p-0.5 rounded-xl border border-white/5">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              onClick={() => {
                setActiveTab(tab.value);
                setSelectedAssetId(null);
              }}
              className={`flex-1 py-1.5 text-[10px] font-bold rounded-lg transition-all ${
                activeTab === tab.value
                  ? 'bg-slate-800 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search & filters */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              placeholder="Search assets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs text-white bg-slate-950/60 rounded-xl border border-white/5 placeholder-slate-500 focus:outline-none focus:border-emerald-500/50 transition-colors"
            />
          </div>
          
          <div className="relative">
            <SlidersHorizontal className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500 pointer-events-none" />
            <select
              value={emotionFilter}
              onChange={(e) => setEmotionFilter(e.target.value)}
              className="pl-8 pr-4 py-2 text-xs text-slate-400 bg-slate-950/60 rounded-xl border border-white/5 focus:outline-none cursor-pointer appearance-none font-bold"
            >
              <option value="">All Emotions</option>
              <option value="funny">Funny</option>
              <option value="dramatic">Dramatic</option>
              <option value="hype">Hype</option>
              <option value="scary">Scary</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grid of assets */}
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-500 gap-2 font-sans text-xs">
            <Loader2 size={24} className="animate-spin text-emerald-400" />
            <p>Loading asset library...</p>
          </div>
        ) : filteredAssets.length === 0 ? (
          <div className="flex items-center justify-center h-full text-slate-500 font-sans text-xs">
            No assets found in this category.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {filteredAssets.map((asset) => (
              <AssetCard
                key={asset.asset_id}
                asset={asset}
                isSelected={selectedAssetId === asset.asset_id}
                onSelect={() => setSelectedAssetId(asset.asset_id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
