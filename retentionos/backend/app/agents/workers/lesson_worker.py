"""Lesson worker for summaries and closing takeaways."""

import logging
from typing import List
from app.models.timeline import TimelineSegment
from app.models.transcript import TranscriptWord
from app.models.vision import VisionFrame
from app.agents.artist import ArtistAgent
from app.agents.workers.base_worker import BaseWorker

logger = logging.getLogger(__name__)


class LessonWorker(BaseWorker):
    """Worker in charge of formatting the outro/summary/lesson segment."""

    def __init__(self, start_time: float, end_time: float, mode: str):
        super().__init__("Lesson", start_time, end_time, mode)

    def process(self, transcript: List[TranscriptWord], vision: List[VisionFrame], artist: ArtistAgent) -> TimelineSegment:
        video_path = "uploads/source.mp4"
        # For lesson, keep B-rolls and memes minimal so focus is entirely on summary text
        segment = self.build_base_segment(video_path, transcript, vision, artist)
        
        # Clean up excessive memes or heavy overlays in Lesson
        segment.clips = [c for c in segment.clips if c.type != "meme"]
        
        # Ensure captions have default clean style
        for caption in segment.captions:
            caption.style = "default"
            
        logger.info("Generated Lesson segment.")
        return segment
