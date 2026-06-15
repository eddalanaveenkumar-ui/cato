"""Transcript models for RetentionOS."""

from typing import List
from pydantic import BaseModel


class TranscriptWord(BaseModel):
    """A single word timestamp in the transcript."""
    word: str
    start: float
    end: float


class Transcript(BaseModel):
    """Full transcript of the video audio."""
    project_id: str
    words: List[TranscriptWord]
    duration: float
