"""Asset management service for scanning and searching stock B-roll, memes, and sounds."""

import os
import json
import logging
from pathlib import Path
from typing import List, Optional
from app.config import settings
from app.models.assets import Asset, AssetLibrary, AssetType

logger = logging.getLogger(__name__)


class AssetService:
    """Service to index, search, and rank stock editing assets."""

    def __init__(self):
        self.library_file = settings.asset_dir / "library.json"
        self.assets: List[Asset] = []
        self.scan_library()

    def scan_library(self) -> AssetLibrary:
        """Scan folders and initialize asset metadata index."""
        try:
            if self.library_file.exists():
                with open(self.library_file, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    self.assets = [Asset(**item) for item in data.get("assets", [])]
                logger.info(f"Loaded {len(self.assets)} assets from index.")
                return AssetLibrary(assets=self.assets)
        except Exception as e:
            logger.error(f"Error loading asset library index: {e}")

        # Index is missing or corrupt, scan file system and seed defaults
        self._seed_default_library()
        return AssetLibrary(assets=self.assets)

    def _seed_default_library(self):
        """Seed a standard set of stock editing assets and keywords."""
        logger.info("Seeding default asset library metadata...")
        
        # Define stock assets with realistic descriptors
        default_assets = [
            # B-Roll Assets
            {
                "asset_id": "broll_technology",
                "name": "Robots & Computers",
                "type": AssetType.B_ROLL,
                "keywords": ["ai", "robot", "technology", "coding", "computers", "future"],
                "emotion": "excited",
                "intensity": 6.5,
                "duration": 5.0,
                "usage_rules": "Use when explaining tech/AI concepts.",
                "filepath": "assets/b_roll/tech_broll.mp4"
            },
            {
                "asset_id": "broll_money",
                "name": "Cash counting & Growth",
                "type": AssetType.B_ROLL,
                "keywords": ["money", "cash", "business", "growth", "wealth", "revenue"],
                "emotion": "excited",
                "intensity": 8.0,
                "duration": 4.5,
                "usage_rules": "Use when talking about revenue, pricing, or wealth.",
                "filepath": "assets/b_roll/money_broll.mp4"
            },
            {
                "asset_id": "broll_office",
                "name": "Team workspace",
                "type": AssetType.B_ROLL,
                "keywords": ["office", "work", "meeting", "collaboration", "startup", "company"],
                "emotion": "neutral",
                "intensity": 4.0,
                "duration": 6.0,
                "usage_rules": "Use when explaining team operations or meetings.",
                "filepath": "assets/b_roll/office_broll.mp4"
            },
            # Memes
            {
                "asset_id": "meme_confusion",
                "name": "Confused math lady",
                "type": AssetType.MEME,
                "keywords": ["failure", "confusion", "question", "math", "shock", "lost"],
                "emotion": "confused",
                "intensity": 7.0,
                "duration": 3.0,
                "usage_rules": "Use during coding bugs or confusing questions.",
                "filepath": "assets/memes/confused_math.mp4"
            },
            {
                "asset_id": "meme_success",
                "name": "Victory cheer",
                "type": AssetType.MEME,
                "keywords": ["success", "victory", "humor", "win", "celebration", "wow"],
                "emotion": "excited",
                "intensity": 9.0,
                "duration": 2.5,
                "usage_rules": "Use when results/payoffs are achieved.",
                "filepath": "assets/memes/victory_meme.mp4"
            },
            {
                "asset_id": "meme_failure",
                "name": "Epic fail facepalm",
                "type": AssetType.MEME,
                "keywords": ["fail", "mistake", "disaster", "sarcasm", "unexpected", "oops"],
                "emotion": "sad",
                "intensity": 8.5,
                "duration": 4.0,
                "usage_rules": "Use when problems, mistakes, or errors occur.",
                "filepath": "assets/memes/facepalm_meme.mp4"
            },
            # SFX
            {
                "asset_id": "sfx_impact",
                "name": "Cinematic Hit Impact",
                "type": AssetType.SOUND_EFFECT,
                "keywords": ["impact", "hit", "slam", "boom", "emphasis", "reveal"],
                "emotion": "excited",
                "intensity": 9.5,
                "duration": 2.0,
                "usage_rules": "Use for pattern interrupts, titles, or reveals.",
                "filepath": "assets/sound_effects/impact.wav"
            },
            {
                "asset_id": "sfx_whoosh",
                "name": "Transition Whoosh",
                "type": AssetType.SOUND_EFFECT,
                "keywords": ["whoosh", "swoosh", "transition", "fast", "movement"],
                "emotion": "neutral",
                "intensity": 5.0,
                "duration": 1.0,
                "usage_rules": "Use alongside slide/zoom cuts and transitions.",
                "filepath": "assets/sound_effects/whoosh.wav"
            },
            {
                "asset_id": "sfx_pop",
                "name": "Bubble Pop Click",
                "type": AssetType.SOUND_EFFECT,
                "keywords": ["pop", "click", "bubble", "appear", "caption"],
                "emotion": "happy",
                "intensity": 3.0,
                "duration": 0.5,
                "usage_rules": "Use when key icons or highlighted text pop on screen.",
                "filepath": "assets/sound_effects/pop.wav"
            },
            {
                "asset_id": "sfx_riser",
                "name": "Tension Riser",
                "type": AssetType.SOUND_EFFECT,
                "keywords": ["riser", "tension", "build", "suspense", "danger"],
                "emotion": "fear",
                "intensity": 8.0,
                "duration": 5.0,
                "usage_rules": "Use in hooks to build suspense before outcomes.",
                "filepath": "assets/sound_effects/riser.wav"
            }
        ]
        
        self.assets = [Asset(**item) for item in default_assets]
        
        # Write files on disk if they don't exist (creating dummy mock files for runtime safety)
        for asset in self.assets:
            full_path = settings.base_dir / asset.filepath
            full_path.parent.mkdir(parents=True, exist_ok=True)
            if not full_path.exists():
                try:
                    with open(full_path, "w") as dummy:
                        dummy.write("mock media content")
                except Exception as e:
                    logger.warning(f"Could not write mock asset file {full_path}: {e}")

        self.save_library()

    def save_library(self):
        """Persist current asset library metadata to JSON."""
        try:
            data = {"assets": [asset.model_dump() for asset in self.assets]}
            with open(self.library_file, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2)
            logger.info("Asset library saved.")
        except Exception as e:
            logger.error(f"Failed to save asset library index: {e}")

    def search(self, keywords: List[str], emotion: Optional[str] = None, asset_type: Optional[AssetType] = None) -> List[Asset]:
        """Query library for matching assets based on type, keywords, and emotion."""
        results = []
        for asset in self.assets:
            if asset_type and asset.type != asset_type:
                continue
                
            # Scoring criteria
            kw_match_count = sum(1 for kw in keywords if kw.lower() in [ak.lower() for ak in asset.keywords])
            emotion_match = asset.emotion.lower() == emotion.lower() if emotion else False
            
            # Keep candidates with at least some relevance
            if kw_match_count > 0 or emotion_match or not keywords:
                results.append((asset, kw_match_count, emotion_match))
                
        # Sort results: first by keyword matches, then by emotion match
        results.sort(key=lambda x: (x[1], x[2]), reverse=True)
        return [r[0] for r in results]

    def get_asset(self, asset_id: str) -> Optional[Asset]:
        """Fetch asset by ID."""
        for asset in self.assets:
            if asset.asset_id == asset_id:
                return asset
        return None

    def add_asset(self, asset: Asset) -> Asset:
        """Add a new asset to the library index."""
        # Ensure it doesn't duplicate
        self.assets = [a for a in self.assets if a.asset_id != asset.asset_id]
        self.assets.append(asset)
        self.save_library()
        return asset
