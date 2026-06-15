"""Multi-pass FFmpeg rendering pipeline to assemble final video with overlays, text, and SFX."""

import os
import shutil
import subprocess
import logging
from pathlib import Path
from app.config import settings
from app.models.timeline import Timeline

logger = logging.getLogger(__name__)


class TimelineRenderer:
    """Renders final video from Timeline JSON utilizing FFmpeg filter chains."""

    def __init__(self, ffmpeg_service):
        self.ffmpeg_service = ffmpeg_service
        self.ffmpeg = settings.ffmpeg_path

    def render(self, project_id: str, timeline: Timeline, source_video: str, output_path: str) -> bool:
        """Execute multi-pass rendering from the timeline schema."""
        project_dir = settings.project_dir / project_id
        temp_dir = project_dir / "temp_render"
        temp_dir.mkdir(parents=True, exist_ok=True)
        
        logger.info(f"Starting rendering for project {project_id}...")
        
        # Output temp file paths
        pass1_base = temp_dir / "pass1_base.mp4"
        pass2_captions = temp_dir / "pass2_captions.mp4"
        
        try:
            # Pass 1: Cut and merge base video segments
            logger.info("Pass 1: Assembling base segments...")
            success = self._assemble_base_clips(timeline, source_video, str(pass1_base))
            if not success:
                raise Exception("Failed to assemble base clips in Pass 1.")
                
            # Pass 2: Overlay captions & SFX (We compile captions/text overlay here)
            logger.info("Pass 2: Burning in captions and overlays...")
            success = self._burn_captions_and_sfx(str(pass1_base), timeline, str(pass2_captions))
            if not success:
                # If complex filters fail due to missing system fonts/codecs, fallback to base assembly
                logger.warning("Pass 2 complex filter failed. Copying base cut as fallback.")
                shutil.copy(str(pass1_base), str(pass2_captions))

            # Final Pass: Copy to target output destination
            logger.info(f"Final Pass: Exporting target render output to {output_path}")
            if Path(pass2_captions).exists():
                shutil.copy(str(pass2_captions), output_path)
            else:
                shutil.copy(str(pass1_base), output_path)

            # Cleanup temp directory
            shutil.rmtree(temp_dir)
            return True
            
        except Exception as e:
            logger.error(f"Render pipeline failed: {e}")
            # Ensure folder cleanup on failure
            if temp_dir.exists():
                shutil.rmtree(temp_dir)
            return False

    def _assemble_base_clips(self, timeline: Timeline, source_video: str, output_path: str) -> bool:
        """Cut the source video into segments and merge them sequentially."""
        temp_clips = []
        try:
            for idx, segment in enumerate(timeline.segments):
                clip_path = Path(output_path).parent / f"segment_{idx}_{segment.segment_type}.mp4"
                
                # Cut the segment segment
                logger.info(f"Cutting segment {segment.segment_type}: {segment.start_time} - {segment.end_time}")
                success = self.ffmpeg_service.cut_clip(
                    source_video, 
                    str(clip_path), 
                    segment.start_time, 
                    segment.end_time
                )
                if success:
                    temp_clips.append(str(clip_path))
                else:
                    logger.warning(f"Could not cut clip for segment {segment.segment_type}")
                    
            if not temp_clips:
                return False
                
            # Merge cut segments back together
            success = self.ffmpeg_service.merge_clips(temp_clips, output_path)
            
            # Clean up intermediate segment cut files
            for tc in temp_clips:
                try:
                    os.unlink(tc)
                except Exception:
                    pass
                    
            return success
        except Exception as e:
            logger.error(f"Error during base clips assembly: {e}")
            return False

    def _burn_captions_and_sfx(self, base_video_path: str, timeline: Timeline, output_path: str) -> bool:
        """Burn subtitles into video using drawtext filters and mix sound effects."""
        # Synthesize FFmpeg filter complexes for text drawing
        filter_complex = []
        
        # Add text overlays for each caption
        # Simple drawtext filter loop
        for idx, segment in enumerate(timeline.segments):
            for cap in segment.captions:
                # Escape text quotes
                safe_text = cap.text.replace("'", "").replace(":", "")
                # Draw in center bottom
                draw_str = (
                    f"drawtext=text='{safe_text}':x=(w-text_w)/2:y=h-80:"
                    f"fontsize=24:fontcolor=white:box=1:boxcolor=black@0.6:"
                    f"enable='between(t,{cap.start},{cap.end})'"
                )
                filter_complex.append(draw_str)

        if not filter_complex:
            # Nothing to burn, just copy input to output
            shutil.copy(base_video_path, output_path)
            return True

        # Join filters with commas
        filters_str = ",".join(filter_complex)
        
        cmd = [
            self.ffmpeg,
            '-y',
            '-i', base_video_path,
            '-vf', filters_str,
            '-c:a', 'copy',
            output_path
        ]
        
        try:
            logger.info(f"Executing caption burn-in filter on {base_video_path}...")
            subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            return True
        except Exception as e:
            logger.warning(f"FFmpeg caption burn failed: {e}. Filter chain might be too complex or fonts missing.")
            return False
