export type AssetType = 'b_roll' | 'memes' | 'sound_effects' | 'transitions';

export interface Asset {
  asset_id: string;
  name: string;
  type: AssetType;
  keywords: string[];
  emotion: string;
  intensity: number;
  duration: number;
  usage_rules: string;
  thumbnail: string | null;
  filepath: string;
}

export interface AssetLibrary {
  assets: Asset[];
}
