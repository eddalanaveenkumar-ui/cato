"""Result worker focusing on payoffs and statistical highlights."""

import logging
from typing import List
from app.models.timeline import TimelineSegment, TimelineSFX, TimelineClip
from app.models.transcript import TranscriptWord
from app.models.vision import VisionFrame
from app.agents.artist import ArtistAgent
from app.agents.workers.base_worker import BaseWorker

logger = logging.getLogger(__name__)


class ResultWorker(BaseWorker):
    """Worker in charge of formatting the climax/payoff/results segment."""

    def __init__(self, start_time: float, end_time: float, mode: str):
        super().__init__("Result", start_time, end_time, mode)

    def process(self, transcript: List[TranscriptWord], vision: List[VisionFrame], artist: ArtistAgent) -> TimelineSegment:
        video_path = "uploads/source.mp4"
        segment = self.build_base_segment(video_path, transcript, vision, artist)
        
        # Add triumphant chime victory audio
        segment.sfx.append(TimelineSFX(
            id=f"result_celebration_{self.start_time:.2f}",
            name="Victory Cheer Chimes",
            start=self.start_time + 0.2,
            duration=3.0,
            volume=0.8
        ))
        
        # Add celebratory confetti overlay (mock graphic clip)
        if self.duration > 3.0:
            segment.clips.append(TimelineClip(
                id=f"result_confetti_{self.start_time:.2f}",
                type="graphic",
                start=0.0,
                end=2.5,
                timeline_start=self.start_time + 0.5,
                timeline_end=self.start_time + 3.0,
                source="assets/graphics/confetti.png",
                label="Confetti overlay graphic"
            ))
            
        logger.info("Generated Result segment.")
        return segment
