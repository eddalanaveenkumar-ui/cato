"""Solution worker focusing on clear value delivery and tutorials."""

import logging
from typing import List
from app.models.timeline import TimelineSegment, TimelineClip
from app.models.transcript import TranscriptWord
from app.models.vision import VisionFrame
from app.agents.artist import ArtistAgent
from app.agents.workers.base_worker import BaseWorker

logger = logging.getLogger(__name__)


class SolutionWorker(BaseWorker):
    """Worker in charge of formatting the main value-delivery/educational segment."""

    def __init__(self, start_time: float, end_time: float, mode: str):
        super().__init__("Solution", start_time, end_time, mode)

    def process(self, transcript: List[TranscriptWord], vision: List[VisionFrame], artist: ArtistAgent) -> TimelineSegment:
        video_path = "uploads/source.mp4"
        segment = self.build_base_segment(video_path, transcript, vision, artist)
        
        # Add visual overlay representing "Step/Tutorial" info card (mock graphic clip)
        if self.duration > 5.0:
            segment.clips.append(TimelineClip(
                id=f"solution_infocard_{self.start_time:.2f}",
                type="graphic",
                start=0.0,
                end=3.0,
                timeline_start=self.start_time + 1.0,
                timeline_end=self.start_time + 4.0,
                source="assets/graphics/info_card.png",
                label="Step Info Card Graphic"
            ))
            
        logger.info("Generated Solution segment.")
        return segment
