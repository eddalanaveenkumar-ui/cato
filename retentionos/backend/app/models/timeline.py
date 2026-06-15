"""Timeline and Script models for RetentionOS."""

from typing import List, Literal, Optional
from pydantic import BaseModel


class TimelineClip(BaseModel):
    """A clip from the main video or overlay assets."""
    id: str
    type: Literal['video', 'broll', 'meme', 'graphic']
    start: float  # Start time in source asset
    end: float    # End time in source asset
    timeline_start: float  # Start time on project timeline
    timeline_end: float    # End time on project timeline
    source: str   # Path/URL/asset ID
    label: str    # Visual tag name


class TimelineCaption(BaseModel):
    """Subtitles/captions overlay."""
    id: str
    text: str
    start: float
    end: float
    highlight_words: List[str]
    style: str = 'default'  # e.g., 'hook', 'problem', 'highlight'


class TimelineSFX(BaseModel):
    """Audio sound effects."""
    id: str
    name: str
    start: float
    duration: float
    volume: float = 1.0


class TimelineTransition(BaseModel):
    """Video transition details."""
    id: str
    type: Literal['cut', 'fade', 'zoom', 'whip_pan', 'flash', 'blur']
    start: float
    duration: float


class TimelineSegment(BaseModel):
    """A narrative segment of the video (Hook, Solution, etc.) containing its own tracks."""
    segment_type: str
    start_time: float
    end_time: float
    clips: List[TimelineClip] = []
    captions: List[TimelineCaption] = []
    sfx: List[TimelineSFX] = []
    transitions: List[TimelineTransition] = []


class Timeline(BaseModel):
    """Complete multi-track project timeline."""
    project_id: str
    segments: List[TimelineSegment]
    total_duration: float
    retention_score: float


class VideoStructureSegment(BaseModel):
    """Detected segment from Scripter Agent."""
    type: str
    start: float
    end: float


class VideoStructure(BaseModel):
    """Detected narrative structure from Scripter Agent."""
    title: str
    structure: str
    segments: List[VideoStructureSegment]
