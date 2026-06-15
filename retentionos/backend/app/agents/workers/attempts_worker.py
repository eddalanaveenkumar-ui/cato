"""Attempts worker to show progress and iterations."""

import logging
from typing import List
from app.models.timeline import TimelineSegment, TimelineClip
from app.models.transcript import TranscriptWord
from app.models.vision import VisionFrame
from app.agents.artist import ArtistAgent
from app.agents.workers.base_worker import BaseWorker

logger = logging.getLogger(__name__)


class AttemptsWorker(BaseWorker):
    """Worker in charge of formatting the progress/trials segment of the story."""

    def __init__(self, start_time: float, end_time: float, mode: str):
        super().__init__("Attempts", start_time, end_time, mode)

    def process(self, transcript: List[TranscriptWord], vision: List[VisionFrame], artist: ArtistAgent) -> TimelineSegment:
        video_path = "uploads/source.mp4"
        segment = self.build_base_segment(video_path, transcript, vision, artist)
        
        # Add visual overlay representing "Attempt" progress (mock graphic clip)
        if self.duration > 4.0:
            segment.clips.append(TimelineClip(
                id=f"attempt_progress_{self.start_time:.2f}",
                type="graphic",
                start=0.0,
                end=2.0,
                timeline_start=self.start_time + 1.5,
                timeline_end=self.start_time + 3.5,
                source="assets/graphics/progress_bar.png",
                label="Attempt Progress Bar Overlay"
            ))
            
        logger.info("Generated Attempts segment.")
        return segment
