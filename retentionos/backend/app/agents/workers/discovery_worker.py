"""Discovery worker focusing on key insights or surprise moments."""

import logging
from typing import List
from app.models.timeline import TimelineSegment, TimelineSFX
from app.models.transcript import TranscriptWord
from app.models.vision import VisionFrame
from app.agents.artist import ArtistAgent
from app.agents.workers.base_worker import BaseWorker

logger = logging.getLogger(__name__)


class DiscoveryWorker(BaseWorker):
    """Worker in charge of formatting the discovery/reveal setup segment."""

    def __init__(self, start_time: float, end_time: float, mode: str):
        super().__init__("Discovery", start_time, end_time, mode)

    def process(self, transcript: List[TranscriptWord], vision: List[VisionFrame], artist: ArtistAgent) -> TimelineSegment:
        video_path = "uploads/source.mp4"
        segment = self.build_base_segment(video_path, transcript, vision, artist)
        
        # Add high intensity impact sound effect right at discovery moment
        segment.sfx.append(TimelineSFX(
            id=f"discovery_sfx_{self.start_time:.2f}",
            name="Discovery Slam Impact",
            start=self.start_time + 0.5,
            duration=2.0,
            volume=0.8
        ))
        
        # Force high intensity style on captions
        for caption in segment.captions:
            caption.style = "highlight"
            
        logger.info("Generated Discovery segment.")
        return segment
