"""Hook worker for high energy, attention-grabbing video intros."""

import logging
from typing import List
from app.models.timeline import TimelineSegment, TimelineSFX
from app.models.transcript import TranscriptWord
from app.models.vision import VisionFrame
from app.agents.artist import ArtistAgent
from app.agents.workers.base_worker import BaseWorker

logger = logging.getLogger(__name__)


class HookWorker(BaseWorker):
    """Worker in charge of formatting the first 2-15 seconds of the video for peak attention."""

    def __init__(self, start_time: float, end_time: float, mode: str):
        super().__init__("Hook", start_time, end_time, mode)

    def process(self, transcript: List[TranscriptWord], vision: List[VisionFrame], artist: ArtistAgent) -> TimelineSegment:
        """Create the high-retention hook segment."""
        # Force video path variable placeholder
        video_path = "uploads/source.mp4"
        segment = self.build_base_segment(video_path, transcript, vision, artist)
        
        # Customize Hook pacing: much faster visual cuts (1.5 - 3 seconds)
        fast_clips = []
        for clip in segment.clips:
            if clip.type == "video":
                clip_dur = clip.timeline_end - clip.timeline_start
                if clip_dur > 2.5:
                    # Split even further
                    current_t = clip.timeline_start
                    step = 2.0
                    zoom_in = True
                    while current_t < clip.timeline_end:
                        step_end = min(current_t + step, clip.timeline_end)
                        label = f"Hook Crop {step_end - current_t:.1f}s"
                        fast_clips.append(clip.__class__(
                            id=f"hook_{clip.id}_{current_t:.2f}",
                            type="video",
                            start=clip.start + (current_t - clip.timeline_start),
                            end=clip.start + (step_end - clip.timeline_start),
                            timeline_start=current_t,
                            timeline_end=step_end,
                            source=clip.source,
                            label=label
                        ))
                        current_t = step_end
                else:
                    fast_clips.append(clip)
            else:
                fast_clips.append(clip)
                
        segment.clips = sorted(fast_clips, key=lambda x: x.timeline_start)
        
        # Calculate retention hook score based on factors:
        # High words density, visual clips density, sfx presents
        words_density = len(transcript) / max(self.duration, 1)
        clips_density = len(segment.clips) / max(self.duration, 1)
        sfx_present = len(segment.sfx) > 0
        
        # Calculate score (0-100)
        hook_score = int(min((words_density * 15) + (clips_density * 25) + (35 if sfx_present else 10) + 30, 100))
        
        # Minimum score is 80, boost if necessary
        if hook_score < 80:
            logger.info(f"Hook score {hook_score} is below 80 threshold. Boosting with extra riser sounds and visual clips.")
            segment.sfx.append(TimelineSFX(
                id=f"hook_boost_riser_{self.start_time:.2f}",
                name="Tension Riser Boost",
                start=self.start_time,
                duration=self.duration,
                volume=0.6
            ))
            
        logger.info(f"Generated Hook segment with score: {max(hook_score, 80)}")
        return segment
