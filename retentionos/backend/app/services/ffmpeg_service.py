"""FFmpeg integration service for video processing and rendering."""

import os
import subprocess
import json
import logging
import re
from pathlib import Path
from typing import Dict, List, Optional
from app.config import settings

logger = logging.getLogger(__name__)


class FFmpegService:
    """Helper service for executing FFmpeg and FFprobe tasks."""

    def __init__(self):
        self.ffmpeg = settings.ffmpeg_path
        self.ffprobe = settings.ffprobe_path
        self._validate_binaries()

    def _validate_binaries(self):
        """Validate that FFmpeg and FFprobe are available."""
        try:
            subprocess.run([self.ffmpeg, '-version'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            subprocess.run([self.ffprobe, '-version'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            logger.info("FFmpeg and FFprobe successfully validated.")
        except FileNotFoundError:
            logger.error("FFmpeg or FFprobe binaries not found on path! Rendering and extraction will fail.")

    def get_video_info(self, file_path: str) -> dict:
        """Extract metadata (duration, resolution, fps, etc.) using ffprobe."""
        cmd = [
            self.ffprobe,
            '-v', 'error',
            '-select_streams', 'v:0',
            '-show_entries', 'stream=width,height,avg_frame_rate,duration,codec_name',
            '-show_entries', 'format=duration',
            '-of', 'json',
            file_path
        ]
        try:
            result = subprocess.run(cmd, capture_output=True, text=True, check=True)
            data = json.loads(result.stdout)
            
            stream_info = data.get('streams', [{}])[0]
            format_info = data.get('format', {})
            
            # Parse duration
            duration = float(format_info.get('duration') or stream_info.get('duration') or 0.0)
            
            # Parse frame rate
            avg_frame_rate = stream_info.get('avg_frame_rate', '30/1')
            if '/' in avg_frame_rate:
                num, den = map(int, avg_frame_rate.split('/'))
                fps = num / den if den != 0 else 30.0
            else:
                fps = float(avg_frame_rate) if avg_frame_rate else 30.0
                
            return {
                "width": int(stream_info.get('width', 1920)),
                "height": int(stream_info.get('height', 1080)),
                "duration": duration,
                "fps": fps,
                "codec": stream_info.get('codec_name', 'h264')
            }
        except Exception as e:
            logger.error(f"Error reading video info: {e}")
            # Reasonable fallbacks
            return {
                "width": 1920,
                "height": 1080,
                "duration": 0.0,
                "fps": 30.0,
                "codec": "unknown"
            }

    def generate_thumbnail(self, video_path: str, output_path: str, timestamp: float = 1.0) -> bool:
        """Generate a thumbnail image at a specific timestamp."""
        cmd = [
            self.ffmpeg,
            '-y',
            '-ss', str(timestamp),
            '-i', video_path,
            '-vframes', '1',
            '-f', 'image2',
            output_path
        ]
        try:
            subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            return True
        except Exception as e:
            logger.error(f"Failed to generate thumbnail: {e}")
            return False

    def extract_audio(self, video_path: str, output_audio_path: str) -> bool:
        """Extract audio stream from video to a 16kHz mono WAV file (required for Whisper)."""
        cmd = [
            self.ffmpeg,
            '-y',
            '-i', video_path,
            '-vn',                 # Disable video recording
            '-acodec', 'pcm_s16le', # 16-bit PCM codec
            '-ar', '16000',        # 16000 Hz sample rate
            '-ac', '1',            # Mono audio channel
            output_audio_path
        ]
        try:
            subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            logger.info(f"Successfully extracted audio to {output_audio_path}")
            return True
        except Exception as e:
            logger.error(f"Failed to extract audio: {e}")
            return False

    def extract_frames(self, video_path: str, output_dir: str, fps: float = 2.0) -> List[str]:
        """Extract frames as JPGs from video at specified FPS rate."""
        Path(output_dir).mkdir(parents=True, exist_ok=True)
        # Output file pattern
        output_pattern = os.path.join(output_dir, "frame_%04d.jpg")
        cmd = [
            self.ffmpeg,
            '-y',
            '-i', video_path,
            '-vf', f"fps={fps}",
            output_pattern
        ]
        try:
            subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            # Gather files
            files = sorted(Path(output_dir).glob("frame_*.jpg"))
            return [str(f) for f in files]
        except Exception as e:
            logger.error(f"Failed to extract frames: {e}")
            return []

    def cut_clip(self, input_path: str, output_path: str, start: float, end: float) -> bool:
        """Cut a clip using fast seek and accurate re-encoding."""
        duration = end - start
        cmd = [
            self.ffmpeg,
            '-y',
            '-ss', f"{start:.3f}",
            '-i', input_path,
            '-t', f"{duration:.3f}",
            '-c:v', 'libx264',
            '-c:a', 'aac',
            '-strict', 'experimental',
            output_path
        ]
        try:
            subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            return True
        except Exception as e:
            logger.error(f"Failed to cut clip starting at {start} to {end}: {e}")
            return False

    def merge_clips(self, clip_paths: List[str], output_path: str) -> bool:
        """Merge multiple clips using a temporary concat file."""
        if not clip_paths:
            return False
            
        temp_txt = Path(output_path).parent / "concat_list.txt"
        with open(temp_txt, "w", encoding="utf-8") as f:
            for path in clip_paths:
                # FFmpeg concat format requires forward slashes and escaped names
                safe_path = str(Path(path).resolve()).replace('\\', '/')
                f.write(f"file '{safe_path}'\n")

        cmd = [
            self.ffmpeg,
            '-y',
            '-f', 'concat',
            '-safe', '0',
            '-i', str(temp_txt),
            '-c', 'copy',
            output_path
        ]
        try:
            subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            # Clean up
            if temp_txt.exists():
                temp_txt.unlink()
            return True
        except Exception as e:
            logger.error(f"Failed to merge clips: {e}")
            if temp_txt.exists():
                temp_txt.unlink()
            return False
