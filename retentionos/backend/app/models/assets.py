"""Asset models for RetentionOS."""

from enum import Enum
from typing import List, Optional
from pydantic import BaseModel


class AssetType(str, Enum):
    """Asset category types."""
    B_ROLL = 'b_roll'
    MEME = 'memes'
    SOUND_EFFECT = 'sound_effects'
    TRANSITION = 'transitions'


class Asset(BaseModel):
    """A stock media asset in our local library."""
    asset_id: str
    name: str
    type: AssetType
    keywords: List[str]
    emotion: str
    intensity: float  # 0.0 to 10.0
    duration: float
    usage_rules: str
    thumbnail: Optional[str] = None
    filepath: str


class AssetLibrary(BaseModel):
    """Collection of assets available for edits."""
    assets: List[Asset]
