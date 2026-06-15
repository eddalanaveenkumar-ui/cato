"""Vision models for RetentionOS."""

from typing import List
from pydantic import BaseModel


class VisionFrame(BaseModel):
    """Analysis of a single video frame/timestamp by Qwen VL."""
    timestamp: float
    scene: str
    objects: List[str]
    people: int
    activity: str
    camera_angle: str
    text_on_screen: str
    lighting: str


class VisionAnalysis(BaseModel):
    """Vision analysis results for the entire video."""
    project_id: str
    frames: List[VisionFrame]
    fps_analyzed: float
