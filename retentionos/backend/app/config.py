"""Configuration settings for RetentionOS."""

import os
from pathlib import Path
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings."""
    app_name: str = 'RetentionOS'
    debug: bool = True
    host: str = '0.0.0.0'
    port: int = 8000
    
    # Paths
    base_dir: Path = Path(__file__).parent.parent.resolve()
    upload_dir: Path = base_dir / 'uploads'
    project_dir: Path = base_dir / 'projects'
    output_dir: Path = base_dir / 'outputs'
    asset_dir: Path = base_dir / 'assets'
    
    # FFmpeg paths
    ffmpeg_path: str = 'ffmpeg'
    ffprobe_path: str = 'ffprobe'
    
    # Whisper settings
    whisper_model: str = 'base'
    whisper_device: str = 'cpu'  # Default to CPU for maximum compatibility
    
    # Vision settings
    vision_model: str = 'qwen2.5-vl:3b'
    vision_fps: float = 2.0
    
    # Ollama settings
    ollama_base_url: str = 'http://localhost:11434'
    ollama_model: str = 'qwen2.5:3b'

    class Config:
        """Pydantic config."""
        env_prefix = "RETENTIONOS_"


# Initialize settings
settings = Settings()

# Ensure target directories exist on startup
for dir_path in [settings.upload_dir, settings.project_dir, settings.output_dir, settings.asset_dir]:
    dir_path.mkdir(parents=True, exist_ok=True)

# Ensure asset sub-folders exist
for asset_sub in ['b_roll', 'memes', 'sound_effects', 'transitions']:
    (settings.asset_dir / asset_sub).mkdir(parents=True, exist_ok=True)
