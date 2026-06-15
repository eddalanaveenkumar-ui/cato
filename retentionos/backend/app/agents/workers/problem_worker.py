"""Problem worker focusing on creating tension and conflict in the narrative."""

import logging
from typing import List
from app.models.timeline import TimelineSegment, TimelineSFX
from app.models.transcript import TranscriptWord
from app.models.vision import VisionFrame
from app.agents.artist import ArtistAgent
from app.agents.workers.base_worker import BaseWorker

logger = logging.getLogger(__name__)


class ProblemWorker(BaseWorker):
    """Worker in charge of formatting the problem identification segment."""

    def __init__(self, start_time: float, end_time: float, mode: str):
        super().__init__("Problem", start_time, end_time, mode)

    def process(self, transcript: List[TranscriptWord], vision: List[VisionFrame], artist: ArtistAgent) -> TimelineSegment:
        video_path = "uploads/source.mp4"
        segment = self.build_base_segment(video_path, transcript, vision, artist)
        
        # Add a specific error/glitch sound effect to build tension
        segment.sfx.append(TimelineSFX(
            id=f"problem_glitch_{self.start_time:.2f}",
            name="Error Glitch",
            start=self.start_time + 1.0,
            duration=1.5,
            volume=0.6
        ))
        
        # Force styling of captions to represent tension (e.g., using "hook" red design style)
        for caption in segment.captions:
            caption.style = "problem"
            
        logger.info("Generated Problem segment.")
        return segment
